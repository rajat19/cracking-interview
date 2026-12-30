import type { ITopicCategory, ITopicList } from '@/types/topic';

// Client-side list loader: one lazy chunk per category index, never the full content.
export async function loadTopicsList(category: ITopicCategory): Promise<ITopicList[]> {
  return (await import(`@/generated/${category}-index.json`)).default as ITopicList[];
}

// Progress management functions
export function getLocalProgress(
  category: ITopicCategory
): Record<string, { is_completed: boolean; is_bookmarked: boolean }> {
  try {
    const raw = localStorage.getItem(`progress:${category}`);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function updateLocalProgress(
  category: ITopicCategory,
  topicId: string,
  updates: { isCompleted?: boolean; isBookmarked?: boolean }
) {
  const current = getLocalProgress(category);
  const existing = current[topicId] || { is_completed: false, is_bookmarked: false };
  const next = {
    ...current,
    [topicId]: {
      is_completed: updates.isCompleted ?? existing.is_completed,
      is_bookmarked: updates.isBookmarked ?? existing.is_bookmarked,
    },
  };
  localStorage.setItem(`progress:${category}`, JSON.stringify(next));
}
