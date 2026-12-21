import { useId, useMemo, useState } from 'react';
import { getAlmanacDay, type AlmanacDay } from '../../lib/almanac';

const PREVIEW_COUNT = 3;

export default function DailyAlmanac({ date, review = false }: { date: string; review?: boolean }) {
  const day = useMemo(() => getAlmanacDay(date), [date]);
  if (!day) return <p role="status">此日期暫無農曆資料。</p>;

  return (
    <div className="mt-1.5 text-sm">
      <div className="almanac-date flex flex-wrap items-center gap-x-3 gap-y-1 border-b pb-3 leading-relaxed font-bold">
        <span>{day.lunarDate}</span>
        <span>
          {day.yearGanZhi}年 · 生肖{day.yearShengXiao}
        </span>
        {day.jieQi && (
          <span className="rounded border border-current px-1.5 text-xs leading-5">
            {day.jieQi}
          </span>
        )}
      </div>
      {review && (
        <p className="mt-3 leading-6">
          {[day.weekday, day.monthGanZhi + '月', day.dayGanZhi + '日', ...day.festivals].join(
            ' · ',
          )}
        </p>
      )}
      <DayActivities key={date} day={day} />
    </div>
  );
}

export function DayActivities({ day }: { day: AlmanacDay }) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  const hasMore = day.dayYi.length > PREVIEW_COUNT || day.dayJi.length > PREVIEW_COUNT;
  return (
    <div className="day-activities">
      <div className="mt-2 flex flex-wrap items-center justify-between">
        <h4 className="text-sm font-bold">全日宜忌</h4>
        {hasMore && (
          <button
            type="button"
            className="min-h-11 font-bold underline underline-offset-4"
            aria-expanded={expanded}
            aria-controls={id}
            onClick={() => setExpanded((open) => !open)}
          >
            {expanded ? '收合宜忌' : '完整宜忌'}
          </button>
        )}
      </div>
      <dl id={id} className="mt-1 space-y-2">
        {(['宜', '忌'] as const).map((label) => {
          const items = label === '宜' ? day.dayYi : day.dayJi;
          const visible = expanded ? items : items.slice(0, PREVIEW_COUNT);
          return (
            <div key={label} className="flex items-start gap-3 leading-6">
              <dt
                className={
                  'size-6 shrink-0 rounded-md text-center font-bold ' +
                  (label === '宜' ? 'bg-emerald-200 text-emerald-950' : 'bg-rose-200 text-rose-950')
                }
              >
                {label}
              </dt>
              <dd>
                {visible.join('、') || '無資料'}
                {items.length > visible.length && (
                  <span className="almanac-note ml-2 inline-block text-xs">
                    等 {items.length} 項
                  </span>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
      {expanded && (
        <p className="almanac-note mt-2 text-xs leading-5">
          生肖以農曆新年為界。全日宜忌取自黃曆，時辰表另列各時辰值神的宜忌，均供民俗參考。
        </p>
      )}
    </div>
  );
}
