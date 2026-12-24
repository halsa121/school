import * as F from './roomKit';
import type { Hex, Pt, Px } from './px';
import { hash2, mixHex, roundCorners } from './px';
import { INK, INK_SOFT, R } from './ramps';
import { prop, shell, type Painter } from './rooms';

/** Phòng mở từ Cấp 6 trở lên, bày bằng đúng bộ đồ đạc sẵn có của trường. */

/** Lá cờ hoặc phông đỏ sao vàng treo trên tường. */
const flag = F.wavingFlag;
/** Chồng giấy hoặc sách nằm ngang. */
const pile = (px: Px, x: number, base: number, n: number, colors: readonly Hex[] = [0xfbfaf4]) => F.group(px, () => { for (let i = 0; i < n; i++) { const c = colors[i % colors.length] as Hex, X = x + (i % 2), y = base - 4 - i * 3.5; px.part(INK_SOFT, (p) => p.slab(X + 1, y + 0.5, 14, 3.5, 1.4, (_, j) => (j < y + 1.4 ? mixHex(c, 0xffffff, 0.5) : c), undefined, 1, true)); } });

export const phongDoan: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallCream, R.wallCream, R.wallPeach], accents: [R.blue, R.blue, R.red], floors: [R.floorTan, R.floorGrey, R.wood] });
  flag(px, 118, 36, 64, 38);
  F.group(px, () => { px.part(INK, (p) => p.slab(117, 79, 66, 8, 3, R.blue[1])); F.scribble(px, 124, 83.5, 52, 5, 0xfff6e0); });
  F.locker(px, 34, 106, 40, 56, lv === 3 ? R.woodPale : R.steelBlue, lv > 1);
  // Trống lân và cuộn băng rôn trên nóc tủ.
  F.group(px, () => { px.part(INK, (p) => p.slab(38, 42, 17, 9, 4, R.red[1])); px.ellipse(46, 43, 7, 2.4, 0xfff6e0, 0xc98a5a); px.part(INK_SOFT, (p) => p.slab(59, 45, 13, 5, 2.4, R.gold[1])); });
  F.poster(px, 82, 36, 26, 34, 'photo'); F.poster(px, 192, 36, 24, 30, 'cert');
  F.poster(px, 222, lv > 1 ? 31 : 40, 42, lv === 3 ? 24 : 30, 'notice');
  F.sideWindow(px, w, 'right', 0.14, 0.82, 32, 76, 'tree');
  if (lv >= 2) F.bookcase(px, 196, 108, 50, 34, R.wood, 6, 2);
  if (lv === 3) { F.trophy(px, 208, 73, 0.85); F.trophy(px, 236, 73, 0.75); }
  prop(art, 74, 106, 26, 46, 142, (p) => F.chairSide(p, 80, 146, 1, R.wood)); prop(art, 202, 106, 26, 46, 142, (p) => F.chairSide(p, 208, 146, -1, R.wood));
  prop(art, 104, 104, 96, 54, 148, (p) => { F.table(p, 112, 152, 76, 22, 15, R.woodPale, 2); pile(p, 122, 126, 2); p.box(150, 118, 12, 7, 0xdc4a3a, INK_SOFT); p.box(170, 116, 6, 9, 0x7fb2dc, INK_SOFT); });
};

export const phongGiaoVu: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallWhite, R.wallBlue, R.wallWhite], accents: [R.steelBlue, R.steelBlue, R.navy], floors: [R.floorGrey, R.floorTeal, R.woodPale] });
  F.poster(px, 84, 34, 26, 32, 'calendar'); F.poster(px, 116, 36, 24, 24, 'chart');
  F.sideWindow(px, w, 'right', 0.14, 0.82, 32, 76, 'sky');
  F.bookcase(px, 32, 106, 40, 60, lv === 3 ? R.woodDark : R.wood, 4, 4);
  // Tủ đề khóa hai lớp.
  F.group(px, () => { F.locker(px, 144, 106, 28, 50, R.metal); px.part(INK, (p) => { p.curve([[156, 81], [156, 77.5], [158.5, 75.5], [161, 77.5], [161, 81]], R.gold[2], 1); p.slab(154.5, 80, 8, 7, 2, R.gold[1]); }); });
  // Máy photocopy.
  const copier = (x: number, on: Hex) => prop(art, x - 4, 74, 50, 60, 132, (p) => { F.block(p, x, 134, 36, 34, 10, R.white, 0); p.part(INK, (q) => q.slab(x + 1, 88, 36, 9, 3, R.steelBlue[1])); p.slab(x + 25, 90, 8, 3.5, 1.6, on); for (const y of [109, 118]) { p.slab(x + 4, y, 28, 6, 2, 0xe6ebef, R.metal[1], 0.5); p.slab(x + 14, y + 2, 8, 1.5, 0.7, R.metal[2]); } p.part(INK_SOFT, (q) => q.poly([[x + 33, 101], [x + 44, 104], [x + 44, 107], [x + 33, 105]], 0xfffdf6)); });
  copier(82, 0x55d06a); if (lv >= 2) copier(130, 0x68c0e0);
  prop(art, 14, 104, 60, 56, 150, (p) => { F.table(p, 20, 156, 44, 24, 12, R.woodPale, 0); F.monitor(p, 26, 130, true, lv === 3); pile(p, 46, 131, 3); });
  for (const [i, x] of [96, 116, 140].entries()) if (i < lv) prop(art, x - 2, 126, 24, 30, 152, (p) => pile(p, x, 154, 3 + i, [0xfbfaf4, 0xe8dcc0]));
};

export const phongQuocPhong: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallMint, R.wallMint, R.wallCream], accents: [R.green, R.leafCool, R.leafCool], floors: [R.cement, R.floorTan, R.woodPale] });
  F.poster(px, 106, 34, 88, 44, 'map'); flag(px, 66, 36, 32, 22);
  F.group(px, () => { const up = lv === 3 ? 8 : 0; px.slab(202, 36 - up, 30, lv === 3 ? 32 : 40, 2.5, 0xfff9ea, R.wood[2], 1); for (let i = 0; i < 4; i++) { px.ellipse(209, 43 - up + i * (up ? 6.4 : 8), 2.2, 2.2, R.green[1]); px.slab(214, 42.5 - up + i * (up ? 6.4 : 8), 13, 1.5, 0.7, 0xc9b7a4); } });
  F.sideWindow(px, w, 'right', 0.16, 0.82, 32, 76, 'tree');
  // Kệ mũ cối và ba lô xếp thẳng.
  F.group(px, () => {
    px.part(INK, (p) => p.slab(32, 82, 68, 3, 1.4, R.wood[1]));
    for (let i = 0; i < 4; i++) {
      const x = 41 + i * 16;
      px.part(INK, (p) => { p.slab(x - 7, 78, 15, 3.5, 1.7, R.leafCool[2]); p.polyFine(Array.from({ length: 11 }, (_, k) => { const a = Math.PI + (k / 10) * Math.PI; return [x + 0.5 + Math.cos(a) * 5.5, 79 + Math.sin(a) * 7] as Pt; }), (a) => (a < x - 1 ? R.leafCool[0] : R.leafCool[1])); }); F.star(px, x + 0.5, 76, 1.8, R.gold[1]);
      px.part(INK, (p) => { p.slab(x - 6, 90, 13, 16, 4.5, R.leafCool[1]); }); px.slab(x - 4, 97, 9, 7, 2.4, R.leafCool[0], R.leafCool[3], 0.5); px.slab(x - 1, 95.5, 3, 3, 1, R.gold[1]);
    }
  });
  if (lv >= 2) F.locker(px, 206, 108, 40, 30, R.green, true);
  if (lv === 3) { F.monitor(px, 214, 78, true, true); }
  // Sa bàn đồi núi, sông và cờ nhỏ.
  prop(art, 102, 104, 100, 54, 146, (p) => {
    F.table(p, 110, 152, 80, 24, 18, R.woodDark, 2);
    p.part(INK_SOFT, (q) => q.polyFine([[115, 124], [190, 124], [195, 112], [121, 112]], (x, y) => { const river = Math.abs(x - 150 - Math.sin(y / 3) * 7); return river < 3.4 ? 0xa9dcf0 : river < 4.6 ? 0xf6e6b4 : Math.sin(x / 7 + y / 3) > 0.3 ? 0xa9d774 : 0x93c862; }));
    for (const [x, r, c, d] of [[129, 10, 0x8fc068, 0x74a955], [177, 9, 0xe3ae78, 0xcf9560]] as const) p.part(INK_SOFT, (q) => q.polyFine(Array.from({ length: 13 }, (_, k) => { const a = Math.PI + (k / 12) * Math.PI; return [x + Math.cos(a) * r, 120 + Math.sin(a) * 12] as Pt; }), (a, b) => (b < 111 ? 0xfffdf6 : a < x ? c : d)));
    for (const x of [140, 163, 188]) p.part(INK_SOFT, (q) => { q.slab(x, 107, 1, 10, 0.5, R.wood[2]); q.poly([[x + 1, 107], [x + 6, 109], [x + 1, 111]], 0xe2553f); });
  });
};

export const phongPhatThanh: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallLilac, R.wallLilac, R.wallBlue], accents: [R.purple, R.purple, R.navy], floors: [R.floorTan, R.floorGrey, R.wood] });
  // Mút tiêu âm dán kín tường.
  F.group(px, () => { for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) { const x = 32 + c * 15, y = 36 + r * 13; F.foam(px, x, y, 14, 12, (r + c) % 2 ? R.purple : R.wallLilac); }
  // Cửa kính phòng thu và đèn báo đang phát.
  F.mirror(px, 65, 43, 60, 34, R.metal[1]); px.part(INK, (p) => p.slab(81, 31, 28, 9, 3, 0xe2553f)); F.scribble(px, 87, 36, 17, 3, 0xfff0d0); });
  F.sideWindow(px, w, 'right', 0.2, 0.8, 34, 74, 'sky');
  for (const x of [33, 137]) F.speaker(px, x, 105, 34);
  prop(art, 54, 108, 28, 42, 138, (p) => F.officeChair(p, 68, 142, R.red));
  prop(art, 86, 86, 80, 68, 146, (p) => {
    F.table(p, 92, 150, 58, 24, 14, R.woodDark, 2);
    p.part(INK, (q) => q.slab(113, 118, 32, 10, 2.4, R.plastic[0])); for (let i = 0; i < 7; i++) { p.rect(115 + i * 4, 120, 1, 6, R.metal[1]); p.rect(114 + i * 4, 121 + (i % 3), 3, 2, [0xdc4a3a, 0xf9c846, 0x55d06a][i % 3] as Hex); }
    p.part(INK, (q) => q.curve([[104, 126], [104.5, 113], [98, 106]], R.metal[1], 1.4)); p.part(INK, (q) => q.ellipse(95.5, 104, 3.2, 4, R.plastic[0]));
    if (lv >= 2) F.monitor(p, 124, 117, true, lv === 3);
  });
  // Đĩa than của phòng thu treo trên mảng mút.
  if (lv >= 2) for (let i = 0; i < (lv === 3 ? 4 : 2); i++) px.ellipse(133 + (i % 2) * 14, 45 + Math.floor(i / 2) * 14, 5.4, 5.4, 0x6b5a70, R.gold[1]);
};

export const phongTamLy: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallPeach, R.wallMint, R.wallCream], accents: [R.pinkCloth, R.leafCool, R.woodPale], floors: [R.floorTan, R.floorTan, R.woodPale] });
  F.backWindow(px, 74, 34, 48, 38); F.poster(px, 36, 38, 28, 24, 'art'); F.poster(px, 130, 38, 26, 30, 'art');
  F.sideWindow(px, w, 'right', 0.16, 0.82, 32, 76, 'tree');
  F.bookcase(px, 34, 106, 34, 30, R.woodPale, 3, 2); F.plant(px, 152, 116, 1, R.white, 4);
  F.group(px, () => { const [a, b] = lv === 3 ? [0xf3d9a4, 0xfff6e0] : [0xf9c3cd, 0xfdecee]; px.ellipse(100, 141, 63, 14.5, mixHex(a, 0x9a5a6a, 0.3)); px.ellipse(100, 140, 62, 14, a); px.ellipse(100, 140, 55, 11.6, b); px.ellipse(100, 140, 52, 10.6, a); px.ellipse(100, 140, 47, 9, b); });
  const cloth = lv === 1 ? R.wood : lv === 2 ? R.green : R.gold;
  prop(art, 34, 100, 48, 54, 141, (p) => (lv === 1 ? F.chairSide(p, 56, 146, 1, R.wood) : F.armchair(p, 58, 148, 1, cloth)));
  prop(art, 118, 100, 48, 54, 141, (p) => (lv === 1 ? F.chairSide(p, 142, 146, -1, R.wood) : F.armchair(p, 142, 148, -1, cloth)));
  prop(art, 82, 116, 38, 38, 147, (p) => { p.part(INK, (q) => { q.slab(98.5, 133, 3.5, 16, 1.6, R.wood[2]); q.ellipse(100, 150, 8, 1.8, R.wood[2]); }); p.part(INK, (q) => { q.ellipse(100, 133, 16, 4.6, R.wood[1]); q.ellipse(100, 131.6, 16, 4.6, R.woodPale[0]); }); p.part(INK_SOFT, (q) => { q.poly([[97, 124], [100, 118], [104, 124]], 0xffffff); q.slab(94, 123, 13, 7, 2, 0xbfe3f0); }); F.heart(p, 100.5, 126.5, 1.6, 0xffffff); });
  if (lv >= 2) F.floorLamp(px, 27, 130, 70);
};

const TEAM_ROWS = [{ y: 116, xs: [36, 156], long: 108 }, { y: 135, xs: [27, 159], long: 114 }, { y: 154, xs: [18, 162], long: 120 }] as const;
export const phongDoiTuyen: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallCream, R.wallBlue, R.wallCream], accents: [R.wood, R.navy, R.woodDark], floors: [R.floorTan, R.floorGrey, R.wood] });
  F.blackboard(px, 92, 34, 116, 44, lv === 3);
  F.scribble(px, 104, 69, 34, 12, 0xffe58a);
  F.bookcase(px, 32, 106, 50, 66, lv === 1 ? R.wood : R.woodDark, 7, 4);
  F.group(px, () => { px.part(INK, (p) => p.slab(214, 59, 46, 3, 1.4, R.wood[1])); for (let i = 0; i <= lv; i++) F.trophy(px, 221 + i * 11, 59, 0.75); });
  F.poster(px, 222, 65, 28, 20, 'cert'); F.sideWindow(px, w, 'right', 0.14, 0.8, 32, 74, 'sky');
  if (lv >= 2) F.poster(px, 222, 26, 28, 17, 'chart');
  // Ba dãy bàn dài hướng lên bảng, mỗi dãy hai bàn, mỗi bàn bốn chỗ.
  for (const [r, { y, xs, long }] of TEAM_ROWS.entries()) for (const [side, x] of xs.entries()) {
    const step = long / 4, n = r * 2 + side;
    prop(art, x - 5, y - 42, long + 12, 48, y - 1, (p) => {
      F.table(p, x, y, long, 20, 10, lv === 3 ? R.wood : R.woodPale, 0);
      for (let i = 0; i < 4; i++) {
        const u = x + 5 + i * step;
        p.part(INK_SOFT, (q) => { q.slab(u + 1, y - 27, 10, 6, 1, 0xfbfaf4); }); p.slab(u + 2.5, y - 25.5, 6, 0.8, 0.4, 0x9fb4c8); p.slab(u + 2.5, y - 23.6, 4.5, 0.8, 0.4, 0x9fb4c8);
        p.curve([[u + 13, y - 22], [u + 16.5, y - 26]], [0xe2553f, 0x4a78b4, 0xf0a92e, 0x5b9a56][(i + n) % 4] as Hex, 1.1);
      }
      pile(p, x + long / 2 - 5, y - 22, 2 + ((n + level) % 3), [0x7fb2dc, 0xfbfaf4, 0xf6b3bd]);
      if (level >= 3) for (const [i, u] of [x + 1.5, x + long - 5].entries()) if (n % 2 === i || level >= 6) { p.part(INK_SOFT, (q) => q.slab(u, y - 32, 4.4, 10, 1.8, [0x8fd2ec, 0xf6b3bd, 0xa9dcb0][(n + i) % 3] as Hex)); p.slab(u + 0.9, y - 34, 2.6, 2.4, 0.8, 0xffffff); }
      if (lv >= 2 && (level >= 5 || r === 0)) { const u = x + long / 2 + 11; p.part(INK, (q) => { q.slab(u - 4, y - 23, 8, 2.2, 1.1, R.navy[1] as Hex); q.slab(u - 0.9, y - 33, 1.8, 10.5, 0.9, R.navy[1] as Hex); }); p.part(INK, (q) => q.poly([[u - 5.5, y - 31], [u + 5.5, y - 31], [u + 3, y - 38], [u - 3, y - 38]], R.gold[1] as Hex)); p.slab(u - 4.5, y - 32.4, 9, 1.4, 0.7, 0xfff3b0); }
    });
    for (let i = 0; i < 4; i++) { const u = x + step / 2 + i * step; prop(art, u - 11, y - 23, 22, 31, y + 6.6, (p) => (lv === 1 ? F.stool(p, u, y + 5, R.wood) : F.chairBack(p, u - 8, y + 5, 16, lv === 3 ? R.red : R.woodPale))); }
  }
};

export const xuongCongNghe: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallWhite, R.wallYellow, R.wallWhite], accents: [R.metal, R.steelBlue, R.navy], floors: [R.cement, R.floorGrey, R.floorGrey], wet: true });
  // Bảng treo dụng cụ.
  F.toolBoard(px, 34, 34, 92, 42);
  F.poster(px, 136, 36, 42, 28, 'chart'); F.poster(px, 186, 36, 26, 34, 'notice');
  F.sideWindow(px, w, 'right', 0.14, 0.82, 32, 76, 'sky'); F.locker(px, 222, 108, 34, 58, R.steelBlue);
  // Máy in 3D.
  if (lv >= 2) for (const x of lv === 3 ? [136, 172] : [154]) F.group(px, () => { F.showcase(px, x, 72, 30, 33, R.steelBlue); px.slab(x + 3, 82, 24, 1.5, 0.7, R.metal[2]); px.part(INK_SOFT, (p) => p.slab(x + 13, 81, 5, 6, 1.5, R.plastic[0])); px.part(INK_SOFT, (p) => { p.ellipse(x + 15, 98, 5, 4, 0xf5907a); p.ellipse(x + 15, 92.5, 3, 2.6, 0xf5907a); }); px.slab(x + 4, 75, 6, 2.5, 1.2, 0x6fd68a); });
  const bench = (x: number, y: number, long: number, items: (p: Px) => void) => prop(art, x - 6, y - 56, long + 20, 62, y - 2, (p) => { F.block(p, x, y, long, 22, 13, R.woodPale, 3); p.slab(x + 4, y - 15, long - 8, 1, 0.5, R.woodPale[3]); for (const u of [0.28, 0.72]) p.slab(x + long * u - 3, y - 10, 6, 1.8, 0.9, R.wood[3]); items(p); });
  bench(78, 146, 54, (p) => { p.box(86, 107, 16, 10, R.steelBlue[1], INK); p.rect(92, 102, 4, 6, R.metal[2]); p.path([[108, 118], [116, 112], [122, 114]], INK, 1); p.box(118, 111, 9, 5, R.gold[1], INK_SOFT); });
  bench(188, 148, 50, (p) => { F.monitor(p, 194, 120, true); p.box(220, 113, 12, 6, R.leafCool[1], INK_SOFT); for (let i = 0; i < 3; i++) p.dot(223 + i * 3, 116, 0xf9c846); });
  // Con rô bốt nhỏ.
  prop(art, 140, 120, 26, 36, 151, (p) => { F.robot(p, 153, 153, R.blue); });
};

export const vuonSinhHoc: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallBlue, R.wallBlue, R.wallWhite], accents: [R.leafCool, R.leafCool, R.leafCool], floors: [R.cement, R.pave, R.pave], wet: true, glass: true });
  // Vách kính nhìn ra trời, khung nhà lưới.
  F.inPlace(px, () => {
  px.slab(F.INSET + 4, 14, w - F.INSET * 2 - 7, 90, 0, (x, y) => { const c = F.wash([0xa9dcf0, 0xc9eaf4, 0xeaf7f4], (y - 14) / 90, x, y); return Math.hypot((x % 47) - 23, (y - 112) * 1.1) < 24 ? 0xbfe3b0 : Math.hypot(((x + 22) % 61) - 30, (y - 116) * 1.2) < 34 ? 0xd2edc6 : c; }, undefined, 1, true);
  for (const [x, y, r] of [[96, 42, 7], [104, 39, 9], [113, 43, 6], [266, 35, 6], [274, 32, 8], [283, 36, 6]] as const) px.ellipse(x, y, r, r * 0.8, 0xffffff);
  const frame = lv === 1 ? R.wood[2] : lv === 2 ? R.leafCool[2] : R.white[0];
  for (let i = 0; i <= 5; i++) px.slab(F.INSET + 3 + Math.round((i * (w - F.INSET * 2 - 8)) / 5), 13, 3, 92, 1.5, (x) => (x < F.INSET + 4 + Math.round((i * (w - F.INSET * 2 - 8)) / 5) ? mixHex(frame as Hex, 0xffffff, 0.4) : (frame as Hex)), undefined, 1, true);
  for (const y of lv === 1 ? [13, 102] : [13, 56, 102]) px.slab(F.INSET + 3, y, w - F.INSET * 2 - 5, 3, 1.5, (_, j) => (j < y + 1 ? mixHex(frame as Hex, 0xffffff, 0.4) : (frame as Hex)), undefined, 1, true);
  // Giàn leo và chậu treo.
  if (level >= 3) for (let i = 0; i < 33; i++) { const x = 34 + i * 9; F.bush(px, x, 21 + Math.floor(hash2(i, 1, 5) * 8), 14, 10, i, i % 4 === 0); }
  // Lưới cắt nắng và ống phun sương.
  if (level >= 5) { px.slab(F.INSET + 6, 15, w - F.INSET * 2 - 11, 13, 0, (x, y) => { const n = Math.abs(Math.sin((x / 26) * Math.PI)), end = 21 + n * 5; return y > end ? null : y > end - 0.8 ? R.leafCool[2] : Math.floor(x / 6.5) % 2 ? 0xfffdf0 : R.leafCool[0]; }, undefined, 1, true); px.slab(F.INSET + 6, 27, w - F.INSET * 2 - 11, 1.5, 0.7, R.metal[1]); for (let i = 0; i < 12; i++) px.tintPoly([[43.5 + i * 26, 29], [44.5 + i * 26, 29], [50 + i * 26, 48], [38 + i * 26, 48]], 0xffffff, 0.3); }
  });
  if (level >= 8) F.inPlace(px, () => { for (const x of [60, w - 112]) { px.part(INK, (p) => p.slab(x + 1, F.FLOOR_LINE + 34, 50, 12, 3, (_, y) => (y < F.FLOOR_LINE + 36 ? R.wood[0] : R.wood[1]), undefined, 1, true)); for (let k = 0; k < 7; k++) { px.ellipse(x + 7 + k * 6.5, F.FLOOR_LINE + 31, 4, 4, (k % 3 === 0 ? 0xf2a3bd : k % 3 === 1 ? R.leafCool[1] : R.leaf[0]) as Hex, R.leaf[3]); px.dot(x + 7 + k * 6.5, F.FLOOR_LINE + 30, 0xfff6e0); } } });
  if (lv >= 2) for (const x of [72, 150, 228]) F.group(px, () => { for (const d of [-1, 1]) px.curve([[x + 0.5 + d * 2.6, 51], [x + 0.5 + d * 2.4, 38], [x + 0.5, 27]], 0x8a7a68, 0.5); F.plant(px, x, 56, 0.55, R.brick, x); });
  // Luống rau dọc vách, bảng tên từng lớp.
  for (const [i, x] of [34, 108, 182].entries()) { F.block(px, x, 108, 66, 13, 7, lv === 3 ? R.white : R.wood, 0); px.rect(x + 3, 90, 62, 4, R.bark[3]); for (let k = 0; k < 5; k++) F.bush(px, x + 8 + k * 12, 93, 13, 9 + (k % 2) * 4 + lv, i * 7 + k, lv > 1 && k % 2 === 0); px.part(INK_SOFT, (p) => p.slab(x + 26, 98, 16, 7, 2, 0xfff6e0)); F.scribble(px, x + 29, 101.5, 10, i + 2, 0x9a8a80); }
  prop(art, 116, 112, 40, 42, 146, (p) => { F.wateringCan(p, 120, 148); });
  for (const [i, x] of [34, 226, 262].entries()) prop(art, x - 26, 92, 54, 66, 150, (p) => { F.plant(p, x, 152, 1 + lv * 0.08, i % 2 ? R.white : R.brick, 11 + i); for (let k = 0; k < 3; k++) { p.part(INK_SOFT, (q) => q.ellipse(x - 5 + k * 5, 125 + (k % 2) * 4, 2, 2, 0xee6b5b)); p.speck(x - 5.5 + k * 5, 124 + (k % 2) * 4, 0xffffff); } });
  if (lv === 3) { F.inPlace(px, () => { px.part(INK, (p) => { for (const x of [233, 251]) p.slab(x, 57, 1.5, 6, 0.7, R.metal[1]); p.slab(228, 62, 28, 18, 3.4, 0x5f6b78); }); px.slab(231.5, 66, 21, 3, 1.4, 0x7fe08e); px.slab(231.5, 72, 14, 3, 1.4, 0x8fd2ec); }); }
};

export const phongTruyenThong: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallPeach, R.wallCream, R.wallCream], accents: [R.wood, R.red, R.woodDark], floors: [R.floorTan, R.floorTan, R.wood] });
  flag(px, 126, 34, 48, 28);
  for (const [i, x] of [40, 68, 96, 184, 212, 238].entries()) F.poster(px, x, 36 + (i % 2) * 3, 22, 26, i % 3 === 2 ? 'cert' : 'photo');
  F.sideWindow(px, w, 'right', 0.18, 0.78, 34, 74, 'sky');
  // Tủ kính đứng: cúp, huy chương, trống trường đầu tiên.
  const glass = (x: number, long: number) => { px.part(INK, (p) => { p.slab(x, 69, long, 41, 3.5, lv === 3 ? R.gold[1] : R.wood[1]); }); F.showcase(px, x + 2, 71, long - 4, 33, lv === 3 ? R.gold : R.wood); px.slab(x + 3, 87.5, long - 6, 1.8, 0.8, R.wood[0]); };
  glass(34, 70); glass(196, 60);
  for (let i = 0; i < 4 + lv; i++) F.trophy(px, 43 + i * 8.6, i % 2 ? 103 : 87, 0.6);
  for (let i = 0; i < 5; i++) { px.path([[202 + i * 11, 73], [205 + i * 11, 79], [208 + i * 11, 73]], [0xdc4a3a, 0x4077ab][i % 2] as Hex, 1); px.ellipse(205 + i * 11, 82, 3, 3, [0xf9c846, 0xd5dde0, 0xd38c4b][i % 3] as Hex, INK_SOFT); }
  px.ellipse(226, 98, 12, 5, R.red[1], INK); px.ellipse(226, 95, 10, 3, 0xfff0d0, INK_SOFT);
  // Trống trường đầu tiên đặt trên bục giữa phòng.
  prop(art, 122, 88, 58, 66, 136, (p) => { F.block(p, 132, 140, 36, 14, 9, lv === 3 ? R.woodDark : R.wood, 0); F.bigDrum(p, 150, 126, 18, 22); });
  // Dây chắn khách tham quan.
  for (const [a, b] of [[92, 122], [178, 208]] as const) prop(art, a - 4, 122, b - a + 10, 34, 151, (p) => { p.part(INK, (q) => q.curve([[a + 1, 131], [(a + b) / 2 + 1, 138], [b + 1, 131]], R.red[1], 1.6)); for (const x of [a, b]) p.part(INK, (q) => { q.slab(x, 128, 2, 24, 1, R.gold[1]); q.ellipse(x + 0.5, 127, 2.4, 2.4, R.gold[0]); q.ellipse(x + 0.5, 152, 4.4, 1.6, R.gold[2]); }); });
};

export const nhaTheChat: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallBlue, R.wallMint, R.wallWhite], accents: [R.blue, R.green, R.navy], floors: [R.woodPale, R.woodPale, R.woodPale], court: true });
  // Vì kèo mái và dãy cửa kính trên cao.
  F.inPlace(px, () => { for (let x = 32; x < w - 60; x += 40) { px.line(x, 12, x + 20, 20, R.steelBlue[1], 1.5); px.line(x + 20, 20, x + 40, 12, R.steelBlue[1], 1.5); } px.slab(28, 11, w - 56, 2, 1, R.steelBlue[1]); });
  for (let i = 0; i < 5; i++) F.group(px, () => { px.part(INK_SOFT, (p) => p.slab(40 + i * 46, 24, 38, 14, 3, R.metal[0])); F.pane(px, 42 + i * 46, 26, 34, 10); });
  // Quạt trần công nghiệp và dải cờ các lớp.
  if (level >= 5) { for (const x of [90, 210]) { F.group(px, () => { px.part(INK_SOFT, (p) => { p.slab(x, 12, 1.5, 10, 0.7, R.metal[1]); p.slab(x - 24, 21.5, 49, 2.5, 1.2, 0xe6ecef); p.slab(x - 3, 20, 7, 5, 2.4, R.metal[1]); }); }); } F.inPlace(px, () => F.bunting(px, 32, w - 32, 56, [0xee6b5b, 0xfbd266, 0x7fb2dc, 0x9fd07a])); }
  // Thang gióng, bảng rổ.
  for (const x of [36, 60]) px.part(INK, (p) => { for (let k = 0; k < 9; k++) p.slab(x + 1, 47 + k * 6, 20, 1.8, 0.9, R.woodPale[1]); for (const d of [0, 20]) p.slab(x + d, 44, 2.5, 60, 1.2, R.wood[1]); });
  F.group(px, () => { px.part(INK, (p) => p.slab(136, 42, 34, 24, 4, 0xfffdf6)); px.slab(145, 49, 16, 12, 2, null, 0xee6b5b, 1); F.hoop(px, 153, 65); });
  // Khán đài xếp.
  for (let k = 0; k < (lv === 1 ? 2 : 3); k++) F.group(px, () => { px.part(INK, (p) => { for (const u of [4, 64 - k * 4]) p.slab(186 + u, 100 - k * 8, 2.5, 7, 1, R.metal[1]); p.slab(186, 97 - k * 8, 72 - k * 4, 5, 2.4, (_, y) => (y < 98.4 - k * 8 ? mixHex((k % 2 ? R.red[0] : R.blue[0]) as Hex, 0xffffff, 0.3) : (k % 2 ? R.red[0] : R.blue[0]) as Hex), undefined, 1, true); }); });
  // Vạch sân trên sàn gỗ.
  const line = lv === 3 ? 0xffffff : 0xf0f4f6;
  F.inPlace(px, () => {
    const top = F.FLOOR_LINE + 13, low = F.ROOM_H - 5;
    // Sân thi đấu sơn màu hai vùng dưới rổ và vòng giữa sân.
    if (level >= 9) {
      const h = low - top, edge = (t: number) => 34 - 21 * t, wide = (t: number) => 46 + 8 * t, paint = (x: number, y: number) => F.wash([0x9cc6ee, 0x86b4e4], (y - top) / h, x, y);
      px.polyFine([[edge(0.24), top + h * 0.24], [edge(0.24) + wide(0.24), top + h * 0.24], [edge(0.76) + wide(0.76), top + h * 0.76], [edge(0.76), top + h * 0.76]], paint);
      px.polyFine([[w - edge(0.24), top + h * 0.24], [w - edge(0.24) - wide(0.24), top + h * 0.24], [w - edge(0.76) - wide(0.76), top + h * 0.76], [w - edge(0.76), top + h * 0.76]], paint);
      px.ellipse(w / 2, (top + low) / 2, 32, 12, 0xf7b6a4); F.star(px, w / 2, (top + low) / 2, 7, 0xfffaf0);
    }
    px.path([[34, top], [w - 34, top], [w - 13, low], [13, low]], line, 1, true); px.line(w / 2, top, w / 2, low, line); px.path(Array.from({ length: 24 }, (_, i): Pt => [w / 2 + Math.cos((i * Math.PI) / 12) * 32, (top + low) / 2 + Math.sin((i * Math.PI) / 12) * 12]), line, 1, true); });
  if (level >= 8) { px.box(90, 44, 40, 18, R.plastic[2], INK); px.rect(95, 49, 11, 8, 0xdc4a3a); px.rect(114, 49, 11, 8, 0x4fa3d8); px.rect(109, 51, 2, 1, 0xf9c846); px.rect(109, 54, 2, 1, 0xf9c846); }
  prop(art, 262, 112, 34, 40, 142, (p) => { for (const [i, x] of [271, 285, 278].entries()) F.ball(p, x, 126 - (i === 2 ? 4 : 0), 5, [0xf5907a, 0xfbd266, 0xffffff][i] as Hex); F.block(p, 265, 145, 27, 17, 0, R.steelBlue, 0); });
};

export const congPhu: Painter = (px, w, lv, art, level) => {
  const wall = level === 1 ? R.brick : lv === 1 ? R.wallYellow : lv === 2 ? R.wallCream : R.wallWhite, iron = lv === 1 ? R.steelBlue : lv === 2 ? R.blue : R.leafCool;
  F.roomShell(px, w, wall, level === 1 ? R.cement : level >= 9 ? R.leafCool : lv === 3 ? R.stone : R.pave, level === 1 ? 'cement' : 'tile', level === 1 ? 0.7 : 0);
  if (level >= 2) F.wainscot(px, w, iron, level >= 7 ? 'tile' : 'paint', 24);
  // Lối thông ra sân sau, hai cánh cổng mở ép vào hai bên.
  px.slab(56, 30, 88, 75, 1, (x, y) => (y < 66 + Math.sin(x / 9) * 2 ? F.outdoors(x - 56, y - 30, 88, 56, 'sky') : y < 86 ? F.wash([0xb9e08a, 0x9fd07a], (y - 66) / 20, x, y) : F.wash([R.pave[0], R.pave[1]] as Hex[], (y - 86) / 20, x, y)), INK, 1, true);
  for (let i = 0; i < 4; i++) F.bush(px, 71 + i * 13, 86, 20, 16, i + 3, level >= 5 && i % 2 === 0);
  px.poly([[84, 105], [116, 105], [108, 86], [92, 86]], R.pave[0], R.pave[3]);
  for (const side of [0, 1]) { const x = side ? 124 : 56; px.part(INK, (p) => { p.slab(x, 35, 20, 69, 3, iron[1] as Hex); for (const [y, h] of [[38, 27], [69, 32]] as const) for (let i = 0; i < 3; i++) p.slab(x + 2.5 + i * 5.3, y, 4, h, 2, mixHex(iron[0] as Hex, 0xffffff, 0.28)); p.slab(x + 0.8, 36, 1.2, 66, 0.6, mixHex(iron[0] as Hex, 0xffffff, 0.35)); p.slab(side ? x + 1 : x + 15, 69, 4, 8, 1.8, R.gold[1]); }); }
  px.part(INK, (p) => p.slab(51, 22, 98, 9, 4, (_, y) => (y < 24 ? mixHex((level === 1 ? R.wood[0] : iron[0]) as Hex, 0xffffff, 0.3) : (level === 1 ? R.wood[1] : iron[1]) as Hex), undefined, 1, true)); F.group(px, () => { for (const x of [62, 100, 138]) F.star(px, x, 26.8, 2.4, 0xfff6e0); });
  // Vạch sơn dẫn lối trên nền.
  if (level >= 3 && level < 10) for (const x of [70, 126]) px.poly([[x, 158], [x + 3, 158], [x + (x < 100 ? 12 : -9), 108], [x + (x < 100 ? 10 : -11), 108]], 0xfff6e0);
  if (level >= 3) {
    // Bảng lịch trực và ghế băng cho bạn nào chờ người nhà.
    F.group(px, () => { px.part(INK, (p) => p.slab(153, 36, 26, 24, 3, R.wood[1])); px.slab(155.5, 38.5, 21, 19, 1.8, 0xfff9ea); px.slab(157.5, 40.5, 17, 3, 1.4, iron[0] as Hex); for (let i = 0; i < 3; i++) { px.slab(157.5, 46 + i * 3.6, 2.4, 2.4, 1.2, ([0xf5a3b4, 0xfbd266, 0xa9d48a] as Hex[])[i] as Hex); px.slab(161.5, 46.6 + i * 3.6, 12, 1.2, 0.6, 0xd9cdb8); } });
    F.group(px, () => { px.part(INK, (p) => { for (const x of [153, 175]) p.slab(x, 86, 4, 26, 1.8, R.wood[2]); }); px.part(INK, (p) => { for (const y of [84, 95]) p.slab(149, y, 34, 5, 2.4, (_, j) => (j < y + 1.4 ? mixHex(R.wood[0], 0xffffff, 0.35) : R.wood[0]), undefined, 1, true); }); });
  }
  if (level >= 4 && level < 10) { px.poly([[92, 140], [100, 128], [108, 140]], 0xffffff); px.rect(98, 140, 4, 10, 0xffffff); }
  if (level === 1) F.bareBulb(px, 100, 10); else if (level < 5) F.lamp(px, 100, 10, R.steelBlue); else if (level === 5) for (const x of [36, 130]) F.tubeLight(px, x, 14);
  if (level >= 5) { px.ellipse(36, 44, 8, 8, R.glass[0], 0xf9693a); px.line(31, 47, 38, 39, 0xffffff); }
  if (level >= 6) { F.ceiling(px, w, level >= 8 ? 0xbfe6f4 : null); art.fixtures.push({ kind: 'wall_fan', x: 44, y: 34, fixed: true }); }
  if (level >= 8) { px.part(INK, (p) => p.slab(25, 57, 23, 11, 3, 0x5f6b78)); for (let i = 0; i < 4; i++) px.rect(28.5 + i * 4 + (i > 1 ? 1 : 0), 60, 3, 5, 0x7fe08e); }
  // Bàn trực, rồi trụ quẹt thẻ.
  prop(art, 12, 106, 44, 46, 141, (p) => { F.table(p, 18, 146, 28, 22, 9, lv === 3 ? R.white : R.wood, 0); p.box(24, 119, 13, 4, 0x7fb2dc, INK_SOFT); p.box(39, 116, 5, 7, 0xdc4a3a, INK_SOFT); });
  if (lv >= 2) for (const x of lv === 3 ? [70, 122] : [150]) prop(art, x - 4, 112, 20, 42, 148, (p) => { p.box(x, 122, 10, 28, (lv === 3 ? R.white[0] : R.gold[1]) as Hex, INK); p.box(x + 2, 118, 6, 5, R.plastic[2], INK); p.rect(x + 3, 126, 4, 3, 0x55d06a); });
  if (level >= 3) F.plant(px, 184, 128, lv === 3 ? 1 : 0.75, lv === 3 ? R.white : R.brick, 5);
  // Thảm chào mừng viền vàng dẫn thẳng qua cổng.
  if (level >= 10) F.inPlace(px, () => { const m = w / 2; px.part(INK_SOFT, (p) => p.poly(roundCorners([[m - 20, F.FLOOR_LINE + 3], [m + 20, F.FLOOR_LINE + 3], [m + 30, F.ROOM_H - 6], [m - 30, F.ROOM_H - 6]], 3), 0xf3a08e)); px.path(roundCorners([[m - 17, F.FLOOR_LINE + 6], [m + 17, F.FLOOR_LINE + 6], [m + 26, F.ROOM_H - 9], [m - 26, F.ROOM_H - 9]], 3), 0xffe9a8, 1, true); for (let i = 0; i < 3; i++) F.heart(px, m, F.FLOOR_LINE + 20 + i * 20, 3 + i * 0.5, 0xfffaf0); });
  if (level >= 10) { px.slab(54, 24.5, 92, 1.5, 0.7, R.gold[0]); F.plant(px, 14, 124, 0.9, R.gold, 8); }
};
