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
const disc = (px: Px, x: number, y: number, r: number, fill: Hex, line: Hex = INK): void => px.ellipse(x, y, r, r, fill, line);
const towel = (px: Px, x: number, y: number, c: Ramp): void => { px.box(x, y, 9, 15, c[1] as Hex, INK_SOFT); px.rect(x + 1, y + 11, 7, 1, c[0] as Hex); };
/** Nệm có gối và chăn gấp nửa, nhìn ngang. */
const mattress = (p: Px, x: number, y: number, w: number, cloth: Ramp): void => {
  p.box(x, y - 6, w, 7, 0xf3f5f7, INK); p.box(x + 2, y - 10, 13, 5, 0xffffff, INK_SOFT);
  p.box(x + 18, y - 8, w - 18, 8, (i, j) => ((i + j) % 9 === 0 ? cloth[0] : cloth[1]) as Hex, INK); p.rect(x + 18, y - 7, 3, 6, cloth[0] as Hex);
};
/** Giường tầng: khung, hai nệm, thang bên phải. `curtain` là rèm che riêng từng giường. */
const bunk = (art: RoomArt, x: number, base: number, frame: Ramp, a: Ramp, b: Ramp, curtain: Ramp | null = null, w = 62): void => prop(art, x - 4, base - 82, w + 10, 86, base - 6, (p) => {
  F.shadow(p, x + w / 2, base, w / 2 + 3, 4);
  for (const [y, c] of [[base - 46, a], [base - 14, b]] as const) { mattress(p, x + 3, y, w - 6, c); p.box(x + 1, y, w - 2, 5, frame[1] as Hex, INK); }
  if (curtain) for (const y of [base - 76, base - 40]) { p.rect(x + 3, y, w - 6, 1, frame[3] as Hex); for (let i = 0; i < 16; i++) p.rect(x + 4 + i, y + 1, 1, 24, (i % 4 < 2 ? curtain[1] : curtain[2]) as Hex); for (let i = 0; i < 9; i++) p.rect(x + w - 13 + i, y + 1, 1, 24, (i % 4 < 2 ? curtain[1] : curtain[2]) as Hex); }
  for (const lx of [x, x + w - 3]) p.box(lx, base - (curtain ? 78 : 62), 3, curtain ? 78 : 62, frame[2] as Hex, INK);
  p.rect(x + w - 16, base - 44, 1, 42, frame[3] as Hex); p.rect(x + w - 7, base - 44, 1, 42, frame[3] as Hex); for (let i = 0; i < 5; i++) p.rect(x + w - 15, base - 40 + i * 8, 8, 1, frame[3] as Hex);
});
const single = (art: RoomArt, x: number, base: number, w: number, wood: Ramp, cloth: Ramp): void => prop(art, x - 6, base - 46, w + 14, 50, base - 8, (p) => {
  F.shadow(p, x + w / 2, base, w / 2 + 4, 4);
  p.box(x - 3, base - 40, 5, 38, wood[2] as Hex, INK); p.box(x + w - 2, base - 26, 4, 24, wood[2] as Hex, INK);
  p.poly([[x + 2, base - 14], [x + w - 2, base - 14], [x + w - 4, base - 24], [x + 6, base - 24]], cloth[0] as Hex, INK);
  p.box(x + 2, base - 15, w - 4, 10, (i, j) => ((i * 2 + j) % 13 === 0 ? cloth[0] : cloth[1]) as Hex, INK); p.box(x + 4, base - 28, 18, 8, 0xffffff, INK_SOFT); p.rect(x + 24, base - 23, 2, 17, cloth[2] as Hex);
});
/** Bàn học có đèn, vở và giá con. */
const study = (art: RoomArt, x: number, base: number, w: number, wood: Ramp, seed: number, shelf = false): void => prop(art, x - 6, base - 74, w + 22, 78, base - 3, (p) => {
  if (shelf) { p.box(x + 4, base - 62, w - 8, 3, wood[1] as Hex, INK); for (let i = 0; i < Math.floor((w - 14) / 4); i++) p.box(x + 6 + i * 4, base - 72 + (hash2(i, seed) > 0.6 ? 2 : 0), 4, 10 - (hash2(i, seed) > 0.6 ? 2 : 0), [0xdc4a3a, 0x5a93c6, 0x8fc04f, 0xf9c846, 0x9a7bb8][round(hash2(i, seed, 2) * 4)] as Hex, INK_SOFT); }
  F.table(p, x, base, w, 24, 11, wood, 2);
  p.box(x + 5, base - 34, 11, 3, 0x5a93c6, INK_SOFT); p.box(x + 6, base - 37, 10, 3, 0xf9c846, INK_SOFT); p.poly([[x + 20, base - 28], [x + 32, base - 28], [x + 34, base - 33], [x + 22, base - 33]], 0xfffdf4, INK_SOFT);
  p.line(x + w - 8, base - 29, x + w - 11, base - 42, INK, 1); p.poly([[x + w - 17, base - 40], [x + w - 7, base - 43], [x + w - 5, base - 38], [x + w - 16, base - 35]], R.gold[1], INK); p.tintEllipse(x + w - 14, base - 31, 8, 3, 0xfff2b0, 0.5);
});
const seat = (art: RoomArt, x: number, base: number, dir: 1 | -1, wood: Ramp): void => prop(art, x - 6, base - 38, 30, 44, base - 4, (p) => F.chairSide(p, x, base, dir, wood));
const stool = (art: RoomArt, x: number, base: number, wood: Ramp): void => prop(art, x - 10, base - 20, 22, 25, base - 4, (p) => F.stool(p, x, base, wood));
const fridge = (art: RoomArt, x: number, base: number, h: number, c: Ramp = R.white): void => prop(art, x - 2, base - h - 8, 32, h + 12, base - 2, (p) => { F.block(p, x, base, 22, h, 5, c, 4); p.line(x + 1, base - round(h * 0.62), x + 21, base - round(h * 0.62), INK); p.rect(x + 17, base - round(h * 0.55), 2, 9, R.metal[3]); p.rect(x + 17, base - h + 5, 2, 6, R.metal[3]); });
const washer = (p: Px, x: number, base: number, body: Ramp = R.white, spin = 0): void => { F.block(p, x, base, 26, 32, 5, body, 3); p.rect(x + 2, base - 30, 22, 5, R.metal[1]); p.dot(x + 20, base - 28, 0x55d06a); disc(p, x + 13, base - 13, 9, R.metal[2]); disc(p, x + 13, base - 13, 7, R.glass[2]); p.ellipse(x + 11 + spin, base - 11, 4, 3, R.pinkCloth[1]); p.dot(x + 10, base - 17, 0xffffff); };
/** Cửa phòng tắm khép kín: kính mờ, ánh đèn bên trong. */
const ensuite = (px: Px, x: number, glass: boolean): void => {
  px.box(x - 3, WALL - 80, 38, 80, R.white[3], INK); px.box(x, WALL - 77, 32, 77, glass ? (i, j) => ((i - j + 400) % 15 < 4 ? R.glass[0] : R.glass[1]) : 0xe8f2ea, INK); px.rect(x + 26, WALL - 40, 3, 7, R.metal[2]);
  if (!glass) { px.box(x + 6, WALL - 66, 20, 18, R.glass[1], INK_SOFT); px.box(x + 6, WALL - 36, 20, 28, 0xd5e6da, INK_SOFT); } else { px.box(x + 5, WALL - 60, 9, 26, R.glass[0], INK_SOFT); disc(px, x + 20, WALL - 62, 4, R.metal[0], INK_SOFT); }
  px.poly([[x - 1, WALL], [x + 33, WALL], [x + 38, WALL + 9], [x - 6, WALL + 9]], R.blue[1], INK_SOFT);
};
const heater = (px: Px, x: number, y: number): void => { px.box(x, y, 26, 13, R.white[1], INK); px.ellipse(x + 13, y + 6, 4, 4, R.white[2], INK_SOFT); px.dot(x + 22, y + 9, 0xe2432f); };
/** Kệ dép và chậu nhựa dưới chân tường. */
const basins = (px: Px, x: number, n: number): void => { for (let i = 0; i < n; i++) { const c = [R.pinkCloth, R.blue, R.leafCool][i % 3] as Ramp; px.poly([[x + i * 15, WALL - 8], [x + 13 + i * 15, WALL - 8], [x + 11 + i * 15, WALL], [x + 2 + i * 15, WALL]], c[1] as Hex, INK); px.rect(x + i * 15, WALL - 9, 14, 2, c[0] as Hex); } };

const phoThong: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallCream, R.wallCream, R.wallCream], accents: [R.leafCool, R.leafCool, R.leafCool], floors: [R.floorTan, R.floorTan, R.floorTan] });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 32, 84, 'tree');
  for (let i = 0; i < 4; i++) towel(px, 96 + i * 13, 44 + (i % 2) * 2, SHEETS[i] as Ramp); px.rect(92, 43, 58, 1, R.metal[3]);
  F.locker(px, 100, WALL, 54, 58, R.steelBlue); px.line(114, WALL - 56, 114, WALL - 3, INK_SOFT); px.line(141, WALL - 56, 141, WALL - 3, INK_SOFT); px.box(104, WALL - 72, 20, 9, R.clay[1], INK); px.box(128, WALL - 70, 16, 7, R.navy[1], INK);
  bunk(art, 32, 134, R.steelBlue, R.blue, R.gold); bunk(art, 164, 134, R.steelBlue, R.pinkCloth, R.leafCool);
  bunk(art, 26, 176, R.steelBlue, R.purple, R.clay); bunk(art, 172, 176, R.steelBlue, R.leafCool, R.blue);
  prop(art, 96, 128, 72, 52, 172, (p) => { F.table(p, 100, 176, 60, 24, 12, R.wood, 0); for (const [x, c] of [[106, 0x5a93c6], [120, 0xdc4a3a], [142, 0x8fc04f]] as const) p.box(x, 143, 11, 4, c, INK_SOFT); p.box(134, 138, 6, 9, 0xf9c846, INK_SOFT); });
  basins(px, 100, 3);
  art.fixtures.push({ kind: 'fan', x: 80, y: 14 }, { kind: 'fan', x: 176, y: 14 });
};
const kha: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallBlue, R.wallBlue, R.wallBlue], accents: [R.blue, R.steelBlue, R.blue], floors: [R.floorTan, R.woodPale, R.woodPale] });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 32, 84, 'sky'); F.aircon(px, 108, 40, 40);
  px.box(160, 40, 18, 18, R.metal[1], INK); disc(px, 169, 49, 7, R.plastic[2]); for (let i = 0; i < 4; i++) px.line(169, 49, 169 + round(Math.cos(i * 1.57 + 0.4) * 5), 49 + round(Math.sin(i * 1.57 + 0.4) * 5), R.metal[0]);
  for (let i = 0; i < 3; i++) { F.locker(px, 100 + i * 19, WALL, 16, 50, i === 1 ? R.steelBlue : R.white); px.dot(112 + i * 19, WALL - 24, R.gold[1]); }
  bunk(art, 32, 138, R.woodPale, R.blue, R.leafCool, R.navy, 64); bunk(art, 160, 138, R.woodPale, R.gold, R.pinkCloth, R.leafCool, 64);
  bunk(art, 28, 180, R.woodPale, R.purple, R.clay, R.clay, 64);
  for (let i = 0; i < 3; i++) { study(art, 100 + i * 42, 172, 36, R.woodPale, i + 1); }
  for (let i = 0; i < 3; i++) stool(art, 114 + i * 42, 184, R.steelBlue);
};
/** Giường tầng cao, bên dưới là tủ và giá sách liền khối. */
const loft = (art: RoomArt, x: number, base: number, cloth: Ramp, below: Ramp): void => prop(art, x - 4, base - 92, 78, 96, base - 5, (p) => {
  F.shadow(p, x + 34, base, 36, 4);
  F.block(p, x, base, 34, 40, 4, R.woodPale, 0); p.line(x + 17, base - 38, x + 17, base - 3, INK); p.rect(x + 13, base - 24, 2, 6, R.metal[3]); p.rect(x + 20, base - 24, 2, 6, R.metal[3]);
  p.box(x + 34, base - 44, 32, 44, R.woodPale[2], INK); for (let s = 0; s < 3; s++) { p.rect(x + 36, base - 41 + s * 14, 28, 11, R.woodDark[2]); for (let i = 0; i < 7; i++) if (hash2(i, s, x) > 0.2) p.rect(x + 37 + i * 4, base - 38 + s * 14 + round(hash2(i, s) * 2), 3, 8, [0xdc4a3a, 0x5a93c6, 0x8fc04f, 0xf9c846, 0xe4e8e4][round(hash2(i, s, 7) * 4)] as Hex); }
  mattress(p, x + 2, base - 50, 62, cloth); p.box(x, base - 50, 66, 6, R.woodPale[1], INK); p.rect(x + 1, base - 60, 64, 1, R.woodPale[3]); p.rect(x + 1, base - 66, 64, 1, R.woodPale[3]);
  for (const lx of [x - 1, x + 64]) p.box(lx, base - 88, 3, 88, R.woodPale[2], INK); mattress(p, x + 2, base - 78, 62, below); p.box(x, base - 78, 66, 5, R.woodPale[1], INK);
  p.rect(x + 54, base - 76, 1, 74, R.woodPale[4]); p.rect(x + 62, base - 76, 1, 74, R.woodPale[4]); for (let i = 0; i < 8; i++) p.rect(x + 55, base - 72 + i * 9, 7, 1, R.woodPale[4]);
});
const tieuChuan: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallMint, R.wallMint, R.wallMint], accents: [R.leafCool, R.leafCool, R.leafCool], floors: [R.woodPale, R.woodPale, R.woodPale] });
  F.aircon(px, 36, 40, 42); ensuite(px, 116, false); F.poster(px, 176, 40, 24, 18, 'art'); F.poster(px, 88, 60, 18, 24, 'calendar');
  prop(art, 92, 70, 26, 58, 122, (p) => { F.block(p, 96, 124, 14, 30, 4, R.white, 0); p.rect(98, 98, 4, 3, 0x5a93c6); p.rect(104, 98, 4, 3, 0xe2432f); p.box(97, 76, 13, 15, R.glass[1], INK); p.rect(99, 80, 9, 9, R.blue[0]); });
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
  prop(art, 60, 96, 32, 32, 124, (p) => { p.box(66, 104, 18, 21, R.white[1], INK); for (let i = 0; i < 5; i++) p.rect(68 + i * 3, 107, 2, 13, i % 2 ? R.flame[0] : R.flame[1]); });
  single(art, 30, 156, 78, R.wood, R.navy); single(art, 26, 190, 78, R.wood, R.leafCool);
  study(art, 124, 166, 52, R.wood, 2, false); seat(art, 138, 178, 1, R.navy); study(art, 182, 182, 48, R.wood, 5); seat(art, 196, 192, 1, R.navy);
  fridge(art, 112, 134, 30);
  prop(art, 216, 112, 24, 30, 138, (p) => { p.box(220, 118, 14, 22, R.steelBlue[0], INK); p.rect(222, 121, 10, 2, R.screen[1]); for (let i = 0; i < 4; i++) p.rect(222, 126 + i * 3, 10, 1, R.steelBlue[3]); });
};
const dacBiet: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallLilac, R.wallLilac, R.wallLilac], accents: [R.purple, R.purple, R.purple], floors: [R.woodDark, R.woodDark, R.woodDark] });
  // Tấm cách âm so le trên tường.
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) px.box(38 + i * 17, 42 + j * 15, 15, 13, ((i + j) % 2 ? R.purple[0] : R.wallLilac[2]) as Hex, R.purple[2]);
  F.aircon(px, 146, 40, 34); ensuite(px, 190, true); px.rect(198, WALL - 74, 16, 4, R.flame[0]);
  prop(art, 146, 84, 42, 44, 122, (p) => washer(p, 152, 125, R.metal, 2));
  prop(art, 104, 74, 44, 54, 121, (p) => { F.block(p, 108, 124, 32, 26, 5, R.woodPale, 3); p.box(112, 84, 9, 12, R.red[1], INK); p.path([[121, 86], [124, 88], [121, 92]], INK); p.box(126, 90, 6, 6, 0xffffff, INK_SOFT); p.box(133, 90, 5, 6, 0xf9c846, INK_SOFT); });
  single(art, 30, 172, 96, R.woodDark, R.purple);
  study(art, 138, 178, 66, R.woodDark, 9); seat(art, 158, 190, 1, R.purple); prop(art, 172, 116, 34, 34, 176, (p) => F.monitor(p, 176, 150, true));
  fridge(art, 212, 150, 50, R.metal);
  prop(art, 206, 158, 26, 32, 186, (p) => { p.box(211, 164, 16, 23, 0xffffff, INK); for (let i = 0; i < 4; i++) p.rect(213, 172 + i * 3, 12, 1, R.metal[2]); p.ellipse(219, 167, 4, 1, R.screen[1]); });
};

/** Phòng tắm chung: vách giữa chia khu Nam và khu Nữ, buồng có cửa đóng kín, bồn rửa mặt phía trước. */
const phongTam: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallMint, R.wallBlue, R.wallWhite], accents: [R.leafCool, R.blue, R.steelBlue], floors: [R.floorTeal, R.floorGrey, R.floorGrey], wet: true });
  const stalls = lv === 1 ? 2 : 3, sw = lv === 1 ? 32 : 26;
  for (const [x0, c, sign] of [[34, R.blue, 0], [138, R.pinkCloth, 1]] as const) {
    for (let i = 0; i < stalls; i++) {
      const x = x0 + i * (sw + 2); px.box(x, WALL - 74, sw, 72, c[1], INK); px.box(x + 3, WALL - 70, sw - 6, 64, c[0], c[3]); px.rect(x + sw - 7, WALL - 40, 3, 5, R.metal[3]); px.rect(x + 1, WALL - 2, sw - 2, 3, R.cement[3]);
      for (let k = 0; k < 3; k++) px.rect(x + 7, WALL - 64 + k * 4, sw - 14, 1, c[3]);
      if (level >= 6) heater(px, x + round(sw / 2) - 13, WALL - 92);
    }
    px.box(x0 + 36, 28, 26, 13, c[2], INK); disc(px, x0 + 49, 32, 2, 0xffffff, 0xffffff); px.poly(sign ? [[x0 + 49, 34], [x0 + 53, 40], [x0 + 45, 40]] : [[x0 + 46, 34], [x0 + 52, 34], [x0 + 51, 40], [x0 + 47, 40]], 0xffffff);
  }
  px.box(126, 34, 6, WALL - 32, R.white[2], INK); px.poly([[126, WALL], [132, WALL], [136, 186], [124, 186]], R.white[1], INK);
  for (const [x0, c] of [[36, R.blue], [146, R.pinkCloth]] as const) prop(art, x0 - 4, 142, 86, 42, 176, (p) => {
    const n = lv === 1 ? 2 : 3;
    F.block(p, x0, 180, 74, 24, 9, lv === 3 ? R.stone : R.white, 0);
    for (let i = 0; i < n; i++) { const x = x0 + 74 * ((i + 0.5) / n); p.ellipse(x, 152, 8, 3, R.white[2], INK_SOFT); p.rect(x - 1, 145, 2, 5, R.metal[2]); p.box(x + 9, 148, 3, 5, c[1], INK_SOFT); }
  });
  if (level <= 3) { px.tintEllipse(96, 178, 13, 4, 0x4077ab, 0.25); px.tintEllipse(196, 182, 16, 4, 0x4077ab, 0.25); }
  if (level >= 9) { F.plant(px, 118, 142, 0.7, R.white, 4); F.plant(px, 236, 176, 0.9, R.white, 6); }
};

const nhaAn: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallPeach, R.wallPeach, R.wallWhite], accents: [R.flame, R.clay, R.leafCool], floors: [R.floorTan, R.floorTan, R.floorGrey] });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 36, 88, 'tree');
  px.box(36, 38, 92, 26, R.board[1], R.wood[2]); for (let i = 0; i < 3; i++) { px.rect(42, 44 + i * 6, [38, 46, 30][i] as number, 2, 0xf3f5f7); px.rect(110, 44 + i * 6, 12, 2, 0xf9c846); }
  // Quầy bếp: ba nồi lớn, khay thức ăn có kính che.
  prop(art, 28, 70, 116, 62, 128, (p) => { F.block(p, 34, 132, 100, 30, 8, lv === 3 ? R.metal : R.woodPale, 4); for (let i = 0; i < 4; i++) { p.box(40 + i * 23, 96, 18, 6, R.metal[1], INK_SOFT); p.rect(42 + i * 23, 96, 14, 3, [0xf3f5f7, 0x8fc04f, 0xd38c4b, 0xdc4a3a][i] as Hex); } if (level >= 3) p.poly([[38, 92], [130, 92], [126, 80], [42, 80]], R.glass[0], R.glass[3]); });
  px.box(150, 84, 20, WALL - 84, R.metal[1], INK); px.box(174, 84, 22, WALL - 84, R.metal[0], INK); disc(px, 185, 98, 6, R.metal[3]); art.fixtures.push({ kind: 'steam', x: 64, y: 90 }, { kind: 'steam', x: 110, y: 90 });
  if (level >= 5) F.aircon(px, 146, 42, 38);
  const wood = lv === 1 ? R.steelBlue : lv === 2 ? R.woodPale : R.wood;
  for (const [x, y, n] of [[34, 164, 0], [140, 168, 1], [52, 188, 2], [150, 190, 3]] as const) {
    prop(art, x - 6, y - 34, 90, 38, y - 3, (p) => { F.table(p, x, y, 72, 19, 9, wood, 0); for (let i = 0; i < 3; i++) { p.box(x + 8 + i * 22, y - 25, 13, 4, R.metal[0], INK_SOFT); p.dot(x + 11 + i * 22, y - 25, 0xffffff); p.dot(x + 16 + i * 22, y - 25, [0x8fc04f, 0xdc4a3a, 0xf9c846][(i + n) % 3] as Hex); } });
  }
};
const tuHoc: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallMint, R.wallBlue, R.wallCream], accents: [R.leafCool, R.blue, R.woodDark], floors: [R.floorTan, R.woodPale, R.wood] });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 36, 88, 'sky');
  px.box(100, 42, 62, 34, R.board[1], R.wood[2]); px.rect(107, 50, 26, 1, 0xf3f5f7); px.rect(107, 56, 40, 1, 0xf3f5f7); px.rect(107, 62, 20, 1, 0xf9c846); px.line(138, 66, 152, 52, 0xf3f5f7);
  F.bookcase(px, 32, WALL, 60, 70, lv === 1 ? R.wood : R.woodPale, 3, 4); F.bookcase(px, 170, WALL, 44, 70, lv === 1 ? R.wood : R.woodPale, 9, 4);
  if (level >= 4) F.aircon(px, 40, 38, 40); if (level >= 7) { for (let i = 0; i < 2; i++) F.monitor(px, 108 + i * 28, WALL - 2, true); }
  const wood = lv === 3 ? R.woodDark : R.woodPale;
  for (const [x, y, k] of [[36, 160, 1], [136, 162, 2], [60, 188, 3], [160, 190, 4]] as const) prop(art, x - 6, y - 44, 84, 48, y - 3, (p) => {
    F.table(p, x, y, 64, 21, 10, wood, 0); for (let i = 0; i < 3; i++) p.box(x + 6 + i * 20, y - 28 + (i % 2) * 2, 12, 4, [0x5a93c6, 0xfffdf4, 0xdc4a3a][(i + k) % 3] as Hex, INK_SOFT);
    if (level >= 2) { p.line(x + 32, y - 25, x + 32, y - 36, INK); p.poly([[x + 26, y - 34], [x + 38, y - 34], [x + 35, y - 39], [x + 29, y - 39]], R.leaf[2], INK); p.tintEllipse(x + 32, y - 27, 14, 4, 0xfff2b0, 0.45); }
  });
};
const sinhHoat: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallYellow, R.wallPeach, R.wallCream], accents: [R.clay, R.pinkCloth, R.wood], floors: [R.floorTan, R.woodPale, R.wood] });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 36, 88, 'tree');
  const tv = lv === 1 ? 34 : lv === 2 ? 46 : 58; px.box(96 - tv / 2 + 12, 48, tv, round(tv * 0.58), R.plastic[2], INK); px.rect(96 - tv / 2 + 14, 50, tv - 4, round(tv * 0.58) - 4, (x, y) => (y > 58 ? 0x669f40 : (x + y) % 11 === 0 ? 0xbfe3f0 : 0x68c0e0)); disc(px, 108, 60, 2, 0xffffff);
  F.block(px, 74, WALL, 66, 18, 6, R.wood, 3); px.box(80, WALL - 13, 14, 8, R.plastic[1], INK_SOFT);
  for (let i = 0; i < 6; i++) px.box(152 + (i % 3) * 17, 42 + Math.floor(i / 3) * 18, 14, 14, [0xfff0d0, 0xbfe3f0, 0xf6b3bd, 0xcfe8d2, 0xffe58a, 0xe6dcee][i] as Hex, INK_SOFT);
  F.locker(px, 166, WALL, 44, 34, R.woodPale); for (let i = 0; i < 4; i++) px.box(169 + i * 9, WALL - 45, 8, 6, [0xdc4a3a, 0x5a93c6, 0xf9c846, 0x8fc04f][i] as Hex, INK_SOFT);
  const sofa = (x: number, base: number, c: Ramp) => prop(art, x - 6, base - 44, 82, 48, base - 6, (p) => { F.shadow(p, x + 34, base, 40, 4); p.box(x, base - 38, 68, 22, c[1] as Hex, INK); p.box(x - 4, base - 28, 9, 26, c[2] as Hex, INK); p.box(x + 63, base - 28, 9, 26, c[2] as Hex, INK); p.box(x + 5, base - 19, 58, 14, c[0] as Hex, INK); p.line(x + 34, base - 18, x + 34, base - 6, c[3] as Hex); p.box(x + 9, base - 28, 12, 10, R.gold[1], INK_SOFT); });
  sofa(38, 172, lv === 1 ? R.clay : R.blue);
  // Bàn bóng bàn, về sau có thêm bàn bi lắc.
  prop(art, 124, 126, 104, 50, 166, (p) => { F.table(p, 130, 170, 84, 26, 16, [0x5aa58a, 0x3f8f74, 0x2f7560, 0x235b4a, 0x1a4437], 4); p.rect(130, 134, 88, 1, 0xffffff); p.rect(171, 122, 1, 14, INK); p.box(168, 124, 8, 14, 0xf3f5f7, INK_SOFT); p.ellipse(146, 136, 4, 3, R.red[1], INK); p.ellipse(198, 132, 4, 3, R.red[1], INK); });
  if (lv >= 2) prop(art, 44, 164, 46, 30, 188, (p) => { F.table(p, 48, 190, 36, 12, 8, R.woodPale, 0); p.box(54, 171, 10, 4, R.white[1], INK_SOFT); p.box(68, 168, 6, 7, R.red[1], INK_SOFT); });
  if (level >= 5) F.aircon(px, 36, 38, 38); if (level >= 8) F.plant(px, 230, 178, 1, R.white, 5);
};
const giatUi: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallBlue, R.wallWhite, R.wallWhite], accents: [R.blue, R.blue, R.steelBlue], floors: [R.floorGrey, R.floorGrey, R.floorTeal], wet: true });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 36, 88, 'sky');
  const n = Math.min(6, 2 + Math.ceil(level / 2)), dry = level >= 6;
  for (let i = 0; i < n; i++) { const x = 34 + i * 31; if (dry) { prop(art, x - 2, 46, 34, 82, 120, (p) => { washer(p, x, 124); F.block(p, x, 91, 26, 30, 0, R.metal, 0); disc(p, x + 13, 77, 9, R.plastic[1]); disc(p, x + 13, 77, 7, R.flame[0]); p.ellipse(x + 13, 79, 4, 3, R.white[1]); }); } else prop(art, x - 2, 80, 34, 48, 120, (p) => washer(p, x, 124, R.white, i % 2)); }
  if (!dry) { px.rect(36, 74, 150, 3, R.woodPale[2]); for (let i = 0; i < 7; i++) px.box(40 + i * 20, 62, 8, 12, [R.blue[1], R.pinkCloth[1], R.leaf[1]][i % 3] as Hex, INK_SOFT); }
  prop(art, 40, 134, 100, 48, 174, (p) => { F.table(p, 46, 178, 84, 24, 12, R.white, 0); p.box(54, 142, 20, 9, R.blue[0], INK_SOFT); p.box(56, 136, 17, 7, 0xffffff, INK_SOFT); p.box(92, 140, 22, 10, R.pinkCloth[0], INK_SOFT); });
  for (const [x, c] of [[164, R.leafCool], [196, R.pinkCloth]] as const) prop(art, x - 4, 148, 34, 38, 180, (p) => { p.poly([[x, 162], [x + 24, 162], [x + 21, 182], [x + 3, 182]], (i, j) => ((i + j) % 5 === 0 ? c[3] : c[1]) as Hex, INK); p.ellipse(x + 12, 160, 11, 5, 0xffffff, INK_SOFT); p.ellipse(x + 8, 158, 6, 4, c[0], INK_SOFT); });
};
const tapHoa: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallYellow, R.wallYellow, R.wallWhite], accents: [R.red, R.red, R.leafCool], floors: [R.floorTan, R.floorGrey, R.floorGrey] });
  const goods = (x: number, y: number, sw: number, rows: number, seed: number) => { px.box(x, y, sw, rows * 21 + 4, R.woodPale[2], INK); for (let r = 0; r < rows; r++) { px.rect(x + 2, y + 3 + r * 21, sw - 4, 17, R.woodDark[2]); for (let i = 0; i < Math.floor((sw - 6) / 8); i++) { const c = [0xdc4a3a, 0xf9c846, 0x5a93c6, 0x8fc04f, 0xe78c9d, 0xf3f5f7, 0xffa84f][Math.floor(hash2(i, r, seed) * 7)] as Hex, h = 9 + round(hash2(r, i, seed) * 5); px.box(x + 3 + i * 8, y + 20 + r * 21 - h, 7, h, c, INK_SOFT); px.rect(x + 5 + i * 8, y + 23 + r * 21 - h, 3, 2, 0xffffff); } } };
  goods(34, 54, 62, 3, 2); goods(100, 54, 54, 3, 5);
  prop(art, 160, 46, 60, 82, 122, (p) => { for (let i = 0; i < (lv === 1 ? 1 : 2); i++) { const x = 164 + i * 27; F.block(p, x, 124, 24, 66, 5, R.red, 2); p.box(x + 3, 62, 18, 52, R.glass[1], INK); for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) p.box(x + 4 + k * 4, 66 + r * 12, 3, 8, [0xe2432f, 0x8fc04f, 0xf9693a, 0x3f93bd][(k + r) % 4] as Hex, INK_SOFT); } });
  prop(art, 34, 126, 122, 56, 172, (p) => { F.block(p, 40, 176, 106, 32, 10, lv === 3 ? R.white : R.wood, 4); for (let i = 0; i < 5; i++) { p.box(48 + i * 12, 129 + (i % 2) * 2, 9, 10, R.glass[0], INK_SOFT); p.rect(49 + i * 12, 133 + (i % 2) * 2, 7, 5, [0xdc4a3a, 0xf9c846, 0x8fc04f, 0xe78c9d, 0xffa84f][i] as Hex); } p.box(118, 126, 18, 12, R.plastic[1], INK); p.rect(120, 128, 14, 5, R.screen[1]); });
  prop(art, 176, 140, 50, 46, 182, (p) => { p.box(182, 160, 36, 24, R.clay[1], INK); for (let i = 0; i < 6; i++) p.box(184 + (i % 3) * 11, 150 + Math.floor(i / 3) * 7, 10, 8, [0xf9c846, 0xdc4a3a, 0x8fc04f][i % 3] as Hex, INK_SOFT); });
  if (level >= 5) F.aircon(px, 100, 36, 40);
};
const phongTruc: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallWhite, R.wallMint, R.wallWhite], accents: [R.leafCool, R.leafCool, R.steelBlue], floors: [R.floorGrey, R.floorGrey, R.floorGrey] });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 36, 88, 'sky');
  // Bảng chìa khóa, sổ điểm danh, đồng hồ 22 giờ.
  px.box(38, 44, 54, 30, R.woodPale[1], R.wood[3]); for (let i = 0; i < 12; i++) { const x = 42 + (i % 6) * 8, y = 49 + Math.floor(i / 6) * 12; px.dot(x + 2, y, INK); px.rect(x + 1, y + 1, 3, 5, R.gold[1]); }
  disc(px, 110, 56, 9, 0xffffff); px.line(110, 56, 105, 51, INK); px.line(110, 56, 110, 49, INK);
  // Tủ thuốc.
  px.box(132, 46, 40, 40, 0xffffff, INK); px.rect(149, 50, 6, 14, 0xdc4a3a); px.rect(145, 54, 14, 6, 0xdc4a3a); for (let i = 0; i < 6; i++) px.box(135 + i * 6, 71, 4, 10, [R.glass[1], R.clay[1], R.white[2]][i % 3] as Hex, INK_SOFT);
  if (level >= 4) F.aircon(px, 178, 40, 36);
  F.locker(px, 34, WALL, 48, 38, R.steelBlue);
  prop(art, 132, 92, 96, 60, 142, (p) => { const x = 138, b = 146; F.shadow(p, x + 38, b, 42, 4); p.box(x, b - 16, 78, 5, R.metal[1], INK); mattress(p, x + 1, b - 17, 76, R.white); for (const lx of [x + 1, x + 74]) p.box(lx, b - 28, 3, 28, R.metal[2], INK); });
  if (lv >= 2) prop(art, 124, 86, 20, 66, 143, (p) => { p.rect(131, 92, 2, 54, R.metal[2]); p.box(128, 94, 8, 12, R.glass[0], INK_SOFT); p.line(126, 147, 138, 147, INK); });
  prop(art, 36, 122, 88, 62, 176, (p) => { F.block(p, 42, 180, 70, 28, 11, lv === 3 ? R.woodDark : R.wood, 3); p.box(50, 138, 22, 5, 0xfffdf4, INK_SOFT); p.box(80, 130, 12, 12, R.red[2], INK); p.rect(82, 132, 8, 3, 0xffffff); p.box(98, 134, 6, 8, 0xffffff, INK_SOFT); });
  if (level >= 7) prop(art, 176, 142, 44, 44, 182, (p) => { F.monitor(p, 184, 172, true, true); F.block(p, 178, 186, 38, 14, 6, R.woodPale, 2); });
};
/** Ô chưa xây: tường gạch thô và ít vật liệu. */
const trong: Painter = (px, w, _lv, art) => {
  F.roomShell(px, w, R.cement, R.cement, 'cement', 0.8);
  px.rect(F.INSET + 1, 0, w - F.INSET * 2 - 1, F.FLOOR_LINE, (x, y) => { const n = hash2(x >> 4, y >> 4, 5) * 0.4 + Math.abs(x / w - 0.5) + y / 200; if (n < 0.46) return null; const row = Math.floor(y / 7), bx = x + (row % 2) * 7; return (y % 7 === 0 || bx % 14 === 0 ? R.cement[2] : mixHex(R.brick[0], R.brick[1], hash2(Math.floor(bx / 14), row, 3))) as Hex; });
  prop(art, 40, 140, 64, 42, 178, (p) => { for (let i = 0; i < 9; i++) p.box(46 + (i % 5) * 11 + (i > 4 ? 6 : 0), i > 4 ? 164 : 172, 11, 8, R.brick[1], INK); });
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
export function paintDryingYard(level: number): Px {
  const px = finePx(220, 110), rows = level >= 7 ? 3 : level >= 4 ? 2 : 1;
  if (level >= 5) { px.poly([[4, 22], [214, 22], [206, 8], [14, 8]], (x) => (x % 22 < 2 ? R.metal[2] : R.glass[1]), INK); }
  for (let r = 0; r < rows; r++) {
    const y = 34 + r * 22, x0 = 10 + r * 4, x1 = 210 - r * 4;
    for (const x of [x0, x1 - 3]) { px.box(x, y - 8, 4, 74 - r * 6, R.metal[2], INK); px.rect(x - 4, y - 6, 12, 2, R.metal[3]); }
    px.rect(x0 + 2, y - 4, x1 - x0 - 4, 1, INK_SOFT);
    for (let i = 0; i < 11; i++) {
      const x = x0 + 12 + i * 17, c = [R.white, R.blue, R.white, R.pinkCloth, R.white, R.navy, R.leafCool][Math.floor(hash2(i, r, level) * 7)] as Ramp, kind = hash2(r, i, 9);
      px.dot(x + 2, y - 5, R.red[1]); px.dot(x + 9, y - 5, R.red[1]);
      if (kind < 0.5) px.poly([[x, y - 3], [x + 4, y - 4], [x + 8, y - 4], [x + 12, y - 3], [x + 13, y + 3], [x + 10, y + 3], [x + 10, y + 15], [x + 2, y + 15], [x + 2, y + 3], [x - 1, y + 3]], c[1] as Hex, INK_SOFT);
      else if (kind < 0.8) { px.poly([[x + 1, y - 3], [x + 11, y - 3], [x + 11, y + 17], [x + 7, y + 17], [x + 6, y + 3], [x + 5, y + 17], [x + 1, y + 17]], R.navy[1], INK_SOFT); } else towel(px, x + 2, y - 4, c);
    }
  }
  for (let i = 0; i < 2; i++) { px.poly([[60 + i * 70, 100], [82 + i * 70, 100], [79 + i * 70, 108], [63 + i * 70, 108]], [R.blue[1], R.pinkCloth[1]][i] as Hex, INK); }
  return px;
}
/** Sân chơi nội khu: mặt sân, vạch kẻ, lưới cầu lông; bậc cao thêm bảng rổ và ghế đá. 300 × 96, vẽ nằm trên mặt đất. */
export function paintDormCourt(level: number): Px {
  const px = finePx(300, 60), c = level >= 7 ? R.blue : level >= 4 ? R.leafCool : R.clay;
  px.poly([[26, 4], [286, 4], [298, 56], [6, 56]], (x, y) => ((x * 3 + y * 5) % 41 === 0 ? c[0] : c[1]) as Hex, INK_SOFT);
  const line = (a: Pt, b: Pt) => px.line(a[0], a[1], b[0], b[1], 0xfff6e0, 1);
  line([40, 9], [272, 9]); line([24, 50], [280, 50]); line([40, 9], [24, 50]); line([272, 9], [280, 50]); line([152, 9], [152, 50]); line([32, 29], [276, 29]);
  return px;
}
export function paintCourtGear(level: number): Px {
  const px = finePx(300, 110);
  for (const x of [150]) { px.box(x, 34, 3, 60, R.metal[2], INK); px.poly([[x - 1, 38], [x + 5, 46], [x + 5, 74], [x - 1, 62]], (i, j) => ((i + j) % 3 === 0 ? 0xffffff : null), INK_SOFT); }
  if (level >= 4) for (const [x, d] of [[12, 1], [286, -1]] as const) { px.box(x, 14, 4, 84, R.metal[3], INK); px.box(x + (d > 0 ? 4 : -14), 12, 15, 20, 0xffffff, INK); px.rect(x + (d > 0 ? 7 : -11), 20, 8, 7, R.red[1]); px.rect(x + (d > 0 ? 18 : -22), 32, 10, 2, R.flame[1]); for (let i = 0; i < 4; i++) px.line(x + (d > 0 ? 19 : -21) + i * 3, 34, x + (d > 0 ? 20 : -20) + i * 2, 42, 0xf3f5f7); }
  return px;
}
