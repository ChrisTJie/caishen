import type { NumberSet } from '../../types';
import { checkTicket, type Draw } from '../../lib/checkDraw';

export function HistoryTicket({
  set,
  draw,
  label,
}: {
  set: NumberSet;
  draw?: Draw;
  label?: string;
}) {
  const result = draw && checkTicket(set, draw);
  const special = draw?.game.id === 'bigLotto';
  return (
    <div>
      {label && <p className="mb-1 text-xs text-yellow-200">{label}</p>}
      <div className="flex flex-wrap items-center gap-1.5 font-mono font-bold">
        {set.zoneA.map((n, i) => {
          const matched = result && draw?.main.includes(n);
          const bonus = result && special && draw?.extra === n;
          return (
            <span
              key={i}
              className={
                'min-w-8 rounded-full border px-1 py-1 text-center ' +
                (matched
                  ? 'border-emerald-300 bg-emerald-900 text-emerald-100'
                  : bonus
                    ? 'border-yellow-200 bg-yellow-300 text-red-950'
                    : 'border-yellow-500/30 bg-yellow-500/10')
              }
            >
              {String(n).padStart(2, '0')}
              {bonus ? ' 特' : ''}
            </span>
          );
        })}
        {set.zoneB?.map((n, i) => (
          <span
            key={i}
            className={
              'rounded-lg border px-2 py-1 ' +
              (result?.bonus && !special
                ? 'border-emerald-300 bg-emerald-900'
                : 'border-red-400/50 bg-red-800')
            }
          >
            B {String(n).padStart(2, '0')}
          </span>
        ))}
      </div>
      {draw && (
        <p className="mt-2 text-xs">
          {result ? (
            <>
              <strong className="mr-2 text-sm text-yellow-200">{result.prize}</strong>
              {draw.game.zoneB ? '第一區' : '一般號碼'}命中 {result.hits} 個
              {draw.extra !== undefined &&
                ' · ' + (special ? '特別號' : '第二區') + (result.bonus ? '命中' : '未中')}
            </>
          ) : (
            '紀錄號碼不完整或格式錯誤，無法對獎'
          )}
        </p>
      )}
    </div>
  );
}
