import type { Metadata } from 'next';
import { getConfig } from '@/config/categoryConfig';
import { CATEGORIES } from '@/lib/topicLoader';
import type { ITopicCategory } from '@/types/topic';

interface PageProps {
  params: Promise<{ category: string }>;
}

export function generateStaticParams() {
  return CATEGORIES.map(category => ({ category }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const cfg = getConfig((await params).category as ITopicCategory);
  return { title: cfg.title, description: cfg.description };
}

// The category home (problem sets, search) is rendered by the layout when no problem is open.
export default function TopicsPage() {
  return null;
}
