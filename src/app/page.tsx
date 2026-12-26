'use client';

import {
  Cat,
  ChevronRight,
  Clapperboard,
  Film,
  Heart,
  Megaphone,
  RotateCw,
  Tv,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';

import { categories, schedule, today } from '@/lib/catalog.client';
import { clearAllFavorites } from '@/lib/db.client';
import type { DoubanItem } from '@/lib/types';
import { useFavorites, usePlayRecords } from '@/lib/useLibrary';

import ContinueWatching from '@/components/ContinueWatching';
import DoubanCardSkeleton from '@/components/DoubanCardSkeleton';
import PageLayout from '@/components/PageLayout';
import ScrollableRow from '@/components/ScrollableRow';
import { useSite } from '@/components/SiteProvider';
import VideoCard from '@/components/VideoCard';

const sections = [
  {
    type: 'movie',
    title: '热门电影',
    icon: Film,
    load: () => categories({ kind: 'movie', category: '热门', type: '全部' }),
  },
  {
    type: 'tv',
    title: '热门剧集',
    icon: Tv,
    load: () => categories({ kind: 'tv', category: 'tv', type: 'tv' }),
  },
  {
    type: 'anime',
    title: '新番放送',
    icon: Cat,
    load: () => schedule(today()),
  },
  {
    type: 'show',
    title: '热门综艺',
    icon: Clapperboard,
    load: () => categories({ kind: 'tv', category: 'show', type: 'show' }),
  },
];

function Recommendation({
  type,
  title,
  icon,
  load,
}: (typeof sections)[number]) {
  const [items, setItems] = useState<DoubanItem[] | null>();
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let active = true;
    setItems(undefined);
    load()
      .then((data) => {
        if (active)
          setItems(
            data.code === 200 && Array.isArray(data.list) ? data.list : null
          );
      })
      .catch(() => {
        if (active) setItems(null);
      });
    return () => {
      active = false;
    };
  }, [load, attempt]);
  return (
    <ScrollableRow
      icon={icon}
      title={title}
      actions={
        <Link className='row-link' href={'/douban?type=' + type}>
          更多
          <ChevronRight size={15} />
        </Link>
      }
    >
      {items === undefined ? (
        Array.from({ length: 12 }, (_, i) => <DoubanCardSkeleton key={i} />)
      ) : items?.length ? (
        items.map((item) => (
          <VideoCard
            key={item.id}
            from='douban'
            title={item.title}
            poster={item.poster}
            douban_id={Number(item.id)}
            rate={item.rate}
            year={item.year}
            type={type === 'movie' ? 'movie' : ''}
            isBangumi={type === 'anime'}
          />
        ))
      ) : (
        <div className='row-empty' role='status'>
          {items ? '暂无推荐' : title + '加载失败'}
          <button className='row-link' onClick={() => retry((v) => v + 1)}>
            <RotateCw size={14} />
            重试
          </button>
        </div>
      )}
    </ScrollableRow>
  );
}

function Favorites() {
  const favorites = useFavorites();
  const records = usePlayRecords();
  const items = Object.entries(favorites || {}).sort(
    ([, a], [, b]) => b.save_time - a.save_time
  );
  return (
    <section>
      <div className='row-head'>
        <h1>
          <Heart size={21} />
          我的收藏
        </h1>
        {!!items.length && (
          <button
            className='quiet'
            onClick={() => {
              if (window.confirm('清空所有收藏？')) clearAllFavorites();
            }}
          >
            清空收藏
          </button>
        )}
      </div>
      <div className='poster-grid'>
        {items.map(([key, fav]) => {
          const index = key.indexOf('+');
          return (
            <VideoCard
              key={key}
              from='favorite'
              favorited
              id={key.slice(index + 1)}
              source={key.slice(0, index)}
              title={fav.title}
              poster={fav.cover}
              year={fav.year}
              episodes={fav.total_episodes}
              source_name={fav.source_name}
              currentEpisode={records?.[key]?.index}
              query={fav.search_title}
              type={fav.total_episodes > 1 ? 'tv' : ''}
            />
          );
        })}
      </div>
      {!items.length && (
        <div className='row-empty'>
          {favorites ? '暂无收藏' : '正在读取收藏…'}
          {favorites && (
            <Link className='row-link' href='/search'>
              搜索影视
              <ChevronRight size={15} />
            </Link>
          )}
        </div>
      )}
    </section>
  );
}

function Announcement() {
  const { announcement } = useSite();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (
      announcement &&
      localStorage.getItem('hasSeenAnnouncement') !== announcement
    )
      ref.current?.showModal();
  }, [announcement]);
  if (!announcement) return null;
  return (
    <dialog
      ref={ref}
      className='site-dialog'
      aria-label='网站公告'
      onClose={() => localStorage.setItem('hasSeenAnnouncement', announcement)}
    >
      <form method='dialog' className='dialog-inner'>
        <div className='dialog-title'>
          <span className='flex items-center gap-2'>
            <Megaphone size={20} className='text-[var(--accent)]' />
            网站公告
          </span>
          <button aria-label='关闭' className='tool'>
            <X size={19} />
          </button>
        </div>
        <p className='announcement-copy text-sm leading-7 text-[var(--muted)] max-h-[50dvh] overflow-y-auto'>
          {announcement}
        </p>
        <button className='primary-action w-full mt-5'>我知道了</button>
      </form>
    </dialog>
  );
}

function HomeClient() {
  const saved = useSearchParams().get('tab') === 'favorites';
  return (
    <PageLayout activePath={saved ? '/?tab=favorites' : '/'}>
      <div className='page-wrap'>
        {saved ? (
          <Favorites />
        ) : (
          <>
            <ContinueWatching />
            {sections.map((section) => (
              <Recommendation key={section.type} {...section} />
            ))}
          </>
        )}
      </div>
      <Announcement />
    </PageLayout>
  );
}
export default function Home() {
  return (
    <Suspense
      fallback={
        <PageLayout>
          <div className='page-wrap poster-grid'>
            {Array.from({ length: 12 }, (_, i) => (
              <DoubanCardSkeleton key={i} />
            ))}
          </div>
        </PageLayout>
      }
    >
      <HomeClient />
    </Suspense>
  );
}
