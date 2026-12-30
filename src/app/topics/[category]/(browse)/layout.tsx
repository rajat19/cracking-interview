import type { ReactNode } from 'react';
import { DocsLayout } from '@/components/layout/DocsLayout';
import { getConfig } from '@/config/categoryConfig';
import { loadTopicsList } from '@/lib/topicLoader';
import type { ITopicCategory } from '@/types/topic';

interface LayoutProps {
  children: ReactNode;
  params: Promise<{ category: string }>;
}

// Shared by the category page and every problem page, so the sidebar keeps its
// filters and scroll position while moving between problems.
export default async function BrowseLayout({ children, params }: LayoutProps) {
  const category = (await params).category as ITopicCategory;
  const cfg = getConfig(category);
  return (
    <DocsLayout
      title={cfg.title}
      description={cfg.description}
      category={category}
      topics={loadTopicsList(category)}
    >
      {children}
    </DocsLayout>
  );
}
