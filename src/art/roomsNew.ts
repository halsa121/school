import * as F from './roomKit';
import type { Hex, Pt } from './px';
import { mixHex, roundCorners } from './px';
import { INK, INK_SOFT, R } from './ramps';
import { prop, shell, type Painter } from './rooms';

/** Phòng mở từ Cấp 6 trở lên, bày bằng đúng bộ đồ đạc sẵn có của trường. */

/** Lá cờ hoặc phông đỏ sao vàng treo trên tường. */
const flag = F.wavingFlag;

export const phongQuocPhong: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { accents: [R.green, R.leafCool, R.leafCool], floors: [R.cement, R.floorTan, R.woodPale] });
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
