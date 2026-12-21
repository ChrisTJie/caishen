import { useState, lazy, Suspense } from 'react';
import { createPortal } from 'react-dom';
import type { ShareContent } from '../../lib/share';
import { PaperDialog } from './PaperDialog';
import { Icon } from '../layout/Icon';
import { ChunkBoundary } from './ChunkBoundary';

const ShareDialog = lazy(() => import('./ShareDialog'));

interface ShareButtonProps {
  content: ShareContent;
  label?: string;
  compact?: boolean;
}

export function ShareButton({ content, label = '分享好運', compact = false }: ShareButtonProps) {
  const [snapshot, setSnapshot] = useState<ShareContent | null>(null);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setSnapshot(content)}
        className={
          compact
            ? 'min-h-10 px-2 text-sm text-yellow-200 hover:underline'
            : 'share-trigger inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-yellow-500/40 bg-yellow-500/10 px-4 py-2 text-sm font-bold text-yellow-100 hover:bg-yellow-500/20'
        }
      >
        {!compact && <Icon name="share" />}
        {label}
      </button>
      {snapshot &&
        createPortal(
          <PaperDialog
            title={'poem' in snapshot ? '籤詩分享圖' : '號碼分享圖'}
            icon="share"
            closeLabel="關閉預覽"
            onClose={() => setSnapshot(null)}
          >
            <ChunkBoundary
              fallback={
                <button className="dialog-action" onClick={() => setSnapshot(null)}>
                  分享工具無法載入，點此關閉並重新整理頁面後再試。
                </button>
              }
            >
              <Suspense
                fallback={
                  <p role="status" className="paper-hint">
                    載入分享工具…
                  </p>
                }
              >
                <ShareDialog content={snapshot} />
              </Suspense>
            </ChunkBoundary>
          </PaperDialog>,
          document.body,
        )}
    </>
  );
}
