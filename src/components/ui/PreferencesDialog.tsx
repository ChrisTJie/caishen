import { useEffect, useRef } from 'react';
import { DEFAULT_SET_COUNTS, LOTTERY_GAMES } from '../../constants';
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll';
import { defaults, type Preferences } from '../../lib/preferences';

interface Props {
  value: Preferences;
  saved: boolean;
  onChange: (next: Preferences) => void;
  onClose: () => void;
}

const option =
  'min-h-11 flex-1 rounded-xl border border-amber-200/30 px-2 text-sm font-bold text-amber-100 aria-pressed:border-amber-300 aria-pressed:bg-amber-200 aria-pressed:text-red-950';

export function PreferencesDialog({ value, saved, onChange, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { favorites, count } = value;
  useLockBodyScroll(true);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="prefs-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-auto max-h-[92dvh] w-[min(92vw,27rem)] max-w-none overflow-y-auto rounded-3xl border border-amber-300/50 bg-gradient-to-br from-[#670e13] to-[#300505] p-5 text-amber-50 shadow-2xl backdrop:bg-black/70 sm:p-6"
    >
      <div className="mb-5 flex items-center justify-between">
        <h2 id="prefs-title" className="text-xl font-black tracking-widest text-amber-200">
          偏好設定
        </h2>
        <button className="size-11 text-xl" aria-label="關閉設定" onClick={onClose}>
          ✕
        </button>
      </div>
      <fieldset>
        <legend className="font-bold">常用彩種</legend>
        <p className="my-2 text-xs leading-5 text-amber-100/80">
          依選取順序排在首頁前方，可複選。再次點選可取消。
        </p>
        <div className="flex flex-wrap gap-2">
          {Object.values(LOTTERY_GAMES).map((game) => {
            const index = favorites.indexOf(game.id);
            return (
              <button
                key={game.id}
                aria-pressed={index >= 0}
                className={option + ' whitespace-nowrap'}
                onClick={() =>
                  onChange({
                    ...value,
                    favorites:
                      index >= 0
                        ? favorites.filter((id) => id !== game.id)
                        : [...favorites, game.id],
                  })
                }
              >
                {index >= 0 && (
                  <span className="mr-1" aria-hidden="true">
                    {index + 1}.
                  </span>
                )}
                {game.name}
              </button>
            );
          })}
        </div>
      </fieldset>
      <fieldset className="my-5">
        <legend className="font-bold">預設選號組數</legend>
        <p className="my-2 text-xs leading-5 text-amber-100/80">
          套用至首頁所有彩種，仍可在各張選號卡調整。
        </p>
        <div className="flex gap-2">
          {DEFAULT_SET_COUNTS.map((n) => (
            <button
              key={n}
              aria-pressed={count === n}
              className={option}
              onClick={() => onChange({ ...value, count: n })}
            >
              {n} 組
            </button>
          ))}
        </div>
      </fieldset>
      <div className="divide-y divide-amber-200/15 border-y border-amber-200/20">
        {(['music', 'effects'] as const).map((key) => {
          const music = key === 'music';
          const name = music ? '背景音樂' : '操作音效';
          return (
            <button
              key={key}
              role="switch"
              aria-label={name}
              aria-checked={value[key]}
              className="flex w-full items-center justify-between gap-4 py-3 text-left"
              onClick={() => onChange({ ...value, [key]: !value[key] })}
            >
              <span className="font-bold">
                {name}
                <span className="mt-1 block text-xs font-normal text-amber-100/80">
                  {music ? '重新開啟後，首次互動時播放' : '選號滾動、開獎與揭籤提示音'}
                </span>
              </span>
              <span
                className={
                  'flex h-7 w-12 shrink-0 items-center rounded-full p-1 ' +
                  (value[key] ? 'justify-end bg-amber-300' : 'bg-red-950 ring-1 ring-amber-200/40')
                }
              >
                <span
                  className={'size-5 rounded-full ' + (value[key] ? 'bg-red-950' : 'bg-amber-100')}
                />
              </span>
            </button>
          );
        })}
      </div>
      <p role="status" className="my-3 text-xs text-amber-100/80">
        {saved ? '變更會自動儲存在此瀏覽器。' : '無法儲存，設定只在本次使用期間有效。'}
      </p>
      <div className="flex items-center gap-4">
        <button onClick={() => onChange(defaults)} className="min-h-11 px-2 text-sm text-amber-200">
          恢復預設
        </button>
        <button
          onClick={onClose}
          className="min-h-11 flex-1 rounded-xl bg-gradient-to-b from-amber-100 to-amber-400 font-bold text-red-950"
        >
          完成
        </button>
      </div>
    </dialog>
  );
}
