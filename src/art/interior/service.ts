import { mixHex, type Hex, type Px, type Ramp } from '../px';
import { prop } from '../rooms';
import { F, FOOT, INK, INK_SOFT, K, OAK, R, air, cloth, coffee, desk, divider, greens, pick, sideChair, timber, timetable, type Interior } from './common';
import { skin } from './skin';

const FL = F.FLOOR_LINE, BRASS: Hex = 0xd9ae4e;
const GLASS: Hex = 0xdceff3;
/** Tấm kính nghiêng che đồ ăn. */
const guard = (p: Px, x: number, b: number, w: number, h = 13): void => p.part(0x9fc4d2, (q) => q.polyFine([[x, b], [x + w, b], [x + w - 3, b - h], [x + 3, b - h]], (i, j) => ((i + j) % 30 < 5 ? 0xffffff : GLASS)));
/** Dây bim bim treo thành hàng. */
const snacks = (px: Px, x: number, y: number, n: number): void => { px.rect(x, y, n * 7 + 2, 1, 0x7a6a60); for (let i = 0; i < n; i++) for (let r = 0; r < 2; r++) { const c = ([0xee6b5b, 0xfbd266, 0x6fb06a, 0x7fb2dc, 0xf2a3bd] as Hex[])[(i + r * 2) % 5] as Hex; px.part(INK_SOFT, (p) => p.slab(x + 1.5 + i * 7, y + 1.5 + r * 9, 5.5, 8, 1.2, c)); px.slab(x + 3 + i * 7, y + 4 + r * 9, 2.6, 2.6, 1.2, 0xfffaf0); } };
/** Hũ kẹo, bánh trên quầy. */
const candy = (p: Px, x: number, b: number, n: number): void => { for (let i = 0; i < n; i++) { const X = x + i * 9; p.part(INK_SOFT, (q) => q.slab(X, b - 10, 7.5, 9.6, 2.4, (_, j) => (j < b - 7 ? 0xeaf6f8 : ([0xee6b5b, 0xfbd266, 0x8fc97a, 0xf2a3bd] as Hex[])[i % 4] as Hex), undefined, 1, true)); p.slab(X + 0.4, b - 11.6, 6.6, 2, 0.8, 0xd43b34); } };
/** Tủ kính đặt bàn đựng bánh mì, xôi. */
const foodCase = (p: Px, x: number, b: number, w: number, h: number, warm = false, curved = false): void => { p.part(INK, (q) => q.slab(x, b - h, w, h, curved ? 5 : 1.6, (i, j) => (j < b - h + 2.4 ? 0xe6edf0 : (i + j) % 26 < 4 ? 0xffffff : warm ? 0xffe9b8 : GLASS), undefined, 1, true)); for (let r = 0; r < 2; r++) { const y = b - 2 - r * (h / 2 - 1); p.rect(x + 2, y, w - 4, 1, 0xb9c4cb); for (let i = 0; 3 + i * 8 < w - 7; i++) p.part(0x8a5a34, (q) => q.slab(x + 3 + i * 8, y - 4.4, 7, 4, 2, r ? ([0xf6e6c8, 0xf7c07a][i % 2] as Hex) : 0xe0a050)); } };

export const thuVien: Interior = (px, w, lv, art) => {
  skin(px, w, lv, { dado: R.leafCool, tile: R.floorTan, gloss: R.floorTan, slats: [[30, 98], [340, 354]] });
 
  const wood = pick<Ramp>(lv, [[1, R.woodDark], [2, R.wood], [4, R.woodPale], [6, R.wood], [8, OAK]]);
  // Kệ sách: hai kệ thưa, thêm dần, rồi kệ kịch trần có thang trượt, đèn hắt từng tầng.
  const sparse = (p: Px, X: number, B: number, W: number, H: number, r: number): void => { F.books(p, X, B, W * (0.4 + ((r * 3) % 4) * 0.12), H, r + 4); if (r % 2) p.part(INK_SOFT, (q) => q.poly([[X + W - 12, B], [X + W - 3, B], [X + W - 2, B - 4], [X + W - 11, B - 4]], 0x9ccbee)); };
  const n = lv === 1 ? 2 : lv < 4 ? 3 : 4, h = lv >= 9 ? 92 : lv >= 6 ? 78 : lv >= 4 ? 66 : 56, bw = lv >= 6 ? 59 : 50, step = lv >= 6 ? bw : bw + 10, x0 = lv >= 6 ? 106 : 112;
  for (let i = 0; i < n; i++) { const X = x0 + i * step; K.rack(px, X, FOOT, bw, h, wood, lv >= 9 ? 6 : lv >= 6 ? 5 : 4, lv === 1 ? sparse : K.reading(i * 5 + 3), lv === 10); if (lv >= 4 && lv < 9) K.chip(px, X + bw / 2 - 11, FOOT - h - 1, 22, 4.4, ([0xbfe3f0, 0xfbe08a, 0xcfe8a8, 0xf6b3bd] as Hex[])[i] as Hex, 1); if (lv === 10) px.rect(X, FOOT - h + 1, bw, 1.2, BRASS); }
  if (lv >= 9) {
    // Thang gỗ mảnh chạy trên ray đồng.
    const lx = 226; px.slab(104, FOOT - h - 3, 242, 2, 1, BRASS, INK_SOFT, 0.5);
    px.part(INK, (p) => { p.line(lx, FOOT - h - 2, lx - 7, FOOT + 9, R.woodPale[0], 2); p.line(lx + 12, FOOT - h - 2, lx + 7, FOOT + 9, R.woodPale[1], 2); for (let k = 0; k < 8; k++) { const t = 0.1 + k * 0.11; p.line(lx - 7 * t, FOOT - h + t * (h + 9), lx + 12 - 5 * t, FOOT - h + t * (h + 9), R.woodPale[0], 1.6); } });
  }
  if (lv >= 2) K.sign(px, art, 64, 36, 52, 12, 'GIỮ TRẬT TỰ', 0xfffaf0, 0x2f5f8c, wood[1] as Hex);
  if (lv >= 3 && lv < 7) K.frame(px, 34, 52, 24, 26, 'chu', R.wood, 2); else if (lv >= 7) for (const [i, x] of [34, 56, 78].entries()) K.frame(px, x, 52, 18, 21, 'chan_dung', lv === 10 ? R.gold : R.wood, i + 1);
  // Quầy thủ thư ở góc trái; sau thành quầy chữ L có máy quét.
  const big = lv >= 7; desk(art, 32, 146, big ? 58 : 46, wood, (p, top) => {
    K.openBook(p, 36, top - 1); if (lv >= 2) { K.chip(p, 54, top - 8, 12, 7, R.woodPale[1], 1); for (let i = 0; i < 4; i++) p.rect(55.6 + i * 2.4, top - 10, 1.6, 4, ([0xfffdf6, 0xf6b3bd, 0xbfe3f0, 0xfbe08a] as Hex[])[i] as Hex); }
    if (lv >= 5) K.lcd(p, big ? 68 : 62, top - 1, 20, 13, lv >= 8); if (big) { p.part(INK, (q) => q.poly([[56, top - 1], [62, top - 1], [60, top - 8], [57, top - 8]], 0x4a5560)); p.rect(56, top - 3, 5, 0.8, 0xee6b5b); }
    if (lv === 10) p.rect(33, top + 1.8, 56, 1.2, BRASS);
  }, { solid: true, h: 24, tall: 26 });
  if (lv >= 3 && lv < 9) { // Giá kẹp báo.
    px.part(INK, (p) => { p.line(94, FOOT + 6, 97, FOOT - 34, wood[1] as Hex, 1.8); p.line(108, FOOT + 6, 105, FOOT - 34, wood[1] as Hex, 1.8); }); for (let r = 0; r < 3; r++) { const y = FOOT - 32 + r * 12; px.part(INK_SOFT, (p) => p.slab(92, y, 18, 10, 1, 0xfffdf6)); px.rect(93, y + 0.6, 16, 1.8, R.wood[1]); px.rect(94, y + 4, 7, 4, ([0xf2a3bd, 0x9ccbee, 0xfbd266] as Hex[])[r] as Hex); for (let k = 0; k < 2; k++) px.rect(102.4, y + 4.4 + k * 2, 5, 0.7, 0x9a8f9c); }
  }
  if (lv === 4 || lv === 5) K.jug(px, 344, FOOT + 5);
  if (lv >= 7 && lv < 9) desk(art, 330, 150, 32, wood, (p, top) => { K.lcd(p, 333, top - 1, 20, 13, lv >= 8); }, { solid: true, h: 22, tall: 24 });
  if (lv >= 9) prop(art, 334, 84, 30, 68, 148, (p) => { p.part(INK, (q) => { q.slab(344, 116, 8, 33, 2, 0x5c6b78); q.slab(338, 147, 20, 3, 1.4, 0x3a4550); }); K.screen(p, 336, 92, 24, 27, true, lv === 10 ? BRASS : R.plastic[1], 'chu'); if (lv === 10) K.chip(p, 338, 121, 20, 12, 0xf0f3f5, 1.4); });
  air(px, w, lv, art, 344);
  // Hai bàn đọc sách.
  for (const [i, x] of [114, 260].entries()) desk(art, x, 177, 45, wood, (p, top) => {
    if (lv >= 9) divider(p, x + 21, top - 1, 3, 17, 0xcfe3d0);
    K.openBook(p, x + 4, top - 1, i ? 0xfffdf4 : 0xfdf3dc); K.openBook(p, x + 27, top - 1); if (lv < 5 || lv >= 9) K.pile(p, x + 16, top - 4, 2, [0xd96b6b, 0x5b9a56], 11); if (lv >= 5) K.deskLamp(p, x + 22, top - 3, i ? -1 : 1, lv === 10 ? R.gold : R.green);
  }, { h: 20, d: 10, tall: 28 });
  const kind = lv >= 6 ? 'dem' : 'go', c: Ramp = lv >= 6 ? R.leafCool : wood; for (const [x, d] of [[104, 1], [168, -1], [250, 1], [314, -1]] as const) sideChair(art, x, 173, d, kind, c);
  if (lv >= 8) for (const [x, y, cc] of [[36, 178, 0xf2b7c4], [62, 188, 0xa9d3e6], [206, 190, 0xf6dc9a]] as const) prop(art, x - 16, y - 22, 34, 26, y - 3, (p) => { F.shadow(p, x, y, 14, 3); p.part(INK, (q) => { q.ellipse(x, y - 7, 13, 7, (_, j) => (j < y - 9 ? mixHex(cc, 0xffffff, 0.35) : cc)); q.ellipse(x - 3, y - 12, 8, 6, mixHex(cc, 0xffffff, 0.2)); }); });
  if (lv === 10) for (const x of [92, 352]) K.purifier(px, x, x < 200 ? FOOT + 6 : FOOT + 4);
  if (lv >= 7) { F.plant(px, 366, FL + 42, 0.9, lv === 10 ? R.gold : R.white, 4); }
};

/** Bàn ăn hai người ở căn tin. */
const mealTable = (art: Parameters<Interior>[3], x: number, b: number, w: number, lv: number, i: number): void => desk(art, x, b, w, pick<Ramp>(lv, [[1, R.wood], [3, R.blue], [5, R.metal], [7, R.woodPale], [8, OAK]]), (p, top) => { if (lv === 2) cloth(p, x, top, w, 9, 0xf2b8a8); K.chip(p, x + 4, top - 6, 5, 5.6, [0xf6cf6b, 0xf2a3bd, 0x9ccbee][i % 3] as Hex, 1.2); p.ellipse(x + w - 8, top - 3, 5, 2, 0xfffaf0, INK_SOFT); p.ellipse(x + w - 8, top - 3.6, 3, 1.1, [0xe3ae78, 0xf08a74, 0xa3cf72][i % 3] as Hex); if (lv >= 8) { K.chip(p, x + w / 2 - 4, top - 6, 7, 4, OAK[0], 1); p.poly([[x + w / 2 - 2.6, top - 6], [x + w / 2 - 0.5, top - 9], [x + w / 2 + 1.6, top - 6]], 0xfffdf8); } }, { h: 18, d: 9, tall: 18, solid: false });

export const canTin: Interior = (px, w, lv, art) => {
  skin(px, w, lv, { dado: R.flame, tile: R.floorTan, gloss: R.floorGrey, slats: [[30, 44], [324, 354]] });
  if (lv === 8) F.wainscot(px, w, R.brick, 'tile', 27);
  const top = pick<Ramp>(lv, [[1, R.woodDark], [2, R.wood], [4, R.woodPale], [6, R.white], [8, OAK]]), X = 40, W = pick(lv, [[1, 74], [2, 104], [4, 150], [7, 158]] as const);
  // Tường sau quầy: giá hàng, thực đơn.
  if (lv === 1) K.rack(px, 44, 96, 54, 28, R.woodDark, 2, (p, x, B, w2, H, r) => K.boxes([0xee6b5b, 0xfbd266, 0x8fc97a])(p, x, B, w2 * 0.8, H, r));
  else K.rack(px, 44, 98, 62, 40, timber(lv), 3, K.boxes([0xee6b5b, 0xfbd266, 0x8fc97a, 0x9ccbee]), lv === 10);
  if (lv >= 2 && lv < 4) { K.board(px, 122, 42, 54, 32, 'den'); K.notes(px, 126, 48, 28, 4, 0xe6ebe4, 2, 6); for (let i = 0; i < 4; i++) px.slab(162, 47 + i * 6, 9, 1.8, 0.8, 0xfbd98a); }
  else if (lv >= 10) for (const x of [116, 158]) K.tv(px, x, 38, 40, 30, x < 130 ? 'anh' : 'lich');
  else if (lv >= 4) { const lit = lv >= 8; px.part(INK, (p) => p.slab(116, 38, 74, 36, 2, lit ? OAK[1] : R.red[1])); px.slab(118, 40, 70, 32, 1, lit ? 0xfff3d0 : 0xfffaf0); for (let i = 0; i < 6; i++) { const x = 121 + (i % 3) * 23, y = 43 + Math.floor(i / 3) * 15; px.ellipse(x + 5, y + 4, 4.6, 3.6, ([0xe0a050, 0xf08a74, 0xf6e6c8, 0xa3cf72, 0xf7c07a, 0x9ccbee] as Hex[])[i] as Hex, 0x8a5a34); px.rect(x + 11, y + 1.4, 9, 0.9, 0x7a6a60); px.slab(x + 11, y + 5, 7, 2.2, 0.8, 0xd43b34); } }
  if (lv >= 4 && lv < 9) snacks(px, 48, 36, 7);
  // Tủ mát, thùng đá.
  if (lv <= 2) { px.part(INK, (p) => { p.slab(204, FOOT - 20, 38, 24, 3, (_, j) => (j < FOOT - 8 ? 0xe2553f : 0xc93e34)); p.slab(203, FOOT - 25, 40, 7, 2.4, 0xfffaf0); }); px.slab(214, FOOT - 11, 18, 6, 1.4, 0xfffaf0); }
  else if (lv < 6) K.fridge(px, 210, FOOT, 30, 66, R.red); else K.fridge(px, 204, FOOT, 50, 82, lv >= 9 ? R.navy : lv === 10 ? R.white : R.red);
  if (lv >= 5) K.sign(px, art, 290, 42, 58, 12, 'ĂN SẠCH, UỐNG SÔI', 0xeaf6e4, 0x2f6a3c, R.green[1] as Hex);
  if (lv >= 5) K.frame(px, 264, 58, 26, 22, 'chu', R.wood, 1);
  if (lv >= 8 && lv < 10) { K.vitrine(px, 262, FOOT, 44, 38, OAK, 2, (p, x, B, w2, _h, r) => { for (let i = 0; i < 4; i++) p.part(0x8a5a34, (q) => q.ellipse(x + 5 + (i * w2) / 4, B - 3, 4, 3, ([0xf2a3bd, 0xf7c07a, 0xf6e6c8, 0xe2553f] as Hex[])[(i + r) % 4] as Hex)); }, true); }
  if (lv === 10) prop(art, 258, 84, 52, 48, 126, (p) => { foodCase(p, 262, 112, 44, 26, true, true); F.block(p, 262, 126, 44, 14, 6, OAK, 0); p.rect(262, 114, 44, 1.2, BRASS); });
  if (lv >= 2 && lv < 8) K.bin(px, 250 + (lv >= 6 ? 12 : 0), FOOT + 8, 0x5f9a6a, 13);
  if (lv >= 9) { // Bàn bar sát cửa sổ, ghế cao.
    px.part(INK, (p) => { for (const [x, y] of [[338, FL + 9], [367, FL + 47]] as const) p.slab(x, y - 22, 2.6, 22, 1, OAK[3]); p.poly([[336, FL - 13], [368, FL + 26], [368, FL + 30], [336, FL - 9]], OAK[2]); p.poly([[336, FL - 13], [355, FL - 13], [378, FL + 26], [378, FL + 30], [368, FL + 30], [368, FL + 26]], OAK[2]); p.poly([[336, FL - 13], [355, FL - 13], [378, FL + 26], [368, FL + 26]], OAK[0]); }); for (const [x, y] of [[326, FL + 16], [344, FL + 40]] as const) px.part(INK, (p) => { p.slab(x - 5, y - 24, 11, 4, 1.8, R.red[1]); p.line(x - 3, y - 20, x - 5, y, 0x5c6b78, 1.4); p.line(x + 3, y - 20, x + 5, y, 0x5c6b78, 1.4); });
  }
  air(px, w, lv, art, 330);
  if (lv === 10) for (const x of [70, 104, 138, 172]) K.pendant(px, x, 30); else if (lv >= 8) K.track(px, [60, 96, 132], 13, 22);
  // Quầy bán hàng: người mua đứng trước ở (109, 156), hàng chờ xếp từ bên phải.
  desk(art, X, 144, W, top, (p, t) => {
    if (lv >= 6) { const tile = lv < 8 ? F.brickwork(X, t + 3, 11, 5, 0xfff4e4, (c, r) => ((c + r) % 4 ? 0xf5b08a : 0xf08a64)) : null; if (tile) p.slab(X + 2, t + 4, W - 4, 21, 1, tile, undefined, 1, true); else for (let x = X + 3; x < X + W - 4; x += 5) p.rect(x, t + 4, 1.4, 21, OAK[2]); }
    if (lv === 10) p.rect(X + 1, t + 2, W - 2, 1.2, BRASS);
    candy(p, X + 4, t - 1, lv === 1 ? 4 : 3); if (lv === 1) { p.part(INK_SOFT, (q) => q.ellipse(X + 56, t - 4, 10, 4, 0xe6c79a)); p.ellipse(X + 56, t - 6, 6, 2.6, 0xe0a050); return; }
    foodCase(p, X + 34, t - 1, lv >= 4 ? 44 : 34, lv >= 4 ? 24 : 18, lv >= 6, lv === 10);
    if (lv === 3) guard(p, X + 70, t - 1, 32, 15); if (lv < 4) { K.chip(p, X + 76, t - 7, 12, 6, 0xf6e6c8, 1.4); return; }
    // Bình trà tắc vàng, tủ hấp bánh bao, máy ép ly, trụ quét mã.
    p.part(INK, (q) => { q.slab(X + 82, t - 22, 14, 18, 3, (i, j) => (j < t - 17 ? 0xeaf6f8 : i < X + 86 ? 0xfbd98a : 0xf2b33c)); q.slab(X + 81, t - 25, 16, 4, 1.6, 0xd43b34); q.slab(X + 84, t - 4, 10, 4, 1, 0x7a8894); });
    if (lv >= 5) { p.part(INK, (q) => q.slab(X + 101, t - 27, 18, 27, 2, (_, j) => (j < t - 24 ? 0xd5dde4 : 0xeaf3f5))); for (let r = 0; r < 3; r++) { p.rect(X + 103, t - 3 - r * 8, 14, 1, 0x9aa7b2); for (let i = 0; i < 3; i++) p.ellipse(X + 105.5 + i * 4.6, t - 5 - r * 8, 2.1, 1.9, 0xfffdf8, 0xc9b9a4); } }
    if (lv >= 7 && lv < 9) { K.chip(p, X + 124, t - 14, 11, 13, 0x5c6b78, 1.6); K.chip(p, X + 138, t - 9, 14, 8, 0x3a4550, 1.6); }
    if (lv >= 9) { coffee(p, X + 122, t - 1); p.part(INK, (q) => { q.slab(X + 145, t - 13, 2, 12, 0.8, 0x5c6b78); q.slab(X + 141, t - 21, 10, 9, 1.4, 0x3a4550); }); p.slab(X + 143, t - 19, 6, 5, 0.6, 0xffffff); for (const [a, b] of [[0, 0], [3, 0], [1.6, 2], [4, 3], [0, 3]] as const) p.rect(X + 143.6 + a, t - 18.4 + b, 1.2, 1.2, 0x2f3a44); }
  }, { solid: true, h: 27, d: 9, tall: 32, baseline: 143 });
  if (lv >= 5) K.steam(art, X + 110, 144 - 27 - 30);
  for (const [i, [a, b, y]] of ([[67, 119, 178], [170, 222, 182], [263, 313, 178]] as const).entries()) {
    mealTable(art, a + 12, y + 2, b - a - 24, lv, i); const kind = lv < 5 ? 'nhua' : lv < 7 ? 'nhua' : 'go', c: Ramp = lv === 1 ? R.blue : lv < 5 ? ([R.red, R.blue, R.green][i] as Ramp) : lv < 7 ? R.metal : lv < 8 ? R.woodPale : OAK;
    sideChair(art, a, y + 1, 1, kind, c); sideChair(art, b, y + 1, -1, kind, c);
  }
  if (lv >= 9) F.plant(px, 14, FL + 40, 0.9, lv === 10 ? R.gold : R.white, 6); else greens(px, w, lv, 8);
};

/** Nhà ăn bán trú, nội trú: rộng 256, dùng cho nhà ăn riêng của khu Ký túc xá. */
export const nhaAn: Interior = (px, w, lv, art) => {
  skin(px, w, lv, { dado: R.wallPeach, tile: R.floorTan, gloss: R.floorGrey, slats: [[148, 172], [208, 226]] });
 
  if (lv < 4) { F.poster(px, 148, 44, 22, 26, 'calendar'); } else if (lv >= 9) K.tv(px, 142, 36, 42, 26, 'lich'); else { timetable(px, 142, 38, 40, 30, 0xf08a64); K.sign(px, art, 162, 70, 40, 10, 'THỰC ĐƠN', 0xfffaf0, 0xb3541f, R.wood[1]); }
  if (lv >= 5) K.sign(px, art, 74, 34, 78, 12, 'ĂN HẾT SUẤT, KHÔNG BỎ PHÍ', 0xeaf6e4, 0x2f6a3c, R.green[1] as Hex);
  // Bếp sau quầy lộ ra từ cấp 6: tủ nấu cơm, chụp hút mùi.
  if (lv >= 6) {
    px.part(INK, (p) => p.slab(32, 50, 96, FOOT - 50, 1.6, 0xcfd8dd)); px.slab(34, 52, 92, FOOT - 56, 1, F.brickwork(34, 52, 10, 6, 0xffffff, () => 0xe6eff1), undefined, 1, true);
    px.part(INK, (p) => p.slab(40, 66, 26, 48, 2, (i) => (i < 44 ? 0xf0f3f5 : 0xbcc6d2))); for (let r = 0; r < 4; r++) { px.slab(43, 69 + r * 11, 20, 9, 1, 0xdfe6ea, 0x8d97a0, 0.5); px.slab(58, 72 + r * 11, 2, 4, 0.8, 0x5c6b78); } K.steam(art, 53, 66);
    if (lv >= 7) { px.part(INK, (p) => p.poly([[72, 72], [118, 72], [110, 56], [80, 56]], (i) => (i < 88 ? 0xe6edf0 : 0xb9c4cb))); K.vitrine(px, 176, FOOT, 26, 40, R.metal, 3, (p, x, B) => K.jars(p, x, B, [0xf6b3bd, 0xcfe8a8, 0xfbe08a], 6, 6)); }
    for (const [x, c] of [[78, 0x9aa7b2], [98, 0xb9c4cb]] as const) px.part(INK, (p) => { p.slab(x, 90, 16, 13, 2, c); p.slab(x - 1, 87.4, 18, 3.4, 1.4, 0xe6edf0); }); K.steam(art, 106, 88);
  } else K.rack(px, 34, 96, 60, 30, timber(lv), 2, (p, X, B, W, _h, r) => { for (let i = 0; i * 9 < W - 8; i++) p.part(INK_SOFT, (q) => q.ellipse(X + 5 + i * 9, B - 3, 4, 3, (r ? 0xfffaf0 : [0x9ccbee, 0xf2a3bd, 0xf6cf6b][i % 3]) as Hex)); });
  // Bồn rửa tay từ cấp 4, bình trà đá, xô thức ăn thừa có nắp.
  if (lv >= 4 && lv < 7) { K.basin(px, 176, FOOT + 5, 44, 3, R.metal, true); if (lv >= 5) px.part(INK, (p) => { p.slab(148, FOOT - 28, 16, 24, 3, (i) => (i < 153 ? 0xf0f3f5 : 0xbcc6d2)); p.slab(146, FOOT - 32, 20, 5, 2, 0x8d97a0); }); } else if (lv >= 7) { K.basin(px, 204, FOOT + 6, 26, 2, R.metal, true); K.chip(px, 206, FOOT - 48, 5, 7, 0x9cc9e4, 1.4); if (lv >= 9) K.cooler(px, 152, FOOT + 4); }
  if (lv >= 2) { K.bin(px, 226, FL + 30, 0x5f9a6a, 14); if (lv >= 3) K.bin(px, 238, FL + 46, 0xd9a860, 13); }
  air(px, w, lv, art, 214, [70, 196]); if (lv >= 3 && lv < 6) art.fixtures.push({ kind: 'wall_fan', x: 214, y: 44, fixed: true });
  // Quầy chia cơm.
  const top = pick<Ramp>(lv, [[1, R.woodDark], [2, R.wood], [4, R.metal], [8, OAK]]);
  desk(art, 30, 138, 102, top, (p, t) => {
    if (lv === 2 || lv === 3) cloth(p, 30, t, 102, 9, 0xf7d7a0, 5); if (lv === 10) p.rect(31, t + 2, 100, 1.2, BRASS); if (lv >= 8) for (let x = 34; x < 128; x += 5) p.rect(x, t + 5, 1.4, 17, OAK[2]);
    if (lv < 4) { for (const [x, r, c] of [[46, 11, 0xfffdf6], [74, 11, 0xa3cf72]] as const) { p.part(INK, (q) => { q.slab(x - r, t - 13, r * 2, 13, 3, (i) => (i < x - 5 ? 0xe6edf0 : 0xb9c4cb)); }); p.ellipse(x, t - 13, r - 1, 3, c, INK_SOFT); p.line(x + 3, t - 13, x + 11, t - 21, 0x8d97a0, 1.4); } K.jars(p, 96, t - 1, [0x9ccbee, 0xf2a3bd, 0xf6cf6b], 8, 5); K.pile(p, 114, t - 1, 3, [0xfffaf0, 0xbfe3f0], 12); }
    else { for (let i = 0; i < 4; i++) { const x = 36 + i * 19; p.part(INK_SOFT, (q) => { q.ellipse(x + 8, t - 5, 7, 3.4, ([0xfffdf6, 0xa3cf72, 0xe3ae78, 0xf08a74] as Hex[])[i] as Hex); q.slab(x, t - 5, 16.4, 6, 1.6, 0xe9eef1); }); if (lv >= 8) p.slab(x + 5, t + 3.4, 6, 1.8, 0.8, 0xff9a5a); } if (lv >= 5) guard(p, 34, t - 9, 80, 14); K.pile(p, 115, t - 1, 4, [0xdfe6ea, 0xc9d3da], 13); }
    if (lv === 10) for (const x of [52, 90]) { p.part(INK, (q) => q.poly([[x - 6, t - 24], [x + 6, t - 24], [x + 4, t - 30], [x - 4, t - 30]], BRASS)); p.tintPoly([[x - 6, t - 24], [x + 6, t - 24], [x + 11, t - 6], [x - 11, t - 6]], 0xffb060, 0.22); }
  }, { solid: true, h: 25, d: 8, tall: 32 });
  K.steam(art, 54, 100); K.steam(art, 90, 100);
  if (lv >= 6) desk(art, 188, 154, 40, lv >= 8 ? OAK : R.metal, (p, t) => { if (lv >= 9) { p.part(INK, (q) => q.slab(190, t - 22, 36, 22, 2, 0xdfe6ea)); p.slab(193, t - 16, 30, 9, 1.4, 0x5c6b78); } K.pile(p, 194, t - 7 + (lv >= 9 ? 0 : 6), 3, [0xdfe6ea, 0xc9d3da], 14); if (lv < 9) K.pile(p, 211, t - 1, 2, [0xdfe6ea], 13); }, { solid: true, h: 20, tall: 26 });
  // Bốn dãy bàn ăn; người ngồi quay lưng nên ghế băng vẽ dưới chân.
  const wood = pick<Ramp>(lv, [[1, R.woodDark], [2, R.wood], [3, R.woodPale], [5, R.metal], [8, OAK]]);
  for (const [x, y, k] of [[32, 164, 0], [138, 168, 1], [50, 187, 2], [148, 189, 3]] as const) {
    desk(art, x, y, 70, wood, (p, t) => { if (lv === 10) p.rect(x + 1, t + 2, 68, 1, BRASS); for (let i = 0; i < 3; i++) { const X = x + 4 + i * 22; if (lv < 3) { p.part(INK_SOFT, (q) => q.ellipse(X + 7, t - 4, 5.4, 3, ([0x9ccbee, 0xf2a3bd, 0xf6cf6b] as Hex[])[(i + k) % 3] as Hex)); p.ellipse(X + 7, t - 5.4, 3.6, 1.4, 0xfffdf8); } else { p.part(INK_SOFT, (q) => q.slab(X, t - 6.4, 15, 5.6, 1.6, 0xe3e9ec)); for (const [a, c] of [[2, 0xfffdf8], [6, 0xa3cf72], [10, 0xf08a74]] as const) p.slab(X + a, t - 5, 3, 2.8, 1, c); } } }, { h: 19, d: 9, tall: 14 });
const py = y + 8;
    prop(art, x - 2, py - 20, 76, 24, py + 0.6, (p) => { p.part(INK, (q) => { for (const u of [5, 62]) q.slab(x + u, py - 10, 3, 11, 1.2, wood[2] as Hex); q.slab(x + 2, py - 15, 66, 6.4, 2, (_, j) => (j < py - 13 ? mixHex(wood[0] as Hex, 0xffffff, 0.3) : j > py - 10.4 ? (wood[2] as Hex) : (wood[1] as Hex))); }); });
  }
  if (lv === 10) { F.plant(px, 14, FL + 44, 0.95, R.gold, 5); F.block(px, 150, FOOT + 5, 46, 24, 6, OAK, 0); foodCase(px, 154, FOOT - 20, 36, 20, true, true); }
};

/** Giường bệnh nhìn ngang. */
export function bed(p: Px, x: number, b: number, w: number, lv: number, sheet: Hex): void {
  const iron: Ramp = lv < 4 ? R.steelBlue : R.metal; F.shadow(p, x + w / 2, b, w / 2 + 3, 3.4);
  p.part(INK, (q) => { for (const X of [x, x + w - 3]) q.slab(X, b - (X === x ? 34 : 25), 3, X === x ? 32 : 23, 1.4, iron[1] as Hex); if (lv >= 4) for (const X of [x + 1.5, x + w - 1.5]) q.ellipse(X, b - 1.6, 2, 2, 0x4a5560); });
  p.part(INK, (q) => q.slab(x + 1, b - 13, w - 2, 4, 1.6, iron[0] as Hex));
  p.part(INK, (q) => { if (lv >= 7) q.poly([[x + 3, b - 13], [x + w - 3, b - 13], [x + w - 3, b - 19], [x + 26, b - 19], [x + 6, b - 28], [x + 3, b - 24]], 0xfffdf8); else q.slab(x + 3, b - 19, w - 6, 7, 2, sheet); });
  p.part(INK_SOFT, (q) => (lv >= 7 ? q.poly([[x + 6, b - 27], [x + 20, b - 21], [x + 22, b - 25], [x + 9, b - 32]], 0xeaf6fa) : q.slab(x + 5, b - 23.5, 15, 5.6, 2.4, lv === 1 ? 0xe9dfc4 : 0xffffff)));
  p.part(INK, (q) => q.slab(x + w * 0.46, b - 21, w * 0.54 - 4, 9, 2.4, (_, j) => (j < b - 19 ? 0xdff0ee : lv === 1 ? 0xb9c6a8 : 0x9ccfc9)));
  if (lv >= 7) { p.part(INK_SOFT, (q) => { q.slab(x + 24, b - 30, w * 0.4, 1.8, 0.9, 0xe6edf0); q.slab(x + 26, b - 30, 1.6, 12, 0.8, 0xc9d3da); q.slab(x + 22 + w * 0.4, b - 30, 1.6, 12, 0.8, 0xc9d3da); }); }
}
export const yTe: Interior = (px, w, lv, art) => {
  const MED: Ramp = [0xeff6f5, 0xdfeae8, 0xcbdcd9, 0xa3bcb8, 0x7d9894];
  skin(px, w, lv, { dado: R.wallMint, tile: R.floorTeal, gloss: R.floorTeal, wall: MED, fresh: MED, top: { ramp: [0xd9ebe8, 0xc4ddd9, 0xa9c9c4, 0x82a8a2, 0x5f8781], kind: lv === 10 ? 'cement' : 'marble' }, wood: lv >= 10 ? OAK : R.wallMint, slats: lv >= 10 ? [[184, 226]] : [] });
 
  const cross = (x: number, y: number, s: number): void => { px.rect(x + s / 3, y, s / 3, s, 0xd43b34); px.rect(x, y + s / 3, s, s / 3, 0xd43b34); };
  // Tủ thuốc có chữ thập đỏ.
  if (lv === 1) { px.part(INK, (p) => p.slab(116, 58, 30, 26, 2, 0xfffaf0)); cross(125, 65, 12); } else { K.vitrine(px, 188, FOOT, 38, lv >= 7 ? 72 : 58, lv < 4 ? R.woodPale : R.white, 4, (p, X, B, W, _h, r) => { if (r % 2) K.jars(p, X, B, [0xd9864a, 0xfffaf0, 0x8fc97a, 0xe2553f, 0x9ccbee], 6, 7); else K.boxes([0xfffaf0, 0xbfe3f0, 0xf6b3bd])(p, X, B, W, 8, r); }); px.slab(200, FOOT - (lv >= 7 ? 72 : 58) - 9, 14, 9, 1.4, 0xfffdf8, INK_SOFT, 0.6); cross(203.5, FOOT - (lv >= 7 ? 72 : 58) - 8, 7); }
  // Bảng chữ E, thước đo chiều cao, cân.
  if (lv >= 3) {
    px.part(INK_SOFT, (p) => p.slab(118, 38, 22, 38, 1.2, 0xfffdf8)); for (const [r, s] of [5, 4, 3, 2.4, 1.8].entries()) for (let i = 0; i <= Math.min(2, r); i++) { const X = 129 - (Math.min(2, r) + 1) * (s + 0.8) / 2 + i * (s + 1.2), y = 41 + [0, 8, 15, 21, 26][r]!; px.rect(X, y, s * 0.26, s, 0x3a4550); for (const k of [0, 0.38, 0.76]) px.rect(X, y + k * s, s * 0.8, s * 0.24, 0x3a4550); }
    px.part(INK, (p) => { p.slab(150, 60, 4, 66, 1.4, 0xfbe9b0); p.slab(144, FOOT + 1, 18, 5, 1.8, 0x5c6b78); }); for (let y = 63; y < 122; y += 4) px.rect(150.6, y, y % 12 < 4 ? 2.8 : 1.6, 0.8, 0x7a6a50); px.part(INK, (p) => p.slab(146, 82, 12, 3, 1.2, 0xd43b34));
  } else F.poster(px, 156, 44, 22, 28, 'calendar');
  if (lv >= 5) { K.sign(px, art, 162, 34, 38, 11, 'SƠ CỨU', 0xfffdf8, 0xb3261f, 0xd96b6b); K.frame(px, 158, 48, 22, 28, 'chu', R.wood, 1); }
  // Rèm chia giường.
  if (lv >= 4) { px.rect(32, lv >= 8 ? 14 : 44, 82, 1.4, 0x9aa7b2); for (const x of [32, 72, 106]) F.hangCloth(px, x, lv >= 8 ? 15 : 45, x === 72 ? 9 : 8, lv >= 8 ? 104 : 74, [0xcdeae6, 0xb2dcd6, 0x8cc2ba, 0x5f958d, 0x447068], 2); }
  if (lv >= 9) { px.part(INK, (p) => p.slab(164, 84, 15, 16, 2, 0x4fa36a)); F.heart(px, 171.5, 91, 4.4, 0xfffdf8); }
  if (lv >= 5) K.basin(px, 160, FOOT + 5, 24, 1, lv >= 8 ? R.white : R.metal, true);
  air(px, w, lv, art, 172, [72, 190]);
  // Hai giường: giường trong và giường ngoài.
  const sheet: Hex = lv === 1 ? 0xe9dfc4 : 0xfffdf8;
  if (lv >= 4) prop(art, 26, 84, 76, 46, 124, (p) => bed(p, 34, 128, 60, lv, sheet));
  prop(art, 14, 112, 92, 54, 158, (p) => { bed(p, 22, 162, 72, lv, sheet); if (lv >= 7) { p.part(INK_SOFT, (q) => { q.slab(94, 116, 1.8, 44, 0.8, 0xc9d3da); q.slab(90, 115, 10, 1.8, 0.8, 0xc9d3da); q.slab(89, 158, 12, 2, 1, 0x8d97a0); }); p.slab(96.5, 118, 6, 9, 2, 0xd9f0f6, INK_SOFT, 0.6); p.curve([[99, 127], [100, 138], [88, 141]], 0xa9d6ee, 0.6); } });
  if (lv >= 7) { px.part(INK, (p) => { p.curve([[112, 158], [112, 120], [104, 112]], 0xb9c4cb, 1.4); p.slab(107, 156.5, 11, 3, 1.3, 0x8d97a0); p.ellipse(103, 113, 5, 3, 0xfffaf0); }); px.tintPoly([[99, 115], [106, 116], [96, 142], [78, 138]], 0xfff6d0, 0.28); }
  // Bàn cán bộ y tế, người ngồi ở (171, 151).
  desk(art, 122, 156, 36, lv < 4 ? R.woodPale : lv >= 10 ? OAK : R.white, (p, t) => {
    if (lv < 3) { K.jars(p, 125, t - 2, [0xd9564a, 0xfffaf0, 0xc98a4a], 6, 8); p.part(INK_SOFT, (q) => q.ellipse(150, t - 4, 5, 3.4, 0xffffff)); } else { K.openBook(p, 124, t - 1); if (lv < 6) K.jars(p, 141, t - 2, [0xd9564a, 0x8fc97a], 6, 8); }
    if (lv >= 6) K.lcd(p, 138, t - 1, lv >= 10 ? 20 : 17, 12, lv >= 9); if (lv === 10) p.rect(123, t + 2, 34, 1, BRASS);
  }, { h: 21, tall: 26 });
  sideChair(art, 171, 153, -1, lv >= 9 ? 'luoi' : lv >= 5 ? 'xoay' : 'go', lv >= 5 ? R.leafCool : R.wood);
  if (lv >= 3) prop(art, lv >= 7 ? 126 : 98, 150, 26, 42, 184, (p) => p.at(lv >= 7 ? 28 : 0, 0, () => { F.shadow(p, 110, 187, 9, 2.4); p.part(INK, (q) => { q.slab(102, 183, 16, 4.6, 1.8, 0x5c6b78); q.slab(108.6, 164, 2.6, 20, 1, 0xc9d3da); q.ellipse(110, 160, 6, 6, 0xfffdf8); }); p.line(110, 160, 112.6, 157, 0xd43b34, 0.8); }));
  if (lv >= 6) { K.fridge(px, 214, FL + 30, 24, 34, R.white, false); K.bin(px, 200, FL + 24, 0xf6c93b, 12); } else if (lv >= 2) K.bin(px, 204, FL + 22, 0xf6c93b, 12);
  if (lv === 5) px.part(INK, (p) => { p.line(116, FOOT + 4, 121, 78, 0xc9d3da, 1.6); p.line(122, FOOT + 4, 127, 78, 0xc9d3da, 1.6); p.poly([[118, FOOT - 2], [123, FOOT - 2], [127, 82], [122, 82]], 0xf08a64); });
  // Góc tư vấn nhỏ và bình ô-xi.
  if (lv >= 8) { desk(art, 190, 192, 24, lv === 10 ? OAK : R.woodPale, (p, t) => { K.tea(p, 200, t - 1, 0x9cc9c0, 0); }, { h: 14, d: 7, tall: 14 }); for (const [x, d] of [[178, 1], [226, -1]] as const) prop(art, x - 14, 152, 28, 42, 188, (p) => F.armchair(p, d === 1 ? x - 11 : x - 9, 191, d, R.leafCool)); }
  if (lv >= 9) { px.part(INK, (p) => { p.slab(180, FOOT - 24, 8, 28, 3, (i) => (i < 183 ? 0xa9d6ee : 0x5b9fd0)); p.slab(182, FOOT - 29, 4, 5, 1, 0x8d97a0); }); K.purifier(px, 8, FL + 66); }
  if (lv === 10) { K.tv(px, 118, 80, 22, 15, 'chu'); for (const x of [38, 80]) { px.part(INK_SOFT, (p) => p.slab(x, 82, 9, 4, 1.4, BRASS)); px.tintPoly([[x, 86], [x + 9, 86], [x + 14, 104], [x - 5, 104]], 0xffeeb8, 0.3); } }
};
