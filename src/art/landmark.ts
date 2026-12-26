import { ROOM_H } from '../engine/worldLayout';
import { crisp } from './crisp';
import * as F from './furniture';
import { arc, at, pale, rod, stonework, tiles } from './masonry';
import { CREAM, PAL } from './palette';
import { clump, finePx, roundCorners, type Hex, type Pt, type Px } from './px';
import { INK, INK_SOFT, R } from './ramps';
import type { Site } from './site';

/** Điểm nhấn mặt tiền: bảng khẩu hiệu, đồng hồ, tam cấp mái, vòm kính, tháp đồng hồ, mái che bậc thềm. */

/** Khối giữa mái: gốc hình ở giữa, chân đặt trên mép trên gờ mái. */
export const CROWN = { w: 300, h: 96 } as const;
/** Chỗ đặt chữ khẩu hiệu trên khối giữa, tính từ chân lên; `null` là cấp này không có chữ ở đó. */
export const crownText = (level: number): { up: number; w: number; ink: string } | null => (level < 6 ? null : level < 10 ? { up: 10, w: 200, ink: '#fbe997' } : level < 13 ? { up: 9, w: 190, ink: '#fbe997' } : level < 17 ? { up: 10, w: 190, ink: level >= 15 ? '#cfe0ee' : '#3a4c62' } : { up: 9, w: 176, ink: '#5a3617' });
const dial = (px: Px, cx: number, cy: number, r: number, rim: Hex): void => {
  px.part(INK, (p) => p.ellipse(cx, cy, r + 2, r + 2, rim)); px.ellipse(cx, cy, r, r, CREAM);
  for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6; px.rect(cx + Math.cos(a) * (r - 1.6) - 0.5, cy + Math.sin(a) * (r - 1.6) - 0.5, k % 3 ? 1 : 1.5, k % 3 ? 1 : 1.5, at(PAL.xanh_than, 2)); }
  px.line(cx, cy, cx - r * 0.42, cy - r * 0.32, at(PAL.xanh_than, 3), 1.5); px.line(cx, cy, cx + r * 0.22, cy - r * 0.66, at(PAL.xanh_than, 3), 1); px.rect(cx - 0.5, cy - 0.5, 1.5, 1.5, at(PAL.co_do, 1));
};
export function paintCrown(s: Site): Px {
  const { w, h } = CROWN, px = finePx(w, h), c = w / 2, n = s.level, base = h - 1, gold = PAL.dong_vang;
  const board = (from: number, wide: number, tall: number, face: (y: number) => Hex, rim: Hex) => { px.part(INK, (p) => p.slab(c - wide / 2 - 2, from - 2, wide + 4, tall + 4, 2, rim)); px.slab(c - wide / 2, from, wide, tall, 1.2, (_, y) => face(y), undefined, 1, true); };
  if (n < 6) return px;
  if (n < 10) {
    // Khẩu hiệu đỏ chữ vàng trên khung sắt, hai chân bắt xuống gờ mái.
    px.part(INK_SOFT, (p) => { for (const x of [c - 86, c - 30, c + 27, c + 83]) rod(p, x, base - 10, 3, 11, PAL.sat_xanh); });
    board(base - 29, 214, 18, (y) => at(PAL.co_do, y < base - 27 ? 0 : 1), n >= 8 ? CREAM : at(PAL.sat_xanh, 1));
    return crisp(px);
  }
  if (n < 13) {
    if (n >= 11) {
      // Mái chữ A ba bậc: diềm ngói, tường, khung phù điêu.
      px.part(INK, (p) => p.poly([[c - 118, base - 32], [c, base - 90], [c + 118, base - 32]], tiles(0, 0, s.tile, 8)));
      px.part(INK, (p) => p.poly([[c - 96, base - 32], [c, base - 79], [c + 96, base - 32]], (x) => at(s.wall, x < c ? 0 : 1)));
      px.path([[c - 84, base - 34], [c, base - 74], [c + 84, base - 34]], CREAM, 1.5);
      for (const [d, y] of [[122, 32], [80, 52], [40, 72]] as const) for (const e of [-1, 1]) px.part(INK, (p) => p.slab(c + e * d - 6, base - y - 5, 12, 6, 1.2, at(s.beam, 0)));
    } else px.part(INK, (p) => p.poly(roundCorners([[c - 40, base - 30], [c - 28, base - 72], [c + 28, base - 72], [c + 40, base - 30]], 3), (x) => at(s.wall, x < c + 6 ? 0 : 1)));
    if (n >= 12) {
      // Phù điêu trống đồng ôm ngôi sao vàng.
      px.part(INK, (p) => p.ellipse(c, base - 52, 15, 15, at(gold, 2))); for (const [r, i] of [[13, 1], [10.5, 3], [9, 0], [7, 2]] as const) px.ellipse(c, base - 52, r, r, at(gold, i)); F.star(px, c + 0.5, base - 51.5, 6, at(gold, 0));
    } else dial(px, c, base - 52, 13, at(s.trim, 1));
    board(base - 27, 206, 20, (y) => at(PAL.co_do, y < base - 24 ? 0 : 1), at(gold, 1)); px.slab(c - 100, base - 25, 200, 16, 1, null, at(gold, 0), 0.5);
    if (n >= 11) for (const d of [-110, 104]) { px.tintEllipse(c + d + 3, base - 16, 9, 9, 0xfff3bf, 0.35); px.part(INK, (p) => p.slab(c + d, base - 20, 6, 9, 2, 0xfff3bf)); }
    return crisp(px);
  }
  if (n < 17) {
    const navy = n >= 15;
    if (navy) for (const [half, y] of [[132, 30], [104, 44], [70, 58]] as const) px.part(INK, (p) => p.slab(c - half, base - y - 6, half * 2, 10, 1.2, (_, j) => (j < base - y - 4 ? at(PAL.inox, 0) : at(PAL.xanh_than, 0)), undefined, 1, true));
    px.part(INK, (p) => p.slab(c - 34, base - 66 - (navy ? 14 : 0), 68, 66, 1.4, (x) => (x < c - 28 ? CREAM : at(PAL.hien_dai, x < c + 18 ? 0 : 1)), undefined, 1, true));
    px.part(INK_SOFT, (p) => { for (const d of [-54, -47, -40, 36, 43, 50]) p.slab(c + d, base - 54, 4, 54, 0.8, at(PAL.lam_go, d % 2 ? 1 : 0)); });
    dial(px, c, base - 47 - (navy ? 10 : 0), 14, at(PAL.inox, 1));
    board(base - 26, 206, 19, (y) => (navy ? at(PAL.xanh_than, y < base - 23 ? 0 : 1) : y < base - 23 ? CREAM : at(PAL.hien_dai, 0)), at(PAL.inox, 1));
    if (n >= 16) for (const d of [-128, 90]) for (let k = 0; k < 2; k++) px.part(INK, (p) => p.polyFine([[c + d + k * 20, base - 30], [c + d + 16 + k * 20, base - 30], [c + d + 20 + k * 20, base - 8], [c + d + 4 + k * 20, base - 8]], (x, y) => ((x + 200) % 5 < 0.6 || (y + 100) % 6 < 0.6 ? 0xb9d6f0 : 0x4f78ae)));
    return crisp(px);
  }
  // Vòm kính bậc thang viền đồng, Cấp 20 thêm một lớp nan và hoa văn vàng.
  const dome: Pt[] = arc(c, base - 28, 74, 62);
  px.part(INK, (p) => p.poly([...dome, [c + 74, base], [c - 74, base]], at(gold, 1)));
  px.poly([...arc(c, base - 28, 69, 57), [c + 69, base - 4], [c - 69, base - 4]], (x, y) => ((x * 0.7 + y) % 46 < 7 ? 0xe4f2f6 : at(PAL.kinh, y < base - 60 ? 0 : 1)));
  for (const r of n >= 20 ? [52, 34, 16] : [44, 20]) px.path(arc(c, base - 28, r, r * 0.83), at(gold, 0), 1.5);
  for (let k = 1; k < 8; k++) { const a = Math.PI + (k * Math.PI) / 8; px.line(c, base - 28, c + Math.cos(a) * 69, base - 28 + Math.sin(a) * 57, at(gold, k === 4 ? 0 : 1), 1); }
  px.part(INK, (p) => p.ellipse(c, base - 34, 11, 11, at(gold, 0))); F.star(px, c + 0.5, base - 33.5, 7, at(PAL.co_do, 1));
  for (const d of [-1, 1]) { px.part(INK, (p) => { for (const e of n >= 20 ? [0, 14] : [0]) p.slab(c + d * (92 + e) - 5, base - 46, 10, 46, 1.2, (x) => at(PAL.granite, x < c + d * (92 + e) - 1 ? 0 : 1), undefined, 1, true); p.slab(c + d * (n >= 20 ? 99 : 92) - (n >= 20 ? 14 : 8), base - 51, n >= 20 ? 28 : 16, 6, 1.4, at(gold, 1)); }); }
  board(base - 25, 190, 19, (y) => (y < base - 22 ? 0xfff0b8 : 0xf7e192), at(gold, 2));
  return crisp(px);
}
/** Tháp đồng hồ sau khối giữa từ Cấp 18; `lit` là mặt đồng hồ đã lên đèn. */
export const TOWER = { w: 92, h: 176 } as const;
export function paintTower(s: Site, lit = false): Px {
  const { w, h } = TOWER, px = finePx(w, h), c = w / 2, gold = PAL.dong_vang, top = 52;
  px.part(INK, (p) => { rod(p, c - 1, 2, 2, 22, PAL.inox); p.poly([[c - 27, top], [c - 17, top - 13], [c - 5, top - 30], [c + 5, top - 30], [c + 17, top - 13], [c + 27, top]], tiles(0, 0, PAL.xanh_than, 7)); });
  px.path([[c - 26, top - 1], [c - 16, top - 13], [c - 4, top - 30]], at(gold, 0), 1); px.path([[c + 26, top - 1], [c + 16, top - 13], [c + 4, top - 30]], at(gold, 1), 1);
  px.part(INK, (p) => p.ellipse(c, top - 32, 3, 3, at(gold, 0)));
  px.part(INK, (p) => p.slab(c - 22, top, 44, h - top, 1.4, (x) => (x < c - 17 ? CREAM : at(PAL.hien_dai, x < c + 12 ? 0 : 1)), undefined, 1, true));
  px.part(INK_SOFT, (p) => { for (const d of [-19, 15]) p.slab(c + d, top + 6, 4, h - top - 10, 0.8, at(s.level >= 20 ? gold : PAL.lam_go, 1)); });
  for (const y of [top, top + 46, top + 96]) px.part(INK, (p) => p.slab(c - 25, y - 2, 50, 5, 1.2, (_, j) => at(gold, j < y ? 0 : 1), undefined, 1, true));
  dial(px, c, top + 24, 14, at(gold, 1)); if (lit) { px.ellipse(c, top + 24, 13, 13, 0xfff3bf); dialHands(px, c, top + 24); }
  for (const y of [top + 56, top + 74]) px.slab(c - 7, y, 14, 13, 1, lit ? 0xfff3bf : at(PAL.kinh, 0), at(gold, 2), 1);
  return crisp(px);
}
const dialHands = (px: Px, cx: number, cy: number): void => { for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6; px.rect(cx + Math.cos(a) * 12 - 0.5, cy + Math.sin(a) * 12 - 0.5, 1, 1, at(PAL.dong_vang, 3)); } px.line(cx, cy, cx - 6, cy - 4.5, at(PAL.xanh_than, 3), 1.5); px.line(cx, cy, cx + 3, cy - 9.5, at(PAL.xanh_than, 3), 1); };

/** Mái che bậc thềm ở đầu hành lang phía sân; gốc hình sát mép trái tòa nhà, chìa ra ngoài. */
export const PORCH_ART = { w: 62, h: ROOM_H } as const;
export function paintPorch(s: Site): Px {
  const { w, h } = PORCH_ART, px = finePx(w, h), n = s.level, y = 48;
  if (n < 4) {
    // Bảng tên gỗ mộc trước sảnh của Cấp 3.
    if (n === 3) { px.part(INK, (p) => { p.curve([[22, 38], [22, 48]], at(PAL.ri_sat, 1), 1); p.curve([[50, 38], [50, 48]], at(PAL.ri_sat, 1), 1); p.curve([[16, 38], [60, 38]], at(PAL.go, 2), 2.4); p.slab(12, 48, 46, 17, 1.4, (_, j) => (Math.floor(j / 4) % 2 ? at(PAL.go, 0) : at(PAL.go, 1)), undefined, 1, true); }); for (const [x, l] of [[18, 34], [24, 22]] as const) px.rect(x, l === 34 ? 53 : 58, l, 1.5, at(PAL.go, 4)); }
    return crisp(px);
  }
  if (n < 13) {
    const lay = n < 7 ? (x: number) => ((x % 6) < 1 ? at(PAL.xi_mang, 2) : at(PAL.xi_mang, 0)) : tiles(0, y - 20, s.tile, 8);
    px.part(INK, (p) => { p.curve([[58, y + 26], [18, y + 1]], at(s.rail.iron, 1), 2); p.poly([[4, y], [w - 2, y - 20], [w - 2, y - 8], [4, y + 6]], lay); p.poly([[4, y + 1], [w - 2, y - 13], [w - 2, y - 8], [4, y + 6]], at(n < 7 ? PAL.xi_mang : s.tile, 2)); });
    if (n < 10) { px.part(INK, (p) => { p.slab(38, y - 42, 20, 14, 2, at(PAL.xi_mang, 1)); }); px.ellipse(48, y - 35, 5, 5, at(PAL.xi_mang, 3)); px.ellipse(48, y - 35, 2, 2, at(PAL.xi_mang, 0)); }
    return crisp(px);
  }
  const navy = n >= 15, rim = n >= 17 ? PAL.dong_vang : PAL.inox;
  px.part(INK, (p) => { p.curve([[16, y - 6], [58, y - 34]], at(rim, 1), 1.6); p.slab(0, y - 8, w, 9, 1.2, (_, j) => (j < y - 5.6 ? at(rim, 0) : navy ? at(PAL.xanh_than, 0) : at(PAL.kinh, 0)), undefined, 1, true); if (navy) p.slab(2, y + 1, w - 2, 4, 0.8, (x) => at(PAL.lam_go, x % 8 < 4 ? 0 : 1)); });
  if (n >= 15) px.tintPoly([[6, y + 5], [w - 4, y + 5], [w, h - 4], [0, h - 4]], 0xfff3bf, 0.1);
  return crisp(px);
}
/** Bậc thềm đầu hành lang nhìn từ trên xuống: mỗi bậc một dải, bậc trong cùng sát nền nhà. */
export const STEPS_ART = { w: 30, h: 36 } as const;
export function paintSteps(s: Site): Px {
  const { w, h } = STEPS_ART, px = finePx(w, h), n = s.level, treads = n < 3 ? 1 : n < 9 ? 2 : 3, mat = n < 9 ? PAL.xi_mang : n < 13 ? PAL.hoa_cuong : PAL.granite;
  for (let k = 0; k < treads; k++) { const x = w - (treads - k) * 9; px.part(INK_SOFT, (p) => p.slab(x, k, 9.5, h - k * 2, 0.8, (i) => (i < x + 2 ? at(mat, 2) : k === treads - 1 ? pale(at(mat, 0), 0.2) : at(mat, 0)), undefined, 1, true)); if (n >= 17) px.rect(x + 2, k + 1, 1, h - k * 2 - 2, at(PAL.dong_vang, 1)); }
  return crisp(px, { corner: false });
}
/** Biển gắn trên cột đầu hành lang và cột sảnh. */
export type PlaqueId = 'dat_chuan' | 'da_khac' | 'huy_hieu' | 'vinh_danh';
export function paintPlaque(id: PlaqueId): Px {
  const px = finePx(30, 40), gold = PAL.dong_vang;
  if (id === 'vinh_danh') { px.part(INK, (p) => p.slab(2, 2, 26, 36, 2, at(PAL.inox, 1))); px.slab(4, 4, 22, 32, 1, at(PAL.xanh_than, 2)); F.star(px, 15, 11, 4, at(gold, 0)); for (let k = 0; k < 4; k++) px.rect(7, 19 + k * 4, k % 2 ? 12 : 16, 1.5, k === 0 ? at(gold, 0) : 0xb8dceb); return crisp(px); }
  if (id === 'huy_hieu') { px.part(INK, (p) => p.ellipse(15, 18, 13, 13, at(gold, 1))); px.ellipse(15, 18, 10.5, 10.5, at(PAL.xanh_than, 0)); px.poly([[8, 22], [15, 24], [22, 22], [22, 15], [15, 17], [8, 15]], CREAM); px.rect(14.5, 16, 1, 8, at(PAL.xanh_than, 2)); F.star(px, 15.5, 11.5, 3.4, at(gold, 0)); return crisp(px); }
  px.part(INK, (p) => p.slab(2, 3, 26, 34, 2, at(gold, id === 'da_khac' ? 1 : 2))); px.slab(4, 5, 22, 30, 1, stonework(4, 5, id === 'da_khac' ? PAL.granite : PAL.hoa_cuong, 30, 40)); F.star(px, 15.5, 13, 4.6, id === 'da_khac' ? at(gold, 0) : at(PAL.co_do, 1));
  for (let k = 0; k < 3; k++) px.rect(8 + (k === 2 ? 3 : 0), 21 + k * 4, k === 2 ? 8 : 14, 1.5, at(id === 'da_khac' ? gold : PAL.hoa_cuong, id === 'da_khac' ? 0 : 3));
  return crisp(px);
}
/** Bảng điện tử chữ hổ phách treo dưới gờ sàn trước sảnh từ Cấp 15. */
export const LED = { w: 190, h: 18 } as const;
export function paintLedBoard(s: Site): Px {
  const px = finePx(LED.w, LED.h);
  px.part(INK, (p) => p.slab(0, 0, LED.w, LED.h, 1.6, at(s.level >= 17 ? PAL.dong_vang : PAL.inox, 1))); px.slab(2, 2, LED.w - 4, LED.h - 4, 0.8, (x, y) => ((x * 2) % 4 < 1 && (y * 2) % 4 < 1 ? 0x3a3440 : 0x262733), undefined, 1, true);
  return crisp(px, { corner: false });
}
/** Hai bồn hoa đối xứng hai bên bậc thềm từ Cấp 8. */
export function paintPorchPlanter(s: Site): Px {
  const px = finePx(38, 34), face = s.level < 9 ? PAL.gach_tau : s.level < 13 ? PAL.hoa_cuong : PAL.granite;
  F.shadow(px, 19, 31, 18, 3);
  clump(px, [[11, 14, 10, 8], [26, 13, 11, 8], [19, 9, 9, 7]], R.leaf, 7, { accent: s.level < 13 ? [0xf7c1d2, 0xde789d, 0xfbe997] : [0xfaf7f0, 0xfbe997], accentRate: 0.4 });
  px.part(INK, (p) => { p.slab(3, 17, 32, 14, 1.4, s.level < 9 ? F.brickwork(3, 17, 8, 4, mixCream(at(face, 1)), () => at(face, 0)) : stonework(3, 17, face, 16, 7), undefined, 1, true); p.slab(1, 15, 36, 4, 1.2, s.level >= 17 ? at(PAL.dong_vang, 1) : pale(at(face, 0), 0.35)); });
  return crisp(px);
}
const mixCream = (c: Hex): Hex => pale(c, 0.45);
