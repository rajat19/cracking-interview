// Merge and migration check for the progress model: `pnpm check:progress`.
import assert from 'node:assert/strict';
import {
  type CategoryState,
  type ProblemState,
  EMPTY_STATE,
  changedEntries,
  fromLegacy,
  mergeStates,
  unionStates,
} from '../src/lib/progressModel';

const s = (over: Partial<ProblemState>): ProblemState => ({ ...EMPTY_STATE, ...over });

// Migration: old progress/{category}:{id} docs -> one category's state.
const legacy = [
  { id: 'dsa:two-sum', data: { is_completed: true, is_bookmarked: false, updated_at: 100 } },
  { id: 'dsa:lru-cache', data: { is_completed: false, is_bookmarked: true, updated_at: 200 } },
  { id: 'dsa:untouched', data: { is_completed: false, is_bookmarked: false, updated_at: 300 } },
  {
    id: 'system-design:url-shortener',
    data: { is_completed: true, is_bookmarked: true, updated_at: 400 },
  },
];
const migrated = fromLegacy(legacy, 'dsa');
assert.deepEqual(migrated, {
  'two-sum': s({ status: 'solved', lastAttemptAt: 100, updatedAt: 100, bookmarkedAt: 100 }),
  'lru-cache': s({ bookmarked: true, updatedAt: 200, bookmarkedAt: 200 }),
});
assert.deepEqual(Object.keys(fromLegacy(legacy, 'system-design')), ['url-shortener']);

// Same account, two devices: newer entry wins per problem, both sides' problems kept.
const remote: CategoryState = {
  a: s({ status: 'solved', updatedAt: 10 }),
  b: s({ updatedAt: 50 }),
};
const local: CategoryState = { a: s({ updatedAt: 20 }), c: s({ bookmarked: true, updatedAt: 5 }) };
assert.deepEqual(mergeStates(remote, local), {
  a: s({ updatedAt: 20 }), // un-completed later on this device: respected
  b: s({ updatedAt: 50 }),
  c: s({ bookmarked: true, updatedAt: 5 }),
});
assert.equal(
  mergeStates({ a: s({ updatedAt: 1 }) }, { a: s({ status: 'solved', updatedAt: 1 }) }).a.status,
  'new',
  'tie keeps first'
);

// The bookmark and the rest of an entry merge separately: a bookmark made in a stale tab (or
// before the first sync) keeps a completion from another device, and the other way round.
const solvedElsewhere = { a: s({ status: 'solved', lastAttemptAt: 30, updatedAt: 30 }) };
const bookmarkedHere = { a: s({ bookmarked: true, bookmarkedAt: 40 }) };
const both = s({
  status: 'solved',
  lastAttemptAt: 30,
  updatedAt: 30,
  bookmarked: true,
  bookmarkedAt: 40,
});
assert.deepEqual(mergeStates(solvedElsewhere, bookmarkedHere).a, both);
assert.deepEqual(mergeStates(bookmarkedHere, solvedElsewhere).a, both);
const unbookmarkedLater = { a: s({ status: 'solved', updatedAt: 10, bookmarkedAt: 50 }) };
assert.equal(
  mergeStates(unbookmarkedLater, { a: s({ bookmarked: true, bookmarkedAt: 20, updatedAt: 20 }) }).a
    .bookmarked,
  false,
  'later un-bookmark wins'
);

// Signing in after working signed-out: nothing from either side is lost.
const account: CategoryState = {
  a: s({ status: 'solved', lastAttemptAt: 10, stability: 3, updatedAt: 10 }),
  b: s({ bookmarked: true, updatedAt: 10 }),
};
const signedOut: CategoryState = {
  a: s({ bookmarked: true, updatedAt: 99 }), // newer, but must not un-solve `a`
  b: s({ status: 'solved', lastAttemptAt: 50, stability: 1, updatedAt: 50 }),
  d: s({ status: 'attempted', updatedAt: 7 }),
};
assert.deepEqual(unionStates(account, signedOut), {
  a: s({ status: 'solved', bookmarked: true, lastAttemptAt: 10, stability: 3, updatedAt: 99 }),
  b: s({ status: 'solved', bookmarked: true, lastAttemptAt: 50, stability: 1, updatedAt: 50 }),
  d: s({ status: 'attempted', updatedAt: 7 }),
});
assert.deepEqual(unionStates(account, {}), account);

// Full sign-in sync as doSync() composes it: legacy migration + this browser + signed-out work.
const merged = unionStates(mergeStates(migrated, { 'two-sum': s({ updatedAt: 50 }) }), {
  'lru-cache': s({ status: 'solved', lastAttemptAt: 300, updatedAt: 300 }),
});
assert.equal(
  merged['two-sum'].status,
  'solved',
  'older local entry does not undo migrated progress'
);
assert.deepEqual(
  merged['lru-cache'],
  s({ status: 'solved', bookmarked: true, lastAttemptAt: 300, updatedAt: 300, bookmarkedAt: 200 })
);

// Only entries that differ from remote get pushed.
assert.deepEqual(Object.keys(changedEntries(remote, mergeStates(remote, local))), ['a', 'c']);
assert.deepEqual(changedEntries(remote, remote), {});

console.log('progress model checks passed');
