import { mixHex, type Hex, type Px, type Ramp } from '../px';
import { prop } from '../rooms';
import { F, FOOT, INK, INK_SOFT, K, OAK, PAL_NAVY, R, air, coffee, desk, greens, pick, sideChair, sill, timber, type Interior } from './common';
import { washer } from './dorm';
import { bed } from './service';
import { skin, windowAt } from './skin';

/** Ba khu phục vụ của Ký túc xá: giặt ủi, tạp hóa, phòng trực kiêm y tế đêm. Chỗ người đứng ngồi giữ nguyên. */
const FL = F.FLOOR_LINE, BRASS: Hex = 0xd9ae4e;
const BUTTER: Ramp = [0xfbe9b8, 0xf4d991, 0xe2bd6b, 0xb8924a, 0x8a6b38];
const SOAPS: readonly Hex[] = [0x5b9fd0, 0xf2a3bd, 0x8fc97a, 0xfbd266, 0xb7a3dc];

// --- Giặt ủi ---------------------------------------------------------------------

/** Máy lồng đứng: nắp trên, bảng nút. */
function topLoader(px: Px, x: number, b: number, lit: Hex): void {
  F.block(px, x, b, 25, 30, 7, R.white, 2); px.part(INK_SOFT, (p) => p.slab(x + 1, b - 44, 23, 8, 2, K.lid(0xe6edf0, b - 44), undefined, 1, true)); px.slab(x + 4, b - 41.6, 8, 2.6, 0.8, 0x4a5560); px.ellipse(x + 17, b - 40.4, 1.6, 1.6, 0x8d97a0); px.slab(x + 20, b - 41.4, 1.8, 1.8, 0.9, lit);
  px.slab(x + 4, b - 35.4, 17, 4, 1.4, 0xbfdde6, INK_SOFT, 0.5); px.rect(x + 3, b - 14, 19, 0.7, 0xcfd8dc);
}
function basket(px: Px, x: number, b: number, c: Hex, pile: Hex): void { px.part(INK_SOFT, (p) => p.ellipse(x + 7, b - 9, 6, 3.4, pile)); px.part(INK, (p) => { p.poly([[x, b - 9], [x + 14, b - 9], [x + 12.4, b], [x + 1.6, b]], (i, j) => ((Math.floor(i / 2) + Math.floor(j / 2)) % 2 ? c : mixHex(c, 0xffffff, 0.3))); p.slab(x - 1, b - 10.4, 16, 2.4, 1.2, mixHex(c, 0xffffff, 0.4)); }); }
const bottles = (p: Px, X: number, B: number, W: number, _h: number, r: number): void => { for (let i = 0; 3 + i * 7 < W - 5; i++) { const c = SOAPS[(i * 2 + r) % 5] as Hex, x = X + 2 + i * 7; K.chip(p, x, B - 8, 5, 8, c, 1.4); p.slab(x + 1.4, B - 10, 2.2, 2.4, 0.7, 0xfffdf6); p.rect(x + 1, B - 5, 3, 2, 0xfffdf6); } };
export const giatUi: Interior = (px, w, lv, art) => {
  skin(px, w, lv, { dado: R.wallBlue, tile: R.floorTeal, gloss: R.floorTeal, slats: [[30, 48], [208, 226]] }); windowAt(px, w, lv, 'sky');
  if (lv >= 3 && lv < 8) F.ceramic(px, w, 6, lv >= 4 ? 118 : 60, (c, r) => (lv >= 4 && r === 6 ? 0xb9d9e6 : (c * 3 + r * 5) % 13 === 0 ? 0xd9ebf0 : 0xf3f8f8), 0xc9dde4, 10);
  if (lv >= 8) px.slab(48, 48, 160, FL - 53, 1, F.brickwork(48, 48, 12, 6, lv === 10 ? 0xe6dcc6 : 0xd5dcdc, () => (lv === 10 ? 0xf8f0de : 0xf6f8f6)), undefined, 1, true);
  if (lv >= 8) px.rect(48, 47, 160, 1.2, lv === 10 ? BRASS : 0xb9c4cb);
  const machines = pick(lv, [[1, 0], [3, 2], [4, 4], [10, 5]] as const), step = lv === 10 ? 31 : 32, x0 = lv === 10 ? 50 : machines === 2 ? 60 : 54;
  // Bệ giặt tay, hai vòi nước; từ cấp 4 thu về một bệ nhỏ ở góc.
  if (lv < 3) { F.block(px, 44, FOOT + 6, 92, 24, 10, R.cement, 0); px.slab(48, FOOT - 27, 84, 6, 2, 0x8fa9ad); for (const x of [64, 110]) { px.part(INK_SOFT, (p) => p.curve([[x, FOOT - 26], [x, FOOT - 42], [x + 5, FOOT - 42], [x + 6, FOOT - 36]], 0xb98a4a, 1.6)); px.rect(x + 5.4, FOOT - 35, 1, 8, 0xa9d6ee); } for (let i = 0; i < 6; i++) px.line(80 + i * 3, FOOT - 27, 82 + i * 3, FOOT - 22, 0xd9d2c4, 0.8); K.chip(px, 140, FOOT - 14, 13, 16, 0x5b9fd0, 1.4); px.slab(142, FOOT - 9, 9, 6, 1, 0xfffdf6); px.rect(143, FOOT - 7, 6, 1, 0xe2553f); }
  else if (lv < 6) K.basin(px, 194, FOOT + 4, 28, 1, lv >= 4 ? R.white : R.metal, true);
  if (lv >= 2 && lv < 10) K.rack(px, lv >= 8 ? 186 : 176, lv < 3 ? FOOT : 84, lv < 3 ? 42 : lv >= 8 ? 36 : 40, lv < 3 ? 46 : 28, timber(lv), lv < 3 ? 3 : 2, lv < 3 ? (p, X, B, W, _H, r) => { if (r === 0) bottles(p, X, B, W, 0, r); else for (const [d, c] of [[2, 0xf2a3bd], [21, 0x9ccbee]] as const) basket(p, X + d, B, c as Hex, 0xfffdf6); } : bottles, lv === 10);
  // Dàn máy: lồng đứng, lồng ngang cửa tròn, rồi thêm máy sấy xếp tầng.
  const body: Ramp = lv >= 10 ? PAL_NAVY : lv >= 9 ? R.metal : R.white;
  if (lv >= 8) { const x = x0 - 5, W = machines * step + 5; px.part(INK, (p) => p.slab(x, FOOT - 77, W, 80, 2, lv === 10 ? 0x34557c : OAK[1])); if (lv === 10) px.slab(x + 1, FOOT - 76, W - 2, 78, 1.4, null, BRASS, 1); }
  for (let i = 0; i < machines; i++) {
    const x = x0 + i * step, lit: Hex = i % 3 === 1 ? 0xee6b5b : 0x74b570; if (lv < 5) { topLoader(px, x, FOOT + 3, lit); continue; }
    const h = lv >= 6 ? 34 : 33; washer(px, x, FOOT + 3, 27, h, body, lit); const cy = FOOT + 3 - (h - 6) / 2 - 1.4; if (i % 3 !== 2) art.fixtures.push({ kind: 'spin', x: x + 13.5, y: cy, fixed: true });
    if (lv >= 6) { washer(px, x, FOOT + 3 - h - 4, 27, h - 1, lv >= 10 ? PAL_NAVY : R.white, i % 2 ? 0x74b570 : 0xfbd266); px.ellipse(x + 13.5, FOOT - 1 - h - (h - 7) / 2 - 1.4, 4.6, 4.6, 0xffd9a0); px.ellipse(x + 12, FOOT + 1 - h - (h - 7) / 2 - 1.4, 2.4, 1.8, 0xf2a3bd); if (i % 2 === 0) art.fixtures.push({ kind: 'spin', x: x + 13.5, y: FOOT - 1 - h - (h - 7) / 2 - 1.4, fixed: true }); }
    if (lv >= 9) px.slab(x + 9, FOOT - 73.6, 9, 3, 1.4, i % 3 === 1 ? 0xee6b5b : 0x8fd6a0, INK_SOFT, 0.5);
  }
  // Ống thoát hơi và quạt thông gió lớn.
  if (lv >= 6) { const y = lv >= 8 ? 40 : 45; px.part(INK_SOFT, (p) => { p.slab(x0 + 8, y, 122, 5, 2.4, K.lid(0xc9d3da, y)); p.slab(x0 + 124, 20, 5.4, y - 16, 2, 0xb9c4cb); if (lv < 8) for (let i = 0; i < machines; i++) p.slab(x0 + 11 + i * step, y + 4, 4.6, 8, 1, 0xb9c4cb); }); if (lv < 10) { px.part(INK, (p) => p.slab(112, 13, 25, 25, 3, 0xe6edf0)); px.ellipse(124.5, 25.5, 10, 10, 0x5c6b78); for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.5; px.line(124.5, 25.5, 124.5 + Math.cos(a) * 8, 25.5 + Math.sin(a) * 8, 0xc9d6df, 2.8); } px.ellipse(124.5, 25.5, 2.2, 2.2, 0xfffdf6); } }
  if (lv >= 5) { K.sign(px, art, lv >= 8 ? 82 : 80, lv === 5 ? 34 : lv < 8 ? 18 : 14, 50, 11, 'CÁCH DÙNG MÁY', 0xeaf6fa, 0x2f5d80, 0x8fb6cc); }
  if (lv === 5) K.frame(px, 116, 40, 32, 22, 'chu', R.wood, 2);
  if (lv < 3) K.sign(px, art, 90, 46, 56, 11, 'NHỚ KHÓA VÒI', 0xfffaf0, 0x2f5d80, 0x8fb6cc);
  if (lv >= 9) { px.part(INK, (p) => p.slab(208, 88, 13, 20, 2, 0x3a4550)); px.slab(210, 90, 9, 7, 0.8, 0x8fd6c8); px.slab(210, 99, 9, 5, 1, 0xf7f8fa); px.slab(211, 104.6, 7, 1.2, 0.6, 0x74b570); }
  air(px, w, lv, art, lv >= 6 ? 212 : 160, [72, 190]);
  // Phía trước: chậu quần áo, ghế chờ, bàn gấp đồ, bàn là hơi nước.
  if (lv < 3) { for (const [x, y, c, d] of [[186, 176, 0x5b9fd0, 0xfffdf6], [30, 182, 0xe2553f, 0x9ccbee]] as const) prop(art, x - 3, y - 18, 24, 22, y - 1, (p) => { F.shadow(p, x + 8, y, 11, 2.4); p.part(INK_SOFT, (q) => { q.ellipse(x + 8, y - 8.6, 7, 3.6, d); q.ellipse(x + 11, y - 9, 3.6, 2.6, 0xf2a3bd); }); p.part(INK, (q) => { q.poly([[x - 1, y - 8], [x + 17, y - 8], [x + 14.6, y], [x + 1.4, y]], c); q.slab(x - 2, y - 9.4, 20, 2.6, 1.3, mixHex(c, 0xffffff, 0.4)); }); }); }
  if (lv >= 5) prop(art, 176, 142, 56, 40, 176, (p) => { const c: Ramp = lv >= 8 ? [0xb7d9cf, 0x93c2b5, 0x74a597, 0x567f74, 0x3f5f57] : R.blue; F.shadow(p, 204, 178, 25, 3); p.part(INK, (q) => { for (const d of [0, 40]) q.slab(182 + d, 166, 3, 13, 1, 0x8d97a0); }); for (let i = 0; i < 3; i++) p.part(INK, (q) => { q.slab(180 + i * 16, 148, 14.6, 13, 3, K.lid(c[0] as Hex, 148), undefined, 1, true); q.slab(179.6 + i * 16, 162, 15.6, 5, 2, K.lid(c[1] as Hex, 162), undefined, 1, true); }); });
  if (lv >= 7) desk(art, 26, 184, 50, lv === 10 ? R.white : lv >= 8 ? OAK : R.woodPale, (p, t) => { for (const [d, c] of [[3, 0x9ccbee], [15, 0xfffdf6], [27, 0xf9c3cd]] as const) for (let k = 0; k < 3; k++) K.chip(p, 26 + d, t - 4 - k * 3, 10, 3.4, k === 1 ? 0xfffdf6 : c, 1.2); if (lv === 10) { p.rect(27, t + 2, 48, 1, BRASS); p.rect(28, t + 12, 46, 1.4, 0xfff1c4); } }, { solid: lv === 10, h: 22, d: 9 });
  if (lv >= 7) for (const [i, c] of [0xe2553f, 0x5b9fd0, 0xf6cf6b].entries()) prop(art, 8 - i, 146 + i * 14, 18, 16, 158 + i * 14, (p) => basket(p, 9 - i * 1.4, 160 + i * 14, c as Hex, [0xf2a3bd, 0x9ccbee, 0xfffdf6][i] as Hex));
  if (lv >= 8) { prop(art, 208, 150, 44, 44, 191, (p) => { p.part(INK, (q) => { q.line(218, 172, 236, 192, 0x8d97a0, 1.6); q.line(238, 172, 220, 192, 0x8d97a0, 1.6); q.poly([[212, 170], [240, 170], [247, 172.6], [240, 175], [212, 175]], lv === 10 ? 0xdcc09a : 0x9cc9c0); }); p.part(INK, (q) => q.poly([[222, 169.6], [234, 169.6], [231, 163], [224, 163]], 0x5b9fd0)); p.slab(224, 160, 7, 2.4, 1.2, 0x3a4550); }); K.steam(art, 230, 158); }
  if (lv >= 4 && lv < 8) sill(px, w, 2); if (lv === 10) { F.plant(px, 236, FL + 26, 0.8, R.gold, 5); K.purifier(px, 6, FL + 26); } else greens(px, w, lv, 8, false);
};

// --- Tạp hóa ---------------------------------------------------------------------

/** Hàng bày trên kệ: mì gói, bánh kẹo, hộp sữa, chai nước, đồ dùng học tập. */
const goods = (p: Px, X: number, B: number, W: number, H: number, r: number): void => {
  const kind = r % 4, step = [8, 6, 6.4, 7][kind] as number, tone: readonly Hex[] = [[0xe2553f, 0xf08a54, 0xfbd266], [0xf2a3bd, 0x8fc97a, 0x5b9fd0], [0x9ccbee, 0xfffdf6, 0xf6b3bd], [0x3d7eb8, 0xfbd266, 0x5f9a6a]][kind] as Hex[];
  for (let i = 0; 1 + (i + 1) * step < W; i++) { const x = X + 1.5 + i * step, c = tone[(i + r) % 3] as Hex, h = Math.min(H - 2, kind === 1 ? 7 : 8.6); p.part(INK_SOFT, (q) => q.slab(x, B - h, step - 1.2, h, kind === 2 ? 0.8 : 1.6, K.lid(c, B - h))); if (kind === 0) p.ellipse(x + 3.3, B - h / 2, 1.9, 1.6, 0xffe9a8); else if (kind === 3) p.rect(x + 1, B - h + 2, step - 3.4, 1.6, 0xfffdf6); else p.slab(x + 1.2, B - h / 2 - 1, step - 3.8, 2, 0.8, kind === 2 ? 0x3d7eb8 : 0xfffaf0); }
};
export const tapHoa: Interior = (px, w, lv, art) => {
  skin(px, w, lv, { dado: BUTTER, tile: R.floorTan, gloss: R.floorGrey, slats: [[30, 40], [196, 226]] });
  if (lv >= 6) { windowAt(px, w, lv, 'tree'); K.sideDoor(px, w, lv === 10 ? R.gold : lv >= 8 ? OAK : R.metal, true); } else windowAt(px, w, lv);
  // Kệ hàng sau quầy.
  const top = pick(lv, [[1, 0], [2, 44], [4, 62], [8, 76]] as const), wood = timber(lv);
  if (lv === 1) { px.part(INK, (p) => { for (const y of [66, 88]) p.slab(40, y, 78, 3, 1.4, R.woodDark[1]); }); goods(px, 42, 66, 74, 14, 0); K.jars(px, 44, 88, [0xe2553f, 0xfbd266, 0x8fc97a, 0xf2a3bd, 0x9ccbee], 9, 9); }
  else { K.rack(px, 38, FOOT, 62, top, wood, lv >= 8 ? 5 : lv >= 4 ? 4 : 3, goods, lv >= 8); K.rack(px, 102, FOOT, 52, top, wood, lv >= 8 ? 5 : lv >= 4 ? 4 : 3, (p, X, B, W, H, r) => goods(p, X, B, W, H, r + 1), lv >= 8); if (lv === 10) px.rect(38, FOOT - top - 1.6, 116, 1.2, BRASS); }
  // Bảng giá viết tay, hộp đèn.
  if (lv >= 2 && lv < 8) { K.board(px, 108, 28, 42, 24, 'den'); K.notes(px, 112, 33, 20, 3, 0xf1f7ee, 2, 6); for (let i = 0; i < 3; i++) px.slab(136, 32 + i * 6, 9, 1.8, 0.8, 0xfbd98a); }
  if (lv >= 8) { px.part(INK, (p) => p.slab(44, 28, 106, 15, 3, lv === 10 ? 0x34557c : OAK[1])); K.sign(px, art, 97, 30, 98, 11, 'TẠP HÓA NỘI TRÚ', 0xfff3d0, 0x8a4a2f, lv === 10 ? BRASS : OAK[2]); px.tintPoly([[50, 43], [144, 43], [154, 56], [40, 56]], 0xffeeb8, 0.3); }
  // Đồ mát: thùng đá, tủ nhỏ, tủ hai cánh, tủ nhiều tầng.
  if (lv <= 2) { px.part(INK, (p) => { p.slab(168, FOOT - 18, 34, 22, 3, (_, j) => (j < FOOT - 7 ? 0x5b9fd0 : 0x4a88b8)); p.slab(167, FOOT - 23, 36, 6, 2.2, 0xfffaf0); }); px.slab(176, FOOT - 11, 18, 6, 1.4, 0xfffaf0); }
  else if (lv < 6) K.fridge(px, 172, FOOT, 27, 56, R.red); else if (lv < 10) K.fridge(px, 162, FOOT, 46, 78, lv >= 9 ? R.navy : R.red);
  else { px.part(INK, (p) => p.poly([[158, FOOT + 4], [158, 50], [164, 46], [218, 46], [218, FOOT + 4]], PAL_NAVY[0])); px.slab(161, 49, 54, 3, 1.4, 0xfff1c4); for (let r = 0; r < 4; r++) { const B = 70 + r * 15; px.rect(161, B - 14, 54, 14, 0xe4f1f4); goods(px, 161, B, 54, 13, r + 2); px.rect(161, B, 54, 1.4, r % 2 ? 0xd5dde4 : BRASS); } }
  if (lv >= 8 && lv < 10) { K.chip(px, 209, 82, 20, 13, 0x3a4550, 2); px.slab(211, 84, 12, 9, 1, 0x8fb6cc); px.slab(225, 85, 2, 2, 1, 0x74b570); px.part(INK_SOFT, (p) => p.slab(207, 95, 24, 2.4, 1, OAK[1])); }
  if (lv === 1) for (const [x, y] of [[126, FOOT], [140, FOOT + 2], [132, FOOT - 13]] as const) { K.chip(px, x, y - 13, 15, 13, 0xd9ae78, 1.4); px.slab(x + 3, y - 9, 9, 5, 1, 0xe2553f); }
  air(px, w, lv, art, 212, [70, 196]); if (lv >= 9) { px.part(INK_SOFT, (p) => p.slab(70, 4, 58, 5, 1.6, 0xffffff)); px.rect(72, 6, 54, 2, 0xfff6d0); }
  // Quầy tính tiền: người bán đứng sau ở (96, 142), khách đứng trước.
  const cw = pick(lv, [[1, 58], [3, 78], [7, 90]] as const), X = 97 - cw / 2, face = pick<Ramp>(lv, [[1, R.woodDark], [2, R.wood], [3, R.woodPale], [6, R.white], [8, OAK]]);
  desk(art, X, 172, cw, face, (p, t) => {
    if (lv >= 6 && lv < 8) for (let x = X + 3; x < X + cw - 8; x += 11) p.slab(x, t + 5, 9, 14, 1.6, 0xfbd98a, 0xe0a84a, 0.5);
    if (lv >= 8) for (let x = X + 3; x < X + cw - 4; x += 5) p.rect(x, t + 5, 1.4, 17, lv === 10 ? BRASS : OAK[2]);
    if (lv === 10) p.rect(X + 1, t + 2, cw - 2, 1.2, BRASS);
    K.jars(p, X + 3, t - 1, [0xe2553f, 0xfbd266, 0x8fc97a], 7, 9);
    if (lv < 3) { K.pile(p, X + 28, t - 1, 3, [0x7fb2dc, 0xf6b3bd, 0xfbd266], 12); K.chip(p, X + 44, t - 5, 9, 5, 0xbfe3c4, 1.4); return; }
    if (lv < 7) { K.chip(p, X + 28, t - 6, 15, 6, 0xf6e6c8, 1.4); p.rect(X + 30, t - 4.4, 11, 1, 0x8a7a6a); K.pile(p, X + 48, t - 1, 3, [0x7fb2dc, 0xf6b3bd], 12); }
    else { K.lcd(p, X + 26, t - 1, 17, 11, lv >= 9); K.chip(p, X + 47, t - 5, 13, 5, 0x5c6b78, 1.2); p.part(INK, (q) => { q.slab(X + 66, t - 8, 2, 8, 0.8, 0x5c6b78); q.slab(X + 63, t - 12, 8, 5, 1.6, 0x3a4550); }); p.rect(X + 64.4, t - 7, 5, 0.7, 0xee6b5b); }
    if (lv >= 9) { p.part(INK, (q) => q.slab(X + 75, t - 15, 11, 14, 1.4, 0x3a4550)); p.slab(X + 76.6, t - 13.4, 7.8, 7.8, 0.6, 0xffffff); for (const [a, b] of [[0.6, 0.6], [4.6, 0.6], [2.6, 2.8], [5.4, 4.8], [0.6, 4.8]] as const) p.rect(X + 77 + a, t - 13 + b, 1.6, 1.6, 0x2f3a44); p.rect(X + 77, t - 4, 7, 1, 0x74b570); }
  }, { solid: true, h: 27, d: 9, tall: 30, baseline: 171 });
  // Kệ lối đi, bàn ăn mì ly, tủ bánh, tủ kem.
  if (lv >= 7) prop(art, 4, 128, 40, 58, 180, (p) => { p.part(INK, (q) => q.poly([[8, 182], [8, 142], [14, 136], [38, 136], [38, 182]], wood[1] as Hex)); for (let r = 0; r < 3; r++) { p.rect(11, 141 + r * 13, 25, 11, wood[3] as Hex); goods(p, 11, 152 + r * 13, 25, 11, r + 1); p.rect(10, 152 + r * 13, 27, 1.6, lv === 10 ? BRASS : (wood[0] as Hex)); } });
  if (lv >= 5) {
    const bar = lv >= 9; prop(art, 206, 118, 46, 56, 168, (p) => {
      if (bar) { p.part(INK, (q) => { q.poly([[214, 140], [226, 140], [250, 170], [238, 170]], OAK[0]); q.slab(240, 170, 3, 0.5, 0.2, OAK[2]); }); for (const [x, y] of [[222, 160], [234, 172]] as const) p.part(INK, (q) => { q.slab(x - 11, y - 22, 11, 4, 1.8, lv === 10 ? BRASS : R.red[1]); q.line(x - 9, y - 18, x - 11, y, 0x5c6b78, 1.3); q.line(x - 2, y - 18, x, y, 0x5c6b78, 1.3); }); }
      else { F.table(p, 212, 170, 30, 19, 10, wood, 0); for (const [x, c] of [[216, 0xe2553f], [226, 0xf08a54]] as const) { p.part(INK_SOFT, (q) => q.poly([[x, 143], [x + 8, 143], [x + 6.6, 151], [x + 1.4, 151]], c)); p.rect(x + 1.6, 146, 5, 1.4, 0xfffaf0); } }
      p.part(INK, (q) => q.slab(bar ? 216 : 234, bar ? 124 : 132, 9, 16, 3, (i) => (i < (bar ? 219 : 237) ? 0xffffff : 0xd5dde4), undefined, 1, true)); p.slab(bar ? 218 : 236, bar ? 133 : 141, 4, 2, 1, 0xee6b5b);
    }); K.steam(art, bar ? 220 : 238, bar ? 122 : 130); K.bin(px, 210, FOOT + 6, 0x5f9a6a, 11);
  }
  if (lv === 8 || lv === 9) prop(art, 128, 136, 50, 40, 160, (p) => { p.part(INK, (q) => { q.slab(152, 142, 30, 21, 3, (_, j) => (j < 152 ? 0xffffff : 0x9ccbee), undefined, 1, true); q.slab(151, 138, 32, 6, 2, 0xdff2f7); }); F.star(p, 167, 154, 3.4, 0xffffff); });
  if (lv === 10) { coffee(px, 142, FOOT - 2); }
  if (lv === 4 || lv === 5) sill(px, w, 2); greens(px, w, lv, 9, false);
};

// --- Phòng trực và y tế đêm --------------------------------------------------------

/** Bảng chìa khóa treo tường, từ cấp 3 có số phòng. */
function keys(px: Px, x: number, y: number, w: number, h: number, lv: number): void {
  px.part(INK, (p) => p.slab(x, y, w, h, 2.4, lv >= 8 ? OAK[1] : lv >= 3 ? R.woodPale[1] : R.wood[2])); px.slab(x + 2, y + 2, w - 4, h - 4, 1.4, lv >= 3 ? 0xfdf3d9 : 0xd9b88a);
  for (let r = 0; r < 2; r++) for (let i = 0; i * 7 < w - 9; i++) { const X = x + 5 + i * 7, Y = y + 5 + r * ((h - 6) / 2); if (lv >= 3) px.slab(X - 1.6, Y - 1.4, 5, 2.6, 0.6, r ? 0xf2a3bd : 0x9ccbee); if ((i * 3 + r) % 5 === 0) continue; px.ring(X + 0.8, Y + 3, 1.3, 1.3, 0.6, 0xc99a3c); px.rect(X + 0.4, Y + 4, 0.9, 4, 0xc99a3c); px.rect(X + 1.2, Y + 6.4, 1, 0.8, 0xc99a3c); }
  if (lv === 10) px.slab(x + 1, y + 1, w - 2, h - 2, 1.8, null, BRASS, 0.8);
}
const cross = (px: Px, x: number, y: number, s: number): void => { px.rect(x + s / 3, y, s / 3, s, 0xd43b34); px.rect(x, y + s / 3, s, s / 3, 0xd43b34); };
export const phongTruc: Interior = (px, w, lv, art) => {
  skin(px, w, lv, { dado: R.wallMint, tile: R.floorTeal, gloss: R.floorTeal, slats: [[30, 122]] }); windowAt(px, w, lv, 'tree', lv >= 4 && lv < 8 ? R.steelBlue : undefined);
  // Nửa trái: trực quản nhiệm.
  keys(px, 36, 38, 44, 28, lv);
  if (lv >= 2) { K.clock(px, 92, 46, 7); px.slab(86, 56, 12, 4, 1, 0x3a4550); for (const [x, c] of [[87.4, 0xff7a5a], [89.6, 0xff7a5a], [93, 0xff7a5a], [95.2, 0xff7a5a]] as const) px.rect(x, 57, 1.4, 2, c); }
  if (lv >= 3 && lv < 8) K.frame(px, 102, 40, 18, 24, 'chu', R.wood, 1);
  if (lv >= 2) { const g = lv >= 8; px.part(INK, (p) => p.slab(36, 72, g ? 74 : 40, g ? 34 : 26, 2, lv === 10 ? BRASS : g ? OAK[1] : lv >= 4 ? 0xe6edf0 : R.wood[1])); F.pane(px, 38, 74, g ? 70 : 36, g ? 30 : 22); px.rect(38, g ? 98 : 90, g ? 70 : 36, 4, 0x8fb872); px.rect(g ? 60 : 48, g ? 88 : 82, 3, 12, 0xd9b45c); px.rect(g ? 84 : 66, g ? 88 : 82, 3, 12, 0xd9b45c); if (g) px.rect(72, 74, 1.6, 30, OAK[2]); px.part(INK_SOFT, (p) => p.slab(34, g ? 105 : 97, g ? 78 : 44, 3, 1.2, lv >= 8 ? OAK[0] : R.wood[0])); }
  if (lv >= 5) { K.sign(px, art, 78, 16, 90, 12, 'TRỰC QUẢN NHIỆM 24/24', 0xfff3d0, 0x9c3440, lv === 10 ? BRASS : 0xd96b6b); px.tintPoly([[36, 28], [120, 28], [126, 36], [30, 36]], 0xffeeb8, 0.35); K.extinguisher(px, 124, FOOT + 3); }
  if (lv >= 6) K.fridge(px, 38, FOOT + 3, 21, 26, R.white, false); else if (lv >= 3) F.locker(px, 38, FOOT, 34, 24, R.steelBlue);
  if (lv >= 9) { px.part(INK, (p) => p.slab(100, 38, 26, 30, 2, 0x27303a)); for (let r = 0; r < 4; r++) { px.rect(103, 42 + r * 6, 6, 2, 0xffb36b); for (let i = 0; i < 4; i++) px.slab(111 + i * 3.4, 42 + r * 6, 2.2, 2.2, 1.1, (i + r) % 5 === 0 ? 0xee6b5b : 0x8fd6a0); } if (lv === 10) px.slab(101, 39, 24, 28, 1.4, null, BRASS, 0.7); }
  if (lv >= 8) { px.part(INK, (p) => p.slab(114, 84, 11, 18, 2, 0x3a4550)); px.slab(116, 86, 7, 6, 0.8, 0x8fd6c8); px.slab(116, 95, 7, 4, 1, 0xfffaf0); }
  // Nửa phải: góc y tế đêm, tách bằng rèm xanh nhạt.
  if (lv === 1) { px.part(INK, (p) => p.slab(150, 58, 26, 22, 2, 0xfffaf0)); cross(px, 157.4, 63, 11); } else { K.vitrine(px, 146, 86, 38, 38, lv >= 8 ? OAK : R.white, 2, (p, X, B, W, _H, r) => { if (r) K.jars(p, X, B, [0xd9864a, 0xfffaf0, 0x8fc97a, 0xe2553f], 6, 7); else K.boxes([0xfffaf0, 0xbfe3f0, 0xf6b3bd])(p, X, B, W, 8, r); }, lv === 10); px.slab(157, 38, 16, 9, 1.4, 0xfffdf8, INK_SOFT, 0.6); cross(px, 161, 39, 7); }
  if (lv >= 4) { px.rect(136, lv >= 6 ? 15 : 30, 92, 1.4, lv === 10 ? BRASS : 0x9aa7b2); F.hangCloth(px, 131, lv >= 6 ? 16 : 31, 12, FOOT + 4 - (lv >= 6 ? 16 : 31), [0xd9eef2, 0xc0e0e8, 0x9ccbd6, 0x6f9fac, 0x527a86], 3); }
  if (lv >= 5) { px.part(INK, (p) => { p.line(192, FOOT + 3, 192, 66, 0xc9d3da, 1.6); p.line(202, FOOT + 3, 202, 66, 0xc9d3da, 1.6); p.slab(190.6, 70, 13, FOOT - 74, 3, 0xf08a64); }); for (const y of [80, 100]) px.rect(191.6, y, 11, 2, 0x5c6b78); }
  if (lv >= 7) { px.part(INK, (p) => p.slab(208, 58, 16, 12, 2, 0xe6edf0)); px.slab(210, 60, 9, 6, 0.8, 0x8fd6c8); px.curve([[212, 70], [210, 78], [215, 82]], 0x5c6b78, 1); px.part(INK, (p) => p.slab(212, 80, 8, 6, 2, 0x5b7a9a)); }
  if (lv >= 9) { px.part(INK, (p) => p.slab(208, 38, 16, 16, 2, 0x4fa36a)); F.heart(px, 216, 45, 4.4, 0xfffdf8); px.part(INK, (p) => { p.slab(209, FOOT - 24, 8, 28, 3, (i) => (i < 212 ? 0xa9d6ee : 0x5b9fd0)); p.slab(211, FOOT - 29, 4, 5, 1, 0x8d97a0); }); }
  if (lv >= 6 && lv < 9) { const mx = lv === 8 ? 100 : 84, my = lv === 8 ? 40 : FOOT - 38; px.part(INK, (p) => p.slab(mx, my, 30, 21, 1.6, 0x3a4550)); for (let i = 0; i < 4; i++) { const x = mx + 2 + (i % 2) * 13.4, y = my + 2 + Math.floor(i / 2) * 8.8; if (lv < 8) { px.rect(x, y, 12.4, 7.8, 0x9fcbdb); px.rect(x, y + 5, 12.4, 2.8, 0x8fb872); px.rect(x + 3 + i * 2, y + 2, 1.6, 4, 0x4a5560); } else px.rect(x, y, 12.4, 7.8, [0x9fcbdb, 0xb9dfe9, 0x8fb6cc, 0xc4e6f0][i] as Hex); } px.slab(mx + 26, my + 19, 1.6, 1.6, 0.8, 0xee6b5b); }
  air(px, w, lv, art, lv >= 4 ? 184 : 196, [84, 190]);
  // Giường y tế, em cần chăm sóc ngồi ở (180, 176).
  prop(art, 138, 122, 92, 60, 172, (p) => { bed(p, 146, 178, 74, lv < 4 ? Math.min(lv, 3) : lv, lv === 1 ? 0xe9dfc4 : 0xfffdf8); });
  if (lv >= 7) prop(art, 222, 118, 30, 62, 171, (p) => { p.part(INK, (q) => { q.line(240, 178, 240, 136, 0xb9c4cb, 1.6); q.line(240, 136, 230, 128, 0xb9c4cb, 1.6); q.slab(234, 177, 12, 2.4, 1.2, 0x8d97a0); q.ellipse(228, 129, 5, 3, lv === 10 ? BRASS : 0xfffaf0); }); });
  if (lv >= 7) px.tintPoly([[224, 132], [232, 133], [214, 160], [180, 156]], 0xfff6d0, 0.28);
  if (lv >= 4) prop(art, 118, 140, 28, 48, 184, (p) => { F.block(p, 122, 186, 18, 19, 5, lv >= 8 ? OAK : R.woodPale, 2); K.thermos(p, 128, 162); K.chip(p, 134, 157, 5, 5, 0xf6cf6b); }); if (lv >= 4) K.steam(art, 136, 154);
  // Bàn trực đặt trước mặt quản nhiệm (72, 190): sổ điểm danh, đèn pin, bộ đàm, máy tính.
  if (lv >= 5) sideChair(art, 40, 170, 1, lv >= 9 ? 'luoi' : 'xoay', R.leafCool);
  desk(art, 34, 195, 74, lv === 10 ? R.stone : lv >= 8 ? OAK : lv >= 4 ? R.woodPale : lv >= 2 ? R.wood : R.woodDark, (p, t) => {
    if (lv >= 8) for (let x = 38; x < 104; x += 5) p.rect(x, t + 5, 1.4, 11, lv === 10 ? BRASS : OAK[2]); if (lv === 10) p.rect(35, t + 2, 72, 1.1, BRASS);
    K.openBook(p, 40, t); p.part(INK_SOFT, (q) => { q.slab(88, t - 4, 10, 3.4, 1.4, 0x4a5560); q.slab(96, t - 4.8, 4.6, 5, 1.4, 0xf6cf6b); });
    if (lv >= 4) K.lcd(p, 84, t - 5, 18, 12, lv >= 9); if (lv >= 5) { p.part(INK, (q) => { q.slab(58, t - 8, 5, 8, 1.4, 0x3a4550); q.slab(61, t - 13, 1.4, 6, 0.6, 0x3a4550); }); p.rect(59.4, t - 6, 2.2, 1.6, 0x8fd6a0); } else K.chip(p, 60, t - 5, 6, 5, 0xe2553f, 1.4);
  }, { solid: true, h: 18, d: 8, tall: 22, baseline: 194 });
  if (lv >= 5) K.camera(px, 28, 20); if (lv === 10) { px.tintEllipse(182, 40, 40, 18, 0xffe2a0, 0.25); K.purifier(px, 240, FL + 24); }
  if (lv >= 4 && lv < 8) sill(px, w, 1); greens(px, w, lv, 8, false);
};
