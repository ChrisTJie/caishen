import { afterEach, describe, it, expect, vi } from 'vitest';
import {
  defaults,
  parsePreferences,
  loadPreferences,
  savePreferences,
  orderedGames,
  type Preferences,
} from './preferences';

describe('local preferences', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('starts muted with a single set and no favorites', () => {
    expect(parsePreferences(null)).toEqual({
      favorites: [],
      count: 1,
      music: false,
      effects: false,
    });
    for (const raw of ['{', 'null', 'false', '[]']) expect(parsePreferences(raw)).toEqual(defaults);
  });

  it('validates fields independently and removes stale and duplicate ids', () => {
    expect(
      parsePreferences(
        JSON.stringify({
          favorites: ['539', 'bad', 42, '539', 'bigLotto'],
          count: 2,
          music: 'true',
          effects: true,
        }),
      ),
    ).toEqual({ ...defaults, favorites: ['539', 'bigLotto'], effects: true });
  });

  it('pins in selection order without changing the original order', () => {
    expect(orderedGames(['539', 'powerLottery']).map((g) => g.id)).toEqual([
      '539',
      'powerLottery',
      'bigLotto',
    ]);
    expect(orderedGames(['powerLottery']).map((g) => g.id)).toEqual([
      'powerLottery',
      'bigLotto',
      '539',
    ]);
    expect(orderedGames([]).map((g) => g.id)).toEqual(['bigLotto', 'powerLottery', '539']);
  });

  it('round trips every preference without replacing other data', () => {
    const data = new Map([['lottery_history', 'existing']]);
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => data.get(key),
        setItem: (key: string, value: string) => data.set(key, value),
      },
    });
    const next: Preferences = { favorites: ['539'], count: 5, music: true, effects: false };
    expect(savePreferences(next)).toBe(true);
    expect(loadPreferences()).toEqual(next);
    expect(savePreferences(defaults)).toBe(true);
    expect(loadPreferences()).toEqual(defaults);
    expect(data.get('lottery_history')).toBe('existing');
  });

  it('handles unavailable storage', () => {
    vi.stubGlobal('window', {
      get localStorage() {
        throw new Error('blocked');
      },
    });
    expect(loadPreferences()).toEqual(defaults);
    expect(savePreferences(defaults)).toBe(false);
  });
});
