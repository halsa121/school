import type { DormRank } from '../../types';
import { mixHex, type Hex, type Px, type Ramp } from '../px';
import { prop, type Prop, type RoomArt } from '../rooms';
import { F, FOOT, INK, INK_SOFT, K, OAK, PAL_NAVY, R } from './common';
import { skin } from './skin';

/** Phòng của em nam, em nữ, hoặc phòng chưa có ai. */
export type Who = 'nam' | 'nu' | '';
type DormPainter = (px: Px, w: number, art: RoomArt, who: Who) => void;

const BRASS: Hex = 0xd9ae4e;
const COOL: Ramp = [0xabc8da, 0x89adc4, 0x6f94ad, 0x54758d, 0x3d586c], ROSE: Ramp = [0xf4d0d5, 0xe8b5bd, 0xd3979f, 0xaf7680, 0x875863], PLAIN: Ramp = [0xe9e3d0, 0xd8cfb6, 0xc0b596, 0x9b9073, 0x746b54];
/** Màu chăn màn theo phòng nam, phòng nữ. */
export const bedding = (who: Who): Ramp => (who === 'nam' ? COOL : who === 'nu' ? ROSE : PLAIN);
export const WHO_SIGN: Record<Who, string | null> = { nam: '#3d7eb8', nu: '#e29189', '': null };
const up = (c: Hex, k: number): Hex => mixHex(c, 0xfffaf0, k);
const JADE: Ramp = [0x9fc9b8, 0x74a893, 0x568974, 0x3f6a59, 0x2d4e42];

/** Lớp chỉ hiện ban ngày hoặc chỉ hiện sau 22 giờ. */
const layer = (art: RoomArt, when: NonNullable<Prop['when']>, x: number, y: number, w: number, h: number, baseline: number, draw: (p: Px) => void): void => { prop(art, x, y, w, h, baseline, draw); (art.props[art.props.length - 1] as Prop).when = when; };
const pole = (q: Px, x: number, y: number, w: number, h: number, c: Ramp): void => q.slab(x, y, w, h, Math.min(w, h) / 2, (i, j) => ((h > w ? i < x + w * 0.42 : j < y + h * 0.4) ? up(c[0] as Hex, 0.25) : (c[1] as Hex)), undefined, 1, true);

type Bedding = 'coi' | 'nem';
/**
 * Một chỗ nằm: mặt chiếu hoặc nệm, gối đầu bên trái, chăn gấp vuông cuối giường. `y` là chỗ người nằm.
 * Ban đêm chăn trải ra đắp tới ngang ngực, nằm ở lớp trước người.
 */
function berth(p: Px, x: number, y: number, w: number, kind: Bedding, c: Ramp): void {
  p.part(INK_SOFT, (q) => q.slab(x, y - 9, w, 13, 2, kind === 'coi' ? (i, j) => { const u = Math.floor((i - x) / 2.5) + Math.floor((j - y) / 2.5); return j < y - 8 ? 0xe6d9a8 : j > y + 2 ? 0xb39f68 : u % 2 ? 0xd4c38b : 0xcbb87e; } : (_, j) => (j < y - 7.6 ? 0xfffaf0 : j > y + 0.6 ? 0xd9d4cb : 0xf4f0e6), undefined, 1, true));
  if (kind === 'coi') for (const j of [y - 6.5, y + 0.6]) p.rect(x + 1.5, j, w - 3, 0.6, 0xc4694f);
  p.part(INK_SOFT, (q) => q.slab(x + 2, y - 13, 17, 9, 3.4, (i, j) => (j < y - 11 ? 0xfffdf6 : j > y - 6 || i > x + 17 ? up(c[0] as Hex, 0.3) : 0xf6f0e6), undefined, 1, true));
}
const folded = (p: Px, x: number, y: number, c: Ramp): void => { p.part(INK_SOFT, (q) => { q.slab(x, y - 9, 15, 5.4, 1.8, up(c[0] as Hex, 0.2)); q.slab(x - 0.6, y - 5, 16.2, 5.6, 1.8, c[1] as Hex); }); p.rect(x + 1.4, y - 6.4, 12, 0.6, c[2] as Hex); p.rect(x + 1.2, y - 2, 12.6, 0.6, c[2] as Hex); p.rect(x + 6.4, y - 8, 2, 7.4, up(c[0] as Hex, 0.55)); };
/** Chăn đắp: mép gập trắng ngang ngực, bốn nếp mềm, gấu phủ quá thành giường một chút. */
const spread = (p: Px, x: number, y: number, w: number, c: Ramp): void => {
  p.part(INK_SOFT, (q) => q.slab(x, y - 12, w, 17, 4, (i, j) => { const fold = Math.sin((i - x) / 5.4 + (j - y) / 9); return i < x + 5 ? (j < y - 10 ? 0xffffff : 0xf6f0e6) : j > y + 2.4 ? (c[2] as Hex) : j < y - 9.6 ? up(c[0] as Hex, 0.4) : fold > 0.72 ? (c[0] as Hex) : fold < -0.82 ? (c[2] as Hex) : (c[1] as Hex); }, undefined, 1, true));
};
interface Tier { /** Chỗ nằm của tầng trên và tầng dưới. */ x: number; ys: readonly [number, number]; base: number; /** Lớp của người nằm: giường vẽ ngay trước, chăn đắp ngay sau. */ at: number; frame: Ramp; mat: Bedding; w?: number; curtain?: boolean; net?: boolean; /** Dưới gầm: ngăn kéo, tủ liền giá sách, hoặc để trống. */ under?: 'tu' }
/** Giường tầng: hai chỗ nằm khớp người, lan can tầng trên, thang bên phải. */
function bunk(art: RoomArt, t: Tier, c: Ramp): void {
  const w = t.w ?? 62, x = t.x - 50, { base: b, frame, ys: [hi, lo] } = t, f = t.curtain ? hi - 30 : hi - (t.under ? 20 : 22);
  prop(art, x - 5, f - 4, w + 12, b - f + 8, t.at, (p) => {
    F.shadow(p, x + w / 2, b, w / 2 + 4, 3.4);
    for (const lx of [x + 4, x + w - 7]) p.slab(lx, f + 3, 2, b - f - 9, 1, frame[3] as Hex);
    if (t.under) {
      // Tủ quần áo hai cánh và giá sách liền dưới chỗ nằm.
      const top = lo + 9; F.block(p, x + 1, b, 34, b - top, 0, frame, 0);
      for (const d of [3, 18.5]) { p.slab(x + d, top + 3, 14, b - top - 7, 1.6, up(frame[0] as Hex, 0.14), frame[2] as Hex, 0.5); p.slab(x + (d < 9 ? 14 : 20), top + 14, 1.4, 6, 0.7, R.metal[0]); }
      p.part(INK, (q) => q.slab(x + 35, top, 26, b - top, 1.6, frame[1] as Hex)); const n = 2, sh = (b - top - 5) / n; for (let i = 0; i < n; i++) { p.slab(x + 37, top + 2 + i * (sh + 0.6), 22, sh - 0.6, 1, mixHex(frame[3] as Hex, frame[4] as Hex, 0.3)); F.books(p, x + 38, top + 1.4 + sh + i * (sh + 0.6), 20, sh - 3, t.x + i * 5); }
    }
    for (const y of [hi, lo]) { berth(p, x + 2.5, y, w - 5, t.mat, c); p.part(INK, (q) => pole(q, x, y + 3.4, w, 4.4, frame)); if (t.mat === 'nem') p.rect(x + 3, y + 5.6, w - 6, 0.7, frame[2] as Hex); }
    // Lan can chống ngã của tầng trên.
    p.part(INK_SOFT, (q) => { pole(q, x + 1, hi - 6, 21, 1.8, frame); pole(q, x + 10, hi - 6, 1.6, 10, frame); });
    p.part(INK, (q) => { for (const lx of [x - 1, x + w - 2.6]) pole(q, lx, f, 3.6, b - f, frame); });
    if (t.curtain || t.net) p.part(INK_SOFT, (q) => { pole(q, x, f + 1, w, 1.8, frame); if (t.curtain) pole(q, x, hi + 10, w, 1.6, frame); });
    p.part(INK_SOFT, (q) => { const lx = x + w - 13; for (let i = 0; hi + 11 + i * 8 < b - 3; i++) pole(q, lx, hi + 11 + i * 8, 11, 1.6, frame); pole(q, lx - 0.4, hi + 3, 1.8, b - hi - 3, frame); });
  });
  for (const [i, y] of [hi, lo].entries()) {
    const rod = i ? hi + 11 : f + 2, low = y + 5;
    layer(art, 'ngay', x, rod - 1, w + 2, low - rod + 5, t.at + 0.2, (p) => {
      folded(p, x + w - 20, y - 2.4, c);
      if (t.curtain) { F.hangCloth(p, x + 3, rod, 9, low - rod - 2, c, 2); F.hangCloth(p, x + w - 10, rod, 7, low - rod - 2, c, 2); }
      // Màn tuyn vắt gọn lên thanh màn ban ngày.
      if (t.net && !i) { p.part(0xb9b3a8, (q) => { for (const [dx, s] of [[8, 13], [24, 15], [42, 12]] as const) q.slab(x + dx, rod - 1, s, 6.5, 3, (_, j) => (j < rod + 1 ? 0xffffff : 0xf0ede4), undefined, 1, true); }); }
    });
    layer(art, 'dem', x - 1, rod - 1, w + 4, low - rod + 8, t.at + 0.8, (p) => {
      spread(p, x + 27, y, w - 29, c); p.part(INK, (q) => pole(q, x + 20, y + 3.4, w - 21, 4.4, frame));
      if (t.curtain) F.hangCloth(p, x + 32, rod, w - 35, low - rod - 3, c, 5);
      if (t.net && !i) { for (let gx = x + 2; gx < x + w - 1; gx += 3) for (let j = rod + 1; j < y + 3; j += 0.5) p.veil(gx, j, 0xffffff, 0.42); for (let gy = rod + 2; gy < y + 3; gy += 3) for (let gi = x + 2; gi < x + w - 2; gi += 0.5) p.veil(gi, gy, 0xffffff, 0.42); }
    });
  }
}
/** Giường đơn: đầu giường cao, nệm dày, mặt nằm thấy cả chiều sâu. */
function single(art: RoomArt, sx: number, y: number, at: number, b: number, w: number, wood: Ramp, c: Ramp, brass = false): void {
  const x = sx - 52;
  prop(art, x - 6, y - 32, w + 14, b - y + 36, at, (p) => {
    F.shadow(p, x + w / 2, b, w / 2 + 5, 3.6);
    p.part(INK, (q) => { q.slab(x - 4, y - 25, 5, b - y + 25, 2, (i) => (i < x - 2.4 ? up(wood[0] as Hex, 0.3) : (wood[1] as Hex)), undefined, 1, true); q.slab(x - 1, y + 5, w + 1, 9, 2, K.lid(wood[1] as Hex, y + 5), undefined, 1, true); q.slab(x + w - 2, y - 6, 4.6, b - y + 6, 2, (i) => (i < x + w - 0.6 ? up(wood[0] as Hex, 0.3) : (wood[1] as Hex)), undefined, 1, true); });
    p.part(INK_SOFT, (q) => q.slab(x + 1, y - 13, w - 3, 19, 2.6, (_, j) => (j < y - 11.4 ? 0xffffff : j > y + 1.4 ? 0xe2dcd0 : 0xf7f2e8), undefined, 1, true)); p.rect(x + 3, y + 1.2, w - 7, 0.6, 0xcfc6b8);
    p.part(INK_SOFT, (q) => q.slab(x + 3, y - 16, 20, 11, 4, (i, j) => (j < y - 13.6 ? 0xffffff : i > x + 20 || j > y - 7.4 ? up(c[0] as Hex, 0.35) : 0xf8f3ea), undefined, 1, true));
    for (const d of [14, w - 22]) p.slab(x + d, y + 8, 12, 3.6, 1, null, wood[2] as Hex, 0.5);
    if (brass) { p.rect(x + 1, y + 6.4, w - 4, 0.9, BRASS); p.slab(x - 3.4, y - 24, 4, 1.4, 0.6, BRASS); }
  });
  layer(art, 'ngay', x, y - 16, w + 4, 24, at + 0.2, (p) => folded(p, x + w - 23, y - 3, c));
  layer(art, 'dem', x, y - 16, w + 4, 28, at + 0.8, (p) => { spread(p, x + 27, y, w - 29, c); });
}
interface Lamp { /** Đèn học còn bật sau 22 giờ. */ night?: boolean; dir?: 1 | -1; c?: Ramp }
function study(art: RoomArt, x: number, b: number, w: number, wood: Ramp, seed: number, o: Lamp & { drawers?: boolean; shelf?: boolean } = {}): void {
  const top = b - 25, dir = o.dir ?? 1, lx = dir > 0 ? x + 8 : x + w - 8;
  prop(art, x - 6, b - 74, w + 18, 78, b - 3, (p) => {
    F.table(p, x, b, w, 24, 11, wood, 2); if (o.drawers) { p.part(INK_SOFT, (q) => q.slab(x + w - 17, b - 21, 14, 18, 1.4, K.lid(wood[1] as Hex, b - 21))); for (const d of [15, 9]) p.slab(x + w - 12, b - d, 4, 1.2, 0.6, R.metal[0]); }
    if (o.shelf) { p.part(INK, (q) => q.slab(x + 3, top - 40, w - 6, 3, 1.2, K.lid(wood[1] as Hex, top - 40))); F.books(p, x + 6, top - 40, w * 0.55, 11, seed + 3); F.plant(p, x + w - 11, top - 40, 0.3, R.white, seed); }
    K.openBook(p, x + w / 2 - (dir > 0 ? 1 : 12), top - 2); K.pile(p, dir > 0 ? x + w - 15 : x + 4, top - 3, 2 + (seed % 2), [0x7fb2dc, 0xfbd266, 0xf08a74], 11);
    K.deskLamp(p, lx, top - 1, dir, o.c ?? R.steelBlue);
  });
  if (o.night) art.fixtures.push({ kind: 'lamp', x: lx + dir * 6, y: top - 13, fixed: true });
}
const chair = (art: RoomArt, x: number, b: number, dir: 1 | -1, c: Ramp, soft = false): void => K.sideSeat(art, x, b, dir, soft ? 'dem' : 'go', c);
const stool = (art: RoomArt, x: number, b: number, c: Ramp): void => prop(art, x - 11, b - 21, 24, 26, b - 4, (p) => F.stool(p, x, b, c));

/** Giày và quả bóng rổ góc phòng nam; gương nhỏ, dép và gấu bông phòng nữ. */
function corner(px: Px, art: RoomArt, who: Who, x: number, b: number, mirror: readonly [number, number], bear: readonly [number, number, number]): void {
  if (who === '') return;
  if (who === 'nam') {
    const ball = (p: Px, X: number, Y: number): void => { F.ball(p, X, Y, 5.4, 0xe08a45, 0x8a4a28); p.curve([[X - 5, Y], [X, Y + 1], [X + 5, Y]], 0x8a4a28, 0.7); p.curve([[X, Y - 5], [X + 1, Y], [X, Y + 5]], 0x8a4a28, 0.7); };
    prop(art, x - 12, b - 16, 42, 20, b - 2, (p) => { ball(p, x, b - 6); for (const [i, c] of ([0xf0f3f5, 0x3d7eb8] as const).entries()) p.part(INK, (q) => { q.slab(x + 9 + i * 9, b - 5 - (i % 2), 8, 4.6, 2, c); q.slab(x + 9 + i * 9, b - 2 - (i % 2), 8.6, 1.6, 0.8, 0xffffff); }); });
    K.frame(px, mirror[0], mirror[1], 15, 19, 'chu', R.navy, 4);
  } else {
    F.mirror(px, mirror[0], mirror[1], 13, 18, 0xe29189); prop(art, x - 8, b - 10, 30, 14, b - 2, (p) => { for (const i of [0, 1]) p.part(INK, (q) => { q.slab(x + i * 9, b - 4 - i, 8, 4, 2, i ? 0xf6cf6b : 0xf2a3bd); q.slab(x + 3.4 + i * 9, b - 5.4 - i, 3, 2, 1, 0xffffff); }); });
    const [bx, by, base] = bear, fur: Hex = 0xc99567, pale: Hex = 0xf0d9b5;
    prop(art, bx - 9, by - 15, 18, 18, base, (p) => { p.part(INK_SOFT, (q) => { q.ellipse(bx - 3.6, by - 11.4, 1.9, 1.9, fur); q.ellipse(bx + 3.6, by - 11.4, 1.9, 1.9, fur); q.ellipse(bx, by - 8.4, 4.6, 4, up(fur, 0.12)); q.ellipse(bx, by - 2.6, 4.4, 3.4, fur); q.ellipse(bx - 4, by - 0.8, 2, 1.6, fur); q.ellipse(bx + 4, by - 0.8, 2, 1.6, fur); }); p.ellipse(bx, by - 7.2, 1.9, 1.4, pale); p.ellipse(bx, by - 2.6, 2.2, 1.8, pale); for (const d of [-2, 1.4]) p.rect(bx + d, by - 9.6, 0.9, 0.9, 0x3a2f2c); p.rect(bx - 0.5, by - 8, 1, 0.7, 0x3a2f2c); p.poly([[bx - 2.6, by - 5.4], [bx, by - 4.6], [bx + 2.6, by - 5.4], [bx + 2.4, by - 3.6], [bx, by - 4.4], [bx - 2.4, by - 3.6]], 0xe2607a); });
  }
}
/** Cửa phòng tắm khép kín ở tường sau: nhựa trắng kính mờ, kính tách khô và ướt, hoặc gỗ chỉ đồng. */
function ensuite(px: Px, art: RoomArt, x: number, w: number, kind: 'nhua' | 'kinh' | 'dong'): void {
  const h = 78, y = FOOT - h, rim: Hex = kind === 'dong' ? BRASS : kind === 'kinh' ? 0xd5dde4 : 0xf0f3f5;
  px.part(INK, (p) => p.slab(x - 3, y - 3, w + 6, h + 3, 2, K.lid(rim, y - 3), undefined, 1, true));
  if (kind === 'nhua') { px.slab(x, y, w, h, 1.4, (i) => (i < x + 1.6 ? 0xffffff : 0xe9eff0), 0xa9b4bc, 0.5, true); px.slab(x + 5, y + 6, w - 10, 34, 1.4, (i, j) => ((i - x + (j - y)) % 24 < 4 ? 0xf3fbfd : 0xcbe3ea), 0xa9c4ce, 0.5, true); for (let k = 0; k < 5; k++) px.rect(x + 6, y + 60 + k * 2.4, w - 12, 1, 0xb9c6ce); }
  else {
    // Khoang trong thấy gạch sáng, vòi sen, bệ rửa; cửa kính mờ chắn phần ướt.
    px.slab(x, y, w, h, 1, (i, j) => { const tile = (i - x) % 8 < 0.6 || (j - y) % 8 < 0.6; return j > FOOT - 8 ? 0xb9cdd2 : tile ? 0xcfe0e2 : 0xe9f3f3; }, undefined, 1, true);
    const half = Math.round(w * 0.48); K.chip(px, x + 3, y + 38, half - 5, 4, 0xfffdf8, 1.4); px.slab(x + 5, y + 42, half - 9, 20, 1.4, kind === 'dong' ? OAK[1] : 0xd5dde4, INK_SOFT, 0.5); px.slab(x + 4, y + 12, half - 7, 20, 2, 0xd9f0f4, rim, 1); px.curve([[x + half / 2, y + 38], [x + half / 2, y + 34], [x + half / 2 + 3, y + 34.6]], 0x8d97a0, 1.2);
    px.curve([[x + w - 5, y + 34], [x + w - 5, y + 12], [x + w - 10, y + 11]], 0x8d97a0, 1.2); px.slab(x + w - 13, y + 11, 7, 2, 1, 0x8d97a0);
    px.slab(x + half, y, w - half, h, 0, (i, j) => { const g = (i - x + (j - y) * 0.6) % 22; return g < 3 ? 0xf6fcfd : g > 6 && g < 7.4 ? 0xe4f4f8 : j > y + 30 && j < y + 62 ? 0xd3e9ee : 0xc3e1e9; }, rim, 0.8, true); px.slab(x + half + 2.4, y + 40, 1.6, 9, 0.8, kind === 'dong' ? BRASS : 0x8d97a0);
    if (kind === 'dong') { px.part(INK_SOFT, (p) => p.slab(x + 5, y + 2, half - 8, 4, 1.4, 0xf0f3f5)); for (let i = 0; i < 3; i++) px.slab(x + 6.6 + i * ((half - 10) / 3), y + 3.2, 3, 2, 1, 0xffb36b); }
  }
  if (kind === 'nhua') px.slab(x + w - 6, y + 44, 1.8, 7, 0.9, 0x8d97a0);
  px.part(INK_SOFT, (p) => p.poly([[x + 1, FOOT + 1], [x + w - 1, FOOT + 1], [x + w + 3, FOOT + 8], [x - 3, FOOT + 8]], (_, j) => ((j - FOOT) % 3 < 1 ? 0xd9e6e4 : 0xa9c9cc))); void art;
}
/** Bình nóng lạnh treo tường, hai chấm đèn. */
export function heater(px: Px, x: number, y: number, w = 26): void { px.part(INK, (p) => p.slab(x, y, w, 13, 4, (_, j) => (j < y + 2 ? 0xffffff : j > y + 10 ? 0xd5dde4 : 0xf0f3f5), undefined, 1, true)); px.ellipse(x + w / 2, y + 6.4, 3, 3, 0xdfe8ee, 0xa9b4bc); px.line(x + w / 2, y + 6.4, x + w / 2 + 1.6, y + 4.6, 0xee6b5b, 0.8); px.slab(x + w - 5, y + 9, 1.6, 1.6, 0.8, 0xee6b5b); px.slab(x + w - 8, y + 9, 1.6, 1.6, 0.8, 0x74b570); for (const [dx, c] of [[4, 0xee6b5b], [8, 0x4a8fc4]] as const) px.slab(x + dx, y + 13, 1.4, 5, 0.6, c); }
/** Máy giặt cửa tròn; `kho` là máy giặt sấy kết hợp vỏ xám. */
export function washer(p: Px, x: number, b: number, w = 26, h = 32, body: Ramp = R.white, lit: Hex = 0x74b570): void {
  F.block(p, x, b, w, h, 4, body, 3); p.slab(x + 2.5, b - h + 2.4, w - 5, 5, 1.4, body[2] as Hex); p.slab(x + 4, b - h + 3.6, 7, 2.4, 0.8, 0x4a5560); p.slab(x + w - 7, b - h + 3.8, 2, 2, 1, lit);
  const cx = x + w / 2, cy = b - (h - 6) / 2 - 1.4, r = Math.min(9, w / 2 - 3.4); p.ellipse(cx, cy, r, r, 0xe6edf0, INK_SOFT); p.ellipse(cx, cy, r - 2, r - 2, 0x5c6b78); p.ellipse(cx, cy, r - 2.8, r - 2.8, (i, j) => ((i - cx + (j - cy)) < -r * 0.7 ? 0xe4f6fa : 0x9fcbdb)); p.ellipse(cx - 1.4, cy + 2, r * 0.42, r * 0.28, 0xf2a3bd); p.ellipse(cx + 2, cy + 2.6, r * 0.34, r * 0.24, 0xfffdf6);
}
/** Cửa kính ra ban công phơi riêng ở vách phải: lan can, dây phơi và trời ngoài sân. */
function balcony(px: Px, w: number, c: Ramp, frame: Hex): void {
  F.onSide(px, w, 'right', 0.12, 0.9, 1, 84, (a, b, W, H) => {
    const e = Math.min(a, W - a, b, H - b); if (e < 0.7) return INK_SOFT; if (e < 2.2 || Math.abs(a - W / 2) < 0.9) return frame;
    if (b > 20 && b < 21.2) return 0x8d97a0;
    for (const [at, wide, long, k] of [[3.4, 3, 13, 1], [7.4, 2.4, 10, 0], [12, 3.2, 14, 2], [16, 2.4, 9, 0]] as const) if (a > at && a < at + wide && b > 21 && b < 21 + long) return k ? (c[k - 1] as Hex) : 0xfffdf6;
    if (b > H * 0.66) return b < H * 0.66 + 1.4 ? 0x9aa7b2 : a % 4 < 1.2 ? 0x9aa7b2 : b > H * 0.9 ? 0xd8c8a4 : 0xaed08a;
    return (a * 2.4 + b * 0.5) % 28 < 3 ? 0xf6fcfd : b > H * 0.5 ? 0xb9d99a : 0xcfeaf4;
  });
}
const shut = (art: RoomArt, w: number, c: Ramp): void => layer(art, 'dem', w - F.INSET - 2, 4, F.INSET + 2, F.ROOM_H - 6, 1, (p) => F.drape(p, w, 'right', 0.04, 0.96, 4, 85, c));
const blind = (art: RoomArt, w: number, c: Ramp): void => { layer(art, 'ngay', w - F.INSET - 2, 4, F.INSET + 2, F.ROOM_H - 6, 1, (p) => F.curtains(p, w, c)); shut(art, w, c); };

/** Hạng 1: bốn giường tầng sắt trải chiếu cói, màn tuyn, bàn học dài, quạt trần xanh ngọc. */
const phoThong: DormPainter = (px, w, art, who) => {
  const c = bedding(who), IRON: Ramp = [0x9fb6bd, 0x7b98a1, 0x5e7b85, 0x466069, 0x32474f];
  skin(px, w, 3, { dado: JADE, tile: R.floorTan, gloss: R.floorTan });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 32, 78, 'tree', true); blind(art, w, c);
  // Tủ sắt cơ bản, va li trên nóc; khăn mặt phơi dây.
  F.locker(px, 110, FOOT, 22, 50, R.steelBlue); F.locker(px, 133, FOOT, 22, 50, R.steelBlue);
  px.part(INK, (p) => { p.slab(112, FOOT - 65, 19, 11, 2.4, 0xc98a5a); p.slab(135, FOOT - 63, 17, 9, 2.4, 0x7f9fc4); }); px.rect(120, FOOT - 67, 4, 1.4, 0x7a4a32); px.rect(141, FOOT - 65, 5, 1.4, 0x3f5f84);
  px.curve([[104, 40], [131, 42.4], [160, 40]], 0x8a7a70, 0.7); for (const [i, k] of ([0, 1, 2, 3] as const).entries()) px.part(INK_SOFT, (p) => p.slab(109 + i * 12, 41.4, 8, 12, 1.4, (_, j) => (j > 48 && j < 50 ? 0xfffaf0 : ([c[0], 0xf6cf6b, c[1], 0x9fd3ae] as Hex[])[k] as Hex), undefined, 1, true));
  bunk(art, { x: 88, ys: [84, 116], base: 138, at: 131, frame: IRON, mat: 'coi', net: true }, c); bunk(art, { x: 220, ys: [84, 116], base: 138, at: 131, frame: IRON, mat: 'coi', net: true }, c);
  bunk(art, { x: 82, ys: [126, 158], base: 180, at: 172, frame: IRON, mat: 'coi', net: true }, c); bunk(art, { x: 228, ys: [126, 158], base: 180, at: 172, frame: IRON, mat: 'coi', net: true }, c);
  prop(art, 94, 122, 78, 58, 172, (p) => {
    F.table(p, 98, 177, 66, 24, 11, R.wood, 0); const t = 152;
    K.openBook(p, 104, t - 2); K.pile(p, 122, t - 3, 2, [0x5a93c6, 0xf08a74], 12); K.openBook(p, 148, t - 1); p.part(INK_SOFT, (q) => q.slab(139, t - 9, 5, 7.4, 1.4, 0x7fb2dc)); for (const [d, k] of [[0, 0xd43b34], [2, 0x3d7eb8]] as const) p.rect(140 + d, t - 13, 0.9, 5, k);
    K.deskLamp(p, 133, t - 2, -1, R.leafCool);
  });
  art.fixtures.push({ kind: 'lamp', x: 127, y: 137, fixed: true });
  for (let i = 0; i < 3; i++) px.part(INK, (p) => { p.poly([[106 + i * 15, FOOT + 1], [118 + i * 15, FOOT + 1], [116.5 + i * 15, FOOT + 8], [107.5 + i * 15, FOOT + 8]], ([c[1], 0xf2a3a0, 0x9fcf9a] as Hex[])[i] as Hex); p.slab(105 + i * 15, FOOT - 0.6, 14, 2.4, 1.2, up(([c[0], 0xf2a3a0, 0x9fcf9a] as Hex[])[i] as Hex, 0.35)); });
  K.ceilingFans(art, 84, 172);
  corner(px, art, who, 118, 189, [160, 62], [43, 80, 131.3]);
};
/** Hạng 2: ba giường tầng có rèm riêng, bàn riêng có đèn, tủ khóa, điều hòa và quạt thông gió. */
const kha: DormPainter = (px, w, art, who) => {
  const c = bedding(who), FRAME: Ramp = [0xe3e8ea, 0xc6d0d5, 0xa3b0b8, 0x7b8a93, 0x5a6871];
  skin(px, w, 5, { dado: R.steelBlue, tile: R.floorTan, gloss: R.floorTan });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 32, 78, 'sky'); blind(art, w, c);
  F.aircon(px, 110, 30, 40);
  px.part(INK, (p) => p.slab(156, 28, 17, 17, 2.4, K.lid(0xe6ecef, 28))); px.ellipse(164.5, 36.5, 6.4, 6.4, 0x5c6b78); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.5; px.line(164.5, 36.5, 164.5 + Math.cos(a) * 5, 36.5 + Math.sin(a) * 5, 0xc9d6df, 1.6); } px.ellipse(164.5, 36.5, 1.4, 1.4, 0xffffff);
  for (let i = 0; i < 6; i++) { const X = 106 + (i % 3) * 19, y = i < 3 ? FOOT - 64 : FOOT - 32; F.block(px, X, y + 32, 18, 31, 0, i % 2 ? R.steelBlue : R.white, 0); for (let k = 0; k < 3; k++) px.rect(X + 4, y + 5 + k * 2.2, 10, 0.8, i % 2 ? R.steelBlue[3] : R.white[3]); K.chip(px, X + 11, y + 16, 3.6, 4.4, R.gold[1], 1); px.speck(X + 12.6, y + 18, 0x6b4a20); }
  bunk(art, { x: 92, ys: [88, 120], base: 141, at: 135, frame: FRAME, mat: 'nem', curtain: true }, c); bunk(art, { x: 220, ys: [88, 120], base: 141, at: 135, frame: FRAME, mat: 'nem', curtain: true }, c);
  bunk(art, { x: 88, ys: [130, 162], base: 183, at: 176, frame: FRAME, mat: 'nem', curtain: true }, c);
  for (let i = 0; i < 3; i++) { study(art, 102 + i * 42, 174, 34, R.woodPale, i + 1, { night: i === 1, c: [R.navy, R.leafCool, R.red][i] as Ramp }); stool(art, 114 + i * 42, 185, R.steelBlue); }
  corner(px, art, who, 206, 150, [178, 60], [47, 84, 135.3]);
};
/** Hạng 3: hai giường tầng gỗ liền tủ và giá sách, bàn rộng, máy lọc nước, phòng tắm khép kín. */
const tieuChuan: DormPainter = (px, w, art, who) => {
  const c = bedding(who);
  skin(px, w, 6, { dado: JADE, tile: R.floorTan, gloss: R.floorTan });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 32, 78, 'tree'); blind(art, w, c);
  F.aircon(px, 40, 24, 40); ensuite(px, art, 124, 32, 'nhua'); heater(px, 127, 30);
  F.poster(px, 172, 40, 18, 22, 'calendar');
  K.cooler(px, 101, FOOT + 3);
  bunk(art, { x: 82, ys: [74, 102], base: 158, at: 153, frame: R.woodPale, mat: 'nem', under: 'tu' }, c); bunk(art, { x: 226, ys: [74, 102], base: 158, at: 153, frame: R.woodPale, mat: 'nem', under: 'tu' }, c);
  study(art, 70, 184, 54, R.woodPale, 3, { night: true, drawers: true, c: PAL_NAVY }); study(art, 134, 184, 54, R.woodPale, 8, { drawers: true, c: PAL_NAVY });
  chair(art, 96, 192, 1, R.woodPale); chair(art, 160, 192, 1, R.woodPale);
  corner(px, art, who, 214, 170, [195, 44], [37, 70, 153.3]);
};
/** Hạng 4: hai giường đơn, lam gỗ ấm, giá sách lớn, đủ máy và ban công phơi riêng. */
const caoCap: DormPainter = (px, w, art, who) => {
  const c = bedding(who);
  skin(px, w, 9, { dado: OAK, tile: R.wood, gloss: R.wood, slats: [[30, 56], [204, 226]] });
  balcony(px, w, c, 0xf0f3f5); shut(art, w, [0xf0e2c4, 0xe0cda6, 0xc4ab7e, 0x9a8056, 0x6e5a3c]);
  F.aircon(px, 104, 32, 38);
  F.bookcase(px, 58, FOOT, 42, 74, R.woodPale, 4, 5);
  prop(art, 100, 84, 24, 46, 123, (p) => { F.block(p, 103, FOOT + 2, 18, 32, 4, R.white, 0); p.rect(104.4, FOOT - 9, 15, 0.8, 0xb9c4cb); for (const [y, h] of [[13, 5], [6, 5]] as const) p.slab(117, FOOT - y, 1.4, h, 0.7, 0x8d97a0); K.chip(p, 106, FOOT - 38, 6, 5, 0xf08a74); K.chip(p, 113, FOOT - 40, 5, 7, 0x9fcf9a); });
  prop(art, 122, 82, 34, 48, 123, (p) => { washer(p, 126, FOOT + 2); p.part(INK_SOFT, (q) => q.slab(130, FOOT - 41, 16, 6, 2.4, 0xfffdf6)); p.rect(131, FOOT - 38.6, 14, 0.8, c[1] as Hex); });
  ensuite(px, art, 162, 38, 'kinh'); heater(px, 168, 31);
  // Máy sưởi, máy hút ẩm dưới mảng lam bên phải.
  prop(art, 204, 92, 24, 40, 123, (p) => { p.part(INK, (q) => q.slab(207, FOOT - 24, 17, 24, 3, K.lid(0xf6f3ee, FOOT - 24))); for (let i = 0; i < 4; i++) p.slab(210 + i * 3.2, FOOT - 20, 1.8, 14, 0.9, i % 2 ? 0xffc27d : 0xf99a6a); });
  single(art, 100, 130, 150, 152, 74, OAK, c); single(art, 96, 164, 184, 186, 74, OAK, c);
  study(art, 124, 168, 50, OAK, 2, { night: true, drawers: true, c: PAL_NAVY }); chair(art, 146, 178, 1, PAL_NAVY, true);
  study(art, 184, 183, 46, OAK, 5, { drawers: true, c: PAL_NAVY }); chair(art, 204, 191, 1, PAL_NAVY, true);
  prop(art, 224, 124, 22, 34, 154, (p) => { const X = 227, b = 156; p.part(INK, (q) => q.slab(X, b - 26, 14, 25, 3, (i, j) => (j < b - 24 ? 0xffffff : i > X + 11 ? 0xc9d6df : 0xe6edf0), undefined, 1, true)); p.slab(X + 3, b - 23, 8, 2.4, 1, 0x74b570); for (let i = 0; i < 4; i++) p.rect(X + 3, b - 17 + i * 3, 8, 1, 0x9fb4c0); });
  corner(px, art, who, 118, 192, [108, 48], [55, 121, 150.3]);
};
/** Hạng 5: một giường đơn lớn, tường lam gỗ cách âm chỉ đồng, rèm hai lớp, góc trà, máy giặt sấy. */
const dacBiet: DormPainter = (px, w, art, who) => {
  const c = bedding(who), SHEER: Ramp = [0xfffdf6, 0xf6f0e2, 0xe4dac6, 0xc4b79e, 0x9a8d76], HEAVY: Ramp = [0xd8bf94, 0xc4a678, 0xa88a5e, 0x846a45, 0x5f4b30];
  skin(px, w, 10, { dado: OAK, tile: R.woodDark, gloss: R.woodDark, slats: [[30, 98], [101, 158]] });
  balcony(px, w, c, BRASS); shut(art, w, HEAVY);
  // Cửa sổ sau đầu giường: lớp voan luôn buông hai bên, lớp dày khép lại sau giờ giới nghiêm.
  F.backWindow(px, 44, 40, 38, 38); px.part(INK, (p) => p.slab(36, 32.4, 54, 2.6, 1.2, BRASS));
  layer(art, 'ngay', 34, 32, 60, 56, 1, (p) => { for (const X of [38, 77]) F.hangCloth(p, X, 35, 10, 45, SHEER, 2); for (const X of [35, 84]) F.hangCloth(p, X, 35, 7, 48, HEAVY, 1.5); });
  layer(art, 'dem', 34, 32, 60, 56, 1, (p) => { F.hangCloth(p, 36, 35, 27, 48, HEAVY, 3); F.hangCloth(p, 63, 35, 27, 48, HEAVY, 3); });
  F.aircon(px, 172, 22, 38);
  // Góc pha nước ấm và ăn nhẹ.
  K.rack(px, 102, 78, 46, 15, OAK, 1, (p, X, B) => { K.jars(p, X + 1, B, [0xc98a5a, 0x9fcf9a, 0xf6cf6b, 0xf08a74], 6, 7); K.chip(p, X + 28, B - 6, 5, 5, 0xffffff); }, true);
  prop(art, 98, 74, 56, 56, 123, (p) => { F.block(p, 102, FOOT + 2, 46, 27, 6, OAK, 0); p.rect(103, FOOT - 24, 44, 0.9, BRASS); p.slab(105, FOOT - 19, 18, 17, 1.4, null, OAK[2], 0.5); p.slab(126, FOOT - 19, 19, 17, 1.4, null, OAK[2], 0.5); const t = FOOT - 28; p.part(INK, (q) => { q.slab(106, t - 11, 9, 11, 3, (i) => (i < 108.6 ? 0xffffff : 0xd5dde4), undefined, 1, true); q.curve([[115, t - 9], [118, t - 6], [115, t - 2]], 0x4a5560, 1.3); }); K.tea(p, 131, t, 0xf6f1e4, 1); K.chip(p, 141, t - 5, 6, 5, 0xe0b25a); });
  art.fixtures.push({ kind: 'steam', x: 110, y: 82, fixed: true });
  prop(art, 150, 84, 32, 48, 123, (p) => washer(p, 153, FOOT + 2, 25, 33, [0xc9d3da, 0xaab7c0, 0x87969f, 0x65737c, 0x4a565e], BRASS));
  ensuite(px, art, 186, 38, 'dong');
  single(art, 112, 146, 166, 172, 84, OAK, c, true);
  prop(art, 34, 128, 24, 46, 165, (p) => { F.block(p, 38, 168, 17, 18, 5, OAK, 0); K.deskLamp(p, 45, 146, 1, R.gold); });
  art.fixtures.push({ kind: 'lamp', x: 51, y: 134, fixed: true });
  study(art, 142, 180, 58, OAK, 9, { night: true, drawers: true, c: PAL_NAVY }); chair(art, 166, 190, 1, PAL_NAVY, true);
  prop(art, 208, 92, 34, 66, 152, (p) => { F.block(p, 212, 154, 24, 50, 5, [0xc9d3da, 0xaab7c0, 0x87969f, 0x65737c, 0x4a565e], 3); p.rect(214, 124, 20, 0.9, 0x65737c); for (const [y, h] of [[127, 11], [114, 7]] as const) p.slab(231, y, 1.5, h, 0.7, BRASS); });
  prop(art, 206, 152, 24, 38, 184, (p) => K.purifier(p, 209, 186));
  corner(px, art, who, 116, 188, [160, 50], [66, 137, 166.3]);
};
export const DORMS: Record<DormRank, DormPainter> = { pho_thong: phoThong, kha, tieu_chuan: tieuChuan, cao_cap: caoCap, dac_biet: dacBiet };

