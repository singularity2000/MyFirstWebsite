/* eslint-disable @next/next/no-img-element */
'use client';

import { Eye, Film, Heart, Search, ShieldAlert } from 'lucide-react';
import { Suspense, useEffect, useMemo, useState } from 'react';

import { Favorite, PlayRecord } from '@/lib/types';

import PageLayout from '@/components/PageLayout';

interface MonitorUser {
  username: string;
  role: 'owner' | 'admin' | 'user';
}

interface MonitorDetails {
  username: string;
  favorites: Record<string, Favorite>;
  playRecords: Record<string, PlayRecord>;
}

function formatSavedAt(value: number) {
  if (!value) return '时间未知';
  return new Intl.DateTimeFormat('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

function formatProgress(record: PlayRecord) {
  const current = Math.floor(record.play_time / 60);
  const total = Math.floor(record.total_time / 60);
  if (!total) return '进度未知';
  const percentage = Math.min(
    100,
    Math.round((record.play_time / record.total_time) * 100)
  );
  return percentage + '% · ' + current + ' / ' + total + ' 分钟';
}

function MonitorPageClient() {
  const [users, setUsers] = useState<MonitorUser[]>([]);
  const [selectedUser, setSelectedUser] = useState('');
  const [details, setDetails] = useState<MonitorDetails | null>(null);
  const [activeTab, setActiveTab] = useState<'records' | 'favorites'>(
    'records'
  );
  const [query, setQuery] = useState('');
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState('');
  const [attempt, retry] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/admin/monitor', { cache: 'no-store' })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || '无法读取用户列表');
        if (!active) return;
        setUsers(data.users);
        setSelectedUser(data.users[0]?.username || '');
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : '无法读取用户列表'
          );
        }
      })
      .finally(() => {
        if (active) setLoadingUsers(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedUser) {
      setDetails(null);
      return;
    }
    let active = true;
    setDetails(null);
    setLoadingDetails(true);
    setDetailsError('');
    fetch('/api/admin/monitor?user=' + encodeURIComponent(selectedUser), {
      cache: 'no-store',
    })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || '无法读取用户数据');
        if (active) setDetails(data);
      })
      .catch((requestError) => {
        if (active) {
          setDetailsError(
            requestError instanceof Error
              ? requestError.message
              : '无法读取用户数据'
          );
        }
      })
      .finally(() => {
        if (active) setLoadingDetails(false);
      });
    return () => {
      active = false;
    };
  }, [selectedUser, attempt]);

  const filteredUsers = useMemo(
    () =>
      users.filter((user) =>
        user.username.toLowerCase().includes(query.trim().toLowerCase())
      ),
    [query, users]
  );
  const favoriteItems = useMemo(
    () =>
      Object.entries(details?.favorites || {}).sort(
        ([, a], [, b]) => b.save_time - a.save_time
      ),
    [details]
  );
  const recordItems = useMemo(
    () =>
      Object.entries(details?.playRecords || {}).sort(
        ([, a], [, b]) => b.save_time - a.save_time
      ),
    [details]
  );
  const selectedRole = users.find(
    (user) => user.username === selectedUser
  )?.role;

  return (
    <PageLayout activePath='/monitor'>
      <div className='mx-auto w-full max-w-6xl px-3 py-4 sm:px-6 sm:py-6'>
        <header className='mb-4 flex flex-wrap items-center justify-between gap-3'>
          <div className='flex items-center gap-3'>
            <div className='flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--tint)] text-[var(--accent)]'>
              <Eye size={19} />
            </div>
            <div>
              <h1 className='text-xl font-bold text-gray-900 dark:text-gray-100'>
                用户监控
              </h1>
              <p className='text-xs text-[var(--muted)]'>
                仅站长可见 · 查看收藏与观影进度
              </p>
            </div>
          </div>
          <span className='rounded-full bg-gray-100 px-3 py-1.5 text-xs text-gray-600 dark:bg-gray-800 dark:text-gray-300'>
            {users.length} 位用户
          </span>
        </header>

        {error ? (
          <div className='flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200'>
            <ShieldAlert className='mt-0.5 shrink-0' size={18} />
            {error}
          </div>
        ) : (
          <div className='grid grid-cols-1 gap-4 lg:grid-cols-[15rem_minmax(0,1fr)]'>
            <aside className='min-w-0 rounded-2xl border border-gray-200 bg-white/80 p-3 shadow-sm dark:border-gray-800 dark:bg-gray-900/70'>
              <label className='relative mb-3 block'>
                <Search
                  size={16}
                  className='absolute left-3 top-1/2 -translate-y-1/2 text-gray-400'
                />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  aria-label='查找用户'
                  placeholder='查找用户'
                  className='w-full rounded-xl border border-gray-200 bg-gray-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-[var(--accent)] dark:border-gray-700 dark:bg-gray-950'
                />
              </label>
              <div className='max-h-[26vh] lg:max-h-[65vh] space-y-1 overflow-y-auto'>
                {loadingUsers ? (
                  <p className='px-3 py-5 text-center text-sm text-gray-500'>
                    正在读取用户…
                  </p>
                ) : filteredUsers.length ? (
                  filteredUsers.map((user) => (
                    <button
                      key={user.username}
                      onClick={() => {
                        if (user.username !== selectedUser) {
                          setDetails(null);
                          setLoadingDetails(true);
                          setSelectedUser(user.username);
                        }
                      }}
                      className={
                        'flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition ' +
                        (selectedUser === user.username
                          ? 'bg-[var(--tint)] font-semibold text-[var(--accent)]'
                          : 'text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-800')
                      }
                    >
                      <span className='truncate'>{user.username}</span>
                      <span className='ml-2 shrink-0 text-xs text-[var(--muted)]'>
                        {user.role === 'owner'
                          ? '站长'
                          : user.role === 'admin'
                          ? '管理员'
                          : '用户'}
                      </span>
                    </button>
                  ))
                ) : (
                  <p className='px-3 py-5 text-center text-sm text-gray-500'>
                    没有匹配用户
                  </p>
                )}
              </div>
            </aside>

            <section className='min-w-0'>
              <div className='mb-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white/80 px-4 py-3 shadow-sm dark:border-gray-800 dark:bg-gray-900/70'>
                <div className='min-w-0'>
                  <h2 className='truncate font-semibold text-gray-900 dark:text-gray-100'>
                    {selectedUser || '选择用户'}
                  </h2>
                  <p className='text-xs text-[var(--muted)]'>
                    {selectedRole === 'owner'
                      ? '站长账户'
                      : selectedRole === 'admin'
                      ? '管理员账户'
                      : '普通账户'}
                    {details
                      ? ' · ' +
                        favoriteItems.length +
                        ' 个收藏 · ' +
                        recordItems.length +
                        ' 条记录'
                      : ''}
                  </p>
                </div>
                <div className='flex rounded-xl bg-gray-100 p-1 dark:bg-gray-800'>
                  <button
                    onClick={() => setActiveTab('records')}
                    className={
                      'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ' +
                      (activeTab === 'records'
                        ? 'bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-white'
                        : 'text-gray-500')
                    }
                  >
                    <Film size={14} /> 观影记录
                  </button>
                  <button
                    onClick={() => setActiveTab('favorites')}
                    className={
                      'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ' +
                      (activeTab === 'favorites'
                        ? 'bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-white'
                        : 'text-gray-500')
                    }
                  >
                    <Heart size={14} /> 收藏夹
                  </button>
                </div>
              </div>

              {detailsError ? (
                <div className='row-empty' role='alert'>
                  {detailsError}
                  <button
                    className='row-link'
                    onClick={() => retry((n) => n + 1)}
                  >
                    重试
                  </button>
                </div>
              ) : loadingDetails ? (
                <div className='rounded-2xl border border-gray-200 bg-white/70 px-4 py-12 text-center text-sm text-gray-500 dark:border-gray-800 dark:bg-gray-900/60'>
                  正在读取记录…
                </div>
              ) : activeTab === 'favorites' ? (
                favoriteItems.length ? (
                  <div className='grid gap-2 sm:grid-cols-2 xl:grid-cols-3'>
                    {favoriteItems.map(([key, item]) => (
                      <article
                        key={key}
                        className='flex min-w-0 gap-3 rounded-2xl border border-gray-200 bg-white/80 p-2.5 dark:border-gray-800 dark:bg-gray-900/70'
                      >
                        <img
                          loading='lazy'
                          referrerPolicy='no-referrer'
                          src={item.cover || undefined}
                          alt=''
                          className='h-[4.5rem] w-12 shrink-0 rounded-lg bg-gray-100 object-cover dark:bg-gray-800'
                        />
                        <div className='min-w-0 self-center'>
                          <h3 className='truncate text-sm font-medium text-gray-900 dark:text-gray-100'>
                            {item.title}
                          </h3>
                          <p className='mt-1 truncate text-xs text-gray-500'>
                            {item.year || '年份未知'} · {item.source_name}
                          </p>
                          <p className='mt-1 text-[11px] text-gray-400'>
                            收藏于 {formatSavedAt(item.save_time)}
                          </p>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className='rounded-2xl border border-dashed border-gray-300 px-4 py-12 text-center text-sm text-gray-500 dark:border-gray-700'>
                    这个用户还没有收藏
                  </div>
                )
              ) : recordItems.length ? (
                <div className='grid gap-2 sm:grid-cols-2 xl:grid-cols-3'>
                  {recordItems.map(([key, item]) => (
                    <article
                      key={key}
                      className='flex min-w-0 gap-3 rounded-2xl border border-gray-200 bg-white/80 p-2.5 dark:border-gray-800 dark:bg-gray-900/70'
                    >
                      <img
                        loading='lazy'
                        referrerPolicy='no-referrer'
                        src={item.cover || undefined}
                        alt=''
                        className='h-[4.5rem] w-12 shrink-0 rounded-lg bg-gray-100 object-cover dark:bg-gray-800'
                      />
                      <div className='min-w-0 self-center'>
                        <h3 className='truncate text-sm font-medium text-gray-900 dark:text-gray-100'>
                          {item.title}
                        </h3>
                        <p className='mt-1 truncate text-xs text-gray-500'>
                          {item.source_name} · 第 {item.index} 集
                          {item.total_episodes
                            ? ' / ' + item.total_episodes
                            : ''}
                        </p>
                        <p className='mt-1 text-[11px] text-gray-400'>
                          {formatProgress(item)} ·{' '}
                          {formatSavedAt(item.save_time)}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className='rounded-2xl border border-dashed border-gray-300 px-4 py-12 text-center text-sm text-gray-500 dark:border-gray-700'>
                  这个用户还没有观影记录
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </PageLayout>
  );
}

export default function MonitorPage() {
  return (
    <Suspense
      fallback={<div className='p-6 text-sm text-gray-500'>加载中…</div>}
    >
      <MonitorPageClient />
    </Suspense>
  );
}
