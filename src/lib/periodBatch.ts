import type { HistoryItem } from '../types';
import { parsePeriod, supportsDraw } from './history';

export function previewPeriods(
  visible: HistoryItem[],
  gameName: string,
  selected: ReadonlySet<string>,
  input: string,
) {
  const period = parsePeriod(input);
  if (!period || !supportsDraw(gameName) || !selected.size) return null;
  const records = visible.filter((item) => item.gameName === gameName && selected.has(item.id));
  if (
    records.length !== selected.size ||
    new Set(records.map((item) => item.id)).size !== selected.size
  )
    return null;
  const changes = records.filter((item) => item.drawPeriod !== period);
  const overwritten = changes.filter((item) => item.drawPeriod !== undefined).length;
  return { gameName, period, changes, overwritten, unchanged: records.length - changes.length };
}

export type PeriodBatch = NonNullable<ReturnType<typeof previewPeriods>>;

export function applyPeriods(history: HistoryItem[], batch: PeriodBatch) {
  const { gameName, period, changes } = batch;
  const ids = new Set(changes.map((item) => item.id));
  if (
    !changes.length ||
    ids.size !== changes.length ||
    !supportsDraw(gameName) ||
    !period ||
    parsePeriod(period) !== period
  )
    return null;
  // History updates are immutable. Reject a stale preview instead of partially applying it.
  const originals = new Set(changes);
  const current = history.filter((item) => ids.has(item.id));
  if (
    current.length !== changes.length ||
    current.some((item) => item.gameName !== gameName || !originals.has(item))
  )
    return null;
  return history.map((item) => (originals.has(item) ? { ...item, drawPeriod: period } : item));
}
