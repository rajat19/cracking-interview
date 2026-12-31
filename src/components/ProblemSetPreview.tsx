'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { IProblemSet, ITopicList, ITopicCategory } from '@/types/topic';
import TopicListItem from '@/components/TopicListItem';
import { PROBLEM_SET_PREVIEW_LIMIT } from '@/config/problem-sets';
import { topicPath } from '@/lib/utils';

interface ProblemSetPreviewProps {
  problemSet: IProblemSet;
  category: ITopicCategory;
  topicsMap: Map<string, ITopicList>;
}

export function ProblemSetPreview({ problemSet, category, topicsMap }: ProblemSetPreviewProps) {
  const previewTopics = useMemo(() => {
    const topics: ITopicList[] = [];

    // Get the appropriate limit based on screen size (will use CSS to handle responsiveness)
    const limit = PROBLEM_SET_PREVIEW_LIMIT.desktop;

    for (const questionId of problemSet.questions.slice(0, limit)) {
      const topic = topicsMap.get(questionId);
      if (topic) {
        topics.push(topic);
      }
    }

    return topics;
  }, [problemSet.questions, topicsMap]);

  const solved = problemSet.questions.filter(id => topicsMap.get(id)?.isCompleted).length;

  return (
    <section className="rounded-lg border border-hairline bg-surface p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <h2 className="font-display text-xl text-fg">{problemSet.name}</h2>
          <p className="mt-1 font-text text-base text-fg-2">{problemSet.description}</p>
        </div>
        <p className="kicker tabular-nums">
          <span className="text-accent">{solved}</span> / {problemSet.questions.length} solved
        </p>
      </div>

      {/* One grid; below lg only the first PROBLEM_SET_PREVIEW_LIMIT.mobile (4) show. */}
      <div className="mb-4 grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] max-lg:[&>*:nth-child(n+5)]:hidden">
        {previewTopics.map(topic => (
          <TopicListItem
            key={topic.id}
            topic={topic}
            href={topicPath(category, topic.id)}
            isActive={false}
          />
        ))}
      </div>

      {problemSet.questions.length > PROBLEM_SET_PREVIEW_LIMIT.mobile && (
        <Link
          href={`/topics/${category}/problem-sets/${problemSet.id}`}
          className="inline-flex items-center gap-1 text-xs text-accent hover:underline hover:underline-offset-4"
        >
          View all {problemSet.questions.length} problems
          <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      )}
    </section>
  );
}
