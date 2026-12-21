import { describe, expect, it } from 'vitest';
import { POEMS } from '../constants';
import { FORTUNE_KEY, parseEntries } from './dailyFortune';
import { parseBackup, planRestore, serializeBackup, type BackupData } from './fullBackup';
import { HISTORY_KEY, mergeBackup, parseHistory, serializeHistory } from './history';
import { defaults, parsePreferences, PREFERENCES_KEY } from './preferences';
import { parsePresets, PRESET_KEY } from './presets';
import { commitRestore, recoverRestore, storageSnapshot } from './restoreStorage';

const empty: BackupData = { history: [], fortunes: [], presets: [], preferences: defaults };
const data: BackupData = {
  history: [
    {
      id: 'first',
      gameName: '威力彩',
      source: 'random',
      timestamp: 1720000000000,
      favorite: true,
      drawPeriod: '001',
      fortuneTitle: POEMS[0].title,
      fortuneLevel: POEMS[0].level,
      sets: Array.from({ length: 5 }, () => ({ zoneA: [1, 2, 3, 4, 5, 6], zoneB: [2] })),
    },
  ],
  fortunes: [{ date: '2026-02-28', poem: POEMS[0] }],
  presets: [{ id: 'rule', min: 1, max: 49, count: 5, name: '我的規則' }],
  preferences: { count: 5, favorites: ['539', 'powerLottery'], music: true, effects: false },
};
const raw = serializeBackup(data);
const backup = parseBackup(raw);
const plan = planRestore(empty, backup);

function memory() {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
  };
}

describe('full backup', () => {
  it('round-trips every category including leading zeroes and five sets', () => {
    expect(backup).toEqual(data);
    expect(parseBackup(serializeBackup(empty))).toEqual(empty);
    expect(plan.additions).toBe(3);
    expect(plan.blocked).toBe(false);
  });
  it('keeps the existing history-only importer independent', () => {
    expect(() => parseBackup(serializeHistory(data.history))).toThrow('選號備份');
    expect(mergeBackup([], serializeHistory(data.history))).toEqual(data.history);
    expect(() => mergeBackup([], raw)).toThrow();
  });
  it.each(['{', 'null', '{}', '[]'])('rejects invalid JSON or envelope %s', (input) => {
    expect(() => parseBackup(input)).toThrow();
  });
  it.each([
    { version: 999 },
    { format: 'wrong' },
    { exportedAt: 'broken' },
    { history: null },
    { history: [...data.history, ...data.history] },
    { history: [{ ...data.history[0], drawPeriod: '1e4' }] },
    { history: [{ ...data.history[0], sets: [{ zoneA: [1, null] }] }] },
    { fortunes: [{ date: '2026-02-29', title: POEMS[0].title }] },
    { fortunes: [{ date: '2026-01-01', title: 'unknown' }] },
    { presets: [{ ...data.presets[0], count: 100 }] },
    { preferences: { ...defaults, favorites: ['bad'] } },
    { preferences: { ...defaults, music: 'true' } },
  ])('rejects a broken section before writing: %j', (change) => {
    expect(() => parseBackup(JSON.stringify({ ...JSON.parse(raw), ...change }))).toThrow();
  });
  it('skips duplicates including normalized favorite flags', () => {
    const local = { ...data, history: [{ ...data.history[0], favorite: false }] };
    const same = planRestore(local, parseBackup(serializeBackup(local)));
    expect(same.additions).toBe(0);
    for (const group of [same.history, same.presets, same.fortunes])
      expect(group.duplicates).toBe(1);
  });
  it('keeps local conflicts and sorts new records by date', () => {
    const local = {
      ...empty,
      history: [{ ...data.history[0], drawPeriod: '002' }],
      fortunes: [{ date: data.fortunes[0].date, poem: POEMS[1] }],
      presets: [{ ...data.presets[0], name: '本機' }],
    };
    const result = planRestore(local, {
      ...backup,
      fortunes: [...backup.fortunes, { date: '2026-03-01', poem: POEMS[0] }],
    });
    for (const group of [result.history, result.presets, result.fortunes])
      expect(group.conflicts).toHaveLength(1);
    expect(result.history.items).toEqual(local.history);
    expect(result.presets.items).toEqual(local.presets);
    expect(result.fortunes.items[1]).toEqual(local.fortunes[0]);
  });
  it('blocks the whole restore on overflow without truncating the preview', () => {
    const local: BackupData = {
      ...empty,
      history: Array.from({ length: 100 }, (_, i) => ({ ...data.history[0], id: String(i) })),
      fortunes: Array.from({ length: 30 }, (_, i) => ({
        date: '2026-01-' + String(i + 1).padStart(2, '0'),
        poem: POEMS[0],
      })),
      presets: Array.from({ length: 8 }, (_, i) => ({ ...data.presets[0], id: String(i) })),
    };
    const over = planRestore(local, backup);
    for (const group of [over.history, over.fortunes, over.presets]) expect(group.overflow).toBe(1);
    const store = memory();
    expect(() => commitRestore(store, storageSnapshot(store), local, over, true)).toThrow('上限');
    expect(store.map.size).toBe(0);
  });
});

describe('restore storage', () => {
  it.each([true, false])(
    'applies preference opt-in %s and uses the existing loaders',
    (replace) => {
      const store = memory();
      store.setItem(PREFERENCES_KEY, JSON.stringify(defaults));
      const restored = commitRestore(store, storageSnapshot(store), empty, plan, replace);
      expect(parseHistory(store.getItem(HISTORY_KEY))).toEqual(data.history);
      expect(parseEntries(store.getItem(FORTUNE_KEY))).toEqual(data.fortunes);
      expect(parsePresets(store.getItem(PRESET_KEY))).toEqual(data.presets);
      expect(parsePreferences(store.getItem(PREFERENCES_KEY))).toEqual(
        replace ? data.preferences : defaults,
      );
      expect(planRestore(restored, backup).additions).toBe(0);
      expect(store.map.size).toBe(4);
    },
  );
  it('rejects stale previews without touching newer records', () => {
    const store = memory();
    const before = storageSnapshot(store);
    store.setItem(HISTORY_KEY, '[]');
    expect(() => commitRestore(store, before, empty, plan, true)).toThrow('變動');
    expect(store.getItem(HISTORY_KEY)).toBe('[]');
  });
  it('merges new data into a populated device and keeps local conflicts', () => {
    const store = memory();
    commitRestore(store, storageSnapshot(store), empty, plan, true);
    const incoming = parseBackup(
      serializeBackup({
        ...data,
        history: [
          { ...data.history[0], drawPeriod: '002' },
          { ...data.history[0], id: 'new' },
        ],
        preferences: defaults,
      }),
    );
    const next = commitRestore(
      store,
      storageSnapshot(store),
      data,
      planRestore(data, incoming),
      false,
    );
    expect(next.history).toHaveLength(2);
    expect(next.history[0].drawPeriod).toBe('001');
    expect(next.preferences).toEqual(data.preferences);
    expect(next.presets).toBe(data.presets);
    expect(next.fortunes).toBe(data.fortunes);
  });
  it('can restore only preferences without changing existing records', () => {
    const store = memory();
    commitRestore(store, storageSnapshot(store), empty, plan, false);
    const before = storageSnapshot(store);
    const local = { ...data, preferences: defaults };
    const result = commitRestore(store, before, local, planRestore(local, backup), true);
    expect(storageSnapshot(store).slice(0, 3)).toEqual(before.slice(0, 3));
    expect(result.preferences).toEqual(data.preferences);
  });
  it('protects records written by another tab before preview', () => {
    const store = memory();
    store.setItem(HISTORY_KEY, serializeHistory([{ ...data.history[0], id: 'other' }]));
    const before = storageSnapshot(store);
    expect(() => commitRestore(store, before, empty, plan, false)).toThrow('不一致');
    expect(storageSnapshot(store)).toEqual(before);
  });
  it.each([1, 2, 3, 4, 5])('rolls back quota failure on write %i', (failure) => {
    const store = memory();
    store.setItem(HISTORY_KEY, '[]');
    store.setItem(PREFERENCES_KEY, JSON.stringify(defaults));
    const before = new Map(store.map);
    const write = store.setItem;
    let calls = 0;
    store.setItem = (key, value) => {
      if (++calls === failure) throw new Error('quota');
      write(key, value);
    };
    expect(() => commitRestore(store, storageSnapshot(store), empty, plan, true)).toThrow('原資料');
    expect(store.map).toEqual(before);
  });
  it('recovers on restart even when rollback itself was interrupted', () => {
    const store = memory();
    store.setItem(HISTORY_KEY, '[]');
    const write = store.setItem;
    let calls = 0;
    store.setItem = (key, value) => {
      if (++calls >= 3) throw new Error('interrupted');
      write(key, value);
    };
    expect(() => commitRestore(store, storageSnapshot(store), empty, plan, true)).toThrow('中斷');
    store.setItem = write;
    recoverRestore(store);
    recoverRestore(store);
    expect(store.map).toEqual(new Map([[HISTORY_KEY, '[]']]));
  });
});
