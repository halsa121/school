import { crisp } from './crisp';
import * as F from './furniture';
import { paintHoopPost, paintNet } from './gym';
import { OAK } from './interior/skin';
import { PAL } from './palette';
import { finePx, hash2, mixHex, type Fill, type Hex, type Pt, type Px, type Ramp } from './px';
import { INK, INK_SOFT, R } from './ramps';

/** Hai khu ngoài trời của Ký túc xá: khu phơi đồ và sân nội khu, mỗi khu mười cấp. */
const BRASS: Hex = 0xd9ae4e, GLOW: Hex = 0xfff1c4, NAVY: Ramp = PAL.xanh_than;
const pale = (c: Hex, k = 0.3): Hex => mixHex(c, 0xfffaf0, k);
const rod = (p: Px, x: number, y: number, w: number, h: number, c: Ramp): void => p.slab(x, y, w, h, Math.min(1.8, w / 2), (i) => (i < x + w * 0.36 ? pale(c[0] as Hex) : (c[1] as Hex)), undefined, 1, true);
/** Ô lưới mắt cáo thưa. */
const mesh = (step: number, c: Hex) => (x: number, y: number): Hex | null => ((x + y) % step < 0.6 || (((x - y) % step) + step) % step < 0.6 ? c : null);
const pot = (px: Px, x: number, b: number, w: number, c: Ramp, seed: number): void => {
  F.shadow(px, x + w / 2, b, w / 2 + 2, 2); px.part(INK, (p) => p.poly([[x, b - 9], [x + w, b - 9], [x + w - 2, b], [x + 2, b]], (_, j) => (j < b - 7 ? pale(c[0] as Hex) : (c[1] as Hex))));
  for (let i = 0; i < w / 4; i++) { const cx = x + 2 + i * 4, up = 4 + hash2(i, seed) * 5; px.part(INK_SOFT, (p) => p.ellipse(cx, b - 9 - up / 2, 3.4, up / 1.6, i % 2 ? (PAL.la[1] as Hex) : (PAL.la[0] as Hex))); if ((i + seed) % 2) px.slab(cx - 1, b - 11 - up / 2, 2.2, 2.2, 1.1, [0xf2a3bd, 0xfbd266, 0xfffaf0][i % 3] as Hex); }
};

// --- Khu phơi đồ -----------------------------------------------------------------

/** `rows` hàng dây; mỗi món nằm gọn trong một ô `step` × `gap` để cảnh lay riêng từng món theo gió. */
export const DRYING = { rows: (level: number): number => (level >= 6 ? 3 : 2), top: 31, gap: 22, first: 20, step: 17, items: 11 } as const;
/** Chưa có mái thì quần áo còn dính mưa. */
export const DRY_ROOF = 4;
/** `do`: chỉ quần áo, để cảnh lay từng món theo gió; `khung`: nền, cột, dây, mái. `wet`: áo quần sẫm màu vì mưa. 220 × 110. */
export function paintDryingYard(level: number, part: 'do' | 'khung' | 'ca' = 'ca', wet = false): Px {
  const px = finePx(220, 110); if (part !== 'do') stand(px, level); if (part !== 'khung') washing(px, level, wet); return crisp(px);
}
function stand(px: Px, lv: number): void {
  const frame: Ramp = lv >= 8 ? NAVY : lv >= 6 ? R.metal : lv >= 3 ? R.metal : lv === 2 ? R.steelBlue : PAL.ri_sat, floor: Fill = lv === 1 ? (x, y) => (Math.sin(x / 9 + y) + Math.sin(x / 23) > 1.35 ? (PAL.xi_mang[2] as Hex) : (PAL.xi_mang[1] as Hex)) as Hex : lv === 2 ? () => (PAL.xi_mang[0] as Hex) : lv < 8 ? (x, y) => ((x + (100 - y) * (x - 110) * 0.004) % 14 < 0.7 || y % 9 < 0.7 ? 0xb8b0a4 : 0xdcd5c7) : lv === 10 ? (x, y) => (y % 7 < 0.6 || (x + Math.floor(y / 7) * 9) % 26 < 0.6 ? 0xa8835c : 0xc9a377) : (x, y) => ((x + (100 - y) * (x - 110) * 0.004) % 18 < 0.7 || y % 9 < 0.7 ? 0xbcc3c6 : 0xe6e8e6);
  px.part(INK_SOFT, (p) => p.poly([[14, 74], [206, 74], [218, 107], [2, 107]], floor));
  if (lv >= 2) { px.rect(6, 101, 208, 2, lv >= 8 ? 0x8d97a0 : 0x8a847a); for (let x = 8; x < 212; x += 4) px.rect(x, 101.4, 1.6, 1.2, 0x5c564e); } else for (const [x, y, r] of [[60, 98, 13], [152, 92, 10]] as const) { px.tintEllipse(x, y, r, 3, 0x7fb4d8, 0.4); px.tintEllipse(x - 3, y - 0.6, r * 0.5, 1, 0xffffff, 0.4); }
  // Lan can phía sau: gạch thấp, lưới, lưới thép mảnh, kính nhôm.
  if (lv < 3) { px.part(INK, (p) => p.slab(14, 62, 192, 13, 1.4, (x, y) => (y < 64 ? pale(PAL.xi_mang[0] as Hex) : (x + Math.floor(y / 4) * 7) % 15 < 0.7 ? 0x8a7f72 : (PAL.xi_mang[1] as Hex)))); if (lv === 1) for (const x of [40, 96, 170]) px.tintPoly([[x, 75], [x + 16, 75], [x + 12, 69], [x + 4, 70]], 0x6b8a55, 0.45); }
  else if (lv < 9) { px.polyFine([[14, 46], [206, 46], [206, 74], [14, 74]], mesh(lv >= 7 ? 5 : 7, lv >= 7 ? 0xaebac2 : 0xc3cdd2)); px.part(INK_SOFT, (p) => { p.slab(13, 44, 194, 2.6, 1.2, frame[0] as Hex); for (let x = 13; x < 208; x += 38.4) p.slab(x, 44, 2.6, 31, 1, frame[1] as Hex); }); }
  else { px.tintPoly([[14, 46], [206, 46], [206, 74], [14, 74]], 0xcfe8ef, 0.62); for (let x = 22; x < 200; x += 38) px.tintPoly([[x, 74], [x + 10, 46], [x + 15, 46], [x + 5, 74]], 0xffffff, 0.5); px.part(INK_SOFT, (p) => { p.slab(13, 43.6, 194, 3, 1.4, lv === 10 ? BRASS : 0xdfe6ea); for (let x = 13; x < 208; x += 38.4) p.slab(x, 44, 2.6, 31, 1, lv === 10 ? (NAVY[1] as Hex) : 0xb9c4cb); }); }
  // Cột và dây; hàng sau nằm trong, hàng trước ra ngoài.
  for (let r = 0; r < DRYING.rows(lv); r++) {
    const y = DRYING.top + 2 + r * DRYING.gap, x0 = 10 + r * 4, x1 = 210 - r * 4, sag = (x: number): number => y - 3 + (lv >= 3 ? 0 : Math.sin(((x - x0) / (x1 - x0)) * Math.PI) * 2.4);
    if (r === 0 || lv >= 6) px.part(INK, (p) => { for (const x of [x0, x1 - 3]) rod(p, x, y - 8, 4, (r === 0 ? 100 : 104) - y + 4, frame); });
    if (lv >= 3) px.part(INK_SOFT, (p) => { p.slab(x0, y - 4, x1 - x0, 1.8, 0.9, 0xeef2f4); for (const x of [x0, x1 - 3]) p.slab(x - 3, y - 6, 10, 2.2, 1, frame[1] as Hex); }); else px.curve(Array.from({ length: 21 }, (_, i): Pt => { const x = x0 + 2 + ((x1 - x0 - 4) * i) / 20; return [x, sag(x)]; }), 0x7a7078, 0.8);
  }
  // Mái: tôn lấy sáng, khung xanh than, mái kính.
  if (lv >= DRY_ROOF) {
    const top: Fill = lv < 8 ? (x, y) => (Math.floor(x / 4) % 2 ? 0xd6e8ea : (x + y) % 40 < 6 ? 0xf3fbfd : 0xe4f1f2) : (x, y) => ((x + y * 1.4) % 52 < 8 ? 0xf6fcfd : lv === 10 ? 0xbfe0ea : 0xcfe8ee);
    px.part(INK, (p) => p.polyFine([[3, 20], [217, 20], [204, 5], [16, 5]], top)); for (let i = 0; i <= 5; i++) px.line(16 + i * 37.6, 5, 3 + i * 42.8, 20, lv >= 8 ? (NAVY[1] as Hex) : 0xb9c4cb, 1.4);
    px.part(INK, (p) => p.slab(2, 18.6, 216, 4, 1.8, (_, j) => (j < 20 ? pale(frame[0] as Hex) : (frame[1] as Hex)))); if (lv === 10) px.rect(4, 21, 212, 0.9, BRASS);
    for (const x of lv >= 8 ? [44, 110, 176] : [74, 146]) { px.part(INK_SOFT, (p) => p.slab(x - 13, 23, 26, 2.4, 1.2, 0xfffdf0)); if (lv >= 8) px.tintPoly([[x - 12, 25], [x + 12, 25], [x + 20, 44], [x - 20, 44]], GLOW, 0.2); }
  }
  // Đồ sắm theo cấp.
  if (lv >= 2 && lv < 6) { px.part(INK, (p) => { rod(p, 196, 70, 3, 34, frame); rod(p, 214, 70, 3, 34, frame); p.slab(193, 69, 26, 2.8, 1.4, R.wood[1]); }); px.part(INK, (p) => p.slab(198, 71, 16, 25, 2.4, (x, y) => (y > 91 ? 0xfffaf0 : (Math.floor((x - 198) / 4) + Math.floor((y - 71) / 4)) % 2 ? 0xf6b3bd : 0xf9d6db))); }
  if (lv >= 5) for (let i = 0; i < 5; i++) { px.part(INK_SOFT, (p) => p.slab(22 + i * 37, 34 - 9, 17, 6.4, 1, [0x9ccbee, 0xf2a3bd, 0x8fc97a, 0xfbd266, 0xb7a3dc][i] as Hex)); for (let k = 0; k < 4; k++) px.rect(25 + i * 37 + k * 3, 27, 1.8, 2.4, 0x3a4550); }
  if (lv >= 5) { px.part(INK, (p) => { rod(p, 3, 80, 2.4, 26, frame); rod(p, 26, 80, 2.4, 26, frame); p.slab(1, 80, 30, 2, 1, frame[0] as Hex); }); for (let i = 0; i < 3; i++) px.part(INK_SOFT, (p) => { p.slab(5 + i * 7.4, 84, 5, 9, 2.2, [0xfffdf6, 0x3d7eb8, 0xe2553f][i] as Hex); p.slab(5 + i * 7.4, 91, 5, 2, 1, 0xfffdf6); }); }
  if (lv >= 7) { px.part(INK, (p) => { for (const x of [170, 200]) p.slab(x, 92, 2.6, 15, 1, OAK[2]); p.slab(166, 88, 40, 4.4, 1.8, (_, j) => (j < 89.4 ? pale(OAK[0]) : OAK[1])); }); for (const [x, c] of [[170, 0x9ccbee], [182, 0xf9c3cd], [193, 0xfffdf6]] as const) for (let k = 0; k < 3; k++) px.part(INK_SOFT, (p) => p.slab(x, 84.6 - k * 3, 9, 3.4, 1.2, k === 1 ? 0xfffdf6 : c)); }
  if (lv >= 8) for (const x of [40, 64]) { px.part(INK_SOFT, (p) => p.poly([[x, 96], [x + 15, 96], [x + 13, 106], [x + 2, 106]], (i, j) => ((i + j) % 4 < 1 ? 0xb9c4cb : 0xe6edf0))); px.part(INK_SOFT, (p) => p.ellipse(x + 7.5, 95.6, 6, 2.6, x === 40 ? 0x9ccbee : 0xf2a3bd)); px.curve([[x + 1, 96], [x + 7.5, 86], [x + 14, 96]], 0x8d97a0, 1); }
  if (lv >= 9) { const x = 88, g = lv === 10; px.part(INK, (p) => p.slab(x, 66, 26, 40, 2.4, (i, j) => (j < 68 ? 0xffffff : i < x + 2 ? 0xffffff : g ? (NAVY[0] as Hex) : 0xdfe6ea))); px.slab(x + 3, 73, 20, 29, 1.4, 0xffe2b0, INK_SOFT, 0.6); for (const [d, c] of [[4.6, 0x5b9fd0], [10, 0xfffdf6], [15.6, 0xf2a3bd]] as const) px.slab(x + d, 76, 4.6, 15, 1.4, c); for (let i = 0; i < 4; i++) px.rect(x + 5, 94 + i * 1.8, 16, 0.8, 0xf99a6a); px.slab(x + 18, 69, 4, 2, 0.8, 0x74b570); }
  if (lv === 10) { pot(px, 126, 107, 32, NAVY, 3); px.rect(128, 100, 28, 0.9, BRASS); for (const x of [10, 206]) px.part(INK, (p) => p.slab(x - 1, 21, 6, 3, 1, BRASS)); }
  if (lv <= 4) for (const [x, c] of [[52, 0x5b9fd0], [120, 0xe2553f]] as const) { if (lv > 2 && x > 99) continue; px.part(INK_SOFT, (p) => p.ellipse(x + 10, 98.6, 8, 3, 0xfffdf6)); px.part(INK, (p) => { p.poly([[x + 1, 99], [x + 20, 99], [x + 18, 107], [x + 3, 107]], c); p.slab(x - 1, 97.6, 23, 2.8, 1.4, pale(c, 0.4)); }); }
}
function washing(px: Px, lv: number, wet: boolean): void {
  const dye = (c: Hex): Hex => (wet ? mixHex(c, 0x3f5670, 0.42) : c), { rows, top, gap, items, step } = DRYING;
  for (let r = 0; r < rows(lv); r++) for (let i = 0; i < items; i++) {
    if (lv >= 5 && lv < 6 && r === 0 && i === 10) continue;
    const x = 22 + r * 4 + i * step, y = top + r * gap + 1 + (lv >= 3 ? 0 : Math.sin(((i + 0.5) / items) * Math.PI) * 2), kind = Math.floor(hash2(i, r, lv + 2) * 8), c = dye([0xffffff, 0x9cc9ea, 0xfff3cf, 0xf9b6c4, 0xc6e59a, 0xb7a3dc][Math.floor(hash2(r, i, 5) * 6)] as Hex), blue = dye(0x3d7eb8), shade = (v: Hex): Hex => mixHex(v, 0x4a5a7a, 0.2);
    px.part(INK_SOFT, (p) => {
      if (kind < 3) { const v = kind === 0 ? blue : kind === 1 ? dye(0xffffff) : c; p.poly([[x - 1.5, y + 2], [x + 3, y], [x + 9, y], [x + 13.5, y + 2], [x + 13.5, y + 7], [x + 10.4, y + 7.6], [x + 1.6, y + 7.6], [x - 1.5, y + 7]], v); p.slab(x + 1.6, y, 8.8, 16.5, 1.4, (a) => (a > x + 7.6 ? shade(v) : v), undefined, 1, true); if (kind === 0) { p.rect(x - 1, y + 4.6, 2.6, 1, 0xffffff); p.rect(x + 10.4, y + 4.6, 2.6, 1, 0xffffff); p.rect(x + 5.6, y + 1, 0.7, 14, 0xffffff); } }
      else if (kind < 5) { const v = kind === 3 ? dye(0x34486e) : blue; p.slab(x + 1, y, 10, 5, 1.4, v); p.slab(x + 1, y + 2, 4.5, 16, 1.4, v); p.slab(x + 6.6, y + 2, 4.5, 16, 1.4, shade(v)); if (kind === 4) p.rect(x + 1.6, y + 4, 0.8, 13, 0xffffff); }
      else if (kind === 5) p.slab(x + 1, y, 10.4, 15, 1.6, (_, j) => (j > y + 10 && j < y + 12 ? 0xffffff : c), undefined, 1, true);
      else if (kind === 6) for (const d of [0, 6.6]) { p.slab(x + 1 + d, y, 3.6, 9, 1.4, dye(0xfffdf6)); p.slab(x + 1 + d, y + 6.6, 5.6, 3.4, 1.6, c); }
      else { p.slab(x - 0.6, y, 13.4, 16.6, 1.4, (a, b) => ((Math.floor((a - x) / 3.4) + Math.floor((b - y) / 3.4)) % 2 ? c : dye(0xfffaf0)), undefined, 1, true); }
    });
    for (const d of [2.4, 9]) px.slab(x + d, y - 2, 1.5, 3.4, 0.7, (i + r) % 2 ? 0xee8a74 : 0xfbd266);
  }
}

// --- Sân nội khu -----------------------------------------------------------------

/** Khung sân nghiêng nhẹ như sân thể chất của trường; vạch giữa chạy từ (167, 9) xuống (141, 51). */
const L0: Pt = [44, 9], R0: Pt = [290, 9], R1: Pt = [262, 51], L1: Pt = [20, 51];
const on = (u: number, v: number): Pt => { const a = [L0[0] + (R0[0] - L0[0]) * u, 9], b = [L1[0] + (R1[0] - L1[0]) * u, 51]; return [(a[0] as number) + ((b[0] as number) - (a[0] as number)) * v, 9 + 42 * v]; };
/** Mặt sân, nằm trên mặt đất. 300 × 60. */
export function paintDormCourt(level: number): Px {
  const px = finePx(300, 60), white: Hex = level < 2 ? 0xe9dcc0 : 0xfff8ea;
  const face: Fill = level === 1 ? (x, y) => { const n = hash2(Math.floor(x), Math.floor(y), 4); return n > 0.93 ? 0x9a8a72 : n < 0.05 ? 0xdac6a0 : (Math.sin(x / 21 + y / 7) > 0.5 ? 0xb99f78 : 0xc4ab84); }
    : level < 5 ? (x, y) => ((x + y * 0.62) % 62 < 0.7 ? 0x9f9a90 : level === 2 && Math.sin(x / 17) + Math.sin(y / 5 + x / 41) > 1.5 ? 0xb1aca1 : 0xbdb8ac)
    : (x, y) => { const t = Math.sin(x / 43 + y / 13) * 0.5 + 0.5, blue: readonly Hex[] = [0x6d9fb8, 0x6496b0], clay: readonly Hex[] = [0xc98f74, 0xc0866c], out = level >= 8 && !((y >= 9 && y <= 51) && x >= 44 - ((y - 9) * 24) / 42 && x <= 290 - ((y - 9) * 28) / 42); return (out ? clay : blue)[t > 0.6 ? 1 : 0] as Hex; };
  px.poly([[32, 3], [297, 3], [272, 57], [3, 57]], face, level >= 7 ? 0x8a6f5c : 0x7f776c);
  if (level === 1) { px.path([L0, R0, R1, L1], white, 0.8, true); return crisp(px); }
  if (level >= 9) for (const v of [0.34, 0.67]) { px.line(34 - 30 * v, 3 + 54 * v, 20 - 12 * v, 3 + 54 * v, 0xf6ead2, 0.8); }
  px.path([L0, R0, R1, L1], white, 1, true); px.line(...on(0.5, 0), ...on(0.5, 1), white, 1); px.line(...on(0, 0.16), ...on(1, 0.16), white, 0.8); px.line(...on(0, 0.84), ...on(1, 0.84), white, 0.8);
  px.line(...on(0.34, 0), ...on(0.34, 1), white, 0.8); px.line(...on(0.66, 0), ...on(0.66, 1), white, 0.8);
  if (level >= 3) { const arc = (u: number, from: number, to: number, c: Hex): void => px.curve(Array.from({ length: 13 }, (_, i): Pt => { const a = ((from + ((to - from) * i) / 12) * Math.PI) / 180, [x, y] = on(u, 0.5); return [x + Math.cos(a) * 38 - Math.sin(a) * 8, y + Math.sin(a) * 18]; }), c, 0.9); const c: Hex = level >= 5 ? 0xfbd98a : white; arc(0, -90, 90, c); arc(1, 90, 270, c); }
  if (level >= 5) { const [x, y] = on(0.5, 0.5); px.ring(x, y, 17, 7.4, 0.9, 0xfbd98a); if (level === 10) { px.ellipse(x, y, 11, 4.8, 0x34557c); px.ring(x, y, 11, 4.8, 0.8, BRASS); F.star(px, x, y, 3.6, 0xffe39a); } }
  if (level >= 9) { px.path([[36, 5], [294, 5], [268, 55.4], [8, 55.4]], 0xfbf0dc, 0.8, true); }
  return crisp(px);
}
const bench = (px: Px, x: number, b: number, c: Ramp = R.stone): void => { F.shadow(px, x + 14, b, 15, 2); px.part(INK, (p) => { for (const d of [3, 21]) p.slab(x + d, b - 9, 4.6, 9, 1, c[1] as Hex); p.slab(x, b - 12.4, 29, 4.6, 1.8, (_, j) => (j < b - 10.8 ? pale(c[0] as Hex, 0.5) : (c[0] as Hex))); }); };
const tree = (px: Px, x: number, b: number): void => { px.part(INK, (p) => { p.slab(x - 2, b - 26, 5, 26, 1.6, (i) => (i < x ? (PAL.go[0] as Hex) : (PAL.go[2] as Hex)) as Hex); }); px.part((PAL.la[3] as Hex), (p) => { for (const [dx, dy, r] of [[-9, -32, 9], [9, -31, 9], [0, -42, 11], [-3, -30, 9]] as const) p.ellipse(x + dx, b + dy, r, r * 0.8, (PAL.la[1] as Hex)); }); for (const [dx, dy] of [[-10, -35], [6, -34], [-3, -46], [3, -41], [-5, -31]] as const) px.slab(x + dx, b + dy, 6, 2.4, 1.2, (PAL.la[0] as Hex)); for (const [dx, dy] of [[4, -28], [-8, -27], [9, -39]] as const) px.slab(x + dx, b + dy, 5, 2, 1, (PAL.la[2] as Hex)); };
/** Phần nhô cao hơn khung cho bảng rổ. */
export const GEAR_TOP = 24;
/** Đồ dùng trên sân: phần sau sân, trụ rổ hai đầu và lưới căng đúng vạch giữa. Mặt sân bắt đầu từ y = 50 + GEAR_TOP. */
export function paintCourtGear(level: number): Px {
  const px = finePx(300, 110 + GEAR_TOP); px.at(0, GEAR_TOP, () => gear(px, level)); return crisp(px);
}
function gear(px: Px, level: number): void {
  const G = 54, steel: Ramp = level >= 7 ? NAVY : level >= 5 ? R.steelBlue : level >= 2 ? R.metal : PAL.ri_sat;
  // Rào lưới, cột đèn.
  if (level >= 4) {
    px.polyFine([[40, 16], [292, 16], [292, G - 1], [40, G - 1]], mesh(8, 0xbfccd2)); px.part(INK_SOFT, (p) => { p.slab(39, 14, 254, 2.4, 1, steel[1] as Hex); for (let x = 39; x < 294; x += 42) p.slab(x, 14, 2.4, G - 14, 1, steel[1] as Hex); });
    for (const x of level === 10 ? [60, 126, 214, 276] : [70, 262]) { px.part(INK, (p) => { rod(p, x, 5, 3.4, G - 5, steel); if (level >= 7) p.slab(x - 8, 0.6, 20, 6, 1.8, steel[2] as Hex); else p.poly([[x - 5, 7], [x + 8, 7], [x + 4.6, 1], [x - 1.4, 1]], 0xe6edf0); }); if (level >= 7) for (const d of [-6, 0, 6]) px.slab(x + d, 2, 4.4, 3.4, 0.8, 0xfff8dc); px.tintPoly([[x - 5, 7], [x + 8, 7], [x + 20, 34], [x - 17, 34]], GLOW, 0.24); if (level === 10) px.rect(x - 8, 6.4, 20, 0.8, BRASS); }
    const nx = 176; px.part(INK, (p) => p.slab(nx, 22, 20, 24, 1.6, level === 10 ? BRASS : level >= 8 ? OAK[1] : 0x3f7a62)); px.slab(nx + 2, 24, 16, 20, 0.8, 0xfffaf0); px.rect(nx + 5, 26, 10, 1.4, 0xd96b6b); for (let i = 0; i < 5; i++) px.rect(nx + 4, 30 + i * 2.6, i % 2 ? 9 : 12, 0.8, 0x8a97a4);
  }
  // Xà đơn, xà kép, dụng cụ tập.
  if (level < 6 || level === 10) { px.part(INK, (p) => { for (const x of [48, 70]) rod(p, x, 18, 3, G - 18, steel); p.slab(46, 18, 27, 2.6, 1.2, steel[0] as Hex); }); if (level >= 2 && level < 6) px.part(INK, (p) => { for (const x of [80, 100]) rod(p, x, 34, 2.6, G - 34, steel); for (const x of [84, 104]) rod(p, x, 32, 2.6, G - 33, steel); p.slab(78, 33, 27, 2, 1, steel[0] as Hex); p.slab(82, 31, 27, 2, 1, steel[0] as Hex); }); }
  if (level >= 6) for (const [i, x] of (level === 10 ? [84, 104] : [48, 72, 96]).entries()) { const a: Hex = 0x3d8fb0, b: Hex = 0xf6c93b; F.shadow(px, x + 6, G, 9, 2); px.part(INK, (p) => { p.slab(x + 5, G - 30, 3, 30, 1.2, a); p.slab(x, G - 2.6, 13, 3, 1.2, a); if (i % 3 === 0) { p.ellipse(x + 6.4, G - 28, 7, 7, b); p.ellipse(x + 6.4, G - 28, 4, 4, 0xfff6d8); } else if (i % 3 === 1) { p.slab(x - 3, G - 30, 19, 2.8, 1.3, b); p.slab(x - 1, G - 14, 6, 2.6, 1.2, b); p.slab(x + 8, G - 14, 6, 2.6, 1.2, b); } else { p.line(x + 6.4, G - 28, x - 3, G - 8, b, 2); p.line(x + 6.4, G - 28, x + 16, G - 8, b, 2); p.slab(x - 6, G - 8, 7, 2.4, 1, a); p.slab(x + 13, G - 8, 7, 2.4, 1, a); } }); }
  if (level === 1) { bench(px, 206, G + 1); }
  if (level >= 3) for (const x of level >= 8 ? [] : [204, 240]) { if (level < 7) tree(px, x + 15, G - 3); bench(px, x, G + 1); }
  if (level === 6 || level === 7) { px.part(INK, (p) => { for (const x of [200, 270]) rod(p, x, 20, 3, G - 20, steel); p.poly([[194, 22], [203, 12], [270, 12], [280, 22], [280, 25], [194, 25]], (x, y) => (y > 22 ? (steel[1] as Hex) : Math.floor(x / 5) % 2 ? 0x86b0c8 : 0xa9cbdb)); }); }
  if (level >= 8) { // Bậc ngồi ốp đá, rồi chòi gỗ chỉ đồng.
    if (level < 10) for (let k = 2; k >= 0; k--) { const y = G - 7 - k * 6; px.part(INK, (p) => p.slab(202 + k * 3, y, 78 - k * 6, 8, 1.2, (x, j) => (j < y + 1.8 ? 0xf2ede2 : (x + k * 7) % 16 < 0.7 ? 0xa8a090 : 0xd2c8b6))); }
    else { px.part(INK, (p) => { for (const x of [204, 266]) rod(p, x, 22, 4, G - 22, OAK); p.slab(206, 40, 62, 3, 1.2, OAK[1]); p.slab(202, G - 10, 70, 4.6, 1.6, OAK[0]); p.poly([[194, 24], [214, 9], [258, 9], [280, 24], [280, 27], [194, 27]], (x, y) => (y > 24.6 ? BRASS : (y + (Math.floor(x / 6) % 2) * 2) % 5 < 0.8 ? (NAVY[2] as Hex) : (NAVY[0] as Hex)) as Hex); }); for (let x = 210; x < 266; x += 5) px.slab(x, G - 22, 2, 13, 0.8, OAK[2]); px.slab(232, 27, 8, 4, 1.8, GLOW, INK_SOFT, 0.5); px.tintPoly([[232, 31], [240, 31], [252, 46], [220, 46]], GLOW, 0.3); }
  }
  // Nước uống, thùng rác.
  if (level >= 2) px.part(INK, (p) => { p.slab(150, G - 13, 9, 13, 1.6, (_, j) => (j < G - 10.6 ? 0x8fc97a : 0x5f9a6a)); });
  if (level >= 3) { const ss = level >= 8; px.part(INK, (p) => { p.slab(130, G - (ss ? 19 : 17), ss ? 13 : 5, ss ? 19 : 17, 1.6, ss ? 0xdfe6ea : (R.stone[1] as Hex)); if (!ss) p.poly([[126, G - 4], [140, G - 4], [138, G + 1], [128, G + 1]], R.stone[0]); }); px.part(INK_SOFT, (p) => p.curve([[ss ? 134 : 133, G - 16], [ss ? 134 : 138, G - 20], [ss ? 139 : 141, G - 15]], ss ? 0x8d97a0 : 0xb98a4a, 1.4)); if (ss) px.slab(132, G - 10, 9, 2, 0.8, 0x9fcbdb); }
  // Góc ngắm sao: kính thiên văn trên bệ, bảng chòm sao.
  if (level >= 5) { px.part(INK, (p) => { p.ellipse(20, G + 1, 17, 4.6, R.stone[1] as Hex); p.ellipse(20, G - 1.6, 17, 4.6, pale(R.stone[0] as Hex, 0.4)); }); px.part(INK, (p) => { p.line(20, G - 18, 13, G - 2, 0x5c6b78, 1.4); p.line(20, G - 18, 27, G - 2, 0x5c6b78, 1.4); p.line(20, G - 18, 20, G - 1, 0x5c6b78, 1.4); p.poly([[10, G - 16], [12, G - 12.4], [31, G - 24], [28, G - 29.4]], level === 10 ? (NAVY[1] as Hex) : 0xfffdf6); }); px.line(28, G - 29, 31, G - 24, level >= 7 ? BRASS : 0x5b9fd0, 1.6); }
  if (level >= 9) { px.part(INK, (p) => { rod(p, 5, 24, 2.4, G - 25, steel); rod(p, 32, 24, 2.4, G - 25, steel); p.slab(3, 4, 34, 21, 1.8, level === 10 ? BRASS : (steel[1] as Hex)); }); px.slab(5, 6, 30, 17, 1, 0x27385a); const s: Pt[] = [[8, 18], [13, 13], [18, 15], [22, 10], [29, 9], [31, 17]]; px.path(s, 0x7f9dc2, 0.5); for (const [x, y] of s) px.slab(x - 0.8, y - 0.8, 1.7, 1.7, 0.8, 0xffe9a0); }
  if (level === 7) for (const x of [116, 164]) pot(px, x - 8, G + 2, 20, PAL.gach_tau, x); if (level >= 8) for (const x of [110, 164]) { pot(px, x - 8, G + 2, 20, level === 10 ? NAVY : PAL.gach_tau, x); if (level === 10) { px.rect(x - 6, G - 4, 16, 0.8, BRASS); px.tintEllipse(x + 2, G - 12, 12, 7, GLOW, 0.3); } }
  // Trụ rổ hai đầu sân, lưới đúng trên vạch giữa.
  if (level >= 3) { const post = paintHoopPost(level < 7 ? Math.max(1, level - 2) : level), [a, b] = [on(0, 0.42), on(1, 0.42)]; px.blit(post, Math.round(b[0] - 36), Math.round(b[1] + 50 - 96)); px.blit(post, Math.round(a[0] - 20), Math.round(a[1] + 50 - 96), true); }
  const net = paintNet(level === 1 ? 1 : Math.max(2, level), 42, 26); px.blit(net, 141 - 10, 101 - 80);
}
