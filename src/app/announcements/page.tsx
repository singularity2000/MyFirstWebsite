import { Megaphone } from 'lucide-react';

import { AnnouncementHistoryEntry } from '@/lib/admin.types';
import { getConfig } from '@/lib/config';

import PageLayout from '@/components/PageLayout';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

function formatPublishedAt(value: string | null) {
  if (!value || !Number.isFinite(Date.parse(value))) return '旧公告';
  return new Intl.DateTimeFormat('zh-CN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Shanghai',
  }).format(new Date(value));
}

export default async function AnnouncementsPage() {
  const config = await getConfig();
  const history = config.AnnouncementHistory || [];
  const announcements: AnnouncementHistoryEntry[] =
    history.length > 0
      ? history
      : config.SiteConfig.Announcement.trim()
      ? [
          {
            id: 'legacy-announcement',
            content: config.SiteConfig.Announcement,
            publishedAt: null,
            publishedBy: '旧公告',
            type: 'published',
          },
        ]
      : [];

  return (
    <PageLayout activePath='/announcements'>
      <div className='mx-auto w-full max-w-4xl px-4 py-5 sm:px-6 sm:py-7'>
        <header className='mb-5 flex items-center gap-3'>
          <div className='flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--tint)] text-[var(--accent)]'>
            <Megaphone size={19} />
          </div>
          <div>
            <h1 className='text-xl font-bold text-gray-900 dark:text-gray-100'>
              公告历史
            </h1>
          </div>
        </header>

        {announcements.length > 0 ? (
          <ol className='space-y-3'>
            {[...announcements].reverse().map((entry) => (
              <li
                key={entry.id}
                className='rounded-2xl border border-gray-200 bg-white/80 px-4 py-3 shadow-sm dark:border-gray-800 dark:bg-gray-900/75'
              >
                <div className='mb-2 flex flex-wrap items-center justify-between gap-2'>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                      entry.type === 'withdrawn'
                        ? 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300'
                        : 'bg-[var(--tint)] text-[var(--accent)]'
                    }`}
                  >
                    {entry.type === 'withdrawn' ? '公告已撤下' : '公告'}
                  </span>
                  <span className='text-xs break-all text-gray-500 dark:text-gray-400'>
                    {formatPublishedAt(entry.publishedAt)}
                    {entry.publishedBy && entry.publishedBy !== '旧公告'
                      ? ' · ' + entry.publishedBy
                      : ''}
                  </span>
                </div>
                {entry.content ? (
                  <p className='announcement-copy text-sm leading-6 text-gray-700 dark:text-gray-200'>
                    {entry.content}
                  </p>
                ) : (
                  <p className='text-sm text-gray-500 dark:text-gray-400'>
                    站长已撤下此前的公告。
                  </p>
                )}
              </li>
            ))}
          </ol>
        ) : (
          <div className='rounded-2xl border border-dashed border-gray-300 px-5 py-12 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400'>
            暂无公告
          </div>
        )}
      </div>
    </PageLayout>
  );
}
