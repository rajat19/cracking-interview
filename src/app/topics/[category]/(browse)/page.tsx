import type { Metadata } from 'next';
import { getConfig } from '@/config/categoryConfig';
import { SITE_URL } from '@/config';
import { CATEGORIES } from '@/lib/topicLoader';
import type { ITopicCategory } from '@/types/topic';

interface PageProps {
  params: Promise<{ category: string }>;
}

export function generateStaticParams() {
  return CATEGORIES.map(category => ({ category }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { category } = await params;
  const cfg = getConfig(category as ITopicCategory);
  return {
    title: cfg.title,
    description: cfg.description,
    alternates: { canonical: `${SITE_URL}/topics/${category}/` },
  };
}

// The category home (problem sets, search) is rendered by the layout when no problem is open.
export default function TopicsPage() {
  return null;
}
