// Local-first progress. localStorage is the source of truth (signed in or out); signed-in
// users sync it with `users/{uid}/state/{category}` (one read per category per page load)
// and the append-only `users/{uid}/attempts` log.
import { useEffect, useState } from 'react';
import { collection, doc, getDoc, getDocs, setDoc } from 'firebase/firestore';
import { db } from '@/integrations/firebase/client';
import { useAuth } from '@/hooks/useAuth';
import type { ITopicCategory } from '@/types/topic';
import {
  type Attempt,
  type CategoryState,
  type LegacyProgressDoc,
  type ProblemState,
  EMPTY_STATE,
  changedEntries,
  fromLegacy,
  mergeStates,
  unionStates,
} from './progressModel';

export type { CategoryState, ProblemState } from './progressModel';

/** Local owner for signed-out progress; it is folded into the account on sign-in. */
const ANON = 'anon';
const CHANGE_EVENT = 'progress-change';
// Firestore rules validate at most this many problems per write (they can't loop).
const MAX_PROBLEMS_PER_WRITE = 5;

type LocalAttempt = { id: string; synced: boolean; attempt: Attempt };

const stateKey = (owner: string, category: ITopicCategory) => `progress:v2:${owner}:${category}`;
// ponytail: whole attempts log in one localStorage key; move to IndexedDB if it nears the ~5 MB quota.
const attemptsKey = (owner: string) => `attempts:v2:${owner}`;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

const writeJson = (key: string, value: unknown) => localStorage.setItem(key, JSON.stringify(value));
const notify = () => globalThis.dispatchEvent(new Event(CHANGE_EVENT));

export function getCategoryProgress(uid: string | null, category: ITopicCategory): CategoryState {
  return readJson<CategoryState>(stateKey(uid ?? ANON, category), {});
}

/** Calls `fn` when local progress changes (this tab, a finished sync, other tabs). */
export function onProgressChange(fn: () => void): () => void {
  globalThis.addEventListener(CHANGE_EVENT, fn);
  globalThis.addEventListener('storage', fn);
  return () => {
    globalThis.removeEventListener(CHANGE_EVENT, fn);
    globalThis.removeEventListener('storage', fn);
  };
}

const stateRef = (uid: string, category: ITopicCategory) =>
  doc(db, 'users', uid, 'state', category);

async function pushStates(uid: string, category: ITopicCategory, entries: CategoryState) {
  const ids = Object.keys(entries);
  for (let i = 0; i < ids.length; i += MAX_PROBLEMS_PER_WRITE) {
    const changed = ids.slice(i, i + MAX_PROBLEMS_PER_WRITE);
    const problems = Object.fromEntries(changed.map(id => [id, entries[id]]));
    // `changed` tells the rules which entries to validate.
    await setDoc(stateRef(uid, category), { problems, changed }, { merge: true });
  }
}

async function flushAttempts(uid: string) {
  const anon = readJson<LocalAttempt[]>(attemptsKey(ANON), []);
  if (anon.length) {
    writeJson(attemptsKey(uid), [...readJson<LocalAttempt[]>(attemptsKey(uid), []), ...anon]);
    localStorage.removeItem(attemptsKey(ANON));
  }
  const pending = readJson<LocalAttempt[]>(attemptsKey(uid), []).filter(a => !a.synced);
  for (const { id, attempt } of pending) {
    const ref = doc(db, 'users', uid, 'attempts', id);
    try {
      await setDoc(ref, attempt);
    } catch (e) {
      // Attempts are create-only, so re-sending one that already landed is denied. Any other
      // denial (signed out mid-flush, say) keeps it pending.
      if ((e as { code?: string }).code !== 'permission-denied') throw e;
      if (!(await getDoc(ref)).exists()) throw e;
    }
    const all = readJson<LocalAttempt[]>(attemptsKey(uid), []);
    writeJson(
      attemptsKey(uid),
      all.map(a => (a.id === id ? { ...a, synced: true } : a))
    );
  }
}

async function doSync(uid: string, category: ITopicCategory) {
  const snap = await getDoc(stateRef(uid, category));
  const stored: CategoryState = snap.get('problems') ?? {};
  const migrated = snap.get('migrated') === true;
  let remote = stored;
  if (!migrated) {
    // Migrate the old per-problem docs. Repeats until the `migrated` marker below lands, so a
    // migration cut off between chunks picks up the rest next time.
    const legacy = await getDocs(collection(db, 'users', uid, 'progress'));
    const fromOld = fromLegacy(
      legacy.docs.map(d => ({ id: d.id, data: d.data() as LegacyProgressDoc })),
      category
    );
    remote = mergeStates(stored, fromOld);
  }
  const anon = getCategoryProgress(null, category);
  const merged = unionStates(mergeStates(remote, getCategoryProgress(uid, category)), anon);
  await pushStates(uid, category, changedEntries(stored, merged));
  if (!migrated) {
    await setDoc(stateRef(uid, category), { changed: [], migrated: true }, { merge: true });
  }
  // Re-merge with local so a toggle made while we were pushing isn't overwritten.
  writeJson(stateKey(uid, category), mergeStates(merged, getCategoryProgress(uid, category)));
  // Keep signed-out edits made while this ran (sign out mid-sync); the next sync folds them in.
  const anonLeft = changedEntries(anon, getCategoryProgress(null, category));
  if (Object.keys(anonLeft).length) writeJson(stateKey(ANON, category), anonLeft);
  else localStorage.removeItem(stateKey(ANON, category));
  notify();
  await flushAttempts(uid);
}

const syncs = new Map<string, { promise: Promise<void>; done: boolean }>();

const anonWaiting = (category: ITopicCategory) =>
  localStorage.getItem(stateKey(ANON, category)) !== null ||
  localStorage.getItem(attemptsKey(ANON)) !== null;

/**
 * Pull, merge and push one category. Concurrent callers share the running sync. It runs once
 * per page load, again if signed-out work is waiting (sign out, toggle, sign back in), and
 * retries on the next call after a failure.
 */
export async function syncCategory(uid: string, category: ITopicCategory): Promise<void> {
  const key = `${uid}:${category}`;
  const current = syncs.get(key);
  if (current && (!current.done || !anonWaiting(category))) return current.promise;
  const run = { promise: doSync(uid, category), done: false };
  syncs.set(key, run);
  run.promise.then(
    () => {
      run.done = true;
    },
    () => {
      syncs.delete(key);
    }
  );
  return run.promise;
}

/** Toggle completion and/or bookmark. Saves locally first; pushes when signed in. */
export async function updateProgress(
  uid: string | null,
  category: ITopicCategory,
  problemId: string,
  updates: { isCompleted?: boolean; isBookmarked?: boolean }
): Promise<void> {
  const now = Date.now();
  const owner = uid ?? ANON;
  const state = getCategoryProgress(uid, category);
  // Only the toggled half gets a new clock, so the other half still merges by its own.
  const next: ProblemState = { ...(state[problemId] ?? EMPTY_STATE) };
  if (updates.isCompleted !== undefined) {
    next.status = updates.isCompleted ? 'solved' : 'new';
    if (updates.isCompleted) next.lastAttemptAt = now;
    next.updatedAt = now;
  }
  if (updates.isBookmarked !== undefined) {
    next.bookmarked = updates.isBookmarked;
    next.bookmarkedAt = now;
  }
  writeJson(stateKey(owner, category), { ...state, [problemId]: next });
  if (updates.isCompleted) {
    const local: LocalAttempt = {
      id: doc(collection(db, 'attempts')).id, // Firestore auto-id, generated offline
      synced: false,
      attempt: {
        category,
        problemId,
        ts: now,
        outcome: 'solved',
        durationSec: null,
        hintsUsed: 0,
        confidence: null,
      },
    };
    writeJson(attemptsKey(owner), [...readJson<LocalAttempt[]>(attemptsKey(owner), []), local]);
  }
  notify();
  if (!uid) return;
  // Migrate/merge first, so this write can't create the state doc ahead of the migration.
  await syncCategory(uid, category);
  try {
    // The sync may have merged in newer remote halves; push what's stored now.
    await pushStates(uid, category, { [problemId]: getCategoryProgress(uid, category)[problemId] });
  } catch (e) {
    if ((e as { code?: string }).code !== 'permission-denied') throw e;
    // The rules refuse a half older than the stored one: another device changed this problem
    // since our last read. A fresh sync merges both sides and pushes the result.
    syncs.delete(`${uid}:${category}`);
    await syncCategory(uid, category);
  }
  await flushAttempts(uid);
}

/** Current user's progress for a category; re-renders on local changes and after sync. */
export function useCategoryProgress(category: ITopicCategory): CategoryState {
  const { user, loading } = useAuth();
  const uid = user?.uid ?? null;
  const [progress, setProgress] = useState<CategoryState>({});

  useEffect(() => {
    if (loading) return;
    const read = () => setProgress(getCategoryProgress(uid, category));
    read();
    const unsubscribe = onProgressChange(read);
    if (uid) syncCategory(uid, category).catch(e => console.error('Progress sync failed:', e));
    return unsubscribe;
  }, [uid, loading, category]);

  return progress;
}
