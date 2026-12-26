'use client';

import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface ErrorInfo {
  id: string;
  message: string;
}

export function GlobalErrorIndicator() {
  const [currentError, setCurrentError] = useState<ErrorInfo | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastMessageRef = useRef<{ message: string; at: number } | null>(null);

  useEffect(() => {
    const handleError = (event: Event) => {
      const message = (
        event as CustomEvent<{ message?: string }>
      ).detail?.message?.trim();
      if (!message) return;

      const now = Date.now();
      if (
        lastMessageRef.current?.message === message &&
        now - lastMessageRef.current.at < 5000
      ) {
        return;
      }
      lastMessageRef.current = { message, at: now };
      setCurrentError({ id: String(now), message });

      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => setCurrentError(null), 6000);
    };

    window.addEventListener('globalError', handleError);
    return () => {
      window.removeEventListener('globalError', handleError);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  if (!currentError) return null;

  return (
    <div className='fixed right-4 top-[calc(var(--bar)+0.75rem+env(safe-area-inset-top))] z-[2000] w-[min(25rem,calc(100vw-2rem))]'>
      <div
        key={currentError.id}
        role='alert'
        className='flex items-start gap-3 rounded-2xl border border-red-200 bg-white px-4 py-3 text-red-900 shadow-xl shadow-red-950/10 animate-fade-in dark:border-red-900 dark:bg-gray-950 dark:text-red-100'
      >
        <span className='mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full bg-red-500' />
        <p className='min-w-0 flex-1 break-words text-sm font-medium'>
          {currentError.message}
        </p>
        <button
          onClick={() => {
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
            setCurrentError(null);
          }}
          className='shrink-0 rounded-lg p-1 text-red-500 transition hover:bg-red-50 dark:hover:bg-red-950'
          aria-label='关闭错误提示'
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}

export function triggerGlobalError(message: string) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('globalError', {
        detail: { message },
      })
    );
  }
}
