// End-to-end sync and migration check of src/lib/progressStore.ts against the Firestore
// emulator (rules included). Run by `pnpm test:rules`.
const mem = new Map<string, string>();
Object.assign(globalThis, {
  localStorage: {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
  },
  dispatchEvent: () => true,
  addEventListener: () => {},
  removeEventListener: () => {},
});

import assert from 'node:assert/strict';
import { initializeApp } from 'firebase/app';
import { EMPTY_STATE } from '@/lib/progressModel';
import {
  collection,
  connectFirestoreEmulator,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  setDoc,
} from 'firebase/firestore';

// Set by `firebase emulators:exec` from firebase.json.
const [host, portText] = (process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8080').split(':');
const port = Number(portText);

async function main() {
  const uid = `sync-${Date.now()}`;
  const { db } = await import('@/integrations/firebase/client');
  connectFirestoreEmulator(db, host, port, { mockUserToken: { sub: uid } });
  const store = await import('@/lib/progressStore');
  // Separate client to seed and inspect the same (emulated) project.
  const app = initializeApp({ projectId: db.app.options.projectId, apiKey: 'demo' }, 'inspect');
  const peek = getFirestore(app);
  connectFirestoreEmulator(peek, host, port, { mockUserToken: { sub: uid } });
  const stateDoc = async (category: string) =>
    (await getDoc(doc(peek, 'users', uid, 'state', category))).data();
  const problems = async (category: string) => (await stateDoc(category))?.problems;
  const attempts = async () => (await getDocs(collection(peek, 'users', uid, 'attempts'))).docs;

  // An existing user on the old model: 7 dsa docs (more than one write's worth) + 1 system-design.
  const legacy: Record<string, object> = {
    'dsa:two-sum': { is_completed: true, is_bookmarked: false, updated_at: 100 },
    'dsa:lru-cache': { is_completed: false, is_bookmarked: true, updated_at: 200 },
    'system-design:url-shortener': { is_completed: true, is_bookmarked: true, updated_at: 300 },
  };
  for (let i = 0; i < 5; i++) {
    legacy[`dsa:extra-${i}`] = { is_completed: true, is_bookmarked: false, updated_at: 50 + i };
  }
  for (const [id, data] of Object.entries(legacy)) {
    await setDoc(doc(peek, 'users', uid, 'progress', id), data);
  }

  // Signed-out work, then sign-in.
  await store.updateProgress(null, 'dsa', 'two-sum', { isBookmarked: true });
  await store.updateProgress(null, 'dsa', 'coin-change', { isCompleted: true });
  await store.syncCategory(uid, 'dsa');

  const dsa = await problems('dsa');
  assert.equal(Object.keys(dsa).length, 8, '7 migrated + 1 signed-out');
  assert.equal(dsa['two-sum'].status, 'solved', 'migrated completion kept');
  assert.equal(dsa['two-sum'].bookmarked, true, 'signed-out bookmark kept');
  assert.equal(dsa['lru-cache'].bookmarked, true);
  assert.equal(dsa['coin-change'].status, 'solved');
  assert.deepEqual(store.getCategoryProgress(uid, 'dsa'), dsa, 'browser matches Firestore');
  assert.deepEqual(store.getCategoryProgress(null, 'dsa'), {}, 'signed-out store folded in');
  assert.deepEqual(
    (await attempts()).map(a => a.data().problemId),
    ['coin-change']
  );

  // Signed-in toggle: one state entry and one attempt.
  await store.updateProgress(uid, 'dsa', 'lru-cache', { isCompleted: true });
  assert.equal((await problems('dsa'))['lru-cache'].status, 'solved');
  assert.equal((await attempts()).length, 2);

  // Bookmarking in a tab that hasn't seen a completion from another device keeps it.
  const elsewhere = {
    ...EMPTY_STATE,
    status: 'solved',
    lastAttemptAt: Date.now(),
    updatedAt: Date.now(),
  };
  await setDoc(
    doc(peek, 'users', uid, 'state', 'dsa'),
    { problems: { 'house-robber': elsewhere }, changed: ['house-robber'] },
    { merge: true }
  );
  await store.updateProgress(uid, 'dsa', 'house-robber', { isBookmarked: true });
  const robber = (await problems('dsa'))['house-robber'];
  assert.equal(robber.status, 'solved', 'completion from the other device kept');
  assert.equal(robber.bookmarked, true, 'bookmark from this tab landed');
  assert.deepEqual(store.getCategoryProgress(uid, 'dsa')['house-robber'], robber);

  // Other categories migrate on first view; an empty one still gets its marker.
  await store.syncCategory(uid, 'system-design');
  assert.equal((await problems('system-design'))['url-shortener'].status, 'solved');
  assert.equal((await stateDoc('system-design'))?.migrated, true);
  await store.syncCategory(uid, 'ood');
  assert.deepEqual(await stateDoc('ood'), { changed: [], migrated: true });

  // A migration cut off after its first chunk (no marker yet) resumes on the next sync.
  for (let i = 0; i < 7; i++) {
    await setDoc(doc(peek, 'users', uid, 'progress', `behavioral:q${i}`), {
      is_completed: true,
      is_bookmarked: false,
      updated_at: 10 + i,
    });
  }
  const firstChunk = Object.fromEntries(
    [0, 1, 2, 3, 4].map(i => [
      `q${i}`,
      {
        ...EMPTY_STATE,
        status: 'solved',
        lastAttemptAt: 10 + i,
        updatedAt: 10 + i,
        bookmarkedAt: 10 + i,
      },
    ])
  );
  await setDoc(doc(peek, 'users', uid, 'state', 'behavioral'), {
    problems: firstChunk,
    changed: Object.keys(firstChunk),
  });
  await store.syncCategory(uid, 'behavioral');
  assert.equal(Object.keys(await problems('behavioral')).length, 7, 'rest of the migration landed');
  assert.equal((await stateDoc('behavioral'))?.migrated, true);

  console.log('sync and migration check passed');
  process.exit(0);
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
