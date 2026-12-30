import { ITopicCategory } from '@/types/topic';
import { isDifficultyEnabled, isFeatureEnabled } from './categoryConfig';

const config = {
  hasSolutions: (category: ITopicCategory) => isFeatureEnabled(category, 'solutionTabs'),
  showDifficulty: (category: ITopicCategory) => isDifficultyEnabled(category),
};

export default config;

// Production origin + basePath, for absolute URLs in metadata and the sitemap.
export const SITE_URL = 'https://rajat19.github.io/cracking-interview';
