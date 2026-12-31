// Firestore rules check. Run against the emulator: `pnpm test:rules`.
import { initializeApp } from 'firebase/app';
import {
  type Firestore,
  connectFirestoreEmulator,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getFirestore,
  setDoc,
  terminate,
} from 'firebase/firestore';
import { EMPTY_STATE } from '../src/lib/progressModel';

// Set by `firebase emulators:exec` from firebase.json.
const [host, portText] = (process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8080').split(':');
const port = Number(portText);
const dbs: Firestore[] = [];
function dbAs(uid: string | null): Firestore {
  const app = initializeApp({ projectId: 'demo-progress', apiKey: 'demo' }, uid ?? 'signed-out');
  const db = getFirestore(app);
  connectFirestoreEmulator(db, host, port, uid ? { mockUserToken: { sub: uid } } : {});
  dbs.push(db);
  return db;
}

const alice = dbAs('alice');
const bob = dbAs('bob');
const nobody = dbAs(null);

let failures = 0;
async function expect(allowed: boolean, name: string, op: () => Promise<unknown>) {
  let ok: boolean;
  try {
    await op();
    ok = true;
  } catch (e) {
    if ((e as { code?: string }).code !== 'permission-denied') throw e;
    ok = false;
  }
  const pass = ok === allowed;
  if (!pass) failures++;
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${allowed ? 'allow' : 'deny '}  ${name}`);
}

const solved = { ...EMPTY_STATE, status: 'solved', lastAttemptAt: 1, updatedAt: 1 };
const state = (db: Firestore, uid: string, category = 'dsa') =>
  doc(db, 'users', uid, 'state', category);
// Same call shape as pushStates() in src/lib/progressStore.ts.
const push = (
  db: Firestore,
  problems: Record<string, unknown>,
  uid = 'alice',
  category = 'dsa',
  changed = Object.keys(problems)
) => setDoc(state(db, uid, category), { problems, changed }, { merge: true });
// Worst case for the rules' expression budget: every FSRS field set.
const reviewed = { ...solved, due: 9, stability: 2.5, difficulty: 6.1, updatedAt: 2 };
const many = (n: number, at = 2) =>
  Object.fromEntries(
    Array.from({ length: n }, (_, i) => [`p${i}`, { ...reviewed, updatedAt: at, bookmarkedAt: at }])
  );

const attempt = {
  category: 'dsa',
  problemId: 'two-sum',
  ts: 1,
  outcome: 'solved',
  durationSec: null,
  hintsUsed: 0,
  confidence: null,
};
const attemptDoc = (db: Firestore, id: string, uid = 'alice') =>
  doc(db, 'users', uid, 'attempts', id);

async function main() {
  // state/{category}
  await expect(true, 'state: create with only the migration marker', () =>
    setDoc(state(alice, 'alice'), { changed: [], migrated: true }, { merge: true })
  );
  await expect(true, 'state: one problem', () => push(alice, { 'two-sum': solved }));
  await expect(true, 'state: 5 new problems in one write', () => push(alice, many(5)));
  await expect(true, 'state: 5 problems over stored ones (worst case)', () =>
    push(alice, many(5, 3))
  );
  await expect(true, 'state: re-send with the same clocks', () =>
    push(alice, { 'two-sum': solved })
  );
  await expect(false, 'state: older status clock than stored', () =>
    push(alice, { 'two-sum': { ...solved, status: 'new', updatedAt: 0 } })
  );
  await expect(true, 'state: newer bookmark clock', () =>
    push(alice, { 'two-sum': { ...solved, bookmarked: true, bookmarkedAt: 5 } })
  );
  await expect(false, 'state: older bookmark clock than stored', () =>
    push(alice, { 'two-sum': { ...solved, bookmarked: false, bookmarkedAt: 4 } })
  );
  await expect(false, 'state: migrated not bool', () =>
    setDoc(state(alice, 'alice'), { changed: [], migrated: 'yes' }, { merge: true })
  );
  await expect(false, 'state: 6 problems in one write', () => push(alice, many(6), 'alice', 'ood'));
  await expect(false, 'state: change not listed in `changed`', () =>
    push(alice, { a: solved, b: solved }, 'alice', 'dsa', ['a'])
  );
  await expect(false, 'state: missing `changed`', () =>
    setDoc(state(alice, 'alice'), { problems: { c: solved } }, { merge: true })
  );
  await expect(true, 'state: owner read', () => getDoc(state(alice, 'alice')));
  await expect(false, 'state: other user read', () => getDoc(state(bob, 'alice')));
  await expect(false, 'state: signed-out read', () => getDoc(state(nobody, 'alice')));
  await expect(false, 'state: other user write', () => push(bob, { x: solved }));
  await expect(false, 'state: unknown category', () =>
    push(alice, { x: solved }, 'alice', 'cooking')
  );
  await expect(false, 'state: bad status', () => push(alice, { x: { ...solved, status: 'done' } }));
  await expect(false, 'state: bookmarked not bool', () =>
    push(alice, { x: { ...solved, bookmarked: 'yes' } })
  );
  await expect(false, 'state: due not int', () => push(alice, { x: { ...solved, due: 'soon' } }));
  await expect(false, 'state: missing field', () => {
    const partial: Record<string, unknown> = { ...solved };
    delete partial.updatedAt;
    return push(alice, { x: partial });
  });
  await expect(false, 'state: extra field', () => push(alice, { x: { ...solved, extra: 1 } }));
  await expect(false, 'state: bad problem id', () => push(alice, { 'a.b': solved }));
  await expect(false, 'state: problems not a map', () =>
    setDoc(state(alice, 'alice'), { problems: 'nope', changed: [] })
  );
  await expect(false, 'state: extra top-level key', () =>
    setDoc(state(alice, 'alice'), { problems: {}, changed: [], hacked: true }, { merge: true })
  );
  await expect(false, 'state: remove a problem', () =>
    setDoc(
      state(alice, 'alice'),
      { problems: { 'two-sum': deleteField() }, changed: ['two-sum'] },
      { merge: true }
    )
  );
  await expect(false, 'state: delete doc', () => deleteDoc(state(alice, 'alice')));

  // attempts/{id}
  await expect(true, 'attempt: create', () => setDoc(attemptDoc(alice, 'a1'), attempt));
  await expect(true, 'attempt: full fields', () =>
    setDoc(attemptDoc(alice, 'a2'), { ...attempt, durationSec: 600, hintsUsed: 2, confidence: 3 })
  );
  await expect(false, 'attempt: rewrite existing', () =>
    setDoc(attemptDoc(alice, 'a1'), { ...attempt, outcome: 'failed' })
  );
  await expect(false, 'attempt: delete', () => deleteDoc(attemptDoc(alice, 'a1')));
  await expect(false, 'attempt: other user', () => setDoc(attemptDoc(bob, 'a3', 'alice'), attempt));
  await expect(false, 'attempt: bad outcome', () =>
    setDoc(attemptDoc(alice, 'a4'), { ...attempt, outcome: 'meh' })
  );
  await expect(false, 'attempt: confidence 5', () =>
    setDoc(attemptDoc(alice, 'a5'), { ...attempt, confidence: 5 })
  );
  await expect(false, 'attempt: negative hints', () =>
    setDoc(attemptDoc(alice, 'a6'), { ...attempt, hintsUsed: -1 })
  );
  await expect(false, 'attempt: missing category', () => {
    const rest: Record<string, unknown> = { ...attempt };
    delete rest.category;
    return setDoc(attemptDoc(alice, 'a7'), rest);
  });
  await expect(true, 'attempt: owner read', () => getDoc(attemptDoc(alice, 'a1')));

  // notes/{category:problemId}
  const note = doc(alice, 'users', 'alice', 'notes', 'dsa:two-sum');
  await expect(true, 'note: create', () => setDoc(note, { body: '# idea', updatedAt: 1 }));
  await expect(true, 'note: update', () => setDoc(note, { body: '# better', updatedAt: 2 }));
  await expect(false, 'note: body not string', () => setDoc(note, { body: 42, updatedAt: 3 }));
  await expect(false, 'note: other user', () =>
    setDoc(doc(bob, 'users', 'alice', 'notes', 'dsa:x'), { body: '', updatedAt: 1 })
  );
  await expect(true, 'note: delete', () => deleteDoc(note));

  // legacy progress/* (read by the migration)
  const legacy = doc(alice, 'users', 'alice', 'progress', 'dsa:two-sum');
  await expect(true, 'legacy: write (old tabs)', () =>
    setDoc(legacy, { is_completed: true, is_bookmarked: false, updated_at: 1 })
  );
  await expect(true, 'legacy: owner read', () => getDoc(legacy));
  await expect(false, 'legacy: other user read', () =>
    getDoc(doc(bob, 'users', 'alice', 'progress', 'dsa:two-sum'))
  );

  await Promise.all(dbs.map(db => terminate(db)));
  if (failures) {
    console.error(`\n${failures} rule check(s) failed`);
    process.exit(1);
  }
  console.log('\nAll rule checks passed');
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
