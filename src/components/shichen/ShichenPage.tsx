import { PageBanner } from '../layout/PageBanner';
import { Icon } from '../layout/Icon';
import { DayActivities } from '../ritual/DailyAlmanac';
import { useMemo, useState } from 'react';
import { useTaipeiClock } from '../../hooks/useTaipeiClock';
import { getAlmanacDay, type TianShenMark } from '../../lib/almanac';
import {
  buildShichenTable,
  DEFAULT_CITY_ID,
  formatSignedMinutes,
  getTaipeiDateTime,
  TAIWAN_CITIES,
} from '../../lib/shichen';

function TianShenLabel({ mark }: { mark: TianShenMark }) {
  return (
    <span className="spirit" data-lucky={mark.luck === '吉'}>
      <strong>{mark.name}</strong> {mark.path}
      {mark.luck}
    </span>
  );
}

function TianShenYiJi({ mark }: { mark: TianShenMark }) {
  return (
    <div className="guidance">
      <strong>{mark.office}</strong>
      {!!mark.yi.length && (
        <p>
          <b className="favorable">宜</b>
          {mark.yi.join('、')}
        </p>
      )}
      {!!mark.ji.length && (
        <p>
          <b className="avoid">忌</b>
          {mark.ji.join('、')}
        </p>
      )}
      <p className="paper-hint">{mark.note}</p>
    </div>
  );
}

export function ShichenPage({
  reviewDate,
  onReturn,
}: {
  reviewDate: string | null;
  onReturn: () => void;
}) {
  const now = useTaipeiClock();
  const todayYmd = getTaipeiDateTime(now).ymd;
  const [selected, setSelected] = useState<string | null>(reviewDate);
  const ymd = selected ?? todayYmd;
  const [cityId, setCityId] = useState(DEFAULT_CITY_ID);

  const table = useMemo(() => buildShichenTable({ ymd, cityId, now }), [ymd, cityId, now]);
  const almanac = useMemo(() => getAlmanacDay(ymd), [ymd]);

  const clockRow = table?.rows.find((row) => row.period.id === table.clockPeriodId);
  const solarName = table?.rows.find((row) => row.period.id === table.solarPeriodId)?.period.name;
  const clockName = clockRow?.period.name;
  const clockMark =
    clockRow && almanac ? almanac.tianShenByBranch[clockRow.period.branch] : undefined;

  return (
    <>
      <PageBanner title="時辰表">查閱農曆干支、十二時辰、真太陽時與值神宜忌。</PageBanner>
      {reviewDate && (
        <button className="review-return" onClick={onReturn} autoFocus>
          <Icon name="arrow" size={17} />
          返回籤詩回顧
        </button>
      )}
      <section className="paper-card time-filters">
        <div>
          <label htmlFor="query-date">查詢日期</label>
          <div className="inline-fields">
            <input
              id="query-date"
              type="date"
              className="paper-field"
              value={ymd}
              onChange={(e) => setSelected(e.target.value)}
            />
            <button className="paper-button" onClick={() => setSelected(null)}>
              今天
            </button>
          </div>
        </div>
        <fieldset>
          <legend>地點（經度）</legend>
          <div className="city-buttons">
            {TAIWAN_CITIES.map((city) => (
              <button
                key={city.id}
                aria-pressed={cityId === city.id}
                onClick={() => setCityId(city.id)}
              >
                {city.name}
              </button>
            ))}
          </div>
        </fieldset>
      </section>
      {table ? (
        <>
          <div className="time-summary">
            {almanac && (
              <section className="paper-card lunar-info" aria-label="當日農曆與干支">
                <h3 className="paper-title">
                  <Icon name="calendar" />
                  農曆與干支
                </h3>
                <strong>{almanac.lunarDate}</strong>
                <p>
                  {almanac.yearGanZhi}（{almanac.yearShengXiao}）年 · {almanac.monthGanZhi}月 ·{' '}
                  {almanac.dayGanZhi}日
                </p>
                <p>
                  {[almanac.weekday, almanac.jieQi, ...almanac.festivals]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                {almanac.lichunYearDiffers && (
                  <p className="paper-hint">
                    生肖依農曆新年，立春年柱為{almanac.yearGanZhiByLiChun}（
                    {almanac.yearShengXiaoByLiChun}）。
                  </p>
                )}
                <DayActivities key={ymd} day={almanac} />
              </section>
            )}
            <section className="paper-card time-now" role="status">
              <h3 className="paper-title">
                <Icon name="clock" />
                {table.isToday ? '此刻時辰' : '指定日期'}
                <small>{table.city.name}</small>
              </h3>
              {table.isToday && clockName ? (
                <>
                  <p className="time-names">
                    鐘錶 <strong>{clockName}</strong> 真太陽時 <strong>{solarName}</strong>
                  </p>
                  {table.nearBoundary && (
                    <p className="field-error">接近時辰交界，請一併核對真太陽時。</p>
                  )}
                  {clockMark && (
                    <>
                      <TianShenLabel mark={clockMark} />
                      <TianShenYiJi mark={clockMark} />
                    </>
                  )}
                </>
              ) : (
                <p>{ymd} 的十二時辰列於下方。選擇「今天」可查看此刻時辰。</p>
              )}
            </section>
          </div>
          <div className="section-line">
            <h2>十二時辰</h2>
            {table.isToday && (
              <button
                onClick={() =>
                  document.getElementById('clock-now')?.scrollIntoView({ block: 'center' })
                }
              >
                <Icon name="clock" size={17} />
                定位此刻
              </button>
            )}
          </div>
          <p className="paper-hint time-offset">
            {table.city.name}東經 {table.city.longitude.toFixed(2)}° · 經度修正{' '}
            {formatSignedMinutes(table.longitudeOffsetMinutes)} · 均時差{' '}
            {formatSignedMinutes(table.equationOfTimeMinutes)} · 合計{' '}
            {formatSignedMinutes(table.totalOffsetMinutes)}
          </p>
          <details className="time-help">
            <summary>真太陽時與宜忌說明</summary>
            <p>
              本表依台灣標準時間（東經
              120°）加上當地經度與均時差，估算真太陽時。僅供民俗計時參考，與樂透選號、開獎無關，也不會改變中獎機率。
            </p>
            <p>
              黃黑道為常見十二天神輪值排法，各家黃曆可能不同。本表以該公曆日的日支排滿十二時辰；子時跨日，若依晚子時換日，23:00
              起的值神會改屬次日。
            </p>
            <p>
              宜忌為該時辰值神的傳統職司與常見擇時考量，與黃曆「宜／忌」欄不是同一套；具體辦事仍應以各家通書為準，僅供民俗參考。
            </p>

            <p>金點為黃道吉，灰點為黑道凶。子時從 23:00 至翌日 01:00。此刻摘要採鐘錶時辰的值神。</p>
          </details>
          <table className="time-table">
            <caption className="sr-only">
              {ymd} {table.city.name}十二時辰、真太陽時、黃黑道與宜忌對照
            </caption>
            <thead>
              <tr>
                <th>時辰與生肖</th>
                <th>鐘錶時間</th>
                <th>真太陽時</th>
                <th>黃黑道</th>
                <th>宜忌考量</th>
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row) => {
                const mark = almanac?.tianShenByBranch[row.period.branch];
                return (
                  <tr
                    key={row.period.id}
                    id={row.isClockNow ? 'clock-now' : undefined}
                    aria-current={row.isClockNow || row.isSolarNow ? 'true' : undefined}
                  >
                    <th scope="row">
                      {row.period.name}
                      <span>{row.period.animal}</span>
                    </th>
                    <td className="time-range">
                      <span>鐘錶時間</span>
                      {row.clockLabel}
                      {row.isClockNow && <b>此刻</b>}
                    </td>
                    <td className="time-range">
                      <span>真太陽時</span>
                      {row.solarClockLabel}
                      {row.isSolarNow && <b>真太陽</b>}
                    </td>
                    <td className="time-mark">{mark ? <TianShenLabel mark={mark} /> : '—'}</td>
                    <td>{mark ? <TianShenYiJi mark={mark} /> : '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </>
      ) : (
        <p className="field-error" role="alert">
          請輸入有效日期。
        </p>
      )}
    </>
  );
}
