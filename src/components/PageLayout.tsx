'use client';

import {
  ArrowLeft,
  Cat,
  Clapperboard,
  Ellipsis,
  Film,
  Heart,
  Home,
  Megaphone,
  Monitor,
  Search,
  Star,
  Tv,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { getAuthInfoFromBrowserCookie } from '@/lib/auth';

import { SiteMark } from './SiteMark';
import { useSite } from './SiteProvider';
import { ThemeToggle } from './ThemeToggle';
import { UserMenu } from './UserMenu';

const links = [
  { icon: Home, label: '首页', href: '/' },
  { icon: Film, label: '电影', href: '/douban?type=movie' },
  { icon: Tv, label: '剧集', href: '/douban?type=tv' },
  { icon: Cat, label: '动漫', href: '/douban?type=anime' },
  { icon: Clapperboard, label: '综艺', href: '/douban?type=show' },
];
const favorites = '/?tab=favorites';

export default function PageLayout({
  children,
  activePath = '/',
}: {
  children: React.ReactNode;
  activePath?: string;
}) {
  const { siteName } = useSite();
  const router = useRouter();
  const menu = useRef<HTMLDialogElement>(null);
  const [custom, setCustom] = useState(false);
  const [owner, setOwner] = useState(false);
  useEffect(() => {
    const config = (
      window as Window & { RUNTIME_CONFIG?: { CUSTOM_CATEGORIES?: unknown[] } }
    ).RUNTIME_CONFIG;
    setCustom(Boolean(config?.CUSTOM_CATEGORIES?.length));
    setOwner(getAuthInfoFromBrowserCookie()?.role === 'owner');
  }, []);
  useEffect(() => {
    if (activePath === '/play') return;
    function shortcut(event: KeyboardEvent) {
      if (
        event.key !== '/' ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.isComposing ||
        event.defaultPrevented ||
        document.querySelector('dialog[open]')
      )
        return;
      if (
        event.target instanceof HTMLElement &&
        (event.target.isContentEditable ||
          event.target.closest('input,textarea,select'))
      )
        return;
      event.preventDefault();
      const input = document.getElementById('searchInput');
      if (input) input.focus();
      else router.push('/search');
    }
    document.addEventListener('keydown', shortcut);
    return () => document.removeEventListener('keydown', shortcut);
  }, [router, activePath]);
  const extras = [
    ...links.slice(4),
    ...(custom
      ? [{ icon: Star, label: '自定义', href: '/douban?type=custom' }]
      : []),
    { icon: Megaphone, label: '公告', href: '/announcements' },
    ...(owner ? [{ icon: Monitor, label: '用户监控', href: '/monitor' }] : []),
  ];
  const current = (href: string) => (activePath === href ? 'page' : undefined);
  const navLink = ({ href, label, icon: Icon }: (typeof links)[number]) => (
    <Link
      key={href}
      href={href}
      aria-current={current(href)}
      onClick={() => menu.current?.close()}
    >
      <Icon size={20} />
      {label}
    </Link>
  );
  return (
    <>
      <header
        className='site-bar'
        data-player={activePath === '/play' || undefined}
      >
        <div className='bar-inner'>
          {activePath === '/play' && (
            <button
              className='tool'
              aria-label='返回'
              onClick={() => router.back()}
            >
              <ArrowLeft size={20} />
            </button>
          )}
          <Link
            href='/'
            className='brand'
            title={siteName}
            aria-label={siteName}
          >
            <SiteMark />
            <span className='truncate'>{siteName}</span>
          </Link>
          <nav className='main-links' aria-label='主导航'>
            {links.slice(0, 4).map(navLink)}
            {extras.map(navLink)}
          </nav>
          <div className='bar-tools'>
            <Link
              className='tool search-tool'
              href='/search'
              title='搜索 (/)'
              aria-label='搜索'
              aria-current={current('/search')}
            >
              <Search size={19} />
              <span>搜索</span>
              <kbd>/</kbd>
            </Link>
            <Link
              className='tool saved-tool'
              href={favorites}
              title='我的收藏'
              aria-label='我的收藏'
              aria-current={current(favorites)}
            >
              <Heart
                size={19}
                fill={current(favorites) ? 'currentColor' : 'none'}
              />
              <span>收藏</span>
            </Link>
            <ThemeToggle />
            <UserMenu />
          </div>
        </div>
      </header>
      <main className='site-content'>{children}</main>
      <nav className='bottom-links' aria-label='移动导航'>
        {links.slice(0, 4).map(navLink)}
        <button
          aria-haspopup='dialog'
          data-active={extras.some((link) => !!current(link.href))}
          onClick={() => menu.current?.showModal()}
        >
          <Ellipsis size={20} />
          {extras.find((link) => current(link.href))?.label || '更多'}
        </button>
      </nav>
      <dialog
        ref={menu}
        className='site-dialog'
        aria-label='更多栏目'
        onClick={(e) => {
          if (e.target === menu.current) menu.current.close();
        }}
      >
        <div className='dialog-inner'>
          <div className='dialog-title'>
            更多栏目
            <button
              className='tool'
              onClick={() => menu.current?.close()}
              aria-label='关闭'
            >
              <X size={18} />
            </button>
          </div>
          <div className='more-links'>{extras.map(navLink)}</div>
        </div>
      </dialog>
    </>
  );
}
