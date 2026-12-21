import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POEMS } from '../constants';
import { getAlmanacDay } from './almanac';
import { buildShichenTable, DEFAULT_CITY_ID } from './shichen';
import { formatShareText } from './share';
import {
  drawDaily,
  loadDaily,
  parseEntries,
  readingFor,
  reviewDay,
  untilTaipeiMidnight,
  FORTUNE_KEY,
} from './dailyFortune';

const before = new Date('2026-12-31T15:59:59.900Z');
const midnight = new Date('2026-12-31T16:00:00Z');
describe('Taipei daily fortune', () => {
  const storage = new Map<string, string>();
  beforeEach(() => {
    storage.clear();
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => storage.set(key, value),
      },
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('keeps the reading stable without drawing a poem', () => {
    const first = loadDaily(before);
    expect(first.entries).toEqual([]);
    expect(readingFor(first.today)).toEqual(readingFor('2026-12-31'));
    expect(readingFor(first.today).theme).not.toBe(readingFor('2027-01-01').theme);
    expect(storage.size).toBe(0);
  });
  it('allows calendar lookup without drawing or storing a poem', () => {
    const state = loadDaily(before);
    expect(reviewDay(state, null)).toMatchObject({
      date: '2026-12-31',
      valid: true,
      records: [],
      entry: undefined,
    });
    expect(reviewDay(state, '2024-02-29').valid).toBe(true);
    for (const invalid of ['', '2026-02-29', '2026-13-01'])
      expect(reviewDay(state, invalid).valid).toBe(false);
    expect(storage.size).toBe(0);
  });
  it('keeps a pinned review through Taipei New Year without replacing the active draw', () => {
    const random = vi.spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValue(0.9);
    const yesterday = drawDaily(loadDaily(before), before);
    const selected = reviewDay(yesterday, null).date;
    const next = loadDaily(midnight);
    expect(reviewDay(next, next.today).entry).toBeUndefined();
    const current = drawDaily(next, midnight);
    const saved = storage.get(FORTUNE_KEY);
    const review = reviewDay(current, selected);
    expect(review.entry).toEqual(yesterday.entries[0]);
    expect(review.entry!.poem).not.toEqual(current.entries[0].poem);
    expect(formatShareText(review.entry!)).toContain('2026-12-31');
    expect(reviewDay(current, null).entry).toEqual(current.entries[0]);
    expect(drawDaily(current, midnight)).toEqual(current);
    expect(storage.get(FORTUNE_KEY)).toBe(saved);
    expect(random).toHaveBeenCalledTimes(2);
  });
  it.each(['2026-11-30', '2026-12-01', '2026-12-31', '2027-01-01'])(
    'uses the selected day for both almanac and hours: %s',
    (date) => {
      const review = reviewDay(loadDaily(midnight), date);
      expect(getAlmanacDay(review.date)?.ymd).toBe(date);
      const table = buildShichenTable({ ymd: review.date, cityId: DEFAULT_CITY_ID, now: midnight });
      expect(table?.rows).toHaveLength(12);
      expect(table?.isToday).toBe(date === '2027-01-01');
      expect(review.entry).toBeUndefined();
    },
  );
  it('does not display future entries or invent a poem for a missing day', () => {
    const state = {
      today: '2026-12-31',
      entries: [
        { date: '2027-01-01', poem: POEMS[1] },
        { date: '2026-11-30', poem: POEMS[0] },
      ],
    };
    expect(reviewDay(state, null).date).toBe('2026-11-30');
    expect(reviewDay(state, '2027-01-01').entry).toBeUndefined();
    expect(reviewDay(state, '2026-12-01').entry).toBeUndefined();
  });
  it('stores a single draw immediately, even for a second tab with stale state', () => {
    const random = vi.spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValue(0.9);
    const initial = loadDaily(before);
    const first = drawDaily(initial, before);
    expect(first.entries[0].poem).toEqual(POEMS[0]);
    expect(loadDaily(before)).toEqual(first);
    expect(drawDaily(initial, before)).toEqual(first);
    expect(random).toHaveBeenCalledTimes(1);
    expect(storage.has(FORTUNE_KEY)).toBe(true);
  });
  it('rolls over at Taipei midnight, retaining yesterday for review', () => {
    expect(untilTaipeiMidnight(before)).toBe(100);
    expect(untilTaipeiMidnight(midnight)).toBe(86400000);
    const initial = drawDaily(loadDaily(before), before);
    expect(loadDaily(midnight).today).toBe('2027-01-01');
    expect(drawDaily(initial, midnight).entries.map((e) => e.date)).toEqual([
      '2027-01-01',
      '2026-12-31',
    ]);
  });
  it('keeps only the most recent 30 draws', () => {
    for (let day = 0; day < 31; day++) {
      const date = new Date(midnight.getTime() + day * 86400000);
      drawDaily(loadDaily(date), date);
    }
    const entries = loadDaily(new Date('2027-02-01')).entries;
    expect(entries).toHaveLength(30);
    expect(entries[29].date).toBe('2027-01-02');
  });
  it('ignores damaged entries, duplicate dates and unknown titles', () => {
    expect(parseEntries('{')).toEqual([]);
    const valid = { date: '2026-12-31', title: POEMS[0].title };
    expect(
      parseEntries(
        JSON.stringify([
          null,
          {},
          { ...valid, date: '2026-02-30' },
          { ...valid, title: 'x' },
          valid,
          valid,
        ]),
      ),
    ).toEqual([{ date: valid.date, poem: POEMS[0] }]);
  });
  it('keeps the poem in memory if writes fail', () => {
    vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    const drawn = drawDaily(loadDaily(before), before);
    expect(drawn.temporary).toBe(true);
    expect(drawDaily(drawn, before)).toEqual(drawn);
    expect(loadDaily(midnight, drawn).entries).toEqual(drawn.entries);
  });
  it('still allows a draw when storage is blocked', () => {
    vi.stubGlobal('window', {
      get localStorage() {
        throw new Error('blocked');
      },
    });
    const drawn = drawDaily(loadDaily(before), before);
    expect(drawn.temporary).toBe(true);
    expect(drawn.entries).toHaveLength(1);
  });
});
