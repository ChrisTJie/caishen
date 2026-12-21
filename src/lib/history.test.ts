import { describe, expect, it } from 'vitest';
import {
  parseHistory,
  serializeHistory,
  prependHistory,
  mergeBackup,
  historyDate,
} from './history';

describe('history management', () => {
  const items = Array.from({ length: 100 }, (_, i) => ({
    id: String(i),
    timestamp: 100 - i,
    gameName: '今彩 539',
    source: 'random' as const,
    sets: [{ zoneA: [1, 2, 3, 4, 5] }],
    favorite: i === 99,
  }));
  const next = { ...items[0], id: 'new' };
  it('retains favorites and evicts only the oldest non-favorite', () => {
    const result = prependHistory(items, next);
    expect(result).toHaveLength(100);
    expect(result[0]).toBe(next);
    expect(result[99]).toBe(items[99]);
    expect(result).not.toContain(items[98]);
    const full = items.map((item) => ({ ...item, favorite: true }));
    expect(prependHistory(full, next)).toBe(full);
  });
  it('merges backups without overriding local favorites', () => {
    const local = { ...items[0], favorite: true };
    const merged = mergeBackup([local], serializeHistory(items));
    expect(merged).toHaveLength(100);
    expect(merged[0]).toBe(local);
    expect(merged[99].favorite).toBe(true);
  });
  it('rejects overflow and malformed backups', () => {
    expect(() => mergeBackup(items, serializeHistory([next]))).toThrow();
    expect(() => mergeBackup([], JSON.stringify([next, {}]))).toThrow();
  });
  it('uses the Taiwan calendar date', () => {
    expect(historyDate(Date.parse('2026-12-31T16:00:00Z'))).toBe('2027-01-01');
  });
});

describe('history serialization', () => {
  it('returns an empty list for invalid JSON', () => {
    expect(parseHistory('{not json')).toEqual([]);
    expect(parseHistory(null)).toEqual([]);
    expect(parseHistory('{}')).toEqual([]);
  });

  it('migrates legacy zoneA records into sets', () => {
    const raw = JSON.stringify([
      {
        id: 'abc',
        gameName: '大樂透',
        zoneA: [1, 2, 3, 4, 5, 6],
        zoneB: [7],
        timestamp: 123,
        source: 'random',
      },
    ]);
    const parsed = parseHistory(raw);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].sets).toEqual([{ zoneA: [1, 2, 3, 4, 5, 6], zoneB: [7] }]);
  });

  it('round-trips current records and keeps fortune fields', () => {
    const items = [
      {
        id: 'id-1',
        gameName: '今彩 539',
        timestamp: 456,
        source: 'random' as const,
        sets: [{ zoneA: [3, 9, 12, 18, 21] }],
        fortuneTitle: '金馬奔騰',
        fortuneLevel: '大吉' as const,
      },
    ];
    const parsed = parseHistory(serializeHistory(items));
    expect(parsed).toEqual(items);
  });

  it('drops records that have no numbers', () => {
    expect(parseHistory(JSON.stringify([{ id: 'x', gameName: 'x' }]))).toEqual([]);
  });
});
