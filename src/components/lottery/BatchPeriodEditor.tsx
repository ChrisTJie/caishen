import { useState } from 'react';
import type { HistoryItem } from '../../types';
import { historyDate, parsePeriod } from '../../lib/history';
import { previewPeriods, type PeriodBatch } from '../../lib/periodBatch';

const time = new Intl.DateTimeFormat('zh-TW', {
  timeZone: 'Asia/Taipei',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function RecordDetails({ item }: { item: HistoryItem }) {
  return (
    <span className="block min-w-0 space-y-1">
      <span className="block text-xs text-[var(--muted)]">
        {item.favorite && '★ '}
        {historyDate(item.timestamp)} {time.format(item.timestamp)} · {item.sets.length} 組
      </span>
      {item.sets.map((set, index) => (
        <span key={index} className="block font-semibold tabular-nums">
          {set.zoneA.map((n) => String(n).padStart(2, '0')).join(' ')}
          {set.zoneB && ' ＋ ' + set.zoneB.join(' ')}
        </span>
      ))}
    </span>
  );
}

interface Props {
  records: HistoryItem[];
  onCancel: () => void;
  onConfirm: (batch: PeriodBatch) => boolean;
}

export function BatchPeriodEditor({ records, onCancel, onConfirm }: Props) {
  const games = [...new Set(records.map((item) => item.gameName))];
  const [name, setName] = useState(games.length === 1 ? games[0] : '');
  const [draft, setDraft] = useState('');
  const [selected, setSelected] = useState(new Set<string>());
  const [preview, setPreview] = useState<PeriodBatch | null>(null);
  const [stale, setStale] = useState(false);
  const visible = records.filter((item) => item.gameName === name);
  const batch = previewPeriods(visible, name, selected, draft);
  const all = visible.length > 0 && selected.size === visible.length;
  const primary = 'min-h-11 rounded-xl bg-[var(--wine)] px-4 font-bold text-white';
  if (preview)
    return (
      <>
        <div className="history-content" key="preview">
          <section className="check-card space-y-2">
            <h3 className="paper-title">確認變更 · {preview.gameName}</h3>
            <p className="font-bold break-all">
              設定為第 {preview.period} 期，共 {preview.changes.length} 筆
            </p>
            <p>
              首次設定 {preview.changes.length - preview.overwritten} 筆 · 覆寫{' '}
              {preview.overwritten} 筆
            </p>
            {!!preview.unchanged && (
              <p className="paper-hint">另有 {preview.unchanged} 筆期別相同，已略過。</p>
            )}
            {!!preview.overwritten && (
              <p className="field-error">確認後將取代下列紀錄的原有期別，請先核對。</p>
            )}
          </section>
          <ol className="space-y-3">
            {preview.changes.map((item) => (
              <li key={item.id} className="paper-card space-y-2 p-3">
                <RecordDetails item={item} />
                <p className="break-all">
                  <strong className={item.drawPeriod ? 'text-[var(--wine)]' : ''}>
                    {item.drawPeriod ? '覆寫第 ' + item.drawPeriod + ' 期' : '原未指定'}
                  </strong>
                  {' → 第 ' + preview.period + ' 期'}
                </p>
              </li>
            ))}
          </ol>
        </div>
        <footer className="history-tools">
          {stale && <p role="alert">紀錄已變動，未寫入任何變更。請取消後重新選取。</p>}
          <div>
            <button className="record-action" onClick={onCancel}>
              取消
            </button>
            <button
              className="record-action"
              autoFocus
              disabled={stale}
              onClick={() => setPreview(null)}
            >
              返回修改
            </button>
            <button
              className={primary}
              disabled={stale}
              onClick={() => {
                if (!onConfirm(preview)) setStale(true);
              }}
            >
              確認變更 {preview.changes.length} 筆
            </button>
          </div>
        </footer>
      </>
    );
  return (
    <>
      <div className="history-content" key="select">
        <section className="check-card space-y-3">
          <h3 className="paper-title">批次設定期別</h3>
          <label className="block">
            彩種
            <select
              className="paper-field"
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setSelected(new Set());
                setDraft('');
              }}
            >
              <option value="" disabled>
                請選擇彩種
              </option>
              {games.map((game) => (
                <option key={game}>{game}</option>
              ))}
            </select>
          </label>
          <label className="block">
            新開獎期別
            <input
              className="paper-field"
              disabled={!name}
              inputMode="numeric"
              placeholder="請依票面輸入完整期號"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
          </label>
          {draft && !parsePeriod(draft) && (
            <p role="alert" className="field-error">
              請輸入 1 至 20 位數字。
            </p>
          )}
          <p className="paper-hint">只列出符合目前篩選的紀錄。每筆的所有組別共用同一期別。</p>
        </section>
        {name && (
          <div className="flex items-center justify-between">
            <span role="status">
              已選 {selected.size} / {visible.length} 筆
            </span>
            <button
              className="record-action"
              onClick={() => setSelected(new Set(all ? [] : visible.map((item) => item.id)))}
            >
              {all ? '取消全選' : '全選此彩種'}
            </button>
          </div>
        )}
        {visible.map((item) => (
          <label
            key={item.id}
            className="paper-card mt-2 flex cursor-pointer gap-3 p-3 has-checked:border-[var(--wine)]"
          >
            <input
              type="checkbox"
              checked={selected.has(item.id)}
              className="mt-0.5 size-5 shrink-0"
              onChange={(e) => {
                const next = new Set(selected);
                if (e.target.checked) next.add(item.id);
                else next.delete(item.id);
                setSelected(next);
              }}
            />
            <span className="min-w-0">
              <RecordDetails item={item} />
              <span className="mt-1 block font-bold break-all text-[var(--wine)]">
                {item.drawPeriod ? '第 ' + item.drawPeriod + ' 期' : '期別未指定'}
              </span>
            </span>
          </label>
        ))}
      </div>
      <footer className="history-tools">
        {batch && !batch.changes.length && <p role="status">所選紀錄已是此期別，無需變更。</p>}
        <div>
          <button className="record-action" onClick={onCancel}>
            取消
          </button>
          <button
            className={primary}
            disabled={!batch?.changes.length}
            onClick={() => setPreview(batch)}
          >
            預覽變更（{batch?.changes.length ?? 0} 筆）
          </button>
        </div>
      </footer>
    </>
  );
}
