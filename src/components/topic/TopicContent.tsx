'use client';

import { useEffect, useState, useMemo, lazy, Suspense, type ReactNode } from 'react';
import { CheckCircle, Circle, Bookmark, BookmarkCheck, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ITopic, ITopicCategory } from '@/types/topic';
import { updateLocalProgress } from '@/lib/contentLoader';
const SolutionTabs = lazy(() => import('@/components/SolutionTabs'));
import { PlatformLinks } from '@/components/topic/PlatformLinks';
import { useAuth } from '@/hooks/useAuth';
import { getUserProgress, upsertUserProgress } from '@/lib/progressStore';
import { useRouter } from 'next/navigation';
import TopicDifficulty from '@/components/TopicDifficulty';
import config from '@/config';
import { getNavigation } from '@/config/categoryConfig';
import Image from 'next/image';
import { Complexity } from '@/components/Complexity';
import { useDocs } from '@/components/layout/DocsLayout';

import COMPANIES, { companyIconSrc } from '@/config/companies';

interface TopicContentProps {
  topic: ITopic;
  category: ITopicCategory;
  // Server-rendered MDX body
  children: ReactNode;
}

export function TopicContent({ topic, category, children }: TopicContentProps) {
  const { onProgressUpdate, onFilterByTag, onFilterByCompany } = useDocs();
  const [isCompleted, setIsCompleted] = useState(topic.isCompleted || false);
  const [isBookmarked, setIsBookmarked] = useState(topic.isBookmarked || false);
  const [activeLanguage, setActiveLanguage] = useState<string | null>(null);
  const { user } = useAuth();
  const router = useRouter();
  const [copied, setCopied] = useState(false);

  // Convert companies array to Set for O(1) lookup performance
  const companiesSet = useMemo(() => new Set(topic.companies || []), [topic.companies]);

  const toggleComplete = async () => {
    if (!user) {
      router.push('/auth');
      return;
    }
    const newCompleted = !isCompleted;
    setIsCompleted(newCompleted);
    await updateProgress(topic.id, { isCompleted: newCompleted });
  };

  const toggleBookmark = async () => {
    if (!user) {
      router.push('/auth');
      return;
    }
    const newBookmarked = !isBookmarked;
    setIsBookmarked(newBookmarked);
    await updateProgress(topic.id, { isBookmarked: newBookmarked });
  };

  const handleShare = async () => {
    try {
      const shareUrl = window.location.href;
      if (navigator.share) {
        await navigator.share({
          title: topic.title,
          text: `Check out this topic: ${topic.title}`,
          url: shareUrl,
        });
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }
    } catch (_) {
      // no-op on user cancel or errors
    }
  };

  const updateProgress = async (
    questionId: string,
    updates: { isCompleted?: boolean; isBookmarked?: boolean }
  ) => {
    try {
      if (user) {
        await upsertUserProgress(user.uid, category, questionId, updates);
      } else {
        updateLocalProgress(category, questionId, updates);
      }
      onProgressUpdate();
    } catch (error) {
      console.error('Error updating progress:', error);
    }
  };

  // Initialize the default active solution language when topic changes
  useEffect(() => {
    if (topic.solutions && Object.keys(topic.solutions).length > 0) {
      const first = Object.values(topic.solutions)[0]?.language ?? null;
      setActiveLanguage(first);
    } else {
      setActiveLanguage(null);
    }
  }, [topic.id, topic.solutions]);

  // Load initial user progress if signed in
  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!user) return;
      try {
        const doc = await getUserProgress(user.uid, category, topic.id);
        if (!mounted || !doc) return;
        setIsCompleted(!!doc.is_completed);
        setIsBookmarked(!!doc.is_bookmarked);
      } catch (e) {
        // no-op
      }
    })();
    return () => {
      mounted = false;
    };
  }, [user, category, topic.id]);

  const hasComplexity = topic.timeComplexity || topic.spaceComplexity;

  return (
    <article className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
      <header className="mb-8">
        <p className="kicker">{getNavigation(category).label}</p>
        <h1 className="vt-problem-title mt-3 w-fit font-display text-[clamp(40px,4.6vw,68px)] leading-none tracking-[-.015em] text-fg">
          {topic.title}
        </h1>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-fg-2">
            <TopicDifficulty difficulty={topic.difficulty} />
            {hasComplexity && (
              <dl className="flex gap-4">
                {topic.timeComplexity && (
                  <div className="flex gap-1.5">
                    <dt>time</dt>
                    <dd className="text-accent">{Complexity(topic.timeComplexity)}</dd>
                  </div>
                )}
                {topic.spaceComplexity && (
                  <div className="flex gap-1.5">
                    <dt>space</dt>
                    <dd className="text-accent">{Complexity(topic.spaceComplexity)}</dd>
                  </div>
                )}
              </dl>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleShare}>
              <Share2 aria-hidden />
              <span aria-live="polite">{copied ? 'Link copied' : 'Share'}</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={toggleBookmark}
              aria-pressed={isBookmarked}
              aria-label="Bookmark"
            >
              {isBookmarked ? <BookmarkCheck aria-hidden /> : <Bookmark aria-hidden />}
            </Button>
            <Button variant="outline" size="sm" onClick={toggleComplete} aria-pressed={isCompleted}>
              {isCompleted ? <CheckCircle aria-hidden /> : <Circle aria-hidden />}
              {isCompleted ? 'Solved' : 'Mark solved'}
            </Button>
          </div>
        </div>
      </header>

      {/* Hidden when the problem has no tags, companies or platform links. */}
      <div className="mb-8 space-y-3 border-y border-hairline py-4 empty:hidden">
        {topic.tags && topic.tags.length > 0 && (
          <section className="flex flex-col gap-2 sm:flex-row sm:items-baseline">
            <h2 className="kicker shrink-0 sm:w-36">Related topics</h2>
            <div className="flex flex-wrap gap-1.5">
              {topic.tags.map((relatedTopic, index) => (
                <button
                  key={index}
                  className="chip cursor-pointer"
                  onClick={() => onFilterByTag?.(relatedTopic)}
                  title={`Filter by ${relatedTopic}`}
                >
                  {relatedTopic}
                </button>
              ))}
            </div>
          </section>
        )}

        {topic.companies && topic.companies.length > 0 && (
          <section className="flex flex-col gap-2 sm:flex-row sm:items-baseline">
            <h2 className="kicker shrink-0 sm:w-36">Companies</h2>
            <div className="flex flex-wrap gap-1.5">
              {COMPANIES.map(company => {
                if (!companiesSet.has(company.identifier)) return null;

                return (
                  <button
                    className="chip cursor-pointer"
                    key={company.identifier}
                    onClick={() => onFilterByCompany?.(company.identifier)}
                    title={`Filter by ${company.label}`}
                  >
                    <Image
                      src={companyIconSrc(company)}
                      alt=""
                      width={12}
                      height={12}
                      className="size-3"
                    />
                    {company.label}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        <PlatformLinks topic={topic} />
      </div>

      {/* Content */}
      {children}

      {topic.examples && topic.examples.length > 0 && (
        <section className="mt-8">
          <h2 className="kicker mb-3">Examples</h2>
          <div className="space-y-3">
            {topic.examples.map((example, index) => (
              <pre
                key={index}
                className="rounded-lg border border-hairline bg-surface p-4 font-mono text-xs whitespace-pre-wrap text-fg"
              >
                {example}
              </pre>
            ))}
          </div>
        </section>
      )}

      {/* Solutions */}
      {config.hasSolutions(category) &&
        topic.solutions &&
        Object.keys(topic.solutions).length > 0 && (
          <Suspense fallback={<p className="mt-10 text-xs text-fg-2">Loading solutions…</p>}>
            <SolutionTabs solutions={topic.solutions} />
          </Suspense>
        )}
    </article>
  );
}
