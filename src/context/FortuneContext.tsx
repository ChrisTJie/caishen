import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  drawDaily,
  loadDaily,
  untilTaipeiMidnight,
  FORTUNE_KEY,
  type DailyState,
} from '../lib/dailyFortune';
import type { FortunePoem } from '../types';

interface FortuneContextValue extends DailyState {
  poem: FortunePoem | null;
  draw: () => void;
  restoreFortunes: (entries: DailyState['entries']) => void;
}

const FortuneContext = createContext<FortuneContextValue | null>(null);

export function FortuneProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(() => loadDaily(new Date()));
  useEffect(() => {
    let timer: number;
    function refresh() {
      window.clearTimeout(timer);
      const now = new Date();
      setState((previous) => loadDaily(now, previous));
      timer = window.setTimeout(refresh, untilTaipeiMidnight(now));
    }
    function sync(event: StorageEvent) {
      if (event.key === FORTUNE_KEY || event.key === null) refresh();
    }
    timer = window.setTimeout(refresh, untilTaipeiMidnight(new Date()));
    window.addEventListener('storage', sync);
    window.addEventListener('pageshow', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('storage', sync);
      window.removeEventListener('pageshow', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  const poem = state.entries.find((entry) => entry.date === state.today)?.poem ?? null;
  const draw = () => setState(drawDaily(state, new Date()));
  const restoreFortunes = (entries: DailyState['entries']) =>
    setState((previous) => ({ ...previous, entries, temporary: false }));
  return (
    <FortuneContext.Provider value={{ ...state, poem, draw, restoreFortunes }}>
      {children}
    </FortuneContext.Provider>
  );
}

export function useFortune() {
  const context = useContext(FortuneContext);
  if (!context) throw new Error('useFortune 必須在 FortuneProvider 內使用');
  return context;
}
