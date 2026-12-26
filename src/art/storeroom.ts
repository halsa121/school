import { crisp } from './crisp';
import * as F from './furniture';
import { at } from './masonry';
import { CREAM, PAL } from './palette';
import { finePx, hash2, mixHex, smoothNoise, type Hex, type Pt, type Px } from './px';
import { INK, INK_SOFT } from './ramps';

const FL = F.FLOOR_LINE, H = F.ROOM_H, WARM = 0xfce9b8;
/** Nhà kho: một trạng thái duy nhất, không nâng cấp. Kệ thép, bó cọc tre, rổ bóng; cửa sau để trống; chừa chỗ cho chồng ghế gỗ, bục và giá treo dụng cụ vẽ riêng, đèn chao sắt treo giữa. */
export function paintStoreroom(w: number, open = false): Px {
  const px = finePx(w, H), k = PAL.kho, steel = PAL.ke_thep, box = PAL.carton;
  px.slab(0, 0, w, FL, 0, (x, y) => { const v = smoothNoise(x / 34, y / 22, 3); return y > FL - 24 ? at(k, 2) : y > FL - 26 ? at(k, 0) : v > 0.66 ? mixHex(at(k, 1), at(k, 2), 0.3) : v < 0.34 ? at(k, 0) : at(k, 1); }, undefined, 1, true);
  px.slab(0, FL, w, H - FL, 0, (x, y) => { const v = smoothNoise(x / 30, y / 9, 8); return v > 0.68 ? at(PAL.xi_mang, 1) : at(PAL.xi_mang, 0); }, undefined, 1, true);
  for (const y of [FL + 22, FL + 50]) px.rect(0, y, w, 0.6, at(PAL.xi_mang, 2)); for (let x = 30; x < w + 40; x += 62) px.line(x, FL, x - 26, H, at(PAL.xi_mang, 2), 0.6);
  for (const [deep, a] of [[2, 0.14], [6, 0.08]] as const) px.tintRect(0, FL, w, deep, 0x252a40, a);
  // Ô chớp trên cao và vệt nắng xiên.
  const vx = w - 78; px.part(INK, (p) => p.slab(vx, 26, 44, 18, 1.2, at(steel, 1))); for (let y = 29; y < 42; y += 3) px.rect(vx + 3, y, 38, 1.5, (x) => (x % 6 < 1 ? at(steel, 2) : 0xcfe9f5));
  px.tintPoly([[vx + 4, 44], [vx + 40, 44], [vx - 6, FL + 34], [vx - 62, FL + 34]], WARM, 0.16);
  // Mạng nhện mảnh ở góc trần.
  for (const [a, b] of [[14, 2], [10, 9], [2, 13]] as const) px.line(0, 0, a, b, 0xe2e0d8, 0.5); px.curve([[8, 1], [6, 6], [1, 8]], 0xe2e0d8, 0.5);
  // Cửa sau hai cánh xanh đậm: đóng thì móc khóa, mở thì thấy ngõ gạch và khóm lá phía sau.
  const dx = 92, green = PAL.sat_xanh; px.part(INK, (p) => p.slab(dx, 34, 62, FL - 34, 1.4, at(green, 2)));
  if (open) {
    px.rect(dx + 3, 37, 56, FL - 37, 0xcfe9f5);
    px.slab(dx + 3, 62, 56, FL - 62, 0, (x, y) => { const row = Math.floor((y - 62) / 6); return (y - 62) % 6 < 1 || (x + (row % 2) * 6) % 12 < 1 ? at(PAL.gach_tau, 1) : hash2(Math.floor((x + (row % 2) * 6) / 12), row) > 0.6 ? 0xd8a48e : at(PAL.gach_tau, 0); }, undefined, 1, true);
    for (const [x, r] of [[dx + 12, 8], [dx + 23, 6], [dx + 49, 9]] as const) { px.ellipse(x, 62, r, r * 0.7, at(PAL.la, 2)); px.ellipse(x - 1, 60, r * 0.7, r * 0.45, at(PAL.la, 1)); }
    for (const [hinge, side] of [[dx + 3, 1], [dx + 59, -1]] as const) { px.part(INK, (p) => p.poly([[hinge, 36], [hinge + side * 9, 40], [hinge + side * 9, FL + 5], [hinge, FL - 1]], at(green, 1))); px.line(hinge + side * 7.5, 43, hinge + side * 7.5, FL + 1, at(green, 0), 1); }
  } else {
    for (const x of [dx + 3, dx + 32]) { px.slab(x, 37, 27, FL - 39, 0.8, (i, j) => (i < x + 2 || j < 39 ? at(green, 0) : at(green, 1)), undefined, 1, true); px.slab(x + 5, 43, 17, 26, 0.8, null, at(green, 3), 0.7); px.slab(x + 5, 76, 17, FL - 84, 0.8, null, at(green, 3), 0.7); }
    px.part(INK, (p) => { p.ring(dx + 31, 74, 2.6, 3, 1, at(PAL.inox, 0)); p.slab(dx + 28, 75, 6.5, 6, 1, at(PAL.dong_vang, 1)); });
  }

  // Cụm 1: kệ thép ba tầng sát tường trái, phía trước chừa chỗ xếp ghế.
  const sx = 9, sw = 74, sb = FL + 30; F.shadow(px, sx + sw / 2, sb, sw / 2 + 2, 3);
  px.part(INK, (p) => { for (const x of [sx, sx + sw - 4]) p.slab(x, FL - 60, 4, sb - FL + 60, 0.8, (_, j) => (j % 6 < 1.4 ? at(steel, 3) : at(steel, 1)), undefined, 1, true); });
  const carton = (x: number, base: number, bw: number, bh: number, label = true) => { px.part(INK, (p) => p.slab(x, base - bh, bw, bh, 0.8, (i) => (i < x + bw * 0.3 ? at(box, 0) : at(box, 1)), undefined, 1, true)); px.rect(x, base - bh + 3, bw, 1, at(box, 2)); if (label) { px.slab(x + bw / 2 - 4, base - bh / 2 - 1, 8, 5, 0.5, CREAM); px.rect(x + bw / 2 - 2.5, base - bh / 2 + 1, 5, 1, at(box, 3)); } };
  for (const y of [FL - 40, FL - 12, sb - 5]) px.part(INK, (p) => p.slab(sx - 1, y, sw + 2, 3.4, 0.8, (_, j) => (j < y + 1.2 ? at(steel, 0) : at(steel, 1)), undefined, 1, true));
  carton(sx + 6, FL - 40, 21, 15); carton(sx + 29, FL - 40, 18, 12); carton(sx + 49, FL - 40, 19, 16);
  // Thùng đồ lễ hội: đèn ông sao và dây cờ thò ra.
  F.star(px, sx + 17, FL - 31, 7.4, at(PAL.co_do, 0)); F.star(px, sx + 17, FL - 31, 3.4, 0xfbe997); px.curve([[sx + 25, FL - 27], [sx + 34, FL - 21], [sx + 40, FL - 26]], at(PAL.tre, 2), 0.7); for (const [i, x] of [sx + 27, sx + 32, sx + 37].entries()) px.poly([[x, FL - 24], [x + 4, FL - 23], [x + 2, FL - 18]], [0xf26e57, 0xfbe997, 0x74b570][i] as Hex);
  carton(sx + 6, FL - 12, 32, 13, false); px.part(INK_SOFT, (p) => { for (let i = 0; i < 3; i++) p.slab(sx + 44, FL - 17 - i * 4.4, 14, 4, 0.6, i % 2 ? 0xcfe9f5 : CREAM); p.slab(sx + 60, FL - 22, 8, 10, 1.6, 0xf7c1d2); });
  for (const [i, x] of [sx + 7, sx + 19].entries()) px.part(INK, (p) => { p.slab(x, sb - 21, 10, 16, 2, (_, j) => (j > sb - 15 ? CREAM : at([PAL.chop_xanh, PAL.co_do][i] ?? steel, 0)), undefined, 1, true); p.slab(x + 3, sb - 24, 4, 4, 1, at(PAL.xanh_than, 1)); }); for (const [x, y] of [[33, 5], [41, 5], [49, 5], [37, 12], [45, 12]] as const) { px.ellipse(sx + x + 3, sb - y - 3.6, 3.8, 3.8, CREAM, INK_SOFT); px.ellipse(sx + x + 3, sb - y - 3.6, 1.2, 1.2, at(box, 1)); } carton(sx + 56, sb - 5, 13, 14);

  // Cụm 2: bó cọc tre buộc dây cạnh cửa, rổ bóng đan lưới ở góc trước.
  px.part(INK, (p) => { for (let i = 0; i < 3; i++) p.curve([[160 + i * 2.6, FL + 3], [162 + i * 2.8, FL - 74 + i * 5]], at(PAL.tre, i % 2), 2.4); }); px.part(INK, (p) => p.slab(157, FL - 12, 13, 7, 3, (x) => at(PAL.la, x % 6 < 3 ? 1 : 2), undefined, 1, true));
  const bx = 192, by = FL + 32; F.shadow(px, bx + 17, by + 31, 18, 3);
  px.part(INK, (p) => p.slab(bx, by, 34, 30, 1.4, at(PAL.xanh_than, 0))); for (let i = 0; i < 6; i++) F.ball(px, bx + 6 + (i % 3) * 11, by + 3 - Math.floor(i / 3) * 7, 5, [0xf2a744, CREAM, 0xf26e57, 0xfbe997, 0x9fc6e0, 0xf2a744][i] as Hex);
  px.slab(bx + 1.5, by + 6, 31, 22, 0.6, (x, y) => ((x + y) % 7 < 1 || (x - y + 300) % 7 < 1 ? at(PAL.inox, 1) : at(PAL.xanh_than, 1)), undefined, 1, true);
  // Cụm 3: biển sàn trơn xếp gọn ở góc phải, nhường lối vào giá treo dụng cụ.
  const sx2 = w - 17, sy = FL + 62; F.shadow(px, sx2, sy - 1, 12, 2.4);
  px.part(INK, (p) => p.poly([[sx2 - 10, sy], [sx2 - 4, sy - 28], [sx2 + 4, sy - 28], [sx2 + 10, sy]] as Pt[], at(PAL.dong_vang, 0))); px.poly([[sx2, sy - 22], [sx2 - 4.5, sy - 13], [sx2 + 4.5, sy - 13]], at(PAL.dong_vang, 3)); px.rect(sx2 - 0.5, sy - 19, 1.5, 3, 0xfbe997); for (const d of [9, 5]) px.rect(sx2 - 5, sy - d, 10, 1.5, at(PAL.dong_vang, 3));

  // Đèn chao sắt giữa phòng, quầng sáng ấm hai nấc.
  const cx = w / 2 - 6; px.tintPoly([[cx - 9, 24], [cx + 9, 24], [cx + 46, FL + 8], [cx - 46, FL + 8]], WARM, 0.14); px.tintEllipse(cx, 26, 20, 12, WARM, 0.3); px.rect(cx - 0.5, 0, 1, 13, at(steel, 3)); px.part(INK, (p) => p.poly([[cx - 3, 12], [cx + 3, 12], [cx + 11, 22], [cx - 11, 22]], (x) => at(PAL.xanh_than, x < cx ? 0 : 1))); px.slab(cx - 7, 21, 14, 4, 2, WARM);
  for (let i = 0; i < 3; i++) px.rect(vx - 14 + hash2(i, 5) * 34, 66 + i * 14, 1, 1, CREAM);
  return crisp(px, { corner: false });
}
