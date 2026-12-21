import { POEMS } from '../constants';
import { getTaipeiDateTime, parseYmd } from './shichen';
import type { FortunePoem } from '../types';

export const FORTUNE_KEY = 'caishen_daily_fortunes_v1';
export const FORTUNE_LIMIT = 30;
export interface Entry {
  date: string;
  poem: FortunePoem;
}
export interface DailyState {
  today: string;
  entries: Entry[];
  temporary: boolean;
}

// A pinned calendar date stays fixed across Taipei midnight. Never draw for a lookup.
export function reviewDay(state: Pick<DailyState, 'today' | 'entries'>, selected: string | null) {
  const records = state.entries.filter((entry) => entry.date <= state.today);
  const date = selected ?? records[0]?.date ?? state.today;
  const entry = records.find((item) => item.date === date);
  return { records, date, entry, valid: !!parseYmd(date) };
}

const readings = [
  ['留白', '把行程排鬆一些，留一段時間給自己。', '月白', '#fff9e3'],
  ['相聚', '約一位許久未見的朋友，聊聊彼此的近況。', '珊瑚紅', '#ff8178'],
  ['整理', '從桌面的一角開始，讓常用的東西各歸其位。', '松石綠', '#65dbc5'],
  ['啟程', '把想了很久的計畫寫下來，今天先做第一步。', '琥珀金', '#ffbf4b'],
  ['靜聽', '談話時多等一會，讓對方把心裡的話說完。', '天青', '#90d7ff'],
  ['知足', '睡前記下一件今天的小確幸。', '藕粉', '#ffc6d2'],
  ['舒展', '換一條熟悉又少走的路，看看沿途的風景。', '竹青', '#badb89'],
  ['專注', '選一件最想完成的事，給它一段不受打擾的時間。', '藤紫', '#d8b8ff'],
  ['傳情', '向最近幫過你的人說聲謝謝，讓對方知道那份心意。', '杏黃', '#ffe09e'],
  ['收尾', '把一件擱置的小事做完，輕鬆迎接明天。', '湖藍', '#7ad9ea'],
] as const;

export function readingFor(date: string) {
  const day = Math.floor(Date.parse(date + 'T00:00:00Z') / 86400000);
  const [theme, message, color, swatch] = readings[day % readings.length];
  return { theme, message, color, swatch, number: ((day * 7) % 9) + 1 };
}

export function parseEntries(raw: string | null): Entry[] {
  if (!raw) return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  const seen = new Set<string>();
  const entries: Entry[] = [];
  for (const item of data) {
    if (typeof item?.date !== 'string' || !parseYmd(item.date) || seen.has(item.date)) continue;
    const poem = POEMS.find((p) => p.title === item.title);
    if (!poem) continue;
    seen.add(item.date);
    entries.push({ date: item.date, poem });
  }
  return entries.sort((a, b) => b.date.localeCompare(a.date)).slice(0, FORTUNE_LIMIT);
}

export function loadDaily(now: Date, fallback?: DailyState): DailyState {
  const { ymd: today } = getTaipeiDateTime(now);
  if (fallback?.temporary) return { ...fallback, today };
  try {
    return {
      today,
      entries: parseEntries(window.localStorage.getItem(FORTUNE_KEY)),
      temporary: false,
    };
  } catch {
    return { today, entries: fallback?.entries ?? [], temporary: true };
  }
}

export function drawDaily(previous: DailyState, now: Date): DailyState {
  const state = loadDaily(now, previous);
  if (state.entries.some((entry) => entry.date === state.today)) return state;
  const poem = POEMS[Math.floor(Math.random() * POEMS.length)];
  const entries = [{ date: state.today, poem }, ...state.entries].slice(0, FORTUNE_LIMIT);
  try {
    if (!state.temporary)
      window.localStorage.setItem(
        FORTUNE_KEY,
        JSON.stringify(entries.map((e) => ({ date: e.date, title: e.poem.title }))),
      );
    return { ...state, entries };
  } catch {
    return { ...state, entries, temporary: true };
  }
}

export function untilTaipeiMidnight(now: Date) {
  const { year, month, day } = getTaipeiDateTime(now);
  return Date.UTC(year, month - 1, day, 16) - now.getTime();
}
