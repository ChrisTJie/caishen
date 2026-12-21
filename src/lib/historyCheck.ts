import { LOTTERY_GAMES } from '../constants';
import type { HistoryItem } from '../types';
import { checkInput, checkTicket } from './checkDraw';
import { historyDate } from './history';

interface Filters {
  name: string;
  date: string;
  favorites: boolean;
  scope: string;
}

export function historyCheck(
  history: HistoryItem[],
  filters: Filters,
  main: string,
  extra: string,
) {
  const { name, date, favorites, scope } = filters;
  const game = Object.values(LOTTERY_GAMES).find((g) => g.name === name);
  const records = history.filter((item) => !name || item.gameName === name);
  // Keep choices stable when the user narrows the date or favorites filter.
  const periods = [
    ...new Set(records.flatMap((item) => (item.drawPeriod ? [item.drawPeriod] : []))),
  ];
  const unassigned = records.filter((item) => !item.drawPeriod);
  const single = unassigned.find((item) => scope === 'single:' + item.id);
  const visible = records.filter(
    (item) =>
      (!date || historyDate(item.timestamp) === date) &&
      (!favorites || item.favorite) &&
      (!scope ||
        (scope === 'unassigned'
          ? !item.drawPeriod
          : single
            ? item === single
            : item.drawPeriod === scope)),
  );
  const ready = !!game && visible.length > 0 && (!!single || periods.includes(scope));
  const { draw, error } = ready && game ? checkInput(game, main, extra) : {};
  let checkedRecords = 0;
  let checkedSets = 0;
  let invalidSets = 0;
  const rows = visible.map((item) => {
    const results = draw && item.sets.map((set) => checkTicket(set, draw));
    if (results) {
      const count = results.filter(Boolean).length;
      if (count) checkedRecords++;
      checkedSets += count;
      invalidSets += results.length - count;
    }
    return { item, results };
  });
  return {
    game,
    periods,
    unassigned,
    single,
    ready,
    draw,
    error,
    rows,
    checkedRecords,
    checkedSets,
    invalidSets,
  };
}
