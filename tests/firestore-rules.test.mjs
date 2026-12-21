// Firestore セキュリティルールのテスト（エミュレーター上で実行．本番には触れない）
// 実行: npm run test:rules
import { readFileSync } from 'node:fs';
import { test, before, after, beforeEach } from 'node:test';
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from '@firebase/rules-unit-testing';
import {
  doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, addDoc,
  arrayUnion, serverTimestamp, writeBatch,
} from 'firebase/firestore';

let env;
const GROUP = 'g1';
const CODE = 'ABCD2345';

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'rules-test',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  });
});
after(async () => env.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'groups', GROUP), {
      name: '旅行', inviteCode: CODE, memberIds: ['alice', 'bob'], createdBy: 'alice',
    });
    await setDoc(doc(db, 'inviteCodes', CODE), { groupId: GROUP });
    await setDoc(doc(db, 'groups', GROUP, 'pins', 'p1'), {
      title: '秘密の場所', memo: '', createdBy: 'alice', updatedBy: 'alice', photos: [],
    });
    await setDoc(doc(db, 'users', 'alice'), { displayName: 'Alice', groupIds: [GROUP] });
  });
});

const as = (uid) => env.authenticatedContext(uid).firestore();

// 招待コードを示して参加する（アプリの joinGroupByCode と同じ書き込み）
function join(db, uid, code) {
  const batch = writeBatch(db);
  batch.set(doc(db, 'groups', GROUP, 'joins', uid), { code });
  batch.update(doc(db, 'groups', GROUP), { memberIds: arrayUnion(uid) });
  return batch.commit();
}

// ---- 攻撃は失敗する ----
test('部外者はグループ一覧（招待コード入り）を取得できない', async () => {
  await assertFails(getDocs(collection(as('mallory'), 'groups')));
});
test('部外者は招待コードの一覧を取得できない', async () => {
  await assertFails(getDocs(collection(as('mallory'), 'inviteCodes')));
});
test('部外者は memberIds を自分だけに置き換えて乗っ取れない', async () => {
  await assertFails(updateDoc(doc(as('mallory'), 'groups', GROUP), { memberIds: ['mallory'] }));
});
test('部外者はコードなしで自分を追加できない', async () => {
  await assertFails(updateDoc(doc(as('mallory'), 'groups', GROUP), { memberIds: arrayUnion('mallory') }));
});
test('部外者は間違ったコードで参加できない', async () => {
  await assertFails(join(as('mallory'), 'mallory', 'ZZZZ9999'));
});
test('部外者はピンを読めない', async () => {
  await assertFails(getDoc(doc(as('mallory'), 'groups', GROUP, 'pins', 'p1')));
});
test('他人のユーザー情報（所属グループ）を読めない', async () => {
  await assertFails(getDoc(doc(as('mallory'), 'users', 'alice')));
});
test('メンバーでも他のメンバーを追い出せない', async () => {
  await assertFails(updateDoc(doc(as('bob'), 'groups', GROUP), { memberIds: ['bob'] }));
});
test('作成者以外は招待コードを作り直せず，作成者も書き換えられない', async () => {
  await assertFails(updateDoc(doc(as('bob'), 'groups', GROUP), { inviteCode: 'BOBX2345' }));
  await assertFails(updateDoc(doc(as('bob'), 'groups', GROUP), { createdBy: 'bob' }));
});
test('他人のグループを指す招待コードを作れない', async () => {
  await assertFails(setDoc(doc(as('mallory'), 'inviteCodes', 'EVIL2345'), { groupId: GROUP }));
});
test('参加時の招待コードの控えは誰も読めない', async () => {
  await assertFails(getDoc(doc(as('alice'), 'groups', GROUP, 'joins', 'bob')));
});
test('共有テーマ設定（settings）には書き込めない', async () => {
  await assertFails(setDoc(doc(as('mallory'), 'settings', 'appearance'), { primaryColor: '#ff0000' }));
});
test('自分のテーマ色に任意の文字列を書き込めない', async () => {
  await assertFails(updateDoc(doc(as('alice'), 'users', 'alice'),
    { primaryColor: 'red; background:url(https://evil.example/x)' }));
});
test('他人になりすましてピンを作れない', async () => {
  await assertFails(addDoc(collection(as('bob'), 'groups', GROUP, 'pins'),
    { title: 'x', memo: '', photos: [], createdBy: 'alice', updatedBy: 'bob' }));
});

// ---- 正規の操作はできる ----
test('コードを知っている人は 1 件取得でき，正しいコードで参加できる', async () => {
  const db = as('carol');
  await assertSucceeds(getDoc(doc(db, 'inviteCodes', CODE)));
  await assertSucceeds(join(db, 'carol', CODE));
  await assertSucceeds(getDoc(doc(db, 'groups', GROUP)));
  await assertSucceeds(getDoc(doc(db, 'groups', GROUP, 'pins', 'p1')));
});
test('グループ作成と招待コード登録ができる', async () => {
  const db = as('dave');
  const ref = await assertSucceeds(addDoc(collection(db, 'groups'), {
    name: '新グループ', inviteCode: 'NEWC2345', memberIds: ['dave'], createdBy: 'dave',
    createdAt: serverTimestamp(),
  }));
  await assertSucceeds(setDoc(doc(db, 'inviteCodes', 'NEWC2345'), { groupId: ref.id }));
});
test('作成者は招待コードを作り直せ，古いコードは消える', async () => {
  const db = as('alice');
  const batch = writeBatch(db);
  batch.update(doc(db, 'groups', GROUP), { inviteCode: 'NEXT2345' });
  batch.set(doc(db, 'inviteCodes', 'NEXT2345'), { groupId: GROUP });
  batch.delete(doc(db, 'inviteCodes', CODE));
  await assertSucceeds(batch.commit());
  // 古いコードでは参加できない
  await assertFails(join(as('erin'), 'erin', CODE));
});
test('メンバーはピンを作成・更新・削除でき，自分のテーマ色を変えられる', async () => {
  const db = as('bob');
  await assertSucceeds(addDoc(collection(db, 'groups', GROUP, 'pins'), {
    lat: 35, lng: 139, title: 't', memo: '', visitedDate: null, photos: [],
    createdBy: 'bob', createdAt: serverTimestamp(), updatedBy: 'bob', updatedAt: serverTimestamp(),
  }));
  await assertSucceeds(updateDoc(doc(db, 'groups', GROUP, 'pins', 'p1'),
    { title: '更新', updatedBy: 'bob', updatedAt: serverTimestamp() }));
  await assertSucceeds(deleteDoc(doc(db, 'groups', GROUP, 'pins', 'p1')));
  await assertSucceeds(updateDoc(doc(as('alice'), 'users', 'alice'), { primaryColor: '#22c55e' }));
});
