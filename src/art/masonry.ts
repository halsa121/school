import * as F from './furniture';
import { CREAM, MOSS, PAL } from './palette';
import { clump, hash2, mixHex, roundCorners, smoothNoise, type Hex, type Pt, type Px, type Ramp } from './px';
import { INK, INK_SOFT, R } from './ramps';
import { CLASSIC, type Site } from './site';

/** Những khối xây dùng chung cho khung nhà, cổng và rào. */
export const pale = (c: Hex, t: number): Hex => mixHex(c, 0xffffff, t);
export const at = (r: Ramp, i: number): Hex => r[i] as Hex;
/** Thanh tròn cạnh có vệt sáng: dùng cho song sắt, tay vịn, cột. */
export const rod = (p: Px, x: number, y: number, w: number, h: number, ramp: Ramp): void => p.slab(x, y, w, h, Math.min(w, h) / 2, (i, j) => ((w < h ? i < x + w * 0.4 : j < y + h * 0.4) ? mixHex(at(ramp, 0), CREAM, 0.35) : at(ramp, 1)), undefined, 1, true);
/** Mảng tường bo góc: sáng bên trái, dịu dần sang phải. */
export const plasterFill = (x: number, w: number, s: Site = CLASSIC) => (i: number): Hex => { const u = (i - x) / w; return u < 0.16 ? s.gloss : u < 0.62 ? at(s.wall, 0) : u < 0.86 ? at(s.wall, 1) : at(s.wall, 2); };
export const plaster = (px: Px, x: number, y: number, w: number, h: number, r = 2, s: Site = CLASSIC): void => px.part(INK, (p) => p.slab(x + 1, y + 1, w - 2, h - 2, r, plasterFill(x, w, s), undefined, 1, true));
/** Gạch thẻ xây so le trong một ô. */
export const bricks = (x: number, y: number, ramp: Ramp, wide = 11, high = 5, seed = 0): ((i: number, j: number) => Hex) => F.brickwork(x, y, wide, high, mixHex(at(ramp, 1), CREAM, 0.55), (c, k) => mixHex(at(ramp, 0), at(ramp, 1), hash2(c + seed, k, 7)));
/** Đá ốp: viên lớn, vân nhẹ, mạch mảnh. */
export const stonework = (x: number, y: number, ramp: Ramp, wide = 22, high = 11): ((i: number, j: number) => Hex) => F.brickwork(x, y, wide, high, at(ramp, 3), (c, k) => mixHex(at(ramp, 0), at(ramp, 1), hash2(c, k, 5) * 0.9));

/** Mảng tường cũ: vữa bong lộ gạch, vệt nứt, chân tường xanh rêu. */
export function weather(px: Px, x: number, y: number, w: number, h: number, seed: number, wear: 1 | 2): void {
  const spots = Math.max(1, Math.round((w * h) / 2600));
  for (let n = 0; n < spots; n++) {
    const cx = x + 5 + hash2(n, seed, 1) * Math.max(1, w - 10), cy = y + 8 + hash2(n, seed, 2) * Math.max(1, h - 18), rx = Math.min(w * 0.42, 5 + hash2(n, seed, 3) * 7), ry = 4 + hash2(n, seed, 4) * 5, lay = bricks(x, y, PAL.gach_tau, 8, 4, seed);
    for (let j = -ry; j <= ry; j += 0.5) for (let i = -rx; i <= rx; i += 0.5) {
      const a = Math.atan2(j, i), d = Math.hypot(i / rx, j / ry) + Math.sin(a * 3 + n) * 0.12, X = cx + i, Y = cy + j;
      if (d > 1 || X < x + 1 || X > x + w - 1 || Y < y + 1 || Y > y + h - 1) continue;
      // Đã vá thì chỉ còn mảng xi măng phẳng, sáng tối khác nền.
      px.speck(X, Y, wear === 2 ? mixHex(at(PAL.xi_mang, 0), at(PAL.voi_cu, 0), 0.5) : d > 0.86 ? mixHex(at(PAL.voi_cu, 0), CREAM, 0.25) : lay(X, Y));
    }
  }
  if (wear === 1) for (let i = 0; i < w; i += 0.5) { const up = 2 + smoothNoise((x + i) / 9, seed, 3) * 7; for (let j = 0; j < up; j += 0.5) if (hash2(Math.round((x + i) * 2), Math.round(j * 2), seed) > j / up) px.tint(x + i, y + h - 1 - j, MOSS, 0.5); }
}

/** Ngói vảy cá trên mũ trụ. */
export const tileCap = (px: Px, x: number, y: number, w: number, peak: number, trim: Ramp = R.roofTile, knob: Hex = at(R.gold, 1)): void => {
  px.part(INK, (p) => p.polyFine(roundCorners([[x - 3.5, y], [x + w / 2 - 2, y - peak], [x + w / 2 + 2, y - peak], [x + w + 3.5, y]], 1.8), (i, j) => { const row = Math.floor((j - y + peak) / 3.4), u = ((((i - x) + row * 2.2) % 4.4) + 4.4) % 4.4 - 2.2, v = j - y + peak - row * 3.4; return v > 1.7 + Math.sqrt(Math.max(0, 4.84 - u * u)) * 0.6 ? at(trim, 2) : i < x + w * 0.42 ? pale(at(trim, 0), 0.15) : at(trim, 0); }));
  px.part(INK, (p) => p.ellipse(x + w / 2 - 0.5, y - peak - 0.6, 1.7, 1.7, knob));
};
/** Mảng ngói lợp dốc: hàng ngói so le, `mossy` lấm tấm rêu, `patched` xen viên mới viên cũ. */
export const tiles = (x: number, y: number, ramp: Ramp, size = 6, mossy = false, patched = false): ((i: number, j: number) => Hex) => (i, j) => {
  const row = Math.floor((j - y) / (size * 0.8)), u = ((((i - x) + row * size * 0.5) % size) + size) % size - size / 2, v = j - y - row * size * 0.8, col = Math.floor((i - x + row * size * 0.5) / size), half = size / 2;
  if (v > size * 0.34 + Math.sqrt(Math.max(0, half * half - u * u)) * 0.6) return at(ramp, 3);
  const old = patched && hash2(col, row, 9) > 0.62, c = mixHex(at(ramp, 0), at(ramp, 1), hash2(col, row, 4) * 0.7);
  return mossy && smoothNoise(col / 2.2, row / 1.6, 5) > 0.62 ? mixHex(c, MOSS, 0.6) : old ? mixHex(c, at(PAL.voi_cu, 3), 0.4) : v < 1 ? pale(c, 0.2) : c;
};

const BLOSSOM: Ramp = [0xffc3cf, 0xf79db2, 0xe77896, 0xc9587d, 0x99406a];
/** Bụi hoa giấy rủ trên tường rào. */
export const bougainvillea = (px: Px, blobs: readonly (readonly [number, number, number, number])[], seed: number): void => clump(px, blobs, R.leaf, seed, { accent: BLOSSOM, accentRate: 0.6 });

/** Trụ rào nhỏ, dáng đổi theo giai đoạn của trường. */
export function smallPost(px: Px, x: number, top: number, w: number, base: number, s: Site = CLASSIC): void {
  const n = s.level;
  if (n === 1) { px.part(INK, (p) => p.slab(x, top + 6, w, base - top - 6, 1, bricks(x, top, PAL.gach_tau, 7, 4, x), undefined, 1, true)); weather(px, x, top + 6, w, base - top - 6, x, 1); return; }
  if (n === 2 || n === 3) { plaster(px, x, top + 3, w, base - top - 3, 1.4, s); px.part(INK, (p) => p.slab(x - 1, top + 1, w + 2, 4, 1.2, at(PAL.xi_mang, 0))); if (n === 2) weather(px, x, top + 6, w, base - top - 6, x, 2); return; }
  if (n >= 13) {
    // Trụ hiện đại: khối phẳng, mũ mỏng, một thanh lam gỗ hoặc nẹp đồng.
    const face = n >= 17 ? PAL.granite : s.wall;
    px.part(INK, (p) => p.slab(x, top - 1, w, base - top + 1, 1.2, (i) => (i < x + w * 0.3 ? mixHex(at(face, 0), CREAM, 0.4) : i < x + w * 0.75 ? at(face, 0) : at(face, 1)), undefined, 1, true));
    px.slab(x + w / 2 - 1.5, top + 5, 3, base - top - 12, 0.6, at(n >= 17 ? PAL.dong_vang : PAL.lam_go, 1), at(n >= 17 ? PAL.dong_vang : PAL.lam_go, 3), 0.5);
    px.part(INK, (p) => p.slab(x - 1.5, top - 4, w + 3, 4, 1, (_, j) => (j < top - 2.6 ? pale(at(s.tile, 0), 0.3) : at(s.tile, 1)), undefined, 1, true));
    if (n >= 15) px.slab(x + 1, base - 5, w - 2, 1.5, 0.7, 0xfff3bf);
    return;
  }
  plaster(px, x, top, w, base - top, 2, s);
  if (n === 0 || n >= 11) for (const d of n >= 11 ? [2.5, w / 2 - 1, w - 4.5] : []) px.slab(x + d, top + 6, 1.5, base - top - 20, 0.7, at(s.wall, 2));
  if (n < 11) px.slab(x + 3.5, top + 6, w - 7, 18, (w - 7) / 2, at(s.wall, 1), at(s.wall, 2), 0.5);
  const foot = n === 0 ? R.stone : n >= 9 ? PAL.hoa_cuong : n >= 8 ? PAL.gach_tau : PAL.xi_mang;
  px.part(INK, (p) => p.slab(x - 1, base - 11, w + 2, 11, 2.4, n === 8 ? bricks(x, base - 11, foot, 6, 3) : (_, j) => (j < base - 9 ? 0xf3efe6 : at(foot, 0)), undefined, 1, true));
  px.part(INK, (p) => p.slab(x - 1.5, top - 3, w + 3, 4.5, 2, CREAM));
  if (n === 0 || n >= 7) tileCap(px, x, top - 3, w, 6.5, s.tile, at(s.trim, 1));
  if (n >= 10) { px.part(INK, (p) => p.ellipse(x + w / 2 - 0.5, top - (n >= 7 ? 11.5 : 6), 2.6, 2.6, (i, j) => (i + j < x + w / 2 + top - 12 ? CREAM : 0xfff3bf))); }
}
/** Nhịp rào giữa hai trụ. */
export function ironSpan(px: Px, x0: number, x1: number, top: number, sill: number, gap: number, s: Site = CLASSIC, iron: Ramp = R.steelBlue): void {
  const n = s.level;
  if (n === 1) {
    // Lưới B40 rỉ căng trên cọc gỗ, rêu bám từng quãng.
    px.slab(x0, top + 14, x1 - x0, sill - top - 14, 0, (i, j) => { const a = (((i + j) % 6) + 6) % 6, b = (((i - j) % 6) + 6) % 6; return a < 0.7 || b < 0.7 ? (smoothNoise(i / 14, j / 9, 3) > 0.6 ? MOSS : at(PAL.ri_sat, 0)) : null; }, undefined, 1, true);
    px.part(INK_SOFT, (p) => { for (let x = x0 + 20; x < x1 - 6; x += 32) p.slab(x, top + 9 + hash2(x, 3) * 3, 3, sill - top - 6, 1.2, at(PAL.go, 2)); p.slab(x0 - 2, top + 13, x1 - x0 + 4, 1.6, 0.7, at(PAL.ri_sat, 1)); });
    return;
  }
  if (n === 13) { px.part(INK_SOFT, (p) => { for (let y = top + 6; y < sill - 2; y += 6) p.slab(x0 - 3, y, x1 - x0 + 6, 3.4, 0.6, (_, j) => (j < y + 1.2 ? pale(at(PAL.xanh_than, 0), 0.25) : at(PAL.xanh_than, 0)), undefined, 1, true); for (let x = x0 + 24; x < x1; x += 36) rod(p, x, top + 3, 2, sill - top, PAL.granite); }); return; }
  if (n >= 14 && n < 17) {
    // Tấm kính mờ kẹp giữa hai nẹp nhôm.
    px.part(INK_SOFT, (p) => p.slab(x0 - 3, top + 5, x1 - x0 + 6, sill - top - 6, 0.6, (i, j) => { const k = ((i - x0) % 30 + 30) % 30; return k < 1.4 ? at(PAL.inox, 0) : (k + j * 0.6) % 30 > 17 && (k + j * 0.6) % 30 < 21 ? 0xe4f2f6 : mixHex(at(PAL.kinh, 0), 0xe9f1f2, 0.45); }, undefined, 1, true));
    px.part(INK_SOFT, (p) => { rod(p, x0 - 4, top + 3, x1 - x0 + 8, 2.6, PAL.inox); rod(p, x0 - 4, sill - 4, x1 - x0 + 8, 2, PAL.inox); });
    return;
  }
  const plain = n >= 2 && n < 6, spear = n >= 9 && n < 13, fancy = n >= 17, r: Ramp = n === 0 ? R.steelBlue : iron, knob = n === 2 ? at(iron, 1) : at(s.trim, 1);
  px.part(INK_SOFT, (p) => {
    for (let x = x0; x < x1; x += gap) { if (n === 2 && hash2(x, 2) > 0.88) continue; rod(p, x, top + 3, 1.6, sill - top, r); if (spear) p.poly([[x - 1, top + 3], [x + 0.8, top - 1.5], [x + 2.6, top + 3]], at(s.trim, 1)); else if (!plain) p.ellipse(x + 0.3, top + 1.6, 1.4, 2, knob); }
    if (!plain) for (let x = x0 + gap / 2; x < x1 - gap / 2; x += gap) p.ring(x + 0.8, (top + sill) / 2 + 2, gap / 2 - 1.6, gap / 2 - 1.2, 0.8, at(s.trim, fancy ? 0 : 1));
    if (fancy) for (let x = x0 + gap; x < x1 - gap; x += gap * 3) p.poly([[x + 0.8, top + 9], [x + 3.4, top + 13], [x + 0.8, top + 17], [x - 1.8, top + 13]], at(PAL.dong_vang, 1));
    for (const y of [top + 8, sill - 5]) rod(p, x0 - 4, y, x1 - x0 + 8, 1.6, r);
  });
}
/** Tường thấp dưới rào. */
export function lowWall(px: Px, x0: number, x1: number, y: number, base: number, gap: number, s: Site = CLASSIC): void {
  const n = s.level, wide = x1 - x0;
  if (n === 1) { px.slab(x0, y, wide, base - y, 0, bricks(0, y, PAL.gach_tau, 9, 4, 3), undefined, 1, true); weather(px, x0, y, wide, base - y, 11, 1); px.rect(x0, y - 0.5, wide, 0.5, INK_SOFT); px.rect(x0, base - 0.5, wide, 0.5, INK_SOFT); return; }
  const stone = n >= 9, face: Ramp = n === 0 ? R.wallCream : n < 4 ? PAL.xi_mang : n >= 17 ? PAL.granite : stone && n < 13 ? PAL.hoa_cuong : s.wall;
  px.slab(x0, y, wide, base - y, 0, stone ? stonework(0, y + 2, face, 26, 8) : (_, j) => (j < y + 5 ? at(face, 1) : j > base - 3 ? at(face, 2) : at(face, 0)), undefined, 1, true);
  if (n === 2) weather(px, x0, y, wide, base - y, 17, 2);
  if (n === 0 || (n >= 4 && !stone)) for (let x = Math.ceil(x0 / gap) * gap + 4; x + gap - 8 < x1; x += gap) px.slab(x, y + 6, gap - 8, base - y - 10, 2.6, s.gloss, at(s.wall, 2), 0.5);
  if (n === 8) px.slab(x0, base - 6, wide, 5.5, 0, bricks(0, base - 6, PAL.gach_tau, 9, 3), undefined, 1, true);
  px.rect(x0, base - 0.5, wide, 0.5, INK_SOFT);
  const cap = n === 0 ? R.roofTile : n < 5 ? PAL.xi_mang : s.tile;
  px.part(INK, (p) => p.slab(x0 - 3, y - 2, wide + 6, 4.5, 2, (_, j) => (j < y - 0.6 ? pale(at(cap, 0), 0.3) : at(cap, 0)), undefined, 1, true));
  // Từ Cấp 15 có đèn hắt chân rào, từ Cấp 16 có bồn cây dây rủ, từ Cấp 19 gắn phù điêu đồng.
  if (n >= 15) for (let x = Math.ceil(x0 / gap) * gap + gap / 2; x < x1 - 4; x += gap * 2) { px.slab(x - 3, base - 3, 6, 1.5, 0.7, 0xfff3bf); px.tintPoly([[x - 3, base - 3], [x + 3, base - 3], [x + 6, y + 3], [x - 6, y + 3]], 0xfff3bf, 0.35); }
  if (n >= 16) for (let x = Math.ceil(x0 / 3) * 3; x < x1; x += 3) { const long = 2 + hash2(x, 6) * 5; for (let j = 0; j < long; j++) px.rect(x + (j % 2), y - 3 + j, 2, 1, at(PAL.la, j < 2 ? 0 : 1 + (j % 2))); }
  if (n >= 19) for (let x = Math.ceil(x0 / gap) * gap + gap * 1.5; x < x1 - 8; x += gap * 2) { px.ellipse(x, (y + base) / 2 + 1, 4, 4, at(PAL.dong_vang, 1), at(PAL.dong_vang, 4)); F.star(px, x + 0.5, (y + base) / 2 + 1.5, 2.6, at(PAL.dong_vang, 0)); }
}
/** Lan can song tròn trên mái và ban công. */
export function railing(px: Px, x: number, y: number, w: number, h: number, gap = 8, iron: Ramp = R.steelBlue, glass = false): void {
  if (glass) px.part(INK_SOFT, (p) => p.slab(x - 4, y + 2, w + 8, h - 5, 0.5, (i, j) => { const k = (((i - x) % 40) + 40) % 40; return k < 1.4 ? at(PAL.inox, 1) : (k + j) % 40 < 5 ? 0xe4f2f6 : at(PAL.kinh, 0); }, undefined, 1, true));
  else px.part(at(iron, 2), (p) => { for (let i = 0; i < w; i += gap) rod(p, x + i + 1, y + 1, 1.8, h - 3, iron); rod(p, x - 4, y + h - 4, w + 8, 2, iron); });
  px.part(INK_SOFT, (p) => rod(p, x - 4, y, w + 8, 3.4, iron));
}
/** Hoa thép dạng đường gấp khúc cho vòm. */
export const arc = (cx: number, cy: number, rx: number, ry: number, a0 = Math.PI, a1 = Math.PI * 2, n = 24): Pt[] => Array.from({ length: n + 1 }, (_, i): Pt => { const a = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
