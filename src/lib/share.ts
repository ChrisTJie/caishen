import { setCategoryLabel } from '../constants';
import type { FortunePoem, NumberSet } from '../types';

export type ShareOutcome = 'shared' | 'copied' | 'cancelled' | 'failed';

export interface LotteryShare {
  gameName: string;
  sets: NumberSet[];
  fortune?: { title: string; level: string } | null;
}

export type ShareContent = LotteryShare | { poem: FortunePoem; date: string };

export function formatShareText(options: ShareContent): string {
  if ('poem' in options) {
    const { poem, date } = options;
    return [
      '【發財靈籤】' + date,
      poem.level + ' · ' + poem.title,
      ...poem.poem,
      poem.blessing,
      '僅供娛樂參考。',
    ].join('\n');
  }
  const lines = [`【發財靈籤】我在 ${options.gameName} 抽到了發財號碼：`];
  options.sets.forEach((set, index) => {
    const prefix = options.sets.length > 1 ? `${setCategoryLabel(index)}：` : '';
    const zoneA = `${prefix}A區：${set.zoneA.join(', ')}`;
    lines.push(
      set.zoneB && set.zoneB.length > 0 ? `${zoneA}  B區：${set.zoneB.join(', ')}` : zoneA,
    );
  });
  if (options.fortune) {
    lines.push(`靈籤：${options.fortune.title}（${options.fortune.level}）`);
  }
  lines.push('祝大家財源廣進！僅供娛樂參考。');
  return lines.join('\n');
}

export function lineShareUrl(text: string) {
  return 'https://line.me/R/share?text=' + encodeURIComponent(text);
}

export function supportsImageShare(file: File) {
  try {
    return (
      typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] }) === true
    );
  } catch {
    return false;
  }
}

export async function shareImage(file: File): Promise<ShareOutcome> {
  try {
    await navigator.share({ files: [file] });
    return 'shared';
  } catch (error) {
    return error instanceof DOMException && error.name === 'AbortError' ? 'cancelled' : 'failed';
  }
}

export async function shareLotteryResult(text: string, title = '發財靈籤'): Promise<ShareOutcome> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title,
        text,
        url: typeof window !== 'undefined' ? window.location.href : undefined,
      });
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return 'cancelled';
      }
    }
  }

  try {
    await navigator.clipboard.writeText(text);
    return 'copied';
  } catch {
    return 'failed';
  }
}
