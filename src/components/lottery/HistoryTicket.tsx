import type { NumberSet } from '../../types';
import type { checkTicket, Draw } from '../../lib/checkDraw';

export function HistoryTicket({
  set,
  draw,
  result,
  label,
}: {
  set: NumberSet;
  draw?: Draw;
  result: ReturnType<typeof checkTicket> | undefined;
  label?: string;
}) {
  const special = draw?.game.id === 'bigLotto';
  return (
    <div>
      {label && <p className="mb-1 text-xs font-bold text-[var(--muted)]">{label}</p>}
      <div className="record-balls">
        {set.zoneA.map((n, i) => {
          const matched = result && draw?.main.includes(n);
          const bonus = result && special && draw?.extra === n;
          return (
            <span key={i} className={matched ? 'hit' : bonus ? 'special' : ''}>
              {String(n).padStart(2, '0')}
              {bonus ? ' 特' : ''}
            </span>
          );
        })}
        {set.zoneB?.map((n, i) => (
          <span key={i} className={result?.bonus && !special ? 'hit' : 'second'}>
            B {String(n).padStart(2, '0')}
          </span>
        ))}
      </div>
      {draw && (
        <p className="mt-2 text-xs">
          {result ? (
            <>
              <strong className="mr-2 text-sm text-[var(--wine)]">{result.prize}</strong>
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
