'use client';

import { Check, Moon, Palette, Sun, X } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useEffect, useRef, useState } from 'react';

const swatches = [
  ['松石', 168],
  ['海蓝', 212],
  ['鸢尾', 260],
  ['玫瑰', 336],
  ['琥珀', 32],
  ['青柠', 96],
] as const;
const modes = [
  ['light', '浅色'],
  ['dark', '深色'],
  ['system', '跟随系统'],
] as const;

export function ThemeToggle() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const panel = useRef<HTMLDialogElement>(null);
  const [ready, setReady] = useState(false);
  const [storageFailed, setStorageFailed] = useState(false);
  const [hue, setHue] = useState<number>(168);
  const mode = resolvedTheme === 'dark' ? 'dark' : 'light';
  useEffect(() => {
    setReady(true);
  }, []);
  useEffect(() => {
    function sync() {
      const root = document.documentElement;
      const saved = root.style.getPropertyValue('--hue-' + mode);
      setHue(saved ? Number(saved) : 168);
      let meta = document.querySelector<HTMLMetaElement>(
        'meta[name="theme-color"]'
      );
      if (!meta) {
        meta = document.createElement('meta');
        meta.name = 'theme-color';
        document.head.appendChild(meta);
      }
      meta.content = getComputedStyle(document.body).backgroundColor;
    }
    function onStorage(e: StorageEvent) {
      if (e.key !== 'stv-hue-dark' && e.key !== 'stv-hue-light') return;
      const changed = e.key === 'stv-hue-dark' ? 'dark' : 'light';
      const n = Number(e.newValue);
      document.documentElement.style.setProperty(
        '--hue-' + changed,
        e.newValue !== null && n >= 0 && n < 360 ? String(n) : '168'
      );
      sync();
    }
    sync();
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [mode]);
  function apply(value: number) {
    setHue(value);
    document.documentElement.style.setProperty('--hue-' + mode, String(value));
    const meta = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]'
    );
    if (meta) meta.content = getComputedStyle(document.body).backgroundColor;
    try {
      localStorage.setItem('stv-hue-' + mode, String(value));
    } catch {
      setStorageFailed(true);
    }
  }
  const dark = ready && mode === 'dark';
  const toggleLabel = dark ? '切换到浅色' : '切换到深色';
  return (
    <>
      <button
        className='tool mode-toggle'
        aria-label={toggleLabel}
        title={toggleLabel}
        onClick={() => setTheme(dark ? 'light' : 'dark')}
      >
        {dark ? <Sun size={19} /> : <Moon size={19} />}
      </button>
      <button
        className='tool'
        title='外观与配色'
        aria-label='外观与配色'
        aria-haspopup='dialog'
        onClick={() => panel.current?.showModal()}
      >
        <Palette size={20} />
      </button>
      <dialog
        className='site-dialog'
        ref={panel}
        aria-label='外观与配色'
        onClick={(e) => {
          if (e.target === panel.current) panel.current.close();
        }}
      >
        <div className='dialog-inner'>
          <div className='dialog-title'>
            外观与配色
            <button
              className='tool'
              aria-label='关闭'
              onClick={() => panel.current?.close()}
            >
              <X size={19} />
            </button>
          </div>
          <div className='mode-row'>
            {modes.map(([value, name]) => (
              <button
                key={value}
                aria-pressed={theme === value}
                onClick={() => setTheme(value)}
              >
                {name}
              </button>
            ))}
          </div>
          <div className='flex justify-between items-center text-sm mt-5 mb-3'>
            <strong>{dark ? '深色' : '浅色'}配色</strong>
            <button className='quiet' onClick={() => apply(168)}>
              恢复默认
            </button>
          </div>
          <div className='grid grid-cols-3 gap-2'>
            {swatches.map(([name, value]) => (
              <button
                className='swatch'
                key={value}
                aria-pressed={hue === value}
                onClick={() => apply(value)}
              >
                <span
                  style={{
                    background:
                      'hsl(' + value + ' 70% ' + (dark ? '66%' : '38%') + ')',
                  }}
                >
                  {hue === value && <Check size={14} strokeWidth={3} />}
                </span>
                {name}
              </button>
            ))}
          </div>
          <label className='mt-5 flex justify-between text-sm' htmlFor='hue'>
            自定义色相<output>{hue}°</output>
          </label>
          <input
            id='hue'
            className='hue'
            type='range'
            min={0}
            max={359}
            value={hue}
            onChange={(e) => apply(Number(e.target.value))}
          />
          <p className='text-xs text-[var(--muted)]'>
            {storageFailed
              ? '浏览器禁止本地存储，当前配色仅本次生效。'
              : '浅色和深色的配色分别保存在这台设备上。'}
          </p>
        </div>
      </dialog>
    </>
  );
}
