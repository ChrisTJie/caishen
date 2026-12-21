import { describe, expect, it } from 'vitest';
import type { HistoryItem } from '../types';
import { historyCheck } from './historyCheck';
import { applyPeriods, previewPeriods } from './periodBatch';
import { mergeBackup, parseHistory, parsePeriod, serializeHistory, updatePeriod } from './history';

const ticket: HistoryItem = {
  id: 'a',
  gameName: '大樂透',
  source: 'random',
  timestamp: Date.parse('2026-12-01T15:59Z'),
  favorite: true,
  fortuneTitle: '吉',
  drawPeriod: '001',
  sets: [{ zoneA: [1, 2, 3, 4, 5, 7] }],
};
const legacy = { ...ticket, id: 'legacy', drawPeriod: undefined };
const filters = { name: ticket.gameName, scope: '001', date: '', favorites: false };
const main = '1 2 3 4 5 6';
const history = [
  ticket,
  { ...ticket, id: 'b', timestamp: ticket.timestamp + 60000, favorite: false },
  { ...ticket, id: 'c', drawPeriod: '1' },
  { ...ticket, id: 'd', gameName: '威力彩' },
  legacy,
  { ...legacy, id: 'other' },
];

describe('batch period changes', () => {
  const game = ticket.gameName;
  const selection = new Set(['a', 'c', 'legacy']);
  it('previews new assignments and overwrites without mutating or counting unchanged records', () => {
    const batch = previewPeriods(history, game, selection, ' ００１ ')!;
    expect(batch).toMatchObject({ period: '001', overwritten: 1, unchanged: 1 });
    expect(batch.changes.map((item) => [item.id, item.drawPeriod])).toEqual([
      ['c', '1'],
      ['legacy', undefined],
    ]);
    expect(history[2].drawPeriod).toBe('1');
    expect(legacy.drawPeriod).toBeUndefined();
    const updated = applyPeriods(history, batch)!;
    expect(updated.map((item) => item.drawPeriod)).toEqual([
      '001',
      '001',
      '001',
      '001',
      '001',
      undefined,
    ]);
    for (const index of [0, 1, 3, 5]) expect(updated[index]).toBe(history[index]);
    expect(historyCheck(updated, filters, main, '7').checkedRecords).toBe(4);
    const restored = parseHistory(serializeHistory(updated));
    expect(restored.map((item) => [item.id, item.drawPeriod, !!item.favorite])).toEqual(
      updated.map((item) => [item.id, item.drawPeriod, !!item.favorite]),
    );
  });
  it('rejects hidden, mixed-game, custom, invalid, and empty selections', () => {
    const visible = historyCheck(history, { ...filters, favorites: true }, '', '').rows.map(
      (row) => row.item,
    );
    expect(previewPeriods(visible, game, new Set(['a', 'b']), '003')).toBeNull();
    expect(previewPeriods(history, game, new Set(['a', 'd']), '003')).toBeNull();
    const custom = '自定義選號';
    expect(
      previewPeriods([{ ...ticket, gameName: custom }], custom, new Set(['a']), '003'),
    ).toBeNull();
    expect(previewPeriods(history, game, selection, '-123')).toBeNull();
    expect(previewPeriods(history, game, new Set(), '003')).toBeNull();
    const same = previewPeriods(history, game, new Set(['a', 'b']), '001')!;
    expect(same.changes).toHaveLength(0);
    expect(applyPeriods(history, same)).toBeNull();
  });
  it('refuses the entire stale batch if a selected record changes or disappears', () => {
    const batch = previewPeriods(history, game, selection, '003')!;
    expect(applyPeriods(history.slice(1), batch)).toBeNull();
    const edited = updatePeriod(history, 'a', '004');
    expect(applyPeriods(edited, batch)).toBeNull();
    expect(edited[2].drawPeriod).toBe('1');
    expect(applyPeriods([...history, ticket], batch)).toBeNull();
  });
  it('updates a five-set record as a unit and preserves unrelated additions', () => {
    const five = { ...ticket, sets: Array(5).fill(ticket.sets[0]) };
    const batch = previewPeriods([five], game, new Set(['a']), '002')!;
    const updated = applyPeriods([legacy, five], batch)!;
    expect(updated[0]).toBe(legacy);
    expect(updated[1]).toEqual({ ...five, drawPeriod: '002' });
    expect(historyCheck(updated, { ...filters, scope: '002' }, main, '7').checkedSets).toBe(5);
  });
});

describe('period management', () => {
  it('preserves leading zeroes and edits or clears only the requested record', () => {
    const edited = updatePeriod(history, 'legacy', ' ００２ ');
    expect(edited[4].drawPeriod).toBe('002');
    expect(edited[5]).toBe(history[5]);
    expect(updatePeriod(edited, 'legacy', '003')[4].drawPeriod).toBe('003');
    expect(updatePeriod(edited, 'legacy')[4]).toEqual(legacy);
  });
  it('retains local versions and reads backups with or without periods', () => {
    const raw = serializeHistory([ticket, legacy]);
    expect(parseHistory(raw)).toEqual([ticket, legacy]);
    expect(mergeBackup([], raw)).toEqual([ticket, legacy]);
    expect(mergeBackup([{ ...ticket, drawPeriod: '009' }], raw)[0].drawPeriod).toBe('009');
  });
  it.each(['', '1e3', '-1', '123456789012345678901', 123, null])(
    'rejects malformed periods %j',
    (value) => {
      expect(parsePeriod(value)).toBeUndefined();
      const raw = JSON.stringify([{ ...ticket, drawPeriod: value }]);
      expect(parseHistory(raw)[0].drawPeriod).toBeUndefined();
      expect(() => mergeBackup([], raw)).toThrow();
    },
  );
});

describe('draw isolation', () => {
  it('uses exact game and period across Taiwan calendar days', () => {
    const result = historyCheck(history, filters, main, '7');
    expect(result.rows.map((row) => row.item.id)).toEqual(['a', 'b']);
    expect(result.checkedRecords).toBe(2);
    expect(
      historyCheck(history, { ...filters, date: '2026-12-02' }, main, '7').rows[0].item.id,
    ).toBe('b');
    expect(historyCheck(history, { ...filters, favorites: true }, main, '7').checkedRecords).toBe(
      1,
    );
    expect(
      historyCheck(history, { ...filters, favorites: true, date: '2026-12-02' }, main, '7').draw,
    ).toBeUndefined();
  });
  it.each(['', 'unassigned', 'single:missing', 'single:a', '009'])(
    'never checks browsing or invalid scope %s',
    (scope) => {
      const result = historyCheck(history, { ...filters, scope }, main, '7');
      expect(result.draw).toBeUndefined();
      expect(result.checkedSets).toBe(0);
    },
  );
  it('restricts legacy checking to a single record and excludes custom games', () => {
    const query = { ...filters, scope: 'single:legacy' };
    expect(historyCheck(history, query, main, '7').rows.map((row) => row.item.id)).toEqual([
      'legacy',
    ]);
    const name = '自定義選號';
    expect(historyCheck([{ ...legacy, gameName: name }], { ...query, name }, main, '7').ready).toBe(
      false,
    );
  });
  it('does not count malformed sets as checked', () => {
    const bad = { zoneA: [1, 1, 1, 1, 1, 1] };
    const result = historyCheck(
      [
        { ...ticket, sets: [bad, ...ticket.sets] },
        { ...ticket, id: 'bad', sets: [bad] },
      ],
      filters,
      main,
      '7',
    );
    expect(result).toMatchObject({ checkedRecords: 1, checkedSets: 1, invalidSets: 2 });
  });
  for (const count of [1, 5]) {
    it.each([
      ['大樂透', ticket.sets[0], main, '7', '貳獎'],
      ['威力彩', { zoneA: [1, 2, 3, 4, 5, 6], zoneB: [7] }, main, '7', '頭獎'],
      ['今彩 539', { zoneA: [1, 2, 3, 4, 5] }, '1 2 3 4 5', '', '頭獎'],
    ] as const)('%s checks ' + count + ' sets', (name, set, numbers, extra, prize) => {
      const result = historyCheck(
        [{ ...ticket, gameName: name, sets: Array(count).fill(set) }],
        { ...filters, name },
        numbers,
        extra,
      );
      expect(result.checkedSets).toBe(count);
      expect(result.rows[0].results?.map((r) => r?.prize)).toEqual(Array(count).fill(prize));
    });
  }
});
