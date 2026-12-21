import { setCategoryLabel } from '../constants';
import type { LotteryShare, ShareContent } from './share';

interface Row {
  label: string;
  values: number[];
  second?: number;
}

export function numberPages(content: LotteryShare) {
  const rows: Row[] = [];
  content.sets.forEach((set, index) => {
    const group = content.sets.length > 1 ? setCategoryLabel(index) : '';
    const width = set.zoneA.reduce((n, value) => Math.max(n, String(value).length), 2);
    const columns = width <= 3 ? 6 : width <= 6 ? 4 : 2;
    for (let start = 0; start < set.zoneA.length; start += columns) {
      rows.push({
        label: group,
        values: set.zoneA.slice(start, start + columns),
        second: set.zoneB?.[0],
      });
    }
  });
  const perPage = 6;
  const pages: Row[][] = [];
  for (let i = 0; i < rows.length; i += perPage) pages.push(rows.slice(i, i + perPage));
  return pages;
}

const gold = '#ffdb8c';
const cream = '#fff4d5';
const ink = '#671914';
type Ctx = CanvasRenderingContext2D;

function text(
  ctx: Ctx,
  value: string,
  x: number,
  y: number,
  size: number,
  color = cream,
  maxWidth = 880,
) {
  ctx.fillStyle = color;
  ctx.font = 'bold ' + size + 'px "Noto Serif TC","Songti TC","PMingLiU",serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y, maxWidth);
}

function circle(ctx: Ctx, x: number, y: number, r: number, color: string) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function backdrop(ctx: Ctx) {
  const gradient = ctx.createRadialGradient(540, 360, 10, 540, 470, 1000);
  gradient.addColorStop(0, '#b52423');
  gradient.addColorStop(0.68, '#740f18');
  gradient.addColorStop(1, '#380812');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.strokeStyle = '#ffcf762a';
  ctx.lineWidth = 3;
  for (let row = 0; row < 5; row++) {
    for (let x = (row % 2) * 72; x < 1200; x += 144) {
      const y = 1200 + row * 50;
      circle(ctx, x, y, 72, '#5f0d18');
      for (let r = 12; r <= 72; r += 12) {
        ctx.beginPath();
        ctx.arc(x, y, r, Math.PI, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
  ctx.strokeStyle = gold;
  ctx.lineWidth = 4;
  ctx.strokeRect(35, 35, 1010, 1280);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(49, 49, 982, 1252);
  for (const x of [49, 1031])
    for (const y of [49, 1301]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(x === 49 ? 1 : -1, y === 49 ? 1 : -1);
      ctx.lineWidth = 4;
      ctx.strokeRect(0, 0, 46, 46);
      ctx.strokeRect(22, 22, 48, 48);
      ctx.restore();
    }
  for (const x of [255, 825]) {
    ctx.fillStyle = gold;
    ctx.fillRect(x - 75, 131, 150, 2);
    for (const tip of [-75, 75]) {
      ctx.save();
      ctx.translate(x + tip, 132);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-6, -6, 12, 12);
      ctx.restore();
    }
  }
  text(ctx, '發 財 靈 籤', 540, 134, 52, gold);
  text(ctx, '僅供娛樂參考，不影響中獎機率', 540, 1234, 32, cream);
}

function renderPoem(ctx: Ctx, { poem, date }: Extract<ShareContent, { poem: unknown }>) {
  text(ctx, date.replaceAll('-', '  /  '), 540, 213, 35);
  const paper = ctx.createLinearGradient(120, 0, 960, 0);
  paper.addColorStop(0, '#efd29c');
  paper.addColorStop(0.5, '#fff4d6');
  paper.addColorStop(1, '#efd29c');
  ctx.fillStyle = paper;
  ctx.fillRect(126, 349, 828, 762);
  ctx.strokeStyle = '#b88a49';
  ctx.lineWidth = 3;
  ctx.strokeRect(140, 363, 800, 734);
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    circle(ctx, 540 + 86 * Math.cos(a), 349 + 86 * Math.sin(a), 17, gold);
  }
  circle(ctx, 540, 349, 95, '#a41b1c');
  circle(ctx, 540, 349, 84, gold);
  circle(ctx, 540, 349, 81, '#a41b1c');
  text(ctx, poem.level, 540, 351, 60, cream, 148);
  text(ctx, poem.title.split('').join(' '), 540, 528, 78, ink);
  ctx.fillStyle = '#bb864c';
  ctx.fillRect(340, 597, 400, 3);
  poem.poem.forEach((line, i) =>
    text(ctx, line.split('').join(' '), 540, 674 + 82 * i, 54, '#48211b', 730),
  );
  text(ctx, poem.blessing, 540, 1035, 42, '#a42120', 740);
}

function renderNumbers(ctx: Ctx, content: LotteryShare, rows: Row[], page: number, total: number) {
  text(ctx, content.gameName, 540, 269, 90);
  const twoZones = rows.some((row) => row.second !== undefined);
  const subtitle =
    total > 1 ? '第 ' + (page + 1) + ' / ' + total + ' 張' : content.sets.length + ' 組好運號碼';
  text(ctx, subtitle + (twoZones ? '   ·   金色為第二區' : ''), 540, 371, 38, gold);
  const spacing = Math.min(144, 590 / rows.length);
  rows.forEach(({ label, values, second }, index) => {
    const y = 716 + (index - (rows.length - 1) / 2) * spacing;
    const left = label ? 210 : 90;
    const numbers = second === undefined ? values : [...values, second];
    const step = Math.min(146, (990 - left) / numbers.length);
    if (label) text(ctx, label, 142, y, 39, cream, 116);
    numbers.forEach((value, i) => {
      const x = (left + 990) / 2 + (i - (numbers.length - 1) / 2) * step;
      const r = Math.min(spacing * 0.43, step * 0.45, 65);
      const digits = String(value).padStart(2, '0');
      const width = Math.min(step - 8, Math.max(r * 2, digits.length * 24 + 26));
      ctx.fillStyle = i === values.length ? '#ffc348' : cream;
      ctx.beginPath();
      ctx.roundRect(x - width / 2, y - r, width, 2 * r, r);
      ctx.fill();
      text(ctx, digits, x, y + 2, Math.min(58, r * 1.32), ink, width - 12);
    });
  });
  text(
    ctx,
    content.fortune ? content.fortune.level + '  ·  ' + content.fortune.title : '祝你平安順心',
    540,
    1095,
    49,
    gold,
  );
}

export async function createShareCard(content: ShareContent, page: number, pages: Row[][]) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  backdrop(ctx);
  if ('poem' in content) renderPoem(ctx, content);
  else renderNumbers(ctx, content, pages[page], page, pages.length);
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (data) => (data ? resolve(data) : reject(new Error('PNG unavailable'))),
      'image/png',
    ),
  );
  const name = 'poem' in content ? 'poem-' + content.date : 'numbers-' + (page + 1);
  return new File([blob], 'caishen-' + name + '.png', { type: 'image/png' });
}
