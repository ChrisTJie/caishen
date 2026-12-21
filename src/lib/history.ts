import { HISTORY_LIMIT, LOTTERY_GAMES } from '../constants';
import type { FortuneLevel, HistoryItem, NumberSet } from '../types';

export const HISTORY_KEY = 'lottery_history';

export function supportsDraw(name: string) {
  return Object.values(LOTTERY_GAMES).some((game) => game.name === name);
}

export function parsePeriod(value: unknown): string | undefined {
  if (typeof value !== 'string') return;
  const digits = value.trim().replace(/[０-９]/g, (c) => String(c.charCodeAt(0) - 65296));
  if (/^[0-9]{1,20}$/.test(digits)) return digits;
}

export function updatePeriod(items: HistoryItem[], id: string, period?: string) {
  if (period !== undefined && !parsePeriod(period)) throw new Error('期別格式錯誤');
  return items.map((item) =>
    item.id === id && supportsDraw(item.gameName)
      ? { ...item, drawPeriod: parsePeriod(period) }
      : item,
  );
}

const FORTUNE_LEVELS: FortuneLevel[] = ['大吉', '中吉', '小吉', '吉'];

function toNumberArray(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  return value.filter((n): n is number => typeof n === 'number' && Number.isFinite(n));
}

function isFortuneLevel(value: unknown): value is FortuneLevel {
  return typeof value === 'string' && FORTUNE_LEVELS.includes(value as FortuneLevel);
}

function normalizeSet(raw: unknown): NumberSet | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const item = raw as Record<string, unknown>;
  const zoneA = toNumberArray(item.zoneA);
  if (zoneA.length === 0) return null;
  const zoneB = item.zoneB === undefined ? undefined : toNumberArray(item.zoneB);
  return { zoneA, zoneB: zoneB && zoneB.length > 0 ? zoneB : undefined };
}

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function normalizeHistoryItem(raw: unknown): HistoryItem | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const item = raw as Record<string, unknown>;
  if (typeof item.id !== 'string' || typeof item.gameName !== 'string') return null;

  let sets: NumberSet[] = [];
  if (Array.isArray(item.sets)) {
    sets = item.sets.map(normalizeSet).filter((set): set is NumberSet => set !== null);
  } else {
    const fallback = normalizeSet(item);
    if (fallback) sets = [fallback];
  }
  if (sets.length === 0) return null;

  return {
    id: item.id,
    gameName: item.gameName,
    drawPeriod: supportsDraw(item.gameName) ? parsePeriod(item.drawPeriod) : undefined,
    timestamp:
      typeof item.timestamp === 'number' && Number.isFinite(new Date(item.timestamp).getTime())
        ? item.timestamp
        : Date.now(),
    ...(item.favorite === true && { favorite: true }),
    source: 'random',
    sets,
    fortuneTitle: typeof item.fortuneTitle === 'string' ? item.fortuneTitle : undefined,
    fortuneLevel: isFortuneLevel(item.fortuneLevel) ? item.fortuneLevel : undefined,
  };
}

export function parseHistory(raw: string | null): HistoryItem[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(normalizeHistoryItem)
      .filter((item): item is HistoryItem => item !== null)
      .slice(0, HISTORY_LIMIT);
  } catch {
    return [];
  }
}

export function serializeHistory(items: HistoryItem[]): string {
  return JSON.stringify(items.slice(0, HISTORY_LIMIT));
}

export function loadHistory(): HistoryItem[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    return parseHistory(localStorage.getItem(HISTORY_KEY));
  } catch {
    return [];
  }
}

export function saveHistory(items: HistoryItem[]): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(HISTORY_KEY, serializeHistory(items));
}

export function prependHistory(items: HistoryItem[], item: HistoryItem) {
  const next = [item, ...items];
  if (next.length > HISTORY_LIMIT) {
    let oldest = next.length - 1;
    while (oldest > 0 && next[oldest].favorite) oldest--;
    if (oldest <= 0) return items;
    next.splice(oldest, 1);
  }
  return next;
}

const taipei = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Taipei' });
export function historyDate(timestamp: number) {
  return taipei.format(timestamp);
}

export function mergeBackup(items: HistoryItem[], raw: string) {
  const data: unknown = JSON.parse(raw);
  if (!Array.isArray(data) || !data.length || data.length > HISTORY_LIMIT)
    throw new Error('備份筆數不符');
  const byId = new Map(items.map((item) => [item.id, item]));
  for (const entry of data) {
    const item = normalizeHistoryItem(entry);
    if (
      !item ||
      !item.id ||
      item.drawPeriod !== entry.drawPeriod ||
      item.timestamp !== entry.timestamp ||
      JSON.stringify(item.sets) !== JSON.stringify(entry.sets)
    )
      throw new Error('紀錄格式錯誤');
    if (!byId.has(item.id)) byId.set(item.id, item);
  }
  if (byId.size > HISTORY_LIMIT) throw new Error('合併後超過 100 筆，請先整理紀錄');
  return [...byId.values()].sort((a, b) => b.timestamp - a.timestamp);
}
