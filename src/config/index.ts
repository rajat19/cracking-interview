import { ITopicCategory } from '@/types/topic';
import { isDifficultyEnabled, isFeatureEnabled, getContentType } from './categoryConfig';

const config = {
  getContentType,
  hasSolutions: (category: ITopicCategory) => isFeatureEnabled(category, 'solutionTabs'),
  showDifficulty: (category: ITopicCategory) => isDifficultyEnabled(category),
  hasIndex: (category: ITopicCategory) => isFeatureEnabled(category, 'index'),
};

export default config;

// Production origin + basePath, for absolute URLs in metadata and the sitemap.
export const SITE_URL = 'https://rajat19.github.io/cracking-interview';
