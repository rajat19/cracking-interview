import type { ITopic, ITopicCategory, ITopicList } from '@/types/topic';
import {
  loadTopicsList as loadUnifiedTopicsList,
  loadTopic as loadUnifiedTopic,
  clearTopicCache,
} from './topicLoader';

// Load topic metadata (title, difficulty, etc.) without full content
export async function loadTopicsList(category: ITopicCategory): Promise<ITopicList[]> {
  return loadUnifiedTopicsList(category);
}

// Load a specific topic with full content and solutions
export async function loadTopic(category: ITopicCategory, topicId: string): Promise<ITopic | null> {
  return loadUnifiedTopic(category, topicId);
}

// Clear cache when needed
export function clearTopicsCache(category?: ITopicCategory) {
  clearTopicCache(category);
}
