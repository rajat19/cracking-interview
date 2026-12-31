'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { BookmarkCheck } from 'lucide-react';
import type { ITopicList } from '@/types/topic';
import TopicDifficulty from '@/components/TopicDifficulty';
import { Complexity } from '@/components/Complexity';
import { useProblemLinkTransition } from '@/lib/viewTransition';

interface TopicListItemProps {
  topic: ITopicList;
  href: string;
  isActive: boolean;
  onClick?: () => void;
}

export function TopicListItem({ topic, href, isActive, onClick }: TopicListItemProps) {
  const titleRef = useRef<HTMLSpanElement>(null);
  const transition = useProblemLinkTransition();

  return (
    <Link
      href={href}
      prefetch={false}
      aria-current={isActive ? 'page' : undefined}
      className="group flex min-w-0 items-start gap-3 rounded-md border border-transparent px-3 py-2.5 transition-colors hover:border-hairline hover:bg-raised aria-[current=page]:border-hairline-strong aria-[current=page]:bg-raised aria-[current=page]:shadow-[inset_2px_0_0_var(--accent)]"
      onClick={e => {
        onClick?.();
        transition(e, href, titleRef.current);
      }}
    >
      <span className={`star mt-1.5 ${topic.isCompleted ? 'lit' : ''}`} aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-2">
          <span ref={titleRef} className="line-clamp-2 w-fit text-sm leading-snug text-fg">
            {topic.title}
            {topic.isCompleted && <span className="sr-only">, solved</span>}
            {topic.isBookmarked && <span className="sr-only">, bookmarked</span>}
          </span>
          {topic.isBookmarked && (
            <BookmarkCheck className="size-3.5 shrink-0 text-accent" aria-hidden />
          )}
        </span>
        <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-2xs text-fg-2">
          <TopicDifficulty difficulty={topic.difficulty} />
          {topic.timeComplexity && <span>time {Complexity(topic.timeComplexity)}</span>}
          {topic.spaceComplexity && <span>space {Complexity(topic.spaceComplexity)}</span>}
        </span>
      </span>
    </Link>
  );
}

export default TopicListItem;
