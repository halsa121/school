import * as F from './roomKit';
import type { Hex, Pt, Px } from './px';
import { ditherRamp, hash2, mixHex } from './px';
import { INK, INK_SOFT, R } from './ramps';
import { prop, shell, type Painter } from './rooms';

/** Phòng mở từ Cấp 6 trở lên, bày bằng đúng bộ đồ đạc sẵn có của trường. */

const star = (cx: number, cy: number, r: number): Pt[] => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? r * 0.42 : r; return [cx + Math.cos(a) * k, cy + Math.sin(a) * k] as Pt; });
/** Lá cờ hoặc phông đỏ sao vàng treo trên tường. */
const flag = (px: Px, x: number, y: number, w: number, h: number) => { px.box(x, y, w, h, (i, j) => ((i + (j >> 2)) % 17 < 2 ? R.red[2] : R.red[1]) as Hex, R.red[3]); px.poly(star(x + w / 2, y + h / 2 + 1, h * 0.34), 0xf9c846); };
/** Chồng giấy hoặc sách nằm ngang. */
const pile = (px: Px, x: number, base: number, n: number, colors: readonly Hex[] = [0xfbfaf4]) => { for (let i = 0; i < n; i++) px.box(x + (i % 2), base - 4 - i * 4, 16, 4, colors[i % colors.length] as Hex, INK_SOFT); };

export const phongDoan: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallCream, R.wallCream, R.wallPeach], accents: [R.blue, R.blue, R.red], floors: [R.floorTan, R.floorGrey, R.wood] });
  flag(px, 118, 36, 64, 38);
  px.box(116, 78, 68, 9, R.blue[2], INK); for (let i = 0; i < 9; i++) px.rect(121 + i * 7, 81, 4, 3, 0xfff6e0);
  F.locker(px, 34, 106, 40, 56, lv === 3 ? R.woodPale : R.steelBlue, lv > 1);
  // Trống lân và cuộn băng rôn trên nóc tủ.
  px.ellipse(46, 45, 9, 5, R.red[1], INK); px.rect(38, 45, 17, 4, R.red[2]); px.ellipse(46, 43, 7, 3, 0xfff0d0, INK_SOFT); px.box(58, 44, 15, 5, R.gold[1], INK_SOFT);
  F.poster(px, 82, 36, 26, 34, 'photo'); F.poster(px, 192, 36, 24, 30, 'cert');
  px.box(222, 40, 42, 30, R.clay[1], R.wood[3]); for (let i = 0; i < 6; i++) px.box(226 + (i % 3) * 12, 44 + Math.floor(i / 3) * 12, 9, 8, [0xfff6a8, 0xf6b3bd, 0xbfe3f0, 0xcfe8a8, 0xfff6e0, 0xffd08a][i] as Hex, INK_SOFT);
  F.sideWindow(px, w, 'right', 0.14, 0.82, 32, 76, 'tree');
  if (lv >= 2) F.bookcase(px, 196, 108, 50, 34, R.wood, 6, 2);
  if (lv === 3) { F.trophy(px, 208, 72, 0.9); F.trophy(px, 228, 72, 0.8); }
  prop(art, 74, 106, 26, 46, 142, (p) => F.chairSide(p, 80, 146, 1, R.wood)); prop(art, 202, 106, 26, 46, 142, (p) => F.chairSide(p, 208, 146, -1, R.wood));
  prop(art, 104, 104, 96, 54, 148, (p) => { F.table(p, 112, 152, 76, 22, 15, R.woodPale, 2); pile(p, 122, 126, 2); p.box(150, 118, 12, 7, 0xdc4a3a, INK_SOFT); p.box(170, 116, 6, 9, 0x7fb2dc, INK_SOFT); });
};

export const phongGiaoVu: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallWhite, R.wallBlue, R.wallWhite], accents: [R.steelBlue, R.steelBlue, R.navy], floors: [R.floorGrey, R.floorTeal, R.woodPale] });
  F.poster(px, 84, 34, 26, 32, 'calendar'); F.poster(px, 116, 36, 24, 24, 'chart');
  F.sideWindow(px, w, 'right', 0.14, 0.82, 32, 76, 'sky');
  F.bookcase(px, 32, 106, 40, 60, lv === 3 ? R.woodDark : R.wood, 4, 4);
  // Tủ đề khóa hai lớp.
  F.locker(px, 144, 106, 28, 50, R.metal); px.rect(155, 80, 6, 7, R.gold[1]); px.path([[156, 80], [156, 76], [160, 76], [160, 80]], R.gold[3], 1);
  // Máy photocopy.
  const copier = (x: number, on: Hex) => prop(art, x - 4, 74, 50, 60, 132, (p) => { F.block(p, x, 134, 36, 34, 10, R.white, 0); p.box(x + 1, 90, 34, 7, R.plastic[1], INK); p.box(x + 24, 86, 10, 5, on, INK_SOFT); p.box(x + 4, 110, 28, 4, R.metal[2], INK_SOFT); p.box(x + 4, 119, 28, 4, R.metal[2], INK_SOFT); p.poly([[x + 32, 101], [x + 44, 104], [x + 44, 107], [x + 32, 105]], 0xfbfaf4, INK_SOFT); });
  copier(82, 0x55d06a); if (lv >= 2) copier(130, 0x68c0e0);
  prop(art, 14, 104, 60, 56, 150, (p) => { F.table(p, 20, 156, 44, 24, 12, R.woodPale, 0); F.monitor(p, 26, 130, true, lv === 3); pile(p, 46, 131, 3); });
  for (const [i, x] of [96, 116, 140].entries()) if (i < lv) prop(art, x - 2, 126, 24, 30, 152, (p) => pile(p, x, 154, 3 + i, [0xfbfaf4, 0xe8dcc0]));
};

export const phongQuocPhong: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallMint, R.wallMint, R.wallCream], accents: [R.green, R.leafCool, R.leafCool], floors: [R.cement, R.floorTan, R.woodPale] });
  F.poster(px, 106, 34, 88, 44, 'map'); flag(px, 66, 36, 32, 22);
  px.box(202, 36, 30, 40, 0xfff6e0, R.wood[3]); for (let i = 0; i < 4; i++) { px.ellipse(210, 43 + i * 8, 2, 2, R.green[3]); px.rect(215, 42 + i * 8, 13, 2, INK_SOFT); }
  F.sideWindow(px, w, 'right', 0.16, 0.82, 32, 76, 'tree');
  // Kệ mũ cối và ba lô xếp thẳng.
  px.rect(32, 82, 68, 3, R.wood[1]); px.rect(32, 85, 68, 1, INK);
  for (let i = 0; i < 4; i++) { px.ellipse(41 + i * 16, 79, 8, 3, R.leafCool[3], INK); px.ellipse(41 + i * 16, 75, 5, 4, R.leafCool[2], INK); px.dot(41 + i * 16, 76, 0xdc4a3a); }
  for (let i = 0; i < 4; i++) { px.box(34 + i * 16, 90, 13, 16, R.leafCool[2], INK); px.rect(36 + i * 16, 97, 9, 6, R.leafCool[3]); px.rect(39 + i * 16, 93, 3, 3, R.gold[2]); }
  if (lv >= 2) F.locker(px, 206, 108, 40, 30, R.green, true);
  if (lv === 3) { F.monitor(px, 214, 78, true, true); }
  // Sa bàn đồi núi, sông và cờ nhỏ.
  prop(art, 102, 104, 100, 54, 146, (p) => {
    F.table(p, 110, 152, 80, 24, 18, R.woodDark, 2);
    p.poly([[114, 124], [190, 124], [196, 112], [120, 112]], (x, y) => (Math.abs(x - 150 - Math.sin(y / 3) * 8) < 4 ? R.blue[0] : hash2(x >> 2, y >> 2, 4) > 0.5 ? R.leaf[1] : R.leaf[2]) as Hex, INK_SOFT);
    for (const [x, c] of [[128, R.leafCool[2]], [176, R.clay[2]]] as const) p.poly([[x - 9, 120], [x, 108], [x + 9, 120]], c as Hex, INK_SOFT);
    for (const x of [138, 164, 186]) { p.rect(x, 108, 1, 9, INK); p.rect(x + 1, 108, 5, 4, 0xdc4a3a); }
  });
};

export const phongPhatThanh: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallLilac, R.wallLilac, R.wallBlue], accents: [R.purple, R.purple, R.navy], floors: [R.floorTan, R.floorGrey, R.wood] });
  // Mút tiêu âm dán kín tường.
  F.group(px, () => { for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) { const x = 32 + c * 15, y = 36 + r * 13; px.box(x, y, 14, 12, ((r + c) % 2 ? R.purple[2] : R.purple[1]) as Hex, R.purple[3]); px.line(x + 2, y + 9, x + 11, y + 2, R.purple[0]); }
  // Cửa kính phòng thu và đèn báo đang phát.
  px.box(66, 44, 58, 32, (i, j) => ((i + j) % 23 < 4 ? 0xf5fbfd : R.glass[1]), INK); px.box(80, 30, 30, 10, 0xdc4a3a, INK); for (let i = 0; i < 5; i++) px.rect(84 + i * 5, 34, 3, 3, 0xfff0d0); });
  F.sideWindow(px, w, 'right', 0.2, 0.8, 34, 74, 'sky');
  for (const x of [34, 138]) { px.box(x, 72, 20, 32, R.plastic[2], INK); px.ellipse(x + 10, 93, 7, 7, R.plastic[0], INK); px.ellipse(x + 10, 80, 4, 4, R.plastic[0], INK); }
  prop(art, 54, 108, 28, 42, 138, (p) => F.officeChair(p, 68, 142, R.red));
  prop(art, 86, 86, 80, 68, 146, (p) => {
    F.table(p, 92, 150, 58, 24, 14, R.woodDark, 2);
    p.box(112, 118, 34, 10, R.plastic[1], INK); for (let i = 0; i < 7; i++) { p.rect(115 + i * 4, 120, 1, 6, R.metal[1]); p.rect(114 + i * 4, 121 + (i % 3), 3, 2, [0xdc4a3a, 0xf9c846, 0x55d06a][i % 3] as Hex); }
    p.path([[104, 126], [104, 112], [97, 106]], R.metal[2], 2); p.ellipse(95, 104, 4, 5, R.plastic[0], INK);
    if (lv >= 2) F.monitor(p, 124, 117, true, lv === 3);
  });
  if (lv === 2) F.poster(px, 130, 38, 22, 28, 'art');
  if (lv === 3) for (let i = 0; i < 4; i++) px.ellipse(133 + (i % 2) * 14, 45 + Math.floor(i / 2) * 14, 5, 5, INK, R.gold[1]);
};

export const phongTamLy: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallPeach, R.wallMint, R.wallCream], accents: [R.pinkCloth, R.leafCool, R.woodPale], floors: [R.floorTan, R.floorTan, R.woodPale] });
  F.backWindow(px, 74, 34, 48, 38); F.poster(px, 36, 38, 28, 24, 'art'); F.poster(px, 130, 38, 26, 30, 'art');
  F.sideWindow(px, w, 'right', 0.16, 0.82, 32, 76, 'tree');
  F.bookcase(px, 34, 106, 34, 30, R.woodPale, 3, 2); F.plant(px, 152, 116, 1, R.white, 4);
  px.ellipse(100, 140, 62, 14, (lv === 3 ? R.wallCream[1] : R.pinkCloth[0]) as Hex, R.pinkCloth[2]); px.ellipse(100, 140, 46, 9, (lv === 3 ? 0xfff6e0 : 0xfbe3e6) as Hex);
  const cloth = lv === 1 ? R.wood : lv === 2 ? R.green : R.gold;
  prop(art, 34, 100, 48, 54, 141, (p) => (lv === 1 ? F.chairSide(p, 56, 146, 1, R.wood) : F.armchair(p, 58, 148, 1, cloth)));
  prop(art, 118, 100, 48, 54, 141, (p) => (lv === 1 ? F.chairSide(p, 142, 146, -1, R.wood) : F.armchair(p, 142, 148, -1, cloth)));
  prop(art, 82, 116, 38, 38, 147, (p) => { p.rect(99, 134, 3, 15, R.wood[3]); p.ellipse(100, 150, 9, 2, R.wood[3], INK); p.ellipse(100, 132, 16, 5, R.woodPale[1], INK); p.box(94, 123, 13, 7, 0xbfe3f0, INK_SOFT); p.poly([[97, 123], [100, 118], [104, 123]], 0xffffff, INK_SOFT); });
  if (lv >= 2) { px.rect(26, 70, 2, 60, R.wood[3]); px.poly([[18, 72], [36, 72], [32, 60], [22, 60]], 0xffe9a8, INK); }
};

export const phongDoiTuyen: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallCream, R.wallBlue, R.wallCream], accents: [R.wood, R.navy, R.woodDark], floors: [R.floorTan, R.floorGrey, R.wood] });
  F.blackboard(px, 92, 34, 116, 44, lv === 3);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) if (hash2(i, r, 7) > 0.25) px.rect(100 + i * 11, 42 + r * 8, 4 + Math.floor(hash2(i, r, 3) * 6), 2, r === 1 ? 0xf9e27a : 0xe8efe6);
  F.bookcase(px, 32, 106, 50, 66, lv === 1 ? R.wood : R.woodDark, 7, 4);
  px.rect(214, 62, 46, 3, R.wood[1]); px.rect(214, 65, 46, 1, INK); for (let i = 0; i <= lv; i++) F.trophy(px, 221 + i * 11, 62, 0.75);
  F.poster(px, 218, 70, 34, 24, 'cert'); F.sideWindow(px, w, 'right', 0.14, 0.8, 32, 74, 'sky');
  if (lv >= 2) F.poster(px, 218, 30, 30, 20, 'chart');
  for (const x of [72, 188]) {
    prop(art, x - 32, 104, 26, 46, 142, (p) => F.chairSide(p, x - 26, 146, 1, R.wood)); prop(art, x + 58, 104, 26, 46, 142, (p) => F.chairSide(p, x + 64, 146, -1, R.wood));
    prop(art, x - 6, 102, 66, 56, 148, (p) => { F.table(p, x, 152, 50, 22, 15, lv === 3 ? R.wood : R.woodPale, 2); pile(p, x + 6, 127, 3, [0x7fb2dc, 0xfbfaf4, 0xf6b3bd]); pile(p, x + 30, 127, 2 + lv, [0xfbfaf4]); });
  }
};

export const xuongCongNghe: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallWhite, R.wallYellow, R.wallWhite], accents: [R.metal, R.steelBlue, R.navy], floors: [R.cement, R.floorGrey, R.floorGrey], wet: true });
  // Bảng treo dụng cụ.
  px.box(34, 34, 92, 42, R.clay[1], R.wood[3]); for (let y = 38; y < 74; y += 5) for (let x = 38; x < 124; x += 5) px.dot(x, y, R.clay[3]);
  for (const [i, x] of [42, 56, 70, 84, 98, 112].entries()) { px.rect(x, 42 + (i % 2) * 3, 3, 24, [R.wood[2], R.red[1], R.steelBlue[2], R.gold[1], R.blue[2], R.wood[2]][i] as Hex); px.box(x - 3, 40 + (i % 2) * 3, 9, 6, R.metal[1], INK_SOFT); }
  F.poster(px, 136, 36, 42, 28, 'chart'); F.poster(px, 186, 36, 26, 34, 'notice');
  F.sideWindow(px, w, 'right', 0.14, 0.82, 32, 76, 'sky'); F.locker(px, 222, 108, 34, 58, R.steelBlue);
  // Máy in 3D.
  if (lv >= 2) for (const x of lv === 3 ? [136, 172] : [154]) { px.box(x, 72, 30, 32, (i, j) => ((i + j) % 19 < 3 ? 0xffffff : 0xd8ecf2), INK); px.rect(x + 3, 82, 24, 2, R.metal[2]); px.box(x + 13, 82, 5, 6, R.plastic[1], INK); px.poly([[x + 9, 101], [x + 21, 101], [x + 17, 93], [x + 13, 93]], 0xf9693a, INK_SOFT); px.rect(x + 4, 75, 6, 3, 0x55d06a); }
  const bench = (x: number, y: number, long: number, items: (p: Px) => void) => prop(art, x - 6, y - 56, long + 20, 62, y - 2, (p) => { F.block(p, x, y, long, 22, 13, R.woodPale, 3); p.rect(x + 2, y - 14, long - 4, 2, R.wood[3]); items(p); });
  bench(78, 146, 54, (p) => { p.box(86, 107, 16, 10, R.steelBlue[1], INK); p.rect(92, 102, 4, 6, R.metal[2]); p.path([[108, 118], [116, 112], [122, 114]], INK, 1); p.box(118, 111, 9, 5, R.gold[1], INK_SOFT); });
  bench(188, 148, 50, (p) => { F.monitor(p, 194, 120, true); p.box(220, 113, 12, 6, R.leafCool[1], INK_SOFT); for (let i = 0; i < 3; i++) p.dot(223 + i * 3, 116, 0xf9c846); });
  // Con rô bốt nhỏ.
  prop(art, 140, 120, 26, 36, 151, (p) => { p.box(146, 126, 14, 10, R.metal[0], INK); p.rect(149, 129, 3, 3, 0x68c0e0); p.rect(154, 129, 3, 3, 0x68c0e0); p.line(153, 126, 153, 122, INK); p.dot(153, 121, 0xdc4a3a); p.box(147, 137, 12, 11, R.blue[1], INK); p.box(146, 149, 5, 4, R.plastic[2], INK); p.box(155, 149, 5, 4, R.plastic[2], INK); });
};

export const vuonSinhHoc: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallBlue, R.wallBlue, R.wallWhite], accents: [R.leafCool, R.leafCool, R.leafCool], floors: [R.cement, R.pave, R.pave], wet: true });
  // Vách kính nhìn ra trời, khung nhà lưới.
  F.inPlace(px, () => {
  px.rect(F.INSET + 4, 14, w - F.INSET * 2 - 7, 90, (x, y) => ditherRamp([0xdff1f6, 0xc4e4ef, 0xa6d3e6], (y - 14) / 90 + (level === 1 ? 0.25 : 0), x, y));
  for (const [x, y, r] of [[96, 40, 16], [118, 45, 11], [262, 32, 14], [284, 37, 10]] as const) px.ellipse(x, y, r, r * 0.42, 0xffffff);
  const frame = lv === 1 ? R.wood[2] : lv === 2 ? R.leafCool[2] : R.white[0];
  for (let i = 0; i <= 5; i++) px.rect(F.INSET + 3 + Math.round((i * (w - F.INSET * 2 - 8)) / 5), 13, 3, 92, frame as Hex);
  for (const y of lv === 1 ? [13, 102] : [13, 56, 102]) px.rect(F.INSET + 3, y, w - F.INSET * 2 - 5, 3, frame as Hex);
  // Giàn leo và chậu treo.
  if (level >= 3) for (let i = 0; i < 33; i++) { const x = 34 + i * 9; F.bush(px, x, 21 + Math.floor(hash2(i, 1, 5) * 8), 14, 10, i, i % 4 === 0); }
  // Lưới cắt nắng và ống phun sương.
  if (level >= 5) { px.rect(F.INSET + 6, 16, w - F.INSET * 2 - 11, 10, (x, y) => ((x + y) % 4 < 2 ? R.leafCool[3] : R.leafCool[1]) as Hex); px.rect(F.INSET + 6, 27, w - F.INSET * 2 - 11, 2, R.metal[2]); for (let i = 0; i < 12; i++) for (let k = 0; k < 18; k++) px.tint(44 + i * 26 + Math.round((hash2(i, k, 9) - 0.5) * (4 + k)), 30 + k * 2, 0xffffff, 0.6); }
  });
  if (level >= 8) F.inPlace(px, () => { for (const x of [60, w - 112]) { px.box(x, F.FLOOR_LINE + 34, 52, 12, R.wood[1], INK); px.rect(x + 2, F.FLOOR_LINE + 36, 48, 2, R.wood[0]); for (let k = 0; k < 7; k++) { px.ellipse(x + 7 + k * 6.5, F.FLOOR_LINE + 31, 4, 4, (k % 3 === 0 ? 0xf2a3bd : k % 3 === 1 ? R.leafCool[1] : R.leaf[0]) as Hex, R.leaf[3]); px.dot(x + 7 + k * 6.5, F.FLOOR_LINE + 30, 0xfff6e0); } } });
  if (lv >= 2) for (const x of [72, 150, 228]) { px.line(x - 5, 26, x, 40, INK_SOFT); px.line(x + 5, 26, x, 40, INK_SOFT); F.plant(px, x, 56, 0.55, R.brick, x); }
  // Luống rau dọc vách, bảng tên từng lớp.
  for (const [i, x] of [34, 108, 182].entries()) { F.block(px, x, 108, 66, 13, 7, lv === 3 ? R.white : R.wood, 0); px.rect(x + 3, 90, 62, 4, R.bark[3]); for (let k = 0; k < 5; k++) F.bush(px, x + 8 + k * 12, 93, 13, 9 + (k % 2) * 4 + lv, i * 7 + k, lv > 1 && k % 2 === 0); px.box(x + 26, 98, 16, 7, 0xfff6e0, INK_SOFT); px.rect(x + 29, 101, 10, 1, INK_SOFT); }
  prop(art, 116, 112, 40, 42, 146, (p) => { p.poly([[122, 130], [146, 130], [143, 148], [125, 148]], R.blue[1], INK); p.line(146, 134, 154, 127, INK, 2); p.path([[126, 130], [128, 122], [140, 122], [142, 130]], INK, 1); });
  for (const [i, x] of [34, 226, 262].entries()) prop(art, x - 16, 98, 40, 58, 150, (p) => { F.plant(p, x, 152, 1 + lv * 0.08, i % 2 ? R.white : R.brick, 11 + i); for (let k = 0; k < 3; k++) p.ellipse(x - 5 + k * 5, 122 + (k % 2) * 5, 2, 2, 0xdc4a3a); });
  if (lv === 3) { px.box(140, 58, 26, 18, R.plastic[2], INK); px.rect(143, 61, 20, 3, 0x55d06a); px.rect(143, 66, 14, 3, 0x68c0e0); }
};

export const phongTruyenThong: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallPeach, R.wallCream, R.wallCream], accents: [R.wood, R.red, R.woodDark], floors: [R.floorTan, R.floorTan, R.wood] });
  flag(px, 126, 34, 48, 28);
  for (const [i, x] of [40, 68, 96, 184, 212, 238].entries()) F.poster(px, x, 36 + (i % 2) * 3, 22, 26, i % 3 === 2 ? 'cert' : 'photo');
  F.sideWindow(px, w, 'right', 0.18, 0.78, 34, 74, 'sky');
  // Tủ kính đứng: cúp, huy chương, trống trường đầu tiên.
  const glass = (x: number, long: number) => { px.box(x, 70, long, 38, (i, j) => ((i + j) % 25 < 4 ? 0xffffff : 0xe6f2f4), lv === 3 ? R.gold[2] : R.wood[3]); px.rect(x + 2, 88, long - 4, 2, R.wood[1]); px.rect(x, 104, long, 6, lv === 3 ? R.woodDark[1] : R.wood[2]); };
  glass(34, 70); glass(196, 60);
  for (let i = 0; i < 4 + lv; i++) F.trophy(px, 42 + i * 9.5, i % 2 ? 103 : 87, 0.6);
  for (let i = 0; i < 5; i++) { px.path([[202 + i * 11, 73], [205 + i * 11, 79], [208 + i * 11, 73]], [0xdc4a3a, 0x4077ab][i % 2] as Hex, 1); px.ellipse(205 + i * 11, 82, 3, 3, [0xf9c846, 0xd5dde0, 0xd38c4b][i % 3] as Hex, INK_SOFT); }
  px.ellipse(226, 98, 12, 5, R.red[1], INK); px.ellipse(226, 95, 10, 3, 0xfff0d0, INK_SOFT);
  // Trống trường đầu tiên đặt trên bục giữa phòng.
  prop(art, 122, 88, 58, 66, 136, (p) => { F.block(p, 132, 140, 36, 14, 9, lv === 3 ? R.woodDark : R.wood, 0); p.ellipse(150, 118, 18, 8, R.red[2], INK); p.box(132, 104, 36, 14, (i) => (i % 9 < 2 ? R.red[3] : R.red[1]) as Hex, INK); p.ellipse(150, 104, 18, 7, 0xfff0d0, INK); p.ellipse(150, 104, 11, 4, 0xf3dcb0); });
  // Dây chắn khách tham quan.
  for (const [a, b] of [[92, 122], [178, 208]] as const) prop(art, a - 4, 122, b - a + 10, 34, 151, (p) => { for (const x of [a, b]) { p.rect(x, 128, 2, 24, R.gold[2]); p.ellipse(x + 1, 127, 3, 3, R.gold[1], INK); p.ellipse(x + 1, 152, 5, 2, R.gold[3], INK); } for (let i = 0; i <= b - a - 2; i++) p.rect(a + 1 + i, 132 + Math.round(Math.sin((i / (b - a - 2)) * Math.PI) * 6), 1, 2, R.red[2]); });
};

export const nhaTheChat: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallBlue, R.wallMint, R.wallWhite], accents: [R.blue, R.green, R.navy], floors: [R.woodPale, R.woodPale, R.woodPale] });
  // Vì kèo mái và dãy cửa kính trên cao.
  F.inPlace(px, () => { for (let x = 32; x < w - 60; x += 40) { px.line(x, 12, x + 20, 20, R.steelBlue[2], 2); px.line(x + 20, 20, x + 40, 12, R.steelBlue[2], 2); } });
  for (let i = 0; i < 5; i++) px.box(40 + i * 46, 24, 38, 14, (a, b) => ((a + b) % 21 < 4 ? 0xffffff : R.glass[1]), R.metal[2]);
  // Quạt trần công nghiệp và dải cờ các lớp.
  if (level >= 5) { for (const x of [90, 210]) { px.rect(x, 14, 2, 8, R.metal[3]); px.ellipse(x, 23, 24, 3, R.metal[0], INK_SOFT); px.ellipse(x, 23, 4, 3, R.metal[2], INK); } for (let i = 0; i < 22; i++) px.poly([[34 + i * 11, 39], [43 + i * 11, 39], [38 + i * 11, 49]], [0xdc4a3a, 0xf9c846, 0x4077ab, 0x55904a][i % 4] as Hex, INK_SOFT); }
  // Thang gióng, bảng rổ.
  for (const x of [36, 60]) { px.rect(x, 44, 2, 60, R.wood[2]); px.rect(x + 20, 44, 2, 60, R.wood[2]); for (let k = 0; k < 9; k++) px.rect(x + 1, 47 + k * 6, 20, 2, R.woodPale[1]); }
  px.box(136, 42, 34, 24, 0xfbfaf4, INK); px.path([[146, 50], [160, 50], [160, 60], [146, 60]], 0xdc4a3a, 1, true); px.rect(145, 65, 16, 2, 0xf9693a); for (let k = 0; k < 4; k++) px.line(146 + k * 4, 67, 148 + k * 3, 76, 0xffffff);
  // Khán đài xếp.
  for (let k = 0; k < (lv === 1 ? 2 : 3); k++) px.box(186, 98 - k * 9, 72 - k * 4, 7, (k % 2 ? R.red[1] : R.blue[1]) as Hex, INK);
  // Vạch sân trên sàn gỗ.
  const line = lv === 3 ? 0xffffff : 0xf0f4f6;
  F.inPlace(px, () => { const top = F.FLOOR_LINE + 13, low = F.ROOM_H - 5; px.path([[34, top], [w - 34, top], [w - 13, low], [13, low]], line, 1, true); px.line(w / 2, top, w / 2, low, line); px.path(Array.from({ length: 24 }, (_, i): Pt => [w / 2 + Math.cos((i * Math.PI) / 12) * 32, (top + low) / 2 + Math.sin((i * Math.PI) / 12) * 12]), line, 1, true); });
  if (level >= 8) { px.box(90, 44, 40, 18, R.plastic[2], INK); px.rect(95, 49, 11, 8, 0xdc4a3a); px.rect(114, 49, 11, 8, 0x4fa3d8); px.rect(109, 51, 2, 1, 0xf9c846); px.rect(109, 54, 2, 1, 0xf9c846); }
  prop(art, 262, 112, 34, 40, 142, (p) => { p.box(266, 128, 24, 16, R.steelBlue[1], INK); for (const [i, x] of [272, 279, 286].entries()) p.ellipse(x, 126 - (i % 2) * 3, 5, 5, [0xf9693a, 0xf3f5f7, 0xf9c846][i] as Hex, INK); });
};

export const congPhu: Painter = (px, w, lv, art, level) => {
  const wall = level === 1 ? R.brick : lv === 1 ? R.wallYellow : lv === 2 ? R.wallCream : R.wallWhite, iron = lv === 1 ? R.steelBlue : lv === 2 ? R.blue : R.leafCool;
  F.roomShell(px, w, wall, level === 1 ? R.cement : level >= 9 ? R.leafCool : lv === 3 ? R.stone : R.pave, level === 1 ? 'cement' : 'tile', level === 1 ? 0.7 : 0);
  if (level >= 2) F.wainscot(px, w, iron, level >= 7 ? 'tile' : 'paint', 24);
  // Lối thông ra sân sau, hai cánh cổng mở ép vào hai bên.
  px.box(56, 30, 88, 75, (_, y) => (y < 62 ? mixHex(0xbfe3f0, 0xf2f8ee, (y - 30) / 32) : y < 84 ? R.leaf[1 + ((y >> 2) % 2)] : R.pave[1]) as Hex, INK);
  for (let i = 0; i < 5; i++) F.bush(px, 60 + i * 13, 86, 22, 16, i + 3, level >= 5 && i % 2 === 0);
  px.poly([[84, 105], [116, 105], [108, 86], [92, 86]], R.pave[0], R.pave[3]);
  for (const side of [0, 1]) { const x = side ? 124 : 56; px.box(x, 34, 20, 71, (i) => (i % 4 < 2 ? iron[1] : iron[3]) as Hex, INK); for (const y of [38, 66, 98]) px.rect(x + 1, y, 18, 3, iron[2]); px.rect(side ? 126 : 72, 70, 3, 6, R.gold[1]); }
  px.box(50, 22, 100, 9, level === 1 ? R.wood[2] : iron[2], INK); for (let i = 0; i < 12; i++) px.rect(55 + i * 8, 25, 4, 2, 0xfff6e0);
  // Vạch sơn dẫn lối trên nền.
  if (level >= 3) for (const x of [70, 126]) px.poly([[x, 158], [x + 3, 158], [x + (x < 100 ? 12 : -9), 108], [x + (x < 100 ? 10 : -11), 108]], 0xfff6e0);
  if (level >= 4) { px.poly([[92, 140], [100, 128], [108, 140]], 0xffffff); px.rect(98, 140, 4, 10, 0xffffff); }
  if (level === 1) F.bareBulb(px, 100, 10); else if (level < 5) F.lamp(px, 100, 10, R.steelBlue); else for (const x of [36, 130]) F.tubeLight(px, x, 14);
  if (level >= 5) { px.ellipse(36, 44, 8, 8, R.glass[0], 0xf9693a); px.line(31, 47, 38, 39, 0xffffff); }
  if (level >= 6) { F.ceiling(px, w, level >= 8 ? 0xbfe6f4 : null); art.fixtures.push({ kind: 'wall_fan', x: 166, y: 34 }); }
  if (level >= 8) { px.box(154, 48, 22, 11, R.plastic[2], INK); for (let i = 0; i < 4; i++) px.rect(157 + i * 4 + (i > 1 ? 1 : 0), 51, 3, 5, 0x55d06a); }
  // Bàn trực, rồi trụ quẹt thẻ.
  prop(art, 12, 106, 44, 46, 141, (p) => { F.table(p, 18, 146, 28, 22, 9, lv === 3 ? R.white : R.wood, 0); p.box(24, 119, 13, 4, 0x7fb2dc, INK_SOFT); p.box(39, 116, 5, 7, 0xdc4a3a, INK_SOFT); });
  if (lv >= 2) for (const x of lv === 3 ? [70, 122] : [150]) prop(art, x - 4, 112, 20, 42, 148, (p) => { p.box(x, 122, 10, 28, (lv === 3 ? R.white[0] : R.gold[1]) as Hex, INK); p.box(x + 2, 118, 6, 5, R.plastic[2], INK); p.rect(x + 3, 126, 4, 3, 0x55d06a); });
  if (level >= 3) F.plant(px, 184, 128, lv === 3 ? 1 : 0.75, lv === 3 ? R.white : R.brick, 5);
  if (level >= 10) { px.rect(50, 20, 100, 2, R.gold[1]); F.plant(px, 14, 124, 0.9, R.gold, 8); }
};
