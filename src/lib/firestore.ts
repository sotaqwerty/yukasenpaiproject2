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
  writeBatch,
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
  const inviteCode = generateInviteCode();
  const groupRef = await addDoc(collection(db, 'groups'), {
    name,
    inviteCode,
    memberIds: [uid],
    createdBy: uid,
    createdAt: serverTimestamp(),
  });

  // inviteCodes コレクションに公開エントリを作成
  await setDoc(doc(db, 'inviteCodes', inviteCode), { groupId: groupRef.id });

  // ユーザーの groupIds に追加
  await updateDoc(doc(db, 'users', uid), { groupIds: arrayUnion(groupRef.id) });

  const snap = await getDoc(groupRef);
  return { id: snap.id, ...snap.data() } as Group;
}

export async function joinGroupByCode(code: string, uid: string): Promise<Group> {
  const normalized = code.trim().toUpperCase();
  const codeSnap = await getDoc(doc(db, 'inviteCodes', normalized));
  if (!codeSnap.exists()) throw new Error('招待コードが見つかりません');

  const { groupId } = codeSnap.data() as { groupId: string };
  const groupRef = doc(db, 'groups', groupId);

  // メンバー以外はグループを読めないため、先に自分を追加してから読む（既にメンバーなら変化なし）。
  // ルールが招待コードを確かめられるよう、入力したコードを joins/{uid} に同じバッチで書く
  const batch = writeBatch(db);
  batch.set(doc(db, 'groups', groupId, 'joins', uid), { code: normalized });
  batch.update(groupRef, { memberIds: arrayUnion(uid) });
  await batch.commit().catch(() => {
    throw new Error('グループに参加できませんでした（招待コードが変更された可能性があります）');
  });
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

/**
 * 招待コードを新しくする（グループ作成者のみ）。古いコードはその時点で使えなくなる。
 * グループの更新・新コードの登録・古いコードの削除を 1 つのバッチで行う。
 */
export async function regenerateInviteCode(group: Group): Promise<string> {
  const next = generateInviteCode();
  const batch = writeBatch(db);
  batch.update(doc(db, 'groups', group.id), { inviteCode: next });
  batch.set(doc(db, 'inviteCodes', next), { groupId: group.id });
  batch.delete(doc(db, 'inviteCodes', group.inviteCode));
  await batch.commit();
  return next;
}

/** 8 文字の招待コード。紛らわしい 0/O/1/I を除いた 32 文字から暗号学的乱数で選ぶ（偏りなし） */
function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (b) => chars[b & 31]).join('');
}
