import { useState } from 'react';
import { parsePeriod } from '../../lib/history';

interface Props {
  period?: string;
  onSave: (period?: string) => void;
  onCheck: () => void;
  checking: boolean;
}

export function PeriodEditor({ period, onSave, onCheck, checking }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  if (draft === null)
    return (
      <div className="flex flex-wrap items-center gap-x-2 rounded-lg bg-[#faf5eb] px-2">
        <span className="mr-auto text-xs">{period ? '第 ' + period + ' 期' : '期別未指定'}</span>
        <button className="record-action" onClick={() => setDraft(period ?? '')}>
          {period ? '修改期別' : '設定期別'}
        </button>
        {!checking && (
          <button className="record-action" onClick={onCheck}>
            {period ? '對獎此期' : '單筆對獎'}
          </button>
        )}
      </div>
    );
  const parsed = parsePeriod(draft);
  function save(value?: string) {
    onSave(value);
    setDraft(null);
  }
  return (
    <form
      className="rounded-lg bg-[#faf5eb] p-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (parsed) save(parsed);
      }}
    >
      <label>
        開獎期別（整筆共用）
        <input
          autoFocus
          className="paper-field"
          inputMode="numeric"
          value={draft}
          placeholder="請輸入完整期號，保留開頭的 0"
          onChange={(event) => setDraft(event.target.value)}
        />
      </label>
      <p className="paper-hint">請依票面填寫，系統未向官方核實期別。</p>
      {draft && !parsed && (
        <p role="alert" className="field-error">
          請輸入 1 至 20 位數字。
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-x-2">
        {period && (
          <button className="record-action mr-auto" type="button" onClick={() => save()}>
            清除期別
          </button>
        )}
        <button className="record-action" type="button" onClick={() => setDraft(null)}>
          取消
        </button>
        <button className="record-action disabled:opacity-40" disabled={!parsed}>
          儲存期別
        </button>
      </div>
    </form>
  );
}
