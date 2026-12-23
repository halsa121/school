import type { SocietyId } from '../types';
import * as F from './roomKit';
import type { Hex, Pt, Px } from './px';
import { hash2, mixHex } from './px';
import { INK, INK_SOFT, R } from './ramps';
import { prop, shell, type Painter } from './rooms';

/** Phòng câu lạc bộ: cùng một căn phòng hẹp, câu lạc bộ nào dọn vào thì bày đồ của câu lạc bộ ấy. Tọa độ tính theo kích thước thật 256 × 196. */

const WALL = 124;
const round = Math.round;
const star = (px: Px, cx: number, cy: number, r: number, c: Hex): void => px.poly(Array.from({ length: 10 }, (_, i): Pt => { const a = -Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? r * 0.42 : r; return [cx + Math.cos(a) * k, cy + Math.sin(a) * k]; }), c);
const disc = (px: Px, x: number, y: number, r: number, fill: Hex, line: Hex = INK): void => px.ellipse(x, y, r, r, fill, line);
/** Dây cờ tam giác căng ngang tường. */
const bunting = (px: Px, x0: number, x1: number, y: number, colors: readonly Hex[]): void => {
  const n = round((x1 - x0) / 13), sag = (t: number) => y + Math.sin(t * Math.PI) * 6;
  for (let i = 0; i < n; i++) { const x = x0 + ((x1 - x0) * i) / n, w = (x1 - x0) / n, top = sag((i + 0.5) / n); px.poly([[x + 1, top], [x + w - 1, top], [x + w / 2, top + 10]], colors[i % colors.length] as Hex, INK_SOFT); }
  for (let x = x0; x <= x1; x++) px.dot(x, round(sag((x - x0) / (x1 - x0))), INK_SOFT);
};
/** Khung tranh, bằng khen dán thành hàng. */
const papers = (px: Px, x: number, y: number, n: number, colors: readonly Hex[]): void => { for (let i = 0; i < n; i++) { const X = x + i * 15, Y = y + (i % 2) * 3; px.box(X, Y, 12, 15, colors[i % colors.length] as Hex, INK_SOFT); px.rect(X + 2, Y + 4, 8, 1, INK_SOFT); px.rect(X + 2, Y + 7, 6, 1, INK_SOFT); px.rect(X + 5, Y, 2, 2, 0xdc4a3a); } };
const ball = (px: Px, x: number, y: number, r: number, c: Hex, dark: Hex): void => { disc(px, x, y, r, c); px.line(x - r + 1, y, x + r - 1, y, dark); px.line(x, y - r + 1, x, y + r - 1, dark); px.dot(x - round(r / 2), y - round(r / 2), 0xfff6e0); };
const speaker = (px: Px, x: number, base: number, h = 40): void => { px.box(x, base - h, 22, h, R.plastic[2], INK); px.rect(x + 1, base - h + 1, 20, 2, R.plastic[0]); disc(px, x + 11, base - 12, 7, R.plastic[0]); disc(px, x + 11, base - 12, 3, R.plastic[3]); disc(px, x + 11, base - h + 10, 4, R.plastic[0]); };
const micStand = (px: Px, x: number, base: number, h = 44): void => { px.rect(x, base - h, 2, h - 1, R.metal[3]); px.line(x - 6, base, x + 8, base, INK, 2); px.ellipse(x + 1, base - h - 3, 3, 4, R.plastic[1], INK); px.dot(x, base - h - 4, R.metal[0]); };
const guitar = (px: Px, x: number, y: number, ramp: readonly Hex[]): void => { px.part(INK, (p) => { p.rect(x - 1, y, 3, 26, R.wood[3]); p.rect(x - 2, y - 5, 5, 6, R.wood[4]); p.ellipse(x, y + 25, 6, 5, ramp[1] as Hex); p.ellipse(x, y + 34, 8, 7, ramp[1] as Hex); p.ellipse(x - 2, y + 32, 3, 3, ramp[0] as Hex); }); disc(px, x, y + 30, 2, INK); px.line(x, y + 2, x, y + 36, 0xfff6e0); };
const frame = (px: Px, x: number, y: number, w: number, h: number, sky: Hex, land: Hex, line: Hex = R.wood[3]): void => { px.box(x, y, w, h, sky, line); px.poly([[x + 1, y + h - 1], [x + w * 0.3, y + h * 0.5], [x + w * 0.55, y + h * 0.75], [x + w * 0.8, y + h * 0.45], [x + w - 1, y + h - 1]], land); };
const cup = (px: Px, x: number, y: number, c: Hex = 0xffffff): void => px.box(x, y, 6, 6, c, INK_SOFT);
/** Bàn dài giữa phòng, có mặt bàn để bày đồ của câu lạc bộ. */
const desk = (art: Parameters<Painter>[3], x: number, base: number, w: number, ramp: Parameters<typeof F.table>[6], top: (p: Px, y: number) => void, up = 46): void => prop(art, x - 8, base - 34 - up, w + 26, 40 + up, base - 2, (p) => { F.table(p, x, base, w, 23, 15, ramp, 2); top(p, base - 30); });
const seat = (art: Parameters<Painter>[3], x: number, base: number, ramp: Parameters<typeof F.stool>[3]): void => prop(art, x - 10, base - 20, 22, 25, base - 4, (p) => F.stool(p, x, base, ramp));
const chair = (art: Parameters<Painter>[3], x: number, base: number, dir: 1 | -1, ramp: Parameters<typeof F.chairSide>[4]): void => prop(art, x - 6, base - 38, 30, 44, base - 4, (p) => F.chairSide(p, x, base, dir, ramp));

/** Phòng chưa có ai dọn vào: bàn ghế gấp, thùng giấy và tấm bảng ghi "chờ thành lập". */
const empty: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallCream, R.wallWhite, R.wallCream], accents: [R.steelBlue, R.steelBlue, R.wood], floors: [R.floorGrey, R.floorGrey, R.woodPale] });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 36, 92, 'tree');
  px.box(84, 44, 88, 40, 0xfbfaf4, R.metal[3]); for (let i = 0; i < 3; i++) px.rect(94, 54 + i * 9, [52, 66, 38][i] as number, 2, R.white[3]); px.box(150, 78, 14, 4, R.blue[1], INK_SOFT);
  for (let i = 0; i < 3; i++) { px.box(40 + i * 8, WALL - 40 + i, 6, 38, R.woodPale[1], INK_SOFT); px.rect(41 + i * 8, WALL - 38 + i, 2, 34, R.woodPale[0]); }
  prop(art, 168, 122, 60, 46, 164, (p) => { p.box(174, 142, 26, 24, R.clay[1], INK); p.rect(185, 143, 4, 22, R.clay[3]); p.box(200, 148, 20, 18, R.clay[0], INK); p.rect(208, 149, 3, 16, R.clay[2]); p.box(178, 128, 19, 14, R.clay[0], INK); });
};

const theThao: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallBlue, R.wallBlue, R.wallWhite], accents: [R.blue, R.blue, R.red], floors: [R.floorTeal, R.floorTeal, R.woodPale] });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 36, 92, 'tree');
  // Áo đấu treo tường, huy hiệu đội.
  for (let i = 0; i < 3; i++) { const x = 40 + i * 26, c = [R.red, R.blue, R.gold][i] as typeof R.red; px.poly([[x, 46], [x + 5, 42], [x + 14, 42], [x + 19, 46], [x + 16, 52], [x + 15, 50], [x + 15, 66], [x + 4, 66], [x + 4, 50], [x + 3, 52]], c[1], INK); px.rect(x + 8, 50, 4, 9, 0xfff6e0); }
  px.poly([[128, 42], [156, 42], [156, 60], [142, 72], [128, 60]], R.blue[2], INK); star(px, 142, 54, 8, 0xf9c846);
  papers(px, 166, 44, 3, [0xfff0d0, 0xfbfaf4]);
  // Tủ đồ ba ngăn và giá vợt.
  F.locker(px, 32, WALL, 60, 46, lv === 3 ? R.red : R.steelBlue); if (lv >= 2) { F.trophy(px, 46, WALL - 47, 0.9); F.trophy(px, 66, WALL - 47, 1.1); }
  for (let i = 0; i < 3; i++) { px.ellipse(112 + i * 15, 92, 5, 7, 0xe8f2ea, [R.red[2], R.blue[2], R.green[4]][i] as Hex); px.line(112 + i * 15, 99, 112 + i * 15, 112, R.wood[3], 2); }
  // Sọt bóng.
  prop(art, 150, 116, 56, 54, 162, (p) => { p.box(156, 138, 42, 28, (i, j) => ((i - 156) % 7 < 2 || (j - 138) % 7 < 2 ? R.metal[1] : R.metal[4]), INK); ball(p, 165, 136, 7, R.clay[1], R.clay[4]); ball(p, 178, 133, 8, 0xf3f5f7, R.plastic[1]); ball(p, 191, 137, 6, R.gold[1], R.gold[3]); });
  prop(art, 44, 140, 76, 34, 166, (p) => { F.block(p, 50, 168, 60, 10, 8, R.wood, 0); p.rect(54, 164, 4, 6, R.metal[3]); p.rect(100, 164, 4, 6, R.metal[3]); });
  if (lv === 3) prop(art, 206, 118, 30, 62, 170, (p) => { p.rect(219, 126, 3, 44, R.metal[2]); p.line(212, 172, 229, 172, INK, 3); for (const y of [132, 146, 160]) { p.box(212, y, 17, 6, R.plastic[1], INK); } });
};

const myThuat: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallPeach, R.wallCream, R.wallWhite], accents: [R.clay, R.leafCool, R.purple], floors: [R.floorTan, R.wood, R.woodPale] });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 34, 92, 'sky');
  frame(px, 36, 42, 34, 26, 0xbfe3f0, 0x8fc04f); frame(px, 76, 46, 24, 30, 0xffd9a0, 0xcb6b80, R.gold[3]); F.poster(px, 106, 42, 30, 26, 'art'); frame(px, 142, 44, 36, 24, 0xe6dcee, 0x5a93c6);
  if (lv >= 2) { frame(px, 184, 42, 26, 32, 0xfff0d0, 0xe2432f, R.gold[3]); }
  // Kệ màu: từng hũ bột màu xếp hàng.
  F.locker(px, 34, WALL, 64, 34, R.woodPale); for (let i = 0; i < 8; i++) { px.box(37 + i * 7, WALL - 45, 6, 9, [0xdc4a3a, 0xf9c846, 0x5a93c6, 0x8fc04f, 0x9a7bb8, 0xe78c9d, 0xffa84f, 0x2f6049][i] as Hex, INK_SOFT); }
  px.box(112, WALL - 20, 18, 18, R.brick[1], INK); for (let i = 0; i < 5; i++) px.line(115 + i * 3, WALL - 20, 113 + i * 4, WALL - 35 + (i % 2) * 4, R.wood[1], 2);
  // Hai giá vẽ, một bức còn ướt.
  const easel = (x: number, base: number, kind: number) => prop(art, x - 4, base - 66, 44, 70, base - 2, (p) => { p.line(x + 2, base, x + 13, base - 62, R.wood[2], 2); p.line(x + 32, base, x + 20, base - 62, R.wood[2], 2); p.line(x + 17, base - 60, x + 17, base - 6, R.wood[3], 2); p.box(x, base - 56, 34, 36, 0xfbfaf4, R.wood[3]); if (kind) { p.ellipse(x + 11, base - 40, 6, 6, 0xf6b3bd); p.ellipse(x + 21, base - 36, 6, 6, 0xf9c846); p.ellipse(x + 15, base - 30, 5, 5, 0xdc4a3a); p.line(x + 16, base - 28, x + 17, base - 22, 0x437c36, 2); } else { p.rect(x + 4, base - 34, 26, 11, 0x7fb2dc); p.ellipse(x + 23, base - 45, 5, 5, 0xffa84f); p.poly([[x + 4, base - 34], [x + 12, base - 44], [x + 20, base - 34]], 0x8fc04f); } p.box(x - 1, base - 20, 36, 4, R.wood[1], INK); });
  easel(50, 172, 1); if (lv >= 2) easel(186, 170, 0);
  desk(art, 104, 168, 58, R.woodPale, (p, y) => { p.ellipse(120, y, 9, 5, R.wood[0], INK_SOFT); for (let i = 0; i < 4; i++) p.ellipse(115 + i * 4, y - 1 + (i % 2) * 2, 1, 1, [0xdc4a3a, 0x5a93c6, 0xf9c846, 0x8fc04f][i] as Hex); p.box(140, y - 9, 8, 10, R.glass[1], INK_SOFT); for (let i = 0; i < 3; i++) p.line(142 + i * 2, y - 8, 140 + i * 4, y - 18, R.wood[2]); });
  // Vết màu dây ra sàn, kỷ niệm của khóa trước.
  for (const [x, y, c] of [[96, 184, 0x5a93c6], [102, 187, 0xf9c846], [176, 182, 0xe78c9d]] as const) px.tintEllipse(x, y, 4, 2, c, 0.6);
};

const co: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallMint, R.wallMint, R.wallCream], accents: [R.green, R.green, R.woodDark], floors: [R.wood, R.floorGrey, R.wood] });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 36, 92, 'tree');
  // Bàn cờ treo tường để giảng thế cờ.
  px.box(92, 40, 62, 50, R.wood[2], INK); for (let r = 0; r < 6; r++) for (let c = 0; c < 8; c++) px.rect(95 + c * 7, 43 + r * 7, 7, 7, (r + c) % 2 ? 0x8d5030 : 0xf2d9a8);
  for (const [c, r, light] of [[1, 5, 1], [3, 4, 1], [4, 1, 0], [6, 2, 0], [5, 5, 1], [2, 0, 0]] as const) disc(px, 98 + c * 7, 46 + r * 7, 2, light ? 0xffffff : 0x2a2230, INK_SOFT);
  F.poster(px, 36, 42, 26, 32, 'chart'); papers(px, 164, 44, 3, [0xfff0d0, 0xe4eef6]);
  F.bookcase(px, 34, WALL, 46, 44, lv === 3 ? R.woodDark : R.wood, 8, 3); if (lv >= 2) { F.trophy(px, 170, WALL - 26, 0.9); } F.block(px, 160, WALL, 40, 22, 5, R.wood, 2);
  const board = (x: number, base: number, kind: number) => desk(art, x, base, 40, R.wood, (p, y) => {
    p.poly([[x + 6, y + 5], [x + 33, y + 5], [x + 36, y - 5], [x + 10, y - 5]], kind ? R.gold[0] : R.wood[4], INK_SOFT);
    if (kind) for (let i = 0; i < 4; i++) p.line(x + 11 + i * 7, y + 4, x + 14 + i * 7, y - 4, R.wood[3]); else for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) p.rect(x + 10 + i * 6 + j, y + 2 - j * 3, 5, 2, 0xf2d9a8);
    for (let i = 0; i < 5; i++) { const X = x + 11 + i * 5, Y = y - 4 + (i % 3) * 3; if (kind) p.ellipse(X, Y, 2, 2, i % 2 ? 0xdc4a3a : 0x2a2230, 0xfff0d0); else { p.rect(X, Y - 4, 2, 5, i % 2 ? 0xffffff : 0x2a2230); } }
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
  for (let x = 142; x < 214; x++) px.dot(x, 48 + round(Math.sin((x - 142) / 23) * 3), INK_SOFT);
  for (let i = 0; i < 5; i++) { px.box(145 + i * 14, 50 + (i % 2) * 2, 11, 16, [0xfff6e0, 0xf6e0c8, 0xfbfaf4, 0xe4eef6, 0xfff0d0][i] as Hex, INK_SOFT); for (let k = 0; k < 4; k++) px.rect(147 + i * 14, 54 + (i % 2) * 2 + k * 3, 5 + ((i + k) % 3), 1, 0x8a7a68); px.rect(149 + i * 14, 48 + (i % 2) * 2, 2, 4, R.wood[1]); }
  px.box(146, 76, 60, 14, wood[2], INK); px.rect(150, 81, 52, 2, 0xfff0d0); px.rect(158, 85, 34, 1, 0xfff0d0);
  F.block(px, 150, WALL, 52, 26, 6, wood, 2); for (let i = 0; i < 5; i++) px.box(156 + i * 5, WALL - 47 + (i % 2) * 2, 5, 14 - (i % 2) * 2, [0xdc4a3a, 0x5a93c6, 0xf9c846, 0x55904a, 0x9a7bb8][i] as Hex, INK_SOFT); F.plant(px, 192, WALL - 32, 0.5, R.white, 4);
  // Ghế bành đọc sách và chiếc đèn đứng.
  prop(art, 40, 132, 36, 46, 168, (p) => F.armchair(p, 48, 174, 1, lv === 1 ? R.wood : R.leafCool)); prop(art, 184, 130, 36, 46, 168, (p) => F.armchair(p, 188, 174, -1, lv === 1 ? R.wood : R.brick));
  desk(art, 98, 174, 60, wood, (p, y) => { p.poly([[112, y + 3], [127, y + 1], [142, y + 3], [141, y - 6], [127, y - 4], [113, y - 6]], 0xfbfaf4, INK_SOFT); p.line(127, y + 1, 127, y - 5, INK_SOFT); cup(p, 148, y - 4, 0xb8724f); p.box(101, y - 3, 10, 4, 0x3b5f8d, INK_SOFT); p.box(102, y - 7, 10, 4, 0xdc4a3a, INK_SOFT); });
  if (lv >= 2) prop(art, 76, 104, 24, 64, 160, (p) => { p.rect(87, 120, 2, 40, R.metal[3]); p.line(82, 162, 94, 162, INK, 2); p.poly([[80, 122], [96, 122], [92, 110], [84, 110]], R.gold[0], INK); });
};

const thienNguyen: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallMint, R.wallMint, R.wallCream], accents: [R.leafCool, R.leafCool, R.leafCool], floors: [R.floorTan, R.floorTeal, R.woodPale] });
  F.sideWindow(px, w, 'right', 0.12, 0.84, 34, 94, 'tree');
  // Cây việc tốt: mỗi chiếc lá là một buổi đi.
  px.line(70, 96, 70, 62, R.bark[1], 4); px.line(70, 74, 54, 60, R.bark[1], 3); px.line(70, 70, 88, 58, R.bark[1], 3);
  for (let i = 0; i < 9 + lv * 5; i++) { const a = i * 2.4, r = 5 + Math.sqrt(i) * 5.2; px.ellipse(70 + Math.cos(a) * r, 56 + Math.sin(a) * r * 0.6, 3, 3, [R.leaf[1], R.leaf[0], R.leafCool[1], 0xffd08a][i % 4] as Hex, R.leaf[3]); }
  F.poster(px, 112, 42, 34, 24, 'photo'); F.poster(px, 152, 42, 28, 30, 'cert'); px.box(186, 44, 24, 28, 0xfff6e0, R.leafCool[3]); px.poly([[198, 66], [191, 57], [193, 51], [198, 54], [203, 51], [205, 57]], 0xdc4a3a);
  // Ba thùng phân loại rác, kệ cây giống.
  for (let i = 0; i < 3; i++) { const c = [R.leafCool, R.gold, R.blue][i] as typeof R.blue; px.box(112 + i * 22, WALL - 30, 18, 28, c[2], INK); px.box(111 + i * 22, WALL - 34, 20, 5, c[1], INK); px.rect(117 + i * 22, WALL - 22, 8, 8, 0xfff6e0); px.rect(119 + i * 22, WALL - 20, 4, 4, c[3]); }
  if (lv >= 2) { F.locker(px, 182, WALL, 30, 30, R.woodPale); F.plant(px, 190, WALL - 31, 0.5, R.brick, 2); F.plant(px, 204, WALL - 31, 0.6, R.brick, 9); }
  // Thùng quà đang gói.
  prop(art, 34, 122, 60, 54, 166, (p) => { p.box(40, 144, 30, 24, R.clay[1], INK); p.rect(53, 145, 4, 22, 0xdc4a3a); p.box(66, 150, 22, 18, R.clay[0], INK); p.rect(75, 151, 3, 16, 0x5a93c6); p.box(44, 130, 22, 14, R.clay[0], INK); p.rect(53, 131, 3, 12, 0xf9c846); });
  desk(art, 112, 172, 64, R.woodPale, (p, y) => { p.box(118, y - 8, 20, 10, 0xe78c9d, INK_SOFT); p.box(120, y - 13, 18, 6, 0x5a93c6, INK_SOFT); p.box(146, y - 6, 12, 8, 0xfbfaf4, INK_SOFT); F.plant(p, 168, y + 2, 0.45, R.brick, 5); });
};

const phatThanh: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallLilac, R.wallBlue, R.wallBlue], accents: [R.navy, R.navy, R.navy], floors: [R.floorTan, R.floorGrey, R.wood] });
  F.sideWindow(px, w, 'right', 0.16, 0.82, 36, 92, 'sky');
  const foam = lv === 1 ? R.steelBlue : R.navy;
  for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) { const x = 34 + c * 14, y = 40 + r * 13; if (lv === 1 && hash2(c, r, 3) > 0.7) continue; px.box(x, y, 13, 12, ((r + c) % 2 ? foam[1] : foam[2]) as Hex, foam[3]); px.line(x + 2, y + 9, x + 10, y + 2, foam[0]); }
  px.box(76, 46, 40, 13, 0xdc4a3a, INK); for (let i = 0; i < 6; i++) px.rect(81 + i * 5, 51, 3, 4, 0xfff0d0);
  papers(px, 168, 44, 3, [0xfff0d0, 0xfbfaf4, 0xe4eef6]); px.ellipse(190, 78, 9, 9, 0xfbfaf4, INK); px.line(190, 78, 190, 72, INK); px.line(190, 78, 195, 80, INK);
  speaker(px, 34, WALL, 34); speaker(px, 186, WALL, 34); F.locker(px, 62, WALL, 40, 26, R.metal); for (let i = 0; i < 6; i++) px.dot(68 + i * 5, WALL - 20, i % 2 ? 0x55d06a : 0xf9693a);
  // Bàn dẫn chương trình với hai mi crô, bàn trộn tiếng.
  desk(art, 84, 172, 84, lv === 3 ? R.woodDark : R.wood, (p, y) => {
    p.poly([[106, y + 4], [146, y + 4], [143, y - 7], [109, y - 7]], R.plastic[2], INK); for (let i = 0; i < 6; i++) { p.rect(112 + i * 5, y - 4, 1, 7, R.metal[1]); p.rect(111 + i * 5, y - 2 + (i % 3) * 2, 3, 2, 0xf9c846); }
    for (const x of [96, 156]) { p.line(x, y + 2, x + (x < 120 ? 6 : -6), y - 14, R.metal[2], 2); p.ellipse(x + (x < 120 ? 7 : -7), y - 17, 3, 4, R.plastic[0], INK); }
    if (lv >= 2) F.monitor(p, 116, y - 5, true, lv === 3);
  });
  chair(art, 62, 172, 1, R.navy); chair(art, 180, 172, -1, R.navy);
};

const amNhac: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallPeach, R.wallLilac, R.wallLilac], accents: [R.clay, R.purple, R.purple], floors: [R.wood, R.wood, R.woodDark] });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 34, 92, 'tree');
  for (let i = 0; i < 5; i++) for (let x = 34; x < 122; x++) px.dot(x, round(41 + i * 4 + Math.sin(x / 13) * 4), R.purple[2]);
  for (const [i, x] of [42, 58, 74, 92, 108].entries()) { const y = round(46 + (i % 3) * 4 + Math.sin(x / 13) * 4); px.ellipse(x, y, 3, 2, INK); px.rect(x + 2, y - 11, 1, 11, INK); if (i % 2) px.rect(x + 3, y - 11, 4, 2, INK); }
  guitar(px, 142, 48, R.wood); guitar(px, 164, 50, R.red); if (lv >= 2) guitar(px, 186, 48, R.blue); px.rect(134, 44, 62, 3, R.wood[2]);
  // Đàn ghi âm đặt sát tường, ghế dài.
  F.locker(px, 34, WALL, 26, 34, R.wood); px.box(66, WALL - 26, 58, 8, R.plastic[2], INK); px.rect(68, WALL - 24, 54, 5, 0xfbfaf4); for (let i = 0; i < 12; i++) px.rect(71 + i * 4, WALL - 24, 2, 3, INK); px.line(72, WALL - 18, 84, WALL - 1, R.metal[3], 2); px.line(116, WALL - 18, 104, WALL - 1, R.metal[3], 2);
  // Dàn trống.
  prop(art, 144, 116, 82, 64, 170, (p) => {
    for (const [x, y] of [[156, 130], [212, 128]] as const) { p.line(x, y, x + (x < 180 ? -4 : 4), 170, R.metal[3], 2); p.ellipse(x, y, 11, 3, R.gold[1], R.gold[3]); p.rect(x - 5, y - 1, 6, 1, R.gold[0]); }
    p.box(164, 138, 18, 13, R.red[1], INK); p.ellipse(173, 138, 9, 3, 0xfbfaf4, INK); p.box(188, 138, 18, 13, R.red[1], INK); p.ellipse(197, 138, 9, 3, 0xfbfaf4, INK);
    p.ellipse(185, 160, 17, 16, R.red[2], INK); p.ellipse(185, 160, 13, 12, 0xfbfaf4, INK_SOFT); star(p, 185, 160, 7, 0xf9c846);
  });
  prop(art, 84, 118, 22, 60, 168, (p) => micStand(p, 94, 172, 46));
  prop(art, 34, 136, 30, 42, 168, (p) => speaker(p, 38, 172, 34));
  if (lv === 3) for (let i = 0; i < 6; i++) disc(px, 44 + i * 32, 36, 2, [0xf9c846, 0xf6b3bd, 0x7fb2dc][i % 3] as Hex, INK_SOFT);
};

const kyNang: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallWhite, R.wallWhite, R.wallMint], accents: [R.red, R.red, R.red], floors: [R.floorGrey, R.floorTeal, R.woodPale] });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 36, 92, 'tree');
  px.box(38, 42, 40, 32, 0xffffff, R.red[3]); px.rect(54, 47, 8, 22, 0xdc4a3a); px.rect(47, 54, 22, 8, 0xdc4a3a);
  // Sơ đồ sáu bước sơ cứu.
  px.box(88, 40, 82, 40, 0xfff6e0, R.wood[3]); for (let i = 0; i < 6; i++) { const x = 92 + (i % 3) * 26, y = 44 + Math.floor(i / 3) * 18; px.box(x, y, 22, 14, 0xe4eef6, INK_SOFT); disc(px, x + 7, y + 5, 2, 0xf3cda8, INK_SOFT); px.line(x + 7, y + 7, x + 14, y + 10, R.navy[1], 2); px.rect(x + 16, y + 3, 3, 3, 0xdc4a3a); }
  px.box(180, 44, 28, 34, R.white[1], INK); px.rect(190, 50, 8, 20, 0xdc4a3a); px.rect(184, 56, 20, 8, 0xdc4a3a);
  F.locker(px, 34, WALL, 50, 42, R.white, true); if (lv >= 2) F.locker(px, 92, WALL, 34, 28, R.red); for (let i = 0; i < 3; i++) { px.box(150 + i * 14, WALL - 22, 9, 20, 0xdc4a3a, INK); px.rect(153 + i * 14, WALL - 26, 3, 4, INK); px.rect(152 + i * 14, WALL - 14, 5, 5, 0xfff6e0); }
  // Chiếu tập hô hấp nhân tạo với hình nhân, cáng cứu thương.
  prop(art, 82, 146, 92, 34, 158, (p) => { p.poly([[88, 174], [160, 174], [168, 158], [98, 158]], R.blue[0], R.blue[3]); p.ellipse(108, 163, 5, 4, 0xf3cda8, INK); p.box(113, 160, 24, 8, 0xf9693a, INK); p.box(137, 161, 20, 6, R.navy[1], INK); });
  if (lv >= 2) prop(art, 182, 112, 34, 64, 164, (p) => { for (const x of [190, 206]) p.rect(x, 120, 3, 48, R.wood[1]); p.box(192, 126, 15, 36, 0xf3f5f7, INK); p.rect(197, 138, 5, 12, 0xdc4a3a); p.rect(194, 142, 11, 4, 0xdc4a3a); });
};

const nauAn: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallYellow, R.wallCream, R.wallWhite], accents: [R.clay, R.leafCool, R.clay], floors: [R.brick, R.floorTan, R.floorTan], wet: true });
  F.sideWindow(px, w, 'right', 0.12, 0.8, 34, 88, 'tree');
  // Giá treo xoong chảo, kệ gia vị.
  px.rect(36, 44, 74, 3, R.metal[3]); for (let i = 0; i < 4; i++) { const x = 46 + i * 18; px.line(x, 46, x, 54, R.metal[2], 2); px.ellipse(x, 61, 7, 7, i % 2 ? R.plastic[1] : R.metal[1], INK); px.ellipse(x - 1, 60, 4, 4, i % 2 ? R.plastic[0] : R.metal[0]); }
  px.rect(122, 60, 84, 4, R.wood[2]); px.rect(122, 64, 84, 1, INK); for (let i = 0; i < 9; i++) px.box(125 + i * 9, 50, 7, 10, [0xdc4a3a, 0xf9c846, 0x8fc04f, 0xfbfaf4, 0xb8724f, 0xf9693a, 0x55904a, 0xffe58a, 0x9c5f30][i] as Hex, INK_SOFT);
  // Bếp hai lò có nồi canh, chậu rửa.
  F.block(px, 34, WALL, 88, 32, 9, R.white, 0); px.box(40, WALL - 28, 30, 22, R.plastic[2], INK); px.rect(44, WALL - 20, 22, 10, 0x6b3a24); for (const x of [46, 62]) disc(px, x, WALL - 25, 1, 0xf9c846, INK);
  px.box(42, WALL - 56, 26, 16, R.metal[1], INK); px.rect(44, WALL - 54, 6, 10, R.metal[0]); px.box(40, WALL - 59, 30, 4, R.metal[2], INK); art.fixtures.push({ kind: 'steam', x: 55, y: WALL - 62 });
  px.box(84, WALL - 42, 30, 6, R.metal[2], INK); px.path([[99, WALL - 42], [99, WALL - 53], [106, WALL - 53], [106, WALL - 49]], R.metal[1], 2);
  F.locker(px, 134, WALL, 28, lv === 1 ? 44 : 58, lv === 3 ? R.metal : R.white); F.block(px, 170, WALL, 40, 26, 6, R.woodPale, 0); px.box(176, WALL - 44, 22, 13, R.metal[1], INK); px.rect(179, WALL - 41, 12, 7, R.plastic[2]);
  // Bàn bếp giữa phòng: thớt, rau, tô bún.
  desk(art, 78, 174, 100, lv === 3 ? R.white : R.woodPale, (p, y) => { p.box(88, y - 1, 24, 5, R.wood[0], INK_SOFT); p.ellipse(95, y - 2, 4, 3, 0xdc4a3a, INK_SOFT); p.ellipse(104, y - 2, 4, 3, 0x8fc04f, INK_SOFT); p.poly([[122, y - 5], [140, y - 5], [136, y + 3], [126, y + 3]], 0xffffff, INK_SOFT); p.ellipse(131, y - 5, 9, 3, 0xffd08a, INK_SOFT); p.rect(128, y - 7, 6, 2, 0x55904a); for (let i = 0; i < 3; i++) p.ellipse(153 + i * 6, y - (i % 2) * 3, 4, 4, 0xfff0d0, INK_SOFT); });
  if (lv >= 2) for (let i = 0; i < 3; i++) { px.poly([[178 + i * 11, 70], [186 + i * 11, 70], [188 + i * 11, 84], [176 + i * 11, 84]], [0xf6b3bd, 0xbfe3f0, 0xffe58a][i] as Hex, INK_SOFT); }
};

const truyenThong: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallBlue, R.wallWhite, R.wallWhite], accents: [R.steelBlue, R.navy, R.navy], floors: [R.floorGrey, R.floorGrey, R.woodPale] });
  F.sideWindow(px, w, 'right', 0.16, 0.82, 36, 92, 'sky', lv === 1);
  // Phông chụp cuộn xuống sàn.
  px.rect(38, 38, 62, 4, R.metal[3]); px.poly([[41, 42], [97, 42], [97, 126], [104, 146], [32, 146], [41, 126]], (x, y) => mixHex(R.green[1], R.green[0], (x + y) % 7 < 2 ? 0.7 : 0.2), R.green[3]);
  for (let i = 0; i < 8; i++) { const x = 110 + (i % 4) * 25, y = 42 + Math.floor(i / 4) * 21; px.box(x, y, 21, 17, 0xfbfaf4, INK_SOFT); px.rect(x + 2, y + 2, 17, 10, [0xbfe3f0, 0xffd9a0, 0xcfe8a8, 0xf6b3bd, 0xe6dcee, 0xffe58a, 0x9cc6d5, 0xe9bf80][i] as Hex); px.rect(x + 6 + (i % 3) * 3, y + 6, 3, 6, 0x4f3a48); }
  F.locker(px, 108, WALL, 38, 34, R.plastic, true); for (let i = 0; i < 3; i++) { px.box(113 + i * 10, WALL - 26, 8, 6, R.metal[1], INK); disc(px, 117 + i * 10, WALL - 23, 1, 0x68c0e0, INK); }
  // Bàn dựng phim hai màn hình.
  desk(art, 148, 170, 72, lv === 3 ? R.woodDark : R.wood, (p, y) => { F.monitor(p, 154, y + 1, true, true); if (lv >= 2) F.monitor(p, 184, y + 1, true, true); p.box(186, y + 1, 18, 4, R.plastic[1], INK_SOFT); }); prop(art, 162, 136, 26, 46, 176, (p) => F.officeChair(p, 174, 180, R.red));
  // Máy ảnh trên chân ba càng, đèn chụp.
  prop(art, 88, 118, 40, 66, 172, (p) => { p.line(108, 142, 98, 178, R.plastic[1], 2); p.line(108, 142, 118, 178, R.plastic[1], 2); p.line(108, 142, 109, 174, R.plastic[0], 2); p.box(98, 128, 20, 14, R.plastic[2], INK); p.box(103, 124, 9, 5, R.plastic[1], INK); disc(p, 101, 135, 5, R.plastic[0]); disc(p, 100, 135, 2, 0x68c0e0); });
  if (lv >= 2) prop(art, 28, 106, 32, 74, 168, (p) => { p.rect(43, 124, 2, 50, R.metal[3]); p.line(36, 175, 52, 175, INK, 2); p.poly([[34, 112], [54, 116], [52, 130], [36, 128]], 0xfff6e0, INK); });
};

const vuDao: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallPeach, R.wallLilac, R.wallPeach], accents: [R.pinkCloth, R.pinkCloth, R.purple], floors: [R.woodPale, R.woodPale, R.woodPale] });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 36, 92, 'tree');
  // Gương suốt một bức tường, có tay vịn; gương phản chiếu cả phòng.
  const x1 = lv === 1 ? 158 : 212;
  px.box(34, 42, x1 - 34, WALL - 46, (x, y) => ((x * 2 + y) % 74 < 9 ? 0xf5fbfd : (x * 2 + y) % 74 < 13 ? R.glass[0] : y > 104 ? R.woodPale[1] : R.glass[1]) as Hex, R.metal[3]); for (let x = 34 + 45; x < x1 - 8; x += 45) px.rect(x, 43, 1, WALL - 48, R.glass[3]);
  px.rect(32, 96, x1 - 28, 3, R.wood[1]); px.rect(32, 99, x1 - 28, 1, INK); for (let x = 40; x < x1; x += 40) px.rect(x, 96, 3, 9, R.metal[2]);
  if (lv === 1) { F.poster(px, 172, 44, 32, 32, 'art'); F.locker(px, 170, WALL, 38, 32, R.pinkCloth); }
  if (lv >= 2) { px.line(128, 14, 128, 24, INK); px.ellipse(128, 31, 8, 8, (x, y) => ((x + y) % 4 < 2 ? 0xffffff : (x * 3 + y) % 5 < 2 ? 0xe78c9d : 0x9cc6d5) as Hex, INK); }
  prop(art, 32, 124, 30, 46, 160, (p) => speaker(p, 36, 164, 34)); prop(art, 200, 124, 30, 46, 160, (p) => speaker(p, 204, 164, 34));
  // Vệt đèn màu trên sàn, chai nước và túi ở góc.
  if (lv === 3) for (const [x, c] of [[90, 0xe78c9d], [130, 0x7fb2dc], [170, 0xf9c846]] as const) px.tintEllipse(x, 160, 18, 7, c, 0.35);
  for (let i = 0; i < 3; i++) { px.box(68 + i * 6, WALL + 4, 4, 9, [0x7fb2dc, 0xf6b3bd, 0xcfe8a8][i] as Hex, INK_SOFT); }
};

const tranhBien: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallCream, R.wallCream, R.wallPeach], accents: [R.red, R.navy, R.woodDark], floors: [R.floorTan, R.wood, R.wood] });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 36, 92, 'tree');
  F.blackboard(px, 72, 42, 108, 42, lv === 3); px.line(126, 46, 126, 79, 0xf3f5f7); for (let i = 0; i < 3; i++) { px.rect(80, 58 + i * 7, 26 + ((i * 7) % 11), 1, 0xf3f5f7); px.rect(134, 58 + i * 7, 22 + ((i * 11) % 13), 1, 0xffe58a); } px.rect(86, 49, 26, 3, 0xffd08a); px.rect(140, 49, 26, 3, 0xbfe3f0);
  px.box(36, 44, 28, 34, R.red[1], INK); star(px, 50, 58, 8, 0xf9c846); papers(px, 188, 46, 2, [0xfff0d0, 0xfbfaf4]);
  F.bookcase(px, 34, WALL, 34, 30, R.wood, 5, 2); if (lv >= 2) { F.block(px, 184, WALL, 30, 22, 5, R.wood, 0); F.trophy(px, 194, WALL - 27, 0.9); F.trophy(px, 206, WALL - 27, 0.75); }
  // Hai bục phát biểu quay vào nhau, đồng hồ đếm giờ ở giữa.
  const podium = (x: number, dir: 1 | -1, ramp: typeof R.red) => prop(art, x - 6, 118, 40, 58, 168, (p) => { p.poly([[x + 2, 170], [x + 26, 170], [x + 24, 138], [x + 4, 138]], ramp[2], INK); p.poly([[x - 1, 138], [x + 29, 138], [x + 27, 131], [x + 1, 131]], ramp[1], INK); star(p, x + 14, 153, 6, 0xf9c846); p.line(x + 14 + dir * 4, 132, x + 14 + dir * 7, 122, R.metal[2], 2); p.ellipse(x + 14 + dir * 7, 121, 2, 3, R.plastic[1], INK); });
  podium(62, 1, R.red); podium(164, -1, R.blue as unknown as typeof R.red);
  desk(art, 108, 178, 36, R.wood, (p, y) => { p.box(116, y - 9, 20, 11, R.plastic[2], INK); p.rect(119, y - 6, 4, 5, 0xf9693a); p.rect(125, y - 6, 2, 5, 0xf9693a); p.rect(129, y - 6, 4, 5, 0xf9693a); });
};

const ngoaiNgu: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallBlue, R.wallBlue, R.wallWhite], accents: [R.blue, R.blue, R.navy], floors: [R.floorGrey, R.floorTan, R.woodPale] });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 36, 92, 'sky');
  F.poster(px, 78, 46, 98, 44, 'map'); for (const [x, y] of [[96, 60], [118, 68], [142, 58], [160, 70]] as const) { px.rect(x, y, 1, 5, INK); disc(px, x, y - 1, 2, 0xdc4a3a, INK_SOFT); }
  bunting(px, 32, 214, 34, [0xdc4a3a, 0xf3f5f7, 0x5a93c6, 0xf9c846, 0x55904a]);
  for (let i = 0; i < 6; i++) { const x = 34 + (i % 2) * 19, y = 50 + Math.floor(i / 2) * 14; px.box(x, y, 16, 11, [0xffd9a0, 0xbfe3f0, 0xcfe8a8, 0xf6b3bd, 0xe6dcee, 0xfff0d0][i] as Hex, INK_SOFT); px.rect(x + 11, y + 2, 3, 3, 0xdc4a3a); }
  F.poster(px, 184, 52, 24, 30, 'notice'); F.bookcase(px, 34, WALL, 48, 32, R.woodPale, 6, 2);
  // Quả địa cầu, màn hình gọi bạn phương xa.
  F.block(px, 96, WALL, 74, 18, 6, R.wood, 0); px.ellipse(112, WALL - 34, 10, 10, 0x5a93c6, INK); px.ellipse(109, WALL - 37, 4, 4, 0x8fc04f); px.ellipse(116, WALL - 30, 4, 3, 0x8fc04f); px.path([[104, WALL - 44], [101, WALL - 34], [106, WALL - 25]], R.gold[2], 2); px.rect(108, WALL - 25, 9, 2, R.gold[3]);
  if (lv >= 2) { px.box(130, WALL - 48, 36, 25, R.plastic[2], INK); px.rect(132, WALL - 46, 32, 20, 0xbfe3f0); disc(px, 142, WALL - 37, 4, 0xf3cda8, INK_SOFT); px.rect(138, WALL - 33, 9, 7, 0xdc4a3a); disc(px, 154, WALL - 37, 4, 0xe6b98f, INK_SOFT); px.rect(150, WALL - 33, 9, 7, 0x55904a); }
  desk(art, 92, 176, 66, R.woodPale, (p, y) => { p.box(100, y - 3, 14, 5, 0xdc4a3a, INK_SOFT); p.box(101, y - 7, 14, 4, 0x5a93c6, INK_SOFT); cup(p, 122, y - 3); for (let i = 0; i < 3; i++) { p.rect(138 + i * 6, y - 12, 1, 13, INK); p.box(139 + i * 6, y - 12, 6, 5, [0xdc4a3a, 0xf3f5f7, 0x5a93c6][i] as Hex, INK_SOFT); } });
  chair(art, 68, 176, 1, R.blue); chair(art, 166, 176, -1, R.blue);
};

const khkt: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallWhite, R.wallWhite, R.wallBlue], accents: [R.steelBlue, R.steelBlue, R.navy], floors: [R.cement, R.floorGrey, R.floorGrey] });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 36, 92, 'sky');
  // Bảng treo dụng cụ, bản vẽ rô bốt.
  px.box(36, 42, 66, 40, R.woodPale[1], INK); for (let y = 46; y < 80; y += 5) for (let x = 40; x < 100; x += 5) px.dot(x, y, R.woodPale[4]);
  px.line(46, 50, 46, 72, R.metal[3], 3); px.box(42, 48, 9, 5, R.metal[2], INK); px.line(60, 50, 60, 74, 0xdc4a3a, 3); px.line(60, 48, 60, 56, R.metal[1], 2); px.poly([[72, 74], [76, 50], [80, 74]], R.metal[1], INK); disc(px, 90, 56, 5, R.metal[1]); disc(px, 90, 56, 2, R.woodPale[1]); px.line(90, 61, 90, 75, R.metal[2], 3);
  px.box(112, 42, 52, 40, R.navy[1], R.navy[4]); for (let x = 116; x < 162; x += 8) px.rect(x, 43, 1, 38, R.navy[0]); for (let y = 48; y < 80; y += 8) px.rect(113, y, 50, 1, R.navy[0]); px.box(130, 50, 16, 12, R.navy[1], 0xf3f5f7); px.box(127, 63, 22, 12, R.navy[1], 0xf3f5f7); px.rect(134, 54, 2, 2, 0xf3f5f7); px.rect(140, 54, 2, 2, 0xf3f5f7);
  papers(px, 174, 46, 3, [0xfff0d0, 0xe4eef6]);
  F.locker(px, 34, WALL, 44, 36, R.metal); F.locker(px, 84, WALL, 30, 28, R.red); if (lv >= 2) { px.box(170, WALL - 48, 38, 46, R.plastic[1], INK); px.rect(173, WALL - 44, 32, 26, R.plastic[4]); px.rect(173, WALL - 38, 32, 2, R.metal[1]); px.rect(186, WALL - 36, 5, 6, 0xf9693a); px.box(182, WALL - 24, 13, 6, 0x8fc04f, INK_SOFT); px.rect(174, WALL - 12, 8, 4, 0x68c0e0); }
  // Bàn máy: màn hình viết lệnh, mỏ hàn; rô bốt đứng cạnh.
  desk(art, 58, 172, 84, lv === 3 ? R.white : R.wood, (p, y) => { F.monitor(p, 66, y + 1, true, lv >= 2); p.box(98, y - 1, 18, 5, 0x2f6049, INK_SOFT); for (let i = 0; i < 4; i++) p.rect(101 + i * 4, y, 2, 2, i % 2 ? 0xf9c846 : 0xd5dde0); p.line(124, y + 2, 132, y - 10, R.metal[1], 2); p.line(130, y - 8, 134, y - 13, 0xf9693a, 3); });
  prop(art, 160, 122, 46, 56, 170, (p) => { p.box(170, 132, 24, 17, R.metal[1], INK); p.rect(173, 136, 18, 8, R.plastic[3]); p.rect(176, 138, 4, 4, 0x55d06a); p.rect(184, 138, 4, 4, 0x55d06a); p.line(182, 132, 182, 125, INK); disc(p, 182, 125, 2, 0xdc4a3a); p.box(168, 149, 28, 15, R.gold[1], INK); p.rect(174, 153, 8, 3, R.gold[3]); p.box(161, 150, 8, 5, R.metal[2], INK); p.box(195, 150, 8, 5, R.metal[2], INK); for (const x of [172, 182, 192]) disc(p, x, 168, 4, R.plastic[2]); });
  seat(art, 84, 182, R.metal); seat(art, 122, 182, R.metal);
};

const lichSu: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallYellow, R.wallCream, R.wallCream], accents: [R.brick, R.brick, R.woodDark], floors: [R.brick, R.brick, R.wood] });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 36, 92, 'tree');
  // Mặt trống đồng, tranh dân gian đàn lợn và gà.
  disc(px, 126, 62, 23, R.gold[2]); for (const r of [18, 13, 8]) disc(px, 126, 62, r, (r === 13 ? R.gold[1] : R.gold[2]) as Hex, R.gold[3]); star(px, 126, 62, 7, R.gold[0]); for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; px.dot(round(126 + Math.cos(a) * 15.5), round(62 + Math.sin(a) * 15.5), R.gold[4]); }
  px.box(38, 42, 28, 38, 0xfff0d0, R.red[3]); px.ellipse(52, 62, 9, 7, 0x4f3a48, INK); disc(px, 49, 61, 3, 0xfff0d0, INK_SOFT); px.rect(43, 47, 18, 3, 0xdc4a3a);
  px.box(72, 42, 24, 38, 0xffe0b0, R.red[3]); px.ellipse(84, 62, 7, 6, 0xdc4a3a, INK); px.ellipse(90, 54, 3, 4, 0xf9c846, INK); px.poly([[78, 60], [73, 52], [80, 57]], 0x39703f); px.line(82, 68, 82, 73, 0xb0761f); px.line(87, 68, 87, 73, 0xb0761f);
  for (let i = 0; i < 3; i++) { const x = 164 + i * 17; px.poly([[x, 60], [x + 13, 60], [x + 6.5, 46]], R.gold[0], R.wood[3]); px.rect(x + 2, 62, 9, 1, R.wood[2]); }
  F.locker(px, 34, WALL, 54, 34, R.woodDark, true); if (lv >= 2) F.bookcase(px, 164, WALL, 44, 42, R.woodDark, 4, 3); for (const x of [44, 60, 76]) { px.ellipse(x, WALL - 40, 5, 6, [R.clay[1], R.blue[0], R.brick[1]][(x - 44) / 16] as Hex, INK); px.rect(x - 2, WALL - 48, 5, 3, R.clay[3]); }
  // Cối đá, trống hội trên giá, bộ ấm chè.
  prop(art, 176, 122, 48, 54, 166, (p) => { p.line(182, 170, 192, 148, R.wood[3], 3); p.line(218, 170, 208, 148, R.wood[3], 3); p.ellipse(200, 142, 17, 14, R.red[1], INK); p.ellipse(200, 142, 13, 10, 0xfff0d0, R.wood[3]); p.ellipse(200, 142, 4, 3, 0xdc4a3a); });
  prop(art, 36, 140, 40, 38, 170, (p) => { p.poly([[42, 158], [70, 158], [66, 173], [46, 173]], R.stone[2], INK); p.ellipse(56, 158, 14, 5, R.stone[1], INK); p.ellipse(56, 158, 8, 3, R.stone[4]); p.line(60, 157, 68, 143, R.wood[2], 3); });
  desk(art, 98, 172, 60, R.woodDark, (p, y) => { p.ellipse(127, y, 14, 4, R.wood[1], INK_SOFT); p.poly([[122, y - 1], [133, y - 1], [131, y - 10], [124, y - 10]], R.clay[1], INK); p.path([[133, y - 7], [137, y - 9]], R.clay[2], 2); cup(p, 112, y - 3, 0xffffff); cup(p, 139, y - 3, 0xffffff); });
  seat(art, 90, 172, R.wood); seat(art, 168, 176, R.wood);
};

const thienVan: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallLilac, R.wallBlue, R.wallLilac], accents: [R.navy, R.navy, R.navy], floors: [R.floorGrey, R.wood, R.woodDark] });
  F.sideWindow(px, w, 'right', 0.1, 0.86, 30, 96, 'sky');
  // Bản đồ sao cả một mảng tường.
  px.box(36, 38, 104, 50, (x, y) => (x % 11 === (y * 7) % 11 && hash2(x, y, 9) > 0.86 ? 0xe6dcee : mixHex(R.navy[3], R.purple[3], (y - 38) / 70)) as Hex, R.gold[3]);
  const sky: readonly Pt[] = [[48, 50], [58, 46], [68, 52], [80, 50], [84, 62], [98, 64], [96, 52]]; px.path(sky, 0x7fb2dc); for (const [x, y] of sky) px.rect(x - 1, y - 1, 3, 3, 0xffe58a);
  disc(px, 122, 54, 8, 0xffe9b0, 0xdca02d); px.ellipse(119, 52, 2, 2, 0xdca02d); px.ellipse(56, 74, 6, 6, 0xe3a05e, INK_SOFT); px.ellipse(56, 74, 11, 2, 0xffe58a); px.ellipse(80, 77, 4, 4, 0xdc4a3a, INK_SOFT); px.ellipse(100, 78, 5, 5, 0x5a93c6, INK_SOFT);
  // Mô hình hệ Mặt Trời treo trần.
  for (const [x, len, r, c] of [[158, 28, 6, 0xf9c846], [174, 20, 3, 0x5a93c6], [186, 30, 4, 0xdc4a3a], [200, 22, 5, 0xe3a05e]] as const) { px.line(x, 15, x, 15 + len, INK_SOFT); disc(px, x, 15 + len + r, r, c); }
  F.poster(px, 154, 62, 26, 24, 'photo'); F.poster(px, 186, 62, 24, 24, 'chart');
  F.locker(px, 34, WALL, 48, 30, R.navy, true); for (let i = 0; i < 4; i++) { px.box(38 + i * 11, WALL - 42, 8, 11, R.glass[0], INK_SOFT); px.rect(40 + i * 11, WALL - 37, 4, 5, [0x8fc04f, 0xf9c846, 0xb8724f, 0x55904a][i] as Hex); }
  F.bookcase(px, 92, WALL, 40, 30, R.woodDark, 3, 2); if (lv >= 2) { F.plant(px, 150, WALL + 2, 0.9, R.white, 6); F.plant(px, 172, WALL + 2, 0.7, R.brick, 8); }
  // Kính thiên văn quay ra cửa sổ.
  const s = lv === 3 ? 1.2 : 1;
  prop(art, 156, 104, 76, 76, 174, (p) => { p.line(190, 146, 176, 178, R.wood[2], 3); p.line(190, 146, 206, 178, R.wood[2], 3); p.line(190, 146, 191, 174, R.wood[3], 3); disc(p, 190, 146, 4, R.metal[2]); p.poly([[168, 154], [172, 160], [190 + 28 * s, 124 + 2], [190 + 24 * s, 114]], lv === 1 ? R.metal[1] : 0xf3f5f7, INK); p.poly([[190 + 20 * s, 119], [190 + 25 * s, 128], [190 + 33 * s, 122], [190 + 28 * s, 111]], R.navy[1], INK); p.box(163, 154, 8, 7, R.plastic[1], INK); });
  desk(art, 70, 176, 62, R.wood, (p, y) => { p.poly([[80, y + 4], [116, y + 4], [120, y - 6], [84, y - 6]], R.navy[2], INK_SOFT); for (let i = 0; i < 7; i++) p.dot(88 + i * 4, y - 3 + (i % 3) * 2, 0xffe58a); p.ellipse(124, y - 6, 5, 5, 0x5a93c6, INK); p.ellipse(122, y - 7, 2, 2, 0x8fc04f); });
  seat(art, 58, 176, R.navy);
};

const PAINTERS: Readonly<Record<SocietyId, Painter>> = {
  the_thao: theThao, my_thuat: myThuat, co, sach, thien_nguyen: thienNguyen, phat_thanh: phatThanh, am_nhac: amNhac, ky_nang: kyNang,
  nau_an: nauAn, truyen_thong: truyenThong, vu_dao: vuDao, tranh_bien: tranhBien, ngoai_ngu: ngoaiNgu, khkt, lich_su: lichSu, thien_van: thienVan,
};
export const clubPainter = (club: SocietyId | undefined): Painter => (club ? PAINTERS[club] : empty);
