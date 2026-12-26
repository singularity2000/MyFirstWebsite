'use client';

import { useEffect, useState } from 'react';

import {
  getAllFavorites,
  getAllPlayRecords,
  subscribeToDataUpdates,
} from './db.client';

// 每个列表统一读取、订阅一次，避免每张卡片分别同步全部收藏。
function useLibrary<T>(
  load: () => Promise<T>,
  event: 'favoritesUpdated' | 'playRecordsUpdated',
  enabled: boolean
) {
  const [items, setItems] = useState<T>();
  useEffect(() => {
    if (!enabled) return;
    let current = true;
    const unsubscribe = subscribeToDataUpdates(event, (data: T) => {
      current = false;
      setItems(data);
    });
    load().then((data) => {
      if (current) setItems(data);
    });
    return () => {
      current = false;
      unsubscribe();
    };
  }, [load, event, enabled]);
  return items;
}
export const useFavorites = (enabled = true) =>
  useLibrary(getAllFavorites, 'favoritesUpdated', enabled);
export const usePlayRecords = () =>
  useLibrary(getAllPlayRecords, 'playRecordsUpdated', true);
