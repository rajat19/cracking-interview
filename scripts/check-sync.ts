// End-to-end sync and migration check of src/lib/progressStore.ts against the Firestore
// emulator (rules included). Run by `pnpm test:rules`.
const mem = new Map<string, string>();
Object.assign(globalThis, {
  localStorage: {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
  },
  window: { dispatchEvent: () => true },
});

import assert from 'node:assert/strict';
import { initializeApp } from 'firebase/app';
import {
  collection,
  connectFirestoreEmulator,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  setDoc,
} from 'firebase/firestore';

async function main() {
  const uid = `sync-${Date.now()}`;
  const { db } = await import('@/integrations/firebase/client');
  connectFirestoreEmulator(db, '127.0.0.1', 8080, { mockUserToken: { sub: uid } });
  const store = await import('@/lib/progressStore');
  // Separate client to seed and inspect the same (emulated) project.
  const app = initializeApp({ projectId: db.app.options.projectId, apiKey: 'demo' }, 'inspect');
  const peek = getFirestore(app);
  connectFirestoreEmulator(peek, '127.0.0.1', 8080, { mockUserToken: { sub: uid } });
  const problems = async (category: string) =>
    (await getDoc(doc(peek, 'users', uid, 'state', category))).data()?.problems;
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

  // Other categories migrate on first view; an empty one still gets its marker doc.
  await store.syncCategory(uid, 'system-design');
  assert.equal((await problems('system-design'))['url-shortener'].status, 'solved');
  await store.syncCategory(uid, 'ood');
  assert.deepEqual(await problems('ood'), {});

  console.log('sync and migration check passed');
  process.exit(0);
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
