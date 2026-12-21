import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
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
import { Navigation, type Page } from './components/layout/Navigation';
import { Icon } from './components/layout/Icon';
import { WarningFooter } from './components/layout/WarningFooter';
import { ChunkBoundary } from './components/ui/ChunkBoundary';
import { FortuneProvider, useFortune } from './context/FortuneContext';
import { useHistory } from './hooks/useHistory';
import { loadPresets, savePresets } from './lib/presets';
import type { CustomPreset } from './types';

const ShichenPage = lazy(() =>
  import('./components/shichen/ShichenPage').then((module) => ({
    default: module.ShichenPage,
  })),
);

function AppShell() {
  const [currentPage, setCurrentPage] = useState<Page>('home');
  const [reviewDate, setReviewDate] = useState<string | null>(null);
  const returnToReview = useRef(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { preferences, saved, update } = usePreferences();
  const [counts, setCounts] = useState<Partial<Record<LotteryType, SetCount>>>({});
  const [isRitualOpen, setIsRitualOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const { addToHistory, restoreHistory, ...historyProps } = useHistory();
  const { poem, today, entries, restoreFortunes } = useFortune();
  const [presets, setPresets] = useState(loadPresets);
  const [presetError, setPresetError] = useState(false);
  function updatePresets(next: CustomPreset[]) {
    setPresets(next);
    try {
      savePresets(next);
      setPresetError(false);
    } catch {
      setPresetError(true);
    }
  }

  const closeHistory = useCallback(() => setIsHistoryOpen(false), []);
  const closeRitual = useCallback(() => setIsRitualOpen(false), []);

  useEffect(() => {
    if (currentPage === 'home' && returnToReview.current) {
      returnToReview.current = false;
      const review = document.getElementById('fortune-review');
      if (review) {
        review.scrollIntoView({ block: 'start' });
        review.focus({ preventScroll: true });
        return;
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [currentPage]);

  function navigate(page: Page, date?: string) {
    if (page !== currentPage) setReviewDate(page === 'shichen' ? (date ?? null) : null);
    if (page === currentPage) window.scrollTo({ top: 0, behavior: 'instant' });
    else setCurrentPage(page);
  }

  return (
    <div className="fortune-app">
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

      {isHistoryOpen && (
        <HistoryPanel
          {...historyProps}
          onClose={closeHistory}
          backupData={{ history: historyProps.history, fortunes: entries, presets, preferences }}
          onRestored={(next) => {
            if (next.history !== historyProps.history) restoreHistory(next.history);
            if (next.fortunes !== entries) restoreFortunes(next.fortunes);
            if (next.presets !== presets) {
              setPresets(next.presets);
              setPresetError(false);
            }
            if (next.preferences !== preferences) {
              setCounts({});
              update(next.preferences, true);
            }
          }}
        />
      )}

      {isRitualOpen ? <FortuneRitual key={today} onClose={closeRitual} /> : null}

      <Navigation
        page={currentPage}
        navigate={navigate}
        onSettings={() => setSettingsOpen(true)}
        onHistory={() => setIsHistoryOpen(true)}
        onRitual={() => setIsRitualOpen(true)}
        hasPoem={!!poem}
      />

      <div className="shell page-body">
        <main hidden={currentPage !== 'home'}>
          <DailyFortune
            onOpen={() => setIsRitualOpen(true)}
            onShichen={(date) => navigate('shichen', date)}
          />
          <div className="section-line">
            <h2>幸運選號</h2>
            <button onClick={() => navigate('custom')}>
              <Icon name="custom" size={17} />
              自訂選號
              <Icon name="arrow" size={16} />
            </button>
          </div>
          <div className="games-grid">
            {orderedGames(preferences.favorites).map((game) => (
              <GameCard
                key={game.id}
                config={game}
                favorite={preferences.favorites.includes(game.id)}
                onFavorite={() =>
                  update({
                    ...preferences,
                    favorites: preferences.favorites.includes(game.id)
                      ? preferences.favorites.filter((id) => id !== game.id)
                      : [...preferences.favorites, game.id],
                  })
                }
                setCount={counts[game.id] ?? preferences.count}
                onCountChange={(count) => setCounts((prev) => ({ ...prev, [game.id]: count }))}
                onSave={(sets) => addToHistory(game.name, sets, poem)}
              />
            ))}
          </div>
          {historyProps.warning && (
            <p className="mt-4 text-sm text-red-800" role="alert">
              {historyProps.warning}
            </p>
          )}
          <button className="history-shortcut" onClick={() => setIsHistoryOpen(true)}>
            <Icon name="history" />
            <strong>歷史紀錄</strong>
            <span>
              {historyProps.history.length
                ? '已儲存 ' + historyProps.history.length + ' 筆'
                : '選號後自動儲存於本機'}
            </span>
            <b>
              手動對獎 <Icon name="arrow" size={17} />
            </b>
          </button>
        </main>
        {currentPage === 'custom' && (
          <main>
            <CustomLottery
              presets={presets}
              storageError={presetError}
              updatePresets={updatePresets}
              onSave={(name, sets) => addToHistory(name, sets, poem)}
            />
          </main>
        )}
        {currentPage === 'shichen' && (
          <main>
            <ChunkBoundary>
              <Suspense
                fallback={
                  <p className="py-24 text-center text-sm" role="status">
                    載入時辰表…
                  </p>
                }
              >
                <ShichenPage
                  reviewDate={reviewDate}
                  onReturn={() => {
                    returnToReview.current = true;
                    navigate('home');
                  }}
                />
              </Suspense>
            </ChunkBoundary>
          </main>
        )}
      </div>

      <footer className="shell app-footer">
        <WarningFooter />
        <p>LUCKY LAB · v{version}</p>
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
