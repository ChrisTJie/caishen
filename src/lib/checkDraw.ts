import type { LotteryConfig, LotteryType, NumberRange, NumberSet } from '../types';
import { countHits } from './lottery';

export type Draw = { game: LotteryConfig; main: number[]; extra?: number };
export type DrawInput = { draw?: Draw; error?: string };

function validate(numbers: number[], range: NumberRange) {
  if (numbers.some((n) => !Number.isInteger(n) || n < range.min || n > range.max))
    return '請輸入 ' + range.min + '–' + range.max + ' 的整數';
  if (new Set(numbers).size !== numbers.length) return '號碼不可重複';
  if (numbers.length !== range.count) return '請輸入 ' + range.count + ' 個號碼';
}

function parse(raw: string) {
  if (!raw.trim()) return [];
  return raw
    .trim()
    .replace(/[０-９]/g, (c) => String(c.charCodeAt(0) - 65296))
    .split(/[\s,，、;；]+/)
    .map((token) => (/^\d{1,2}$/.test(token) ? Number(token) : NaN));
}

export function checkInput(game: LotteryConfig, input: string, extraInput: string): DrawInput {
  if (!input.trim() && !extraInput.trim()) return {};
  const main = parse(input);
  const error = validate(main, game.zoneA);
  if (error) return { error };
  if (game.id === '539') return { draw: { game, main } };
  const extra = parse(extraInput);
  const extraError = validate(extra, game.zoneB ?? { ...game.zoneA, count: 1 });
  if (extraError) return { error: (game.zoneB ? '第二區' : '特別號') + extraError };
  if (!game.zoneB && main.includes(extra[0])) return { error: '特別號不可與一般號碼重複' };
  return { draw: { game, main, extra: extra[0] } };
}

// Index by the number of main matches, then by whether the extra number matched.
const prizes: Record<LotteryType, Record<number, [string | null, string?]>> = {
  bigLotto: {
    6: ['頭獎'],
    5: ['參獎', '貳獎'],
    4: ['伍獎', '肆獎'],
    3: ['普獎', '陸獎'],
    2: [null, '柒獎'],
  },
  powerLottery: {
    6: ['貳獎', '頭獎'],
    5: ['肆獎', '參獎'],
    4: ['陸獎', '伍獎'],
    3: ['玖獎', '柒獎'],
    2: [null, '捌獎'],
    1: [null, '普獎'],
  },
  '539': { 5: ['頭獎'], 4: ['貳獎'], 3: ['參獎'], 2: ['肆獎'] },
};

export function checkTicket(set: NumberSet, { game, main, extra }: Draw) {
  if (
    validate(set.zoneA, game.zoneA) ||
    (game.zoneB ? validate(set.zoneB ?? [], game.zoneB) : set.zoneB?.length)
  )
    return null;
  const hits = countHits(set.zoneA, main);
  const bonus =
    extra !== undefined && (game.zoneB ? set.zoneB?.[0] === extra : set.zoneA.includes(extra));
  return { hits, bonus, prize: prizes[game.id][hits]?.[bonus ? 1 : 0] ?? '未中獎' };
}
