import { useEffect, useState } from 'react';
import { Icon } from '../layout/Icon';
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

const action = 'dialog-action';
interface Props {
  content: ShareContent;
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
  return <SharePreview content={content} image={image} />;
}

export function SharePreview({
  content,
  image,
}: Pick<Props, 'content'> & { image: { file: File; url: string } }) {
  const [feedback, setFeedback] = useState('');
  const canShare = supportsImageShare(image.file);
  return (
    <>
      <img
        className="share-preview"
        width="1080"
        height="1350"
        src={image.url}
        alt={
          'poem' in content ? content.poem.title + '籤詩分享圖' : content.gameName + '號碼分享圖'
        }
      />
      <div className="dialog-actions">
        {canShare && (
          <button
            className={action + ' is-primary'}
            onClick={async () => {
              const result = await shareImage(image.file);
              setFeedback(result === 'failed' ? '無法分享圖片，請先下載 PNG。' : '');
            }}
          >
            分享圖片
          </button>
        )}
        <a
          className={canShare ? action : action + ' is-primary'}
          href={image.url}
          download={image.file.name}
        >
          <Icon name="download" size={17} /> 下載 PNG
        </a>
      </div>
      <p className="paper-hint">
        {canShare
          ? '分享圖片時可在系統選單選擇 LINE。'
          : '傳送圖片到 LINE 請先下載，或長按圖片儲存。'}
      </p>
      {feedback && <Toast message={feedback} />}
    </>
  );
}

export default function ShareDialog({ content }: Props) {
  const [page, setPage] = useState(0);
  const [pages] = useState(() => ('sets' in content ? numberPages(content) : []));
  const { share, message } = useShareFeedback();
  const text = formatShareText(content);
  const line = lineShareUrl(text);
  return (
    <div className="share-content">
      {pages.length > 1 && (
        <div className="share-paging">
          <button className={action} disabled={page === 0} onClick={() => setPage(page - 1)}>
            上一張
          </button>
          <span aria-live="polite">
            {page + 1} / {pages.length}
          </span>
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
      <div className="dialog-actions">
        {line.length <= 2000 ? (
          <a href={line} target="_blank" rel="noopener noreferrer" className={action + ' is-line'}>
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
        <summary className="min-h-11 py-3 font-bold text-[var(--wine)]">查看分享文字</summary>
        <p className="break-words whitespace-pre-wrap select-text">{text}</p>
      </details>
    </div>
  );
}
