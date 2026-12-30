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
      <div className="my-6 rounded-lg border border-gray-200 bg-gray-50 p-6 dark:border-gray-700 dark:bg-gray-800">
        <div className="text-sm text-gray-600 dark:text-gray-400">
          <p>💻 Code examples available in repository</p>
          <p className="mt-2 rounded bg-gray-200 px-2 py-1 font-mono text-xs dark:bg-gray-700">
            src/content/{path}/solution.{'{'}ext{'}'}
          </p>
          <p className="mt-1 text-xs">Languages: {langs.join(', ')}</p>
          <p className="mt-2 text-xs text-blue-600 dark:text-blue-400">
            <a
              href={`https://github.com/your-username/cracking-interview/tree/nextjs/src/content/${path}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline"
            >
              View on GitHub →
            </a>
          </p>
        </div>
      </div>
    );
  }

  return (
    <Suspense fallback={null}>
      <SolutionTabs solutions={solutions} showHeader={false} />
    </Suspense>
  );
}
