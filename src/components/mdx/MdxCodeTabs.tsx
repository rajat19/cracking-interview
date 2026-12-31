'use client';

import { lazy, Suspense } from 'react';
import { ISolutionEntry } from '@/types/topic';

// Lazy so the syntax highlighter isn't in the initial bundle of every problem page
// (MdxContent references this component for all posts; few use it).
const SolutionTabs = lazy(() => import('@/components/SolutionTabs'));

interface MdxCodeTabsProps {
  langs: string[];
  path: string;
  // Files from this path's code folder, loaded at build time by MdxContent
  solutions: Record<string, ISolutionEntry>;
}

export function MdxCodeTabs({ langs, path, solutions }: MdxCodeTabsProps) {
  if (Object.keys(solutions).length === 0) {
    return (
      <div className="not-prose my-6 rounded-lg border border-dashed border-hairline-strong p-5 font-mono text-xs text-fg-2">
        <p>Code examples available in the repository</p>
        <p className="mt-2 text-fg">
          src/content/{path}/solution.{'{'}ext{'}'}
        </p>
        <p className="mt-1">Languages: {langs.join(', ')}</p>
      </div>
    );
  }

  return (
    <Suspense fallback={null}>
      <SolutionTabs solutions={solutions} showHeader={false} />
    </Suspense>
  );
}
