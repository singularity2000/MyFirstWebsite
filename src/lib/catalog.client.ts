import { GetBangumiCalendarData } from './bangumi.client';
import {
  getDoubanCategories,
  getDoubanList,
  getDoubanProxyConfig,
  getDoubanRecommends,
} from './douban.client';
import { DoubanItem, DoubanResult } from './types';

// 只保留近期的公开片单。切换数据源时不复用旧结果，失败后允许立即重试。
function cached<T, P>(
  load: (params: P) => Promise<T>,
  valid: (data: T) => boolean
) {
  const recent = new Map<string, { time: number; request: Promise<T> }>();
  return (params: P) => {
    const key = JSON.stringify([params, getDoubanProxyConfig()]);
    const entry = recent.get(key);
    if (entry && Date.now() - entry.time < 180000) return entry.request;
    if (recent.size >= 24) recent.delete(recent.keys().next().value);
    const request = load(params);
    recent.set(key, { time: Date.now(), request });
    function discard() {
      if (recent.get(key)?.request === request) recent.delete(key);
    }
    request.then((data) => {
      if (!valid(data)) discard();
    }, discard);
    return request;
  };
}
const validList = (data: DoubanResult) =>
  data?.code === 200 && Array.isArray(data.list) && data.list.length > 0;
export const categories = cached(getDoubanCategories, validList);
export const recommendations = cached(getDoubanRecommends, validList);
export const customList = cached(getDoubanList, validList);
const calendar = cached(
  GetBangumiCalendarData,
  (data) => Array.isArray(data) && data.length > 0
);
export function today() {
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date().getDay()];
}
export async function schedule(weekday: string): Promise<DoubanResult> {
  const entries = await calendar(undefined);
  const day = entries.find((item) => item.weekday.en === weekday);
  if (!day) throw new Error('未获取到放送日历');
  const list: DoubanItem[] = day.items.map((item) => ({
    id: String(item.id),
    title: item.name_cn || item.name,
    poster:
      item.images?.large ||
      item.images?.common ||
      item.images?.medium ||
      item.images?.small ||
      item.images?.grid ||
      '',
    rate: String(item.rating?.score || ''),
    year: item.air_date?.split('-')[0] || '',
  }));
  return { code: 200, message: 'success', list };
}
