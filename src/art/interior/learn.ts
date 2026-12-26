import { hash2, mixHex, roundCorners, type Hex, type Px, type Ramp } from '../px';
import { prop } from '../rooms';
import { F, FOOT, INK, INK_SOFT, K, OAK, PAL_NAVY, R, air, desk, divider, greens, pick, sill, timber, type Interior } from './common';
import { skin, windowAt } from './skin';

const FL = F.FLOOR_LINE, BRASS: Hex = 0xd9ae4e;
/** Mặt bàn thí nghiệm xám than chịu nhiệt. */
const COAL: Ramp = [0x59626f, 0x3d4452, 0x323845, 0x262b36, 0x1c2029];
const flask = (p: Px, x: number, b: number, c: Hex, big = 1): void => p.part(INK_SOFT, (q) => { q.poly([[x - 1.2, b - 10 * big], [x + 1.4, b - 10 * big], [x + 1.4, b - 6 * big], [x + 4.4 * big, b], [x - 4.2 * big, b], [x - 1.2, b - 6 * big]], (_, j) => (j > b - 4.4 * big ? c : 0xe6f4f7)); });
const beaker = (p: Px, x: number, b: number, c: Hex, h = 9): void => { p.part(INK_SOFT, (q) => q.slab(x, b - h, 6.4, h, 1.2, (_, j) => (j > b - h * 0.6 ? c : 0xe6f4f7), undefined, 1, true)); for (let k = 0; k < 2; k++) p.rect(x + 3.6, b - h + 3 + k * 2, 2, 0.6, 0xffffff); };
const tubes = (p: Px, x: number, b: number, n = 4): void => { p.part(INK_SOFT, (q) => q.slab(x, b - 6, n * 4 + 3, 6, 1, R.woodPale[1] as Hex)); for (let i = 0; i < n; i++) { const c = ([0xf2a3bd, 0x9ccbee, 0xfbe08a, 0xa9dcb0] as Hex[])[i % 4] as Hex; p.part(INK_SOFT, (q) => q.slab(x + 2 + i * 4, b - 11, 2.6, 9, 1.2, (_, j) => (j > b - 7 ? c : 0xeef8fa), undefined, 1, true)); } };
const microscope = (p: Px, x: number, b: number): void => { p.part(INK, (q) => { q.slab(x, b - 2.6, 11, 2.6, 1, 0x4a5560); q.curve([[x + 9, b - 2], [x + 10, b - 9], [x + 6.6, b - 14]], 0xe6edf0, 2); q.poly([[x + 2, b - 6], [x + 5, b - 5], [x + 8.6, b - 17], [x + 5.6, b - 18]], 0x5c6b78); q.slab(x + 1, b - 5, 7, 1.6, 0.8, 0x9aa7b2); }); };
const burner = (p: Px, x: number, b: number): void => { p.part(INK_SOFT, (q) => { q.poly([[x - 4, b], [x + 4, b], [x + 2, b - 5], [x - 2, b - 5]], 0x9ccbee); q.slab(x - 1.4, b - 7, 2.8, 2.4, 0.8, 0xe6edf0); }); p.poly([[x - 1.8, b - 7], [x, b - 13], [x + 1.8, b - 7]], 0xf6a93b); p.poly([[x - 0.9, b - 7], [x, b - 10], [x + 0.9, b - 7]], 0xfff0a8); };
const bulbKit = (p: Px, x: number, b: number): void => { p.slab(x, b - 3, 14, 3, 1, 0xf6e6c8, INK_SOFT, 0.6); p.curve([[x + 2, b - 3], [x + 4, b - 8], [x + 8, b - 7], [x + 12, b - 3]], 0xd43b34, 0.8); p.ellipse(x + 11, b - 6, 2, 2.4, 0xfff0a8, INK_SOFT); };
/** Bảng tuần hoàn. */
export function periodic(px: Px, x: number, y: number, w: number, h: number, rim: Ramp = R.wood): void { px.part(INK, (p) => p.slab(x, y, w, h, 1.6, rim[1] as Hex)); px.slab(x + 1.8, y + 1.8, w - 3.6, h - 3.6, 0.8, 0xfffdf6); const dx = (w - 6) / 18, dy = (h - 6) / 7; for (let r = 0; r < 7; r++) for (let c = 0; c < 18; c++) { if ((r === 0 && c > 0 && c < 17) || (r < 3 && c > 1 && c < 12)) continue; px.rect(x + 3 + c * dx, y + 3 + r * dy, dx - 0.6, dy - 0.8, ([0xf6b3bd, 0xfbe08a, 0xbfe3f0, 0xcfe8a8, 0xd9c7ea] as Hex[])[c < 2 ? 0 : c < 12 ? 1 : c < 16 ? 2 : c < 17 ? 3 : 4] as Hex); } }
/** Máy in 3D để bàn có khung sáng. */
export function printer3d(p: Px, x: number, b: number, w = 22, h = 26, glow = true): void { p.part(INK, (q) => q.slab(x, b - h, w, h, 1.8, PAL_NAVY[0])); p.slab(x + 2.6, b - h + 3, w - 5.2, h - 7, 0.8, glow ? 0xfff0c4 : 0xdceff3); p.rect(x + 2.6, b - h + 7, w - 5.2, 1.2, 0x8d97a0); p.part(INK_SOFT, (q) => q.poly([[x + w / 2 - 2, b - h + 7], [x + w / 2 + 2, b - h + 7], [x + w / 2, b - h + 12]], 0xd43b34)); p.poly([[x + w / 2 - 4.6, b - 4.4], [x + w / 2 + 4.6, b - 4.4], [x + w / 2 + 2.6, b - 10], [x + w / 2 - 2.6, b - 10]], 0x5fb3ac); p.slab(x + w - 5, b - 3, 2, 1.4, 0.6, 0x7fe08e); }
/** Rô-bốt nhỏ bốn bánh. */
export function rover(p: Px, x: number, b: number, c: Hex = 0x5b8fc4): void { F.shadow(p, x + 9, b, 11, 2.4); p.part(INK, (q) => { for (const u of [3.5, 14.5]) q.ellipse(x + u, b - 3, 3, 3, 0x4a4550); q.slab(x, b - 11, 18, 7, 2, c); q.slab(x + 4, b - 16, 9, 6, 1.6, 0xe6edf0); q.slab(x + 8, b - 21, 1.4, 5, 0.7, 0x8d97a0); }); p.slab(x + 6, b - 14, 2, 2, 1, 0x7fe08e); p.slab(x + 9.6, b - 14, 2, 2, 1, 0x7fe08e); p.slab(x + 7.6, b - 22.4, 2.2, 2.2, 1, 0xd43b34); }
/** Màn chiếu kéo xuống giữa tường. */
export function slideScreen(px: Px, x: number, y: number, w: number, h: number): void { px.part(INK, (p) => { p.slab(x, y, w, h, 1.4, 0xfffdf8); p.slab(x - 2, y - 2, w + 4, 5, 2, R.metal[1]); }); px.slab(x + 3, y + 5, w - 6, h - 8, 1, (a, b) => F.wash([0xd3f1f9, 0xa9ddee], (b - y) / h, a, b), undefined, 1, true); K.bar(px, x + 7, y + 8, w * 0.42, 2, 0x4a78a8); for (let i = 0; i < 3; i++) K.bar(px, x + 7, y + 13 + i * 4, w * (0.34 - i * 0.05), 1.4, 0x7ea6cc); for (let i = 0; i < 4; i++) px.rect(x + w * 0.62 + i * 6, y + h - 6 - i * 4, 4, 2 + i * 4, i % 2 ? 0xfbcf5f : 0xf5907a); }

export const tinHoc: Interior = (px, w, lv, art) => {
  skin(px, w, lv, { dado: R.steelBlue, tile: R.floorGrey, gloss: R.floorGrey, wall: lv >= 4 ? R.wallCream : undefined, slats: [[96, 112], [272, 288]] });
  windowAt(px, w, lv, 'sky', lv >= 8 ? undefined : R.blue); if (lv === 3) F.drape(px, w, 'right', 0.02, 0.4, 19, 84, R.wallBlue); K.sideDoor(px, w, pick<Ramp>(lv, [[1, R.woodDark], [3, R.green], [6, R.woodPale], [8, OAK]]));
  // Tường: bảng trắng nhỏ, bảng lớn, màn chiếu, màn tương tác.
  if (lv === 1) { K.board(px, 146, 44, 70, 32, 'den'); K.notes(px, 151, 50, 44, 4, 0xe6ebe4, 3, 6); } else if (lv < 4) { K.board(px, 156, 42, 62, 32, 'trang'); K.notes(px, 161, 47, 42, 4, 0x3d7eb8, 3, 6); }
  else if (lv < 9) { K.board(px, 118, 38, 148, 42, lv < 6 ? 'xanh' : 'trang'); K.notes(px, 126, 45, 60, 5, lv < 6 ? 0xf1f7ee : 0x3d7eb8, 3, 7); if (lv >= 7) slideScreen(px, 186, 34, 72, 42); } else { K.board(px, 118, 36, 148, 46, 'cam_ung'); K.bar(px, 126, 43, 50, 2.4, 0x3d7eb8); for (let i = 0; i < 4; i++) { K.bar(px, 126 + (i % 2) * 6, 51 + i * 6, 44 - i * 4, 1.8, [0xd96b6b, 0x5f9a6a, 0xe0a63a, 0x7a6bb0][i] as Hex); } K.chip(px, 206, 46, 22, 14, 0xffffff, 1.6); K.chip(px, 234, 62, 22, 12, 0xfbe08a, 1.6); px.line(228, 56, 236, 63, 0x5c6b78, 0.8); }
  if (lv >= 2) K.clock(px, 100, 48, 7); if (lv >= 3) K.frame(px, 64, 40, 24, 30, 'chu', R.wood, 2); if (lv === 10) { K.sign(px, art, 192, 30, 92, 9, 'CHÀO MỪNG ĐẾN VỚI GIỜ TIN HỌC', 0x27303a, 0x7dffa0, 0x3a4550); }
  // Dây điện lộ, nẹp giấu dây.
  if (lv === 1) for (const [a, b] of [[60, 140], [250, 330]] as const) px.curve([[a, 118], [a + 20, 124], [(a + b) / 2, 120], [b - 14, 127], [b, 119]], 0x4a4550, 0.9); else if (lv < 8) { px.slab(30, 112, w - 60, 3, 1, 0xf0f3f5, 0xb9c4cb, 0.4); for (const x of [70, 128, 262, 320]) K.chip(px, x, 106, 8, 6, 0xfffdf8, 1); }
  // Tủ mạng, tủ thiết bị, tủ máy chủ, giá rô-bốt.
  if (lv >= 5 && lv < 8) { px.part(INK, (p) => p.slab(286, 42, 30, 18, 2, 0x5c6b78)); px.slab(289, 46, 24, 9, 1, 0x3a4550); for (let i = 0; i < 6; i++) { px.slab(290.6 + i * 3.7, 51, 2.4, 2.4, 0.4, 0x8d97a0); art.fixtures.push({ kind: 'led', x: 290.6 + i * 3.7, y: 47.6, fixed: true }); } }
  if (lv >= 7) F.locker(px, 32, FOOT, 34, 56, lv >= 8 ? OAK : R.metal, true); if (lv >= 8) K.serverRack(px, art, 330, FOOT, lv === 10 ? 74 : 60, 24); if (lv >= 9) K.rack(px, 284, FOOT, 42, 46, OAK, 3, (p, X, B, W, H, r) => { if (r === 1) { rover(p, X + 2, B, 0xf08a64); } else K.boxes([0x5b8fc4, 0xf2c152, 0xd96b6b])(p, X, B, W, H, r); });
  air(px, w, lv, art, 236, [96, 288]);
  // Bàn thầy cô.
  desk(art, 158, 138, 62, timber(lv), (p, t) => { if (lv < 4) K.crt(p, 162, t - 1); else K.lcd(p, 162, t - 1, 24, 15, lv >= 6); K.keyboard(p, 187, t + 0.4, 15); if (lv >= 5 && lv < 10) K.printer(p, 201, t - 2); if (lv === 10) printer3d(p, 198, t - 1, 19, 23); }, { solid: lv >= 6, h: 20, tall: 32 });
  if (lv >= 3) { // Giá để dép sát cửa.
    px.part(INK, (p) => { p.slab(6, FL + 44, 28, 3, 1.2, R.wood[1]); p.slab(6, FL + 54, 28, 3, 1.2, R.wood[1]); for (const x of [6, 31]) p.slab(x, FL + 38, 3, 26, 1.2, R.wood[2]); }); for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) for (const d of [0, 3.6]) px.slab(10 + i * 7.4 + d, FL + 41 + r * 10, 3, 3.4, 1.4, ([0x3d7eb8, 0xf2a3bd, 0x5c6b78, 0xf2c152] as Hex[])[(i + r) % 4] as Hex, INK_SOFT, 0.4);
  }
  // Bốn dãy máy: người ngồi quay lưng ở từng ghế.
  const wood = pick<Ramp>(lv, [[1, R.woodDark], [2, R.wood], [4, R.woodPale], [8, R.white], [10, OAK]]);
  for (const [sy, xs] of [[152, [74, 118]], [152, [265, 309]], [190, [66, 114]], [190, [271, 319]]] as const) {
    const X = xs[0] - 25, W = xs[1] - xs[0] + 50;
    desk(art, X, sy - 4, W, wood, (p, t) => { for (const [i, sx] of xs.entries()) {
      const m = sx - 21;
      if (lv < 4) { K.crt(p, m, t - 3, lv > 1 || i === 0); K.keyboard(p, m + 24, t, 14); }
      else if (lv < 8) { K.lcd(p, m - 1, t - 3, 25, 16, lv >= 6); p.part(INK_SOFT, (q) => q.slab(m + 27, t - 15, 8, 15, 1.4, 0x5c6b78)); p.slab(m + 29, t - 12, 2, 1.4, 0.6, 0x55d06a); }
      else { K.lcd(p, m - 3, t - 3, lv === 10 ? 34 : 30, 19, true); }
      if (lv >= 4) p.slab(m + 4, t + 5, 24, 2.2, 1, mixHex(wood[2] as Hex, INK, 0.2)); if (lv >= 7) p.part(INK_SOFT, (q) => { const h = m + (lv >= 8 ? 36 : 40); q.curve([[h - 3, t - 2], [h - 2, t - 9], [h + 3, t - 9], [h + 4, t - 2]], 0x4a5560, 1.3); q.slab(h - 4.4, t - 4, 3, 4, 1.2, 0xd43b34); q.slab(h + 2.6, t - 4, 3, 4, 1.2, 0xd43b34); });
    } }, { h: 21, d: 10, tall: 30 });
    for (const sx of xs) prop(art, sx - 14, sy - 32, 28, 36, sy + 0.6, (p) => (lv < 3 ? F.stool(p, sx, sy + 1, R.wood) : lv < 6 ? F.chairBack(p, sx - 9, sy + 1, 18, R.woodPale) : F.officeChair(p, sx, sy + 1, lv >= 9 ? R.navy : R.plastic)));
  }
  greens(px, w, lv, 9, false);
};

export const thiNghiem: Interior = (px, w, lv, art) => {
  skin(px, w, lv, { dado: lv >= 6 ? R.steelBlue : R.wallMint, tile: R.floorTeal, gloss: R.floorGrey, slats: [[30, 46], [160, 184]] });
  windowAt(px, w, lv); if (lv === 8) F.ceramic(px, w, 6, 40, (c, r) => ((c + r) % 6 ? 0xf5f7f6 : 0xd9e8ec), 0xc9d6da, 11);
  // Bảng, Bảng tuần hoàn.
  if (lv < 9) { K.board(px, 92, 40, 66, 32, lv < 4 ? 'den' : 'xanh'); K.notes(px, 97, 46, 44, 4, 0xf1f7ee, 5, 6); if (lv === 7 || lv === 8) slideScreen(px, 112, 37, 44, 34); } else { K.board(px, 92, 36, 66, 36, 'cam_ung'); px.ring(112, 54, 9, 4, 0.7, 0x3d7eb8); px.ring(112, 54, 4, 9, 0.7, 0xd96b6b); px.ellipse(112, 54, 2, 2, 0xf2c152); K.bar(px, 128, 44, 24, 2, 0x3d7eb8); for (let i = 0; i < 4; i++) K.bar(px, 128, 50 + i * 4, 22 - i * 3, 1.2, 0x7ea6cc); px.part(INK, (p) => p.slab(123.4, 34, 3, 40, 1, R.metal[0])); }
  if (lv >= 3) periodic(px, 164, lv >= 6 ? 34 : 38, 60, 32, lv === 10 ? R.gold : R.wood); if (lv >= 5) K.frame(px, 64, 40, 22, 26, 'chu', R.wood, 1);
  // Kệ chai lọ, tủ hóa chất kính, tủ hút khí độc ở góc.
  const bottles = (p: Px, X: number, B: number, W: number, _h: number, r: number): void => { for (let i = 0; 5 + i * 8 < W; i++) { const c = ([0xf2b7c4, 0xbfe3f0, 0xf9e2a0, 0xc4e4b8, 0xd9c7ea] as Hex[])[(i + r * 2) % 5] as Hex; if ((i + r) % 3) K.jars(p, X + i * 8, B, [c], 6, 8); else flask(p, X + 4 + i * 8, B, c, 0.8); } };
  if (lv < 5) K.rack(px, 32, FOOT, lv === 1 ? 32 : 42, lv === 1 ? 42 : 58, timber(lv), lv === 1 ? 3 : 4, bottles); else if (lv < 7) K.vitrine(px, 32, FOOT, 44, 58, R.metal, 4, bottles);
  else {
    // Tủ hút khí độc cửa kính kéo.
    const body: Ramp = lv === 10 ? R.white : R.metal; F.block(px, 32, FOOT + 3, 48, 70, 6, body, 3); px.slab(36, FOOT - 60, 40, 34, 1.4, 0xdceff3, 0x5c6b78, 0.8); px.tintPoly([[42, FOOT - 59], [50, FOOT - 59], [42, FOOT - 27], [37, FOOT - 27]], 0xffffff, 0.5); flask(px, 46, FOOT - 28, 0xc4e4b8, 1.1); beaker(px, 56, FOOT - 28, 0xf2b7c4); burner(px, 69, FOOT - 28); px.slab(36, FOOT - 47, 40, 1.6, 0.8, 0xfffdf8); px.slab(38, FOOT - 20, 17, 18, 1.4, null, 0x8d97a0, 0.6); px.slab(58, FOOT - 20, 17, 18, 1.4, null, 0x8d97a0, 0.6); px.part(INK_SOFT, (p) => p.slab(49, 14, 13, FOOT - 88, 1.6, 0xc9d3da)); if (lv === 10) { px.rect(34, FOOT - 64, 44, 1.2, BRASS); px.slab(37, FOOT - 59, 38, 1.6, 0.8, 0xfff6d0); } else K.sign(px, art, 56, FOOT - 71, 38, 9, 'TỦ HÚT KHÍ', 0xf6cf4b, 0x4a3a34, 0x8a6a20);
  }
  if (lv >= 7) { // Mô hình bộ xương.
    const cx = 216; px.part(INK, (p) => { p.slab(cx - 7, FOOT + 2, 14, 3, 1.2, 0x5c6b78); p.slab(cx - 0.6, FOOT - 46, 1.6, 48, 0.6, 0x8d97a0); }); px.part(INK_SOFT, (p) => { p.ellipse(cx, FOOT - 49, 4.6, 5, 0xf6f0df); for (let i = 0; i < 4; i++) p.slab(cx - 5 + i * 0.4, FOOT - 41 + i * 3.2, 10 - i * 0.8, 1.6, 0.8, 0xf6f0df); p.slab(cx - 4, FOOT - 27, 8, 4, 1.8, 0xf6f0df); for (const d of [-1, 1]) { p.line(cx + d * 5, FOOT - 41, cx + d * 7, FOOT - 24, 0xf6f0df, 1.4); p.line(cx + d * 2.4, FOOT - 24, cx + d * 2.8, FOOT - 3, 0xf6f0df, 1.8); } }); px.speck(cx - 2, FOOT - 50, 0x4a3a34); px.speck(cx + 1.6, FOOT - 50, 0x4a3a34);
  }
  if (lv === 1) { px.part(INK, (p) => p.slab(188, FOOT - 9, 28, 12, 1.4, R.wood[1])); } else if (lv < 7) { K.bucket(px, 206, FOOT + 10, R.red, false); px.ellipse(212.5, FOOT - 1, 5, 1.4, 0xe0c08a); if (lv < 5) { px.part(INK, (p) => { p.slab(176, FOOT - 3, 24, 5, 1.6, 0x5c6b78); p.slab(186.6, FOOT - 20, 2, 18, 0.8, BRASS); p.slab(178, FOOT - 20, 20, 1.6, 0.8, BRASS); }); } }
  if (lv >= 6) { K.hangRail(px, lv === 10 ? 118 : 92, 78, lv === 10 ? 28 : 46, lv === 10 ? [R.white, R.white] : [R.white, R.white, R.white], 24); if (lv >= 8) { K.extinguisher(px, 144, FOOT + 2); px.part(INK_SOFT, (p) => { p.slab(160, 82, 14, 12, 2, 0x4fa36a); }); px.ellipse(167, 88, 4, 2.4, 0xfffdf8); px.ellipse(167, 88, 1.4, 1.4, 0x3d7eb8); } }
  if (lv >= 9) K.rack(px, 174, FOOT, 34, 36, OAK, 2, (p, X, B, W, H, r) => { if (r) rover(p, X + 6, B, 0x5b8fc4); else K.boxes([0x5b8fc4, 0xf2c152])(p, X, B, W, H, r); });
  if (lv === 10) { const cx = 100; F.block(px, cx - 11, FOOT + 5, 22, 13, 5, R.white, 0); for (let i = 0; i < 12; i++) { const y = FOOT - 11 - i * 2.6, s = Math.sin(i * 0.72) * 6; px.line(cx + s, y, cx - s, y, 0xf0dca4, 0.7); px.slab(cx + s - 1.2, y - 1, 2.4, 2.4, 1.2, 0x5b9fd0); px.slab(cx - s - 1.2, y - 1, 2.4, 2.4, 1.2, 0xf08a9a); } }
  air(px, w, lv, art, 228, [74, 196]); if (lv >= 6) { px.part(INK_SOFT, (p) => p.slab(138, 15, 15, 13, 2, 0xe6edf0)); for (let i = 0; i < 3; i++) px.rect(140, 18 + i * 3, 11, 1.2, 0x8d97a0); }
  // Bàn dài sát trong: cân, giá ống nghiệm, bồn rửa.
  const top: Ramp = lv < 4 ? timber(lv) : lv === 10 ? R.white : R.woodPale, slab = lv >= 4;
  const plate = (p: Px, x: number, t: number, W: number, d = 10): void => { if (!slab) return; p.poly(roundCorners([[x, t + 1], [x + 1.5, t - d + 1], [x + W - 1, t - d + 1], [x + W + 0.5, t + 1]], 1), COAL[0] as Hex); p.slab(x - 0.6, t, W + 1.6, 3.4, 1, COAL[1] as Hex); if (lv === 10) p.rect(x, t + 3.4, W, 1, BRASS); };
  desk(art, 84, 146, 90, top, (p, t) => {
    plate(p, 84, t, 90); if (lv >= 5) { p.part(INK_SOFT, (q) => { q.slab(148, t - 5, 22, 5, 2, 0xd5dde4); }); p.ellipse(159, t - 4.6, 8, 1.6, 0x9ab8c4); p.part(INK_SOFT, (q) => q.curve([[152, t - 5], [152, t - 17], [157, t - 19], [160, t - 14]], 0xe6edf0, 1.4)); } else if (lv >= 2) beaker(p, 152, t - 1, 0xbfe3f0);
    if (lv === 1) { flask(p, 96, t - 1, 0x8fc97a); flask(p, 112, t - 1, 0xf2a3bd, 1.2); beaker(p, 128, t - 1, 0xbfe3f0); return; } tubes(p, 90, t - 1); beaker(p, 112, t - 1, 0xf2b7c4); beaker(p, 121, t - 1, 0xbfe3f0, 7); if (lv >= 4) burner(p, 136, t - 1);
  }, { solid: lv >= 4, h: 21, tall: 26 });
  // Hai bàn thực hành trước mặt học sinh đứng ở (69, 182) và (195, 180).
  for (const [i, x] of [82, 146].entries()) desk(art, x, 190, 38, top, (p, t) => {
    plate(p, x, t, 38, 9); if (lv < 4) { if (i) { tubes(p, x + 4, t - 1, 3); beaker(p, x + 24, t - 1, 0xf9e2a0); } else { flask(p, x + 9, t - 1, 0x9ccbee); K.openBook(p, x + 18, t - 1); } } else { if (i) { microscope(p, x + 4, t - 1); if (lv >= 8) K.lcd(p, x + 17, t - 1, 18, 12, true); else burner(p, x + 28, t - 1); } else { bulbKit(p, x + 3, t - 1); if (lv >= 8) microscope(p, x + 22, t - 1); else flask(p, x + 28, t - 1, 0xc4e4b8); } }
    if (lv >= 6) { p.slab(x + 4, t + 8, 7, 5, 1, 0xfffdf8, INK_SOFT, 0.5); p.rect(x + 5.6, t + 9.6, 1, 1.8, 0x3a4550); p.rect(x + 8.4, t + 9.6, 1, 1.8, 0x3a4550); }
  }, { solid: lv >= 4, h: 21, d: 9, tall: 24 });
  if (lv === 10) K.sign(px, art, 100, 75, 36, 9, 'GÓC KHKT', 0xfffaf0, 0x34557c, BRASS); if (lv >= 5) sill(px, w, 2, R.white, 5);
};

const TEAM: readonly (readonly [number, readonly number[]])[] = [[142, [71, 98, 125, 152]], [142, [233, 260, 287, 314]], [167, [62, 91, 119, 148]], [167, [236, 265, 293, 322]], [192, [54, 84, 114, 144]], [192, [240, 270, 300, 330]]];
export const doiTuyen: Interior = (px, w, lv, art) => {
  skin(px, w, lv, { dado: R.wallBlue, tile: R.floorTan, gloss: R.floorGrey, bare: R.wallCream, slats: [[30, 74], [310, 354]] });
  windowAt(px, w, lv, 'sky');
  if (lv < 4) { K.board(px, 118, 40, 148, 42, 'xanh'); K.notes(px, 128, 47, 78, 5, 0xf1f7ee, 6, 7); px.path([[236, 74], [248, 48], [260, 74]], 0xf1f7ee, 0.6, true); }
  else if (lv < 9) { K.board(px, 92, 40, 98, 42, 'xanh'); K.board(px, 196, 40, 98, 42, 'xanh'); K.notes(px, 100, 47, 66, 5, 0xf1f7ee, 6, 7); K.notes(px, 204, 47, 42, 4, 0xfbe9b0, 3, 7); px.path([[262, 74], [274, 48], [286, 74]], 0xf1f7ee, 0.6, true); if (lv === 7 || lv === 8) slideScreen(px, 206, 36, 78, 42); }
  else { K.board(px, 92, 38, 98, 46, 'cam_ung'); K.board(px, 196, 38, 98, 46, lv === 10 ? 'cam_ung' : 'xanh'); K.notes(px, 100, 46, 60, 5, 0x3d7eb8, 6, 7); K.notes(px, 204, 46, 60, 5, lv === 10 ? 0xd96b6b : 0xf1f7ee, 3, 7); }
  // Bảng công thức, đếm ngược, vinh danh.
  if (lv >= 2) { if (lv < 8) K.sign(px, art, 324, 34, 54, 12, 'SẮP THI HSG!', 0xfffaf0, 0xb3261f, 0xd96b6b); else { K.digits(px, 300, 34, 46, 15, 0xff7a5a, 6); } if (lv < 10) K.frame(px, 34, 40, 34, 28, 'chu', R.wood, 1); }
  if (lv >= 5) { px.part(INK, (p) => p.slab(300, 52, 48, 32, 2, lv === 10 ? BRASS : R.gold[1])); px.slab(302, 54, 44, 28, 1, 0x9c3440); F.star(px, 324, 59, 3, 0xfbcf4f); for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) { px.slab(304 + i * 8.4, 64 + r * 9, 6.6, 7.6, 0.8, 0xfff3d8); px.ellipse(307.4 + i * 8.4, 67 + r * 9, 1.6, 1.6, 0xe9b992); px.rect(305.6 + i * 8.4, 69.4 + r * 9, 3.6, 1.8, i % 2 ? 0x4a78b4 : 0xffffff); } }
  if (lv >= 2) K.rack(px, 32, FOOT, 34, lv >= 9 ? 44 : 46, timber(lv), 3, K.reading(6)); if (lv >= 4) K.vitrine(px, 312, FOOT, 38, 38, timber(lv), 2, K.binders([0xd96b6b, 0x4a78b4, 0xf2c152]), lv === 10); if (lv >= 6 && lv < 9) K.cubbies(px, 72, FOOT, 3, 3, [0x7fb2dc, 0xf2c152, 0x8fc97a], 9);
  if (lv === 10) { K.vitrine(px, 34, 82, 38, 28, OAK, 1, K.cups(0.7), true); }
  if (lv === 4 || lv === 5) K.jug(px, 76, FOOT + 3); if (lv >= 7) K.cooler(px, 10, FL + 44); if (lv >= 9) { F.block(px, 232, FOOT + 3, 34, 24, 6, OAK, 0); K.tea(px, 246, FOOT - 22, 0x9cc9c0, 1); K.chip(px, 256, FOOT - 27, 6, 5, 0x7a4a34, 1); }
  air(px, w, lv, art, 206, [82, 302]);
  desk(art, 182, 143, 32, timber(lv), (p, t) => { K.pile(p, 186, t - 1, lv === 1 ? 6 : 3, [0xfbfaf4, 0xf6e6c8, 0xfbfaf4]); if (lv >= 5) K.lcd(p, 195, t - 1, 18, 12, lv >= 8); else K.pile(p, 200, t - 1, 4, [0xfbfaf4, 0x9ccbee], 12); }, { h: 19, tall: 24, baseline: 134 });
  // Sáu dãy bàn hướng bảng; từ cấp 3 mỗi em một bàn riêng.
  const wood = pick<Ramp>(lv, [[1, R.wood], [3, R.woodPale], [8, OAK]]);
  TEAM.forEach(([sy, xs], n) => {
    const step = (xs[1] as number) - (xs[0] as number), X = (xs[0] as number) - step / 2, W = step * 4, b = sy - 4;
    prop(art, X - 6, b - 62, W + 14, 66, b - 1, (p) => {
      if (lv < 3) F.table(p, X, b, W, 19, 9, wood, 0); else for (const sx of xs) F.table(p, sx - step / 2 + 1, b, step - 2.4, 19, 9, wood, 0);
      const t = b - 20; for (const [i, sx] of xs.entries()) {
        const u = sx - 10, k = (i + n) % 4;
        if (lv >= 8) divider(p, sx + step / 2 - 1.4, t + 1, 2.4, 15, 0xcfe3d0);
        if (lv === 10) K.laptop(p, u, t - 1, 14); else { p.part(INK_SOFT, (q) => q.slab(u, t - 7, 11, 6, 1, 0xfbfaf4)); for (let r = 0; r < 2; r++) p.rect(u + 1.6, t - 5.4 + r * 2, 7 - r * 2, 0.7, 0x9fb4c8); p.line(u + 12, t - 2, u + 16, t - 7, ([0xe2553f, 0x4a78b4, 0xf0a92e, 0x5b9a56] as Hex[])[k] as Hex, 1); }
        if (lv < 6 && i % 2 === n % 2) K.pile(p, u + 13, t - 2, 2 + (hash2(i, n, 2) > 0.5 ? 1 : 0), [0x7fb2dc, 0xfbfaf4, 0xf6b3bd], 9);
        if (lv >= 6 && lv < 10 && step > 27) K.deskLamp(p, sx + step / 2 - 6, t - 2, -1, lv >= 9 ? R.metal : R.green);
      }
    });
    for (const sx of xs) prop(art, sx - 12, sy - 30, 24, 36, sy + 0.6, (p) => { if (lv < 3) F.stool(p, sx, sy + 1, R.wood); else if (lv < 9) F.chairBack(p, sx - 8, sy + 1, 16, lv >= 7 ? R.blue : wood); else { F.chairBack(p, sx - 8, sy + 1, 16, R.navy); for (let j = 0; j < 3; j++) p.rect(sx - 5, sy - 21 + j * 2.4, 10, 0.9, 0x7f9dc2); } });
  });
  greens(px, w, lv, 9, false);
};

export const xuong: Interior = (px, w, lv, art) => {
  const GREY: Ramp = [0xc9c9c6, 0xb9b9b5, 0xa3a39f, 0x82827e, 0x62625f];
  skin(px, w, lv, { dado: R.metal, tile: GREY, gloss: R.floorGrey, bare: GREY, top: { ramp: R.floorGrey, kind: 'marble' }, wood: OAK, slats: [[30, 40], [306, 354]] });
  windowAt(px, w, lv, 'sky', lv >= 8 ? undefined : R.steelBlue); if (lv >= 8) F.ceramic(px, w, 6, 42, (c, r) => ((c + r) % 7 ? 0xeef2f2 : 0xc9dbe2), 0xc3cfd3, 12);
  // Bảng treo dụng cụ, bảng nguyên lý, kệ máy.
  const peg = lv >= 2; px.part(INK, (p) => p.slab(40, 44, 74, 40, 2, (lv >= 10 ? PAL_NAVY : peg ? R.wood : R.woodDark)[1] as Hex)); px.slab(42, 46, 70, 36, 1, lv >= 10 ? 0xdfe6ea : peg ? 0xf0d9b0 : 0xb98a5c); if (peg) for (let j = 0; j < 6; j++) for (let i = 0; i < 12; i++) px.slab(45 + i * 5.6, 49 + j * 5.8, 1, 1, 0.5, lv >= 10 ? 0xa9b4bc : 0xc9a470);
  px.part(INK, (p) => { p.line(49, 54, 49, 70, R.wood[2], 2); p.slab(45, 50, 9, 4.4, 1.2, 0x8d97a0); p.line(62, 62, 62, 76, 0xd43b34, 2.4); p.line(62, 50, 62, 62, 0xc9d3da, 1.2); p.line(71, 62, 71, 76, 0xf2c152, 2.4); p.line(71, 50, 71, 62, 0xc9d3da, 1.2); p.curve([[79, 52], [82, 60], [80, 76]], 0x3d7eb8, 1.8); p.curve([[86, 52], [83, 60], [85, 76]], 0x3d7eb8, 1.8); p.poly([[92, 52], [108, 52], [106, 57], [93, 57]], 0xc9d3da); p.slab(92, 57, 7, 6, 1.6, R.wood[1]); p.slab(98, 68, 12, 3, 1.4, 0x9aa7b2); p.ellipse(98, 69.4, 2.8, 2.8, 0x9aa7b2); });
  if (lv >= 5) { if (lv < 9) { K.board(px, 138, 38, 84, 42, 'trang'); K.notes(px, 140, 45, 30, 4, 0x3d7eb8, 4, 7); bulbDiagram(px, 184, 46); } else { K.board(px, 138, 36, 88, 46, 'cam_ung'); const cx = 180, cy = 59; px.path([[cx - 14, cy - 5], [cx, cy - 12], [cx + 14, cy - 5], [cx, cy + 2]], 0x3d7eb8, 0.9, true); px.path([[cx - 14, cy - 5], [cx - 14, cy + 9], [cx, cy + 16], [cx + 14, cy + 9], [cx + 14, cy - 5]], 0x3d7eb8, 0.9); px.line(cx, cy + 2, cx, cy + 16, 0x3d7eb8, 0.9); px.ring(cx + 28, cy, 7, 7, 1, 0xf08a64); } }
  else if (lv >= 2) K.frame(px, 140, 42, 32, 30, 'chu', R.wood, 1);
  if (lv >= 2) { px.part(INK_SOFT, (p) => p.slab(119, 58, 14, 12, 2, 0xfffdf8)); px.rect(124.4, 60, 3, 8, 0xd43b34); px.rect(122, 62.6, 8, 3, 0xd43b34); for (let i = 0; i < 3; i++) K.chip(px, 48 + i * 22, 92, 9, 6, 0xfffdf8, 1); }
  if (lv >= 3) K.rack(px, 32, FOOT, 46, 30, timber(lv), 2, (p, X, B, W, H, r) => { if (r) K.boxes([0x5b8fc4, 0xf08a64, 0x5f9a6a])(p, X, B, W, H, r); else { drill(p, X + 3, B); K.chip(p, X + 17, B - 8, 9, 8, 0xf2c152, 1.4); K.chip(p, X + 29, B - 6, 9, 6, 0x4a5560, 1.4); } });
  else { px.part(INK, (p) => p.slab(34, FOOT - 12, 24, 16, 1.6, R.wood[1])); px.part(INK, (p) => p.slab(60, FOOT - 9, 20, 13, 1.6, 0x7a9bad)); K.jars(px, 37, FOOT - 11, [0x8d97a0, 0xd43b34, 0xf2c152], 6, 6); }
  if (lv >= 4) { const tall = lv >= 9 ? 84 : 58; K.vitrine(px, 310, FOOT, 42, tall, lv >= 10 ? PAL_NAVY : R.metal, lv >= 9 ? 6 : 4, (p, X, B, W, H, r) => (r === 1 ? rover(p, X + 2, B, 0xf08a64) : K.boxes([0x7fb2dc, 0xf2c152, 0xd96b6b])(p, X, B, W, H, r))); }
  if (lv >= 6) K.drawers(px, 262, FOOT, 44, 46, 6, R.steelBlue, 5); if (lv === 5 || lv === 6) { px.part(INK, (p) => { for (let i = 0; i < 4; i++) p.slab(238 + i * 5, FOOT - 50 + i * 5, 4, 52 - i * 5, 1, [0xe9c48e, 0xd2a470, 0xbfe3f0, 0xf6b3bd][i] as Hex); }); }
  if (lv >= 7) K.rack(px, 262, 78, 44, 26, lv === 10 ? OAK : R.metal, 1, (p, X, B) => { if (lv === 10) { F.trophy(p, X + 5, B, 0.8); rover(p, X + 12, B, 0xd43b34); F.trophy(p, X + 36, B, 0.8); } else { rover(p, X + 1, B, 0xf2c152); p.part(INK_SOFT, (q) => { q.slab(X + 23, B - 12, 12, 12, 1, 0x9ccbee); q.poly([[X + 21, B - 12], [X + 29, B - 18], [X + 37, B - 12]], 0xd96b6b); }); } }, lv === 10);
  if (lv >= 7) K.basin(px, 228, FOOT + 4, 28, 1, R.metal, true); if (lv >= 5) K.extinguisher(px, 120, FOOT + 4);
  if (lv >= 6) { px.part(INK_SOFT, (p) => { p.curve([[242, 14], [242, 56], [247, 78], [245, 92]], 0xc9d3da, 3.4); p.poly([[239, 92], [251, 92], [255, 99], [235, 99]], 0x8d97a0); }); }
  air(px, w, lv, art, 246, [96, 288]); if (lv >= 8) K.track(px, [112, 150, 262, 292], 14, 26);
  if (lv >= 7) { F.block(px, 150, FOOT + 6, 74, 24, 7, lv >= 10 ? PAL_NAVY : R.woodPale, 0); printer3d(px, 154, FOOT - 21, 24, 28); if (lv === 10) printer3d(px, 182, FOOT - 21, 24, 28); else { K.lcd(px, 184, FOOT - 21, 22, 14, true); } K.jars(px, 209, FOOT - 21, [0xd43b34, 0x5fb3ac], 6, 7); if (lv === 10) px.rect(151, FOOT - 15, 72, 1.2, BRASS); }
  // Hai bàn nguội; người đứng quanh ở (88, 182), (236, 184), (310, 182).
  const top: Ramp = lv < 4 ? timber(lv) : lv >= 10 ? OAK : R.woodPale;
  const heat = (p: Px, x: number, t: number, W: number): void => { if (lv < 4) return; p.poly([[x, t + 1], [x + 1.5, t - 9], [x + W - 1, t - 9], [x + W + 0.5, t + 1]], COAL[0] as Hex); p.slab(x - 0.6, t, W + 1.6, 3.4, 1, COAL[1] as Hex); if (lv >= 8) for (let i = 0; i < 3; i++) K.chip(p, x + 8 + (i * (W - 16)) / 2 - 3, t + 6, 7, 5, 0xfffdf8, 1); if (lv === 10) p.rect(x, t + 3.4, W, 1, BRASS); };
  desk(art, 102, 189, 74, top, (p, t) => {
    heat(p, 102, t, 74); if (lv < 2) { vise(p, 106, t); K.jars(p, 132, t - 1, [0x8d97a0, 0xf2c152], 6, 6); p.line(148, t - 3, 166, t - 5, R.wood[2], 2.2); return; }
    vise(p, 106, t); if (lv < 4) { K.chip(p, 126, t - 7, 15, 6, 0xf6e6c8, 1); bulbKit(p, 146, t - 1); p.part(INK_SOFT, (q) => { q.ellipse(166, t - 3, 3, 2.2, 0xbfe3f0); q.ellipse(172, t - 3, 3, 2.2, 0xbfe3f0); }); return; }
    p.part(INK_SOFT, (q) => q.slab(124, t - 5, 16, 4.6, 0.8, 0x3f8a5c)); for (let i = 0; i < 4; i++) p.rect(126 + i * 3.4, t - 4, 1.8, 1.8, [0xf2c152, 0xd5dde4, 0xd43b34, 0x3a4550][i] as Hex); rover(p, 144, t - 1, 0x5b8fc4); if (lv >= 6) K.laptop(p, 158, t - 1, 14);
  }, { solid: true, h: 22, tall: 28 });
  desk(art, 252, 189, 44, top, (p, t) => { heat(p, 252, t, 44); if (lv < 3) { p.part(INK, (q) => q.slab(258, t - 6, 22, 5, 1, R.wood[1])); p.line(270, t - 6, 284, t - 13, 0xc9d3da, 1.6); } else if (lv < 8) { drill(p, 256, t - 1); if (lv >= 6) K.lcd(p, 272, t - 1, 20, 13); else K.chip(p, 274, t - 7, 12, 6, 0xf2c152, 1.4); } else { p.part(INK, (q) => { q.slab(255, t - 14, 38, 14, 2, 0xe6edf0); q.poly([[257, t - 14], [291, t - 14], [287, t - 21], [261, t - 21]], 0xf6b38a); }); p.slab(261, t - 10, 14, 6, 1, 0x3a4550); p.slab(279, t - 9, 9, 3, 1, 0x7fe08e); p.line(264, t - 16, 272, t - 20, 0xffffff, 0.8); } }, { solid: true, h: 22, tall: 28 });
  if (lv >= 9) { // Sa bàn nhỏ thử rô-bốt trên sàn, chừa chỗ người đứng.
    px.poly([[24, 168], [70, 168], [64, 193], [8, 193]], 0xf6f3e6, INK_SOFT); px.path([[30, 173], [60, 173], [56, 188], [18, 188]], 0x3a4550, 1.6, true); rover(px, 32, 183, 0xf2c152);
  }
  if (lv >= 6) for (const x of [76, 326]) prop(art, x - 10, 142, 22, 24, 160, (p) => F.stool(p, x, 164, lv >= 9 ? R.navy : R.metal));
};
const vise = (p: Px, x: number, t: number): void => p.part(INK, (q) => { q.slab(x, t - 7, 7, 7, 1.2, 0x5b7f9c); q.slab(x + 9, t - 7, 5, 7, 1.2, 0x5b7f9c); q.slab(x + 14, t - 4.6, 5, 1.4, 0.6, 0xc9d3da); });
const drill = (p: Px, x: number, b: number): void => p.part(INK, (q) => { q.slab(x, b - 2.4, 11, 2.4, 1, 0x4a5560); q.slab(x + 1, b - 15, 2.4, 13, 0.8, 0x9aa7b2); q.slab(x + 1, b - 17, 10, 6, 1.6, 0x4f9a7a); q.slab(x + 7.4, b - 11, 1.4, 5, 0.6, 0xc9d3da); });
const bulbDiagram = (px: Px, x: number, y: number): void => { px.path([[x, y], [x + 26, y], [x + 26, y + 22], [x, y + 22]], 0xd96b6b, 0.8, true); px.ellipse(x + 13, y, 3.4, 3.4, 0xffffff, 0xd96b6b); px.line(x + 11, y - 2, x + 15, y + 2, 0xd96b6b, 0.7); px.rect(x + 10, y + 20, 1, 4.4, 0xd96b6b); px.rect(x + 14, y + 18.6, 1, 7, 0xd96b6b); };
