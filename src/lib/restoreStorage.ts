import { FORTUNE_KEY, parseEntries } from './dailyFortune';
import { HISTORY_KEY, parseHistory } from './history';
import { PRESET_KEY, parsePresets } from './presets';
import { PREFERENCES_KEY, parsePreferences } from './preferences';
import { fortuneRecords, planRestore, type BackupData, type RestorePlan } from './fullBackup';

const journalKey = 'caishen_restore_pending_v1';
const keys = [HISTORY_KEY, FORTUNE_KEY, PRESET_KEY, PREFERENCES_KEY];
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function storageSnapshot(store: Store) {
  return keys.map((key) => store.getItem(key));
}

// A different tab may have written records before this tab opened the preview.
function checkLocal(
  before: (string | null)[],
  local: BackupData,
  plan: RestorePlan,
  replace: boolean,
) {
  const [history, fortunes, presets, preferences] = before;
  const stored = {
    history: parseHistory(history),
    fortunes: parseEntries(fortunes),
    presets: parsePresets(presets),
    preferences: parsePreferences(preferences),
  };
  const comparison = planRestore(local, stored);
  const stale = [comparison.history, comparison.fortunes, comparison.presets].some((group, i) => {
    if (![plan.history, plan.fortunes, plan.presets][i].added) return false;
    if (group.items.length !== group.duplicates) return true;
    if (before[i] === null) return false;
    try {
      const raw: unknown = JSON.parse(before[i]);
      return !Array.isArray(raw) || raw.length !== group.duplicates;
    } catch {
      return true;
    }
  });
  if (
    stale ||
    (replace && JSON.stringify(stored.preferences) !== JSON.stringify(local.preferences))
  )
    throw new Error('本機資料與畫面不一致，請先匯出備份，再重新載入。');
}

// Write the originals before changing any key. Removing the journal commits the restore.
export function recoverRestore(store: Store) {
  const raw = store.getItem(journalKey);
  if (raw === null) return;
  const originals: unknown = JSON.parse(raw);
  if (
    !Array.isArray(originals) ||
    originals.length !== keys.length ||
    originals.some((value) => value !== null && typeof value !== 'string')
  )
    throw new Error('復原資料損壞');
  // Undo growth first so a full quota does not prevent restoring larger originals.
  const changed = keys
    .map((key, i) => ({ key, old: originals[i] as string | null, current: store.getItem(key) }))
    .filter(({ old, current }) => old !== current)
    .sort(
      (a, b) =>
        (a.old?.length ?? 0) -
        (a.current?.length ?? 0) -
        ((b.old?.length ?? 0) - (b.current?.length ?? 0)),
    );
  for (const { key, old } of changed) {
    if (old === null) store.removeItem(key);
    else store.setItem(key, old);
  }
  store.removeItem(journalKey);
}

export function commitRestore(
  store: Store,
  before: (string | null)[],
  local: BackupData,
  plan: RestorePlan,
  replacePreferences: boolean,
): BackupData {
  if (plan.blocked) throw new Error('合併後超過容量上限，未寫入任何資料。');
  if (
    store.getItem(journalKey) !== null ||
    JSON.stringify(storageSnapshot(store)) !== JSON.stringify(before)
  )
    throw new Error('本機資料已變動，請重新載入並預覽。');
  checkLocal(before, local, plan, replacePreferences);
  const next = {
    history: plan.history.added ? plan.history.items : local.history,
    fortunes: plan.fortunes.added ? plan.fortunes.items : local.fortunes,
    presets: plan.presets.added ? plan.presets.items : local.presets,
    preferences: replacePreferences ? plan.preferences : local.preferences,
  };
  const writes = [plan.history.added, plan.fortunes.added, plan.presets.added, replacePreferences];
  const values = [next.history, fortuneRecords(next.fortunes), next.presets, next.preferences];
  let started = false;
  try {
    store.setItem(journalKey, JSON.stringify(before));
    started = true;
    keys.forEach((key, i) => {
      if (writes[i]) store.setItem(key, JSON.stringify(values[i]));
    });
    store.removeItem(journalKey);
    return next;
  } catch {
    if (started) {
      try {
        recoverRestore(store);
      } catch {
        throw new Error('還原中斷。請勿清除網站資料，釋放空間後重新載入以復原。');
      }
    }
    throw new Error('還原失敗，已保留原資料。請確認瀏覽器儲存權限與剩餘空間。');
  }
}
