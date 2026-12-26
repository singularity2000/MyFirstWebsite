'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';

import {
  categories,
  customList,
  recommendations,
  schedule,
  today,
} from '@/lib/catalog.client';
import type { DoubanItem } from '@/lib/types';

import DoubanCardSkeleton from '@/components/DoubanCardSkeleton';
import DoubanCustomSelector, {
  CustomCategory,
} from '@/components/DoubanCustomSelector';
import DoubanSelector from '@/components/DoubanSelector';
import PageLayout from '@/components/PageLayout';
import VideoCard from '@/components/VideoCard';

const titles = {
  movie: '电影',
  tv: '剧集',
  show: '综艺',
  anime: '动漫',
  custom: '自定义',
};
type Section = keyof typeof titles;
const defaults = {
  type: 'all',
  region: 'all',
  year: 'all',
  platform: 'all',
  label: 'all',
  sort: 'T',
};
interface Selection {
  type: Section;
  primary: string;
  secondary: string;
  filters: Record<string, string>;
  weekday: string;
}
function loadPage(
  { type, primary, secondary, filters, weekday }: Selection,
  page: number
) {
  const paging = { pageStart: page * 25, pageLimit: 25 };
  if (type === 'custom')
    return customList({
      ...paging,
      type: primary === 'movie' ? 'movie' : 'tv',
      tag: secondary,
    });
  if (type === 'anime' && primary === '每日放送') return schedule(weekday);
  if (type !== 'anime' && primary !== '全部')
    return categories({
      ...paging,
      kind: type === 'movie' ? 'movie' : 'tv',
      category: type === 'movie' ? primary : type,
      type: secondary,
    });
  const anime = type === 'anime';
  const tv = type === 'tv' || (anime && primary === '番剧');
  const {
    region,
    year,
    platform,
    sort,
    label,
    type: genre,
  } = { ...defaults, ...filters };
  return recommendations({
    ...paging,
    kind: tv || type === 'show' ? 'tv' : 'movie',
    category: anime ? '动画' : genre,
    format: type === 'show' ? '综艺' : tv ? '电视剧' : '',
    region,
    year,
    platform,
    sort,
    label,
  });
}

// 每组筛选条件有自己的分页状态。切换条件时卸载旧列表，迟到的结果不会混入新列表。
function Results({ selection }: { selection: Selection }) {
  const [items, setItems] = useState<DoubanItem[]>([]);
  const [page, setPage] = useState(0);
  const [status, setStatus] = useState<'loading' | 'more' | 'done' | 'error'>(
    'loading'
  );
  const [attempt, retry] = useState(0);
  const end = useRef<HTMLButtonElement>(null);
  const daily = selection.type === 'anime' && selection.primary === '每日放送';
  const seen = useRef(new Set<string>());
  useEffect(() => {
    let active = true;
    setStatus('loading');
    loadPage(selection, page)
      .then((data) => {
        if (!active) return;
        if (data.code !== 200 || !Array.isArray(data.list)) {
          setStatus('error');
          return;
        }
        const added = data.list.filter((item) => {
          const key = item.id || item.title + item.year;
          if (seen.current.has(key)) return false;
          seen.current.add(key);
          return true;
        });
        setItems((prev) => [...prev, ...added]);
        setStatus(!daily && added.length ? 'more' : 'done');
      })
      .catch(() => {
        if (active) setStatus('error');
      });
    return () => {
      active = false;
    };
  }, [selection, page, daily, attempt]);
  useEffect(() => {
    if (
      status !== 'more' ||
      !end.current ||
      typeof IntersectionObserver === 'undefined'
    )
      return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) end.current?.click();
      },
      { rootMargin: '160px' }
    );
    observer.observe(end.current);
    return () => observer.disconnect();
  }, [status]);
  return (
    <>
      <div className='poster-grid' aria-busy={status === 'loading'}>
        {items.map((item) => (
          <VideoCard
            key={item.id || item.title + item.year}
            from='douban'
            title={item.title}
            poster={item.poster}
            douban_id={Number(item.id)}
            rate={item.rate}
            year={item.year}
            type={selection.type === 'movie' ? 'movie' : ''}
            isBangumi={daily}
          />
        ))}
        {status === 'loading' &&
          !page &&
          Array.from({ length: 18 }, (_, index) => (
            <DoubanCardSkeleton key={index} />
          ))}
      </div>
      <div
        className='flex items-center justify-center mt-4 text-sm text-[var(--muted)]'
        role='status'
      >
        {status === 'loading' && '正在加载…'}
        {status === 'error' && (
          <button
            className='primary-action'
            onClick={() => retry((n) => n + 1)}
          >
            加载失败，点击重试
          </button>
        )}
        {status === 'more' && (
          <button
            ref={end}
            className='quiet py-2'
            onClick={() => {
              setStatus('loading');
              setPage(page + 1);
            }}
          >
            加载更多
          </button>
        )}
        {status === 'done' &&
          (!items.length ? '暂无相关内容' : !daily && '已加载全部内容')}
      </div>
    </>
  );
}

function Catalog({
  type,
  custom,
}: {
  type: Section;
  custom: CustomCategory[];
}) {
  const first = custom.find((cat) => cat.type === 'movie') || custom[0];
  const [selection, setSelection] = useState<Selection>(() => ({
    type,
    primary:
      type === 'custom' ? first?.type : type === 'anime' ? '每日放送' : '全部',
    secondary:
      type === 'custom'
        ? first?.query
        : type === 'tv' || type === 'show'
        ? type
        : '全部',
    filters: {},
    weekday: today(),
  }));
  const { primary, secondary, weekday } = selection;
  const props = {
    primarySelection: primary,
    secondarySelection: secondary,
    onPrimaryChange: (next: string) => {
      if (next === primary) return;
      const tag = custom.find((cat) => cat.type === next)?.query;
      setSelection({
        ...selection,
        primary: next,
        filters: {},
        weekday: today(),
        secondary:
          type === 'custom' ? tag || '' : type === 'movie' ? secondary : type,
      });
    },
    onSecondaryChange: (next: string) => {
      if (secondary !== next) setSelection({ ...selection, secondary: next });
    },
  };
  return (
    <>
      <div className='row-head'>
        <h1>{titles[type]}</h1>
      </div>
      {type === 'custom' ? (
        <DoubanCustomSelector {...props} customCategories={custom} />
      ) : (
        <DoubanSelector
          {...props}
          type={type}
          weekday={weekday}
          onWeekdayChange={(next) => {
            if (next !== weekday) setSelection({ ...selection, weekday: next });
          }}
          onMultiLevelChange={(filters) =>
            setSelection({ ...selection, filters })
          }
        />
      )}
      <Results key={JSON.stringify(selection)} selection={selection} />
    </>
  );
}

function DoubanPageClient() {
  const key = useSearchParams().get('type') || 'movie';
  const type = Object.prototype.hasOwnProperty.call(titles, key)
    ? (key as Section)
    : 'movie';
  const [custom, setCustom] = useState<CustomCategory[]>();
  useEffect(() => {
    const config = (
      window as Window & {
        RUNTIME_CONFIG?: { CUSTOM_CATEGORIES?: CustomCategory[] };
      }
    ).RUNTIME_CONFIG;
    setCustom(config?.CUSTOM_CATEGORIES || []);
  }, []);
  return (
    <PageLayout activePath={'/douban?type=' + type}>
      <div className='page-wrap'>
        {type === 'custom' && !custom?.length ? (
          <div className='row-empty'>
            {custom ? '暂无自定义分类' : '正在加载…'}
          </div>
        ) : (
          <Catalog key={type} type={type} custom={custom || []} />
        )}
      </div>
    </PageLayout>
  );
}
export default function DoubanPage() {
  return (
    <Suspense
      fallback={
        <PageLayout>
          <div className='row-empty'>正在加载…</div>
        </PageLayout>
      }
    >
      <DoubanPageClient />
    </Suspense>
  );
}
