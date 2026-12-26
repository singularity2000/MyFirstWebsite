import { ChevronLeft, ChevronRight, LucideIcon } from 'lucide-react';
import { Children, ReactNode, useEffect, useRef, useState } from 'react';

export default function ScrollableRow({
  children,
  icon: Icon,
  title,
  actions,
}: {
  children: ReactNode;
  title: string;
  icon: LucideIcon;
  actions?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [left, setLeft] = useState(false);
  const [right, setRight] = useState(false);
  const count = Children.count(children);
  function check() {
    const row = ref.current;
    if (!row) return;
    setLeft(row.scrollLeft > 1);
    setRight(row.scrollLeft + row.clientWidth < row.scrollWidth - 1);
  }
  useEffect(() => {
    check();
    const row = ref.current;
    if (!row || typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', check);
      return () => window.removeEventListener('resize', check);
    }
    const observer = new ResizeObserver(check);
    observer.observe(row);
    return () => observer.disconnect();
  }, [count]);
  function move(direction: number) {
    const row = ref.current;
    if (!row) return;
    const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
    row.scrollBy({
      left: direction * (row.clientWidth + gap),
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth',
    });
  }
  return (
    <section className='shelf'>
      <div className='row-head'>
        <h2>
          <Icon size={21} />
          {title}
        </h2>
        <div className='row-actions'>
          {actions}
          {(left || right) && (
            <div className='row-arrows'>
              <button
                disabled={!left}
                aria-label={title + '上一页'}
                onClick={() => move(-1)}
              >
                <ChevronLeft size={17} />
              </button>
              <button
                disabled={!right}
                aria-label={title + '下一页'}
                onClick={() => move(1)}
              >
                <ChevronRight size={17} />
              </button>
            </div>
          )}
        </div>
      </div>
      <div
        className='poster-row scrollbar-hide'
        role='group'
        aria-label={title}
        ref={ref}
        onScroll={check}
      >
        {children}
      </div>
    </section>
  );
}
