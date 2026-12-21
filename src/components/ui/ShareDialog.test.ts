import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { POEMS } from '../../constants';
import { SharePreview } from './ShareDialog';

describe('share preview controls', () => {
  afterEach(() => vi.unstubAllGlobals());
  const image = {
    file: new File(['image'], 'fortune.png', { type: 'image/png' }),
    url: 'blob:test-preview',
  };
  it.each([true, false])('keeps PNG download when file sharing support is %s', (supported) => {
    vi.stubGlobal('navigator', supported ? { share: vi.fn(), canShare: () => true } : {});
    const markup = renderToStaticMarkup(
      createElement(SharePreview, {
        image,
        content: { poem: POEMS[0], date: '2026-12-22' },
      }),
    );
    expect(markup).toContain('download="fortune.png"');
    expect(markup).toContain('href="blob:test-preview"');
    expect(markup).toContain(POEMS[0].title + '籤詩分享圖');
    expect(markup.includes('分享圖片')).toBe(supported);
  });
  it('offers a download for number cards when the browser rejects the file', () => {
    vi.stubGlobal('navigator', { share: vi.fn(), canShare: () => false });
    const markup = renderToStaticMarkup(
      createElement(SharePreview, {
        image,
        content: { gameName: '今彩 539', sets: [{ zoneA: [1, 2, 3, 4, 5] }] },
      }),
    );
    expect(markup).toContain('今彩 539號碼分享圖');
    expect(markup).toContain('下載 PNG');
    expect(markup).not.toContain('分享圖片');
  });
});
