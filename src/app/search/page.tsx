'use client';

import { ChevronUp, LoaderCircle, Search, X } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';

import {
  addSearchHistory,
  clearSearchHistory,
  deleteSearchHistory,
  generateStorageKey,
  getSearchHistory,
  subscribeToDataUpdates,
} from '@/lib/db.client';
import { SearchResult } from '@/lib/types';
import { useFavorites } from '@/lib/useLibrary';
import { yellowWords } from '@/lib/yellow';

import PageLayout from '@/components/PageLayout';
import SearchSuggestions from '@/components/SearchSuggestions';
import VideoCard from '@/components/VideoCard';

function SearchPageClient() {
  // 搜索历史
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  // 返回顶部按钮显示状态
  const [showBackToTop, setShowBackToTop] = useState(false);

  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [resultError, setResultError] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [yearFilter, setYearFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');

  const query = searchParams.get('q')?.trim() || '';
  const [attempt, retry] = useState(0);
  const [viewMode, setViewMode] = useState<'agg' | 'all'>('agg');
  const favorites = useFavorites(
    viewMode === 'all' && searchResults.length > 0
  );
  useEffect(() => {
    if (localStorage.getItem('defaultAggregateSearch') === 'false')
      setViewMode('all');
    let active = true;
    getSearchHistory().then((data) => {
      if (active) setSearchHistory(data);
    });
    const unsubscribe = subscribeToDataUpdates(
      'searchHistoryUpdated',
      (data: string[]) => {
        active = false;
        setSearchHistory(data);
      }
    );
    const scroll = () => setShowBackToTop(window.scrollY > 420);
    window.addEventListener('scroll', scroll, { passive: true });
    scroll();
    return () => {
      active = false;
      unsubscribe();
      window.removeEventListener('scroll', scroll);
    };
  }, []);
  useEffect(() => {
    setSearchQuery(query);
    setShowSuggestions(false);
    setYearFilter('all');
    setSourceFilter('all');
    if (query) addSearchHistory(query);
    else document.getElementById('searchInput')?.focus({ preventScroll: true });
  }, [query]);
  useEffect(() => {
    setSearchResults([]);
    setResultError('');
    setIsLoading(!!query);
    if (!query) return;
    const controller = new AbortController();
    async function search() {
      try {
        const response = await fetch(
          '/api/search?q=' + encodeURIComponent(query),
          { signal: controller.signal }
        );
        if (!response.ok)
          throw new Error('搜索请求失败（' + response.status + '）');
        const data = await response.json();
        if (!Array.isArray(data.results))
          throw new Error(data.error || '搜索服务暂时不可用');
        if (controller.signal.aborted) return;
        const all: SearchResult[] = data.results;
        const config = (
          window as Window & {
            RUNTIME_CONFIG?: { DISABLE_YELLOW_FILTER?: boolean };
          }
        ).RUNTIME_CONFIG;
        const results = config?.DISABLE_YELLOW_FILTER
          ? all
          : all.filter(
              (item) =>
                !yellowWords.some((word) => item.type_name?.includes(word))
            );
        setSearchResults(
          results.sort(
            (a, b) =>
              Number(b.title === query) - Number(a.title === query) ||
              (Number(b.year) || 0) - (Number(a.year) || 0) ||
              a.title.localeCompare(b.title)
          )
        );
      } catch (err) {
        if (!controller.signal.aborted)
          setResultError(
            err instanceof Error ? err.message : '搜索失败，请稍后重试'
          );
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }
    search();
    return () => controller.abort();
  }, [query, attempt]);
  function submit(input: string) {
    const next = input.trim().replace(/\s+/g, ' ');
    if (!next) return;
    setShowSuggestions(false);
    setSearchQuery(next);
    document.getElementById('searchInput')?.blur();
    if (next === query) retry((i) => i + 1);
    else router.push('/search?q=' + encodeURIComponent(next));
  }
  const years = useMemo(
    () =>
      Array.from(
        new Set(
          searchResults
            .map((item) => item.year)
            .filter((year) => year && year !== 'unknown')
        )
      ).sort((a, b) => Number(b) - Number(a)),
    [searchResults]
  );
  const sources = useMemo(
    () =>
      Array.from(
        new Map(
          searchResults.map(
            (item) => [item.source, item.source_name || item.source] as const
          )
        ).entries()
      ).sort((a, b) => a[1].localeCompare(b[1], 'zh-CN')),
    [searchResults]
  );
  const filteredResults = useMemo(
    () =>
      searchResults.filter(
        (item) =>
          (yearFilter === 'all' || item.year === yearFilter) &&
          (sourceFilter === 'all' || item.source === sourceFilter)
      ),
    [searchResults, sourceFilter, yearFilter]
  );
  const filteredAggregatedResults = useMemo(() => {
    if (viewMode !== 'agg') return [];
    const map = new Map<string, SearchResult[]>();
    filteredResults.forEach((item) => {
      const key = `${item.title.replaceAll(' ', '')}-${
        item.year || 'unknown'
      }-${item.episodes.length === 1 ? 'movie' : 'tv'}`;
      const group = map.get(key) || [];
      group.push(item);
      map.set(key, group);
    });
    const term = query.replaceAll(' ', '').toLowerCase();
    return Array.from(map.entries()).sort((a, b) => {
      const aTitle = a[1][0].title.replaceAll(' ', '').toLowerCase();
      const bTitle = b[1][0].title.replaceAll(' ', '').toLowerCase();
      const aExact = aTitle === term;
      const bExact = bTitle === term;
      if (aExact !== bExact) return aExact ? -1 : 1;
      const aYear = Number(a[1][0].year) || 0;
      const bYear = Number(b[1][0].year) || 0;
      return bYear - aYear || aTitle.localeCompare(bTitle);
    });
  }, [filteredResults, query, viewMode]);

  const count =
    viewMode === 'agg'
      ? filteredAggregatedResults.length
      : filteredResults.length;
  return (
    <PageLayout activePath='/search'>
      <div className='page-wrap'>
        <form
          role='search'
          className='search-form'
          onSubmit={(e) => {
            e.preventDefault();
            submit(searchQuery);
          }}
        >
          <Search size={19} />
          <input
            id='searchInput'
            type='text'
            autoComplete='off'
            enterKeyHint='search'
            aria-label='搜索影视'
            value={searchQuery}
            placeholder='搜索电影、剧集、动漫…'
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setShowSuggestions(!!e.target.value.trim());
            }}
            onFocus={() => setShowSuggestions(!!searchQuery.trim())}
          />
          {searchQuery && (
            <button
              type='button'
              className='tool'
              aria-label='清除搜索'
              onClick={() => {
                setSearchQuery('');
                if (query) router.push('/search');
                document.getElementById('searchInput')?.focus();
              }}
            >
              <X size={17} />
            </button>
          )}
          <button className='primary-action' disabled={!searchQuery.trim()}>
            搜索
          </button>
          <SearchSuggestions
            query={searchQuery}
            isVisible={showSuggestions}
            onSelect={submit}
            onClose={() => setShowSuggestions(false)}
          />
        </form>
        {isLoading ? (
          <div className='row-empty' role='status'>
            <LoaderCircle className='animate-spin' size={19} />
            正在搜索片源…
          </div>
        ) : resultError ? (
          <div className='row-empty' role='alert'>
            {resultError}
            <button className='row-link' onClick={() => retry((n) => n + 1)}>
              重试
            </button>
          </div>
        ) : query ? (
          <section>
            <div className='row-head'>
              <h1>
                搜索结果{' '}
                <span className='text-sm text-[var(--muted)] font-normal'>
                  {count}
                </span>
              </h1>
              <label className='inline-flex items-center gap-2 text-sm cursor-pointer'>
                <input
                  type='checkbox'
                  checked={viewMode === 'agg'}
                  onChange={(e) =>
                    setViewMode(e.target.checked ? 'agg' : 'all')
                  }
                />
                合并相同影片
              </label>
            </div>
            {!!searchResults.length && (
              <div className='filters'>
                <div className='filter-row'>
                  <select
                    aria-label='筛选年份'
                    id='yearFilter'
                    value={yearFilter}
                    data-selected={yearFilter !== 'all'}
                    onChange={(e) => setYearFilter(e.target.value)}
                  >
                    <option value='all'>全部年份</option>
                    {years.map((year) => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label='筛选来源'
                    id='sourceFilter'
                    value={sourceFilter}
                    data-selected={sourceFilter !== 'all'}
                    onChange={(e) => setSourceFilter(e.target.value)}
                  >
                    <option value='all'>全部片源</option>
                    {sources.map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                  {(yearFilter !== 'all' || sourceFilter !== 'all') && (
                    <button
                      className='quiet'
                      onClick={() => {
                        setSourceFilter('all');
                        setYearFilter('all');
                      }}
                    >
                      清除筛选
                    </button>
                  )}
                </div>
              </div>
            )}
            <div className='poster-grid'>
              {viewMode === 'agg'
                ? filteredAggregatedResults.map(([key, group]) => (
                    <VideoCard
                      key={key}
                      from='search'
                      items={group}
                      query={query === group[0].title ? '' : query}
                    />
                  ))
                : filteredResults.map((item) => {
                    const key = generateStorageKey(item.source, item.id);
                    return (
                      <VideoCard
                        key={key}
                        from='search'
                        {...item}
                        favorited={favorites ? !!favorites[key] : undefined}
                        episodes={item.episodes.length}
                        query={query === item.title ? '' : query}
                        type={item.episodes.length > 1 ? 'tv' : 'movie'}
                      />
                    );
                  })}
            </div>
            {!count && (
              <div className='row-empty'>
                {searchResults.length
                  ? '没有符合筛选条件的结果'
                  : '未找到相关结果'}
              </div>
            )}
          </section>
        ) : searchHistory.length ? (
          <section>
            <div className='row-head'>
              <h1>搜索历史</h1>
              <button className='quiet' onClick={() => clearSearchHistory()}>
                清空
              </button>
            </div>
            <div className='flex flex-wrap gap-2'>
              {searchHistory.map((item) => (
                <div key={item} className='history-item'>
                  <button className='truncate' onClick={() => submit(item)}>
                    {item}
                  </button>
                  <button
                    aria-label={'删除搜索历史 ' + item}
                    onClick={() => deleteSearchHistory(item)}
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
          </section>
        ) : (
          <div className='text-sm text-center text-[var(--muted)]'>
            输入片名，搜索所有片源
          </div>
        )}
      </div>
      {showBackToTop && (
        <button
          aria-label='返回顶部'
          className='to-top'
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          <ChevronUp size={20} />
        </button>
      )}
    </PageLayout>
  );
}
export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <PageLayout activePath='/search'>
          <div className='row-empty'>正在加载…</div>
        </PageLayout>
      }
    >
      <SearchPageClient />
    </Suspense>
  );
}
