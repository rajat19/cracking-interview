import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/config';
import { getProblemSets } from '@/config/problem-sets';
import { CATEGORIES, loadTopicsList } from '@/lib/topicLoader';
import { topicPath } from '@/lib/utils';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    '/',
    ...CATEGORIES.flatMap(category => [
      `/topics/${category}/`,
      ...getProblemSets(category).map(set => `/topics/${category}/problem-sets/${set.id}/`),
      ...loadTopicsList(category).map(topic => topicPath(category, topic.id)),
    ]),
  ];
  return paths.map(p => ({ url: `${SITE_URL}${p}` }));
}
