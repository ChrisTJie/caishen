import { useEffect, useRef, useState } from 'react';
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll';
import { useShareFeedback } from '../../hooks/useShareFeedback';
import {
  formatShareText,
  lineShareUrl,
  shareImage,
  supportsImageShare,
  type ShareContent,
} from '../../lib/share';
import { createShareCard, numberPages } from '../../lib/shareCard';
import { Toast } from './Toast';

const action =
  'flex min-h-11 items-center justify-center rounded-xl border border-amber-200/40 px-2 text-sm font-bold hover:brightness-110 disabled:opacity-40';
interface Props {
  content: ShareContent;
  onClose: () => void;
}

function Preview({
  content,
  page,
  pages,
}: {
  content: ShareContent;
  page: number;
  pages: ReturnType<typeof numberPages>;
}) {
  const [image, setImage] = useState<{ file: File; url: string } | null>(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  useEffect(() => {
    let disposed = false;
    let url: string;
    createShareCard(content, page, pages)
      .then((file) => {
        if (disposed) return;
        url = URL.createObjectURL(file);
        setImage({ file, url });
      })
      .catch(() => {
        if (!disposed) setError('無法製作圖片，仍可分享文字。');
      });
    return () => {
      disposed = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [content, page, pages]);
  if (error)
    return (
      <p role="alert" className="py-8">
        {error}
      </p>
    );
  if (!image)
    return (
      <p role="status" className="py-8">
        製作分享圖…
      </p>
    );
  const canShare = supportsImageShare(image.file);
  return (
    <>
      <img
        className="mx-auto h-auto max-h-[48dvh] w-auto max-w-full rounded-lg shadow-xl"
        width="1080"
        height="1350"
        src={image.url}
        alt={
          'poem' in content ? content.poem.title + '籤詩分享圖' : content.gameName + '號碼分享圖'
        }
      />
      <div className={'mt-4 grid gap-2 ' + (canShare ? 'grid-cols-2' : '')}>
        {canShare && (
          <button
            className={action + ' bg-amber-300 text-red-950'}
            onClick={async () => {
              const result = await shareImage(image.file);
              setFeedback(result === 'failed' ? '無法分享圖片，請先下載 PNG。' : '');
            }}
          >
            分享圖片
          </button>
        )}
        <a
          className={action + ' bg-amber-100 text-red-950'}
          href={image.url}
          download={image.file.name}
        >
          下載 PNG
        </a>
      </div>
      <p className="my-2 text-xs leading-5 text-amber-100/80">
        {canShare
          ? '分享圖片時可在系統選單選擇 LINE。'
          : '傳送圖片到 LINE 請先下載，或長按圖片儲存。'}
      </p>
      {feedback && <Toast message={feedback} />}
    </>
  );
}

export default function ShareDialog({ content, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [page, setPage] = useState(0);
  const [pages] = useState(() => ('sets' in content ? numberPages(content) : []));
  const { share, message } = useShareFeedback();
  const text = formatShareText(content);
  const line = lineShareUrl(text);
  useLockBodyScroll(true);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-label="分享預覽"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={(event) => event.stopPropagation()}
      className="fixed inset-0 m-auto max-h-[94dvh] w-[min(92vw,26rem)] max-w-none overflow-y-auto rounded-3xl border border-amber-400/50 bg-[#43090c] p-4 text-center text-amber-50 shadow-2xl backdrop:bg-black/75"
    >
      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-bold tracking-widest">
          {'poem' in content ? '籤詩分享圖' : '號碼分享圖'}
        </h2>
        <button type="button" className="min-h-11 px-2 text-sm text-amber-200" onClick={onClose}>
          關閉預覽
        </button>
      </div>
      {pages.length > 1 && (
        <div className="mb-2 flex items-center justify-between text-sm">
          <button className={action} disabled={page === 0} onClick={() => setPage(page - 1)}>
            上一張
          </button>
          圖片 {page + 1} / {pages.length}
          <button
            className={action}
            disabled={page + 1 === pages.length}
            onClick={() => setPage(page + 1)}
          >
            下一張
          </button>
        </div>
      )}
      <Preview key={page} content={content} page={page} pages={pages} />
      <div className="grid grid-cols-2 gap-2">
        {line.length <= 2000 ? (
          <a
            href={line}
            target="_blank"
            rel="noopener noreferrer"
            className={action + ' border-transparent bg-[#087d41] text-white'}
          >
            LINE 文字分享
          </a>
        ) : (
          <span className="self-center text-xs">內容過長，請用文字分享或分張下載</span>
        )}
        <button type="button" className={action} onClick={() => void share(text)}>
          {typeof navigator.share === 'function' ? '分享文字' : '複製文字'}
        </button>
      </div>
      {message && <Toast message={message} />}
      <details className="mt-3 text-left text-sm">
        <summary className="cursor-pointer py-2 text-amber-200">查看分享文字</summary>
        <p className="break-words whitespace-pre-wrap select-text">{text}</p>
      </details>
    </dialog>
  );
}
