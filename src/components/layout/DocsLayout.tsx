'use client';

import {
  createContext,
  useContext,
  useState,
  useMemo,
  useEffect,
  useCallback,
  useRef,
  type ReactNode,
} from 'react';
import { useParams, usePathname, useRouter } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import FiltersControls from '@/components/filters/FiltersControls';
import { ITopicDifficulty, ITopicList, ITopicCategory } from '@/types/topic';
import { useAuth } from '@/hooks/useAuth';
import { getLocalProgress } from '@/lib/contentLoader';
import { preloadUserProgress, getCachedCategoryProgress } from '@/lib/progressStore';
import { cn, topicPath } from '@/lib/utils';

import TopicListItem from '@/components/TopicListItem';
import TopicDefault from '@/components/topic/TopicDefault';
import SearchSuggest from '@/components/filters/SearchSuggest';
import { ProblemSetsHome } from '@/components/ProblemSetsHome';
import { hasProblemSets } from '@/config/problem-sets';
import { getNavigation } from '@/config/categoryConfig';

interface DocsContextValue {
  onProgressUpdate: () => Promise<void>;
  onFilterByTag: (tag: string) => void;
  onFilterByCompany: (company: string) => void;
}

// Lets the server-rendered problem page (children) reach the sidebar's state.
const DocsContext = createContext<DocsContextValue | null>(null);

export const useDocs = () => {
  const ctx = useContext(DocsContext);
  if (!ctx) throw new Error('useDocs must be used inside DocsLayout');
  return ctx;
};

interface DocsLayoutProps {
  title: string;
  description: string;
  category: ITopicCategory;
  topics: ITopicList[];
  // The problem page, when a problem is open
  children: ReactNode;
}

export function DocsLayout({ title, description, category, topics, children }: DocsLayoutProps) {
  const { user } = useAuth();
  const [userProgress, setUserProgress] = useState<
    Record<string, { is_completed: boolean; is_bookmarked: boolean }>
  >({});
  const [searchQuery, setSearchQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState<ITopicDifficulty>('all');
  const [topicTagFilter, setTopicTagFilter] = useState<string>('');
  const [companyFilter, setCompanyFilter] = useState<string>('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { slug } = useParams<{ slug?: string }>();
  const pathname = usePathname();
  const { push, replace } = useRouter();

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

  // Read filters from the URL on mount and on Back/Forward. Not useSearchParams: that would
  // make this whole layout client-only in the static export and drop the problem content
  // from the HTML.
  useEffect(() => {
    const readFilters = () => {
      const params = new URLSearchParams(window.location.search);
      setTopicTagFilter(params.get('topic') || '');
      setCompanyFilter(params.get('company') || '');
    };
    readFilters();

    // Legacy links: /topics/<category>/?t=<id> -> /topics/<category>/<id>/
    const params = new URLSearchParams(window.location.search);
    const legacyId = params.get('t');
    if (!slug && legacyId && topics.some(t => t.id === legacyId)) {
      params.delete('t');
      const qs = params.toString();
      replace(`${topicPath(category, legacyId)}${qs ? `?${qs}` : ''}`);
    }

    window.addEventListener('popstate', readFilters);
    return () => window.removeEventListener('popstate', readFilters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const topicsWithProgress = useMemo(() => {
    return topics.map(topic => ({
      ...topic,
      isCompleted: userProgress[topic.id]?.is_completed || false,
      isBookmarked: userProgress[topic.id]?.is_bookmarked || false,
    }));
  }, [topics, userProgress]);

  // Problem links carry the active filters, as the old ?t= URLs did.
  const filterQuery = new URLSearchParams(
    Object.entries({ topic: topicTagFilter, company: companyFilter }).filter(([, v]) => v)
  ).toString();
  const topicHref = (topicId: string) =>
    `${topicPath(category, topicId)}${filterQuery ? `?${filterQuery}` : ''}`;

  const handleTopicSelect = (topicId: string) => {
    push(topicHref(topicId));
    setSidebarOpen(false);
  };

  const filteredTopics = useMemo(() => {
    return topicsWithProgress.filter(topic => {
      const matchesSearch = topic.title.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesDifficulty = difficultyFilter === 'all' || topic.difficulty === difficultyFilter;
      const matchesTopicTag =
        !topicTagFilter ||
        (topic.tags || []).map(t => t.toLowerCase()).includes(topicTagFilter.toLowerCase());
      const matchesCompany =
        !companyFilter ||
        (topic.companies || []).map(c => c.toLowerCase()).includes(companyFilter.toLowerCase());
      return matchesSearch && matchesDifficulty && matchesTopicTag && matchesCompany;
    });
  }, [topicsWithProgress, searchQuery, difficultyFilter, topicTagFilter, companyFilter]);

  const searchSuggestions = useMemo(
    () =>
      searchQuery.trim() === ''
        ? []
        : topicsWithProgress
            .filter(t => t.title.toLowerCase().includes(searchQuery.toLowerCase()))
            .slice(0, 20)
            .map(t => ({ id: t.id, title: t.title })),
    [topicsWithProgress, searchQuery]
  );

  const { allTags, allCompanies } = useMemo(() => {
    const tagSet = new Set<string>();
    const companySet = new Set<string>();
    for (const t of topics) {
      (t.tags || []).forEach(tag => tag && tagSet.add(tag));
      (t.companies || []).forEach(comp => comp && companySet.add(comp));
    }
    return {
      allTags: Array.from(tagSet).sort((a, b) => a.localeCompare(b)),
      allCompanies: Array.from(companySet).sort((a, b) => a.localeCompare(b)),
    };
  }, [topics]);

  // Keep filters in the URL for shareability; empty values are dropped.
  const updateSearchParams = (updates: Record<string, string>) => {
    const next = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(updates)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    const qs = next.toString();
    replace(qs ? `${pathname}?${qs}` : pathname);
  };

  const handleSetTopicTagFilter = (value: string) => {
    setTopicTagFilter(value);
    updateSearchParams({ topic: value });
  };

  const handleSetCompanyFilter = (value: string) => {
    setCompanyFilter(value);
    updateSearchParams({ company: value });
  };

  const handleClearFilters = () => {
    setTopicTagFilter('');
    setCompanyFilter('');
    updateSearchParams({ topic: '', company: '' });
  };

  // A chip opens the list only where it is a drawer (below Tailwind's lg); on desktop the
  // list is already on screen and an "open" drawer would grab focus back on close.
  const openDrawer = () => {
    if (!window.matchMedia('(min-width: 64rem)').matches) setSidebarOpen(true);
  };
  const docsContext: DocsContextValue = {
    onProgressUpdate: fetchUserProgress,
    onFilterByTag: tag => {
      handleSetTopicTagFilter(tag);
      openDrawer();
    },
    onFilterByCompany: company => {
      handleSetCompanyFilter(company);
      openDrawer();
    },
  };

  const completedCount = topicsWithProgress.filter(t => t.isCompleted).length;
  const progressPercentage =
    topicsWithProgress.length > 0
      ? Math.round((completedCount / topicsWithProgress.length) * 100)
      : 0;

  // Below lg the list is a drawer: Escape closes it, opening it moves focus inside (it turns
  // visible at once on open; visibility only waits for the slide on close), and closing it
  // gives focus back to whatever opened it: the Problems button or a topic/company chip.
  const openRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const asideRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!sidebarOpen) return;
    const aside = asideRef.current;
    const active = document.activeElement;
    // Safari doesn't focus a clicked button, so fall back to the Problems button.
    const opener =
      active instanceof HTMLElement && active !== document.body ? active : openRef.current;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setSidebarOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      // Only when focus is still in the drawer or lost; a problem link has already moved it.
      const now = document.activeElement;
      const stranded = now === document.body || !!aside?.contains(now);
      if (stranded && opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [sidebarOpen]);

  // Following a problem replaces the page, and with it any chip that opened the drawer,
  // so focus lands on the Problems button, which stays.
  const closeForProblem = () => {
    if (!sidebarOpen) return;
    openRef.current?.focus({ preventScroll: true });
    setSidebarOpen(false);
  };

  const home = hasProblemSets(category) ? (
    <ProblemSetsHome category={category} topicsWithProgress={topicsWithProgress} />
  ) : (
    <TopicDefault />
  );

  return (
    <DocsContext.Provider value={docsContext}>
      <div className="lg:grid lg:h-[calc(100dvh-var(--masthead-h))] lg:grid-cols-[20rem_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)]">
        <div className="sticky top-(--masthead-h) z-30 flex items-center gap-3 border-b border-hairline bg-bg/85 px-4 py-2 backdrop-blur-md lg:hidden">
          <Button
            ref={openRef}
            variant="outline"
            size="sm"
            onClick={() => setSidebarOpen(true)}
            aria-expanded={sidebarOpen}
            aria-controls="docs-sidebar"
          >
            <Menu aria-hidden />
            Problems
          </Button>
          <span className="kicker truncate">
            {getNavigation(category).label} · {completedCount}/{topicsWithProgress.length} solved
          </span>
        </div>

        {sidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-bg/70 backdrop-blur-sm lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-hidden
          />
        )}

        <aside
          ref={asideRef}
          id="docs-sidebar"
          aria-label={`${title} problems`}
          className={cn(
            'fixed inset-y-0 left-0 z-50 flex w-[min(20rem,88vw)] flex-col border-r border-hairline bg-surface transition-[translate,visibility] duration-(--t-base) lg:visible lg:static lg:z-auto lg:w-auto lg:translate-x-0 lg:bg-transparent',
            sidebarOpen
              ? 'visible translate-x-0 transition-[translate]'
              : 'invisible -translate-x-full'
          )}
        >
          <div className="border-b border-hairline p-4">
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-display text-xl leading-none text-fg">{title}</h2>
              <Button
                ref={closeRef}
                variant="ghost"
                size="icon"
                className="-mt-2 -mr-2 lg:hidden"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close problem list"
              >
                <X aria-hidden />
              </Button>
            </div>
            <p className="mt-2 font-text text-sm leading-snug text-fg-2">{description}</p>

            <div className="mt-4">
              <div className="flex justify-between text-2xs">
                <span className="kicker">Progress</span>
                <span className="text-fg tabular-nums">
                  {completedCount}
                  <span className="text-fg-2"> / {topicsWithProgress.length} solved</span>
                </span>
              </div>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-hairline" aria-hidden>
                <div
                  className="h-full rounded-full bg-accent shadow-glow transition-[width] duration-(--t-slow)"
                  style={{ width: `${progressPercentage}%` }}
                />
              </div>
            </div>
          </div>

          <FiltersControls
            searchQuery={searchQuery}
            onChangeSearch={setSearchQuery}
            difficultyFilter={difficultyFilter}
            onChangeDifficulty={setDifficultyFilter}
            topicTagFilter={topicTagFilter}
            companyFilter={companyFilter}
            allTags={allTags}
            allCompanies={allCompanies}
            onChangeTopic={handleSetTopicTagFilter}
            onChangeCompany={handleSetCompanyFilter}
            onClear={handleClearFilters}
          />

          <nav aria-label="Problems" className="flex-1 space-y-0.5 overflow-y-auto p-2">
            {filteredTopics.map(topic => (
              <TopicListItem
                key={topic.id}
                topic={topic}
                href={topicHref(topic.id)}
                isActive={slug === topic.id}
                onClick={closeForProblem}
              />
            ))}
            {filteredTopics.length === 0 && (
              <p className="px-3 py-6 text-center text-xs text-fg-2">No problems match.</p>
            )}
          </nav>
        </aside>

        <div className="min-w-0 lg:overflow-y-auto">
          {slug ? (
            children
          ) : (
            <>
              <div className="px-4 pt-4 lg:hidden">
                <SearchSuggest
                  searchQuery={searchQuery}
                  onChangeSearch={setSearchQuery}
                  suggestions={searchSuggestions}
                  onSelectSuggestion={id => handleTopicSelect(id)}
                />
              </div>
              {home}
            </>
          )}
        </div>
      </div>
    </DocsContext.Provider>
  );
}
