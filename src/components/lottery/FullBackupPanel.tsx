import { useRef, useState } from 'react';
import { LOTTERY_GAMES } from '../../constants';
import { historyDate } from '../../lib/history';
import {
  parseBackup,
  planRestore,
  serializeBackup,
  type BackupData,
  type RestorePlan,
} from '../../lib/fullBackup';
import { commitRestore, storageSnapshot } from '../../lib/restoreStorage';

interface Props {
  data: BackupData;
  onBack: () => void;
  onRestore: (next: BackupData) => void;
}

interface Preview {
  plan: RestorePlan;
  local: string;
  before: (string | null)[];
  filename: string;
}

function summary(data: BackupData['preferences']) {
  const names = data.favorites.map(
    (id) => Object.values(LOTTERY_GAMES).find((game) => game.id === id)?.name,
  );
  return (
    '常用彩種：' +
    (names.join('、') || '無') +
    ' · ' +
    data.count +
    ' 組 · 音樂' +
    (data.music ? '開' : '關') +
    ' · 音效' +
    (data.effects ? '開' : '關')
  );
}

function Group({
  label,
  group,
}: {
  label: string;
  group: RestorePlan['history' | 'fortunes' | 'presets'];
}) {
  return (
    <section className="paper-card space-y-2">
      <h3 className="flex justify-between font-bold">
        {label}
        <span>
          合併後 {group.items.length} / {group.limit}
        </span>
      </h3>
      <p>
        新增 {group.added} · 重複 {group.duplicates} · 衝突 {group.conflicts.length}
      </p>
      {group.overflow > 0 && (
        <p className="field-error">超出上限 {group.overflow} 筆，請先整理資料。</p>
      )}
      {group.conflicts.length > 0 && (
        <details>
          <summary className="cursor-pointer text-[var(--wine)]">查看衝突（保留本機版本）</summary>
          <ul className="paper-hint break-all">
            {group.conflicts.map((text, i) => (
              <li key={i}>{text}</li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

export function FullBackupPanel({ data, onBack, onRestore }: Props) {
  const file = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [replace, setReplace] = useState(false);
  const primary = 'min-h-11 rounded-xl bg-[var(--wine)] px-4 font-bold text-white';
  const plan = preview?.plan;
  function download() {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(
      new Blob([serializeBackup(data)], { type: 'application/json' }),
    );
    link.download = 'caishen-full-' + historyDate(Date.now()) + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  async function read(input: File) {
    setError('');
    setBusy(true);
    setReplace(false);
    try {
      if (input.size > 10 * 1024 * 1024) throw new Error('完整備份不可超過 10 MB。');
      const backup = parseBackup(await input.text());
      setPreview({
        plan: planRestore(data, backup),
        local: JSON.stringify(data),
        before: storageSnapshot(window.localStorage),
        filename: input.name,
      });
    } catch (e) {
      setError(
        e instanceof Error && !(e instanceof DOMException)
          ? e.message
          : '無法讀取檔案或本機資料，請確認瀏覽器權限。',
      );
    } finally {
      setBusy(false);
    }
  }
  function confirm() {
    if (!preview || !plan) return;
    try {
      if (JSON.stringify(data) !== preview.local)
        throw new Error('預覽後本機資料已變動，請重新選檔。');
      const next = commitRestore(window.localStorage, preview.before, data, plan, replace);
      onRestore(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : '無法還原，請確認本機儲存權限。');
    }
  }
  return (
    <>
      <div className="history-content space-y-3" key={preview ? 'preview' : 'backup'}>
        {plan && preview ? (
          <>
            <section className="check-card space-y-2">
              <h3 className="paper-title">還原預覽</h3>
              <p className="break-all">{preview.filename}</p>
              <p className="paper-hint">
                選號與規則依識別碼合併，籤詩依日期合併。重複及衝突資料不覆寫。
              </p>
            </section>
            <Group label="選號紀錄" group={plan.history} />
            <Group label="求籤日" group={plan.fortunes} />
            <Group label="常用規則" group={plan.presets} />
            <section className="paper-card space-y-2">
              <h3 className="font-bold">偏好設定</h3>
              <p className="paper-hint">本機 · {summary(data.preferences)}</p>
              <p className="paper-hint">備份 · {summary(plan.preferences)}</p>
              <label className="flex min-h-11 items-center gap-2 font-bold">
                <input
                  type="checkbox"
                  className="size-5"
                  checked={replace}
                  onChange={(e) => setReplace(e.target.checked)}
                />
                以備份覆蓋本機偏好設定
              </label>
            </section>
          </>
        ) : (
          <>
            <section className="check-card space-y-3">
              <h3 className="paper-title">完整資料備份</h3>
              <p>
                選號紀錄 {data.history.length} 筆 · 籤詩 {data.fortunes.length} 天 · 常用規則{' '}
                {data.presets.length} 筆
              </p>
              <p className="paper-hint">包含期別、收藏及偏好設定。JSON 檔未加密，請妥善保存。</p>
              <button className={primary + ' w-full'} autoFocus onClick={download}>
                下載完整備份
              </button>
            </section>
            <section className="paper-card space-y-3">
              <h3 className="paper-title">從備份還原</h3>
              <p className="paper-hint">選擇完整備份 JSON，先預覽合併結果，確認後才會寫入本機。</p>
              <input
                type="file"
                hidden
                ref={file}
                accept=".json,application/json"
                onChange={(e) => {
                  const chosen = e.target.files?.[0];
                  e.target.value = '';
                  if (chosen) void read(chosen);
                }}
              />
              <button
                className="paper-button w-full"
                disabled={busy}
                onClick={() => file.current?.click()}
              >
                {busy ? '讀取中…' : '選擇完整備份檔'}
              </button>
            </section>
          </>
        )}
      </div>
      <footer className="history-tools">
        {error && <p role="alert">{error}</p>}
        {plan && (
          <p role="status">
            {plan.blocked
              ? '合併後超出容量上限，整份備份暫不還原。'
              : plan.additions || replace
                ? '將新增 ' +
                  plan.additions +
                  ' 筆，' +
                  (replace ? '覆蓋偏好設定。' : '保留本機偏好設定。')
                : '沒有新資料，將保留本機偏好設定。'}
          </p>
        )}
        <div>
          <button className="record-action" onClick={onBack}>
            {plan ? '取消' : '返回歷史紀錄'}
          </button>
          {plan && (
            <>
              <button
                className="record-action"
                autoFocus
                onClick={() => {
                  setPreview(null);
                  setError('');
                  setReplace(false);
                }}
              >
                重新選檔
              </button>
              <button
                className={primary}
                disabled={plan.blocked || (!plan.additions && !replace) || !!error}
                onClick={confirm}
              >
                確認還原
              </button>
            </>
          )}
        </div>
      </footer>
    </>
  );
}
