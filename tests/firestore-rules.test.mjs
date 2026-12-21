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
  arrayUnion, serverTimestamp,
} from 'firebase/firestore';

let env;
const GROUP = 'g1';
const CODE = 'ABC123';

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
  });
});

const as = (uid) => env.authenticatedContext(uid).firestore();

// ---- 以前のルールで通っていた攻撃 ----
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
  await assertFails(updateDoc(doc(as('mallory'), 'groups', GROUP),
    { memberIds: arrayUnion('mallory'), joinCode: 'ZZZ999' }));
});
test('部外者はピンを読めない', async () => {
  await assertFails(getDoc(doc(as('mallory'), 'groups', GROUP, 'pins', 'p1')));
});
test('メンバーでも他のメンバーを追い出せない', async () => {
  await assertFails(updateDoc(doc(as('bob'), 'groups', GROUP), { memberIds: ['bob'] }));
});
test('メンバーでも作成者や招待コードを書き換えられない', async () => {
  await assertFails(updateDoc(doc(as('bob'), 'groups', GROUP), { createdBy: 'bob' }));
  await assertFails(updateDoc(doc(as('bob'), 'groups', GROUP), { inviteCode: 'XXXXXX' }));
});
test('他人のグループを指す招待コードを作れない', async () => {
  await assertFails(setDoc(doc(as('mallory'), 'inviteCodes', 'EVIL01'), { groupId: GROUP }));
});
test('テーマ色に任意の文字列を書き込めない', async () => {
  await assertFails(setDoc(doc(as('mallory'), 'settings', 'appearance'),
    { primaryColor: 'red; background:url(https://evil.example/x)' }));
});
test('他人になりすましてピンを作れない', async () => {
  await assertFails(addDoc(collection(as('bob'), 'groups', GROUP, 'pins'),
    { title: 'x', memo: '', photos: [], createdBy: 'alice', updatedBy: 'bob' }));
});

// ---- 正規の操作は引き続きできる ----
test('コードを知っている人は 1 件取得でき，正しいコードで参加できる', async () => {
  const db = as('carol');
  await assertSucceeds(getDoc(doc(db, 'inviteCodes', CODE)));
  await assertSucceeds(updateDoc(doc(db, 'groups', GROUP),
    { memberIds: arrayUnion('carol'), joinCode: CODE }));
  await assertSucceeds(getDoc(doc(db, 'groups', GROUP)));
  await assertSucceeds(getDoc(doc(db, 'groups', GROUP, 'pins', 'p1')));
});
test('グループ作成と招待コード登録ができる', async () => {
  const db = as('dave');
  const ref = await assertSucceeds(addDoc(collection(db, 'groups'), {
    name: '新グループ', inviteCode: 'NEW001', memberIds: ['dave'], createdBy: 'dave',
    createdAt: serverTimestamp(),
  }));
  await assertSucceeds(setDoc(doc(db, 'inviteCodes', 'NEW001'), { groupId: ref.id }));
});
test('メンバーはピンを作成・更新・削除でき，テーマ色を変えられる', async () => {
  const db = as('bob');
  await assertSucceeds(addDoc(collection(db, 'groups', GROUP, 'pins'), {
    lat: 35, lng: 139, title: 't', memo: '', visitedDate: null, photos: [],
    createdBy: 'bob', createdAt: serverTimestamp(), updatedBy: 'bob', updatedAt: serverTimestamp(),
  }));
  await assertSucceeds(updateDoc(doc(db, 'groups', GROUP, 'pins', 'p1'),
    { title: '更新', updatedBy: 'bob', updatedAt: serverTimestamp() }));
  await assertSucceeds(deleteDoc(doc(db, 'groups', GROUP, 'pins', 'p1')));
  await assertSucceeds(setDoc(doc(db, 'settings', 'appearance'), { primaryColor: '#22c55e' }));
});
