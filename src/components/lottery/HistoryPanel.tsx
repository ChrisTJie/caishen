import { Icon } from '../layout/Icon';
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
const field = 'paper-field';
const action = 'record-action';
const displayName = (name: string) => (name === '自定義選號' ? '自訂選號' : name);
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
        className={`fixed inset-0 z-[110] bg-[#291510]/55 ${closing ? 'animate-overlay-out' : 'animate-overlay-in'}`}
        onClick={requestClose}
        aria-hidden="true"
      />

      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="history-title"
        className={`history-sheet fixed top-0 right-0 z-[120] flex h-dvh w-full max-w-[490px] flex-col shadow-2xl outline-none ${closing ? 'animate-sheet-out' : 'animate-sheet-in'}`}
      >
        <header className="history-head">
          <h2 id="history-title">
            <Icon name="history" size={24} />
            歷史紀錄
          </h2>
          <button type="button" onClick={requestClose} aria-label="關閉歷史紀錄">
            ✕
          </button>
        </header>
        <div className="history-content">
          <div className="history-filters">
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
                  <option key={n} value={n}>
                    {displayName(n)}
                  </option>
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
                className="size-4 align-middle accent-[#932126]"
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
          <section className="check-card space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="paper-title">
                <Icon name="dice" />
                手動對獎
              </h3>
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
                <p role="status" className={error ? 'field-error' : 'paper-hint'}>
                  {error ||
                    (draw ? '已比對下方所有紀錄，請自行確認期別。' : '請輸入同一期完整獎號。')}
                </p>
                <p className="paper-hint">僅比對常態獎項，不含加碼。結果以台灣彩券公告為準。</p>
              </>
            ) : (
              <p className="text-xs">
                {name ? '此類紀錄不支援對獎。' : '請先選擇大樂透、威力彩或今彩 539。'}
              </p>
            )}
          </section>
          <p className="paper-hint">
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
              className="record-card paper-card space-y-3"
              data-game={games.find((g) => g.name === item.gameName)?.id ?? 'custom'}
              aria-label={displayName(item.gameName)}
            >
              <div className="flex items-center justify-between">
                <strong className="record-name">{displayName(item.gameName)}</strong>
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
              <div className="record-actions">
                <button
                  className={action}
                  aria-pressed={!!item.favorite}
                  onClick={() => onFavorite(item.id)}
                >
                  {item.favorite ? '★ 已收藏' : '☆ 收藏'}
                </button>
                <ShareButton
                  compact
                  label="分享"
                  content={{
                    gameName: displayName(item.gameName),
                    sets: item.sets,
                    fortune:
                      item.fortuneTitle && item.fortuneLevel
                        ? { title: item.fortuneTitle, level: item.fortuneLevel }
                        : null,
                  }}
                />
                <button
                  className={action}
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(
                        item.sets
                          .map(
                            (set) =>
                              set.zoneA.join(' ') + (set.zoneB ? ' + ' + set.zoneB.join(' ') : ''),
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
                    if (window.confirm('確定刪除這筆' + displayName(item.gameName) + '紀錄？'))
                      onRemove(item.id);
                  }}
                >
                  刪除
                </button>
              </div>
            </article>
          ))}
        </div>
        <footer className="history-tools">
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
              className="record-action text-red-800"
              disabled={!history.length}
              onClick={() => {
                if (
                  window.confirm(
                    '將刪除全部 ' + history.length + ' 筆紀錄，包含收藏與未顯示的紀錄。確定清除？',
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
    </>
  );
}
