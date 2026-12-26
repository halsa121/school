import { crisp } from './crisp';
import * as F from './furniture';
import { at, pale, rod } from './masonry';
import { CREAM, PAL } from './palette';
import { finePx, hash2, mixHex, smoothNoise, type Hex, type Pt, type Px } from './px';
import { INK, INK_SOFT } from './ramps';

const FL = F.FLOOR_LINE, H = F.ROOM_H, WARM = 0xfce9b8;
/** Nhà kho: một trạng thái duy nhất, không nâng cấp. Bốn cụm đồ xếp gọn, đèn chao sắt treo giữa. */
export function paintStoreroom(w: number): Px {
  const px = finePx(w, H), k = PAL.kho, wood = PAL.go, steel = PAL.ke_thep, box = PAL.carton;
  px.slab(0, 0, w, FL, 0, (x, y) => { const v = smoothNoise(x / 34, y / 22, 3); return y > FL - 24 ? at(k, 2) : y > FL - 26 ? at(k, 0) : v > 0.66 ? mixHex(at(k, 1), at(k, 2), 0.3) : v < 0.34 ? at(k, 0) : at(k, 1); }, undefined, 1, true);
  px.slab(0, FL, w, H - FL, 0, (x, y) => { const v = smoothNoise(x / 30, y / 9, 8); return v > 0.68 ? at(PAL.xi_mang, 1) : at(PAL.xi_mang, 0); }, undefined, 1, true);
  for (const y of [FL + 22, FL + 50]) px.rect(0, y, w, 0.6, at(PAL.xi_mang, 2)); for (let x = 30; x < w + 40; x += 62) px.line(x, FL, x - 26, H, at(PAL.xi_mang, 2), 0.6);
  for (const [deep, a] of [[2, 0.14], [6, 0.08]] as const) px.tintRect(0, FL, w, deep, 0x252a40, a);
  // Ô chớp trên cao và vệt nắng xiên.
  const vx = w - 78; px.part(INK, (p) => p.slab(vx, 26, 44, 18, 1.2, at(steel, 1))); for (let y = 29; y < 42; y += 3) px.rect(vx + 3, y, 38, 1.5, (x) => (x % 6 < 1 ? at(steel, 2) : 0xcfe9f5));
  px.tintPoly([[vx + 4, 44], [vx + 40, 44], [vx - 6, FL + 34], [vx - 62, FL + 34]], WARM, 0.16);
  // Mạng nhện mảnh ở góc trần.
  for (const [a, b] of [[14, 2], [10, 9], [2, 13]] as const) px.line(0, 0, a, b, 0xe2e0d8, 0.5); px.curve([[8, 1], [6, 6], [1, 8]], 0xe2e0d8, 0.5);
  // Cửa hai cánh xanh đậm, ổ khóa móc.
  const dx = 92; px.part(INK, (p) => p.slab(dx, 34, 62, FL - 34, 1.4, at(PAL.sat_xanh, 2))); for (const x of [dx + 3, dx + 32]) { px.slab(x, 37, 27, FL - 39, 0.8, (i, j) => (i < x + 2 || j < 39 ? at(PAL.sat_xanh, 0) : at(PAL.sat_xanh, 1)), undefined, 1, true); px.slab(x + 5, 43, 17, 26, 0.8, null, at(PAL.sat_xanh, 3), 0.7); px.slab(x + 5, 76, 17, FL - 84, 0.8, null, at(PAL.sat_xanh, 3), 0.7); }
  px.part(INK, (p) => { p.ring(dx + 31, 74, 2.6, 3, 1, at(PAL.inox, 0)); p.slab(dx + 28, 75, 6.5, 6, 1, at(PAL.dong_vang, 1)); });

  // Cụm 1: bàn ghế xếp chồng ngược, bảng xanh dựng tường, quạt dự phòng.
  px.part(INK, (p) => { p.poly([[6, 60], [58, 56], [62, FL + 6], [8, FL + 8]], at(wood, 1)); }); px.poly([[9, 63], [55, 59.5], [58, FL + 2], [11, FL + 4]], at(PAL.chop_xanh, 2));
  px.curve([[18, 78], [30, 74], [40, 80]], pale(at(PAL.chop_xanh, 0), 0.4), 0.8);
  F.shadow(px, 40, FL + 40, 38, 5);
  for (const [i, y] of [FL + 38, FL + 14].entries()) { px.part(INK, (p) => { p.slab(10 + i * 3, y - 22, 54, 5, 1.2, at(wood, 0)); for (const x of [13 + i * 3, 56 + i * 3]) p.slab(x, y - 18, 3.4, 18, 0.8, at(wood, 1)); p.rect(16 + i * 3, y - 12, 42, 2, at(wood, 2)); }); }
  for (const x of [18, 42]) px.part(INK, (p) => { p.slab(x, FL - 14, 17, 4, 1, at(wood, 0)); for (const d of [1, 13]) p.slab(x + d, FL - 31, 2.6, 18, 0.8, at(wood, 1)); p.slab(x + 1, FL - 32, 15, 4, 1, at(wood, 1)); });
  px.part(INK, (p) => { p.slab(76, FL + 8, 3, 26, 1, at(PAL.inox, 2)); p.slab(69, FL + 32, 17, 3, 1.4, at(PAL.xanh_than, 0)); p.ellipse(77.5, FL, 10, 10, at(PAL.inox, 1)); }); px.ellipse(77.5, FL, 8, 8, 0xe4f2f6); for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.4; px.ellipse(77.5 + Math.cos(a) * 3.6, FL + Math.sin(a) * 3.6, 3.2, 3.2, at(PAL.chop_xanh, 0)); } px.ellipse(77.5, FL, 1.6, 1.6, at(PAL.xanh_than, 1));

  // Cụm 2: kệ thép ba tầng.
  const sx = 98, sw = 74, sb = FL + 30; F.shadow(px, sx + sw / 2, sb, sw / 2 + 2, 3);
  px.part(INK, (p) => { for (const x of [sx, sx + sw - 4]) p.slab(x, FL - 60, 4, sb - FL + 60, 0.8, (_, j) => (j % 6 < 1.4 ? at(steel, 3) : at(steel, 1)), undefined, 1, true); });
  const carton = (x: number, base: number, bw: number, bh: number, label = true) => { px.part(INK, (p) => p.slab(x, base - bh, bw, bh, 0.8, (i) => (i < x + bw * 0.3 ? at(box, 0) : at(box, 1)), undefined, 1, true)); px.rect(x, base - bh + 3, bw, 1, at(box, 2)); if (label) { px.slab(x + bw / 2 - 4, base - bh / 2 - 1, 8, 5, 0.5, CREAM); px.rect(x + bw / 2 - 2.5, base - bh / 2 + 1, 5, 1, at(box, 3)); } };
  for (const y of [FL - 40, FL - 12, sb - 5]) px.part(INK, (p) => p.slab(sx - 1, y, sw + 2, 3.4, 0.8, (_, j) => (j < y + 1.2 ? at(steel, 0) : at(steel, 1)), undefined, 1, true));
  carton(sx + 6, FL - 40, 21, 15); carton(sx + 29, FL - 40, 18, 12); carton(sx + 49, FL - 40, 19, 16);
  // Thùng đồ lễ hội: đèn ông sao và dây cờ thò ra.
  F.star(px, sx + 17, FL - 31, 7.4, at(PAL.co_do, 0)); F.star(px, sx + 17, FL - 31, 3.4, 0xfbe997); px.curve([[sx + 25, FL - 27], [sx + 34, FL - 21], [sx + 40, FL - 26]], at(PAL.tre, 2), 0.7); for (const [i, x] of [sx + 27, sx + 32, sx + 37].entries()) px.poly([[x, FL - 24], [x + 4, FL - 23], [x + 2, FL - 18]], [0xf26e57, 0xfbe997, 0x74b570][i] as Hex);
  carton(sx + 6, FL - 12, 32, 13, false); px.part(INK_SOFT, (p) => { for (let i = 0; i < 3; i++) p.slab(sx + 44, FL - 17 - i * 4.4, 14, 4, 0.6, i % 2 ? 0xcfe9f5 : CREAM); p.slab(sx + 60, FL - 22, 8, 10, 1.6, 0xf7c1d2); });
  for (const [i, x] of [sx + 7, sx + 19].entries()) px.part(INK, (p) => { p.slab(x, sb - 21, 10, 16, 2, (_, j) => (j > sb - 15 ? CREAM : at([PAL.chop_xanh, PAL.co_do][i] ?? steel, 0)), undefined, 1, true); p.slab(x + 3, sb - 24, 4, 4, 1, at(PAL.xanh_than, 1)); }); for (const [x, y] of [[33, 5], [41, 5], [49, 5], [37, 12], [45, 12]] as const) { px.ellipse(sx + x + 3, sb - y - 3.6, 3.8, 3.8, CREAM, INK_SOFT); px.ellipse(sx + x + 3, sb - y - 3.6, 1.2, 1.2, at(box, 1)); } carton(sx + 56, sb - 5, 13, 14);

  // Cụm 3: rổ bóng, xô vợt, dây kéo co, cọc tiêu, đệm nhảy cao, bạt và cọc tre.
  const bx = 178; px.part(INK, (p) => p.slab(bx, FL - 2, 36, 34, 1.4, at(PAL.xanh_than, 0))); for (let i = 0; i < 6; i++) F.ball(px, bx + 7 + (i % 3) * 11, FL + 2 - Math.floor(i / 3) * 8, 5.4, [0xf2a744, CREAM, 0xf26e57, 0xfbe997, 0x9fc6e0, 0xf2a744][i] as Hex); px.slab(bx + 2, FL + 5, 32, 25, 0.6, (x, y) => ((x + y) % 7 < 1 || (x - y + 300) % 7 < 1 ? at(PAL.inox, 1) : at(PAL.xanh_than, 1)), undefined, 1, true);
  for (const [i, x] of [bx + 42, bx + 53].entries()) px.part(INK, (p) => { p.poly([[x - 1.5, FL + 6], [x + 1.5, FL + 6], [x + 6, FL + 24], [x - 6, FL + 24]], (_, j) => (Math.floor((j - FL) / 5) % 2 ? CREAM : at(PAL.co_do, i ? 1 : 0))); p.slab(x - 8, FL + 23, 16, 3, 0.8, at(PAL.co_do, 1)); });
  px.part(INK, (p) => { p.ring(bx + 14, FL + 46, 9, 12, 5, at(PAL.tre, 1)); }); px.ring(bx + 14, FL + 46, 9.5, 11, 1, at(PAL.tre, 3)); px.rect(bx + 13, FL + 33.5, 3, 5, at(PAL.co_do, 0));
  px.part(INK, (p) => { for (const [i, y] of [FL + 50, FL + 41].entries()) p.slab(108 + i * 3, y, 58 - i * 4, 9, 2.4, (_, j) => (j < y + 2 ? pale(at(PAL.xanh_than, 0), 0.3) : at(i ? PAL.chop_xanh : PAL.xanh_than, 0)), undefined, 1, true); });
  px.part(INK, (p) => { for (let i = 0; i < 4; i++) p.curve([[165 + i * 4, FL + 4], [170 + i * 4.4, FL - 74 + i * 5]], at(PAL.tre, i % 2), 2.8); }); px.part(INK, (p) => p.slab(162, FL - 8, 20, 10, 4.4, (x) => at(PAL.la, x % 6 < 3 ? 1 : 2), undefined, 1, true));

  // Cụm 4: thang chữ A, bó đèn tuýp, chổi, cây lau, hộp đồ nghề, biển sàn trơn.
  const lx = w - 26, foot = FL + 34; px.part(INK, (p) => { p.curve([[lx - 12, foot], [lx, FL - 60]], at(PAL.inox, 0), 3); p.curve([[lx + 14, foot], [lx + 2, FL - 60]], at(PAL.inox, 1), 3); for (let i = 1; i < 6; i++) { const t = i / 6; p.rect(lx - 12 * (1 - t), foot - (foot - FL + 60) * t, 26 * (1 - t) + 2, 2.4, at(PAL.inox, 1)); } p.slab(lx - 3, FL - 63, 8, 4, 1, at(PAL.co_do, 0)); });
  px.part(INK, (p) => { for (let i = 0; i < 4; i++) p.slab(w - 9 + (i % 2) * 3, FL - 46 + i * 2, 3, 56, 1.4, CREAM); p.slab(w - 11, FL - 22, 11, 3, 0.8, at(PAL.dong_vang, 1)); });
  px.part(INK, (p) => { rod(p, w - 48, FL - 50, 2.4, 62, wood); rod(p, w - 55, FL - 46, 2.4, 58, PAL.inox); }); px.part(INK, (p) => { p.poly([[w - 53, FL + 10], [w - 41, FL + 10], [w - 39, FL + 24], [w - 55, FL + 24]], at(PAL.tre, 0)); }); for (let x = w - 53; x < w - 41; x += 2.4) px.line(x + 1, FL + 13, x, FL + 23, at(PAL.tre, 2), 0.6);
  px.part(INK, (p) => { p.poly([[w - 66, FL + 26], [w - 48, FL + 26], [w - 51, FL + 42], [w - 63, FL + 42]], at(PAL.chop_xanh, 0)); p.ring(w - 57, FL + 26, 8, 9, 1, at(PAL.inox, 1)); p.slab(w - 40, FL + 36, 26, 14, 1.6, at(PAL.co_do, 1)); p.slab(w - 40, FL + 34, 26, 5, 1.6, at(PAL.co_do, 0)); p.slab(w - 32, FL + 29, 10, 5, 2, null, at(PAL.xanh_than, 1), 1.4); }); px.slab(w - 29, FL + 38, 4, 4, 0.6, at(PAL.inox, 0));
  px.part(INK, (p) => p.poly([[w - 88, FL + 60], [w - 82, FL + 32], [w - 74, FL + 32], [w - 68, FL + 60]] as Pt[], at(PAL.dong_vang, 0))); px.poly([[w - 78, FL + 38], [w - 82.5, FL + 47], [w - 73.5, FL + 47]], at(PAL.dong_vang, 3)); px.rect(w - 78.5, FL + 41, 1.5, 3, 0xfbe997); for (const y of [51, 55]) px.rect(w - 83, FL + y, 10, 1.5, at(PAL.dong_vang, 3));

  // Đèn chao sắt giữa phòng, quầng sáng ấm hai nấc.
  const cx = w / 2 - 6; px.tintPoly([[cx - 9, 24], [cx + 9, 24], [cx + 46, FL + 8], [cx - 46, FL + 8]], WARM, 0.14); px.tintEllipse(cx, 26, 20, 12, WARM, 0.3); px.rect(cx - 0.5, 0, 1, 13, at(steel, 3)); px.part(INK, (p) => p.poly([[cx - 3, 12], [cx + 3, 12], [cx + 11, 22], [cx - 11, 22]], (x) => at(PAL.xanh_than, x < cx ? 0 : 1))); px.slab(cx - 7, 21, 14, 4, 2, WARM);
  for (let i = 0; i < 3; i++) px.rect(vx - 14 + hash2(i, 5) * 34, 66 + i * 14, 1, 1, CREAM);
  return crisp(px, { corner: false });
}
