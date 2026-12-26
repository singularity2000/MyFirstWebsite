export default function DoubanCardSkeleton() {
  return (
    <div aria-hidden='true' className='skeleton'>
      <div className='poster' />
      <div className='mt-2 h-4 w-3/4 rounded bg-[var(--subtle)]' />
    </div>
  );
}
