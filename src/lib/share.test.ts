import { afterEach, describe, expect, it, vi } from 'vitest';
import { POEMS } from '../constants';
import { formatShareText, lineShareUrl, supportsImageShare, shareImage } from './share';
import { numberPages } from './shareCard';

describe('formatShareText', () => {
  it('includes fortune and multiple sets', () => {
    const text = formatShareText({
      gameName: '大樂透',
      sets: [{ zoneA: [1, 2, 3, 4, 5, 6] }, { zoneA: [7, 8, 9, 10, 11, 12] }],
      fortune: { title: '金馬奔騰', level: '大吉' },
    });
    expect(text).toContain('甲組');
    expect(text).toContain('靈籤：金馬奔騰（大吉）');
    expect(text).toContain('僅供娛樂參考');
  });
});

describe('share cards', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('includes the original date and all poem lines in LINE text', () => {
    const poem = POEMS[1];
    const text = formatShareText({ poem, date: '2026-05-15' });
    expect(text).toContain('2026-05-15');
    expect(text).toContain(poem.poem.join('\n'));
    expect(text).toContain(poem.blessing);
    const url = new URL(lineShareUrl(text + ' & + #'));
    expect(url.origin + url.pathname).toBe('https://line.me/R/share');
    expect(url.searchParams.get('text')).toBe(text + ' & + #');
  });

  it('keeps all five sets with independent second zones', () => {
    const sets = Array.from({ length: 5 }, (_, i) => ({
      zoneA: [1, 2, 3, 4, 5, 6],
      zoneB: [i + 1],
    }));
    const pages = numberPages({ gameName: '威力彩', sets });
    expect(pages).toHaveLength(1);
    expect(pages[0].map((r) => r.label)).toEqual(['甲組', '乙組', '丙組', '丁組', '戊組']);
    expect(pages[0].map((r) => r.second)).toEqual([1, 2, 3, 4, 5]);
    expect(formatShareText({ gameName: '威力彩', sets })).toContain('B區：5');
  });

  it('paginates large custom sets without dropping values', () => {
    const zoneA = Array.from({ length: 99 }, (_, i) => i - 40);
    const pages = numberPages({ gameName: '自定義選號', sets: [{ zoneA }] });
    expect(pages).toHaveLength(3);
    expect(pages.flatMap((page) => page.flatMap((row) => row.values))).toEqual(zoneA);
  });

  it('handles unavailable or denied file sharing', () => {
    const file = new File(['test'], 'test.png', { type: 'image/png' });
    vi.stubGlobal('navigator', { share: vi.fn() });
    expect(supportsImageShare(file)).toBe(false);
    vi.stubGlobal('navigator', {
      share: vi.fn(),
      canShare: () => {
        throw new Error('blocked');
      },
    });
    expect(supportsImageShare(file)).toBe(false);
  });

  it('shares just the file and handles cancellation', async () => {
    const file = new File(['test'], 'test.png', { type: 'image/png' });
    const share = vi
      .fn()
      .mockRejectedValueOnce(new DOMException('cancel', 'AbortError'))
      .mockResolvedValueOnce(undefined);
    vi.stubGlobal('navigator', { share, canShare: () => true });
    expect(supportsImageShare(file)).toBe(true);
    expect(await shareImage(file)).toBe('cancelled');
    expect(await shareImage(file)).toBe('shared');
    expect(share).toHaveBeenCalledWith({ files: [file] });
  });
});
