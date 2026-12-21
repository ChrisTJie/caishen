import { useRef, useState } from 'react';
import type { LotteryConfig, NumberSet } from '../../types';
import type { SetCount } from '../../lib/preferences';
import { generateDraw, generateDrawSets, writeNumberSet } from '../../lib/lottery';
import { DEFAULT_SET_COUNTS, setCategoryLabel } from '../../constants';
import { useFortune } from '../../context/FortuneContext';
import { useRollingDraw } from '../../hooks/useRollingDraw';
import { ShareButton } from '../ui/ShareButton';
import { SetSwitcher } from './SetSwitcher';
import { Icon } from '../layout/Icon';

interface GameCardProps {
  config: LotteryConfig;
  favorite: boolean;
  onFavorite: () => void;
  setCount: SetCount;
  onCountChange: (count: SetCount) => void;
  onSave: (sets: NumberSet[]) => void;
}

export function GameCard({
  config,
  favorite,
  onFavorite,
  setCount,
  onCountChange,
  onSave,
}: GameCardProps) {
  const { poem } = useFortune();
  const { loading, display, start } = useRollingDraw();
  const [sets, setSets] = useState<NumberSet[]>([]);
  const [index, setIndex] = useState(0);
  const digits = useRef<Array<HTMLSpanElement | null>>([]);
  const active = sets[index] ?? display;
  const switchable = sets.length > 1;
  const { id, name, zoneA, zoneB } = config;

  async function draw() {
    if (loading) return;
    setIndex(0);
    setSets([]);
    const next = generateDrawSets(zoneA, zoneB, setCount);
    await start(() => generateDraw(zoneA, zoneB), next[0], {
      onFrame: (frame) => writeNumberSet(frame, digits.current),
    });
    setSets(next);
    onSave(next);
  }

  return (
    <article className="game-ticket" data-game={id} aria-labelledby={id + '-title'}>
      <div className="ticket-head">
        <span className="game-emblem">
          <Icon name={id} size={26} filled={id === 'powerLottery'} />
        </span>
        <div>
          <h3 id={id + '-title'}>{name}</h3>
          <p>
            {zoneA.min}–{zoneA.max} 選 {zoneA.count}
            {zoneB && ' ＋ 第二區 1–' + zoneB.max + ' 選 1'}
          </p>
        </div>
        <button
          className="pin-game"
          aria-pressed={favorite}
          aria-label={name + '設為常用'}
          title={favorite ? '取消常用' : '設為常用'}
          onClick={onFavorite}
        >
          <Icon name="star" filled={favorite} size={21} />
        </button>
      </div>
      <div className="ticket-controls" role="group" aria-label={name + '每次選號組數'}>
        每次選號
        <div>
          {DEFAULT_SET_COUNTS.map((n) => (
            <button
              key={n}
              disabled={loading}
              aria-pressed={setCount === n}
              onClick={() => onCountChange(n)}
            >
              {n} 組
            </button>
          ))}
        </div>
      </div>
      <div className="ticket-result">
        {switchable && (
          <SetSwitcher
            count={sets.length}
            activeIndex={index}
            onChange={setIndex}
            tabIdPrefix={id + '-set-tab'}
            panelId={id + '-set-panel'}
          />
        )}
        <div
          className="ticket-balls"
          id={id + '-set-panel'}
          role={switchable ? 'tabpanel' : undefined}
          aria-labelledby={switchable ? id + '-set-tab-' + index : undefined}
          aria-hidden={loading || !active}
        >
          {Array.from({ length: zoneA.count + (zoneB?.count ?? 0) }, (_, i) => {
            const second = i >= zoneA.count;
            const value = second ? active?.zoneB?.[i - zoneA.count] : active?.zoneA[i];
            return (
              <span
                key={i}
                className={(second ? 'bonus ' : '') + (value === undefined ? 'empty' : 'drawn')}
              >
                {second && <span className="sr-only">第二區</span>}
                <span
                  ref={(node) => {
                    digits.current[i] = node;
                  }}
                >
                  {value === undefined ? '?' : String(value).padStart(2, '0')}
                </span>
              </span>
            );
          })}
        </div>
        <span role="status" className="sr-only">
          {loading
            ? '選號中'
            : active
              ? name +
                ' ' +
                (switchable ? setCategoryLabel(index) : '') +
                ' ' +
                active.zoneA.join('、') +
                (active.zoneB ? ' 第二區 ' + active.zoneB.join('、') : '')
              : ''}
        </span>
      </div>
      <button className="draw-button" disabled={loading} onClick={() => void draw()}>
        <Icon name="dice" />
        {loading ? '選號中…' : sets.length ? '重新選號' : '立即選號'}
      </button>
      {sets.length > 0 && (
        <div className="ticket-share">
          {poem && (
            <span>
              {poem.level} · {poem.title}
            </span>
          )}
          <ShareButton content={{ gameName: name, sets, fortune: poem }} />
        </div>
      )}
    </article>
  );
}
