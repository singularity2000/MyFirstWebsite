import { ExternalLink, Film, Heart, Play, Star, Trash2 } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { memo, useMemo, useState } from 'react';

import {
  deleteFavorite,
  deletePlayRecord,
  saveFavorite,
} from '@/lib/db.client';
import { processImageUrl } from '@/lib/image';
import { SearchResult } from '@/lib/types';

interface VideoCardProps {
  id?: string;
  source?: string;
  title?: string;
  query?: string;
  poster?: string;
  episodes?: number;
  source_name?: string;
  progress?: number;
  year?: string;
  from: 'playrecord' | 'favorite' | 'search' | 'douban';
  currentEpisode?: number;
  douban_id?: number;
  favorited?: boolean;
  rate?: string;
  items?: SearchResult[];
  type?: string;
  isBangumi?: boolean;
}

function VideoCard({
  id,
  title = '',
  query = '',
  poster = '',
  episodes,
  source,
  source_name,
  progress = 0,
  year,
  from,
  currentEpisode,
  douban_id,
  favorited,
  rate,
  items,
  type = '',
  isBangumi = false,
}: VideoCardProps) {
  const isAggregate = from === 'search' && !!items?.length;

  const aggregateData = useMemo(() => {
    if (!isAggregate || !items) return null;
    const countMap = new Map<number, number>();
    const episodeCountMap = new Map<number, number>();
    items.forEach((item) => {
      if (item.douban_id && item.douban_id !== 0) {
        countMap.set(item.douban_id, (countMap.get(item.douban_id) || 0) + 1);
      }
      const len = item.episodes?.length || 0;
      if (len > 0) {
        episodeCountMap.set(len, (episodeCountMap.get(len) || 0) + 1);
      }
    });

    const getMostFrequent = (map: Map<number, number>) => {
      let maxCount = 0;
      let result: number | undefined;
      map.forEach((cnt, key) => {
        if (cnt > maxCount) {
          maxCount = cnt;
          result = key;
        }
      });
      return result;
    };

    return {
      first: items[0],
      mostFrequentDoubanId: getMostFrequent(countMap),
      mostFrequentEpisodes: getMostFrequent(episodeCountMap) || 0,
    };
  }, [isAggregate, items]);

  const actualTitle = aggregateData?.first.title ?? title;
  const actualPoster = aggregateData?.first.poster ?? poster;
  const actualSource = aggregateData?.first.source ?? source;
  const actualId = aggregateData?.first.id ?? id;
  const actualDoubanId = aggregateData?.mostFrequentDoubanId ?? douban_id;
  const actualEpisodes = aggregateData?.mostFrequentEpisodes ?? episodes;
  const actualYear = aggregateData?.first.year ?? year;
  const actualQuery = query || '';
  const actualSearchType = isAggregate
    ? aggregateData?.first.episodes?.length === 1
      ? 'movie'
      : 'tv'
    : type;

  const [busy, setBusy] = useState(false);
  const [broken, setBroken] = useState('');
  const src = processImageUrl(actualPoster);
  const hasPoster = Boolean(src && broken !== src);
  const canSave = from !== 'douban' && !isAggregate && actualId && actualSource;
  const external = !!actualDoubanId && (from === 'douban' || from === 'search');
  const score = from === 'douban' && Number(rate) > 0 ? rate : null;
  const caption = isAggregate
    ? new Set(items?.map((item) => item.source)).size + ' 个片源'
    : source_name;
  const yearText = actualYear && actualYear !== 'unknown' ? actualYear : '';
  const params = new URLSearchParams({ title: actualTitle.trim() });
  if (actualId && actualSource) {
    params.set('source', actualSource);
    params.set('id', actualId);
  }
  if (actualYear) params.set('year', actualYear);
  if (isAggregate) params.set('prefer', 'true');
  if (actualQuery) params.set('stitle', actualQuery.trim());
  if (actualSearchType) params.set('stype', actualSearchType);
  async function update(action: 'save' | 'delete') {
    if (!actualSource || !actualId || busy) return;
    setBusy(true);
    try {
      if (action === 'delete') await deletePlayRecord(actualSource, actualId);
      else if (favorited) await deleteFavorite(actualSource, actualId);
      else
        await saveFavorite(actualSource, actualId, {
          title: actualTitle,
          source_name: source_name || '',
          year: actualYear || '',
          cover: actualPoster,
          total_episodes: actualEpisodes ?? 1,
          save_time: Date.now(),
          search_title: actualQuery,
        });
    } catch {
      /* 存储层统一显示错误 */
    } finally {
      setBusy(false);
    }
  }
  return (
    <article className='video-card'>
      <Link
        href={'/play?' + params}
        prefetch={false}
        aria-label={'播放 ' + actualTitle}
        title={actualTitle}
      >
        <div className='poster'>
          {hasPoster ? (
            <Image
              src={src}
              alt=''
              fill
              sizes='(max-width: 480px) 32vw, 190px'
              className='object-cover'
              referrerPolicy='no-referrer'
              loading='lazy'
              onError={() => setBroken(src)}
            />
          ) : (
            <div className='no-poster'>
              <Film size={28} strokeWidth={1.4} />
              <span>暂无海报</span>
            </div>
          )}
          <span className='play-symbol'>
            <Play size={20} fill='currentColor' />
          </span>
          {score && (
            <span className='score'>
              <Star size={11} fill='currentColor' />
              {score}
            </span>
          )}
          {actualEpisodes != null && actualEpisodes > 1 && (
            <span className='episode-count'>
              {currentEpisode
                ? currentEpisode + '/' + actualEpisodes
                : actualEpisodes + ' 集'}
            </span>
          )}
          {from === 'playrecord' && (
            <div className='watch-progress'>
              <div
                style={{ width: Math.min(100, Math.max(0, progress)) + '%' }}
              />
            </div>
          )}
        </div>
        <div className='caption'>
          <span className='truncate'>{actualTitle}</span>
          {yearText && <small>{yearText}</small>}
        </div>
        {caption && (
          <div className='source-line truncate' title={caption}>
            {yearText && <span className='mobile-year'>{yearText}</span>}
            <span className='truncate'>{caption}</span>
          </div>
        )}
      </Link>
      <div className='poster-controls'>
        {external && (
          <a
            aria-label={isBangumi ? '在 Bangumi 查看' : '在豆瓣查看'}
            className='card-external'
            href={
              (isBangumi
                ? 'https://bgm.tv/subject/'
                : 'https://movie.douban.com/subject/') + actualDoubanId
            }
            target='_blank'
            rel='noopener noreferrer'
          >
            <ExternalLink size={15} />
          </a>
        )}
        {canSave && (
          <div className='card-tools'>
            {from === 'playrecord' && (
              <button
                disabled={busy}
                aria-label={'删除记录 ' + actualTitle}
                onClick={() => update('delete')}
              >
                <Trash2 size={16} />
              </button>
            )}
            <button
              disabled={busy || favorited === undefined}
              aria-pressed={favorited}
              aria-label={(favorited ? '取消收藏 ' : '收藏 ') + actualTitle}
              onClick={() => update('save')}
            >
              <Heart size={17} fill={favorited ? 'currentColor' : 'none'} />
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

export default memo(VideoCard);
