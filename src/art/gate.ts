import { WORLD } from '../engine/worldLayout';
import { crisp } from './crisp';
import * as F from './furniture';
import { arc, at, bougainvillea, bricks, ironSpan, lowWall, pale, plaster, rod, smallPost, stonework, tileCap, tiles, weather } from './masonry';
import { CREAM, PAL } from './palette';
import { clump, finePx, hash2, mixHex, roundCorners, smoothNoise, type Hex, type Pt, type Px, type Ramp } from './px';
import { INK, INK_SOFT, R } from './ramps';
import { gateIron, type Site } from './site';

/**
 * Mặt tiền trường: hai trụ lớn ốp đá, dầm ngang mang biển tên với đường gờ uốn cong ở giữa để gắn huy hiệu,
 * cổng sắt hai cánh mở vào trong, cổng phụ có mái ngói nhỏ và hàng rào song sắt có hoa giấy.
 * Gốc sprite đặt ở `GATE_ORIGIN`, chân tường ở dòng 149.
 */
export const GATE_ORIGIN = { x: 0, y: 548 } as const;
/** Khoảng đặt chữ trên biển, tọa độ thế giới. */
export const GATE_SIGN = { cx: 245.5, y: 591, w: 176 } as const;
/** Bề rộng và mép trên của băng rôn theo từng cấp cổng: nằm lọt lòng hai trụ, dưới mọi biển phụ và bảng chữ chạy. */
export const gateSpan = (level: number): { w: number; y: number } => ({ w: level < 3 ? 168 : level < 13 ? 178 : 184, y: level < 4 ? 616 : level < 6 ? 618 : level < 10 ? 619 : level < 13 ? 628 : level < 15 ? 620 : level < 17 ? 629 : 620 });
/** Tâm huy hiệu trường trên đỉnh dầm, tọa độ thế giới. */
export const GATE_LOGO = { cx: 245, cy: 572 } as const;
/** Hàng rào chạy từ đầu sân tới mép hành lang Tầng 1; trụ cuối cũng là trụ đầu của lan can hành lang. */
export const FENCE_END = WORLD.corridorX - 20;
const GATE_W = FENCE_END + 24, FENCE_POSTS = [50, 480, 540, 600, 660, 720, 780, FENCE_END];
export function paintGate(s: Site): Px {
  const px = finePx(GATE_W, 156), n = s.level, base = 149, mid = 245, iron = gateIron(s), gold = PAL.dong_vang;
  const trim: Ramp = s.tile, footing = n < 8 ? PAL.xi_mang : n === 8 ? PAL.gach_tau : n < 13 ? PAL.hoa_cuong : PAL.granite;
  const foot = (x: number, w: number, h: number) => { if (n < 3) return; px.part(INK, (p) => p.slab(x - 1.5, base - h, w + 3, h, n >= 13 ? 1.2 : 2.4, n === 8 ? bricks(x, base - h, footing, 9, 4) : n < 8 ? (_, j) => (j < base - h + 2 ? CREAM : at(footing, 0)) : stonework(x - 1.5, base - h + 2, footing, 13, 8), undefined, 1, true)); };

  // Hàng rào hai bên đồng bộ với cổng.
  const fence = (x0: number, x1: number) => { ironSpan(px, x0 + 5, x1 - 2, 95, 128, 9, s, iron); lowWall(px, x0, x1, 128, base + 1, 30, s); };
  fence(0, 118); fence(418, FENCE_END + 1);
  for (const x of FENCE_POSTS) smallPost(px, x, 95, 12, base, s);
  px.slab(152, base - 1, 186, 1.8, 0.9, at(footing, 2)); if (n >= 3) px.slab(152, base - 1, 186, 0.6, 0.3, CREAM);
  // Bảng gắn trên rào: khẩu hiệu nhỏ Cấp 8, tủ tin Cấp 10, bảng văn hóa Cấp 12.
  if (n >= 8) px.part(INK, (p) => { p.slab(424, 101, 48, 20, 1.6, n >= 10 ? at(iron, 1) : CREAM); p.slab(426, 103, 44, 16, 0.8, n >= 10 ? 0xcfe9f5 : at(PAL.co_do, 1)); });
  if (n >= 8 && n < 10) for (const [x, w] of [[431, 34], [436, 24]] as const) px.rect(x, w === 34 ? 107 : 112, w, 2, 0xfbe997);
  if (n >= 10) for (let k = 0; k < 4; k++) px.slab(428 + k * 10.5, 105 + (k % 2), 8.5, 11, 0.6, [CREAM, 0xfbe997, 0xfac3c8, 0xa9de9b][k] as Hex, at(PAL.xi_mang, 2), 0.5);

  // Cổng phụ cho người đi bộ, có từ Cấp 7; trước đó là một nhịp rào có cửa nhỏ.
  px.part(INK, (p) => { for (let i = 0; i < 4; i++) { const x = 392 + i * 3.4; rod(p, x, 106 - i * 0.6, 1.4, base - 108 - i * 1.4, iron); } p.curve([[392, 117], [403, 114]], at(iron, 0), 1.4); p.curve([[392, 136], [403, 132]], at(iron, 0), 1.4); if (n >= 2) rod(p, 371, 100, 34, 3.4, iron); });
  smallPost(px, 405, 92, 13, base, s); foot(405, 13, 14);
  if (n >= 7 && n < 13) {
    if (n >= 11) px.part(INK, (p) => p.poly([...arc(387, 100, 20, 15), [404, 100], ...arc(387, 100, 15, 10, Math.PI * 2, Math.PI)], at(s.wall, 0)));
    px.part(INK, (p) => p.polyFine(roundCorners([[366, n >= 11 ? 90 : 100], [373, n >= 11 ? 78 : 88], [401, n >= 11 ? 78 : 88], [408, n >= 11 ? 90 : 100]], 1.6), tiles(367, n >= 11 ? 78 : 88, trim, 5)));
  }
  if (n >= 13) px.part(INK, (p) => { p.slab(366, 90, 54, 6, 1.2, (_, j) => (j < 92 ? at(n >= 17 ? gold : PAL.inox, 0) : at(n >= 15 ? PAL.xanh_than : PAL.hien_dai, 0)), undefined, 1, true); if (n >= 13) p.slab(370, 96, 34, 3, 0.8, (x) => at(PAL.lam_go, x % 6 < 3 ? 0 : 1)); });

  gateBeam(px, s, mid);
  for (const x of [119, 339]) gatePillar(px, s, x, base, foot, x > mid);
  // Cấp 20: cột đôi viền đồng đứng nép phía ngoài hai trụ chính.
  if (n >= 17) for (const x of [107, 375]) { px.part(INK, (p) => p.slab(x, 56, 9, base - 56, 1.2, (i) => at(PAL.granite, i < x + 3 ? 0 : 1), undefined, 1, true)); px.part(INK, (p) => { p.slab(x - 2, 51, 13, 6, 1.2, at(gold, 1)); p.slab(x - 2, base - 12, 13, 12, 1.2, at(gold, n >= 20 ? 1 : 2)); }); if (n >= 20) px.rect(x + 4, 60, 1.5, base - 76, at(gold, 0)); }

  // Hoa giấy bắt đầu trổ từ Cấp 6; trường làng thì cỏ dại ôm chân rào.
  if (n === 1 || n === 2) for (let i = 0; i < 40; i++) { const x = hash2(i, 5) * FENCE_END; if (x > 114 && x < 380) continue; for (let k = -1; k <= 1; k++) px.curve([[x, base], [x + k * 2.4, base - 4 - hash2(i, 6) * (n === 1 ? 7 : 3)]], at(PAL.la, k === 0 ? 0 : 2), 1); }
  if (n >= 6) {
    const rich = n >= 13 ? [446, 636, 822] : [446, 514, 574, 636, 696, 757, 822];
    bougainvillea(px, [[20, 101, 22, 10], [90, 100, 20, 9], [8, 114, 12, 8], [100, 112, 9, 7]], 13);
    for (const [i, x] of rich.entries()) if (n < 8 || n >= 13 || x > 500) bougainvillea(px, [[x, 101, 20 - (i % 3) * 2, 9], [x + (i % 2 ? 10 : -8), 112, 10, 7]], 29 + i * 7);
    bougainvillea(px, [[FENCE_END - 4, 104, 9, 8], [FENCE_END + 2, 116, 7, 6]], 83);
  }
  if (n >= 18) { px.part(INK, (p) => { for (const x of [548, 586]) p.slab(x, 74, 3, 54, 1, at(PAL.lam_go, 2)); for (let k = 0; k < 6; k++) p.slab(541 + k * 9, 69, 3, 9, 0.8, at(PAL.lam_go, k % 2 ? 0 : 1)); p.slab(539, 74, 56, 3.4, 1, at(PAL.lam_go, 0)); }); clump(px, [[552, 72, 13, 6], [578, 71, 14, 6]], R.leaf, 61); }
  return crisp(px);
}

/** Dầm ngang mang biển tên và chỗ gắn huy hiệu; dáng đổi theo giai đoạn. */
function gateBeam(px: Px, s: Site, mid: number): void {
  const n = s.level, trim = s.tile, gold = PAL.dong_vang, iron = gateIron(s), [b0, b1, b2] = s.board;
  const plate = (rim: Hex) => { px.part(INK, (p) => p.slab(153, 42.5, 185, 23, n >= 13 ? 2 : 5, rim)); px.slab(155, 44.5, 181, 19, n >= 13 ? 1.2 : 3.6, (_, y) => (y < 46.5 ? pale(b0, 0.3) : y < 56 ? b0 : y < 61 ? b1 : b2), undefined, 1, true); };
  /** Đế tròn sau huy hiệu trường. */
  const mount = (rim: Hex, face: Hex) => px.part(INK, (p) => { p.ellipse(mid - 0.5, 24, 22, 22, rim); p.ellipse(mid - 0.5, 24, 19.5, 19.5, face); });
  if (n < 4) {
    // Một thanh xà và tấm biển gỗ mộc treo dây.
    px.part(INK, (p) => { p.slab(124, 34, 244, 6, 1.6, n === 1 ? at(PAL.go, 2) : at(PAL.xi_mang, 0)); for (const x of [176, 312]) p.slab(x, 38, 2, 7, 0.8, at(iron, 1)); });
    mount(at(PAL.go, 2), at(PAL.go, 0));
    px.part(INK, (p) => p.slab(153, 42.5, 185, 23, 1.6, (x, y) => { const k = Math.floor((y - 42) / 5.6); return (y - 42) % 5.6 < 0.7 ? at(PAL.go, 3) : smoothNoise(x / 22, k * 3, 7) > 0.6 ? b1 : k % 2 ? b0 : pale(b0, 0.1); }, undefined, 1, true));
    return;
  }
  if (n < 6) {
    // Biển nền xanh chữ kem trên khung bê tông thẳng.
    px.part(INK, (p) => p.slab(122, 38, 246, 31, 1.6, (_, y) => (y < 41 ? CREAM : y > 66 ? at(s.wall, 2) : at(s.wall, 0)), undefined, 1, true)); mount(at(s.wall, 1), CREAM); plate(CREAM);
    return;
  }
  if (n < 13) {
    const crest = (x: number) => { const d = Math.abs(x - mid); return d < 26 ? 40 - Math.sqrt(26 * 26 - d * d) * 1.02 : d < 46 ? 40 - ((46 - d) / 20) ** 2 * 5 : 40; };
    const edge = Array.from({ length: 122 }, (_, i): Pt => [124 + i * 2, crest(124 + i * 2)]);
    if (n >= 11) {
      // Xà vòm mái ngói tam cấp hai bên huy hiệu.
      for (const d of [-1, 1]) for (const [k, far] of [[0, 114], [1, 84]] as const) px.part(INK, (p) => p.polyFine([[mid + d * 26, 38 - k * 11], [mid + d * far, 38 - k * 11], [mid + d * (far - 10), 26 - k * 11], [mid + d * 26, 26 - k * 11]].map(([x, y]) => [x, y] as Pt), tiles(0, 26 - k * 11, trim, 6)));
    }
    px.part(INK, (p) => { p.polyFine([...edge, [366, 69], [124, 69]], (_, y) => (y > 64 ? at(s.wall, 1) : y < 44 ? s.gloss : at(s.wall, 0))); if (n === 6) p.curve(arc(mid, 40, 116, 26), at(iron, 0), 2.6); p.curve(edge, n === 6 ? at(iron, 1) : at(trim, 0), 3); p.slab(122, 65.5, 246, 3.6, 1.7, n === 6 ? at(iron, 1) : at(trim, 0)); });
    if (n >= 12) for (const d of [-68, 68]) { px.part(INK, (p) => p.ellipse(mid + d, 31, 7, 7, at(gold, 1))); F.star(px, mid + d + 0.5, 31.5, 4.4, at(gold, 0)); }
    plate(n >= 10 ? at(PAL.inox, 1) : at(gold, 1));
    if (n >= 10) { px.part(INK, (p) => p.slab(208, 68, 74, 11, 1.6, at(gold, 1))); px.slab(210, 70, 70, 7, 0.8, at(PAL.co_do, 1)); F.star(px, 217, 73.6, 2.6, 0xfbe997); F.star(px, 273, 73.6, 2.6, 0xfbe997); px.rect(224, 72.5, 42, 2, 0xfbe997); }
    return;
  }
  if (n < 17) {
    const navy = n >= 15, c = navy ? PAL.xanh_than : PAL.hien_dai;
    px.part(INK, (p) => { p.slab(112, 32, 266, 9, 1.2, (_, y) => (y < 34.4 ? at(PAL.inox, 0) : at(c, 0)), undefined, 1, true); if (navy) p.slab(136, 24, 218, 9, 1.2, (_, y) => (y < 26 ? at(PAL.inox, 0) : at(c, 0)), undefined, 1, true); p.slab(122, 41, 246, 28, 1.2, at(PAL.hien_dai, 1)); });
    px.part(INK_SOFT, (p) => { for (let x = 124; x < 366; x += 6) p.slab(x, 65.5, 3.6, 5, 0.6, at(PAL.lam_go, x % 12 ? 1 : 0)); });
    if (n >= 16) for (const d of [150, 172, 290, 312]) px.part(INK, (p) => p.polyFine([[d + 4, 17], [d + 22, 17], [d + 18, 25], [d, 25]], (x, y) => ((x % 6) < 0.7 || y % 4 < 0.6 ? 0xb9d6f0 : 0x4f78ae)));
    mount(at(PAL.inox, 1), CREAM); plate(at(PAL.inox, 1));
    if (navy) { px.part(INK, (p) => p.slab(192, 70, 106, 10, 1, at(PAL.xanh_than, 3))); for (let k = 0; k < 11; k++) px.rect(198 + k * 9, 73 + (k % 3), 5, 2, 0xf2a744); }
    return;
  }
  // Vòm kính viền đồng; Cấp 18 thêm tháp đồng hồ nhỏ, Cấp 20 nhiều lớp nan.
  const vault = arc(mid, 42, 122, 38);
  px.part(INK, (p) => p.poly([...vault, [367, 46], [123, 46]], at(gold, 1))); px.poly([...arc(mid, 42, 117, 33), [362, 44], [128, 44]], (x, y) => ((x + y * 1.4) % 60 < 9 ? 0xe4f2f6 : at(PAL.kinh, y < 20 ? 0 : 1)));
  for (const r of n >= 20 ? [96, 72] : [84]) px.path(arc(mid, 42, r, r * 0.3), at(gold, 0), 1.5); for (let k = 1; k < 10; k++) { const a = Math.PI + (k * Math.PI) / 10; px.line(mid, 42, mid + Math.cos(a) * 117, 42 + Math.sin(a) * 33, at(gold, 1), 1); }
  px.part(INK, (p) => p.slab(122, 40, 246, 30, 1.4, (_, y) => (y < 42.6 ? at(gold, 0) : y > 67 ? at(gold, 1) : at(PAL.granite, 0)), undefined, 1, true));
  mount(at(gold, 1), CREAM); plate(at(gold, 1));
  if (n >= 20) for (const d of [-78, 78]) { px.part(INK, (p) => p.ellipse(mid + d, 30, 8, 8, at(gold, 2))); px.ellipse(mid + d, 30, 6, 6, at(gold, 0)); F.star(px, mid + d + 0.5, 30.5, 4, at(gold, 3)); }
}
/** Trụ chính của cổng: gạch mộc, vôi vá, gờ mũ, ốp đá, khối hiện đại, đá viền đồng. */
function gatePillar(px: Px, s: Site, x: number, base: number, foot: (x: number, w: number, h: number) => void, right: boolean): void {
  const w = 32, n = s.level, gold = PAL.dong_vang, iron = gateIron(s);
  if (n < 3) {
    if (n === 1) { px.part(INK, (p) => p.slab(x, 34, w, base - 34, 1, bricks(x, 34, PAL.gach_tau, 9, 5, 2), undefined, 1, true)); for (const [a, b, c, d] of [[2, 40, 15, 26], [14, 88, 16, 30], [3, 122, 12, 16]] as const) px.slab(x + a, b, c, d, 3, at(PAL.voi_cu, 0)); }
    else { plaster(px, x, 34, w, base - 34, 1.4, s); weather(px, x, 36, w, base - 38, x, 2); }
    px.part(INK, (p) => p.slab(x - 2, 29, w + 4, 6, 1.2, at(PAL.xi_mang, 0)));
    return;
  }
  if (n >= 13) {
    const face = n >= 17 ? PAL.granite : PAL.hien_dai, rim = n >= 17 ? gold : PAL.inox;
    px.part(INK, (p) => p.slab(x, 30, w, base - 30, 1.2, n >= 17 ? stonework(x, 30, PAL.granite, 16, 12) : (i) => (i < x + 5 ? CREAM : at(face, i < x + 24 ? 0 : 1)), undefined, 1, true));
    px.part(INK_SOFT, (p) => { for (let k = 0; k < 4; k++) p.slab(x + (right ? 14 : 3) + k * 4, 72, 2.8, base - 90, 0.6, at(PAL.lam_go, k % 2 ? 1 : 0)); });
    foot(x, w, 14); px.part(INK, (p) => p.slab(x - 3, 25, w + 6, 6, 1.2, (_, j) => (j < 27 ? at(rim, 0) : at(n >= 15 ? PAL.xanh_than : face, 0)), undefined, 1, true));
    // Trụ quẹt thẻ gắn liền trụ cổng, máy quay nhỏ ở góc.
    if (n >= 14 && !right) { px.part(INK, (p) => p.slab(x + 20, 108, 9, 17, 1.4, at(PAL.xanh_than, 1))); px.slab(x + 22, 111, 5, 5, 0.6, 0xb8dceb); px.rect(x + 22, 119, 5, 1.5, 0x74b570); }
    if (n >= 18) { px.part(INK, (p) => { p.poly([[x + 4, 14], [x + w / 2, 3], [x + w - 4, 14]], at(PAL.xanh_than, 0)); p.slab(x + 6, 13, w - 12, 13, 1, CREAM); }); px.ellipse(x + w / 2 - 0.5, 19, 4, 4, 0xfff3bf, at(gold, 2)); px.rect(x + w / 2 - 1, 16.5, 1, 3, at(PAL.xanh_than, 3)); px.rect(x + w / 2 - 1, 19, 2.5, 1, at(PAL.xanh_than, 3)); }
    if (n >= 19) { px.part(INK, (p) => p.slab(x + (right ? 4 : 17), 50, 12, 17, 1, at(PAL.xanh_than, 3))); for (let k = 0; k < 3; k++) px.rect(x + (right ? 6 : 19), 54 + k * 4, k === 1 ? 6 : 8, 1.5, k ? 0xf2a744 : 0x74b570); }
    if (n >= 20) { px.part(INK, (p) => p.slab(x + 5, 126, 22, 14, 1, at(gold, 1))); px.slab(x + 7, 128, 18, 10, 0.6, at(PAL.granite, 3)); for (const d of [130.5, 134]) px.rect(x + 10, d, 12, 1, at(gold, 0)); }
    return;
  }
  plaster(px, x, 30, w, base - 30, n < 4 ? 1.4 : 2.4, s);
  if (n >= 5) for (let k = 0; k < 3; k++) px.slab(x + 5.5 + k * 8, 75, 5, 31, n >= 11 ? 0.8 : 2.5, (i) => (i < x + 7 + k * 8 ? pale(at(n >= 7 ? s.tile : iron, 0), 0.1) : at(n >= 7 ? s.tile : iron, 0)), undefined, 1, true);
  const band = (p: Px, y: number, h: number) => p.slab(x - 1.5, y, w + 3, h, 1.6, (_, j) => (j < y + 1.4 ? CREAM : at(s.beam, 0)), undefined, 1, true);
  if (n >= 4) px.part(INK, (p) => { band(p, 66, 5); if (n >= 5) band(p, 109, 4); });
  foot(x, w, n >= 9 ? 40 : n >= 8 ? 34 : 18);
  if (n >= 6) { px.part(INK, (p) => p.slab(x + 8.5, 121, 15, 11, 3, at(gold, 1))); F.star(px, x + 16, 126.8, 3.2, 0xfff6d0); }
  if (n >= 8) { px.tintEllipse(x + 15.5, 46, 13, 12, 0xfff3bf, 0.3); px.part(INK, (p) => { p.slab(x + 12, 52, 8, 3.4, 1.6, at(iron, 1)); p.ellipse(x + 15.5, 46, 5, 5, (i, j) => (i + j < x + 59 ? CREAM : 0xfff3bf)); }); }
  px.part(INK, (p) => p.slab(x - 2.5, 26, w + 5, 5.5, n < 7 ? 1.2 : 2.5, CREAM));
  if (n >= 7) tileCap(px, x, 26, w, 12, s.tile, at(gold, 1));
  // Máy quay và đế cắm cờ từ Cấp 12.
  if (n >= 12) { px.part(INK, (p) => { p.slab(x + (right ? 24 : 0), 36, 9, 5, 1.4, CREAM); p.curve([[x + (right ? 1 : 31), 60], [x + (right ? -5 : 37), 48]], at(gold, 1), 1.4); }); px.part(INK, (p) => p.poly(right ? [[x - 5, 44], [x - 5, 53], [x - 15, 48]] : [[x + 37, 44], [x + 37, 53], [x + 47, 48]], at(PAL.co_do, 1))); }
}

/** Cánh cổng trái tính từ bản lề; cánh phải là hình soi gương. `HINGE` là chỗ bản lề nằm trong tấm hình. */
export const GATE_LEAF = { hinge: 153, mirror: 337, inset: 3, steps: 8 } as const;
/** Một cánh cổng sắt ở nấc mở 0 (khép kín) – 8 (mở hết vào sân): càng mở càng ngắn lại và đầu xa càng cao lên theo phối cảnh. */
export function paintGateLeaf(s: Site, step: number): Px {
  const px = finePx(100, 156), iron = gateIron(s), n = s.level, open = step / GATE_LEAF.steps, wide = 91 * Math.cos(open * 1.26);
  const along = (t: number) => ({ x: GATE_LEAF.inset + wide * t, low: 147 - t * 15 * open, top: 84 - t * 5 * open + Math.sin(t * Math.PI * 0.5) * -6 }), bars = open > 0.7 ? 6 : 10, [p0, p1] = [along(0), along(1)];
  px.part(INK, (p) => {
    p.poly(roundCorners([[p0.x, p0.low - 18], [p1.x, p1.low - 16], [p1.x, p1.low], [p0.x, p0.low]], 1.4), mixHex(at(iron, 1), at(iron, 2), 0.4));
    for (let i = 0; i <= bars; i++) { const { x, low, top } = along(i / bars), thick = i % bars === 0 ? 2.4 : 1.4; rod(p, x - thick / 2, top, thick, low - top, iron); if (n >= 6 && n < 13) p.ellipse(x - 0.4, top - 1, 1.2, 1.7, at(s.trim, 1)); }
    for (const [h0, h1] of [[17, 15], [44, 40], [61, 56]] as const) p.curve([[p0.x, p0.low - h0], [p1.x, p1.low - h1]], at(iron, 0), 1.6);
    p.curve(Array.from({ length: 9 }, (_, i): Pt => { const a = along(i / 8); return [a.x, a.top + 5]; }), at(iron, 0), 1.6);
  });
  const c = along(0.5), round = Math.max(4.4, 7 * (1 - open));
  // Cổng xếp hiện đại đan chữ X; cổng sắt cổ điển có vòng tròn giữa cánh; cổng cũ thì trơn.
  if (n >= 13) px.part(INK_SOFT, (p) => { for (let i = 0; i < bars; i++) { const a = along(i / bars), b = along((i + 1) / bars); p.line(a.x, a.low - 18, b.x, b.top + 8, at(n >= 17 ? PAL.dong_vang : PAL.inox, 0), 1); p.line(a.x, a.top + 8, b.x, b.low - 18, at(n >= 17 ? PAL.dong_vang : PAL.inox, 1), 1); } });
  else if (n >= 5) { px.part(INK, (p) => p.ring(c.x + 0.4, c.low - 29, round, Math.max(5.6, round), 1.6, at(s.trim, 1))); F.star(px, c.x + 0.4, c.low - 29, 2, at(s.trim, 0)); }
  return crisp(px);
}

