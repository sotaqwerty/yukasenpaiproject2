import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  arrayUnion,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import type { Group, Pin, Photo, User } from '../types';

// ---- Users ----

export async function getUser(uid: string): Promise<User | null> {
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? ({ uid: snap.id, ...snap.data() } as User) : null;
}

export async function upsertUser(uid: string, data: Partial<Omit<User, 'uid'>>): Promise<void> {
  const ref = doc(db, 'users', uid);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    await updateDoc(ref, data as Record<string, unknown>);
  } else {
    await setDoc(ref, { ...data, groupIds: [], createdAt: serverTimestamp() });
  }
}

// ---- Groups ----

export async function createGroup(name: string, uid: string): Promise<Group> {
  // 招待コードが既存のものと衝突した場合はルールで拒否されるため，数回まで作り直す
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    const inviteCode = generateInviteCode();
    try {
      const groupRef = await addDoc(collection(db, 'groups'), {
        name,
        inviteCode,
        memberIds: [uid],
        createdBy: uid,
        createdAt: serverTimestamp(),
      });

      // inviteCodes コレクションにエントリを作成（コードを知っている人だけが 1 件ずつ読める）
      await setDoc(doc(db, 'inviteCodes', inviteCode), { groupId: groupRef.id });

      // ユーザーの groupIds に追加
      await updateDoc(doc(db, 'users', uid), { groupIds: arrayUnion(groupRef.id) });

      const snap = await getDoc(groupRef);
      return { id: snap.id, ...snap.data() } as Group;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError;
}

export async function joinGroupByCode(code: string, uid: string): Promise<Group> {
  const normalized = code.trim().toUpperCase();
  const codeSnap = await getDoc(doc(db, 'inviteCodes', normalized));
  if (!codeSnap.exists()) throw new Error('招待コードが見つかりません');

  const { groupId } = codeSnap.data() as { groupId: string };
  const groupRef = doc(db, 'groups', groupId);

  // すでにメンバーなら読めるので，そのまま返す（メンバー以外は読めない）
  try {
    const existing = await getDoc(groupRef);
    if (existing.exists()) return { id: existing.id, ...existing.data() } as Group;
  } catch {
    // メンバーでないため読めない：下で参加処理を行う
  }

  // 参加：自分の uid を追加し，招待コードを知っていることを joinCode で示す
  try {
    await updateDoc(groupRef, { memberIds: arrayUnion(uid), joinCode: normalized });
  } catch {
    throw new Error('グループに参加できませんでした');
  }
  await updateDoc(doc(db, 'users', uid), { groupIds: arrayUnion(groupId) });

  const updated = await getDoc(groupRef);
  return { id: updated.id, ...updated.data() } as Group;
}

export async function getGroups(groupIds: string[]): Promise<Group[]> {
  if (groupIds.length === 0) return [];
  const groups: Group[] = [];
  for (const id of groupIds) {
    try {
      const snap = await getDoc(doc(db, 'groups', id));
      if (snap.exists()) groups.push({ id: snap.id, ...snap.data() } as Group);
    } catch {
      // 読めないグループ（メンバーでなくなった等）は一覧から除く
    }
  }
  return groups;
}

// ---- Pins ----

export async function getPins(groupId: string): Promise<Pin[]> {
  const snap = await getDocs(collection(db, 'groups', groupId, 'pins'));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Pin));
}

export async function createPin(
  groupId: string,
  data: { lat: number; lng: number; title: string; memo: string; visitedDate: Date | null },
  uid: string
): Promise<Pin> {
  const ref = await addDoc(collection(db, 'groups', groupId, 'pins'), {
    ...data,
    visitedDate: data.visitedDate ? Timestamp.fromDate(data.visitedDate) : null,
    photos: [],
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  });
  const snap = await getDoc(ref);
  return { id: snap.id, ...snap.data() } as Pin;
}

export async function updatePin(
  groupId: string,
  pinId: string,
  data: { title: string; memo: string; visitedDate: Date | null },
  uid: string
): Promise<void> {
  await updateDoc(doc(db, 'groups', groupId, 'pins', pinId), {
    ...data,
    visitedDate: data.visitedDate ? Timestamp.fromDate(data.visitedDate) : null,
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  });
}

export async function deletePin(groupId: string, pinId: string): Promise<void> {
  await deleteDoc(doc(db, 'groups', groupId, 'pins', pinId));
}

export async function addPhotoToPin(
  groupId: string,
  pinId: string,
  photo: Photo,
  uid: string
): Promise<void> {
  await updateDoc(doc(db, 'groups', groupId, 'pins', pinId), {
    photos: arrayUnion(photo),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  });
}

export async function removePhotoFromPin(
  groupId: string,
  pinId: string,
  photo: Photo,
  uid: string
): Promise<void> {
  const pinRef = doc(db, 'groups', groupId, 'pins', pinId);
  const snap = await getDoc(pinRef);
  if (!snap.exists()) return;
  const pin = snap.data() as Omit<Pin, 'id'>;
  const photos = pin.photos.filter((p) => p.path !== photo.path);
  await updateDoc(pinRef, { photos, updatedBy: uid, updatedAt: serverTimestamp() });
}

function generateInviteCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  // 予測されにくいよう暗号論的乱数を使う（256 は 36 で割り切れないため偏りの出る値は捨てる）
  const result: string[] = [];
  const buf = new Uint8Array(1);
  while (result.length < 6) {
    crypto.getRandomValues(buf);
    if (buf[0] < 252) result.push(chars[buf[0] % chars.length]);
  }
  return result.join('');
}
