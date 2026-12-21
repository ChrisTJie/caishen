import { LOTTERY_GAMES, DEFAULT_SET_COUNTS } from '../constants';
import type { LotteryType } from '../types';

export type SetCount = (typeof DEFAULT_SET_COUNTS)[number];
export interface Preferences {
  favorites: LotteryType[];
  count: SetCount;
  music: boolean;
  effects: boolean;
}

export const PREFERENCES_KEY = 'caishen_preferences_v1';
export const defaults: Preferences = { favorites: [], count: 1, music: false, effects: false };
const games = Object.values(LOTTERY_GAMES);

export function parsePreferences(raw: string | null): Preferences {
  if (!raw) return defaults;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object') return defaults;
    const data = value as Partial<Preferences>;
    const favorites = Array.isArray(data.favorites)
      ? [...new Set(data.favorites.filter((id) => games.some((game) => game.id === id)))]
      : [];
    return {
      favorites,
      count: data.count === 5 ? 5 : 1,
      music: data.music === true,
      effects: data.effects === true,
    };
  } catch {
    return defaults;
  }
}

export function loadPreferences() {
  try {
    return parsePreferences(window.localStorage.getItem(PREFERENCES_KEY));
  } catch {
    return defaults;
  }
}

export function savePreferences(value: Preferences) {
  try {
    window.localStorage.setItem(PREFERENCES_KEY, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function orderedGames(favorites: LotteryType[]) {
  const rank = (id: LotteryType) =>
    favorites.includes(id) ? favorites.indexOf(id) : favorites.length;
  return [...games].sort((a, b) => rank(a.id) - rank(b.id));
}
