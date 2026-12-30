'use client';

import {
  createContext,
  useContext,
  useState,
  useMemo,
  useEffect,
  useCallback,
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
import { topicPath } from '@/lib/utils';

import TopicListItem from '@/components/TopicListItem';
import TopicDifficulty from '@/components/TopicDifficulty';
import config from '@/config';
import TopicDefault from '@/components/topic/TopicDefault';
import SearchSuggest from '@/components/filters/SearchSuggest';
import { ProblemSetsHome } from '@/components/ProblemSetsHome';
import { hasProblemSets } from '@/config/problem-sets';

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
  const selectedTopic = slug ? topics.find(t => t.id === slug) : undefined;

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

  const docsContext: DocsContextValue = {
    onProgressUpdate: fetchUserProgress,
    onFilterByTag: tag => {
      handleSetTopicTagFilter(tag);
      // Opens the mobile list; the overlay is hidden on desktop
      setSidebarOpen(true);
    },
    onFilterByCompany: company => {
      handleSetCompanyFilter(company);
      setSidebarOpen(true);
    },
  };

  const completedCount = topicsWithProgress.filter(t => t.isCompleted).length;
  const progressPercentage =
    topicsWithProgress.length > 0
      ? Math.round((completedCount / topicsWithProgress.length) * 100)
      : 0;

  return (
    <DocsContext.Provider value={docsContext}>
      <div className="min-h-[calc(100vh-64px)] bg-background">
        <div className="lg:hidden">
          <div className="sticky top-16 z-40 border-b border-border bg-background p-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="bg-background shadow-sm"
            >
              {sidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              <span className="ml-2 text-sm">{sidebarOpen ? 'Close' : 'Topics'}</span>
            </Button>
          </div>

          {sidebarOpen && (
            <>
              <div
                className="fixed inset-0 z-40 bg-black/50"
                onClick={() => setSidebarOpen(false)}
              />
              <div className="fixed left-0 top-0 z-50 flex h-full w-80 flex-col overflow-visible border-r border-border bg-card">
                <div className="border-b border-border p-4">
                  <div className="mb-4 flex items-center justify-between">
                    <h1 className="text-xl font-bold text-foreground">{title}</h1>
                    <Button variant="ghost" size="sm" onClick={() => setSidebarOpen(false)}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                  <p className="mb-3 text-xs text-muted-foreground">{description}</p>

                  {/* Progress */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Progress</span>
                      <span className="font-medium text-foreground">
                        {completedCount}/{topicsWithProgress.length}
                      </span>
                    </div>
                    <div className="progress-indicator">
                      <div className="progress-fill" style={{ width: `${progressPercentage}%` }} />
                    </div>
                  </div>
                </div>
                <FiltersControls
                  variant="mobile"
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

                <div className="flex-1 overflow-y-auto">
                  {filteredTopics.map(topic => (
                    <TopicListItem
                      key={topic.id}
                      topic={topic}
                      href={topicHref(topic.id)}
                      isActive={slug === topic.id}
                      onClick={() => setSidebarOpen(false)}
                    />
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Mobile Content */}
          <div className="w-full">
            {slug ? (
              children
            ) : (
              <div className="space-y-4 p-4">
                <SearchSuggest
                  searchQuery={searchQuery}
                  onChangeSearch={setSearchQuery}
                  suggestions={searchSuggestions}
                  onSelectSuggestion={id => handleTopicSelect(id)}
                />
                {hasProblemSets(category) ? (
                  <ProblemSetsHome category={category} topicsWithProgress={topicsWithProgress} />
                ) : (
                  <TopicDefault />
                )}
              </div>
            )}
          </div>
        </div>

        {/* Desktop Layout */}
        <div className="hidden h-[calc(100vh-64px)] overflow-visible lg:flex">
          {/* Desktop Sidebar */}
          <div className="flex h-full w-80 flex-col overflow-visible border-r border-border bg-card/30 backdrop-blur-sm">
            {/* Header */}
            <div className="border-b border-border p-6">
              <h1 className="mb-2 text-2xl font-bold text-foreground">{title}</h1>
              <p className="mb-4 text-sm text-muted-foreground">{description}</p>

              {/* Progress */}
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Progress</span>
                  <span className="font-medium text-foreground">
                    {completedCount}/{topicsWithProgress.length}
                  </span>
                </div>
                <div className="progress-indicator">
                  <div className="progress-fill" style={{ width: `${progressPercentage}%` }} />
                </div>
              </div>
            </div>

            {/* Search and Filters */}
            <FiltersControls
              variant="desktop"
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

            {/* Topics List */}
            <div className="flex-1 overflow-y-auto">
              {filteredTopics.map(topic => (
                <TopicListItem
                  key={topic.id}
                  topic={topic}
                  href={topicHref(topic.id)}
                  isActive={slug === topic.id}
                />
              ))}
            </div>
          </div>

          {/* Desktop Main Content */}
          <div className="flex h-full flex-1 flex-col overflow-hidden">
            {/* Top Bar */}
            <div className="flex items-center justify-between border-b border-border bg-card/30 p-4 backdrop-blur-sm">
              <div className="flex items-center space-x-2">
                <h2 className="text-xl font-semibold text-foreground">
                  {selectedTopic?.title || 'Select a topic'}
                </h2>
                {selectedTopic && config.showDifficulty(category) && (
                  <TopicDifficulty difficulty={selectedTopic.difficulty} />
                )}
              </div>
            </div>

            {/* Content */}
            <div className="page-transition flex-1 overflow-y-auto">
              {slug ? (
                children
              ) : hasProblemSets(category) ? (
                <ProblemSetsHome category={category} topicsWithProgress={topicsWithProgress} />
              ) : (
                <TopicDefault />
              )}
            </div>
          </div>
        </div>
      </div>
    </DocsContext.Provider>
  );
}
