import { useState, lazy, Suspense } from 'react';
import { createPortal } from 'react-dom';
import type { ShareContent } from '../../lib/share';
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
            : 'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-yellow-500/40 bg-yellow-500/10 px-4 py-2 text-sm font-bold text-yellow-100 hover:bg-yellow-500/20'
        }
      >
        {!compact && (
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 15V3m-5 5 5-5 5 5M5 12H3v9h18v-9h-2" />
          </svg>
        )}
        {label}
      </button>
      {snapshot &&
        createPortal(
          <ChunkBoundary
            fallback={
              <button
                className="fixed inset-x-4 bottom-10 z-[300] rounded-xl bg-red-950 p-4 text-white"
                onClick={() => setSnapshot(null)}
              >
                分享工具無法載入，點此關閉並重新整理頁面後再試。
              </button>
            }
          >
            <Suspense
              fallback={
                <p
                  role="status"
                  className="fixed inset-x-4 bottom-10 z-[300] text-center text-white"
                >
                  載入分享工具…
                </p>
              }
            >
              <ShareDialog content={snapshot} onClose={() => setSnapshot(null)} />
            </Suspense>
          </ChunkBoundary>,
          document.body,
        )}
    </>
  );
}
