import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { version } from '../package.json';
import { defaults, orderedGames, type SetCount } from './lib/preferences';
import type { LotteryType } from './types';
import { usePreferences } from './hooks/usePreferences';
import { PreferencesDialog } from './components/ui/PreferencesDialog';
import { GameCard } from './components/lottery/GameCard';
import { HistoryPanel } from './components/lottery/HistoryPanel';
import { CustomLottery } from './components/lottery/CustomLottery';
import { FortuneRitual } from './components/ritual/FortuneRitual';
import { DailyFortune } from './components/ritual/DailyFortune';
import { GoldDustCursor } from './components/layout/GoldDustCursor';
import { Lanterns } from './components/layout/Lanterns';
import { Particles } from './components/layout/Particles';
import { WarningFooter } from './components/layout/WarningFooter';
import { WealthWaves } from './components/layout/WealthWaves';
import { ChunkBoundary } from './components/ui/ChunkBoundary';
import { FortuneProvider, useFortune } from './context/FortuneContext';
import { useHistory } from './hooks/useHistory';

const ShichenPage = lazy(() =>
  import('./components/shichen/ShichenPage').then((module) => ({
    default: module.ShichenPage,
  })),
);

function AppShell() {
  const [currentPage, setCurrentPage] = useState<'home' | 'custom' | 'shichen'>('home');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { preferences, saved, update } = usePreferences();
  const [counts, setCounts] = useState<Partial<Record<LotteryType, SetCount>>>({});
  const [isRitualOpen, setIsRitualOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const { addToHistory, ...historyProps } = useHistory();
  const { poem, today } = useFortune();

  const closeHistory = useCallback(() => setIsHistoryOpen(false), []);
  const closeRitual = useCallback(() => setIsRitualOpen(false), []);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [currentPage]);

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => {
      root.classList.toggle('animations-paused', document.hidden);
    };
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => {
      document.removeEventListener('visibilitychange', sync);
      root.classList.remove('animations-paused');
    };
  }, []);

  return (
    <div className="relative min-h-dvh overflow-x-hidden bg-red-800 text-white selection:bg-yellow-400 selection:text-red-900">
      <GoldDustCursor />
      <WarningFooter />

      {settingsOpen && (
        <PreferencesDialog
          value={preferences}
          saved={saved}
          onChange={(next) => {
            if (next.count !== preferences.count || next === defaults) setCounts({});
            update(next);
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {isHistoryOpen ? (
        <HistoryPanel {...historyProps} onClose={closeHistory} />
      ) : null}

      {isRitualOpen ? (
        <FortuneRitual key={today} onClose={closeRitual} />
      ) : null}

      <nav className="fixed top-0 right-0 left-0 z-[100] flex flex-nowrap items-center justify-end gap-1.5 overflow-x-auto bg-red-950/92 px-3 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] md:top-6 md:right-6 md:left-auto md:w-auto md:overflow-visible md:bg-transparent md:p-0 md:pt-0 md:gap-4">
        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          aria-label="偏好設定"
          aria-haspopup="dialog"
          title="偏好設定"
          className="flex size-11 shrink-0 items-center justify-center rounded-full border border-yellow-500/50 bg-red-950/90 text-yellow-100 shadow-lg hover:bg-yellow-900"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M3 6h4m4 0h10M3 12h10m4 0h4M3 18h5m4 0h9" />
            <circle cx="9" cy="6" r="2" /><circle cx="15" cy="12" r="2" /><circle cx="10" cy="18" r="2" />
          </svg>
        </button>
        {currentPage !== 'home' ? (
          <button
            type="button"
            onClick={() => setCurrentPage('home')}
            className="min-h-11 rounded-full border border-yellow-500/50 bg-red-950/90 px-3 py-2 text-xs font-bold text-yellow-50 shadow-lg transition-colors hover:bg-yellow-800 md:px-4 md:text-sm"
          >
            首頁
          </button>
        ) : null}
        {currentPage !== 'custom' ? (
          <button
            type="button"
            onClick={() => setCurrentPage('custom')}
            className="min-h-11 rounded-full border border-yellow-500/50 bg-red-950/90 px-3 py-2 text-xs font-bold text-yellow-50 shadow-lg transition-colors hover:bg-yellow-800 md:px-4 md:text-sm"
          >
            自定義
          </button>
        ) : null}
        {currentPage !== 'shichen' ? (
          <button
            type="button"
            onClick={() => setCurrentPage('shichen')}
            className="min-h-11 rounded-full border border-yellow-500/50 bg-red-950/90 px-3 py-2 text-xs font-bold text-yellow-50 shadow-lg transition-colors hover:bg-yellow-800 md:px-4 md:text-sm"
          >
            時辰
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => setIsRitualOpen(true)}
          className="min-h-11 rounded-full border border-red-400/70 bg-red-800 px-3 py-2 text-xs font-bold text-red-50 shadow-lg transition-colors hover:bg-red-700 md:px-4 md:text-sm"
        >
          {poem ? '看籤' : '求籤'}
        </button>
        <button
          type="button"
          onClick={() => setIsHistoryOpen(true)}
          className="min-h-11 rounded-full border border-yellow-500/40 bg-red-950/90 px-3 py-2 text-xs font-bold text-yellow-50 shadow-lg transition-colors hover:bg-yellow-900 md:px-4 md:text-sm"
        >
          紀錄
        </button>
      </nav>

      <div className="fixed inset-0 -z-30 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-red-600 via-red-800 to-[#3f0000]"></div>
      <div
        className="fixed inset-0 -z-20 bg-repeat opacity-20 mix-blend-overlay"
        style={{ backgroundImage: `url(${import.meta.env.BASE_URL}oriental-tiles.svg)` }}
      ></div>

      <Lanterns />
      <WealthWaves />

      <div className="pointer-events-none fixed top-1/2 left-1/2 z-[-20] flex -translate-x-1/2 -translate-y-1/2 select-none flex-col items-center justify-center opacity-10">
        <span className="rotate-12 font-serif text-[40vh] leading-none font-black text-[#2a0505] md:text-[60vh]">
          馬
        </span>
      </div>

      <Particles />

      <header className="relative z-10 px-4 pt-[5.75rem] pb-8 text-center md:pt-24 md:pb-12">
        <div className="relative z-10">
          <h1 className="mb-2 bg-gradient-to-b from-[#fff7cc] via-[#ffe564] to-[#c5a000] bg-clip-text text-[2.5rem] leading-tight font-black tracking-wide text-transparent filter drop-shadow-[0_4px_8px_rgba(160,20,20,0.9)] sm:text-5xl md:text-6xl lg:text-8xl">
            發財靈籤
          </h1>
          <div className="mt-4 flex flex-col items-center justify-center gap-2 font-bold tracking-wide text-yellow-200 md:flex-row md:gap-4 md:tracking-[0.2em] md:uppercase">
            <div className="flex items-center gap-3">
              <span className="h-[2px] w-8 bg-yellow-400 shadow-[0_0_5px_yellow]"></span>
              <span className="font-serif text-lg text-yellow-100 drop-shadow-lg md:text-xl">金馬奔騰</span>
              <span className="h-[2px] w-8 bg-yellow-400 shadow-[0_0_5px_yellow]"></span>
            </div>
            <span className="hidden text-yellow-500/50 md:block">•</span>
            <span className="text-sm text-yellow-100 drop-shadow md:text-base md:opacity-90">馬到成功 • 財源廣進</span>
          </div>
          {poem && currentPage !== 'home' ? (
            <p
              className="mx-auto mt-5 max-w-xl break-words px-1 text-sm leading-relaxed tracking-normal text-yellow-50 md:tracking-widest"
              role="status"
            >
              今日靈籤：{poem.title} · {poem.level} — {poem.blessing}
            </p>
          ) : null}
        </div>
      </header>

      <div key={currentPage} className="animate-page-in">
        {currentPage === 'home' ? (
          <main className="relative z-10 container mx-auto max-w-6xl px-4 pb-8">
            <DailyFortune
              onOpen={() => setIsRitualOpen(true)}
              onShichen={() => setCurrentPage('shichen')}
            />
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-10 lg:grid-cols-3">
              {orderedGames(preferences.favorites).map((game) => (
                <GameCard
                  key={game.id}
                  config={game}
                  favorite={preferences.favorites.includes(game.id)}
                  setCount={counts[game.id] ?? preferences.count}
                  onCountChange={(count) => setCounts((prev) => ({ ...prev, [game.id]: count }))}
                  onSave={(sets) => addToHistory(game.name, sets, poem)}
                />
              ))}
            </div>
          </main>
        ) : currentPage === 'custom' ? (
          <main className="relative z-10 container mx-auto max-w-6xl px-4 pb-8">
            <CustomLottery onSave={(name, sets) => addToHistory(name, sets, poem)} />
          </main>
        ) : (
          <main className="relative z-10 container mx-auto max-w-6xl px-4 pb-8">
            <ChunkBoundary>
              <Suspense
                fallback={
                  <p className="py-24 text-center text-sm text-yellow-100/80" role="status">
                    載入時辰表…
                  </p>
                }
              >
                <ShichenPage />
              </Suspense>
            </ChunkBoundary>
          </main>
        )}
      </div>

      <footer className="relative z-20 mb-[calc(5.75rem+env(safe-area-inset-bottom))] px-4 pb-6 text-center font-mono text-xs text-yellow-100/70">
        <div className="mb-2">
          <span className="inline-block cursor-default rounded border border-yellow-200/20 bg-red-950/80 px-2 py-1">
            丙午年特別版 v{version}
          </span>
        </div>
        LUCKY LAB © {new Date().getFullYear()}
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <FortuneProvider>
      <AppShell />
    </FortuneProvider>
  );
}
