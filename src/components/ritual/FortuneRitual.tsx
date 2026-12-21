import { useCallback, useEffect, useRef, useState } from 'react';
import { isRitualComplete, tickRitualProgress } from '../../lib/ritual';
import { useFortune } from '../../context/FortuneContext';
import { ShareButton } from '../ui/ShareButton';
import { audioService } from '../../lib/audio';
import { PaperDialog } from '../ui/PaperDialog';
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
  const resultRef = useRef<HTMLHeadingElement>(null);
  const tubeRef = useRef<HTMLButtonElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  const clearTimer = useCallback(() => {
    if (timerRef.current != null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (showPoem) resultRef.current?.focus();
    else tubeRef.current?.focus({ preventScroll: true });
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
    timerRef.current = window.setInterval(
      () => {
        progressRef.current = tickRitualProgress(progressRef.current);
        setProgress(progressRef.current);
        if (isRitualComplete(progressRef.current)) {
          handleFinish();
        }
      },
      reducedMotion ? 12 : 40,
    );
  }, [clearTimer, handleFinish, reducedMotion, showPoem]);

  const handleEnd = useCallback(() => {
    setIsShaking(false);
    clearTimer();
    if (!isRitualComplete(progressRef.current)) {
      progressRef.current = 0;
      setProgress(0);
    }
  }, [clearTimer]);

  return (
    <PaperDialog title="每日一籤" icon="fortune" closeLabel="關閉求籤" onClose={onClose}>
      {!showPoem ? (
        <div className="ritual-start">
          <p className="ritual-date">{today}</p>
          <button
            ref={tubeRef}
            className="ritual-tube"
            aria-label="長按籤筒求籤，鍵盤可按 Enter 或空白鍵直接求籤"
            onPointerDown={(event) => {
              if (event.isPrimary && event.button === 0) handleStart();
            }}
            onPointerUp={handleEnd}
            onPointerCancel={handleEnd}
            onPointerLeave={handleEnd}
            onContextMenu={(event) => event.preventDefault()}
            onBlur={handleEnd}
            onClick={(event) => {
              if (event.detail === 0) handleFinish();
            }}
          >
            <FortuneCup shaking={isShaking && !reducedMotion} />
            <span>{isShaking ? '求籤中，請繼續按住…' : '長按籤筒求籤'}</span>
          </button>
          <progress className="ritual-progress" aria-label="求籤進度" value={progress} max={100} />
          <p className="paper-hint">每日一籤，今天可隨時重看。</p>
          <button className="dialog-action is-primary" onClick={handleFinish}>
            直接求籤
          </button>
        </div>
      ) : (
        <div className="ritual-result">
          <div className="poem-paper">
            <p className="ritual-date">{today}</p>
            <h3 ref={resultRef} tabIndex={-1}>
              <span className="poem-seal">{showPoem.level}</span>
              {showPoem.title}
            </h3>
            <div className="poem-lines">
              {showPoem.poem.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
            <p className="poem-blessing">{showPoem.blessing}</p>
          </div>
          <p role="status" className={temporary ? 'field-error' : 'paper-hint'}>
            {temporary ? '本機無法儲存，重新整理後會失去籤詩。' : '已儲存於本機，今日可隨時重看。'}
          </p>
          <div className="dialog-actions">
            <ShareButton content={{ poem: showPoem, date: today }} label="分享籤詩" />
            <button className="dialog-action is-primary" onClick={onClose}>
              關閉籤詩
            </button>
          </div>
        </div>
      )}
    </PaperDialog>
  );
}

function FortuneCup({ shaking }: { shaking: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 260 216" className={shaking ? 'animate-shake' : ''}>
      <defs>
        <linearGradient id="cup-lacquer">
          <stop stopColor="#761320" />
          <stop offset=".32" stopColor="#d4482b" />
          <stop offset=".66" stopColor="#b12721" />
          <stop offset="1" stopColor="#681222" />
        </linearGradient>
      </defs>
      <circle cx="130" cy="103" r="92" fill="#ffedc9" stroke="#e1bf80" />
      <circle cx="130" cy="103" r="86" fill="none" stroke="#e1bf80" strokeDasharray="2 5" />
      <path
        d="M6 83h65M13 77h40q-9-15-19-5-6-17-21 5M193 123h63M204 117h42q-10-14-19-6-13-18-23 6"
        fill="#fffaf0"
        stroke="#d7a254"
      />
      <ellipse cx="130" cy="202" rx="65" ry="8" fill="#8e451d" opacity=".13" />
      <ellipse cx="130" cy="91" rx="56" ry="13" fill="#561e1b" stroke="#ce933b" strokeWidth="4" />
      {[-29, -19, -10, 0, 10, 19, 29].map((angle, i) => (
        <g
          key={angle}
          transform={
            'rotate(' + angle + ' 130 147) translate(0 ' + [21, 9, 15, 0, 10, 6, 18][i] + ')'
          }
        >
          <rect x="123" y="7" width="14" height="126" rx="6" fill="#ffcd74" stroke="#b06a26" />
          <rect x="124" y="8" width="12" height="21" rx="5" fill="#ab2820" />
          <path d="M126 18l4-5 4 5-4 5z" fill="#ffe3a4" />
          <path d="M130 36v32" stroke="#cb813b" />
        </g>
      ))}
      <path
        d="M74 91q56 22 112 0l-10 99q-46 21-92 0Z"
        fill="url(#cup-lacquer)"
        stroke="#862121"
        strokeWidth="2"
      />
      <path d="M74 94q56 22 112 0M84 187q46 20 92 0" fill="none" stroke="#f1bd60" strokeWidth="6" />
      <path d="M78 104q52 20 104 0M85 179q45 20 90 0" fill="none" stroke="#ffe2a0" />
      <path d="M130 116l32 32-32 32-32-32z" fill="#ffdfa0" stroke="#f0b859" strokeWidth="3" />
      <text x="130" y="158" fontSize="28" fill="#911c21" textAnchor="middle" fontWeight="bold">
        福
      </text>
    </svg>
  );
}
