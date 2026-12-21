import { PaperDialog } from './PaperDialog';
import { DEFAULT_SET_COUNTS, LOTTERY_GAMES } from '../../constants';
import { defaults, type Preferences } from '../../lib/preferences';

interface Props {
  value: Preferences;
  saved: boolean;
  onChange: (next: Preferences) => void;
  onClose: () => void;
}

export function PreferencesDialog({ value, saved, onChange, onClose }: Props) {
  const { favorites, count } = value;
  return (
    <PaperDialog title="偏好設定" icon="sliders" closeLabel="關閉設定" onClose={onClose}>
      <div className="dialog-settings">
        <fieldset>
          <legend>常用彩種</legend>
          <p className="paper-hint">依選取順序排在首頁前方，再次點選可取消。</p>
          <div className="dialog-options">
            {Object.values(LOTTERY_GAMES).map((game) => {
              const index = favorites.indexOf(game.id);
              return (
                <button
                  key={game.id}
                  aria-pressed={index >= 0}
                  onClick={() =>
                    onChange({
                      ...value,
                      favorites:
                        index < 0
                          ? [...favorites, game.id]
                          : favorites.filter((id) => id !== game.id),
                    })
                  }
                >
                  {index >= 0 && <span aria-label={'順序 ' + (index + 1)}>{index + 1}</span>}
                  {game.name}
                </button>
              );
            })}
          </div>
        </fieldset>
        <fieldset>
          <legend>預設選號組數</legend>
          <p className="paper-hint">套用至所有彩種，仍可在各張選號卡調整。</p>
          <div className="dialog-options">
            {DEFAULT_SET_COUNTS.map((n) => (
              <button
                key={n}
                aria-pressed={count === n}
                onClick={() => onChange({ ...value, count: n })}
              >
                {n} 組
              </button>
            ))}
          </div>
        </fieldset>
        <div>
          {(['music', 'effects'] as const).map((key) => {
            const name = key === 'music' ? '背景音樂' : '操作音效';
            return (
              <button
                className="sound-setting"
                key={key}
                role="switch"
                aria-label={name}
                aria-checked={value[key]}
                onClick={() => onChange({ ...value, [key]: !value[key] })}
              >
                <span>
                  <strong>{name}</strong>
                  <span className="paper-hint">
                    {key === 'music' ? '開啟網頁後，首次互動時播放' : '選號、開獎與揭籤提示音'}
                  </span>
                </span>
                <span className="sound-toggle" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </div>
      <p role="status" className={saved ? 'paper-hint' : 'field-error'}>
        {saved ? '變更會自動儲存在此瀏覽器。' : '無法儲存，設定只在本次使用期間有效。'}
      </p>
      <div className="dialog-actions">
        <button className="dialog-action" onClick={() => onChange(defaults)}>
          恢復預設
        </button>
        <button className="dialog-action is-primary" onClick={onClose}>
          完成
        </button>
      </div>
    </PaperDialog>
  );
}
