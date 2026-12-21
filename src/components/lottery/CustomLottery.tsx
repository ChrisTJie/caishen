import { useRef, useState } from 'react';
import { Icon } from '../layout/Icon';
import { PageBanner } from '../layout/PageBanner';
import { generateDraw, validateCustomRange, writeNumberSet } from '../../lib/lottery';
import { createPreset, loadPresets, savePresets } from '../../lib/presets';
import { PRESET_LIMIT } from '../../constants';
import { useFortune } from '../../context/FortuneContext';
import { useRollingDraw } from '../../hooks/useRollingDraw';
import { ShareButton } from '../ui/ShareButton';
import type { CustomPreset, NumberSet, NumberRange } from '../../types';

interface CustomLotteryProps {
  onSave: (name: string, sets: NumberSet[]) => void;
}

const fields = [
  ['min', '最小值'],
  ['max', '最大值'],
  ['count', '選號個數'],
] as const;

export function CustomLottery({ onSave }: CustomLotteryProps) {
  const { poem } = useFortune();
  const [inputs, setInputs] = useState({ min: '1', max: '49', count: '6' });
  const [drawnRange, setDrawnRange] = useState<NumberRange | null>(null);
  const [presetName, setPresetName] = useState('');
  const [presets, setPresets] = useState(loadPresets);
  const [storageError, setStorageError] = useState(false);
  const { loading, result, display, start } = useRollingDraw();
  const digitRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const min = Number(inputs.min),
    max = Number(inputs.max),
    count = Number(inputs.count);
  const error = Object.values(inputs).includes('')
    ? '請填寫所有欄位。'
    : validateCustomRange(min, max, count);

  async function handleGenerate() {
    if (error || loading) return;
    const range = { min, max, count };
    const preview = () => generateDraw(range);
    const final = preview();
    setDrawnRange(range);
    await start(preview, final, {
      onFrame: (next) => writeNumberSet(next, digitRefs.current),
    });
    onSave('自定義選號', [final]);
  }

  function updatePresets(next: CustomPreset[]) {
    setPresets(next);
    try {
      savePresets(next);
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }

  function handleSavePreset() {
    if (error) return;
    const next = createPreset(presetName, min, max, count);
    updatePresets([next, ...presets].slice(0, PRESET_LIMIT));
    setPresetName('');
  }

  return (
    <>
      <PageBanner title="自訂選號">設定號碼範圍與個數，每次隨機選出不重複的號碼。</PageBanner>
      <div className="custom-grid">
        <form
          className="paper-card custom-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void handleGenerate();
          }}
        >
          <h3 className="paper-title">
            <Icon name="sliders" />
            選號規則
          </h3>
          <fieldset className="range-fields" disabled={loading}>
            {fields.map(([key, label]) => (
              <label key={key}>
                {label}
                <input
                  className="paper-field"
                  type="number"
                  value={inputs[key]}
                  onChange={(event) => setInputs({ ...inputs, [key]: event.target.value })}
                />
              </label>
            ))}
          </fieldset>
          {error ? (
            <p className="field-error" role="alert">
              {error}
            </p>
          ) : (
            <p className="paper-hint">
              從 {max - min + 1} 個號碼中選出 {count} 個。
            </p>
          )}
          <button className="draw-button" disabled={loading || !!error}>
            <Icon name="dice" />
            {loading ? '選號中…' : result ? '重新選號' : '立即選號'}
          </button>
        </form>
        <section className="paper-card custom-result">
          <h3 className="paper-title">
            <Icon name="dice" />
            選號結果
          </h3>
          {display && drawnRange ? (
            <>
              <p className="paper-hint">
                {drawnRange.min} 至 {drawnRange.max} · 共 {drawnRange.count} 碼
              </p>
              <div className="result-balls" aria-hidden={loading}>
                {display.zoneA.map((n, i) => (
                  <span
                    key={i}
                    ref={(node) => {
                      digitRefs.current[i] = node;
                    }}
                  >
                    {String(n).padStart(2, '0')}
                  </span>
                ))}
              </div>
              {result && !loading && (
                <div className="ticket-share">
                  {poem && (
                    <span>
                      {poem.level} · {poem.title}
                    </span>
                  )}
                  <ShareButton
                    content={{ gameName: '自訂選號', sets: [result], fortune: poem }}
                    label="分享今日好運"
                  />
                </div>
              )}
            </>
          ) : (
            <div className="result-empty">
              <div className="result-balls" aria-hidden="true">
                {Array.from({ length: error ? 3 : Math.min(6, count) }, (_, i) => (
                  <span key={i}>?</span>
                ))}
              </div>
              <p className="paper-hint">選號後會自動儲存至歷史紀錄。</p>
            </div>
          )}
          <span className="sr-only" role="status">
            {loading ? '選號中' : result?.zoneA.join('、')}
          </span>
        </section>
        <section className="paper-card preset-card">
          <h3 className="paper-title">
            <Icon name="star" />
            常用規則{' '}
            <small>
              {presets.length} / {PRESET_LIMIT}
            </small>
          </h3>
          <form
            className="inline-fields"
            onSubmit={(event) => {
              event.preventDefault();
              handleSavePreset();
            }}
          >
            <input
              className="paper-field"
              aria-label="規則名稱"
              placeholder="規則名稱，例如大樂透"
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
            />
            <button className="paper-button" disabled={!!error || loading}>
              儲存目前規則
            </button>
          </form>
          {storageError && (
            <p className="field-error" role="alert">
              無法儲存至本機，離開此頁後將失去變更。
            </p>
          )}
          {presets.length === 0 ? (
            <p className="paper-hint">儲存後，點選規則名稱即可套用。</p>
          ) : (
            <ul className="preset-list">
              {presets.map((p) => (
                <li key={p.id}>
                  <button
                    disabled={loading}
                    onClick={() =>
                      setInputs({ min: String(p.min), max: String(p.max), count: String(p.count) })
                    }
                  >
                    <strong>{p.name}</strong>
                    <span>
                      {p.min} 至 {p.max} · 選 {p.count} 碼
                    </span>
                  </button>
                  <button
                    aria-label={'刪除預設 ' + p.name}
                    onClick={() => updatePresets(presets.filter((item) => item.id !== p.id))}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
