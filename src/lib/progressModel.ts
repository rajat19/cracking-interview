// Pure progress model: types, merge and legacy migration. No browser or Firebase imports,
// so scripts/check-progress.ts can run it under plain Node.
import type { ITopicCategory } from '@/types/topic';

export type ProblemStatus = 'new' | 'attempted' | 'solved';

/** One problem's entry in `users/{uid}/state/{category}.problems`. Every field is always present. */
export interface ProblemState {
  status: ProblemStatus;
  bookmarked: boolean;
  // FSRS scheduling (#12). Null until a review has been scheduled.
  due: number | null; // epoch ms
  stability: number | null;
  difficulty: number | null;
  lastAttemptAt: number | null; // epoch ms
  // Last-write-wins clocks (epoch ms), one per half of the entry, so a bookmark and a
  // completion made on different devices both survive the merge.
  updatedAt: number; // status, FSRS fields and lastAttemptAt
  bookmarkedAt: number; // bookmarked
}

/** problemId -> state, for one category. */
export type CategoryState = Record<string, ProblemState>;

export type AttemptOutcome = 'solved' | 'partial' | 'failed';

/** `users/{uid}/attempts/{id}`: append-only, never rewritten. */
export interface Attempt {
  category: ITopicCategory;
  problemId: string;
  ts: number; // epoch ms
  outcome: AttemptOutcome;
  durationSec: number | null;
  hintsUsed: number;
  confidence: 1 | 2 | 3 | 4 | null; // FSRS rating: again, hard, good, easy
}

/** `users/{uid}/notes/{category}:{problemId}`: markdown notes. UI comes later. */
export interface Note {
  body: string;
  updatedAt: number;
}

/** Shape of the old `users/{uid}/progress/{category}:{topicId}` docs. */
export interface LegacyProgressDoc {
  is_completed: boolean;
  is_bookmarked: boolean;
  updated_at: number;
}

export const EMPTY_STATE: ProblemState = {
  status: 'new',
  bookmarked: false,
  due: null,
  stability: null,
  difficulty: null,
  lastAttemptAt: null,
  updatedAt: 0,
  bookmarkedAt: 0,
};

/**
 * Same account on two devices: per problem the newer side wins, separately for the bookmark
 * and for everything else (ties keep `a`).
 */
export function mergeStates(a: CategoryState, b: CategoryState): CategoryState {
  const out = { ...a };
  for (const [id, y] of Object.entries(b)) {
    const x = out[id];
    if (!x) {
      out[id] = y;
      continue;
    }
    const rest = y.updatedAt > x.updatedAt ? y : x;
    const mark = y.bookmarkedAt > x.bookmarkedAt ? y : x;
    out[id] = { ...rest, bookmarked: mark.bookmarked, bookmarkedAt: mark.bookmarkedAt };
  }
  return out;
}

const RANK: Record<ProblemStatus, number> = { new: 0, attempted: 1, solved: 2 };

const maxOrNull = (x: number | null, y: number | null) =>
  x === null ? y : y === null ? x : Math.max(x, y);

/**
 * Signed-out work joining an account: keep progress from both sides
 * (furthest status, bookmark if either has it), so signing in late never loses anything.
 */
export function unionStates(a: CategoryState, b: CategoryState): CategoryState {
  const out = { ...a };
  for (const [id, y] of Object.entries(b)) {
    const x = out[id];
    if (!x) {
      out[id] = y;
      continue;
    }
    // ponytail: FSRS fields come from whichever side reviewed last; #12 can replay the attempts log instead.
    const fsrs = (y.lastAttemptAt ?? 0) > (x.lastAttemptAt ?? 0) ? y : x;
    out[id] = {
      status: RANK[y.status] > RANK[x.status] ? y.status : x.status,
      bookmarked: x.bookmarked || y.bookmarked,
      due: fsrs.due,
      stability: fsrs.stability,
      difficulty: fsrs.difficulty,
      lastAttemptAt: maxOrNull(x.lastAttemptAt, y.lastAttemptAt),
      updatedAt: Math.max(x.updatedAt, y.updatedAt),
      bookmarkedAt: Math.max(x.bookmarkedAt, y.bookmarkedAt),
    };
  }
  return out;
}

/** Entries of `next` that differ from `base`: what a sync has to push. */
export function changedEntries(base: CategoryState, next: CategoryState): CategoryState {
  const out: CategoryState = {};
  for (const [id, s] of Object.entries(next)) {
    if (JSON.stringify(s) !== JSON.stringify(base[id])) out[id] = s;
  }
  return out;
}

/** Convert old `progress/{category}:{topicId}` docs into one category's state. */
export function fromLegacy(
  docs: { id: string; data: LegacyProgressDoc }[],
  category: ITopicCategory
): CategoryState {
  const prefix = `${category}:`;
  const out: CategoryState = {};
  for (const { id, data } of docs) {
    if (!id.startsWith(prefix) || (!data.is_completed && !data.is_bookmarked)) continue;
    out[id.slice(prefix.length)] = {
      ...EMPTY_STATE,
      status: data.is_completed ? 'solved' : 'new',
      bookmarked: !!data.is_bookmarked,
      // Best guess at when it was solved, so spaced repetition has a starting point.
      lastAttemptAt: data.is_completed ? data.updated_at : null,
      updatedAt: data.updated_at,
      bookmarkedAt: data.updated_at,
    };
  }
  return out;
}
