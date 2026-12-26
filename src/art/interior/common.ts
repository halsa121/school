import type { RoomLevel } from '../../types';
import * as F from '../furniture';
import { mixHex, roundCorners, type Hex, type Px, type Ramp } from '../px';
import { prop, type RoomArt } from '../rooms';
import * as K from './kit';
import { OAK, cool } from './skin';

export type Interior = (px: Px, w: number, lv: RoomLevel, art: RoomArt, look: string) => void;
const { INK, INK_SOFT, R } = K;
export const FOOT = K.WALL_FOOT;

/** Lấy giá trị của mốc cấp cao nhất đã đạt. */
export function pick<T>(lv: number, steps: readonly (readonly [number, T])[]): T {
  let out = (steps[0] as readonly [number, T])[1];
  for (const [from, v] of steps) if (lv >= from) out = v;
  return out;
}
/** Gỗ đồ đạc theo đời: gỗ cũ sẫm, gỗ thường, gỗ sáng, gỗ ấm cùng tông lam. */
export const timber = (lv: number): Ramp => pick<Ramp>(lv, [[1, R.woodDark], [2, R.wood], [5, R.woodPale], [8, OAK]] as const);
/** Quạt đứng, rồi quạt trần, rồi điều hòa. */
export function air(px: Px, w: number, lv: number, art: RoomArt, at = w - 40, fans: readonly number[] = [w * 0.24, w * 0.76]): void {
  if (lv <= 2) K.standFan(px, art, at, F.FLOOR_LINE + 12, 48); else if (lv <= 5) K.ceilingFans(art, ...fans.map(Math.round)); else cool(px, w, lv);
}
/** Bàn vẽ thành lớp riêng để che được người ngồi sau; `draw` nhận cao độ mặt bàn. */
export function desk(art: RoomArt, x: number, b: number, w: number, ramp: Ramp, draw: (p: Px, top: number) => void, o: { h?: number; d?: number; solid?: boolean; tall?: number; baseline?: number } = {}): void {
  const h = o.h ?? 21, d = o.d ?? 10, tall = o.tall ?? 30;
  prop(art, x - 6, b - h - d - tall, w + 16, h + d + tall + 6, o.baseline ?? b - 2, (p) => { if (o.solid) F.block(p, x, b, w, h, d, ramp, 3); else F.table(p, x, b, w, h, d, ramp, 0); draw(p, b - h - 1); });
}
/** Khăn trải mặt bàn, mép trước rủ xuống. */
export function cloth(p: Px, x: number, top: number, w: number, d: number, c: Hex, drop = 6): void {
  const low = mixHex(c, INK, 0.16);
  p.poly(roundCorners([[x + 0.5, top + 1], [x + 1.5, top - d + 1], [x + w - 1.5, top - d + 1], [x + w - 0.5, top + 1]], 1), mixHex(c, 0xffffff, 0.22));
  p.slab(x, top, w, drop + 2, 0, (i, j) => { const e = drop + top - 1 + Math.abs(Math.sin(((i - x) / 7) * Math.PI)) * 1.6; return j > e ? null : j > e - 0.8 ? low : c; }, undefined, 1, true);
}
/** Ghế xoay nhìn nghiêng; `mesh` là ghế công thái học lưng lưới có tựa đầu. */
export function swivel(p: Px, x: number, base: number, dir: 1 | -1, ramp: Ramp, mesh = false): void {
  const X = (v: number, w: number) => (dir === 1 ? x + v : x - v - w), up = mixHex(ramp[0] as Hex, 0xffffff, 0.25);
  F.shadow(p, x, base, 9, 2.6);
  p.part(INK, (q) => { q.slab(x - 7, base - 2.6, 14, 2.4, 1.1, 0x5c5560); q.slab(x - 0.9, base - 11, 2, 9, 0.9, 0x8d97a0); });
  p.part(INK, (q) => { q.slab(X(-10, 4), base - (mesh ? 37 : 33), 4, mesh ? 24 : 19, 1.9, (_, j) => (mesh && j > base - 30 && Math.floor(j) % 2 === 0 ? mixHex(ramp[1] as Hex, 0xffffff, 0.35) : (ramp[1] as Hex))); if (mesh) q.slab(X(-10.5, 4.6), base - 43, 4.6, 5, 2, ramp[0] as Hex); });
  p.part(INK, (q) => q.slab(X(-9, 18), base - 14.5, 18, 4, 1.9, (_, j) => (j < base - 13 ? up : (ramp[1] as Hex)), undefined, 1, true));
}
/** Ghế cho người ngồi nghiêng, đổi kiểu theo cấp phòng. */
export function sideChair(art: RoomArt, x: number, b: number, dir: 1 | -1, kind: 'go' | 'dem' | 'xoay' | 'luoi' | 'nhua', ramp: Ramp): void {
  if (kind === 'xoay' || kind === 'luoi') prop(art, x - 15, b - 46, 30, 52, b - 4.5, (p) => swivel(p, x, b, dir, ramp, kind === 'luoi'));
  else K.sideSeat(art, x, b, dir, kind, ramp);
}
/** Tấm vách lửng ngăn bàn. */
export const divider = (p: Px, x: number, b: number, w: number, h: number, c: Hex): void => { p.part(INK_SOFT, (q) => q.slab(x, b - h, w, h, 1.6, (_, j) => (j < b - h + 1.6 ? 0xfffaf0 : c), undefined, 1, true)); };
/** Thời khóa biểu tổng: hàng tiêu đề và lưới ô màu. */
export function timetable(px: Px, x: number, y: number, w: number, h: number, head: Hex = 0x3d7eb8, rim: Ramp = R.wood): void {
  px.tintRect(x + 1, y + 2, w + 1, h + 1, 0x4a3350, 0.14); px.part(INK_SOFT, (p) => p.slab(x, y, w, h, 1.6, K.lid(rim[1] as Hex, y), undefined, 1, true)); px.slab(x + 1.8, y + 1.8, w - 3.6, h - 3.6, 0.8, 0xfffdf6); px.rect(x + 1.8, y + 1.8, w - 3.6, 4, head);
  const cols = Math.floor((w - 8) / 6.5), rows = Math.floor((h - 9) / 4.2), dx = (w - 7) / cols, dy = (h - 9) / rows, tints: Hex[] = [0xf6b3bd, 0xbfe3f0, 0xcfe8a8, 0xfbe08a, 0xd9c7ea, 0xffffff];
  for (let r = 0; r < rows; r++) { px.rect(x + 2.6, y + 7 + r * dy, 1.2, dy - 1.4, 0xb9aeb4); for (let c = 0; c < cols; c++) px.rect(x + 5 + c * dx, y + 7 + r * dy, dx - 1.2, dy - 1.2, tints[(r * 5 + c * 3 + (r >> 1)) % 6] as Hex); }
}
/** Chậu cây nhỏ trên bậu cửa sổ vách phải. */
export function sill(px: Px, w: number, n = 3, pot: Ramp = R.brick, seed = 3): void { for (const [i, u] of [0.24, 0.48, 0.74].slice(0, n).entries()) { const [x, y] = F.wallPoint(w, 'right', u, 30); F.plant(px, Math.round(x) - 1, Math.round(y) + 1, 0.34 + u * 0.1, pot, seed + i); } }
/** Máy pha cà phê. */
export function coffee(px: Px, x: number, b: number): void { px.part(INK, (p) => { p.slab(x, b - 15, 14, 15, 2, (_, j) => (j < b - 13.6 ? 0x9aa7b2 : 0x4a5560), undefined, 1, true); }); px.slab(x + 2.5, b - 7.5, 9, 6, 1, 0x2f3a44); K.chip(px, x + 5, b - 5, 4, 4, 0xffffff, 1); px.slab(x + 2.5, b - 12.5, 4, 2.2, 0.8, 0x7fe08e); px.slab(x + 9, b - 12.5, 2.4, 2.4, 1, 0xd43b34); }
/** Thảm trải sàn trơn, viền sáng. */
export function rug(px: Px, cx: number, y0: number, y1: number, half: number, c: Hex, edge: Hex): void { const k = 1 + (y1 - y0) / 190; px.poly(roundCorners([[cx - half, y0], [cx + half, y0], [cx + half * k, y1], [cx - half * k, y1]], 3), mixHex(c, INK, 0.35)); px.poly(roundCorners([[cx - half + 0.7, y0 + 0.6], [cx + half - 0.7, y0 + 0.6], [cx + half * k - 0.8, y1 - 0.8], [cx - half * k + 0.8, y1 - 0.8]], 2.6), edge); px.poly(roundCorners([[cx - half + 3.5, y0 + 2.4], [cx + half - 3.5, y0 + 2.4], [cx + half * k - 4, y1 - 2.8], [cx - half * k + 4, y1 - 2.8]], 2), c); }
/** Cặp chậu cây và cây lọc khí của phòng cấp cao. */
export function greens(px: Px, w: number, lv: number, from = 7, both = true): void { if (lv < from) return; const pot = lv === 10 ? R.gold : R.white; F.plant(px, w - 12, F.FLOOR_LINE + 34, 0.95, pot, 4); if (both && lv >= from + 1) F.plant(px, 14, F.FLOOR_LINE + 40, 0.9, pot, 6); }
/** Thép xanh than của các cấp cao. */
export const PAL_NAVY = [0x4a6c94, 0x34557c, 0x274263, 0x1d3350, 0x16283f] as const satisfies Ramp;
export { INK, INK_SOFT, K, F, R, OAK };
