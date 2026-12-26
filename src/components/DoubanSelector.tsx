'use client';

import React from 'react';

import MultiLevelSelector from './MultiLevelSelector';

interface SelectorOption {
  label: string;
  value: string;
}

interface DoubanSelectorProps {
  type: 'movie' | 'tv' | 'show' | 'anime';
  primarySelection?: string;
  secondarySelection?: string;
  onPrimaryChange: (value: string) => void;
  onSecondaryChange: (value: string) => void;
  weekday: string;
  onMultiLevelChange: (values: Record<string, string>) => void;
  onWeekdayChange: (weekday: string) => void;
}

const DoubanSelector: React.FC<DoubanSelectorProps> = ({
  type,
  primarySelection,
  secondarySelection,
  onPrimaryChange,
  onSecondaryChange,
  onMultiLevelChange,
  weekday,
  onWeekdayChange,
}) => {
  // 电影的一级选择器选项
  const moviePrimaryOptions: SelectorOption[] = [
    { label: '全部', value: '全部' },
    { label: '热门电影', value: '热门' },
    { label: '最新电影', value: '最新' },
    { label: '豆瓣高分', value: '豆瓣高分' },
    { label: '冷门佳片', value: '冷门佳片' },
  ];

  // 电影的二级选择器选项
  const movieSecondaryOptions: SelectorOption[] = [
    { label: '全部', value: '全部' },
    { label: '华语', value: '华语' },
    { label: '欧美', value: '欧美' },
    { label: '韩国', value: '韩国' },
    { label: '日本', value: '日本' },
  ];

  // 电视剧一级选择器选项
  const tvPrimaryOptions: SelectorOption[] = [
    { label: '全部', value: '全部' },
    { label: '最近热门', value: '最近热门' },
  ];

  // 电视剧二级选择器选项
  const tvSecondaryOptions: SelectorOption[] = [
    { label: '全部', value: 'tv' },
    { label: '国产', value: 'tv_domestic' },
    { label: '欧美', value: 'tv_american' },
    { label: '日本', value: 'tv_japanese' },
    { label: '韩国', value: 'tv_korean' },
    { label: '动漫', value: 'tv_animation' },
    { label: '纪录片', value: 'tv_documentary' },
  ];

  // 综艺一级选择器选项
  const showPrimaryOptions: SelectorOption[] = [
    { label: '全部', value: '全部' },
    { label: '最近热门', value: '最近热门' },
  ];

  // 综艺二级选择器选项
  const showSecondaryOptions: SelectorOption[] = [
    { label: '全部', value: 'show' },
    { label: '国内', value: 'show_domestic' },
    { label: '国外', value: 'show_foreign' },
  ];

  // 动漫一级选择器选项
  const animePrimaryOptions: SelectorOption[] = [
    { label: '每日放送', value: '每日放送' },
    { label: '番剧', value: '番剧' },
    { label: '剧场版', value: '剧场版' },
  ];

  const primary = {
    movie: moviePrimaryOptions,
    tv: tvPrimaryOptions,
    show: showPrimaryOptions,
    anime: animePrimaryOptions,
  }[type];
  const secondary =
    type === 'movie'
      ? movieSecondaryOptions
      : type === 'tv'
      ? tvSecondaryOptions
      : showSecondaryOptions;
  return (
    <div className='filters'>
      <FilterRow
        label='分类'
        options={primary}
        value={primarySelection}
        onChange={onPrimaryChange}
      />
      {type === 'anime' && primarySelection === '每日放送' ? (
        <FilterRow
          label='星期'
          options={['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(
            (value, i) => ({ value, label: '周' + '一二三四五六日'[i] })
          )}
          value={weekday}
          onChange={onWeekdayChange}
        />
      ) : type === 'anime' || primarySelection === '全部' ? (
        <MultiLevelSelector
          key={primarySelection}
          onChange={onMultiLevelChange}
          contentType={
            type === 'anime'
              ? primarySelection === '番剧'
                ? 'anime-tv'
                : 'anime-movie'
              : type
          }
        />
      ) : (
        <FilterRow
          label={type === 'movie' ? '地区' : '类型'}
          options={secondary}
          value={secondarySelection}
          onChange={onSecondaryChange}
        />
      )}
    </div>
  );
};

export default DoubanSelector;
export function FilterRow({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: SelectorOption[];
  value?: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className='filter-row' role='group' aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
