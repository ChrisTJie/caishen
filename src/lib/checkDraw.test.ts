import { describe, it, expect } from 'vitest';
import { LOTTERY_GAMES } from '../constants';
import { checkInput, checkTicket } from './checkDraw';

const { bigLotto, powerLottery, daily539 } = LOTTERY_GAMES;
const main = '01 02 03 04 05 06';
describe('manual check', () => {
  it.each([
    [bigLotto, main, '6'],
    [bigLotto, main, '50'],
    [bigLotto, main, ''],
    [bigLotto, '1 2 3 4 5 5', '7'],
    [bigLotto, '1 2 3 4 5 50', '7'],
    [powerLottery, main, '9'],
    [powerLottery, main, '1 2'],
    [powerLottery, '1 2 3 4 5 39', '1'],
    [daily539, '1 2 3 4 5x', ''],
    [daily539, '1 2 3 4 -5', ''],
    [daily539, '1 2 3 4 0', ''],
    [daily539, '1 2 3 4', ''],
    [daily539, main, ''],
  ])('rejects invalid numbers %#', (game, input, extra) => {
    const state = checkInput(game, input, extra);
    expect(state.error).toBeTruthy();
    expect(state.draw).toBeUndefined();
  });
  it('accepts full width digits, Chinese separators and independent zones', () => {
    expect(checkInput(powerLottery, '０１、2，03 04,05 38', '01').draw?.main).toEqual([
      1, 2, 3, 4, 5, 38,
    ]);
  });
  it('does not award incomplete or duplicate tickets', () => {
    const draw = checkInput(powerLottery, main, '1').draw!;
    expect(checkTicket({ zoneA: [1, 2, 3, 4, 5, 6] }, draw)).toBeNull();
    expect(checkTicket({ zoneA: [1, 1, 1, 1, 1, 1], zoneB: [1] }, draw)).toBeNull();
  });
  for (const [game, regular, bonus] of [
    [bigLotto, '未中獎 未中獎 未中獎 普獎 伍獎 參獎 頭獎', '未中獎 未中獎 柒獎 陸獎 肆獎 貳獎'],
    [
      powerLottery,
      '未中獎 未中獎 未中獎 玖獎 陸獎 肆獎 貳獎',
      '未中獎 普獎 捌獎 柒獎 伍獎 參獎 頭獎',
    ],
    [daily539, '未中獎 未中獎 肆獎 參獎 貳獎 頭獎', ''],
  ] as const) {
    [regular, bonus].forEach((tiers, hitExtra) => {
      if (!tiers) return;
      tiers.split(' ').forEach((expected, hits) => {
        it(game.name + ' ' + hits + '+' + hitExtra + ' ' + expected, () => {
          const draw = checkInput(
            game,
            game === daily539 ? '1 2 3 4 5' : main,
            game === daily539 ? '' : '7',
          ).draw!;
          const zoneA = Array.from({ length: game.zoneA.count }, (_, i) =>
            i < hits ? i + 1 : i + 10,
          );
          if (game === bigLotto && hitExtra) zoneA[5] = 7;
          const zoneB = game === powerLottery ? [hitExtra ? 7 : 1] : undefined;
          expect(checkTicket({ zoneA, zoneB }, draw)?.prize).toBe(expected);
        });
      });
    });
  }
});
