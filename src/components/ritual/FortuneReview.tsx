import { lazy, Suspense, useState } from 'react';
import { FORTUNE_LIMIT, reviewDay } from '../../lib/dailyFortune';
import { useFortune } from '../../context/FortuneContext';
import { Icon } from '../layout/Icon';
import { ChunkBoundary } from '../ui/ChunkBoundary';
import { ShareButton } from '../ui/ShareButton';

const DailyAlmanac = lazy(() => import('./DailyAlmanac'));

export function FortuneReview({ onShichen }: { onShichen: (date: string) => void }) {
  const fortune = useFortune();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const { records, date, entry, valid } = reviewDay(fortune, selected);
  return (
    <div className="fortune-review">
      <button
        id="fortune-review"
        className="review-toggle"
        aria-expanded={open}
        aria-controls="review-content"
        onClick={() => setOpen(!open)}
      >
        <Icon name="history" size={19} />
        籤詩回顧與黃曆
        <span>{records.length} 天</span>
        <Icon name="chevron" size={18} />
      </button>
      <div id="review-content" hidden={!open}>
        {open && (
          <>
            <div className="review-filters">
              <label>
                查閱日期（台灣）
                <input
                  className="paper-field"
                  type="date"
                  value={date}
                  onChange={(e) => setSelected(e.target.value)}
                />
              </label>
              <label>
                已保存籤詩
                <select
                  className="paper-field"
                  value={entry?.date ?? ''}
                  disabled={!records.length}
                  onChange={(e) => setSelected(e.target.value)}
                >
                  <option value="" disabled>
                    {records.length ? '選擇求籤日' : '尚無籤詩'}
                  </option>
                  {records.map(({ date, poem }) => (
                    <option key={date} value={date}>
                      {date} · {poem.title}
                    </option>
                  ))}
                </select>
              </label>
              <button className="paper-button" onClick={() => setSelected(fortune.today)}>
                今天
              </button>
            </div>
            <p className="paper-hint">
              本機保留最近 {FORTUNE_LIMIT} 個求籤日，含今天。查閱其他日期不會改變今日籤詩。
            </p>
            {!valid ? (
              <p className="field-error" role="status">
                請選擇有效日期。
              </p>
            ) : (
              <div className="review-columns">
                <section className="poem-paper" aria-label="回顧籤詩">
                  <div role="status">
                    <time className="ritual-date" dateTime={date}>
                      {date}
                    </time>
                    {entry ? (
                      <>
                        <h3>
                          <span className="poem-seal">{entry.poem.level}</span>
                          {entry.poem.title}
                        </h3>
                        <div className="poem-lines">
                          {entry.poem.poem.map((line) => (
                            <p key={line}>{line}</p>
                          ))}
                        </div>
                        <p className="poem-blessing">{entry.poem.blessing}</p>
                      </>
                    ) : (
                      <>
                        <h3>{records.length ? '當日沒有籤詩' : '尚無求籤紀錄'}</h3>
                        <p className="paper-hint">仍可查閱當日黃曆與十二時辰。</p>
                      </>
                    )}
                  </div>
                  {entry && (
                    <div className="dialog-actions">
                      <ShareButton
                        key={date}
                        content={{ poem: entry.poem, date }}
                        label="分享籤詩"
                      />
                    </div>
                  )}
                </section>
                <section className="paper-card review-almanac">
                  <h3 className="paper-title">
                    <Icon name="calendar" />
                    當日黃曆
                  </h3>
                  <ChunkBoundary key={date} fallback={<p role="alert">此日期暫無黃曆資料。</p>}>
                    <Suspense fallback={<p role="status">載入黃曆與宜忌…</p>}>
                      <DailyAlmanac date={date} review />
                    </Suspense>
                  </ChunkBoundary>
                  <button
                    className="dialog-action is-primary"
                    onClick={() => {
                      setSelected(date);
                      onShichen(date);
                    }}
                  >
                    查看當日時辰表 <Icon name="arrow" size={17} />
                  </button>
                </section>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
