'use client';

import { useMemo } from 'react';
import type { ITopicCategory, ITopicList } from '@/types/topic';
import { getProblemSets } from '@/config/problem-sets';
import { ProblemSetPreview } from './ProblemSetPreview';

interface ProblemSetsHomeProps {
  category: ITopicCategory;
  topicsWithProgress: ITopicList[];
}

export function ProblemSetsHome({ category, topicsWithProgress }: ProblemSetsHomeProps) {
  const problemSets = useMemo(() => getProblemSets(category), [category]);

  const topicsMap = useMemo(() => {
    const map = new Map<string, ITopicList>();
    topicsWithProgress.forEach(topic => {
      map.set(topic.id, topic);
    });
    return map;
  }, [topicsWithProgress]);

  if (problemSets.length === 0) {
    return null;
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
      <header>
        <p className="kicker">Problem sets · {problemSets.length}</p>
        <h1 className="mt-3 font-display text-2xl text-fg sm:text-3xl">
          Curated <em className="text-accent">Problem Sets</em>
        </h1>
        <p className="mt-3 max-w-2xl font-text text-prose text-fg-2">
          Start with these carefully curated collections to master coding interview patterns
        </p>
      </header>

      {problemSets.map(problemSet => (
        <ProblemSetPreview
          key={problemSet.id}
          problemSet={problemSet}
          category={category}
          topicsMap={topicsMap}
        />
      ))}
    </div>
  );
}
