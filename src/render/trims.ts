import type { Decor } from '../data/festivals';
import { BUNTING } from '../data/festivals';
import { EDGE, FLOOR_STRIDE, WALKWAY, WORLD, frameRight, frameTop, type Slot } from '../engine/worldLayout';
import * as Art from '../art/scenery';
import type { SchoolState } from '../types';
import { heightOf, stamp, widthOf } from './assets';
import { decorBox, festSprite, festStep, toolStep } from './festive';
import type { Glow } from './nightLight';

type Ctx = CanvasRenderingContext2D;
type Rect = { x: number; y: number; w: number; h: number };
type Seen = (r: Rect) => boolean;

/** Đồ treo ở đầu cột giữa các phòng, ngay dưới mép sàn, chừa biển phòng và cửa. */
export function hangTrims(ctx: Ctx, items: readonly Decor[], slots: readonly Slot[], seen: Seen, local: (x: number) => number, glows: Glow[]): void {
  for (const d of items) if (d.at === 'cot') {
    const posts = new Map<string, { x: number; y: number }>();
    for (const { rect: r } of slots) for (const x of [r.x - 4, r.x + r.w + 5]) posts.set(`${x}:${r.y}`, { x, y: r.y });
    for (const p of posts.values()) {
      const picture = festSprite(d.art, local(p.x)), box = decorBox(picture, { x: p.x + d.x, base: p.y + d.base });
      if (!seen({ ...box, w: widthOf(picture), h: heightOf(picture) })) continue;
      stamp(ctx, picture, box.x, box.y);
      if (d.glow) glows.push({ id: `treo_${p.x}_${p.y}`, x: p.x, y: p.y + 14, rx: 34 });
    }
  }
}

/** Đồ gắn dọc lan can từ tầng 2 trở lên, chỉ phủ phần thanh lan can. */
export function railTrims(ctx: Ctx, items: readonly Decor[], state: SchoolState, seen: Seen, time: number): void {
  const from = WORLD.corridorX - 20, end = frameRight(state.grounds) + 14;
  for (const d of items) if (d.at === 'lan_can') for (let f = 2; f <= state.grounds.floors; f++) {
    const top = WORLD.baseY - (f - 1) * FLOOR_STRIDE + WALKWAY - Art.RAIL_H + 2, picture = festSprite(d.art, time), w = widthOf(picture), h = heightOf(picture), y = d.art === 'kim_tuyen' ? top - 2 : top + Art.RAIL_H + EDGE - 5 - h;
    for (let x = from; x < end - 8; x += d.x) {
      const wide = Math.min(w, end - x);
      if (!seen({ x: x - 2, y, w, h })) continue;
      if (d.art !== 'kim_tuyen') { stamp(ctx, picture, x - 2, y); continue; }
      ctx.save(); ctx.beginPath(); ctx.rect(x, y, wide, h); ctx.clip(); stamp(ctx, picture, x, y); ctx.restore();
    }
  }
}

/** Đồ trong lớp hoặc phòng câu lạc bộ; `x` âm đo từ vách phải. */
export function roomTrims(ctx: Ctx, items: readonly Decor[], room: { type: string; classId?: string | null; club?: string | null }, rect: Rect, time: number): boolean {
  let board = false;
  const place = room.type === 'phong_hoc' && room.classId ? 'lop' : room.type === 'phong_clb' && room.club ? 'clb' : null;
  if (place) for (const d of items) if (d.at === place && (!d.club || d.club === room.club)) {
    const picture = festSprite(d.art, time), box = decorBox(picture, { x: rect.x + (d.x < 0 ? rect.w + d.x : d.x), base: rect.y + d.base });
    stamp(ctx, picture, box.x, box.y);
    if (d.art.startsWith('tranh_bang')) board = true;
  }
  return board;
}

/** Dây cờ đuôi nheo chéo từ lan can tầng 3 (hoặc mái, nếu trường mới hai tầng) xuống thân cây đa. */
export function slantBunting(ctx: Ctx, state: SchoolState, d: Decor, time: number, blow: number): void {
  const { floors } = state.grounds, y0 = floors >= 3 ? WORLD.baseY - 2 * FLOOR_STRIDE + WALKWAY - Art.RAIL_H + 6 : frameTop(state.grounds) - Art.PARAPET - 8, x0 = WORLD.corridorX - 14, n = 20;
  const at = (t: number): [number, number] => [Math.round(x0 + (d.x - x0) * t), Math.round(y0 + (d.base - y0) * t + Math.sin(t * Math.PI) * 26)];
  ctx.fillStyle = '#6a5a52';
  for (let i = 0; i < n * 14; i++) { const [x, y] = at(i / (n * 14)); ctx.fillRect(x, y, 1, 1); }
  for (let i = 1; i < n; i++) { const [x, y] = at(i / n), sway = Math.round(Math.sin(time * 2.4 + i * 0.8) * (0.4 + blow * 2)); stamp(ctx, festStep(BUNTING, i % 8), x - 5 + sway, y); }
}
export const isBunting = (d: Decor): boolean => d.art === BUNTING;

/** Năm chùm bóng thả lần lượt sau lời khai giảng, bay chéo theo gió rồi khuất trên trời. */
export function balloonRelease(ctx: Ctx, t: number, blow: number): void {
  for (let k = 0; k < 6; k++) {
    const own = t - k * 0.55;
    if (own < 0) continue;
    const rise = own * 34 + own * own * 7, x = 300 + k * 74 + Math.sin(own * 1.3 + k) * 5 + own * own * (1.2 + blow * 5);
    stamp(ctx, toolStep('bong_bay', Math.min(7, 3 + Math.floor(own * 1.4))), Math.round(x - 30), Math.round(470 + (k % 3) * 26 - rise - 150));
  }
}

const BULBS = ['#ffe08a', '#f28b7d', '#8fd0f0', '#f6c4d8'] as const;
/** Đèn nháy trên cây thông: điểm sáng nhỏ xếp theo tán, vẽ sau lớp đêm nên vẫn sáng. */
export function treeLights(ctx: Ctx, x: number, base: number, time: number): void {
  for (let i = 0; i < 16; i++) {
    const drop = 12 + i * 3.4, half = 3 + (drop - 12) * 0.36, side = ((i * 7) % 11) / 5 - 1, on = (Math.floor(time * 1.6 + i * 0.37) + i) % 4 !== 0;
    const px = Math.round(x + side * half), py = Math.round(base - 84 + drop);
    ctx.fillStyle = BULBS[i % BULBS.length] ?? BULBS[0];
    if (on) { ctx.save(); ctx.globalAlpha *= 0.3; ctx.fillRect(px - 1, py, 4, 2); ctx.fillRect(px, py - 1, 2, 4); ctx.restore(); ctx.fillRect(px, py, 2, 2); } else ctx.fillRect(px, py, 1, 1);
  }
}
