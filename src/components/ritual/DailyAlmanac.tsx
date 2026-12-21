import { useMemo, useState } from 'react';
import { getAlmanacDay } from '../../lib/almanac';

const PREVIEW_COUNT = 3;

export default function DailyAlmanac({ today }: { today: string }) {
  const day = useMemo(() => getAlmanacDay(today), [today]);
  const [expanded, setExpanded] = useState(false);
  if (!day) return <p role="status">今日暫無農曆資料。</p>;

  const hasMore = day.dayYi.length > PREVIEW_COUNT || day.dayJi.length > PREVIEW_COUNT;
  return (
    <div className="mt-1.5 text-sm">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-amber-200/25 pb-3 font-bold leading-relaxed text-amber-100">
        <span>{day.lunarDate}</span>
        <span>
          {day.yearGanZhi}年 · 生肖{day.yearShengXiao}
        </span>
        {day.jieQi && (
          <span className="rounded border border-amber-300/50 px-1.5 text-xs leading-5">
            {day.jieQi}
          </span>
        )}
      </div>
      <div className="mt-2 flex items-center justify-between">
        <h4 className="text-sm text-amber-100/90">全日宜忌</h4>
        {hasMore && (
          <button
            type="button"
            className="min-h-10 font-bold text-amber-200 underline underline-offset-4"
            aria-expanded={expanded}
            aria-controls="daily-activities"
            onClick={() => setExpanded((open) => !open)}
          >
            {expanded ? '收合宜忌' : '完整宜忌'}
          </button>
        )}
      </div>
      <dl id="daily-activities" className="mt-1 space-y-2">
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
                  <span className="ml-2 inline-block text-xs text-amber-100/75">
                    等 {items.length} 項
                  </span>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
      {expanded && (
        <p className="mt-2 text-xs leading-5 text-amber-100/80">
          生肖以農曆新年為界。全日宜忌取自黃曆，時辰表另列各時辰值神的宜忌，均供民俗參考。
        </p>
      )}
    </div>
  );
}
