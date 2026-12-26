import type { DormRank, HallId, RoomLevel } from '../types';
import * as F from './furniture';
import { finePx, hash2, mixHex, type Hex, type Pt, type Px, type Ramp } from './px';
import { INK, INK_SOFT, R } from './ramps';
import { finishRoom, prop, shell, type Painter, type RoomArt } from './rooms';

/** Các phòng trong khu Ký túc xá: năm hạng phòng ở, phòng tắm chung và sáu khu dùng chung ở tầng trệt. Mỗi phòng rộng 256 × 196. */
export type CampusFace = { kind: 'room'; rank: DormRank } | { kind: 'bath'; level: number } | { kind: 'hall'; id: Exclude<HallId, 'phoi_do' | 'san'>; level: number } | { kind: 'empty' };
export const CAMPUS_ROOM_W = 256;

const WALL = 124;
const round = Math.round;
const SHEETS: readonly Ramp[] = [R.blue, R.pinkCloth, R.leafCool, R.purple, R.gold, R.clay];
const disc = (px: Px, x: number, y: number, r: number, fill: Hex, line: Hex = INK): void => px.part(line, (p) => p.ellipse(x, y, r - 0.6, r - 0.6, fill));
const towel = (px: Px, x: number, y: number, c: Ramp): void => px.part(INK_SOFT, (p) => p.slab(x, y, 9, 15, 2, (_, j) => (j > y + 10 && j < y + 12 ? 0xffffff : (c[0] as Hex)), undefined, 1, true));
/** Nệm có gối và chăn gấp nửa, nhìn ngang. */
const mattress = (p: Px, x: number, y: number, w: number, cloth: Ramp): void => {
  p.part(INK, (q) => q.slab(x, y - 6, w, 7, 2.4, 0xfffdf6));
  p.part(INK_SOFT, (q) => q.slab(x + 1.5, y - 10, 14, 6, 2.8, (_, j) => (j < y - 8 ? 0xffffff : 0xf0ecec), undefined, 1, true));
  // Chăn bông có mép gấp trắng, điểm hoa nhỏ.
  p.part(INK, (q) => q.slab(x + 18, y - 8.5, w - 18, 9, 3.2, (i, j) => (i < x + 21.5 ? 0xfff6ec : j < y - 6.8 ? mixHex(cloth[0] as Hex, 0xffffff, 0.35) : j > y - 1.6 ? mixHex(cloth[0] as Hex, cloth[1] as Hex, 0.8) : (cloth[0] as Hex)), undefined, 1, true));
  for (let i = 0; x + 27 + i * 9 < x + w - 3; i++) p.slab(x + 26 + i * 9, y - 5.5 + (i % 2) * 2, 1.5, 1.5, 0.7, 0xfffaf0);
};
/** Giường tầng: khung tròn cạnh, hai nệm, thang bên phải. `curtain` là rèm che riêng từng giường. */
const bunk = (art: RoomArt, x: number, base: number, frame: Ramp, a: Ramp, b: Ramp, curtain: Ramp | null = null, w = 62): void => prop(art, x - 4, base - 82, w + 10, 86, base - 6, (p) => {
  F.shadow(p, x + w / 2, base, w / 2 + 3, 4);
  const pole = (q: Px, X: number, Y: number, wide: number, h: number) => q.slab(X, Y, wide, h, wide / 2, (i) => (i < X + wide * 0.4 ? mixHex(frame[0] as Hex, 0xffffff, 0.2) : (frame[1] as Hex)), undefined, 1, true);
  for (const [y, c] of [[base - 46, a], [base - 14, b]] as const) { mattress(p, x + 3, y, w - 6, c); p.part(INK, (q) => q.slab(x + 1, y, w - 2, 4.5, 2, (_, j) => (j < y + 1.3 ? mixHex(frame[0] as Hex, 0xffffff, 0.3) : (frame[1] as Hex)), undefined, 1, true)); }
  if (curtain) for (const y of [base - 76, base - 40]) { F.hangCloth(p, x + 3, y + 1, 17, 23, curtain, 3); F.hangCloth(p, x + w - 13, y + 1, 10, 23, curtain, 2); p.part(INK_SOFT, (q) => q.slab(x + 1, y - 0.5, w - 2, 1.6, 0.8, frame[1] as Hex)); }
  p.part(INK, (q) => { for (const lx of [x, x + w - 3]) pole(q, lx, base - (curtain ? 78 : 62), 3, curtain ? 77 : 61); });
  p.part(INK_SOFT, (q) => { for (let i = 0; i < 5; i++) q.slab(x + w - 16, base - 41 + i * 8, 11, 1.4, 0.7, frame[0] as Hex); pole(q, x + w - 17, base - 46, 1.6, 45); pole(q, x + w - 6.6, base - 46, 1.6, 45); });
});
const single = (art: RoomArt, x: number, base: number, w: number, wood: Ramp, cloth: Ramp): void => prop(art, x - 6, base - 46, w + 14, 50, base - 8, (p) => {
  F.shadow(p, x + w / 2, base, w / 2 + 4, 4);
  const board = (X: number, h: number) => p.part(INK, (q) => q.slab(X, base - h, 5, h - 1, 2.4, (i) => (i < X + 1.6 ? mixHex(wood[0] as Hex, 0xffffff, 0.2) : (wood[1] as Hex)), undefined, 1, true));
  board(x + w - 3, 27); p.part(INK, (q) => q.slab(x, base - 9, w, 6, 2, wood[1] as Hex));
  p.part(INK, (q) => { q.poly([[x + 2, base - 15], [x + w - 2, base - 15], [x + w - 4, base - 25], [x + 6, base - 25]], 0xfffdf6); });
  p.part(INK, (q) => q.slab(x + 22, base - 26, w - 24, 18, 5, (i, j) => (i < x + 26 ? 0xfff6ec : j < base - 16 ? mixHex(cloth[0] as Hex, 0xffffff, 0.22) : j > base - 10 ? (cloth[1] as Hex) : (cloth[0] as Hex)), undefined, 1, true));
  for (let i = 0; x + 33 + i * 11 < x + w - 5; i++) F.heart(p, x + 33 + i * 11, base - 13 - (i % 2) * 6, 1.6, 0xfffaf0);
  p.part(INK_SOFT, (q) => q.slab(x + 4, base - 30, 18, 10, 4.4, (_, j) => (j < base - 27 ? 0xffffff : 0xf0ecec), undefined, 1, true));
  board(x - 3, 41);
});
/** Bàn học có đèn, vở và giá con. */
const study = (art: RoomArt, x: number, base: number, w: number, wood: Ramp, seed: number, shelf = false): void => prop(art, x - 6, base - 74, w + 22, 78, base - 3, (p) => {
  if (shelf) { F.books(p, x + 6, base - 62, w - 12, 10, seed); p.part(INK, (q) => q.slab(x + 4, base - 62, w - 8, 3, 1.4, wood[1] as Hex)); }
  F.table(p, x, base, w, 24, 11, wood, 2);
  p.part(INK_SOFT, (q) => { q.slab(x + 5, base - 34, 11, 3.5, 1.4, 0x7fb2dc); q.slab(x + 6, base - 37, 10, 3.5, 1.4, 0xfbd266); }); p.part(INK_SOFT, (q) => q.poly([[x + 19, base - 28], [x + 31, base - 28], [x + 33, base - 33], [x + 21, base - 33]], 0xfffdf6)); F.scribble(p, x + 22, base - 30.4, 8, seed, 0xb9a99c);
  p.tintEllipse(x + w - 14, base - 31, 9, 4, 0xfff2b0, 0.5); p.part(INK, (q) => { q.slab(x + w - 11, base - 30, 7, 2, 1, R.metal[1]); q.curve([[x + w - 7.5, base - 30], [x + w - 6, base - 37], [x + w - 10, base - 42]], R.metal[1], 1.2); }); p.part(INK, (q) => q.poly([[x + w - 17, base - 40], [x + w - 9, base - 45], [x + w - 5, base - 39], [x + w - 15, base - 35]], R.gold[1]));
});
const seat = (art: RoomArt, x: number, base: number, dir: 1 | -1, wood: Ramp): void => prop(art, x - 6, base - 38, 30, 44, base - 4, (p) => F.chairSide(p, x, base, dir, wood));
const stool = (art: RoomArt, x: number, base: number, wood: Ramp): void => prop(art, x - 10, base - 20, 22, 25, base - 4, (p) => F.stool(p, x, base, wood));
const fridge = (art: RoomArt, x: number, base: number, h: number, c: Ramp = R.white): void => prop(art, x - 2, base - h - 8, 32, h + 12, base - 2, (p) => { F.block(p, x, base, 22, h, 5, c, 4); p.slab(x + 1.5, base - round(h * 0.62), 19, 1, 0.5, c[3] as Hex); p.slab(x + 16.5, base - round(h * 0.55), 2, 9, 1, R.metal[2]); p.slab(x + 16.5, base - h + 4.5, 2, 6, 1, R.metal[2]); F.heart(p, x + 7, base - h * 0.4, 2, 0xf5a3b4); p.slab(x + 5, base - h * 0.84, 5, 3.4, 1, 0xfbe08a); });
const washer = (p: Px, x: number, base: number, body: Ramp = R.white, spin = 0): void => { F.block(p, x, base, 26, 32, 5, body, 3); p.slab(x + 3, base - 29.5, 20, 5, 2, 0xdfe8ee); p.slab(x + 5, base - 28, 6, 2, 1, 0x9fc4d8); p.ellipse(x + 19.5, base - 27.4, 1.4, 1.4, 0x7fdc98); disc(p, x + 13, base - 13, 9.4, 0xf3f6f7); p.ellipse(x + 13, base - 13, 7, 7, 0xa5b4bf); p.ellipse(x + 13, base - 13, 6, 6, 0xb9e4f2); p.ellipse(x + 11.5 + spin, base - 11, 3.6, 2.6, 0xf9b6c4); p.ellipse(x + 15.4 - spin, base - 10.4, 2.4, 2, 0xfbe08a); p.slab(x + 9, base - 17.6, 4, 1.8, 0.9, 0xffffff); };
/** Cửa phòng tắm khép kín: kính mờ, ánh đèn bên trong. */
const ensuite = (px: Px, x: number, glass: boolean): void => {
  px.part(INK, (p) => p.slab(x - 3, WALL - 81, 38, 82, 3, R.white[2])); px.slab(x - 1, WALL - 79, 34, 1, 0.5, 0xffffff);
  px.slab(x, WALL - 77, 32, 77, 2.4, glass ? (i, j) => { const g = (((i - x) + (j - WALL) * 0.7) % 27 + 27) % 27; return g < 5 ? 0xf3fbfd : g > 8 && g < 10 ? 0xe4f4f8 : F.wash([0xd3ecf3, 0xb9dfe9], (j - WALL + 77) / 77, i, j); } : (i) => (i < x + 2 ? 0xffffff : 0xeef5ef), 0xa9bcc4, 0.5, true);
  px.slab(x + 26.5, WALL - 41, 2, 8, 1, R.metal[2]);
  if (!glass) { px.slab(x + 6, WALL - 67, 20, 19, 3, 0xcfeaf2, 0xb3c9bf, 0.5); F.heart(px, x + 16, WALL - 58, 3, 0xffffff); px.slab(x + 5, WALL - 36, 18, 28, 3, null, 0xc9dacf, 1); } else { px.slab(x + 5, WALL - 62, 9, 28, 2, 0xf3fbfd, 0xa9cbd8, 0.5); disc(px, x + 20, WALL - 63, 4, 0xe9eef1, INK_SOFT); px.part(INK_SOFT, (p) => p.slab(x + 5, WALL - 13, 12, 9, 2.4, 0xf9c3cd)); }
  px.part(INK_SOFT, (p) => p.polyFine([[x - 1, WALL + 1], [x + 33, WALL + 1], [x + 38, WALL + 9], [x - 6, WALL + 9]], (_, y) => ((y - WALL) % 3 < 1 ? 0xb9dcf3 : 0x8fbfe4)));
};
const heater = (px: Px, x: number, y: number): void => { px.part(INK_SOFT, (p) => p.slab(x, y, 26, 13, 5, (_, j) => (j < y + 2.4 ? 0xffffff : j > y + 10 ? 0xdde4e8 : 0xf3f6f7), undefined, 1, true)); px.ring(x + 13, y + 6.5, 3.6, 3.6, 0.8, 0xb9c6ce); px.slab(x + 21, y + 8, 1.6, 1.6, 0.8, 0xee6b5b); };
/** Kệ dép và chậu nhựa dưới chân tường. */
const basins = (px: Px, x: number, n: number): void => { for (let i = 0; i < n; i++) { const c = [R.pinkCloth, R.blue, R.leafCool][i % 3] as Ramp; px.part(INK, (p) => { p.poly([[x + i * 15 + 0.5, WALL - 8], [x + 13 + i * 15, WALL - 8], [x + 11 + i * 15, WALL], [x + 2.5 + i * 15, WALL]], c[1] as Hex); p.slab(x - 0.5 + i * 15, WALL - 9.5, 14.5, 3, 1.5, c[0] as Hex); }); } };

const phoThong: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallCream, R.wallCream, R.wallCream], accents: [R.leafCool, R.leafCool, R.leafCool], floors: [R.floorTan, R.floorTan, R.floorTan] });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 32, 84, 'tree');
  for (let i = 0; i < 4; i++) towel(px, 96 + i * 13, 44 + (i % 2) * 2, SHEETS[i] as Ramp); px.part(INK_SOFT, (p) => p.slab(91, 42.5, 60, 2, 1, R.metal[1]));
  F.locker(px, 100, WALL, 54, 58, R.steelBlue); px.part(INK, (p) => { p.slab(105, WALL - 73, 20, 10, 3, 0xe9b57e); p.slab(130, WALL - 71, 16, 8, 3, 0x7fa3d6); }); for (const [x, w0] of [[105, 20], [130, 16]] as const) px.slab(x + w0 / 2 - 2, WALL - 70, 4, 1.4, 0.7, 0xfff3d8);
  bunk(art, 32, 134, R.steelBlue, R.blue, R.gold); bunk(art, 164, 134, R.steelBlue, R.pinkCloth, R.leafCool);
  bunk(art, 26, 176, R.steelBlue, R.purple, R.clay); bunk(art, 172, 176, R.steelBlue, R.leafCool, R.blue);
  prop(art, 96, 128, 72, 52, 172, (p) => { F.table(p, 100, 176, 60, 24, 12, R.wood, 0); for (const [x, c] of [[106, 0x5a93c6], [120, 0xdc4a3a], [142, 0x8fc04f]] as const) p.part(INK_SOFT, (q) => q.slab(x, 143, 11, 4, 1.6, mixHex(c, 0xffffff, 0.25))); p.part(INK_SOFT, (q) => { q.ring(140, 143, 2.4, 2.4, 0.9, 0xfbd266); q.slab(133, 138, 7, 9, 2.2, 0xfbd266); }); });
  basins(px, 100, 3);
  art.fixtures.push({ kind: 'fan', x: 80, y: 14 }, { kind: 'fan', x: 176, y: 14 });
};
const kha: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallBlue, R.wallBlue, R.wallBlue], accents: [R.blue, R.steelBlue, R.blue], floors: [R.floorTan, R.woodPale, R.woodPale] });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 32, 84, 'sky'); F.aircon(px, 108, 40, 40);
  px.part(INK, (p) => p.slab(160, 40, 18, 18, 4, 0xe6ecef)); px.ellipse(169, 49, 7, 7, 0x7d8c98); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.5; px.ellipse(169 + Math.cos(a) * 3.4, 49 + Math.sin(a) * 3.4, 2.4, 2.4, 0xb9d9e6); } px.ellipse(169, 49, 1.5, 1.5, 0xf3f6f7);
  for (let i = 0; i < 3; i++) { F.locker(px, 100 + i * 19, WALL, 16, 50, i === 1 ? R.steelBlue : R.white); px.dot(112 + i * 19, WALL - 24, R.gold[1]); }
  bunk(art, 32, 138, R.woodPale, R.blue, R.leafCool, R.navy, 64); bunk(art, 160, 138, R.woodPale, R.gold, R.pinkCloth, R.leafCool, 64);
  bunk(art, 28, 180, R.woodPale, R.purple, R.clay, R.clay, 64);
  for (let i = 0; i < 3; i++) { study(art, 100 + i * 42, 172, 36, R.woodPale, i + 1); }
  for (let i = 0; i < 3; i++) stool(art, 114 + i * 42, 184, R.steelBlue);
};
/** Giường tầng cao, bên dưới là tủ và giá sách liền khối. */
const loft = (art: RoomArt, x: number, base: number, cloth: Ramp, below: Ramp): void => prop(art, x - 4, base - 92, 78, 96, base - 5, (p) => {
  F.shadow(p, x + 34, base, 36, 4);
  F.block(p, x, base, 34, 40, 4, R.woodPale, 0); for (const d of [2.5, 17.5]) p.slab(x + d, base - 37, 14, 33, 2.2, null, R.woodPale[2], 0.5); p.slab(x + 13, base - 24, 1.6, 6, 0.8, R.gold[2]); p.slab(x + 19.5, base - 24, 1.6, 6, 0.8, R.gold[2]);
  p.part(INK, (q) => q.slab(x + 34, base - 44, 32, 44, 2.4, R.woodPale[1])); for (let n = 0; n < 3; n++) { p.slab(x + 36, base - 41 + n * 14, 28, 12, 1.6, mixHex(R.wood[3], R.wood[4], 0.3)); F.books(p, x + 37, base - 29 + n * 14, 26, 9.6, x + n * 3); }
  const bar = (q: Px, X: number, Y: number, wide: number, h: number) => q.slab(X, Y, wide, h, Math.min(wide, h) / 2, (i, j) => ((wide < h ? i < X + wide * 0.4 : j < Y + h * 0.35) ? mixHex(R.woodPale[0], 0xffffff, 0.3) : R.woodPale[1]), undefined, 1, true);
  mattress(p, x + 2, base - 50, 62, cloth); p.part(INK, (q) => bar(q, x, base - 50, 66, 6));
  p.part(INK_SOFT, (q) => { for (const y of [66, 60]) bar(q, x + 1, base - y, 18, 1.6); });
  mattress(p, x + 2, base - 78, 62, below); p.part(INK, (q) => bar(q, x, base - 78, 66, 5));
  p.part(INK, (q) => { for (const lx of [x - 1, x + 64]) bar(q, lx, base - 88, 3, 87); });
  p.part(INK_SOFT, (q) => { for (let i = 0; i < 8; i++) bar(q, x + 53, base - 72 + i * 9, 11, 1.5); bar(q, x + 52.5, base - 78, 1.6, 77); });
});
const tieuChuan: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallMint, R.wallMint, R.wallMint], accents: [R.leafCool, R.leafCool, R.leafCool], floors: [R.woodPale, R.woodPale, R.woodPale] });
  F.aircon(px, 36, 40, 42); ensuite(px, 116, false); F.poster(px, 176, 40, 24, 18, 'art'); F.poster(px, 88, 60, 18, 24, 'calendar');
  prop(art, 92, 70, 26, 58, 122, (p) => { F.block(p, 96, 124, 14, 30, 4, R.white, 0); p.slab(98.5, 98, 4, 3, 1.2, 0x7fb2dc); p.slab(104.5, 98, 4, 3, 1.2, 0xee6b5b); p.part(INK, (q) => q.slab(98, 77, 11, 16, 4, (i) => (i < 100.5 ? 0xd9f0fa : 0xa9d6ee), undefined, 1, true)); });
  loft(art, 22, 156, R.blue, R.gold); loft(art, 166, 156, R.pinkCloth, R.leafCool);
  study(art, 72, 182, 50, R.woodPale, 3); study(art, 136, 182, 50, R.woodPale, 8);
  seat(art, 88, 192, 1, R.leafCool); seat(art, 152, 192, 1, R.leafCool);
};
const caoCap: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallWhite, R.wallWhite, R.wallWhite], accents: [R.wood, R.wood, R.wood], floors: [R.wood, R.wood, R.wood] });
  F.aircon(px, 92, 38, 44); ensuite(px, 188, true); F.poster(px, 40, 48, 34, 24, 'photo');
  F.bookcase(px, 92, WALL, 40, 64, R.woodPale, 4, 4);
  prop(art, 138, 84, 42, 44, 122, (p) => washer(p, 144, 125));
  // Máy sưởi và máy hút ẩm dưới cửa.
  prop(art, 60, 96, 32, 32, 124, (p) => { p.part(INK, (q) => q.slab(66, 104, 18, 21, 4, 0xf6f3ee)); for (let i = 0; i < 4; i++) p.slab(69 + i * 3.2, 107, 2, 13, 1, i % 2 ? 0xffc27d : 0xf99a6a); });
  single(art, 30, 156, 78, R.wood, R.navy); single(art, 26, 190, 78, R.wood, R.leafCool);
  study(art, 124, 166, 52, R.wood, 2, false); seat(art, 138, 178, 1, R.navy); study(art, 182, 182, 48, R.wood, 5); seat(art, 196, 192, 1, R.navy);
  fridge(art, 112, 134, 30);
  prop(art, 216, 112, 24, 30, 138, (p) => { p.part(INK, (q) => q.slab(220, 118, 14, 22, 4, (i) => (i < 222.4 ? 0xdcebf3 : 0xb9d2e0), undefined, 1, true)); p.slab(222.5, 121, 9, 3, 1.2, 0x9fe0f2); for (let i = 0; i < 4; i++) p.slab(223, 127 + i * 2.8, 8, 1.2, 0.6, 0x8fb0c2); });
};
const dacBiet: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallLilac, R.wallLilac, R.wallLilac], accents: [R.purple, R.purple, R.purple], floors: [R.woodDark, R.woodDark, R.woodDark] });
  // Tấm cách âm so le trên tường.
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) F.foam(px, 38 + i * 17, 42 + j * 15, 15, 13, (i + j) % 2 ? R.purple : R.wallLilac);
  F.aircon(px, 146, 40, 34); ensuite(px, 190, true); px.slab(198, WALL - 74, 16, 4, 2, 0xffc27d);
  prop(art, 146, 84, 42, 44, 122, (p) => washer(p, 152, 125, R.metal, 2));
  prop(art, 104, 74, 44, 54, 121, (p) => { F.block(p, 108, 124, 32, 26, 5, R.woodPale, 3); p.part(INK, (q) => { q.ring(121, 90, 3, 3.6, 1, 0xee6b5b); q.slab(112, 84, 9, 12, 3, (i) => (i < 114.4 ? 0xf9a090 : 0xee6b5b), undefined, 1, true); }); p.part(INK_SOFT, (q) => { q.slab(126, 90, 6, 6, 2, 0xffffff); q.slab(133, 90, 5, 6, 1.8, 0xfbd266); }); });
  single(art, 30, 172, 96, R.woodDark, R.purple);
  study(art, 138, 178, 66, R.woodDark, 9); seat(art, 158, 190, 1, R.purple); prop(art, 172, 116, 34, 34, 176, (p) => F.monitor(p, 176, 150, true));
  fridge(art, 212, 150, 50, R.metal);
  prop(art, 206, 158, 26, 32, 186, (p) => { p.part(INK, (q) => q.slab(211, 164, 16, 23, 5, (i) => (i < 213.6 ? 0xffffff : 0xf0f3f4), undefined, 1, true)); p.slab(214.5, 167, 9, 2, 1, 0x9fe0f2); for (let i = 0; i < 4; i++) p.slab(214, 172 + i * 3, 10, 1.4, 0.7, 0xb9c6ce); });
};

/** Phòng tắm chung: vách giữa chia khu Nam và khu Nữ, buồng có cửa đóng kín, bồn rửa mặt phía trước. */
const phongTam: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallMint, R.wallBlue, R.wallWhite], accents: [R.leafCool, R.blue, R.steelBlue], floors: [R.floorTeal, R.floorGrey, R.floorGrey], wet: true });
  const stalls = lv === 1 ? 2 : 3, sw = lv === 1 ? 32 : 26, up = level >= 6 ? 12 : 0;
  for (const [x0, c, sign] of [[34, R.blue, 0], [138, R.pinkCloth, 1]] as const) {
    for (let i = 0; i < stalls; i++) {
      const x = x0 + i * (sw + 2); px.part(INK, (p) => p.slab(x, WALL - 75, sw, 74, 3, mixHex(c[0], c[1], 0.6))); px.slab(x + 2.5, WALL - 71.5, sw - 5, 66, 2.6, (a, b) => (b < WALL - 70 || a < x + 3.6 ? mixHex(c[0], 0xffffff, 0.4) : mixHex(c[0], 0xffffff, 0.08)), mixHex(c[2], 0xffffff, 0.15), 0.5, true); px.slab(x + sw - 7, WALL - 40, 2, 6, 1, 0xfbd266);
      for (let k = 0; k < 3; k++) px.slab(x + 7, WALL - 65 + k * 3.4, sw - 14, 1.4, 0.7, c[1]); F.heart(px, x + sw / 2 - 0.5, WALL - 44, 2.6, 0xffffff);
      if (level >= 6) heater(px, x + round(sw / 2) - 13, WALL - 92);
    }
    px.part(INK, (p) => p.slab(x0 + 36, 27 - up, 26, 16, 4, c[1])); px.ellipse(x0 + 48.5, 31.4 - up, 2, 2, 0xffffff); if (sign) px.poly([[x0 + 48.8, 33.4 - up], [x0 + 53, 40.4 - up], [x0 + 44.6, 40.4 - up]], 0xffffff); else px.slab(x0 + 45.8, 34 - up, 6, 6.6, 1.8, 0xffffff);
  }
  px.part(INK, (p) => { p.poly([[126, WALL - 2], [132, WALL - 2], [136, 187], [123, 187]], (x) => (x < 128 ? 0xffffff : 0xeef2f4)); p.slab(126, 34, 6, WALL - 34, 2.4, (x) => (x < 128 ? 0xffffff : 0xe2e8ec), undefined, 1, true); });
  for (const [x0, c] of [[36, R.blue], [146, R.pinkCloth]] as const) prop(art, x0 - 4, 142, 86, 42, 176, (p) => {
    const n = lv === 1 ? 2 : 3;
    F.block(p, x0, 180, 74, 24, 9, lv === 3 ? R.stone : R.white, 0);
    for (let i = 0; i < n; i++) { const x = x0 + 74 * ((i + 0.5) / n); p.ellipse(x, 152.5, 8.6, 3, 0xb9c6ce); p.ellipse(x, 152.8, 7.4, 2.2, 0xd9eef5); p.part(INK_SOFT, (q) => q.curve([[x, 150], [x, 146], [x + 2, 144.4], [x + 3.6, 146.4]], R.metal[0], 1.2)); p.part(INK_SOFT, (q) => q.slab(x + 9, 147.5, 3, 5, 1.4, c[0])); }
  });
  if (level <= 3) for (const [x, y, rx] of [[96, 178, 13], [196, 182, 16]] as const) { px.tintEllipse(x, y, rx, 4, 0x7fb4d8, 0.4); px.tintEllipse(x - 3, y - 0.6, rx * 0.5, 1.4, 0xffffff, 0.45); }
  if (level >= 9) { F.plant(px, 118, 142, 0.7, R.white, 4); F.plant(px, 236, 176, 0.9, R.white, 6); }
};

const nhaAn: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallPeach, R.wallPeach, R.wallWhite], accents: [R.flame, R.clay, R.leafCool], floors: [R.floorTan, R.floorTan, R.floorGrey] });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 36, 88, 'tree');
  px.part(INK, (p) => p.slab(35, 37, 94, 28, 4, R.wood[1])); px.slab(38, 40, 88, 22, 2, 0x427f63); for (let i = 0; i < 3; i++) { F.scribble(px, 43, 45.5 + i * 6, [40, 48, 34][i] as number, i + 2, 0xf1f7ee); px.slab(108, 44.5 + i * 6, 12, 2, 1, 0xfbd98a); }
  // Quầy bếp: ba nồi lớn, khay thức ăn có kính che.
  prop(art, 28, 70, 116, 62, 128, (p) => { F.block(p, 34, 132, 100, 30, 8, lv === 3 ? R.metal : R.woodPale, 4); for (let i = 0; i < 4; i++) { const x = 40 + i * 23; p.part(INK_SOFT, (q) => { q.ellipse(x + 8.5, 97, 6.4, 3, [0xffffff, 0xa3cf72, 0xe3ae78, 0xf08a74][i] as Hex); q.slab(x, 97, 18, 6, 2.4, 0xe9eef1); }); } if (level >= 3) { p.part(0x9fc4d2, (q) => q.polyFine([[39, 93], [130, 93], [126, 80], [43, 80]], (x, y) => ((x + y) % 30 < 5 ? 0xffffff : 0xdff2f7))); } });
  F.block(px, 150, WALL, 21, 38, 4, R.metal, 0); px.slab(153, WALL - 34, 14, 14, 2.4, null, R.metal[2], 0.5); px.slab(164, WALL - 28, 1.6, 6, 0.8, R.metal[3]); F.block(px, 174, WALL, 23, 38, 4, R.white, 0); disc(px, 185, WALL - 22, 7, 0xe6ecef); px.ellipse(185, WALL - 22, 4.6, 4.6, 0xf9b98a); px.slab(178, WALL - 35, 8, 2, 1, 0x9fc4d8); art.fixtures.push({ kind: 'steam', x: 64, y: 90 }, { kind: 'steam', x: 110, y: 90 });
  if (level >= 5) F.aircon(px, 146, 42, 38);
  const wood = lv === 1 ? R.steelBlue : lv === 2 ? R.woodPale : R.wood;
  for (const [x, y, n] of [[34, 164, 0], [140, 168, 1], [52, 188, 2], [150, 190, 3]] as const) {
    prop(art, x - 6, y - 34, 90, 38, y - 3, (p) => { F.table(p, x, y, 72, 19, 9, wood, 0); for (let i = 0; i < 3; i++) { p.part(INK_SOFT, (q) => q.slab(x + 8 + i * 22, y - 26, 14, 5, 2.2, 0xe9eef1)); p.ellipse(x + 12 + i * 22, y - 24, 2, 1.2, 0xffffff); p.ellipse(x + 17 + i * 22, y - 24, 2, 1.2, [0xa3cf72, 0xf08a74, 0xfbd98a][(i + n) % 3] as Hex); } });
  }
};
const tuHoc: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallMint, R.wallBlue, R.wallCream], accents: [R.leafCool, R.blue, R.woodDark], floors: [R.floorTan, R.woodPale, R.wood] });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 36, 88, 'sky');
  F.blackboard(px, 102, 44, 58, 32);
  F.bookcase(px, 32, WALL, 60, 70, lv === 1 ? R.wood : R.woodPale, 3, 4); F.bookcase(px, 170, WALL, 44, 70, lv === 1 ? R.wood : R.woodPale, 9, 4);
  if (level >= 4) F.aircon(px, 40, 38, 40); if (level >= 7) { for (let i = 0; i < 2; i++) F.monitor(px, 108 + i * 28, WALL - 2, true); }
  const wood = lv === 3 ? R.woodDark : R.woodPale;
  for (const [x, y, k] of [[36, 160, 1], [136, 162, 2], [60, 188, 3], [160, 190, 4]] as const) prop(art, x - 6, y - 44, 84, 48, y - 3, (p) => {
    F.table(p, x, y, 64, 21, 10, wood, 0); for (let i = 0; i < 3; i++) p.part(INK_SOFT, (q) => q.slab(x + 6 + i * 20, y - 28 + (i % 2) * 2, 12, 4, 1.5, [0x9cc9ea, 0xfffdf6, 0xf5a08c][(i + k) % 3] as Hex));
    if (level >= 2) { p.tintEllipse(x + 32, y - 27, 15, 5, 0xfff2b0, 0.45); p.part(INK, (q) => { q.slab(x + 31.4, y - 35, 1.6, 11, 0.8, R.gold[2]); q.slab(x + 28.5, y - 25, 7, 1.8, 0.9, R.gold[2]); q.poly([[x + 25, y - 33], [x + 39, y - 33], [x + 36, y - 40], [x + 28, y - 40]], (_, j) => (j > y - 35 ? 0xd3efb0 : 0x8fcf7a)); }); }
  });
};
const sinhHoat: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallYellow, R.wallPeach, R.wallCream], accents: [R.clay, R.pinkCloth, R.wood], floors: [R.floorTan, R.woodPale, R.wood] });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 36, 88, 'tree');
  const tv = lv === 1 ? 34 : lv === 2 ? 46 : 58; px.part(INK, (p) => p.slab(108 - tv / 2, 48, tv, round(tv * 0.58), 4, R.plastic[0])); px.slab(110.5 - tv / 2, 50.5, tv - 5, round(tv * 0.58) - 5, 2, (x, y) => (y > 50 + tv * 0.3 ? 0xa3cf72 : F.wash([0xa9dcf0, 0xd8f1f4], (y - 50) / 14, x, y)), undefined, 1, true); F.ball(px, 108, 50 + tv * 0.32, 2.6, 0xffffff);
  F.block(px, 74, WALL, 66, 18, 6, R.wood, 3); px.part(INK_SOFT, (p) => p.slab(80, WALL - 14, 16, 8, 2.4, R.plastic[0])); px.slab(90, WALL - 11, 3, 2, 1, 0x7fdc98);
  for (let i = 0; i < 6; i++) { const x = 152 + (i % 3) * 17, y = 42 + Math.floor(i / 3) * 18; px.slab(x, y, 14, 15, 2, 0xfffdf8, 0xc9b7a4, 0.5); px.slab(x + 1.5, y + 1.5, 11, 9.5, 1.4, [0xfff0d0, 0xbfe3f0, 0xf9c3cd, 0xd3ecb4, 0xffe9a0, 0xe6dcee][i] as Hex); if (i % 2) F.heart(px, x + 7, y + 6, 2.2, 0xf08a9a); else F.face(px, x + 7, y + 5.4, 2.2, 0x8a5d44, 0x7fb2dc, i === 2); }
  F.locker(px, 166, WALL, 44, 34, R.woodPale); for (let i = 0; i < 4; i++) px.part(INK_SOFT, (p) => p.slab(169 + i * 9.4, WALL - 45 - (i % 2) * 2, 8, 6 + (i % 2) * 2, 2, [0xf08a74, 0x9cc9ea, 0xfbd98a, 0xa3cf72][i] as Hex));
  const sofa = (x: number, base: number, c: Ramp) => prop(art, x - 6, base - 44, 82, 48, base - 6, (p) => F.sofa(p, x, base, 68, c));
  sofa(38, 172, lv === 1 ? R.clay : R.blue);
  // Bàn bóng bàn, về sau có thêm bàn bi lắc.
  prop(art, 124, 126, 104, 50, 166, (p) => { F.table(p, 130, 170, 84, 26, 16, [0x5aa58a, 0x3f8f74, 0x2f7560, 0x235b4a, 0x1a4437], 4); p.path([[134, 142], [211, 142], [215, 130], [138, 130]], 0xffffff, 0.5, true); p.line(136, 136, 213, 136, 0xffffff, 0.5); p.part(INK_SOFT, (q) => q.polyFine([[172, 143], [175.5, 128], [177, 121], [173.5, 136]], (x, y) => ((x * 2 + y * 2) % 3 < 0.8 ? 0xb9c6ce : 0xffffff))); for (const [x, y] of [[147, 137], [199, 133]] as const) p.part(INK, (q) => { q.slab(x + 2, y, 6, 2, 1, R.wood[1]); q.ellipse(x, y, 3.6, 2.8, 0xee6b5b); }); p.ellipse(160, 134, 1.2, 1.2, 0xfff3d8); });
  if (lv >= 2) prop(art, 44, 164, 46, 30, 188, (p) => { F.table(p, 48, 190, 36, 12, 8, R.woodPale, 0); p.part(INK_SOFT, (q) => { q.slab(54, 171, 11, 4, 1.8, 0xfffdf6); q.slab(68, 168, 6, 7, 2, 0xee8a74); }); });
  if (level >= 5) F.aircon(px, 36, 38, 38); if (level >= 8) F.plant(px, 230, 178, 1, R.white, 5);
};
const giatUi: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallBlue, R.wallWhite, R.wallWhite], accents: [R.blue, R.blue, R.steelBlue], floors: [R.floorGrey, R.floorGrey, R.floorTeal], wet: true });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 36, 88, 'sky');
  const n = Math.min(6, 2 + Math.ceil(level / 2)), dry = level >= 6;
  for (let i = 0; i < n; i++) { const x = 34 + i * 31; if (dry) { prop(art, x - 2, 46, 34, 82, 120, (p) => { washer(p, x, 124); F.block(p, x, 91, 26, 30, 0, R.metal, 0); disc(p, x + 13, 77, 9.4, 0xf3f6f7); p.ellipse(x + 13, 77, 7, 7, 0xa5b4bf); p.ellipse(x + 13, 77, 6, 6, 0xffcf9a); p.ellipse(x + 12, 79, 3.6, 2.6, 0xffffff); p.slab(x + 9, 72.4, 4, 1.8, 0.9, 0xfff6e8); }); } else prop(art, x - 2, 80, 34, 48, 120, (p) => washer(p, x, 124, R.white, i % 2)); }
  if (!dry) { for (let i = 0; i < 7; i++) { const c = [0x9cc9ea, 0xf9b6c4, 0xc6e59a][i % 3] as Hex, x = 41 + i * 20; px.part(INK_SOFT, (p) => { p.slab(x, 64, 9, 10.5, 2.6, c); p.slab(x + 2.5, 61, 4, 4, 1.4, 0xfffdf6); }); px.slab(x + 2, 68, 5, 3, 1.2, 0xffffff); } px.part(INK, (p) => p.slab(36, 74, 150, 3.5, 1.7, R.woodPale[0])); }
  prop(art, 40, 134, 100, 48, 174, (p) => { F.table(p, 46, 178, 84, 24, 12, R.white, 0); p.part(INK_SOFT, (q) => { q.slab(54, 142, 20, 9, 3, 0x9cc9ea); q.slab(56, 136, 17, 7, 3, 0xffffff); }); p.part(INK_SOFT, (q) => { q.slab(92, 143, 22, 7, 3, 0xf9b6c4); q.slab(94, 137, 18, 7, 3, 0xfbe08a); }); });
  for (const [x, c] of [[164, R.leafCool], [196, R.pinkCloth]] as const) prop(art, x - 4, 148, 34, 38, 180, (p) => { F.shadow(p, x + 12, 182, 12, 3); p.part(INK_SOFT, (q) => { q.ellipse(x + 15, 160, 8, 5, 0xffffff); q.ellipse(x + 8, 159, 7, 5, c[0]); }); p.part(INK, (q) => { q.poly([[x + 0.5, 163], [x + 23.5, 163], [x + 21, 182], [x + 3, 182]], (i, j) => { const u = Math.floor((i - x) / 4) + Math.floor((j - 163) / 4); return u % 2 ? mixHex(c[0], 0xffffff, 0.3) : c[0]; }); q.slab(x - 1, 160.5, 26, 4, 2, c[1]); }); });
};
const tapHoa: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallYellow, R.wallYellow, R.wallWhite], accents: [R.red, R.red, R.leafCool], floors: [R.floorTan, R.floorGrey, R.floorGrey] });
  const goods = (x: number, y: number, sw: number, rows: number, seed: number) => { px.part(INK, (p) => p.slab(x, y, sw, rows * 21 + 5, 3, R.woodPale[1])); for (let r = 0; r < rows; r++) { px.slab(x + 2.5, y + 3 + r * 21, sw - 5, 18, 2, mixHex(R.wood[3], R.wood[4], 0.3)); px.slab(x + 1.5, y + 21 + r * 21, sw - 3, 1.5, 0.7, mixHex(R.woodPale[0], 0xffffff, 0.4)); for (let i = 0; i < Math.floor((sw - 6) / 8); i++) { const c = [0xf08a74, 0xfbd98a, 0x9cc9ea, 0xa3cf72, 0xf9b6c4, 0xfffdf6, 0xfdb97a][Math.floor(hash2(i, r, seed) * 7)] as Hex, h = 9 + round(hash2(r, i, seed) * 5); px.slab(x + 4 + i * 8, y + 21 + r * 21 - h, 7, h, 2, (a) => (a < x + 5.6 + i * 8 ? mixHex(c, 0xffffff, 0.45) : c), mixHex(c, INK, 0.45), 0.5, true); px.slab(x + 5.5 + i * 8, y + 24.5 + r * 21 - h, 4, 2.5, 1, 0xffffff); } } };
  goods(34, 54, 62, 3, 2); goods(100, 54, 54, 3, 5);
  prop(art, 160, 46, 60, 82, 122, (p) => { for (let i = 0; i < (lv === 1 ? 1 : 2); i++) { const x = 164 + i * 27; F.block(p, x, 124, 24, 66, 5, R.red, 2); F.showcase(p, x + 2.5, 62, 19, 53); for (let r = 0; r < 4; r++) { for (let k = 0; k < 4; k++) { const c = [0xf08a74, 0xa3cf72, 0xfdb97a, 0x7fc4e2][(k + r) % 4] as Hex; p.slab(x + 4.4 + k * 4, 67 + r * 12, 3, 7.5, 1.2, c); p.slab(x + 5.2 + k * 4, 65.6 + r * 12, 1.4, 2, 0.6, c); } p.slab(x + 4, 74.5 + r * 12, 16, 1, 0.5, R.metal[1]); } } });
  prop(art, 34, 126, 122, 56, 172, (p) => { F.block(p, 40, 176, 106, 32, 10, lv === 3 ? R.white : R.wood, 4); for (let i = 0; i < 5; i++) { const x = 48 + i * 12, y = 129 + (i % 2) * 2; p.part(INK_SOFT, (q) => { q.slab(x, y, 9, 10, 3, 0xeaf7fa); q.slab(x + 1, y - 2, 7, 3, 1.3, 0xee8a74); }); p.slab(x + 1.2, y + 4, 6.6, 5, 2, [0xf08a74, 0xfbd98a, 0xa3cf72, 0xf9b6c4, 0xfdb97a][i] as Hex); } p.part(INK, (q) => { q.slab(118, 126, 18, 12, 3.4, R.plastic[0]); }); p.slab(120.5, 128, 13, 5.5, 1.6, 0x9fe0f2); });
  prop(art, 176, 140, 50, 46, 182, (p) => { for (let i = 0; i < 6; i++) p.part(INK_SOFT, (q) => q.slab(183 + (i % 3) * 11.5, 150 + Math.floor(i / 3) * 7, 11, 10, 3.4, [0xfbd98a, 0xf08a74, 0xa3cf72][i % 3] as Hex)); F.block(p, 182, 185, 36, 25, 0, R.clay, 0); F.heart(p, 200, 173, 3, 0xfff3e0); });
  if (level >= 5) F.aircon(px, 100, 36, 40);
};
const phongTruc: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallWhite, R.wallMint, R.wallWhite], accents: [R.leafCool, R.leafCool, R.steelBlue], floors: [R.floorGrey, R.floorGrey, R.floorGrey] });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 36, 88, 'sky');
  // Bảng chìa khóa, sổ điểm danh, đồng hồ 22 giờ.
  px.part(INK, (p) => p.slab(38, 44, 54, 30, 3.5, R.woodPale[0])); for (let i = 0; i < 12; i++) { const x = 42 + (i % 6) * 8, y = 49 + Math.floor(i / 6) * 12; px.slab(x + 1.5, y - 0.5, 1.5, 1.5, 0.7, R.wood[3]); px.ring(x + 2.2, y + 2.8, 1.9, 1.9, 0.9, R.gold[2]); px.slab(x + 1.6, y + 4, 1.4, 4, 0.6, R.gold[2]); }
  F.wallClock(px, 110, 56, 10);
  // Tủ thuốc.
  px.part(INK, (p) => p.slab(132, 46, 40, 40, 4, (_, y) => (y < 48 ? 0xffffff : 0xf6f7f6), undefined, 1, true)); px.slab(149.4, 50, 5, 15, 1.4, 0xee6b5b); px.slab(144.4, 55, 15, 5, 1.4, 0xee6b5b); px.slab(135, 69, 34, 14, 2, 0xe4eef2); for (let i = 0; i < 6; i++) { const c = [0xb9dfe9, 0xe9b57e, 0xffffff][i % 3] as Hex; px.part(INK_SOFT, (p) => { p.slab(136.5 + i * 5.4, 74, 4, 8, 1.4, c); p.slab(137.2 + i * 5.4, 72, 2.6, 2.6, 0.8, 0xee8a74); }); }
  if (level >= 4) F.aircon(px, 178, 40, 36);
  F.locker(px, 34, WALL, 48, 38, R.steelBlue);
  prop(art, 132, 92, 96, 60, 142, (p) => { const x = 138, b = 146; F.shadow(p, x + 38, b, 42, 4); p.part(INK, (q) => q.slab(x, b - 16, 78, 5, 2.2, R.metal[0])); mattress(p, x + 1, b - 17, 76, R.blue); p.part(INK, (q) => { for (const lx of [x + 1, x + 74]) q.slab(lx, b - 28, 3, 27, 1.5, R.metal[1]); }); });
  if (lv >= 2) prop(art, 124, 86, 20, 66, 143, (p) => { p.part(INK_SOFT, (q) => { q.slab(131, 90, 1.8, 56, 0.9, R.metal[1]); q.slab(126, 145, 12, 2, 1, R.metal[1]); }); p.part(INK_SOFT, (q) => q.slab(128, 94, 8, 12, 3, 0xdff2f7)); p.slab(129.4, 100, 5, 5, 1.8, 0x9cc9ea); });
  prop(art, 36, 122, 88, 62, 176, (p) => { F.block(p, 42, 180, 70, 28, 11, lv === 3 ? R.woodDark : R.wood, 3); p.part(INK_SOFT, (q) => q.slab(50, 138, 22, 5, 2, 0xfffdf6)); F.scribble(p, 54, 140.5, 14, 3, 0xb9a99c); p.part(INK, (q) => { q.slab(80, 132, 13, 10, 3, 0xe2553f); q.slab(79, 129, 15, 4.5, 2.2, 0xf08a74); }); p.ellipse(86, 137, 2.6, 2.6, 0xfff6e8); p.part(INK_SOFT, (q) => { q.ring(104, 138, 2.2, 2.2, 0.8, 0xffffff); q.slab(98, 134, 6, 8, 2, 0xffffff); }); });
  if (level >= 7) prop(art, 176, 142, 44, 44, 182, (p) => { F.monitor(p, 184, 172, true, true); F.block(p, 178, 186, 38, 14, 6, R.woodPale, 2); });
};
/** Ô chưa xây: tường gạch thô và ít vật liệu. */
const trong: Painter = (px, w, _lv, art) => {
  F.roomShell(px, w, R.cement, R.cement, 'cement', 0.3);
  const brick = F.brickwork(0, 0, 15, 7.5, mixHex(R.cement[0], 0xffffff, 0.12), (c, r) => mixHex(R.brick[0], R.brick[1], hash2(c, r, 3) * 0.85));
  px.slab(F.INSET, 0, w - F.INSET * 2, F.FLOOR_LINE - 5, 0, (x, y) => { const n = Math.abs(x / w - 0.5) + y / 200 + Math.sin(x / 13) * 0.05 + Math.sin(y / 9 + x / 31) * 0.05; return n < 0.4 ? null : n < 0.425 ? mixHex(R.cement[0], 0xffffff, 0.35) : brick(x, y); }, undefined, 1, true);
  prop(art, 40, 140, 64, 42, 178, (p) => { for (let i = 0; i < 9; i++) p.part(INK_SOFT, (q) => q.slab(46 + (i % 5) * 11 + (i > 4 ? 6 : 0), i > 4 ? 165 : 172, 11, 7.5, 2, mixHex(R.brick[0], R.brick[1], hash2(i, 2)))); });
};

const RANKS: Record<DormRank, { paint: Painter; era: 1 | 2 | 3; level: RoomLevel }> = { pho_thong: { paint: phoThong, era: 1, level: 3 }, kha: { paint: kha, era: 2, level: 4 }, tieu_chuan: { paint: tieuChuan, era: 2, level: 6 }, cao_cap: { paint: caoCap, era: 3, level: 8 }, dac_biet: { paint: dacBiet, era: 3, level: 8 } };
const HALL_ART: Record<Exclude<HallId, 'phoi_do' | 'san'>, Painter> = { nha_an: nhaAn, tu_hoc: tuHoc, sinh_hoat: sinhHoat, giat_ui: giatUi, tap_hoa: tapHoa, truc: phongTruc };
export function paintCampusRoom(face: CampusFace): RoomArt {
  const art: RoomArt = { base: finePx(CAMPUS_ROOM_W, F.ROOM_H), props: [], fixtures: [], at: (x, y) => [x, y] };
  if (face.kind === 'room') { const r = RANKS[face.rank]; r.paint(art.base, CAMPUS_ROOM_W, r.era, art, r.level); }
  else if (face.kind === 'empty') trong(art.base, CAMPUS_ROOM_W, 1, art, 1);
  else { const level = Math.max(1, Math.min(10, face.level)) as RoomLevel, era = level >= 7 ? 3 : level >= 4 ? 2 : 1; (face.kind === 'bath' ? phongTam : HALL_ART[face.id])(art.base, CAMPUS_ROOM_W, era, art, level); }
  return finishRoom(art, CAMPUS_ROOM_W);
}
export const campusFaceKey = (f: CampusFace): string => (f.kind === 'room' ? `phong_${f.rank}` : f.kind === 'bath' ? `tam_${f.level}` : f.kind === 'hall' ? `${f.id}_${f.level}` : 'trong');

// ---------------------------------------------------------------------------
// Ngoài sân
// ---------------------------------------------------------------------------

/** Dây phơi quần áo, thêm dây theo bậc; bậc cao có mái che trong suốt. 220 × 110. */
export const DRYING = { rows: (level: number): number => (level >= 7 ? 3 : level >= 4 ? 2 : 1), top: 31, gap: 22, first: 20, step: 17, items: 11 } as const;
/** `do`: chỉ quần áo, để cảnh lay từng món theo gió; `khung`: cọc, dây, mái và chậu. */
export function paintDryingYard(level: number, part: 'do' | 'khung' | 'ca' = 'ca'): Px {
  const px = finePx(220, 110), rows = DRYING.rows(level), frame = part !== 'do';
  if (frame && level >= 5) { px.part(INK, (p) => p.polyFine([[4, 23], [215, 23], [206, 8], [14, 8]], (x, y) => (Math.abs(x % 24) < 1.4 ? 0xffffff : (x + y) % 40 < 6 ? 0xf3fbfd : 0xcfeaf2))); px.part(INK, (p) => p.slab(3, 21, 213, 3.5, 1.7, R.metal[0])); }
  for (let r = 0; r < rows; r++) {
    const y = 34 + r * 22, x0 = 10 + r * 4, x1 = 210 - r * 4, sag = (x: number) => y - 4 + Math.sin(((x - x0) / (x1 - x0)) * Math.PI) * 2.4;
    if (frame) px.part(INK, (p) => { for (const x of [x0, x1 - 3]) { p.slab(x, y - 9, 4, 74 - r * 6, 2, (i) => (i < x + 1.4 ? 0xffffff : R.metal[1]), undefined, 1, true); p.slab(x - 4, y - 7, 12, 2.4, 1.2, R.metal[1]); } });
    if (frame) px.curve(Array.from({ length: 21 }, (_, i): Pt => { const x = x0 + 2 + ((x1 - x0 - 4) * i) / 20; return [x, sag(x)]; }), 0x8a7a80, 0.8);
    if (part !== 'khung') for (let i = 0; i < DRYING.items; i++) {
      const x = x0 + 12 + i * 17, top = sag(x + 6) + 1, c = [0xffffff, 0x9cc9ea, 0xfff3cf, 0xf9b6c4, 0xffffff, 0xa9b9e6, 0xc6e59a][Math.floor(hash2(i, r, level) * 7)] as Hex, kind = hash2(r, i, 9);
      px.part(INK_SOFT, (p) => {
        if (kind < 0.5) { p.poly([[x - 1, top + 1], [x + 4, top - 1], [x + 9, top - 1], [x + 14, top + 1], [x + 14, top + 6], [x + 11, top + 6], [x + 2, top + 6], [x - 1, top + 6]], c); p.slab(x + 2, top, 9.5, 18, 2.4, c); }
        else if (kind < 0.8) { p.slab(x + 1, top, 11, 7, 2, 0x8fa9d6); p.slab(x + 1, top + 2, 5, 18, 2, 0x8fa9d6); p.slab(x + 7, top + 2, 5, 18, 2, 0x8fa9d6); }
        else p.slab(x + 2, top, 10, 16, 2, (_, j) => (j > top + 11 && j < top + 13 ? 0xffffff : c), undefined, 1, true);
      });
      if (kind < 0.25) F.heart(px, x + 6.8, top + 8, 1.8, 0xf08a9a);
      for (const dx of [2.5, 9.5]) px.slab(x + dx, top - 2.4, 1.6, 3.6, 0.7, 0xee8a74);
    }
  }
  if (frame) for (let i = 0; i < 2; i++) { const x = 60 + i * 70, c = [0x9cc9ea, 0xf9b6c4][i] as Hex; px.part(INK, (p) => { p.poly([[x + 1, 100], [x + 21, 100], [x + 19, 108], [x + 3, 108]], c); p.slab(x - 1, 98.5, 24, 3.4, 1.7, mixHex(c, 0xffffff, 0.4)); }); }
  return px;
}
/** Sân chơi nội khu: mặt sân, vạch kẻ, lưới cầu lông; bậc cao thêm bảng rổ và ghế đá. 300 × 96, vẽ nằm trên mặt đất. */
export function paintDormCourt(level: number): Px {
  const px = finePx(300, 60), c = level >= 7 ? R.blue : level >= 4 ? R.leafCool : R.clay;
  px.poly([[26, 4], [286, 4], [298, 56], [6, 56]], (x, y) => mixHex(c[0], c[1], 0.35 + Math.sin(x / 31 + y / 9) * 0.12), mixHex(c[2], INK, 0.2));
  const line = (a: Pt, b: Pt) => px.line(a[0], a[1], b[0], b[1], 0xfff6e0, 1);
  line([40, 9], [272, 9]); line([24, 50], [280, 50]); line([40, 9], [24, 50]); line([272, 9], [280, 50]); line([152, 9], [152, 50]); line([32, 29], [276, 29]);
  return px;
}
export function paintCourtGear(level: number): Px {
  const px = finePx(300, 110);
  for (const x of [150]) { px.part(INK, (p) => p.slab(x, 34, 3, 60, 1.5, R.metal[1])); px.polyFine([[x - 1, 38], [x + 5, 46], [x + 5, 74], [x - 1, 62]], (i, j) => ((i * 2 + j * 2) % 4 < 1 || (i * 2 - j * 2 + 400) % 4 < 1 ? 0xffffff : null)); px.line(x - 1, 38, x + 5, 46, 0xffffff, 1); }
  if (level >= 4) for (const [x, d] of [[12, 1], [286, -1]] as const) { px.part(INK, (p) => p.slab(x, 14, 4, 84, 2, (i) => (i < x + 1.4 ? 0xe6ecef : R.metal[2]), undefined, 1, true)); px.part(INK, (p) => p.slab(x + (d > 0 ? 4 : -14), 12, 15, 20, 4, 0xfffdf8)); px.slab(x + (d > 0 ? 7 : -11), 18, 9, 9, 2, null, 0xee6b5b, 1); F.hoop(px, x + (d > 0 ? 22 : -18), 32); }
  return px;
}
