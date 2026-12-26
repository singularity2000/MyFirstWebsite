import { FilterRow } from './DoubanSelector';

export interface CustomCategory {
  name: string;
  type: 'movie' | 'tv';
  query: string;
}
interface Props {
  customCategories: CustomCategory[];
  primarySelection: string;
  secondarySelection: string;
  onPrimaryChange: (value: string) => void;
  onSecondaryChange: (value: string) => void;
}

export default function DoubanCustomSelector({
  customCategories,
  primarySelection,
  secondarySelection,
  onPrimaryChange,
  onSecondaryChange,
}: Props) {
  const types = Array.from(new Set(customCategories.map((cat) => cat.type)));
  return (
    <div className='filters'>
      <FilterRow
        label='分类'
        value={primarySelection}
        onChange={onPrimaryChange}
        options={types.map((value) => ({
          value,
          label: value === 'movie' ? '电影' : '剧集',
        }))}
      />
      <FilterRow
        label='标签'
        value={secondarySelection}
        onChange={onSecondaryChange}
        options={customCategories
          .filter((cat) => cat.type === primarySelection)
          .map((cat) => ({ value: cat.query, label: cat.name || cat.query }))}
      />
    </div>
  );
}
