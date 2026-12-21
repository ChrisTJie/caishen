import { useRef, useState } from 'react';
import type { useHistory } from '../../hooks/useHistory';
import { LOTTERY_GAMES, setCategoryLabel, HISTORY_LIMIT } from '../../constants';
import { historyDate, serializeHistory } from '../../lib/history';
import { checkInput } from '../../lib/checkDraw';
import { HistoryTicket } from './HistoryTicket';
import { ShareButton } from '../ui/ShareButton';
import { useDismiss } from '../../hooks/useDismiss';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll';

type Props = Omit<ReturnType<typeof useHistory>, 'addToHistory'> & { onClose: () => void };
const games = Object.values(LOTTERY_GAMES);
const field =
  'min-h-11 min-w-0 w-full rounded-lg border border-yellow-500/30 bg-red-950 px-2 text-base text-yellow-50';
const action = 'min-h-10 px-2 text-sm text-yellow-200 hover:underline disabled:opacity-40';
const time = new Intl.DateTimeFormat('zh-TW', {
  timeZone: 'Asia/Taipei',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function HistoryPanel({
  history,
  warning,
  onImport,
  onFavorite,
  onRemove,
  onClear,
  onClose,
}: Props) {
  const panelRef = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [favorites, setFavorites] = useState(false);
  const [main, setMain] = useState('');
  const [extra, setExtra] = useState('');
  const [notice, setNotice] = useState('');
  const game = games.find((g) => g.name === name);
  const { draw, error } = game ? checkInput(game, main, extra) : {};
  const visible = history.filter(
    (item) =>
      (!name || item.gameName === name) &&
      (!date || historyDate(item.timestamp) === date) &&
      (!favorites || item.favorite),
  );
  function resetDraw() {
    setMain('');
    setExtra('');
  }
  function exportBackup() {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(
      new Blob([serializeHistory(history)], { type: 'application/json' }),
    );
    link.download = 'caishen-' + historyDate(Date.now()) + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  async function importBackup(backup: File) {
    try {
      if (backup.size > 5 * 1024 * 1024) throw new Error('備份不可超過 5 MB');
      const count = onImport(await backup.text());
      setNotice('已新增 ' + count + ' 筆，重複紀錄保留本機版本。');
    } catch (e) {
      setNotice(
        e instanceof Error && !(e instanceof SyntaxError)
          ? e.message
          : '無法讀取備份，請選擇匯出的 JSON 檔。',
      );
    }
  }
  const { closing, requestClose } = useDismiss(onClose);
  useLockBodyScroll(true);
  useFocusTrap(true, panelRef, requestClose);

  return (
    <>
      <div
        className={`fixed inset-0 z-[110] bg-black/70 ${closing ? 'animate-overlay-out' : 'animate-overlay-in'}`}
        onClick={requestClose}
        aria-hidden="true"
      />

      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="history-title"
        className={`fixed top-0 right-0 z-[120] flex h-full w-full max-w-full flex-col border-l border-yellow-500/30 bg-gradient-to-b from-[#4a0808] to-[#2a0505] shadow-2xl outline-none sm:max-w-md ${closing ? 'animate-sheet-out' : 'animate-sheet-in'}`}
      >
        <div className="flex h-full min-h-0 flex-col px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] text-yellow-100 sm:px-6 sm:pt-[max(1.5rem,env(safe-area-inset-top))] sm:pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <div className="mb-4 flex items-center justify-between border-b border-yellow-500/20 pb-4 sm:mb-6">
            <h2
              id="history-title"
              className="bg-gradient-to-r from-yellow-200 to-yellow-500 bg-clip-text text-xl font-black tracking-wide text-transparent sm:text-2xl sm:tracking-widest"
            >
              歷史紀錄
            </h2>
            <button
              type="button"
              onClick={requestClose}
              aria-label="關閉歷史紀錄"
              className="flex h-11 w-11 items-center justify-center rounded-full text-xl text-yellow-100/80 transition-colors hover:text-yellow-400"
            >
              ✕
            </button>
          </div>

          <div className="custom-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto text-sm">
            <div className="grid grid-cols-2 gap-2">
              <label>
                彩種
                <select
                  className={field}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    resetDraw();
                  }}
                >
                  <option value="">全部彩種</option>
                  {Array.from(
                    new Set([
                      ...games.map((g) => g.name),
                      '自定義選號',
                      ...history.map((i) => i.gameName),
                    ]),
                  ).map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
              <label className="min-w-0">
                選號日期（台灣）
                <input
                  className={field}
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </label>
            </div>
            <div className="flex items-center justify-between">
              <label>
                <input
                  type="checkbox"
                  className="accent-yellow-400"
                  checked={favorites}
                  onChange={(e) => setFavorites(e.target.checked)}
                />{' '}
                只看收藏
              </label>
              <button
                className={action}
                onClick={() => {
                  setName('');
                  setDate('');
                  setFavorites(false);
                  resetDraw();
                }}
              >
                重設篩選
              </button>
            </div>
            <section className="space-y-2 rounded-xl border border-yellow-500/20 bg-red-950/50 p-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-yellow-200">手動對獎</h3>
                {game && (
                  <button className={action} onClick={resetDraw}>
                    清空獎號
                  </button>
                )}
              </div>
              {game ? (
                <>
                  <label className="block">
                    {game.zoneB ? '第一區' : '一般號碼'}（1–{game.zoneA.max}，共 {game.zoneA.count}{' '}
                    碼）
                    <input
                      className={field}
                      value={main}
                      onChange={(e) => setMain(e.target.value)}
                      placeholder="以空格或逗號分隔"
                    />
                  </label>
                  {game.id !== '539' && (
                    <label className="block">
                      {game.zoneB ? '第二區（1–8）' : '特別號（1–49）'}
                      <input
                        className={field}
                        inputMode="numeric"
                        value={extra}
                        onChange={(e) => setExtra(e.target.value)}
                        placeholder="請輸入 1 碼"
                      />
                    </label>
                  )}
                  <p role="status" className="text-xs text-yellow-200">
                    {error ||
                      (draw ? '已比對下方所有紀錄，請自行確認期別。' : '請輸入同一期完整獎號。')}
                  </p>
                  <p className="text-xs text-yellow-100/75">
                    僅比對常態獎項，不含加碼。結果以台灣彩券公告為準。
                  </p>
                </>
              ) : (
                <p className="text-xs">
                  {name ? '此類紀錄不支援對獎。' : '請先選擇大樂透、威力彩或今彩 539。'}
                </p>
              )}
            </section>
            <p className="text-xs text-yellow-100/80">
              顯示 {visible.length} 筆 · 已儲存 {history.length} / {HISTORY_LIMIT} 筆
            </p>
            {!visible.length && (
              <p className="py-6 text-center">
                {history.length ? '沒有符合篩選條件的紀錄' : '尚無選號紀錄'}
              </p>
            )}
            {visible.map((item) => (
              <article
                key={item.id}
                className="space-y-3 rounded-xl border border-yellow-500/20 bg-red-950/40 p-3"
              >
                <div className="flex items-center justify-between">
                  <strong className="text-yellow-200">{item.gameName}</strong>
                  <span className="text-xs">
                    {historyDate(item.timestamp)} {time.format(item.timestamp)}
                  </span>
                </div>
                {item.fortuneTitle && (
                  <p className="text-xs">
                    靈籤：{item.fortuneTitle} {item.fortuneLevel}
                  </p>
                )}
                {item.sets.map((set, i) => (
                  <HistoryTicket
                    key={i}
                    draw={draw}
                    set={set}
                    label={item.sets.length > 1 ? setCategoryLabel(i) : undefined}
                  />
                ))}
                <div className="flex flex-wrap justify-between border-t border-yellow-500/15">
                  <button
                    className={action}
                    aria-pressed={!!item.favorite}
                    onClick={() => onFavorite(item.id)}
                  >
                    {item.favorite ? '★ 已收藏' : '☆ 收藏'}
                  </button>
                  <ShareButton compact label="分享" content={{
                    gameName: item.gameName,
                    sets: item.sets,
                    fortune: item.fortuneTitle && item.fortuneLevel
                      ? { title: item.fortuneTitle, level: item.fortuneLevel }
                      : null,
                  }} />
                  <button
                    className={action}
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(
                          item.sets
                            .map(
                              (set) =>
                                set.zoneA.join(' ') +
                                (set.zoneB ? ' + ' + set.zoneB.join(' ') : ''),
                            )
                            .join('\n'),
                        );
                        setNotice('已複製 ' + item.sets.length + ' 組號碼');
                      } catch {
                        setNotice('無法複製，請手動選取號碼。');
                      }
                    }}
                  >
                    複製號碼
                  </button>
                  <button
                    className={action}
                    onClick={() => {
                      if (window.confirm('確定刪除這筆' + item.gameName + '紀錄？'))
                        onRemove(item.id);
                    }}
                  >
                    刪除
                  </button>
                </div>
              </article>
            ))}
          </div>
          <footer className="mt-3 border-t border-yellow-500/20 pt-2 text-xs">
            {warning && <p role="alert">{warning}</p>}
            <p role="status">{notice}</p>
            <div className="flex justify-between">
              <button className={action} disabled={!history.length} onClick={exportBackup}>
                匯出全部
              </button>
              <input
                ref={file}
                hidden
                type="file"
                accept=".json,application/json"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) void importBackup(f);
                }}
              />
              <button className={action} onClick={() => file.current?.click()}>
                匯入備份
              </button>
              <button
                className="min-h-11 text-sm text-red-200 disabled:opacity-40"
                disabled={!history.length}
                onClick={() => {
                  if (
                    window.confirm(
                      '將刪除全部 ' +
                        history.length +
                        ' 筆紀錄，包含收藏與未顯示的紀錄。確定清除？',
                    )
                  ) {
                    onClear();
                    setNotice('已清除全部紀錄');
                  }
                }}
              >
                清除全部
              </button>
            </div>
          </footer>
        </div>
      </div>
    </>
  );
}
