import PageLayout from '@/components/PageLayout';

export default function Loading() {
  return (
    <PageLayout activePath='/play'>
      <div className='player-status' role='status'>
        正在打开播放器…
      </div>
    </PageLayout>
  );
}
