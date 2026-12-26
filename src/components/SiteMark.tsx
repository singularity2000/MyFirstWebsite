export function SiteMark() {
  return (
    <svg
      viewBox='0 0 40 40'
      width='36'
      height='36'
      className='site-mark'
      aria-hidden='true'
    >
      <circle cx='20' cy='20' r='15.5' fill='currentColor' />
      <ellipse
        cx='20'
        cy='20'
        rx='21'
        ry='8.6'
        transform='rotate(-32 20 20)'
        fill='none'
        stroke='currentColor'
        strokeWidth='2.2'
      />
      <path
        d='M16 13.8a1 1 0 0 1 1.5-.86l10.3 6.2a1 1 0 0 1 0 1.72l-10.3 6.2a1 1 0 0 1-1.5-.86Z'
        fill='var(--panel)'
      />
    </svg>
  );
}
