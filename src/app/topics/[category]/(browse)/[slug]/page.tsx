import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TopicContent } from '@/components/topic/TopicContent';
import { MdxContent } from '@/components/mdx/MdxContent';
import { getConfig } from '@/config/categoryConfig';
import config, { SITE_URL } from '@/config';
import { CATEGORIES, loadTopic, loadTopicsList } from '@/lib/topicLoader';
import { topicPath } from '@/lib/utils';
import type { ITopicCategory } from '@/types/topic';

interface PageProps {
  params: Promise<{ category: string; slug: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return CATEGORIES.flatMap(category =>
    loadTopicsList(category).map(topic => ({ category, slug: topic.id }))
  );
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { category, slug } = await params;
  const topic = loadTopic(category as ITopicCategory, slug);
  if (!topic) return {};
  const title = `${topic.title} (${getConfig(category as ITopicCategory).navigation.label})`;
  const url = `${SITE_URL}${topicPath(category, slug)}`;
  return {
    title,
    description: topic.description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description: topic.description,
      url,
      type: 'article',
      siteName: 'Cracking the Interview',
    },
  };
}

export default async function ProblemPage({ params }: PageProps) {
  const { category, slug } = await params;
  const topic = loadTopic(category as ITopicCategory, slug);
  if (!topic) notFound();
  // The MDX body is rendered here at build time; don't also ship it as a prop. Solutions show
  // as tabs under the problem (DSA) or inline through <MdxCodeTabs> (system design), not both.
  const { content, solutions, ...rest } = topic;
  const typedCategory = category as ITopicCategory;
  return (
    <TopicContent
      topic={config.hasSolutions(typedCategory) ? { ...rest, solutions } : rest}
      category={typedCategory}
    >
      <MdxContent source={content ?? ''} solutions={solutions} />
    </TopicContent>
  );
}
