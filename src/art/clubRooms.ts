import type { SocietyId } from '../types';
import * as F from './roomKit';
import type { Hex, Pt, Px } from './px';
import { hash2, mixHex } from './px';
import { INK, INK_SOFT, R } from './ramps';
import { prop, shell, type Painter } from './rooms';

/** Phòng câu lạc bộ: cùng một căn phòng hẹp, câu lạc bộ nào dọn vào thì bày đồ của câu lạc bộ ấy. Tọa độ tính theo kích thước thật 256 × 196. */

const WALL = 124;
const star = F.star, bunting = F.bunting, speaker = F.speaker, micStand = F.micStand, guitar = F.guitar;
const disc = (px: Px, x: number, y: number, r: number, fill: Hex, line: Hex = INK): void => px.ellipse(x, y, r, r, fill, line);
/** Khung tranh, bằng khen dán thành hàng. */
const papers = (px: Px, x: number, y: number, n: number, colors: readonly Hex[]): void => { for (let i = 0; i < n; i++) { const X = x + i * 15, Y = y + (i % 2) * 3; px.slab(X, Y, 12, 15, 2, colors[i % colors.length] as Hex, 0xc9b7a4, 0.5); F.scribble(px, X + 2.5, Y + 6, 7, i + n, 0xb3a49c); F.scribble(px, X + 2.5, Y + 9.5, 5, i + 9, 0xb3a49c); F.pin(px, X + 6, Y + 1); } };
const ball = (px: Px, x: number, y: number, r: number, c: Hex, dark: Hex): void => F.ball(px, x, y, r, c, dark);
const frame = (px: Px, x: number, y: number, w: number, h: number, sky: Hex, land: Hex, line: Hex = R.wood[3]): void => { px.part(INK, (p) => p.slab(x + 0.5, y + 0.5, w - 1, h - 1, 2, line)); px.slab(x + 2, y + 2, w - 4, h - 4, 1.4, (i, j) => { const u = (i - x) / w, v = (j - y) / h; return v > 0.76 + Math.sin(u * 5 + x) * 0.07 ? land : v > 0.6 + Math.cos(u * 6 + x) * 0.12 ? mixHex(land, sky, 0.45) : Math.hypot((u - 0.7) * w, (v - 0.28) * h) < 3 ? 0xfff6d0 : sky; }, undefined, 1, true); };
const cup = (px: Px, x: number, y: number, c: Hex = 0xffffff): void => px.part(INK_SOFT, (p) => { p.ring(x + 6, y + 3, 2.2, 2, 0.8, c); p.slab(x, y, 6, 6, 1.8, (_, j) => (j < y + 1.4 ? mixHex(c, 0xffffff, 0.4) : c), undefined, 1, true); });
/** Hộp giấy có băng keo và nắp bo tròn. */
const carton = (p: Px, x: number, y: number, w: number, h: number, c: Hex, tape: Hex): void => { p.part(INK, (q) => q.slab(x + 1, y + 1, w - 2, h - 2, 2, (_, j) => (j < y + 3.4 ? mixHex(c, 0xffffff, 0.25) : c), undefined, 1, true)); p.slab(x + w / 2 - 1.5, y + 1, 3, h - 2, 0.8, tape); };
/** Quả địa cầu trên đế, có vành đồng ôm quanh. */
const globe = (px: Px, x: number, base: number, r: number): void => { px.part(INK, (p) => { p.ring(x + 0.3, base - r - 2, r + 2, r + 2, 1, R.gold[1]); p.slab(x - 0.5, base - 3, 2, 3, 0.8, R.gold[2]); p.slab(x - r * 0.5, base - 1.5, r + 1, 1.8, 0.9, R.gold[1]); }); px.part(INK, (p) => p.slab(x - r + 0.5, base - r * 2 - 1.6, r * 2 - 1, r * 2 - 1, r, F.mapFill(x, base, 11), undefined, 1, true)); px.slab(x - r * 0.55, base - r * 1.7 - 2, r * 0.4, r * 0.3, r * 0.15, 0xffffff); };
/** Dấu cộng y tế đầu tròn. */
const cross = (px: Px, x: number, y: number, r: number): void => { px.slab(x - r * 0.34, y - r, r * 0.68, r * 2, r * 0.2, 0xee6b5b); px.slab(x - r, y - r * 0.34, r * 2, r * 0.68, r * 0.2, 0xee6b5b); };
/** Bàn dài giữa phòng, có mặt bàn để bày đồ của câu lạc bộ. */
const desk = (art: Parameters<Painter>[3], x: number, base: number, w: number, ramp: Parameters<typeof F.table>[6], top: (p: Px, y: number) => void, up = 46): void => prop(art, x - 8, base - 34 - up, w + 26, 40 + up, base - 2, (p) => { F.table(p, x, base, w, 23, 15, ramp, 2); top(p, base - 30); });
const seat = (art: Parameters<Painter>[3], x: number, base: number, ramp: Parameters<typeof F.stool>[3]): void => prop(art, x - 10, base - 20, 22, 25, base - 4, (p) => F.stool(p, x, base, ramp));
const chair = (art: Parameters<Painter>[3], x: number, base: number, dir: 1 | -1, ramp: Parameters<typeof F.chairSide>[4]): void => prop(art, x - 6, base - 38, 30, 44, base - 4, (p) => F.chairSide(p, x, base, dir, ramp));

/** Phòng chưa có ai dọn vào: bàn ghế gấp, thùng giấy và tấm bảng ghi "chờ thành lập". */
const empty: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallCream, R.wallWhite, R.wallCream], accents: [R.steelBlue, R.steelBlue, R.wood], floors: [R.floorGrey, R.floorGrey, R.woodPale] });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 36, 92, 'tree');
  px.part(INK, (p) => p.slab(85, 44, 86, 40, 4, R.metal[0])); px.slab(87, 46, 82, 36, 2.6, 0xfffdf8); for (let i = 0; i < 3; i++) F.scribble(px, 95, 56 + i * 9, [52, 62, 38][i] as number, i + 4, 0xb9c3d0); px.part(INK_SOFT, (p) => p.slab(150, 81, 13, 3.5, 1.6, R.blue[0]));
  px.part(INK, (p) => { for (let i = 0; i < 3; i++) p.slab(40 + i * 8, WALL - 40 + i, 6, 39, 2, (x) => (x < 42 + i * 8 ? mixHex(R.woodPale[0], 0xffffff, 0.35) : R.woodPale[1]), undefined, 1, true); });
  prop(art, 168, 122, 60, 46, 164, (p) => { F.shadow(p, 197, 166, 26, 3); carton(p, 174, 142, 26, 24, 0xe0a56a, 0xf6d9a8); carton(p, 199, 148, 21, 18, 0xecb87e, 0xf6d9a8); carton(p, 178, 128, 19, 15, 0xecb87e, 0xf6d9a8); F.heart(p, 187.5, 157, 2.4, 0xc9825a); });
};

const theThao: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallBlue, R.wallBlue, R.wallWhite], accents: [R.blue, R.blue, R.red], floors: [R.floorTeal, R.floorTeal, R.woodPale] });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 36, 92, 'tree');
  // Áo đấu treo tường, huy hiệu đội.
  for (let i = 0; i < 3; i++) { const x = 40 + i * 26, c = [R.red, R.blue, R.gold][i] as typeof R.red; px.part(INK, (p) => { p.poly([[x, 47], [x + 5, 42], [x + 14, 42], [x + 19, 47], [x + 16, 53], [x + 14, 51], [x + 5, 51], [x + 3, 53]], c[0]); p.slab(x + 4, 43, 11, 24, 2.6, c[0]); p.ellipse(x + 9, 42, 3, 1.8, mixHex(c[2], INK, 0.2)); }); px.slab(x + 7, 49, 5, 10, 1.6, 0xfffaf0); px.slab(x + 4.5, 62, 10, 1.5, 0.7, 0xfffaf0); }
  px.part(INK, (p) => p.poly([[128, 42], [156, 42], [156, 58], [150, 67], [142, 72], [134, 67], [128, 58]], 0xfbd266)); px.poly([[130.5, 44.5], [153.5, 44.5], [153.5, 57], [148.5, 65], [142, 69], [135.5, 65], [130.5, 57]], R.blue[1]); star(px, 142, 55, 7.5, 0xfbd266);
  papers(px, 166, 44, 3, [0xfff0d0, 0xfbfaf4]);
  // Tủ đồ ba ngăn và giá vợt.
  F.locker(px, 32, WALL, 60, 46, lv === 3 ? R.red : R.steelBlue); if (lv >= 2) { F.trophy(px, 46, WALL - 47, 0.9); F.trophy(px, 66, WALL - 47, 1.1); }
  for (let i = 0; i < 3; i++) { const x = 112 + i * 15, c = [0xee6b5b, 0x7fb2dc, 0x8fd08a][i] as Hex; px.slab(x - 5, 84, 11, 15, 5, (a, b) => ((a * 2) % 3 < 0.8 || (b * 2) % 3 < 0.8 ? 0xffffff : 0xe3efe9), c, 1, true); px.part(INK, (p) => p.slab(x - 0.5, 99, 2, 14, 0.9, c)); }
  // Sọt bóng.
  prop(art, 150, 116, 56, 54, 162, (p) => { F.shadow(p, 177, 166, 23, 3); ball(p, 165, 136, 7, 0xf0a05e, R.clay[4]); ball(p, 191, 137, 6.4, R.gold[1], R.gold[3]); ball(p, 178, 133, 8, 0xffffff, 0x8b939b); p.part(INK, (q) => q.slab(156, 139, 42, 27, 5, (i, j) => { const u = (((i + j) % 7) + 7) % 7, v = (((i - j) % 7) + 7) % 7; return j < 142 || u < 1.2 || v < 1.2 ? 0xcfdde4 : 0x9db2bf; }, undefined, 1, true)); });
  prop(art, 44, 140, 76, 34, 166, (p) => { F.shadow(p, 80, 168, 32, 3); p.part(INK, (q) => { for (const x of [55, 101]) q.slab(x, 156, 4, 12, 1.6, R.metal[1]); }); F.block(p, 50, 162, 60, 6, 8, R.wood, 0); });
  if (lv === 3) prop(art, 206, 118, 30, 62, 170, (p) => { p.part(INK, (q) => { q.slab(219, 126, 3, 46, 1.4, R.metal[1]); q.slab(211, 170, 19, 3, 1.4, R.plastic[0]); }); for (const [y, c] of [[132, 0xee6b5b], [146, 0x7fb2dc], [160, 0xfbd266]] as const) p.part(INK, (q) => { q.slab(212, y + 1.5, 17, 2, 1, R.metal[0]); for (const x of [211, 225]) q.slab(x, y - 1, 4.5, 7, 2, c); }); });
};

const myThuat: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallPeach, R.wallCream, R.wallWhite], accents: [R.clay, R.leafCool, R.purple], floors: [R.floorTan, R.wood, R.woodPale] });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 34, 92, 'sky');
  frame(px, 36, 42, 34, 26, 0xbfe3f0, 0x8fc04f); frame(px, 76, 46, 24, 30, 0xffd9a0, 0xcb6b80, R.gold[3]); F.poster(px, 106, 42, 30, 26, 'art'); frame(px, 142, 44, 36, 24, 0xe6dcee, 0x5a93c6);
  if (lv >= 2) { frame(px, 184, 42, 26, 32, 0xfff0d0, 0xe2432f, R.gold[3]); }
  // Kệ màu: từng hũ bột màu xếp hàng.
  F.locker(px, 34, WALL, 64, 34, R.woodPale); for (let i = 0; i < 8; i++) { const c = [0xee6b5b, 0xfbd266, 0x7fb2dc, 0xa3cf72, 0xb99ad4, 0xf5a3b4, 0xfdb35f, 0x5fae88][i] as Hex; px.part(INK_SOFT, (p) => { p.slab(37 + i * 7, WALL - 43, 6, 8, 1.8, c); p.slab(37.5 + i * 7, WALL - 45, 5, 2.5, 1, 0xfffdf6); }); }
  px.part(INK, (p) => { for (let i = 0; i < 5; i++) { const x = 113 + i * 4, y = WALL - 35 + (i % 2) * 4; p.curve([[115 + i * 3, WALL - 16], [x, y + 3]], R.wood[1], 1.4); p.slab(x - 1, y - 2, 3, 6, 1.4, [0xee6b5b, 0x7fb2dc, 0xfbd266, 0xa3cf72, 0xb99ad4][i] as Hex); } }); px.part(INK, (p) => p.slab(112, WALL - 21, 18, 20, 4, (x) => (x < 115 ? 0xf0b394 : 0xe0977a), undefined, 1, true)); F.heart(px, 121, WALL - 11, 2.6, 0xfff0e4);
  // Hai giá vẽ, một bức còn ướt.
  const easel = (x: number, base: number, kind: number) => prop(art, x - 4, base - 66, 44, 70, base - 2, (p) => F.easel(p, x, base, 34, kind ? 1 : 2));
  easel(50, 172, 1); if (lv >= 2) easel(186, 170, 0);
  desk(art, 104, 168, 58, R.woodPale, (p, y) => { p.part(INK_SOFT, (q) => q.ellipse(120, y, 9, 4.6, R.woodPale[0])); for (let i = 0; i < 4; i++) p.ellipse(114.5 + i * 3.8, y - 1 + (i % 2) * 2, 1.3, 1.1, [0xee6b5b, 0x7fb2dc, 0xfbd266, 0xa3cf72][i] as Hex); for (let i = 0; i < 3; i++) p.part(INK_SOFT, (q) => { q.curve([[142.5 + i * 2, y - 4], [140 + i * 4, y - 15]], R.wood[1], 1); q.slab(139 + i * 4, y - 18, 2.5, 4, 1.2, [0xee6b5b, 0x7fb2dc, 0xfbd266][i] as Hex); }); p.part(INK_SOFT, (q) => q.slab(140, y - 8, 9, 9, 2.4, 0xcfeaf2)); });
  // Vết màu dây ra sàn, kỷ niệm của khóa trước.
  for (const [x, y, c] of [[96, 184, 0x5a93c6], [102, 187, 0xf9c846], [176, 182, 0xe78c9d]] as const) px.tintEllipse(x, y, 4, 2, c, 0.6);
};

const co: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallMint, R.wallMint, R.wallCream], accents: [R.green, R.green, R.woodDark], floors: [R.wood, R.floorGrey, R.wood] });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 36, 92, 'tree');
  // Bàn cờ treo tường để giảng thế cờ.
  px.part(INK, (p) => p.slab(92, 40, 62, 50, 3.5, R.wood[1])); px.slab(95, 43, 56, 42, 1.6, (i, j) => ((Math.floor((i - 95) / 7) + Math.floor((j - 43) / 7)) % 2 ? 0xb47a4e : 0xfbe6bd));
  for (const [c, r, light] of [[1, 5, 1], [3, 4, 1], [4, 1, 0], [6, 2, 0], [5, 5, 1], [2, 0, 0]] as const) { px.ellipse(98 + c * 7, 46 + r * 7, 2.6, 2.6, light ? 0xb9a08a : 0x4a3f4c); px.ellipse(97.8 + c * 7, 45.6 + r * 7, 2, 2, light ? 0xffffff : 0x6a5c6c); }
  F.poster(px, 36, 42, 26, 32, 'chart'); papers(px, 164, 44, 3, [0xfff0d0, 0xe4eef6]);
  F.bookcase(px, 34, WALL, 46, 44, lv === 3 ? R.woodDark : R.wood, 8, 3); if (lv >= 2) { F.trophy(px, 170, WALL - 26, 0.9); } F.block(px, 160, WALL, 40, 22, 5, R.wood, 2);
  const board = (x: number, base: number, kind: number) => desk(art, x, base, 40, R.wood, (p, y) => {
    p.poly([[x + 6, y + 5], [x + 33, y + 5], [x + 36, y - 5], [x + 10, y - 5]], kind ? R.gold[0] : R.wood[4], INK_SOFT);
    if (kind) for (let i = 0; i < 4; i++) p.line(x + 11 + i * 7, y + 4, x + 14 + i * 7, y - 4, R.wood[3]); else for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) p.rect(x + 10 + i * 6 + j, y + 2 - j * 3, 5, 2, 0xf2d9a8);
    for (let i = 0; i < 5; i++) { const X = x + 11 + i * 5, Y = y - 4 + (i % 3) * 3; if (kind) { p.ellipse(X, Y + 0.4, 2.2, 1.8, 0xc99a5c); p.ellipse(X, Y - 0.4, 2.2, 1.8, 0xfff0d0); p.ellipse(X, Y - 0.4, 1, 0.8, i % 2 ? 0xe2553f : 0x4a3f4c); } else p.part(INK_SOFT, (q) => { q.slab(X - 0.5, Y - 1, 3, 2, 0.8, i % 2 ? 0xffffff : 0x6a5c6c); q.ellipse(X + 0.5, Y - 2.6, 1.2, 1.4, i % 2 ? 0xffffff : 0x6a5c6c); }); }
  });
  board(58, 172, 0); board(150, 176, 1);
  seat(art, 46, 172, R.wood); seat(art, 112, 172, R.wood); seat(art, 138, 176, R.wood); seat(art, 204, 176, R.wood);
};

const sach: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallCream, R.wallPeach, R.wallCream], accents: [R.brick, R.brick, R.woodDark], floors: [R.wood, R.floorTan, R.wood] });
  F.sideWindow(px, w, 'right', 0.12, 0.84, 34, 94, 'tree');
  const wood = lv === 3 ? R.woodDark : R.wood;
  F.bookcase(px, 32, WALL, 58, lv === 1 ? 56 : 74, wood, 3, lv === 1 ? 3 : 4); F.bookcase(px, 94, WALL, 40, lv === 3 ? 74 : 40, wood, 7, lv === 3 ? 4 : 2);
  // Thơ chép tay kẹp dây, tranh bìa sách.
  px.curve(Array.from({ length: 13 }, (_, i): Pt => [142 + i * 6, 48.5 + Math.sin((i * 6) / 23) * 3]), 0x9a7a66, 1);
  for (let i = 0; i < 5; i++) { const X = 145 + i * 14, Y = 50 + (i % 2) * 2; px.slab(X, Y, 11, 16, 2, [0xfff6e0, 0xfbe3cf, 0xfffdf6, 0xe4eef6, 0xfff0d0][i] as Hex, 0xc9b7a4, 0.5); for (let k = 0; k < 3; k++) F.scribble(px, X + 2, Y + 5 + k * 3.4, 6 + ((i + k) % 2), i * 3 + k, 0xb09c8c); px.part(INK_SOFT, (p) => p.slab(X + 4.5, Y - 2.5, 2, 5, 0.8, R.wood[0])); }
  px.part(INK, (p) => p.slab(146, 76, 60, 14, 4, wood[1])); F.scribble(px, 154, 81.5, 44, 4, 0xfff0d0); F.scribble(px, 160, 86, 30, 9, 0xfff0d0);
  F.block(px, 150, WALL, 52, 26, 6, wood, 2); F.books(px, 155, WALL - 30, 27, 14, 5); F.plant(px, 192, WALL - 32, 0.5, R.white, 4);
  // Ghế bành đọc sách và chiếc đèn đứng.
  prop(art, 40, 132, 36, 46, 168, (p) => F.armchair(p, 48, 174, 1, lv === 1 ? R.wood : R.leafCool)); prop(art, 184, 130, 36, 46, 168, (p) => F.armchair(p, 188, 174, -1, lv === 1 ? R.wood : R.brick));
  desk(art, 98, 174, 60, wood, (p, y) => { p.part(INK_SOFT, (q) => { q.poly([[112, y + 3], [120, y + 1.4], [127, y + 2], [127, y - 4.5], [120, y - 5.4], [113, y - 5]], 0xfffdf6); q.poly([[127, y + 2], [134, y + 1.4], [142, y + 3], [141, y - 5], [134, y - 5.4], [127, y - 4.5]], 0xfff6e4); }); for (let k = 0; k < 2; k++) { F.scribble(p, 115, y - 2.4 + k * 2.4, 9, k, 0xb9a99c); F.scribble(p, 129.5, y - 2.4 + k * 2.4, 9, k + 3, 0xb9a99c); } cup(p, 148, y - 4, 0xb8724f); p.part(INK_SOFT, (q) => { q.slab(101, y - 3, 10, 4, 1.4, 0x7fb2dc); q.slab(102, y - 6.5, 10, 4, 1.4, 0xee6b5b); }); });
  if (lv >= 2) prop(art, 76, 104, 24, 64, 160, (p) => { F.floorLamp(p, 87, 163, 54); });
};

const thienNguyen: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallMint, R.wallMint, R.wallCream], accents: [R.leafCool, R.leafCool, R.leafCool], floors: [R.floorTan, R.floorTeal, R.woodPale] });
  F.sideWindow(px, w, 'right', 0.12, 0.84, 34, 94, 'tree');
  // Cây việc tốt: mỗi chiếc lá là một buổi đi.
  px.part(INK, (p) => { p.curve([[70, 98], [69, 84], [71, 72], [70, 60]], R.bark[0], 5); p.curve([[70, 80], [62, 70], [55, 62]], R.bark[0], 2.6); p.curve([[71, 76], [79, 67], [87, 59]], R.bark[0], 2.6); p.slab(63, 96, 15, 4, 2, R.bark[1]); });
  for (let i = 0; i < 9 + lv * 5; i++) { const a = i * 2.4, r = 5 + Math.sqrt(i) * 5.2, x = 70 + Math.cos(a) * r, y = 56 + Math.sin(a) * r * 0.6; px.ellipse(x, y, 3.8, 3.8, R.leaf[2]); px.ellipse(x, y, 3.2, 3.2, [R.leaf[1], R.leaf[0], R.leafCool[0], 0xffd9a0, 0xf9b6c4][i % 5] as Hex); if (i % 5 > 2) F.heart(px, x + 0.2, y, 1.4, 0xffffff); }
  F.poster(px, 112, 42, 34, 24, 'photo'); F.poster(px, 152, 42, 28, 30, 'cert'); px.slab(186, 44, 24, 28, 2.6, 0xfff9ea, R.leafCool[1], 1); F.heart(px, 198, 58, 7, 0xee6b5b);
  // Ba thùng phân loại rác, kệ cây giống.
  for (let i = 0; i < 3; i++) { const c = [R.leafCool, R.gold, R.blue][i] as typeof R.blue; const x = 112 + i * 22; px.part(INK, (p) => { p.slab(x + 1, WALL - 30, 16, 29, 4, (a) => (a < x + 3.5 ? c[0] : a > x + 14 ? mixHex(c[1], c[2], 0.7) : c[1]), undefined, 1, true); p.slab(x - 0.5, WALL - 34, 19, 5.5, 2.6, c[0]); }); px.ellipse(x + 8.5, WALL - 16, 4.4, 4.4, 0xfffaf0); px.ring(x + 8.8, WALL - 15.7, 2.8, 2.8, 1, c[2]); }
  if (lv >= 2) { F.locker(px, 182, WALL, 30, 30, R.woodPale); F.plant(px, 190, WALL - 31, 0.5, R.brick, 2); F.plant(px, 204, WALL - 31, 0.6, R.brick, 9); }
  // Thùng quà đang gói.
  prop(art, 34, 122, 60, 54, 166, (p) => { F.shadow(p, 64, 168, 28, 3); carton(p, 40, 144, 30, 24, 0xe0a56a, 0xee6b5b); carton(p, 66, 150, 22, 18, 0xecb87e, 0x7fb2dc); carton(p, 44, 130, 22, 15, 0xecb87e, 0xfbd266); F.heart(p, 48, 157, 2.4, 0xfff3e0); });
  desk(art, 112, 172, 64, R.woodPale, (p, y) => { p.part(INK_SOFT, (q) => { q.slab(119, y - 13, 18, 6, 2.6, 0x9cc9ea); q.slab(118, y - 8, 20, 10, 3, 0xf7a9ba); }); p.part(INK_SOFT, (q) => q.slab(146, y - 6, 12, 8, 2, 0xfffdf6)); F.heart(p, 152, y - 2, 2, 0xee6b5b); F.plant(p, 168, y + 2, 0.45, R.brick, 5); });
};

const phatThanh: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallLilac, R.wallBlue, R.wallBlue], accents: [R.navy, R.navy, R.navy], floors: [R.floorTan, R.floorGrey, R.wood] });
  F.sideWindow(px, w, 'right', 0.16, 0.82, 36, 92, 'sky');
  const foam = lv === 1 ? R.steelBlue : R.navy;
  for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) { const x = 34 + c * 14, y = 40 + r * 13; if (lv === 1 && hash2(c, r, 3) > 0.7) continue; F.foam(px, x, y, 13, 12, (r + c) % 2 ? foam : R.steelBlue); }
  px.part(INK, (p) => p.slab(76, 46, 40, 13, 4, (_, y) => (y < 48 ? 0xf7917f : 0xe2553f), undefined, 1, true)); F.scribble(px, 83, 52.5, 26, 6, 0xfff0d0);
  papers(px, 168, 44, 3, [0xfff0d0, 0xfbfaf4, 0xe4eef6]); F.wallClock(px, 190, 78, 10);
  speaker(px, 34, WALL, 34); speaker(px, 186, WALL, 34); F.locker(px, 62, WALL, 40, 26, R.metal); for (let i = 0; i < 6; i++) px.dot(68 + i * 5, WALL - 20, i % 2 ? 0x55d06a : 0xf9693a);
  // Bàn dẫn chương trình với hai mi crô, bàn trộn tiếng.
  desk(art, 84, 172, 84, lv === 3 ? R.woodDark : R.wood, (p, y) => {
    p.part(INK, (q) => q.poly([[106, y + 4], [146, y + 4], [143, y - 7], [109, y - 7]], R.plastic[0])); for (let i = 0; i < 6; i++) { p.rect(112 + i * 5, y - 4, 1, 7, R.metal[1]); p.rect(111 + i * 5, y - 2 + (i % 3) * 2, 3, 2, 0xf9c846); }
    for (const x of [96, 156]) { const d = x < 120 ? 1 : -1; p.part(INK, (q) => { q.curve([[x, y + 2], [x + d, y - 8], [x + d * 6, y - 14]], R.metal[1], 1.4); q.ellipse(x + d * 7, y - 16.5, 2.8, 3.4, R.plastic[0]); }); }
    if (lv >= 2) F.monitor(p, 116, y - 5, true, lv === 3);
  });
  chair(art, 62, 172, 1, R.navy); chair(art, 180, 172, -1, R.navy);
};

const amNhac: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallPeach, R.wallLilac, R.wallLilac], accents: [R.clay, R.purple, R.purple], floors: [R.wood, R.wood, R.woodDark] });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 34, 92, 'tree');
  F.staves(px, 34, 42, 88, 6);
  guitar(px, 142, 48, R.wood); guitar(px, 164, 50, R.red); if (lv >= 2) guitar(px, 186, 48, R.blue); px.part(INK, (p) => p.slab(133, 43, 64, 3.5, 1.7, R.wood[1]));
  // Đàn ghi âm đặt sát tường, ghế dài.
  F.locker(px, 34, WALL, 26, 34, R.wood); px.part(INK, (p) => { p.curve([[72, WALL - 18], [95, WALL - 1]], R.metal[1], 1.8); p.curve([[118, WALL - 18], [95, WALL - 1]], R.metal[1], 1.8); p.slab(80, WALL - 2, 30, 2, 1, R.metal[1]); }); px.part(INK, (p) => p.slab(66, WALL - 27, 58, 9, 3, R.plastic[0])); px.slab(68, WALL - 24, 54, 5, 1.2, 0xfffdf6); for (let i = 0; i < 17; i++) if (i % 7 !== 2 && i % 7 !== 6) px.slab(70.5 + i * 3, WALL - 24, 1.5, 3, 0.6, 0x5a4a50);
  // Dàn trống.
  prop(art, 144, 116, 82, 64, 170, (p) => {
    for (const [x, y] of [[156, 130], [212, 128]] as const) p.part(INK, (q) => { q.curve([[x, y], [x + (x < 180 ? -4 : 4), 170]], R.metal[1], 1.6); q.ellipse(x, y, 11, 2.4, R.gold[1]); q.slab(x - 6, y - 1.5, 7, 1.2, 0.6, 0xfff0b0); });
    F.shadow(p, 185, 175, 20, 3); for (const x of [164, 188]) { p.part(INK, (q) => { q.slab(x, 137, 18, 14, 3.5, (_, j) => (j > 148 ? R.metal[1] : R.red[0]), undefined, 1, true); q.ellipse(x + 8.5, 138, 8.6, 2.6, R.metal[0]); }); p.ellipse(x + 8.5, 137.6, 7.6, 1.9, 0xfffdf6); }
    p.part(INK, (q) => q.ellipse(185, 160, 16.4, 15.4, R.red[0])); p.ellipse(185, 160, 13, 12, 0xfffdf6); star(p, 185, 160, 7, 0xfbd266);
  });
  prop(art, 84, 118, 22, 60, 168, (p) => micStand(p, 94, 172, 46));
  prop(art, 34, 136, 30, 42, 168, (p) => speaker(p, 38, 172, 34));
  if (lv === 3) for (let i = 0; i < 6; i++) disc(px, 44 + i * 32, 36, 2, [0xf9c846, 0xf6b3bd, 0x7fb2dc][i % 3] as Hex, INK_SOFT);
};

const kyNang: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallWhite, R.wallWhite, R.wallMint], accents: [R.red, R.red, R.red], floors: [R.floorGrey, R.floorTeal, R.woodPale] });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 36, 92, 'tree');
  px.slab(38, 42, 40, 32, 3, 0xfffdfb, 0xee8a7c, 1); cross(px, 58, 58, 11);
  // Sơ đồ sáu bước sơ cứu.
  px.part(INK, (p) => p.slab(88, 40, 82, 40, 3.5, R.wood[1])); px.slab(90, 42, 78, 36, 2, 0xfff9ea); for (let i = 0; i < 6; i++) { const x = 92 + (i % 3) * 26, y = 44 + Math.floor(i / 3) * 18; px.slab(x, y, 22, 14, 2.4, [0xdcedf8, 0xfde4e0, 0xe5f3d6][i % 3] as Hex); F.face(px, x + 7, y + 5.4, 2.6, 0x8a5d44, 0x7fb2dc); cross(px, x + 16, y + 7, 3); }
  px.part(INK, (p) => p.slab(180, 44, 28, 34, 5, (x) => (x < 183 ? 0xffffff : 0xf0f3f3), undefined, 1, true)); cross(px, 194, 60, 9); px.slab(203, 58, 1.8, 6, 0.9, R.metal[2]);
  F.locker(px, 34, WALL, 50, 42, R.white, true); if (lv >= 2) F.locker(px, 92, WALL, 34, 28, R.red); for (let i = 0; i < 3; i++) { const x = 150 + i * 14; px.part(INK, (p) => { p.curve([[x + 5, WALL - 25], [x + 10, WALL - 22], [x + 10.5, WALL - 13]], 0x6b5a60, 1); p.slab(x + 3, WALL - 27, 4, 6, 1.4, R.metal[1]); p.slab(x, WALL - 22, 9, 21, 3.6, (a) => (a < x + 2.2 ? 0xf7917f : 0xe2553f), undefined, 1, true); }); px.slab(x + 2, WALL - 14, 5, 6, 1.6, 0xfff6e8); }
  // Chiếu tập hô hấp nhân tạo với hình nhân, cáng cứu thương.
  prop(art, 82, 146, 92, 34, 158, (p) => { p.part(0x5b8fc4, (q) => { q.poly([[88, 175], [160, 175], [168, 158], [98, 158]], 0xb9dcf3); }); p.part(INK, (q) => { q.slab(135, 161.5, 22, 6, 3, R.navy[0]); q.slab(112, 160, 25, 8.5, 4, 0xf9a05e); q.ellipse(107, 164, 5, 4.4, 0xf8d3ae); }); p.slab(104, 163.4, 2, 0.75, 0.3, INK_SOFT); p.slab(108.4, 163.4, 2, 0.75, 0.3, INK_SOFT); F.heart(p, 124, 164, 2, 0xffffff); });
  if (lv >= 2) prop(art, 182, 112, 34, 64, 164, (p) => { p.part(INK, (q) => { for (const x of [189, 207]) q.slab(x, 119, 3, 50, 1.4, R.wood[1]); }); p.part(INK, (q) => q.slab(191, 126, 17, 36, 3, 0xfffdf8)); cross(p, 199.5, 144, 6); });
};

const nauAn: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallYellow, R.wallCream, R.wallWhite], accents: [R.clay, R.leafCool, R.clay], floors: [R.brick, R.floorTan, R.floorTan], wet: true });
  F.sideWindow(px, w, 'right', 0.12, 0.8, 34, 88, 'tree');
  // Giá treo xoong chảo, kệ gia vị.
  px.part(INK, (p) => p.slab(36, 43, 74, 3, 1.5, R.metal[1])); for (let i = 0; i < 4; i++) { const x = 46 + i * 18, c = [0xf5a08c, R.plastic[0], 0x9cc9ea, 0xfbd98a][i] as Hex; px.part(INK, (p) => { p.slab(x - 0.7, 45, 2.4, 11, 1.1, R.wood[1]); p.ellipse(x, 62, 6.8, 6.8, c); }); px.ellipse(x, 62, 4.8, 4.8, mixHex(c, INK, 0.16)); px.slab(x - 4, 58, 3, 1.4, 0.7, 0xffffff); }
  for (let i = 0; i < 9; i++) { const c = [0xee6b5b, 0xfbd266, 0xa3cf72, 0xfffdf6, 0xd19a72, 0xf9a05e, 0x7fbf78, 0xffe9a0, 0xb97a4e][i] as Hex; px.part(INK_SOFT, (p) => { p.slab(125 + i * 9, 52, 7, 8.5, 2.2, c); p.slab(126 + i * 9, 49.5, 5, 3, 1, R.wood[1]); }); px.slab(126.5 + i * 9, 55, 4, 2.5, 0.8, 0xfffaf0); } px.part(INK, (p) => p.slab(122, 60.5, 84, 4, 1.8, R.wood[1]));
  // Bếp hai lò có nồi canh, chậu rửa.
  F.block(px, 34, WALL, 88, 32, 9, R.white, 0); px.slab(40, WALL - 28, 30, 23, 3, R.plastic[0], INK, 0.5); px.slab(44, WALL - 20, 22, 11, 2.4, (_, y) => (y > WALL - 14 ? 0xf9b566 : 0xd98a5a), 0x5a4a50, 0.5); for (const x of [46, 54, 62]) px.ellipse(x, WALL - 24.5, 1.4, 1.4, 0xfbd98a);
  px.part(INK, (p) => { p.slab(38, WALL - 52, 34, 3.5, 1.7, 0xee8a6c); p.slab(42, WALL - 56, 26, 17, 5, (x) => (x < 47 ? 0xfbb29c : 0xf09078), undefined, 1, true); p.slab(40, WALL - 59, 30, 4, 2, 0xfbb29c); p.slab(52.5, WALL - 62, 5, 3, 1.4, R.wood[1]); }); art.fixtures.push({ kind: 'steam', x: 55, y: WALL - 62 });
  px.part(INK_SOFT, (p) => p.curve([[99, WALL - 40], [99, WALL - 50], [102.5, WALL - 53], [106, WALL - 49]], R.metal[0], 1.8)); px.ellipse(99, WALL - 38.5, 15, 2.6, R.metal[2]); px.ellipse(99, WALL - 38, 12.6, 1.8, 0xcfe4ec);
  F.locker(px, 134, WALL, 28, lv === 1 ? 44 : 58, lv === 3 ? R.metal : R.white); F.block(px, 170, WALL, 40, 26, 6, R.woodPale, 0); px.part(INK, (p) => p.slab(176, WALL - 45, 23, 14, 3, 0xf3f5f5)); px.slab(178.5, WALL - 42.5, 13, 9, 2, 0x5d6a74); px.slab(180, WALL - 41, 5, 1, 0.5, 0xaab8c2); for (const dy of [0, 4]) px.ellipse(195, WALL - 40.5 + dy, 1, 1, 0xee6b5b);
  // Bàn bếp giữa phòng: thớt, rau, tô bún.
  desk(art, 78, 174, 100, lv === 3 ? R.white : R.woodPale, (p, y) => { p.part(INK_SOFT, (q) => q.slab(87, y - 1, 26, 4.5, 2, R.woodPale[0])); p.part(INK_SOFT, (q) => { q.ellipse(95, y - 3, 3.8, 3.4, 0xee6b5b); q.ellipse(104, y - 3, 4.2, 3.2, 0x9fd07a); }); p.slab(94, y - 7, 2.5, 1.4, 0.7, 0x7dbb68); p.part(INK_SOFT, (q) => { q.poly([[122, y - 5], [140, y - 5], [136, y + 3], [126, y + 3]], 0x9cc9ea); q.ellipse(131, y - 5, 9, 2.6, 0xffffff); }); p.ellipse(131, y - 5, 7.4, 1.8, 0xffd890); for (const dx of [-3, 0.6, 3.4]) p.ellipse(131 + dx, y - 5.4, 1.3, 0.9, dx === 0.6 ? 0xee6b5b : 0x7dbb68); for (const [dx, dy] of [[0, 0], [12, 0], [6, -4]] as const) p.part(INK_SOFT, (q) => { q.ellipse(153 + dx, y + dy, 4.2, 3.6, 0xfff6e4); }); });
  if (lv >= 2) for (let i = 0; i < 3; i++) { const x = 182 + i * 11, c = [0xf9b6c4, 0xb9e0f0, 0xffe49a][i] as Hex; px.part(INK_SOFT, (p) => { p.ring(x + 0.5, 69, 2.6, 3, 0.8, c); p.poly([[x - 4, 71], [x + 5, 71], [x + 6, 84], [x - 5, 84]], c); }); F.heart(px, x + 0.5, 78, 1.8, 0xffffff); }
};

const truyenThong: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallBlue, R.wallWhite, R.wallWhite], accents: [R.steelBlue, R.navy, R.navy], floors: [R.floorGrey, R.floorGrey, R.woodPale] });
  F.sideWindow(px, w, 'right', 0.16, 0.82, 36, 92, 'sky', lv === 1);
  // Phông chụp cuộn xuống sàn.
  F.group(px, () => { px.part(0x5d9a72, (p) => p.polyFine([[41, 42], [97, 42], [97, 122], [98.5, 132], [104, 146], [32, 146], [39.5, 132], [41, 122]], (x, y) => (y > 122 && y < 130 ? 0xc2e6c4 : Math.sin((x - 41) / 9) > 0.8 ? 0xb9e0bd : 0xa6d5ad))); px.part(INK, (p) => p.slab(37, 37, 64, 5, 2.4, R.metal[1])); });
  for (let i = 0; i < 8; i++) { const x = 110 + (i % 4) * 25, y = 42 + Math.floor(i / 4) * 21; const c = [0xbfe3f0, 0xffdcae, 0xd3ecb4, 0xf9c3cd, 0xe6dcee, 0xffe9a0, 0xb4dcea, 0xf3d3a0][i] as Hex; px.slab(x, y, 21, 18, 2, 0xfffdf8, 0xc9b7a4, 0.5); px.slab(x + 2, y + 2, 17, 11, 1.6, (a, b) => (b > y + 9.5 + Math.sin(a / 3) ? mixHex(c, 0x6fa35a, 0.5) : c), undefined, 1, true); F.face(px, x + 7 + (i % 3) * 3, y + 7, 2, [0x8a5d44, 0x6e4d42][i % 2] as Hex, [0xee6b5b, 0x7fb2dc, 0xffffff][i % 3] as Hex, i % 2 === 0); px.rect(x + 2, y + 13, 17, 2, 0xfffdf8); }
  F.locker(px, 108, WALL, 38, 34, R.plastic, true); for (let i = 0; i < 3; i++) { px.part(INK_SOFT, (p) => { p.slab(113 + i * 10, WALL - 26, 8, 6, 1.8, 0x8b949d); p.slab(115 + i * 10, WALL - 27.5, 3, 2.5, 0.8, 0x8b949d); }); px.ellipse(116.6 + i * 10, WALL - 23.4, 1.8, 1.8, 0x9fe0f2); }
  // Bàn dựng phim hai màn hình.
  desk(art, 148, 170, 72, lv === 3 ? R.woodDark : R.wood, (p, y) => { F.monitor(p, 154, y + 1, true, true); if (lv >= 2) F.monitor(p, 184, y + 1, true, true); p.box(186, y + 1, 18, 4, R.plastic[1], INK_SOFT); }); prop(art, 162, 136, 26, 46, 176, (p) => F.officeChair(p, 174, 180, R.red));
  // Máy ảnh trên chân ba càng, đèn chụp.
  prop(art, 88, 118, 40, 66, 172, (p) => { F.shadow(p, 108, 178, 12, 3); p.part(INK, (q) => { q.curve([[108, 144], [98, 178]], 0x7d8892, 1.8); q.curve([[108, 144], [118, 178]], 0x7d8892, 1.8); q.curve([[108, 144], [109, 174]], 0x67717b, 1.8); q.slab(105, 141, 7, 5, 2, 0x67717b); }); p.part(INK, (q) => { q.slab(103, 124, 9, 6, 2.4, 0x67717b); q.slab(98, 128, 20, 14, 4, (_, j) => (j < 130 ? 0x8b949d : 0x67717b), undefined, 1, true); }); p.part(INK, (q) => q.ellipse(100, 135, 5, 5, 0x59636e)); p.ellipse(100, 135, 3.4, 3.4, 0x9fe0f2); p.slab(98, 133, 2, 1.6, 0.8, 0xffffff); p.slab(114, 131, 2, 2, 1, 0xee6b5b); });
  if (lv >= 2) prop(art, 28, 106, 32, 74, 168, (p) => { p.part(INK, (q) => { q.slab(43, 122, 2, 53, 1, R.metal[1]); q.slab(36, 173, 16, 2.5, 1.2, R.plastic[0]); }); p.tintEllipse(46, 121, 22, 17, 0xfff2b8, 0.2); p.part(INK, (q) => q.poly([[34, 111], [55, 115], [53, 131], [36, 128]], (x) => (x < 38 ? 0xffffff : 0xfff3cf))); });
};

const vuDao: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallPeach, R.wallLilac, R.wallPeach], accents: [R.pinkCloth, R.pinkCloth, R.purple], floors: [R.woodPale, R.woodPale, R.woodPale] });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 36, 92, 'tree');
  // Gương suốt một bức tường, có tay vịn; gương phản chiếu cả phòng.
  const x1 = lv === 1 ? 158 : 212;
  px.part(INK, (p) => p.slab(33, 41, x1 - 32, WALL - 44, 3.5, R.woodPale[1]));
  px.slab(36, 44, x1 - 38, WALL - 50, 2, (x, y) => { const g = ((x * 1.4 + y) % 74 + 74) % 74, c = y > 106 ? mixHex(R.woodPale[0], 0xffffff, 0.35) : F.wash([0xdff2f7, 0xc6e6ef], (y - 44) / 70, x, y); return g < 8 ? mixHex(c, 0xffffff, 0.75) : g > 12 && g < 15 ? mixHex(c, 0xffffff, 0.45) : c; }, undefined, 1, true); for (let x = 34 + 45; x < x1 - 12; x += 45) px.rect(x, 44, 0.5, WALL - 50, 0xa9cbd8);
  px.part(INK, (p) => { for (let x = 42; x < x1 - 4; x += 40) p.slab(x, 96, 3, 9, 1.4, R.metal[1]); p.slab(31, 95.5, x1 - 27, 3.5, 1.7, R.wood[1]); });
  if (lv === 1) { F.poster(px, 172, 44, 32, 32, 'art'); F.locker(px, 170, WALL, 38, 32, R.pinkCloth); }
  if (lv >= 2) { px.rect(128, 14, 0.5, 11, 0x8a7a80); px.part(INK, (p) => p.slab(120.5, 23.5, 16, 16, 8, (x, y) => { const c = Math.floor((x - 120) / 3), r = Math.floor((y - 23) / 3); return (x - 120) % 3 < 0.5 || (y - 23) % 3 < 0.5 ? 0xaebfd0 : [0xffffff, 0xf9b6c4, 0xb9e0f0, 0xe6dcee, 0xffe9a0][(c * 2 + r * 3) % 5] as Hex; }, undefined, 1, true)); }
  prop(art, 32, 124, 30, 46, 160, (p) => speaker(p, 36, 164, 34)); prop(art, 200, 124, 30, 46, 160, (p) => speaker(p, 204, 164, 34));
  // Vệt đèn màu trên sàn, chai nước và túi ở góc.
  if (lv === 3) for (const [x, c] of [[90, 0xe78c9d], [130, 0x7fb2dc], [170, 0xf9c846]] as const) px.tintEllipse(x, 160, 18, 7, c, 0.35);
  for (let i = 0; i < 3; i++) px.part(INK_SOFT, (p) => { p.slab(68 + i * 7, WALL + 6, 5, 9, 2, [0x9cc9ea, 0xf9b6c4, 0xc6e59a][i] as Hex); p.slab(69.2 + i * 7, WALL + 3.5, 2.6, 3, 1, 0xffffff); });
};

const tranhBien: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallCream, R.wallCream, R.wallPeach], accents: [R.red, R.navy, R.woodDark], floors: [R.floorTan, R.wood, R.wood] });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 36, 92, 'tree');
  F.blackboard(px, 72, 42, 108, 42, lv === 3); 
  F.wavingFlag(px, 36, 46, 28, 22); papers(px, 188, 46, 2, [0xfff0d0, 0xfbfaf4]);
  F.bookcase(px, 34, WALL, 34, 30, R.wood, 5, 2); if (lv >= 2) { F.block(px, 184, WALL, 30, 22, 5, R.wood, 0); F.trophy(px, 194, WALL - 27, 0.9); F.trophy(px, 206, WALL - 27, 0.75); }
  // Hai bục phát biểu quay vào nhau, đồng hồ đếm giờ ở giữa.
  const podium = (x: number, dir: 1 | -1, ramp: typeof R.red) => prop(art, x - 6, 118, 40, 58, 168, (p) => { F.shadow(p, x + 14, 171, 16, 3); p.part(INK, (q) => { q.curve([[x + 14 + dir * 4, 134], [x + 14 + dir * 5, 126], [x + 14 + dir * 8, 122]], R.metal[1], 1.2); q.ellipse(x + 14 + dir * 9, 120.5, 2.2, 2.8, R.plastic[0]); }); p.part(INK, (q) => { q.poly([[x + 2, 170], [x + 26, 170], [x + 24, 137], [x + 4, 137]], (i) => (i < x + 7 ? ramp[0] : i > x + 22 ? ramp[2] : ramp[1])); q.slab(x - 1, 131, 30, 7, 3, (_, j) => (j < 133 ? mixHex(ramp[0], 0xffffff, 0.35) : ramp[0]), undefined, 1, true); }); star(p, x + 14, 154, 6.5, 0xfbd266); });
  podium(62, 1, R.red); podium(164, -1, R.blue as unknown as typeof R.red);
  desk(art, 108, 178, 36, R.wood, (p, y) => { p.part(INK, (q) => q.slab(115, y - 10, 22, 12, 3.5, R.plastic[0])); p.slab(117.5, y - 7.5, 17, 7, 1.6, 0x4a525c); for (const [dx, w] of [[0, 3.4], [4.8, 3.4], [11, 3.4]] as const) p.slab(118.6 + dx, y - 6.4, w, 4.8, 1.2, 0xfca06a); for (const dy of [0, 2.4]) p.slab(128, y - 5.6 + dy, 1, 1, 0.5, 0xfca06a); });
};

const ngoaiNgu: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallBlue, R.wallBlue, R.wallWhite], accents: [R.blue, R.blue, R.navy], floors: [R.floorGrey, R.floorTan, R.woodPale] });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 36, 92, 'sky');
  F.poster(px, 78, 46, 98, 44, 'map'); for (const [x, y] of [[96, 60], [118, 68], [142, 58], [160, 70]] as const) px.part(INK_SOFT, (p) => { p.slab(x, y, 1, 5, 0.5, R.metal[1]); p.ellipse(x, y - 1, 2, 2, 0xee6b5b); });
  bunting(px, 32, 214, 34, [0xdc4a3a, 0xf3f5f7, 0x5a93c6, 0xf9c846, 0x55904a]);
  for (let i = 0; i < 6; i++) { const x = 34 + (i % 2) * 19, y = 50 + Math.floor(i / 2) * 14; const c = [0xffdcae, 0xbfe3f0, 0xd3ecb4, 0xf9c3cd, 0xe6dcee, 0xfff0d0][i] as Hex; px.slab(x, y, 16, 11, 2, (a, b) => (b > y + 7 + Math.sin(a / 2.5 + i) ? mixHex(c, 0x8a9a6a, 0.35) : c), 0xfffdf8, 1, true); px.slab(x + 10.5, y + 2, 3.5, 3.5, 1, 0xee6b5b); }
  F.poster(px, 184, 52, 24, 30, 'notice'); F.bookcase(px, 34, WALL, 48, 32, R.woodPale, 6, 2);
  // Quả địa cầu, màn hình gọi bạn phương xa.
  F.block(px, 96, WALL, 74, 18, 6, R.wood, 0); globe(px, 112, WALL - 24, 10);
  if (lv >= 2) { px.part(INK, (p) => { p.slab(145, WALL - 26, 6, 4, 1, R.plastic[0]); p.slab(130, WALL - 49, 36, 25, 4, R.plastic[0]); }); px.slab(132.5, WALL - 46.5, 31, 20, 2, 0xcdeaf4); F.face(px, 141, WALL - 38, 3.6, 0x6e4d42, 0xee6b5b); F.face(px, 154, WALL - 38, 3.6, 0xe0b26a, 0x8fd08a, true); px.rect(132.5, WALL - 27.5, 31, 1, 0xcdeaf4); px.slab(131, WALL - 26.5, 34, 1.5, 0.7, R.plastic[0]); }
  desk(art, 92, 176, 66, R.woodPale, (p, y) => { p.part(INK_SOFT, (q) => { q.slab(100, y - 3, 14, 4.5, 1.8, 0xee6b5b); q.slab(101, y - 7, 14, 4.5, 1.8, 0x7fb2dc); }); cup(p, 122, y - 3); for (let i = 0; i < 3; i++) p.part(INK_SOFT, (q) => { q.slab(138 + i * 7, y - 12, 1, 13, 0.5, R.wood[1]); q.slab(139 + i * 7, y - 12, 6, 4.5, 1.2, [0xee6b5b, 0xffffff, 0x7fb2dc][i] as Hex); }); });
  chair(art, 68, 176, 1, R.blue); chair(art, 166, 176, -1, R.blue);
};

const khkt: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallWhite, R.wallWhite, R.wallBlue], accents: [R.steelBlue, R.steelBlue, R.navy], floors: [R.cement, R.floorGrey, R.floorGrey] });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 36, 92, 'sky');
  // Bảng treo dụng cụ, bản vẽ rô bốt.
  F.toolBoard(px, 36, 42, 66, 40);
  px.part(INK, (p) => p.slab(112, 42, 52, 40, 3, 0xfffdf8)); px.slab(114, 44, 48, 36, 1.8, (x, y) => ((x - 114) % 8 < 0.5 || (y - 44) % 8 < 0.5 ? 0x8fb8e0 : 0x6f9fd0), undefined, 1, true);
  px.slab(130, 48, 16, 11, 3, null, 0xffffff, 0.5); px.slab(127, 61, 22, 14, 3, null, 0xffffff, 0.5); for (const x of [134, 140.5]) px.ellipse(x, 53, 1, 1.2, 0xffffff); px.line(138, 44.5, 138, 48, 0xffffff, 0.5); px.curve([[135, 56], [138, 57], [141, 56]], 0xffffff, 0.5); F.heart(px, 138, 67.5, 2.2, 0xffffff);
  papers(px, 174, 46, 3, [0xfff0d0, 0xe4eef6]);
  F.locker(px, 34, WALL, 44, 36, R.metal); F.locker(px, 84, WALL, 30, 28, R.red); if (lv >= 2) { F.block(px, 170, WALL, 38, 48, 5, R.steelBlue, 3); px.slab(173, WALL - 45, 32, 28, 3, 0xdff0f5, R.steelBlue[3], 0.5); px.slab(174, WALL - 39, 30, 2, 1, R.metal[1]); px.part(INK_SOFT, (p) => p.slab(186, WALL - 40, 6, 8, 2, 0xf9a05e)); px.part(INK_SOFT, (p) => { p.ellipse(189, WALL - 22, 6, 4, 0xa3cf72); p.ellipse(189, WALL - 27, 3.4, 3, 0xa3cf72); }); px.slab(174, WALL - 12, 10, 5, 2, 0x9fe0f2); for (const dx of [0, 5]) px.ellipse(193 + dx, WALL - 9.6, 1.6, 1.6, [0xee6b5b, 0xfbd266][dx / 5] as Hex); }
  // Bàn máy: màn hình viết lệnh, mỏ hàn; rô bốt đứng cạnh.
  desk(art, 58, 172, 84, lv === 3 ? R.white : R.wood, (p, y) => { F.monitor(p, 66, y + 1, true, lv >= 2); p.part(INK_SOFT, (q) => q.slab(98, y - 1, 18, 5, 1.8, 0x6fbf93)); for (let i = 0; i < 4; i++) p.slab(101 + i * 3.6, y + 0.4, 2, 2, 0.7, i % 2 ? 0xfbd266 : 0xffffff); p.part(INK_SOFT, (q) => { q.curve([[124, y + 2], [130, y - 7]], R.metal[0], 1.4); q.curve([[129.6, y - 6.4], [134, y - 13]], 0xf9a05e, 3); }); });
  prop(art, 160, 110, 46, 68, 170, (p) => F.robot(p, 182, 172, R.gold, 1.55));
  seat(art, 84, 182, R.metal); seat(art, 122, 182, R.metal);
};

const lichSu: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallYellow, R.wallCream, R.wallCream], accents: [R.brick, R.brick, R.woodDark], floors: [R.brick, R.brick, R.wood] });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 36, 92, 'tree');
  // Mặt trống đồng, tranh dân gian đàn lợn và gà.
  F.bronzeDrum(px, 126, 62, 23);
  px.slab(38, 42, 28, 38, 2.4, 0xfff3d8, 0xd9695a, 1); F.scribble(px, 44, 48.5, 17, 8, 0xd9695a);
  px.part(INK, (p) => { for (const x of [45, 57]) p.slab(x, 66, 3, 5, 1.2, 0x8a6a78); p.ellipse(52, 61, 9, 6.6, 0x8a6a78); p.ellipse(44, 59, 4.4, 4, 0x8a6a78); p.poly([[45, 56], [47, 52], [49, 56]], 0x8a6a78); }); px.ellipse(41.6, 60, 1.8, 1.5, 0xf5a3b4); px.speck(43.6, 57.8, 0xffffff); px.ring(54.5, 61.5, 4, 3.6, 0.8, 0xfbd98a); px.ring(54.5, 61.5, 1.8, 1.6, 0.8, 0xfbd98a); px.curve([[60.5, 58], [63, 56], [62, 53.6]], 0x8a6a78, 1);
  px.slab(72, 42, 24, 38, 2.4, 0xffe9c4, 0xd9695a, 1);
  px.part(INK, (p) => { p.curve([[78, 62], [75, 57], [76, 51]], 0x5fae6a, 2.4); p.curve([[79, 60], [78, 55], [80, 51]], 0x7fb2dc, 2); p.ellipse(84, 62, 6, 5.4, 0xee6b5b); p.ellipse(89, 55, 3, 3.4, 0xfbd266); p.poly([[91.6, 55], [94, 56], [91.6, 57]], 0xf9a05e); p.ellipse(88.5, 51.6, 1.6, 1.4, 0xe2553f); }); px.speck(89.6, 54.4, INK_SOFT); for (const x of [82, 86]) px.curve([[x, 67], [x, 71.5], [x + 1.6, 72]], 0xd9923a, 0.8);
  for (let i = 0; i < 3; i++) { const x = 164 + i * 17; px.part(INK_SOFT, (p) => { p.polyFine([[x - 1, 59], [x + 6.5, 46], [x + 14, 59], [x + 6.5, 61]], (a, b) => ((b - 46) % 3.4 < 0.7 ? 0xe3bd6e : a < x + 6 ? 0xfff0bd : 0xf9dc92)); }); px.curve([[x + 1.5, 60], [x + 6.5, 68], [x + 11.5, 60]], 0xee6b5b, 0.5); }
  F.locker(px, 34, WALL, 54, 34, R.woodDark, true); if (lv >= 2) F.bookcase(px, 164, WALL, 44, 42, R.woodDark, 4, 3); for (const x of [44, 60, 76]) { const c = [0xe9a878, 0x9cc9ea, 0xd98f78][(x - 44) / 16] as Hex; px.part(INK, (p) => { p.ellipse(x, WALL - 40, 5.4, 5.4, c); p.slab(x - 2, WALL - 48, 5, 5, 1.6, c); p.slab(x - 3, WALL - 49, 7, 2.2, 1.1, mixHex(c, 0xffffff, 0.4)); }); px.slab(x - 3.4, WALL - 41, 7.5, 1.4, 0.7, 0xfffaf0); }
  // Cối đá, trống hội trên giá, bộ ấm chè.
  prop(art, 176, 122, 48, 54, 166, (p) => { F.shadow(p, 200, 171, 22, 3); p.part(INK, (q) => { q.curve([[182, 170], [192, 146]], R.wood[1], 2.6); q.curve([[218, 170], [208, 146]], R.wood[1], 2.6); q.slab(186, 160, 28, 2.4, 1.2, R.wood[1]); }); p.part(INK, (q) => q.ellipse(200, 142, 17, 14, R.red[0])); p.ellipse(200, 142, 13.4, 10.6, 0xfff6e0); p.ring(200.5, 142.5, 11, 8.6, 0.5, 0xe9c78a); for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; p.slab(200 + Math.cos(a) * 15.2, 142 + Math.sin(a) * 12.4, 1.2, 1.2, 0.6, 0xfff0b0); } star(p, 200, 142.5, 4.4, 0xee6b5b); });
  prop(art, 36, 140, 40, 38, 170, (p) => { F.shadow(p, 56, 173, 15, 3); p.part(INK, (q) => { q.poly([[42, 158], [70, 158], [65, 173], [47, 173]], (x) => (x < 48 ? R.stone[0] : x > 63 ? R.stone[2] : R.stone[1])); q.ellipse(56, 158, 14, 4.6, R.stone[0]); }); p.ellipse(56, 158.4, 9.6, 2.8, 0xa9a49a); p.part(INK, (q) => { q.curve([[58, 158], [66, 144]], R.wood[1], 2.8); q.ellipse(66, 143, 2.6, 2.6, R.wood[0]); }); });
  desk(art, 98, 172, 60, R.woodDark, (p, y) => { p.part(INK_SOFT, (q) => q.ellipse(127, y, 14, 3.6, R.woodPale[1])); p.part(INK, (q) => { q.ring(121.5, y - 4.5, 3, 3, 1, 0xe0977a); q.curve([[132, y - 3], [136, y - 5], [137.5, y - 8]], 0xe0977a, 1.6); q.ellipse(127, y - 4.4, 5.6, 4.6, 0xe0977a); q.slab(124.5, y - 10, 6, 2.4, 1.2, 0xf0b394); q.ellipse(127.2, y - 10.6, 1, 1, 0xf0b394); }); cup(p, 112, y - 3, 0xffffff); cup(p, 139, y - 3, 0xffffff); });
  seat(art, 90, 172, R.wood); seat(art, 168, 176, R.wood);
};

const thienVan: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallLilac, R.wallBlue, R.wallLilac], accents: [R.navy, R.navy, R.navy], floors: [R.floorGrey, R.wood, R.woodDark] });
  F.sideWindow(px, w, 'right', 0.1, 0.86, 30, 96, 'sky');
  // Bản đồ sao cả một mảng tường.
  px.part(INK, (p) => p.slab(35, 37, 106, 52, 4, R.gold[1])); px.slab(38, 40, 100, 46, 2.6, (_, y) => mixHex(0x4f6aa6, 0x7a62a8, (y - 40) / 46), undefined, 1, true);
  for (let i = 0; i < 34; i++) { const x = 40 + hash2(i, 1, 9) * 95, y = 42 + hash2(i, 2, 9) * 41; px.speck(x, y, 0xe6dcf5); if (i % 5 === 0) for (const [dx, dy] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]] as const) px.speck(x + dx, y + dy, 0xb9a9dc); }
  const sky: readonly Pt[] = [[48, 50], [58, 46], [68, 52], [80, 50], [84, 62], [98, 64], [96, 52]]; px.path(sky, 0x9fc4ee, 0.5); for (const [x, y] of sky) star(px, x, y, 2.6, 0xffeeb0);
  px.ellipse(122, 54, 9, 9, 0xffe49a); px.ellipse(122, 54, 7.4, 7.4, 0xfff3c4); for (const [dx, dy, r] of [[-3, -2, 1.6], [2.4, 1.6, 2], [-1, 4, 1]] as const) px.ellipse(122 + dx, 54 + dy, r, r, 0xf6dc9a);
  px.ellipse(56, 74, 6, 6, 0xf0b083); px.ellipse(56, 72, 5, 1, 0xf9cfa6); px.ring(56.5, 74.5, 11, 2.6, 0.8, 0xffe9a8); px.ellipse(80, 77, 4, 4, 0xee8a6c); px.ellipse(79, 76, 1.4, 1.2, 0xf9b59c); px.ellipse(100, 78, 5, 5, 0x7fb2dc); px.ellipse(98.6, 76.6, 2.2, 1.6, 0xa9d774);
  // Mô hình hệ Mặt Trời treo trần.
  for (const [x, len, r, c] of [[158, 28, 6, 0xf9c846], [174, 20, 3, 0x5a93c6], [186, 30, 4, 0xdc4a3a], [200, 22, 5, 0xe3a05e]] as const) { px.rect(x, 12, 0.5, 3 + len, 0x9a8a94); px.part(INK, (p) => p.ellipse(x, 15 + len + r, r - 0.4, r - 0.4, c)); px.slab(x - r * 0.5, 15 + len + r * 0.5, r * 0.5, r * 0.4, r * 0.2, 0xffffff); }
  F.poster(px, 154, 62, 26, 24, 'photo'); F.poster(px, 186, 62, 24, 24, 'chart');
  F.locker(px, 34, WALL, 48, 30, R.navy, true); for (let i = 0; i < 4; i++) { const x = 38 + i * 11; px.part(INK_SOFT, (p) => { p.slab(x, WALL - 40, 8, 9.5, 2.6, 0xe0f3f7); p.slab(x + 1, WALL - 42.5, 6, 3, 1.2, R.wood[0]); }); px.slab(x + 1, WALL - 36, 6, 5, 1.8, [0xa3cf72, 0xfbd266, 0xd19a72, 0x7fbf78][i] as Hex); }
  F.bookcase(px, 92, WALL, 40, 30, R.woodDark, 3, 2); if (lv >= 2) { F.plant(px, 150, WALL + 2, 0.9, R.white, 6); F.plant(px, 172, WALL + 2, 0.7, R.brick, 8); }
  // Kính thiên văn quay ra cửa sổ.
  const s = lv === 3 ? 1.2 : 1;
  prop(art, 156, 104, 76, 76, 174, (p) => { F.shadow(p, 191, 178, 18, 3); p.part(INK, (q) => { q.curve([[190, 148], [176, 178]], R.wood[1], 2.4); q.curve([[190, 148], [206, 178]], R.wood[1], 2.4); q.curve([[190, 148], [191, 174]], R.wood[2], 2.4); }); p.part(INK, (q) => { q.poly([[168, 153], [172, 160], [190 + 28 * s, 126], [190 + 24 * s, 115]], (i, j) => (i + j * 1.4 < 372 ? 0xffffff : lv === 1 ? R.metal[1] : 0xe4eaf0)); q.poly([[190 + 20 * s, 118], [190 + 25 * s, 129], [190 + 33 * s, 122], [190 + 28 * s, 111]], 0x7fa3d6); q.poly([[163, 158], [167, 164], [174, 159], [170, 152]], R.plastic[0]); }); p.part(INK, (q) => q.ellipse(190, 147, 3.4, 3.4, R.gold[1])); star(p, 190 + 8 * s, 137, 2.4, 0xfbd266); });
  desk(art, 70, 176, 62, R.wood, (p, y) => { p.part(INK_SOFT, (q) => q.poly([[80, y + 4], [112, y + 4], [116, y - 6], [84, y - 6]], 0x5b78b4)); p.path([[88, y - 3], [94, y + 1], [101, y - 3], [108, y]], 0x9fc4ee, 0.5); for (const [dx, dy] of [[88, -3], [94, 1], [101, -3], [108, 0]] as const) p.slab(dx - 0.75, y + dy - 0.75, 1.5, 1.5, 0.7, 0xffeeb0); globe(p, 124, y + 1, 5); });
  seat(art, 58, 176, R.navy);
};

const PAINTERS: Readonly<Record<SocietyId, Painter>> = {
  the_thao: theThao, my_thuat: myThuat, co, sach, thien_nguyen: thienNguyen, phat_thanh: phatThanh, am_nhac: amNhac, ky_nang: kyNang,
  nau_an: nauAn, truyen_thong: truyenThong, vu_dao: vuDao, tranh_bien: tranhBien, ngoai_ngu: ngoaiNgu, khkt, lich_su: lichSu, thien_van: thienVan,
};
export const clubPainter = (club: SocietyId | undefined): Painter => (club ? PAINTERS[club] : empty);
