import { hash2, type Fill, type Hex, type Pt, type Ramp } from '../px';
import { prop } from '../rooms';
import { F, FOOT, INK, INK_SOFT, K, OAK, PAL_NAVY, R, air, greens, type Interior } from './common';

const FL = F.FLOOR_LINE, BRASS: Hex = 0xd9ae4e, SPORT: Ramp = [0x7ba0b1, 0x557e91, 0x476b7c, 0x365260, 0x263b46], MAPLE: Ramp = [0xe2c094, 0xcfa67c, 0xb88d63, 0x916b49, 0x694b33];

/** Nhà Thể chất Đa năng trong tòa nhà: cùng bộ món với nhà thể chất ngoài sân. */
export const theChat: Interior = (px, w, lv, art) => {
  const steel: Ramp = lv === 10 ? PAL_NAVY : lv >= 8 ? R.navy : R.steelBlue, top = FL + 12, low = F.ROOM_H - 5;
  F.roomShell(px, w, lv === 1 ? R.cement : lv < 8 ? R.wallCream : R.wallWhite, lv < 3 ? R.cement : lv === 3 ? R.floorGrey : lv === 4 ? R.floorTeal : lv < 7 ? SPORT : R.wallCream, lv < 3 || lv === 5 || lv === 6 ? 'cement' : 'tile', lv === 1 ? 0.6 : 0);
  F.wainscot(px, w, lv >= 8 ? OAK : steel, lv >= 8 ? 'panel' : lv < 4 ? 'paint' : 'tile', 27);
  // Mặt sàn: thảm hai màu rồi gỗ thể thao kẻ vạch đa môn.
  if (lv >= 9) { const wood: Fill = (x, y) => { const r = Math.floor((y - FL) / 6), u = x + r * 29; return Math.abs((y - FL) - r * 6) < 0.6 || Math.abs(u % 44) < 0.6 ? (MAPLE[2] as Hex) : hash2(Math.floor(u / 44), r, 3) > 0.62 ? (MAPLE[0] as Hex) : (MAPLE[1] as Hex); }; px.poly([[27, FL + 3], [w - 27, FL + 3], [w - 1, F.ROOM_H], [1, F.ROOM_H]], wood); }
  else if (lv >= 7) px.poly([[62, top + 6], [w - 62, top + 6], [w - 44, low - 6], [44, low - 6]], (x, y) => F.wash([SPORT[0], SPORT[1]] as Hex[], (y - FL) / 90, x, y));
  const line: Hex = 0xfff8ea, cy = (top + low) / 2, ring = (cx: number, r: number, k: number, c: Hex) => px.path(Array.from({ length: 24 }, (_, i): Pt => [cx + Math.cos((i * Math.PI) / 12) * r, cy + Math.sin((i * Math.PI) / 12) * k]), c, 1, true);
  px.path([[34, top], [w - 34, top], [w - 13, low], [13, low]], line, 1, true); px.line(w / 2, top, w / 2, low, line); if (lv >= 3) ring(w / 2, 32, 12, line);
  if (lv >= 9) { px.path([[92, top + 5], [w - 92, top + 5], [w - 78, low - 6], [78, low - 6]], 0x3f7ab0, 1, true); ring(62, 20, 14, 0xd96b4f); ring(w - 62, 20, 14, 0xd96b4f); if (lv === 10) { px.ellipse(w / 2, cy, 18, 8, 0x34557c); F.star(px, w / 2, cy, 6, 0xffe39a); } }
  // Cấp 4 căng lưới chắn bóng và băng rôn; cấp 5 sơn sàn xanh, viền gạch, bạt che ghế chờ.
  if (lv === 4 || lv === 5) { px.polyFine([[216, 44], [354, 44], [354, FOOT - 28], [216, FOOT - 28]], (x, y) => ((x + y) % 7 < 0.6 || (((x - y) % 7) + 7) % 7 < 0.6 ? 0x8fb0bf : null)); px.part(INK, (p) => { for (const x of [213.5, 353.5]) { p.slab(x, 41, 3, FOOT - 39, 1.3, steel[1] as Hex); p.slab(x - 2.5, FOOT, 8, 3, 1.3, steel[2] as Hex); } p.slab(213.5, 42, 143, 2.6, 1.2, steel[0] as Hex); p.slab(216, FOOT - 29, 138, 2, 1, steel[1] as Hex); }); px.part(INK, (p) => p.poly([[88, 48], [166, 48], [166, 60], [127, 62], [88, 60]], 0xd43b34)); px.rect(90, 50, 74, 1, 0xfbd98a); for (let i = 0; i < 4; i++) F.ball(px, 99 + i * 18, 55.5, 2.8, [0xf5a14a, 0xffffff, 0xfbd266, 0x9fd6ef][i] as Hex); }
  if (lv === 5) { px.path([[31, top - 5], [w - 31, top - 5], [w - 6, low + 3], [6, low + 3]], R.brick[1] as Hex, 3, true); px.part(INK, (p) => p.poly([[258, 78], [264, 68], [352, 68], [358, 78], [358, 82], [258, 82]], (x, y) => (y > 78 ? 0x3c5f78 : Math.floor(x / 6) % 2 ? 0x6f9ab4 : 0xbcd6e2))); }
  // Vì kèo thép, đèn cao áp, cửa kính trên cao.
  for (let i = 0; i < (lv >= 8 ? 7 : 5); i++) { const n = lv >= 8 ? 7 : 5, W = (w - 72) / n - 8, x = 36 + (i * (w - 72)) / n; if (Math.abs(x + W / 2 - w / 2) < 60) continue; px.part(INK_SOFT, (p) => p.slab(x, 24, W, 15, 1.4, 0xfffdf8)); F.pane(px, x + 2, 26, W - 4, 11); }
  px.part(INK_SOFT, (p) => { p.slab(26, 10, w - 52, 3, 1, steel[1] as Hex); p.slab(26, 1, w - 52, 3, 1, steel[1] as Hex); }); for (let x = 30; x < w - 44; x += 18) { px.line(x, 11, x + 9, 3, steel[1] as Hex, 1.3); px.line(x + 9, 3, x + 18, 11, steel[1] as Hex, 1.3); }
  for (const x of [70, 118, w - 118, w - 70]) { px.part(INK_SOFT, (p) => (lv >= 9 ? p.slab(x - 14, 13, 29, 3.4, 1.6, 0xfff6d0) : p.poly([[x - 6, 20], [x + 7, 20], [x + 4, 13], [x - 3, 13]], 0xe6edf0))); px.tintPoly([[x - 6, 20], [x + 7, 20], [x + 22, 54], [x - 21, 54]], 0xfff3c8, 0.2); }
  // Gương tập nhảy, loa, thang gióng.
  if (lv >= 6) { const W = lv >= 9 ? 104 : 74; F.mirror(px, 36, 46, W, FOOT - 50, lv === 10 ? BRASS : (R.metal[1] as Hex)); for (let i = 1; i < W / 26; i++) px.rect(36 + i * 26, 48, 0.8, FOOT - 54, 0x9fb9c6); F.speaker(px, 44 + W, FOOT + 3, 34); }
  else for (const x of [36, 60]) px.part(INK, (p) => { for (let k = 0; k < 9; k++) p.slab(x + 1, 47 + k * 7, 20, 1.8, 0.9, R.woodPale[1]); for (const d of [0, 20]) p.slab(x + d, 44, 2.5, FOOT - 42, 1.2, R.wood[1]); });
  // Bảng rổ treo tường, bảng điểm.
  px.part(INK, (p) => p.slab(172, 48, 40, 27, 2, lv < 4 ? R.wood[0] : lv < 7 ? 0xfff8ea : (x, y) => ((x + y) % 34 < 6 ? 0xffffff : 0xcfe6ee))); px.slab(184, 57, 16, 12, 1, null, lv === 10 ? BRASS : 0xe0453a, 1); F.hoop(px, 192, 74);
  if (lv >= 7) { const x = 222; if (lv >= 9) K.digits(px, x, 46, lv === 10 ? 58 : 44, 19, 0xff7a5a, 4); else { px.part(INK, (p) => p.slab(x, 46, 42, 19, 2, 0x3f7a62)); for (const d of [6, 25]) { px.rect(x + d, 50, 1.4, 10, 0xfffaf0); for (const v of [0, 4.4, 9]) px.rect(x + d + 4, 50 + v, 6, 1.2, 0xfffaf0); px.rect(x + d + 9, 50, 1.2, 10, 0xfffaf0); } } if (lv === 10) px.slab(x, 46, 58, 19, 2, null, BRASS, 1); }
  // Khán đài bậc thang, vách tiêu âm, kho dụng cụ.
  if (lv >= 8) for (let i = 0; i < 6; i++) px.slab(290 + (i % 3) * 21, 44 + Math.floor(i / 3) * 15, 20, 14, 1, i % 2 ? 0xe0c9a6 : 0xd3b88f, 0xb0946c, 0.4);
  const tiers = lv >= 9 ? 3 : 2; for (let k = tiers - 1; k >= 0; k--) { const y = FOOT + 3 - k * 11, x = lv >= 8 ? 244 : 262; px.part(INK, (p) => { p.slab(x, y - 11, w - 30 - x, 12, 1, R.metal[1]); if (lv >= 6) for (let i = 0; i * 12 < w - 42 - x; i++) p.slab(x + 2 + i * 12, y - 17, 10, 7.4, 2, (_, j) => (j < y - 15 ? 0xa9c6e2 : lv === 10 ? PAL_NAVY[1] : k % 2 ? R.blue[1] : R.blue[0]) as Hex); }); if (lv === 10) px.rect(x, y - 9.6, w - 30 - x, 1, BRASS); }
  if (lv === 10) F.bunting(px, 34, w - 76, 17, [0xd43b34, 0xfbd266, 0x3f7ab0, 0x5f9a56]);
  air(px, w, lv, art, 236);
  prop(art, 180, 130, 40, 40, 160, (p) => { for (const [i, x] of [191, 205, 198].entries()) F.ball(p, x, 144 - (i === 2 ? 5 : 0), 5, [0xf5a14a, 0xfbd266, 0xffffff][i] as Hex); F.block(p, 184, 163, 28, 17, 0, lv >= 8 ? OAK : R.steelBlue, 0); });
  greens(px, w, lv, 9, false);
};
