import type { ITopicCategory, ITopicList } from '@/types/topic';

// Client-side list loader: one lazy chunk per category index, never the full content.
export async function loadTopicsList(category: ITopicCategory): Promise<ITopicList[]> {
  return (await import(`@/generated/${category}-index.json`)).default as ITopicList[];
}
