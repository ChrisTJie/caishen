import { HISTORY_LIMIT, PRESET_LIMIT, POEMS } from '../constants';
import type { HistoryItem, CustomPreset } from '../types';
import { FORTUNE_LIMIT, type Entry } from './dailyFortune';
import { normalizeHistoryItem } from './history';
import { validateCustomRange } from './lottery';
import { parsePreferences, type Preferences } from './preferences';
import { parseYmd } from './shichen';

export interface BackupData {
  history: HistoryItem[];
  fortunes: Entry[];
  presets: CustomPreset[];
  preferences: Preferences;
}

export function fortuneRecords(entries: Entry[]) {
  return entries.map(({ date, poem }) => ({ date, title: poem.title }));
}

export function serializeBackup(data: BackupData) {
  return JSON.stringify({
    format: 'caishen',
    version: 1,
    exportedAt: new Date().toISOString(),
    history: data.history,
    fortunes: fortuneRecords(data.fortunes),
    presets: data.presets,
    preferences: data.preferences,
  });
}

function invalid(section: string): never {
  throw new Error(section + '格式錯誤，未匯入任何資料。');
}

function object(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function list<T>(
  raw: unknown,
  label: string,
  parse: (item: Record<string, unknown>) => T,
  key: (item: T) => string,
) {
  if (!Array.isArray(raw)) invalid(label);
  const seen = new Set<string>();
  return raw.map((value: unknown) => {
    if (!object(value)) invalid(label);
    const item = parse(value);
    const id = key(item);
    if (!id.trim() || seen.has(id)) invalid(label + '識別資料');
    seen.add(id);
    return item;
  });
}

function parseRecord(raw: Record<string, unknown>) {
  const item = normalizeHistoryItem(raw);
  if (
    !item ||
    !item.gameName.trim() ||
    item.timestamp !== raw.timestamp ||
    item.drawPeriod !== raw.drawPeriod ||
    item.fortuneLevel !== raw.fortuneLevel ||
    item.fortuneTitle !== raw.fortuneTitle ||
    raw.source !== 'random' ||
    (raw.favorite !== undefined && typeof raw.favorite !== 'boolean') ||
    !Array.isArray(raw.sets) ||
    item.sets.length !== raw.sets.length
  )
    invalid('選號紀錄');
  for (const [index, set] of raw.sets.entries()) {
    if (!object(set)) invalid('選號組別');
    for (const zone of ['zoneA', 'zoneB'] as const) {
      const numbers = item.sets[index][zone];
      if (
        JSON.stringify(numbers) !== JSON.stringify(set[zone]) ||
        (numbers &&
          (!numbers.every(Number.isSafeInteger) || new Set(numbers).size !== numbers.length))
      )
        invalid('選號號碼');
    }
  }
  return item;
}

function parsePreset(raw: Record<string, unknown>) {
  const { id, name, min, max, count } = raw;
  if (
    typeof id !== 'string' ||
    typeof name !== 'string' ||
    !name.trim() ||
    typeof min !== 'number' ||
    typeof max !== 'number' ||
    typeof count !== 'number' ||
    ![min, max, count].every(Number.isSafeInteger) ||
    validateCustomRange(min, max, count)
  )
    invalid('常用規則');
  return { id, name, min, max, count };
}

export function parseBackup(raw: string): BackupData {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    invalid('JSON 檔案');
  }
  if (Array.isArray(data)) throw new Error('這是選號備份，請返回歷史紀錄使用「匯入備份」。');
  if (!object(data) || data.format !== 'caishen') invalid('完整備份');
  if (data.version !== 1) throw new Error('不支援此備份版本，請確認應用程式版本。');
  if (typeof data.exportedAt !== 'string' || !Number.isFinite(Date.parse(data.exportedAt)))
    invalid('備份時間');
  const prefs = data.preferences;
  const preferences = parsePreferences(JSON.stringify(prefs));
  if (
    !object(prefs) ||
    prefs.music !== preferences.music ||
    prefs.effects !== preferences.effects ||
    prefs.count !== preferences.count ||
    JSON.stringify(prefs.favorites) !== JSON.stringify(preferences.favorites)
  )
    invalid('偏好設定');
  return {
    history: list(data.history, '選號紀錄', parseRecord, (item) => item.id),
    fortunes: list(
      data.fortunes,
      '籤詩',
      ({ date, title }) => {
        const poem = POEMS.find((p) => p.title === title);
        if (typeof date !== 'string' || !parseYmd(date) || !poem) invalid('籤詩');
        return { date, poem };
      },
      (item) => item.date,
    ),
    presets: list(data.presets, '常用規則', parsePreset, (item) => item.id),
    preferences,
  };
}

function merge<T>(
  local: T[],
  incoming: T[],
  key: (item: T) => string,
  describe: (item: T) => string,
  limit: number,
  normalize: (item: T) => unknown = (item) => item,
) {
  const existing = new Map(local.map((item) => [key(item), item]));
  const added: T[] = [];
  const conflicts: string[] = [];
  let duplicates = 0;
  for (const item of incoming) {
    const original = existing.get(key(item));
    if (!original) added.push(item);
    else if (JSON.stringify(normalize(original)) === JSON.stringify(normalize(item))) duplicates++;
    else conflicts.push(describe(item));
  }
  const items = [...local, ...added];
  return {
    items,
    added: added.length,
    duplicates,
    conflicts,
    limit,
    overflow: Math.max(0, items.length - limit),
  };
}

export function planRestore(local: BackupData, backup: BackupData) {
  const history = merge(
    local.history,
    backup.history,
    (item) => item.id,
    (item) =>
      item.gameName +
      ' · ' +
      new Date(item.timestamp).toLocaleString('zh-TW', { timeZone: 'Asia/Taipei' }),
    HISTORY_LIMIT,
    normalizeHistoryItem,
  );
  const fortunes = merge(
    local.fortunes,
    backup.fortunes,
    (item) => item.date,
    (item) => item.date,
    FORTUNE_LIMIT,
    (item) => item.poem.title,
  );
  const presets = merge(
    local.presets,
    backup.presets,
    (item) => item.id,
    (item) => item.name,
    PRESET_LIMIT,
    (item) => [item.name, item.min, item.max, item.count],
  );
  history.items.sort((a, b) => b.timestamp - a.timestamp);
  fortunes.items.sort((a, b) => b.date.localeCompare(a.date));
  const groups = [history, fortunes, presets];
  return {
    history,
    fortunes,
    presets,
    preferences: backup.preferences,
    blocked: groups.some((group) => group.overflow > 0),
    additions: groups.reduce((sum, group) => sum + group.added, 0),
  };
}

export type RestorePlan = ReturnType<typeof planRestore>;
