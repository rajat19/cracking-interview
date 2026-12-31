import type { ReactNode } from 'react';

interface LayoutProps {
  children: ReactNode;
  params: Promise<{ category: string }>;
}

// Sets the category's phosphor (--accent) for everything under /topics/<category>/.
export default async function CategoryLayout({ children, params }: LayoutProps) {
  const { category } = await params;
  return <div data-cat={category}>{children}</div>;
}
