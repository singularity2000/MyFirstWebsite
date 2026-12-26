'use client';

import { History } from 'lucide-react';

import { clearAllPlayRecords } from '@/lib/db.client';
import { useFavorites, usePlayRecords } from '@/lib/useLibrary';

import ScrollableRow from './ScrollableRow';
import VideoCard from './VideoCard';

export default function ContinueWatching() {
  const records = usePlayRecords();
  const items = Object.entries(records || {}).sort(
    ([, a], [, b]) => b.save_time - a.save_time
  );
  const favorites = useFavorites(items.length > 0);
  if (!items.length) return null;
  return (
    <ScrollableRow
      icon={History}
      title='继续观看'
      actions={
        <button
          className='quiet'
          onClick={() => {
            if (window.confirm('清空所有播放记录？')) clearAllPlayRecords();
          }}
        >
          清空
        </button>
      }
    >
      {items.map(([key, r]) => {
        const split = key.indexOf('+');
        return (
          <VideoCard
            key={key}
            from='playrecord'
            id={key.slice(split + 1)}
            source={key.slice(0, split)}
            title={r.title}
            poster={r.cover}
            year={r.year}
            source_name={r.source_name}
            favorited={favorites ? !!favorites[key] : undefined}
            progress={r.total_time > 0 ? (r.play_time / r.total_time) * 100 : 0}
            episodes={r.total_episodes}
            currentEpisode={r.index}
            query={r.search_title}
            type={r.total_episodes > 1 ? 'tv' : ''}
          />
        );
      })}
    </ScrollableRow>
  );
}
