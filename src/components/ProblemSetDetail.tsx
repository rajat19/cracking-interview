'use client';

import { useMemo, useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import type { IProblemSet, ITopicList, ITopicCategory, ITopicDifficulty } from '@/types/topic';
import TopicListItem from '@/components/TopicListItem';
import { Button } from '@/components/ui/button';
import DifficultyFilter from '@/components/filters/DifficultyFilter';
import { useAuth } from '@/hooks/useAuth';
import { getLocalProgress } from '@/lib/contentLoader';
import { preloadUserProgress, getCachedCategoryProgress } from '@/lib/progressStore';
import { topicPath } from '@/lib/utils';
import { getName } from '@/config/categoryConfig';

interface ProblemSetDetailProps {
  problemSet: IProblemSet;
  allTopics: ITopicList[];
  category: ITopicCategory;
}

export function ProblemSetDetail({ problemSet, allTopics, category }: ProblemSetDetailProps) {
  const router = useRouter();
  const { user } = useAuth();
  const [userProgress, setUserProgress] = useState<
    Record<string, { is_completed: boolean; is_bookmarked: boolean }>
  >({});
  const [difficultyFilter, setDifficultyFilter] = useState<ITopicDifficulty>('all');

  const fetchUserProgress = useCallback(async (): Promise<void> => {
    if (user) {
      const cached = getCachedCategoryProgress(user.uid, category);
      if (Object.keys(cached).length > 0) {
        setUserProgress(cached);
      } else {
        const loaded = await preloadUserProgress(user.uid, category);
        setUserProgress(loaded);
      }
    } else {
      const progress = getLocalProgress(category);
      setUserProgress(progress);
    }
  }, [category, user]);

  useEffect(() => {
    fetchUserProgress();
  }, [fetchUserProgress]);

  const topicsMap = useMemo(() => {
    const map = new Map<string, ITopicList>();
    allTopics.forEach(topic => {
      map.set(topic.id, topic);
    });
    return map;
  }, [allTopics]);

  const orderedTopics = useMemo(() => {
    const topics: ITopicList[] = [];

    for (const questionId of problemSet.questions) {
      const topic = topicsMap.get(questionId);
      if (topic) {
        topics.push({
          ...topic,
          isCompleted: userProgress[topic.id]?.is_completed || false,
          isBookmarked: userProgress[topic.id]?.is_bookmarked || false,
        });
      }
    }

    return topics;
  }, [problemSet.questions, topicsMap, userProgress]);

  const filteredTopics = useMemo(() => {
    return orderedTopics.filter(topic => {
      const matchesDifficulty = difficultyFilter === 'all' || topic.difficulty === difficultyFilter;
      return matchesDifficulty;
    });
  }, [orderedTopics, difficultyFilter]);

  const completedCount = filteredTopics.filter(t => t.isCompleted).length;
  const progressPercentage =
    orderedTopics.length > 0 ? Math.round((completedCount / orderedTopics.length) * 100) : 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-10">
      <header className="mb-8">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push(`/topics/${category}`)}
          className="mb-6 -ml-2.5"
        >
          <ArrowLeft aria-hidden />
          Back to {getName(category)}
        </Button>

        <p className="kicker">Problem set · {orderedTopics.length} problems</p>
        <h1 className="mt-3 font-display text-3xl text-fg sm:text-[clamp(56px,6vw,88px)] sm:leading-[.95]">
          {problemSet.name}
        </h1>
        <p className="mt-4 max-w-2xl font-text text-prose text-fg-2">{problemSet.description}</p>

        <div className="mt-6 max-w-xl">
          <div className="flex items-baseline justify-between gap-4 text-xs">
            <span className="text-fg tabular-nums">
              <span className="text-accent">{completedCount}</span> / {filteredTopics.length} solved
            </span>
            <span className="text-fg-2 tabular-nums">{progressPercentage}%</span>
          </div>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-hairline" aria-hidden>
            <div
              className="h-full rounded-full bg-accent shadow-glow transition-[width] duration-(--t-slow)"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
        </div>
      </header>

      <div className="mb-4 max-w-md">
        <DifficultyFilter
          difficultyFilter={difficultyFilter}
          onChangeDifficulty={setDifficultyFilter}
        />
      </div>

      <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fill,minmax(14rem,1fr))]">
        {filteredTopics.map(topic => (
          <TopicListItem
            key={topic.id}
            topic={topic}
            href={topicPath(category, topic.id)}
            isActive={false}
          />
        ))}
      </div>

      {filteredTopics.length === 0 && (
        <p className="rounded-lg border border-dashed border-hairline-strong p-8 text-center text-sm text-fg-2">
          {difficultyFilter === 'all'
            ? 'No topics found in this problem set.'
            : `No ${difficultyFilter} problems in this set. Try another difficulty.`}
        </p>
      )}
    </div>
  );
}
