import { useCallback, useRef, useState } from 'react';
import {
  loadHistory,
  saveHistory,
  createId,
  prependHistory,
  mergeBackup,
  updatePeriod,
} from '../lib/history';
import type { FortunePoem, HistoryItem, NumberSet } from '../types';
import { applyPeriods, type PeriodBatch } from '../lib/periodBatch';

export function useHistory() {
  const [history, setHistory] = useState(loadHistory);
  const [warning, setWarning] = useState('');
  const current = useRef(history);
  const update = useCallback((items: HistoryItem[]) => {
    current.current = items;
    setHistory(items);
    try {
      saveHistory(items);
      setWarning('');
    } catch {
      setWarning('無法儲存變更，請在離開前匯出備份。');
    }
  }, []);

  const addToHistory = useCallback(
    (gameName: string, sets: NumberSet[], fortune?: FortunePoem | null) => {
      const item: HistoryItem = {
        id: createId(),
        gameName,
        timestamp: Date.now(),
        source: 'random',
        sets,
        fortuneTitle: fortune?.title,
        fortuneLevel: fortune?.level,
      };
      const next = prependHistory(current.current, item);
      if (next === current.current) setWarning('已收藏 100 筆，本次未儲存。請取消部分收藏。');
      else update(next);
    },
    [update],
  );

  function onImport(raw: string) {
    const next = mergeBackup(current.current, raw);
    const count = next.length - current.current.length;
    if (count) update(next);
    return count;
  }

  return {
    history,
    restoreHistory: (items: HistoryItem[]) => {
      current.current = items;
      setHistory(items);
      setWarning('');
    },
    warning,
    addToHistory,
    onImport,
    onPeriodBatch: (batch: PeriodBatch) => {
      const next = applyPeriods(current.current, batch);
      if (!next) return false;
      update(next);
      return true;
    },
    onPeriod: (id: string, period?: string) => update(updatePeriod(current.current, id, period)),
    onClear: () => update([]),
    onRemove: (id: string) => update(current.current.filter((item) => item.id !== id)),
    onFavorite: (id: string) =>
      update(
        current.current.map((item) =>
          item.id === id ? { ...item, favorite: !item.favorite } : item,
        ),
      ),
  };
}
