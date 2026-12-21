import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { isRitualComplete, tickRitualProgress } from '../../lib/ritual';
import { useFortune } from '../../context/FortuneContext';
import { ShareButton } from '../ui/ShareButton';
import { audioService } from '../../lib/audio';
import { useDismiss } from '../../hooks/useDismiss';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

interface FortuneRitualProps {
  onClose: () => void;
}

export function FortuneRitual({ onClose }: FortuneRitualProps) {
  const [isShaking, setIsShaking] = useState(false);
  const [progress, setProgress] = useState(0);
  const { poem: showPoem, draw, today, temporary } = useFortune();
  const timerRef = useRef<number | null>(null);
  const progressRef = useRef(0);
  const finishedRef = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const { closing, requestClose } = useDismiss(onClose);

  const clearTimer = useCallback(() => {
    if (timerRef.current != null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const dismiss = useCallback(() => {
    clearTimer();
    setIsShaking(false);
    requestClose();
  }, [clearTimer, requestClose]);

  useLockBodyScroll(true);
  useFocusTrap(true, containerRef, dismiss);

  useEffect(() => {
    if (showPoem) containerRef.current?.querySelector('button')?.focus({ preventScroll: true });
    return clearTimer;
  }, [clearTimer, showPoem]);

  const handleFinish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearTimer();
    setIsShaking(false);
    draw();
    void audioService.playWin();
  }, [clearTimer, draw]);

  const handleStart = useCallback(() => {
    if (finishedRef.current || showPoem) return;
    setIsShaking(true);
    progressRef.current = 0;
    setProgress(0);
    clearTimer();
    timerRef.current = window.setInterval(() => {
      progressRef.current = tickRitualProgress(progressRef.current);
      setProgress(progressRef.current);
      if (isRitualComplete(progressRef.current)) {
        handleFinish();
      }
    }, reducedMotion ? 12 : 40);
  }, [clearTimer, handleFinish, reducedMotion, showPoem]);

  const handleEnd = useCallback(() => {
    setIsShaking(false);
    clearTimer();
    if (!isRitualComplete(progressRef.current)) {
      progressRef.current = 0;
      setProgress(0);
    }
  }, [clearTimer]);

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.repeat) return;
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      handleStart();
    }
  };

  const onKeyUp = (event: KeyboardEvent) => {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      handleEnd();
    }
  };

  return (
    <div
      className={`fixed inset-0 z-[200] flex items-end justify-center overflow-y-auto bg-black/80 px-4 py-6 sm:items-center sm:p-6 ${closing ? 'animate-overlay-out' : 'animate-overlay-in'}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="ritual-title"
    >
      <div
        ref={containerRef}
        tabIndex={-1}
        className={`relative my-auto w-full max-w-lg py-4 text-center text-yellow-100 outline-none sm:p-8 ${closing ? 'animate-pop-out' : 'animate-pop-in'}`}
      >
        {!showPoem ? (
          <div className="flex flex-col items-center">
            <h2
              id="ritual-title"
              className="mb-6 bg-gradient-to-b from-yellow-200 to-yellow-600 bg-clip-text text-2xl font-black tracking-wide text-transparent sm:mb-8 sm:text-3xl sm:tracking-widest"
            >
              每日一籤
            </h2>

            <div
              role="button"
              tabIndex={0}
              aria-label="按住籤筒求籤"
              className={`relative mb-12 touch-none transition-transform duration-75 ${
                isShaking ? 'animate-shake' : ''
              }`}
              onMouseDown={handleStart}
              onMouseUp={handleEnd}
              onMouseLeave={handleEnd}
              onTouchStart={(event) => {
                event.preventDefault();
                handleStart();
              }}
              onTouchEnd={handleEnd}
              onTouchCancel={handleEnd}
              onBlur={handleEnd}
              onKeyDown={onKeyDown}
              onKeyUp={onKeyUp}
            >
              <div className="flex h-48 w-32 flex-col items-center rounded-b-3xl border-x-4 border-t-8 border-yellow-600 bg-gradient-to-b from-yellow-800 to-yellow-950 pt-8 shadow-2xl">
                <div className="mb-1 h-32 w-4 rounded-full bg-yellow-500/30"></div>
                <div className="-mt-24 h-32 w-4 rounded-full bg-yellow-500/40"></div>
                <div className="-mt-24 h-32 w-4 rounded-full bg-yellow-500/20"></div>
              </div>
              <div className="mt-4 animate-pulse px-2 text-sm leading-relaxed font-bold text-yellow-100/80">
                {isShaking ? '感應中...' : '長按籤筒開始'}
              </div>
            </div>

            <div
              className="h-2 w-full max-w-64 overflow-hidden rounded-full border border-yellow-500/20 bg-red-900/50"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              aria-label="求籤進度"
            >
              <div
                className="h-full bg-gradient-to-r from-yellow-500 to-yellow-200 transition-all duration-100"
                style={{ width: `${progress}%` }}
              ></div>
            </div>

            <button
              type="button"
              onClick={dismiss}
              className="mt-8 min-h-11 text-sm text-yellow-200/80 transition-colors hover:text-yellow-400 sm:mt-12"
            >
              暫不求籤，直接退出
            </button>
          </div>
        ) : (
          <div className="animate-stamp">
            <div className="max-h-[min(40rem,calc(100dvh-3rem))] overflow-y-auto rounded-3xl border-4 border-yellow-500/50 bg-red-950 p-5 sm:p-8">
              <span className="mb-4 block font-serif text-5xl font-black text-red-400 sm:mb-6 sm:text-6xl">{showPoem.level}</span>
              <p className="mb-2 text-xs">{today} · 今日靈籤</p>
              <h3 id="ritual-title" className="mb-4 border-y border-yellow-500/20 py-2 text-xl font-bold text-yellow-200 sm:mb-6 sm:text-2xl">
                {showPoem.title}
              </h3>
              <div className="mb-6 space-y-2 font-serif text-lg leading-relaxed tracking-wide text-yellow-50 sm:mb-8 sm:text-xl sm:tracking-widest">
                {showPoem.poem.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
              <p className="mb-4 text-sm leading-relaxed font-bold text-yellow-500 sm:text-base">{showPoem.blessing}</p>
              <div className="mb-4">
                <ShareButton content={{ poem: showPoem, date: today }} label="分享籤詩" />
              </div>
              <button
                type="button"
                onClick={dismiss}
                className="min-h-11 w-full rounded-xl bg-gradient-to-r from-yellow-400 to-yellow-600 py-4 font-black text-black shadow-lg hover:shadow-yellow-500/20"
              >
                關閉籤詩
              </button>
              <p className="mt-3 text-xs text-yellow-100/80">
                {temporary ? '本機無法儲存，重新整理後會失去籤詩。' : '已儲存於本機，今日可隨時重看。'}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
