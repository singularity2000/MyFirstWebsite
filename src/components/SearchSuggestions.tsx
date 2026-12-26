'use client';

import { useEffect, useRef, useState } from 'react';

interface SearchSuggestionsProps {
  query: string;
  isVisible: boolean;
  onSelect: (value: string) => void;
  onClose: () => void;
}
export default function SearchSuggestions({
  query,
  isVisible,
  onSelect,
  onClose,
}: SearchSuggestionsProps) {
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [index, setIndex] = useState(-1);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setIndex(-1);
    setSuggestions([]);
    if (!query.trim() || !isVisible) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(
          '/api/search/suggestions?q=' + encodeURIComponent(query.trim()),
          { signal: controller.signal }
        );
        if (!response.ok) return;
        const data = await response.json();
        if (!controller.signal.aborted)
          setSuggestions(
            Array.from(
              new Set<string>(
                data.suggestions.map((item: { text: string }) => item.text)
              )
            )
          );
      } catch {
        /* 联想不可用时仍可照常搜索 */
      }
    }, 220);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, isVisible]);
  useEffect(() => {
    if (!isVisible) return;
    function keydown(event: KeyboardEvent) {
      if (
        event.isComposing ||
        event.keyCode === 229 ||
        event.target !== document.getElementById('searchInput')
      )
        return;
      const total = suggestions.length;
      if (event.key === 'Escape') onClose();
      else if (
        total &&
        (event.key === 'ArrowUp' || event.key === 'ArrowDown')
      ) {
        event.preventDefault();
        const next =
          event.key === 'ArrowDown'
            ? (index + 1) % total
            : index <= 0
            ? total - 1
            : index - 1;
        setIndex(next);
        list.current?.children[next]?.scrollIntoView({ block: 'nearest' });
      } else if (event.key === 'Enter' && suggestions[index]) {
        event.preventDefault();
        onSelect(suggestions[index]);
      }
    }
    function outside(event: Event) {
      if (
        event.target instanceof Element &&
        !event.target.closest('.search-form')
      )
        onClose();
    }
    document.addEventListener('keydown', keydown);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('keydown', keydown);
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [isVisible, index, suggestions, onClose, onSelect]);
  if (!isVisible || !suggestions.length) return null;
  return (
    <div className='suggestions' ref={list}>
      {suggestions.map((value, i) => (
        <button
          key={value}
          type='button'
          className='truncate'
          data-active={i === index}
          onPointerMove={() => setIndex(i)}
          onClick={() => onSelect(value)}
        >
          {value}
        </button>
      ))}
    </div>
  );
}
