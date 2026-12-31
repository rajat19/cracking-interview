'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useRouter } from 'next/navigation';
import Navigation from '@/components/Navigation';
import { loadTopicsList } from '@/lib/contentLoader';
import {
  getCachedCategoryProgress,
  preloadUserProgress,
  upsertUserProgress,
} from '@/lib/progressStore';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Bookmark, BookmarkX, ExternalLink, CheckCircle, LogOut } from 'lucide-react';
import TopicDifficulty from '@/components/TopicDifficulty';
import { ITopicCategory, ITopicDifficulty } from '@/types/topic';
import { UserAvatar } from '@/components/UserAvatar';
import { topicPath } from '@/lib/utils';
import { getNavigation } from '@/config/categoryConfig';

interface ProgressItem {
  id: string;
  title: string;
  difficulty: ITopicDifficulty;
  question_type: ITopicCategory;
  description?: string;
}

const Profile = () => {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const [bookmarks, setBookmarks] = useState<ProgressItem[]>([]);
  const [completed, setCompleted] = useState<ProgressItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'bookmarks' | 'completed'>('bookmarks');

  useEffect(() => {
    if (!user) {
      router.push('/auth');
      return;
    }
    fetchProgress();
  }, [user, router]);

  const fetchProgress = useCallback(async () => {
    if (!user) return;
    try {
      const [dsa, system, behavioral, designPattern] = await Promise.all([
        loadTopicsList('dsa'),
        loadTopicsList('system-design'),
        loadTopicsList('behavioral'),
        loadTopicsList('design-pattern'),
      ]);

      const categories = [
        { id: 'dsa' as ITopicCategory, topics: dsa },
        { id: 'system-design' as ITopicCategory, topics: system },
        { id: 'behavioral' as ITopicCategory, topics: behavioral },
        { id: 'design-pattern' as ITopicCategory, topics: designPattern },
      ];

      const allBookmarks: ProgressItem[] = [];
      const allCompleted: ProgressItem[] = [];

      for (const { id: category, topics } of categories) {
        let progress = getCachedCategoryProgress(user.uid, category);
        if (Object.keys(progress).length === 0) {
          progress = await preloadUserProgress(user.uid, category);
        }

        const bookmarkedIds = Object.entries(progress)
          .filter(([, v]) => v.is_bookmarked)
          .map(([topicId]) => topicId);

        const completedIds = Object.entries(progress)
          .filter(([, v]) => v.is_completed)
          .map(([topicId]) => topicId);

        for (const t of topics) {
          if (bookmarkedIds.includes(t.id)) {
            allBookmarks.push({
              id: t.id,
              title: t.title,
              difficulty: t.difficulty,
              question_type: category,
            });
          }
          if (completedIds.includes(t.id)) {
            allCompleted.push({
              id: t.id,
              title: t.title,
              difficulty: t.difficulty,
              question_type: category,
            });
          }
        }
      }

      setBookmarks(allBookmarks);
      setCompleted(allCompleted);
    } catch (error) {
      console.error('Error fetching progress:', error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  const removeBookmark = async (questionId: string, questionType: ITopicCategory) => {
    if (!user) return;
    try {
      await upsertUserProgress(user.uid, questionType, questionId, { isBookmarked: false });
      setBookmarks(prev =>
        prev.filter(b => !(b.id === questionId && b.question_type === questionType))
      );
    } catch (error) {
      console.error('Error removing bookmark:', error);
    }
  };

  if (loading) {
    return (
      <>
        <p className="kicker animate-pulse px-4 py-16 text-center">Loading profile…</p>
      </>
    );
  }

  const items = activeTab === 'bookmarks' ? bookmarks : completed;
  const tabClass =
    'cursor-pointer border-b-2 border-transparent px-1 pb-3 text-xs text-fg-2 transition-colors hover:text-fg aria-selected:border-accent aria-selected:text-fg';

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="flex flex-col gap-10 md:flex-row md:items-start">
        <div className="flex flex-col items-center text-center md:w-56 md:items-start md:text-left">
          <div className="flex size-24 items-center justify-center overflow-hidden rounded-full border border-hairline-strong bg-raised shadow-glow">
            <UserAvatar user={user} size={96} />
          </div>
          <h1 className="mt-5 font-display text-xl leading-none text-fg">
            {user?.displayName || 'User'}
          </h1>
          <p className="mt-2 text-xs text-fg-2">{user?.email}</p>
          <Button variant="outline" size="sm" onClick={signOut} className="mt-5">
            <LogOut aria-hidden />
            Sign out
          </Button>
        </div>

        <div className="w-full min-w-0 flex-1">
          <div
            role="tablist"
            aria-label="Your problems"
            className="mb-6 flex gap-6 border-b border-hairline"
          >
            <button
              role="tab"
              aria-selected={activeTab === 'bookmarks'}
              className={tabClass}
              onClick={() => setActiveTab('bookmarks')}
            >
              Bookmarks <span className="text-fg-3 tabular-nums">{bookmarks.length}</span>
            </button>
            <button
              role="tab"
              aria-selected={activeTab === 'completed'}
              className={tabClass}
              onClick={() => setActiveTab('completed')}
            >
              Solved <span className="text-fg-3 tabular-nums">{completed.length}</span>
            </button>
          </div>

          <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {items.map(item => (
              <li
                key={`${item.question_type}-${item.id}`}
                data-cat={item.question_type}
                className="flex flex-col rounded-lg border border-hairline bg-surface p-4"
              >
                <p className="kicker">{getNavigation(item.question_type).label}</p>
                <h2 className="mt-2 font-display text-lg leading-tight text-fg">{item.title}</h2>
                {item.description && (
                  <p className="mt-2 font-text text-base text-fg-2">{item.description}</p>
                )}
                <div className="mt-auto flex items-center justify-between gap-2 pt-4">
                  <TopicDifficulty difficulty={item.difficulty} />
                  <div className="flex gap-2">
                    <Button asChild variant="outline" size="sm">
                      <Link href={topicPath(item.question_type, item.id)}>
                        <ExternalLink aria-hidden />
                        View
                      </Link>
                    </Button>
                    {activeTab === 'bookmarks' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => removeBookmark(item.id, item.question_type)}
                        aria-label={`Remove bookmark: ${item.title}`}
                      >
                        <BookmarkX aria-hidden />
                      </Button>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>

          {items.length === 0 && (
            <div className="rounded-lg border border-dashed border-hairline-strong px-6 py-12 text-center">
              {activeTab === 'bookmarks' ? (
                <Bookmark className="mx-auto mb-4 size-10 text-fg-3" aria-hidden />
              ) : (
                <CheckCircle className="mx-auto mb-4 size-10 text-fg-3" aria-hidden />
              )}
              <h2 className="font-display text-xl text-fg">
                No {activeTab === 'bookmarks' ? 'bookmarks' : 'solved problems'} yet
              </h2>
              <p className="mt-2 font-text text-base text-fg-2">
                {activeTab === 'bookmarks'
                  ? 'Start bookmarking questions you want to review later!'
                  : 'Start completing questions to track your progress!'}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                <Button asChild variant="outline" size="sm">
                  <Link href="/topics/dsa">Browse DSA</Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link href="/topics/system-design">Browse System Design</Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link href="/topics/behavioral">Browse Behavioral</Link>
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;
