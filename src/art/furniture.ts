import { INK, INK_SOFT, R } from './ramps';
import { Px, clump, hash2, mixHex, roundCorners, smoothNoise, type Fill, type Hex, type Pt, type Ramp } from './px';
import { backWindow, onFloor, onSide, outdoors, wash } from './shell';

export * from './shell';

/**
 * Đồ đạc dùng chung. Mỗi món là một khối liền: vẽ các mảng màu trước rồi mới viền quanh cả khối,
 * trong lòng vật chỉ có mảng sáng tối, không kẻ nét cắt ngang. Góc nào cũng bo tròn.
 */
type Tones = readonly [Hex, Hex, Hex, Hex, Hex];
const frac = (n: number): number => n - Math.floor(n);
const lift = (c: Hex, t: number): Hex => mixHex(c, 0xffffff, t);

const WOODY: ReadonlySet<Ramp> = new Set<Ramp>([R.wood, R.woodDark, R.woodPale, R.clay]);
/** Mặt gỗ có vân uốn dài liền nét; chất liệu khác thì trơn, chỉ có dải sáng mềm bên trái. */
export function skin(ramp: Ramp, x: number, y: number, w: number, h: number): Fill {
  const [hi, base, lo] = [mixHex(ramp[0] as Hex, ramp[1] as Hex, 0.35), ramp[1] as Hex, ramp[2] as Hex];
  if (WOODY.has(ramp)) return (i, j) => { const v = frac((j - y) / 5.5 + smoothNoise((i - x) / 21 + y, (j - y) / 9, 7) * 1.9); return i > x + w - 3 || j > y + h - 3 ? mixHex(base, lo, 0.6) : v < 0.12 ? mixHex(base, lo, 0.42) : v < 0.2 ? mixHex(base, hi, 0.5) : base; };
  return (i, j) => (i > x + w - 3 || j > y + h - 3 ? mixHex(base, lo, 0.65) : i < x + 2.5 ? hi : base);
}

export function shadow(px: Px, cx: number, cy: number, rx: number, ry: number, a = 0.22): void {
  px.tintEllipse(cx, cy, rx, ry, 0x4a3350, a * 0.55);
  px.tintEllipse(cx, cy, rx * 0.8, ry * 0.75, 0x4a3350, a * 0.5);
}

/** Khối hộp nhìn chếch từ trên: mặt trước, mặt trên và (nếu skew ≠ 0) một mặt bên, liền thành một dáng. */
export function block(px: Px, x: number, base: number, w: number, h: number, d: number, ramp: Ramp, skew = 0, line: Hex = INK): void {
  const top = base - h, r = Math.min(2.6, h * 0.25);
  px.part(line, (p) => {
    const l = x + 1, e = x + w - 1, side = (ramp[2] === undefined ? ramp[1] : mixHex(ramp[2] as Hex, ramp[3] as Hex, 0.45)) as Hex;
    if (skew > 0) p.poly(roundCorners([[e - 3, top], [e + skew, top - d + 1.5], [e + skew, base - d - 1], [e - 3, base - 1]], 1.6), side);
    if (skew < 0) p.poly(roundCorners([[l + 3, top], [l + skew, top - d + 1.5], [l + skew, base - d - 1], [l + 3, base - 1]], 1.6), side);
    if (d > 0) p.polyFine(roundCorners([[l, top + 3], [l + skew + 1, top - d + 1], [e + skew - 0.5, top - d + 1], [e, top + 3]], 1.8), (_, j) => (j < top - d + 2 ? lift(ramp[0] as Hex, 0.3) : (ramp[0] as Hex)));
    p.slab(l, top + 1, w - 2, h - 2, r, skin(ramp, l, top + 1, w - 2, h - 2), undefined, 1, true);
    // Mép trước bắt sáng, thay cho nét kẻ ngăn hai mặt.
    p.slab(l + 0.5, top + 1, w - 3, 1, 0.5, lift(ramp[0] as Hex, 0.35));
  });
}

/** Chân bàn, chân ghế: thanh tròn thuôn dưới. */
const leg = (p: Px, x: number, y: number, w: number, h: number, c: Hex): void => p.slab(x, y, w, h, Math.min(1.5, w / 2), (i) => (i < x + 0.8 ? lift(c, 0.2) : c), undefined, 1, true);

export function table(px: Px, x: number, base: number, w: number, h: number, d: number, ramp: Ramp, skew = 0): void {
  shadow(px, x + w / 2, base, w / 2 + 3, 4);
  const top = base - h;
  px.part(INK, (p) => { for (const lx of [x + 3 + skew, x + w - 5 + skew]) leg(p, lx, top - d + 4, 2.5, h - 3, ramp[3] as Hex); });
  px.part(INK, (p) => { for (const lx of [x + 2, x + w - 5]) leg(p, lx, top + 2, 3, h - 3, ramp[2] as Hex); });
  px.part(INK, (p) => {
    p.slab(x + 1, top - 1, w - 2, 5, 2, ramp[2] as Hex);
    const fill = skin(ramp, x, top - d, w + 40, d + 40) as (i: number, j: number) => Hex;
    p.polyFine(roundCorners([[x + 1, top + 1.5], [x + skew + 1.5, top - d + 1], [x + w - 1.5 + skew, top - d + 1], [x + w - 1, top + 1.5]], 2), (i, j) => (j > top + 0.4 ? lift(ramp[0] as Hex, 0.28) : j < top - d + 2 ? lift(ramp[0] as Hex, 0.15) : mixHex(ramp[0] as Hex, fill(i, j), 0.45)));
  });
}

export function chairBack(px: Px, x: number, base: number, w = 18, ramp: Ramp = R.wood): void {
  px.part(INK, (p) => { for (const lx of [x + 2, x + w - 4]) leg(p, lx, base - 16, 2, 15, ramp[2] as Hex); });
  px.part(INK, (p) => p.slab(x + 1, base - 12, w - 2, 3, 1.4, ramp[2] as Hex));
  px.part(INK, (p) => {
    p.slab(x + 1, base - 26, w - 2, 11, 3.6, (_, j) => (j < base - 24 ? lift(ramp[0] as Hex, 0.25) : j > base - 18 ? mixHex(ramp[1] as Hex, ramp[2] as Hex, 0.6) : (ramp[1] as Hex)), undefined, 1, true);
    // Khe tay cầm ở lưng ghế.
    p.slab(x + w / 2 - 3, base - 23, 6, 1.5, 0.75, ramp[3] as Hex);
  });
}

/** Ghế gỗ nhìn nghiêng. dir = 1: tựa lưng bên trái, người ngồi nhìn sang phải. */
export function chairSide(px: Px, x: number, base: number, dir: 1 | -1, ramp: Ramp = R.wood): void {
  const X = (v: number) => (dir === 1 ? x + v : x + 17 - v), quad = (pts: readonly Pt[]): Pt[] => roundCorners(pts.map(([a, b]) => [X(a), b] as Pt), 1.2);
  shadow(px, x + 9, base, 10, 3);
  px.part(INK, (p) => { p.poly(quad([[1.5, base - 13], [4, base - 13], [3, base - 1], [0.5, base - 1]]), ramp[2] as Hex); p.poly(quad([[13, base - 13], [15.5, base - 13], [16, base - 1], [13.5, base - 1]]), ramp[2] as Hex); });
  px.part(INK, (p) => {
    p.poly(quad([[0, base - 31], [3, base - 31], [4.5, base - 11], [1.5, base - 11]]), ramp[2] as Hex);
    p.poly(quad([[-0.5, base - 31], [3.5, base - 31.5], [4.2, base - 22], [0.4, base - 21.5]]), ramp[0] as Hex);
    const [l, r] = dir === 1 ? [x + 1, x + 17] : [x, x + 16];
    p.slab(l, base - 15, r - l, 4, 1.8, (_, j) => (j < base - 13.8 ? lift(ramp[0] as Hex, 0.25) : (ramp[1] as Hex)), undefined, 1, true);
  });
}

/** Ghế bọc nệm nhìn nghiêng, tròn và phồng như gối. */
export function armchair(px: Px, x: number, base: number, dir: 1 | -1, ramp: Ramp): void {
  const X = (dx: number, w: number) => (dir === 1 ? x + dx : x + 19 - dx - w), puff = (p: Px, dx: number, y: number, w: number, h: number, r: number, c: Hex) => p.slab(X(dx, w), y, w, h, r, (_, j) => (j < y + 1.6 ? lift(c, 0.28) : j > y + h - 2 ? mixHex(c, ramp[3] as Hex, 0.35) : c), undefined, 1, true);
  shadow(px, x + 10, base, 12, 3);
  px.part(INK, (p) => { for (const dx of [2, 15]) p.slab(X(dx, 2), base - 5, 2, 4, 1, R.woodDark[2]); });
  px.part(INK, (p) => { puff(p, 1, base - 11, 18, 7, 3, ramp[1] as Hex); puff(p, 0, base - 32, 7, 27, 3.5, ramp[1] as Hex); });
  px.part(INK, (p) => puff(p, 6, base - 17, 14, 6, 2.6, ramp[0] as Hex));
  px.slab(X(2, 1.5), base - 25, 1.5, 1.5, 0.7, R.gold[1]);
}
/** Ghế dài bọc nệm cho phòng sinh hoạt. */
export function sofa(px: Px, x: number, base: number, w: number, ramp: Ramp): void {
  const puff = (p: Px, X: number, y: number, W: number, h: number, r: number, c: Hex) => p.slab(X, y, W, h, r, (_, j) => (j < y + 2 ? lift(c, 0.28) : j > y + h - 2.5 ? mixHex(c, ramp[3] as Hex, 0.35) : c), undefined, 1, true);
  shadow(px, x + w / 2, base, w / 2 + 6, 4);
  px.part(INK, (p) => { for (const lx of [x + 1, x + w - 4]) p.slab(lx, base - 5, 3, 4, 1.2, R.woodDark[2]); });
  px.part(INK, (p) => puff(p, x + 1, base - 37, w - 2, 30, 6, ramp[1] as Hex));
  for (const s of [0, 1]) px.part(INK, (p) => puff(p, x + 6 + s * (w / 2 - 6), base - 20, w / 2 - 7, 14, 4, ramp[0] as Hex));
  for (const X of [x - 3, x + w - 6]) px.part(INK, (p) => puff(p, X, base - 27, 9, 24, 4, mixHex(ramp[1] as Hex, ramp[2] as Hex, 0.4)));
  px.part(INK, (p) => { p.slab(x + 10, base - 29, 12, 11, 3.5, R.gold[1]); });
}

// ---------------------------------------------------------------------------
// Tranh, bảng, giấy dán tường
// ---------------------------------------------------------------------------

/** Khuôn mặt tròn có tóc, hai mắt, má hồng; dùng cho ảnh thẻ, tranh. */
export function face(px: Px, cx: number, cy: number, r: number, hair: Hex, shirt: Hex, long = false): void {
  const skinTone = 0xf8d3ae;
  if (long) px.slab(cx - r * 1.25, cy - r, r * 2.5, r * 2.7, r, hair);
  px.slab(cx - r * 1.5, cy + r * 1.05, r * 3, r * 1.9, r * 0.9, shirt);
  px.ellipse(cx, cy, r, r, skinTone);
  px.polyFine([[cx - r - 1, cy - r - 1.5], [cx + r + 1, cy - r - 1.5], [cx + r + 1, cy + r * 0.4], [cx - r - 1, cy + r * 0.4]], (x, y) => { const d = Math.hypot(x - cx, y - cy); return d < r * 1.22 && (y < cy - r * 0.32 + Math.abs(x - cx) * 0.14 || Math.abs(x - cx) > r * 0.92) ? hair : null; });
  for (const s of [-1, 1]) { px.speck(cx + s * r * 0.4 - (s < 0 ? 0 : 0.5), cy + r * 0.15, 0x4a3438); px.speck(cx + s * r * 0.4 - (s < 0 ? 0 : 0.5), cy + r * 0.15 + 0.5, 0x4a3438); px.speck(cx + s * r * 0.68 - 0.25, cy + r * 0.55, 0xf0a59a); }
}
/** Trái tim nhỏ. */
export function heart(px: Px, cx: number, cy: number, r: number, c: Hex): void {
  px.ellipse(cx - r * 0.5, cy - r * 0.3, r * 0.52, r * 0.52, c); px.ellipse(cx + r * 0.5, cy - r * 0.3, r * 0.52, r * 0.52, c);
  px.poly([[cx - r * 1.05, cy], [cx + r * 1.05, cy], [cx, cy + r * 1.1]], c);
}
/** Ngôi sao năm cánh, đầu cánh hơi tròn. */
export const starPts = (cx: number, cy: number, r: number): Pt[] => roundCorners(Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? r * 0.48 : r; return [cx + Math.cos(a) * k, cy + Math.sin(a) * k] as Pt; }), r * 0.12);
export const star = (px: Px, cx: number, cy: number, r: number, c: Hex): void => px.poly(starPts(cx, cy, r), c);
/** Đinh ghim đầu tròn. */
export const pin = (px: Px, x: number, y: number, c: Hex = 0xe2553f): void => { px.slab(x - 1, y - 1, 2.5, 2.5, 1.2, c); px.speck(x - 0.5, y - 0.5, 0xffd9cc); };
/** Bản đồ mềm: bờ biển lượn, thềm cát và nước nông. */
export function mapFill(x: number, y: number, w: number): (i: number, j: number) => Hex {
  return (i, j) => { const n = smoothNoise((i - x) / 15, (j - y) / 12, Math.round(w)) * 0.8 + smoothNoise((i - x) / 6, (j - y) / 6, 3) * 0.2; return n > 0.66 ? 0x8cc35f : n > 0.545 ? 0xa9d774 : n > 0.515 ? 0xf6e6b4 : n > 0.45 ? 0xb5e0ea : 0x99cfe2; };
}

export function poster(px: Px, x: number, y: number, w: number, h: number, kind: 'calendar' | 'cert' | 'map' | 'art' | 'chart' | 'photo' | 'notice'): void {
  px.tintPoly(roundCorners([[x + 1, y + 2], [x + w + 1.5, y + 2], [x + w + 1.5, y + h + 2], [x + 1, y + h + 2]], 2), 0x4a3350, 0.16);
  const wooden = kind === 'cert' || kind === 'photo' || kind === 'art', frame = kind === 'notice' ? R.wood[2] : wooden ? R.wood[1] : 0xc9b7a4, edge = wooden || kind === 'notice' ? 1.5 : 0.5;
  px.slab(x, y, w, h, 2, 0xfffbf1, mixHex(frame, INK, wooden || kind === 'notice' ? 0.35 : 0.3), 0.5);
  if (edge > 1) px.slab(x + 0.5, y + 0.5, w - 1, h - 1, 1.6, null, lift(frame, 0.12), 1);
  const m = edge > 1 ? 1.5 : 1;
  switch (kind) {
    case 'calendar': {
      const head = Math.round(h * 0.28);
      px.slab(x + 0.5, y + 0.5, w - 1, head + 2, 1.8, 0xee6b5b); px.rect(x + 0.5, y + head, w - 1, 2.5, 0xfffbf1);
      for (const u of [0.28, 0.72]) px.slab(x + w * u - 0.75, y - 1.5, 1.5, 4, 0.7, 0xb8a89c);
      heart(px, x + w / 2, y + head * 0.55, 2, 0xffe3dc);
      for (let j = 0; y + head + 4 + j * 4 < y + h - 2.5; j++) for (let i = 0; i * 4 + 4 < w - 2; i++) px.slab(x + 3 + i * 4 + ((w - 4) % 4) / 2, y + head + 3.5 + j * 4, 2, 2, 0.8, hash2(i, j, 4) > 0.86 ? 0xee6b5b : 0xcfc6c2);
      break;
    }
    case 'cert':
      px.slab(x + 3, y + 3, w - 6, h - 6, 1.5, 0xfffdf4, 0xf0c15a, 0.5);
      px.slab(x + w * 0.28, y + 5.5, w * 0.44, 1.5, 0.7, 0xe06a54);
      for (const [i, long] of [0.5, 0.34].entries()) if (y + 9 + i * 2.5 < y + h - 6) px.slab(x + w / 2 - (w * long) / 2, y + 9 + i * 2.5, w * long, 1, 0.5, 0xc9c0c4);
      px.poly([[x + w - 9, y + h - 7], [x + w - 5, y + h - 7], [x + w - 5.5, y + h - 1.5], [x + w - 7, y + h - 3], [x + w - 8.5, y + h - 1.5]], 0xd8513f); px.ellipse(x + w - 7, y + h - 8, 2, 2, 0xf7cd5b);
      break;
    case 'map': px.slab(x + m, y + m, w - m * 2, h - m * 2, 1.5, mapFill(x, y, w), undefined, 1, true); break;
    case 'art':
      px.slab(x + m, y + m, w - m * 2, h - m * 2, 1.2, (i, j) => {
        const u = (i - x) / w, v = (j - y) / h;
        if (Math.hypot((u - 0.74) * w, (v - 0.26) * h) < Math.min(w, h) * 0.12) return 0xfbd266;
        const near = 0.72 + Math.sin(u * 4.4 + 0.6) * 0.09, far = 0.6 + Math.cos(u * 5.2) * 0.13;
        return v > near ? 0x8fc95f : v > far ? 0x6fb06a : wash([0xaee0f2, 0xd8f1f4], v * 1.3, i, j);
      }, undefined, 1, true);
      break;
    case 'chart':
      for (let j = 0; 4 + j * 6.5 < h - 5; j++) for (let i = 0; 4 + i * 6.5 < w - 5; i++) px.slab(x + 3.5 + i * 6.5, y + 3.5 + j * 6.5, 5, 5, 1.6, [0xf5a08c, 0x9cc9ea, 0xfad977, 0xabd77e][(i + j * 3) % 4] as Hex);
      break;
    case 'photo': {
      px.slab(x + m, y + m, w - m * 2, h - m * 2, 1.2, 0xbfe4f0);
      const r = Math.min(w, h) * 0.17, n = hash2(Math.round(x), Math.round(y), 5);
      face(px, x + w / 2, y + h * 0.42, r, n > 0.5 ? 0x6e4d42 : 0x8a5d44, n > 0.35 ? 0xffffff : 0x86a9d8, n > 0.6);
      px.rect(x + m, y + h - m - 0.5, w - m * 2, 0.5, 0x9fc9d8);
      break;
    }
    case 'notice':
      px.slab(x + m, y + m, w - m * 2, h - m * 2, 1.2, (i, j) => (hash2(Math.floor(i / 2), Math.floor(j / 2), 7) > 0.82 ? 0xd7a068 : 0xe0ac74));
      for (let i = 0; i < 6; i++) { const W = (w - 12) / 3, H = h / 2 - 5, X = x + 3.5 + (i % 3) * (W + 2.5), Y = y + 4 + (i > 2 ? H + 2.5 : 0) + (i % 2); px.slab(X, Y, W, H, 1.2, [0xfff4d3, 0xb9dff0, 0xfbe08a, 0xf9c3cd, 0xfffdf6, 0xcde9a4][i] as Hex); if (H > 5) px.slab(X + 1.5, Y + 3.5, W - 3.5, 0.75, 0.3, 0xa99a94); pin(px, X + W / 2, Y + 0.5); }
      break;
  }
}

/** Dòng chữ phấn viết tay: từng cụm sóng nhỏ liền nét, cách nhau như các tiếng trong câu. */
export function scribble(px: Px, x: number, y: number, len: number, seed: number, c: Hex): void {
  for (let at = 0, i = 0; at < len; i++) {
    const word = 5 + hash2(i, seed, 2) * 8, end = Math.min(len, at + word), pts: Pt[] = [];
    for (let t = at; t <= end; t += 1.2) pts.push([x + t, y + Math.sin(t * 2.1 + seed) * 0.9 - (hash2(Math.round(t), seed, 6) > 0.8 ? 1.4 : 0)]);
    if (pts.length > 2) px.curve(pts, c, 0.5);
    at = end + 2.6;
  }
}
export function blackboard(px: Px, x: number, y: number, w: number, h: number, smart = false): void {
  px.tintPoly(roundCorners([[x - 2, y], [x + w + 5, y], [x + w + 5, y + h + 6], [x - 2, y + h + 6]], 3), 0x4a3350, 0.18);
  px.part(INK, (p) => { p.slab(x - 3, y - 3, w + 6, h + 6, 3, (_, j) => (j < y - 1.6 ? lift((smart ? R.metal[1] : R.wood[0]) as Hex, 0.2) : (smart ? R.metal[1] : R.wood[1]) as Hex), undefined, 1, true); });
  px.slab(x, y, w, h, 1.8, (i, j) => (smart ? wash([0xf2fbfd, 0xd9eff7, 0xc3e3ef], (i - x + j - y) / (w + h), i, j) : wash([0x4f9374, 0x427f63, 0x376d55], 0.15 + ((j - y) / h) * 0.6, i, j)), undefined, 1, true);
  const chalk = smart ? 0x5b8fc4 : 0xf1f7ee;
  for (let r = 0; 7 + r * 7 < h - 4; r++) scribble(px, x + 6, y + 7 + r * 7, w * (r % 2 ? 0.34 : 0.44), r + 3, chalk);
  if (smart) { px.curve([[x + w - 42, y + h - 9], [x + w - 32, y + 15], [x + w - 21, y + 20], [x + w - 8, y + 7]], 0xee6b5b, 1); px.slab(x + w - 43, y + h - 7, 37, 1, 0.5, 0x5b8fc4); }
  else {
    px.path([[x + w - 33, y + h - 8], [x + w - 21, y + 9], [x + w - 9, y + h - 8]], chalk, 0.5, true); px.line(x + w - 21, y + 9, x + w - 21, y + h - 8, chalk, 0.5);
    px.part(INK_SOFT, (p) => { p.slab(x + 10, y + h + 0.5, 11, 2.5, 1.2, 0xfffdf6); p.slab(x + w * 0.6, y + h + 0.5, 6, 2.5, 1.2, 0xf8bb68); });
  }
}

// ---------------------------------------------------------------------------
// Tủ, kệ, cây, cúp
// ---------------------------------------------------------------------------

const SPINES: readonly Hex[] = [0xe0705f, 0x6b9fd0, 0x7dbb68, 0xf2c152, 0xa587c4, 0x5fb3ac, 0xf4ecdc, 0xe89a5e];
/** Một hàng sách đứng sát nhau, gáy bo tròn, thỉnh thoảng chen món đồ nhỏ xinh. */
export function books(px: Px, x: number, base: number, w: number, high: number, seed: number): void {
  for (let bx = x, i = 0; bx < x + w - 2; i++) {
    const r = hash2(i, seed, 3), left = x + w - bx;
    if (r > 0.9 && left > 7 && high > 7) {
      // Chậu cây tí hon hoặc quả cầu tuyết.
      if (hash2(i, seed, 5) > 0.5) { px.slab(bx + 1, base - 3, 4.5, 3, 1, 0xe79a78); px.ellipse(bx + 2, base - 4.5, 1.6, 1.8, R.leaf[1]); px.ellipse(bx + 4.2, base - 5, 1.6, 2, R.leaf[0]); }
      else { px.slab(bx + 1, base - 1.5, 5, 1.5, 0.7, R.wood[3]); px.ellipse(bx + 3.2, base - 4, 2.4, 2.4, 0xd5eef5); px.speck(bx + 2.2, base - 5.2, 0xffffff); }
      bx += 7; continue;
    }
    const bw = Math.min(left, 2.5 + Math.floor(r * 3) * 0.5), bh = high * (0.72 + hash2(i, seed, 9) * 0.26), c = SPINES[Math.floor(hash2(i, seed, 4) * SPINES.length)] as Hex, dark = mixHex(c, 0x5a3040, 0.28);
    px.slab(bx, base - bh, bw, bh, 0.8, (a, b) => (a >= bx + bw - 0.5 ? dark : a < bx + 0.6 ? lift(c, 0.35) : b > base - bh + 2 && b < base - bh + 3.1 ? lift(c, 0.55) : c), undefined, 1, true);
    bx += bw;
  }
}
export function bookcase(px: Px, x: number, base: number, w: number, h: number, ramp: Ramp, seed = 1, shelves = 4): void {
  shadow(px, x + w / 2, base, w / 2 + 4, 4);
  block(px, x, base, w, h, 5, ramp, 4);
  const sh = (h - 6) / shelves, dark = mixHex(ramp[3] as Hex, ramp[4] as Hex, 0.4);
  for (let s = 0; s < shelves; s++) {
    const y = base - h + 3.5 + s * sh;
    px.slab(x + 3, y, w - 6, sh - 2, 1.5, (_, j) => (j < y + 1.5 ? (ramp[4] as Hex) : dark), undefined, 1, true);
    books(px, x + 4, y + sh - 2, w - 8, sh - 4, seed * 7 + s);
    px.slab(x + 2.5, y + sh - 2, w - 5, 1.5, 0.7, lift(ramp[0] as Hex, 0.12));
  }
}

/** Chiếc lá bầu có gân giữa, cong võng xuống ở đầu lá. */
function leaf(p: Px, x: number, y: number, angle: number, len: number, wide: number, ramp: Ramp, tone: number): void {
  const spine: Pt[] = [], n = 9;
  for (let i = 0; i <= n; i++) { const t = i / n; spine.push([x + Math.cos(angle) * len * t, y + Math.sin(angle) * len * t + t * t * len * 0.28 * Math.abs(Math.cos(angle))]); }
  const edge = (s: 1 | -1) => spine.map(([a, b], i) => { const q = spine[Math.min(n, i + 1)] as Pt, o = spine[Math.max(0, i - 1)] as Pt, dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1, r = Math.sin(Math.PI * Math.min(1, (i / n) * 0.92 + 0.06)) ** 0.8 * wide * 0.5 * s; return [a - (dy / l) * r, b + (dx / l) * r] as Pt; });
  p.poly([...edge(1), ...edge(-1).reverse()], ramp[tone + 1] as Hex); p.poly([...edge(-1), ...[...spine].reverse()], ramp[tone] as Hex);
  p.curve(spine.slice(0, n - 1), lift(ramp[tone] as Hex, 0.3), 0.5);
}
export function plant(px: Px, x: number, base: number, size = 1, pot: Ramp = R.red, seed = 3): void {
  x = onFloor(px, x, base, 9 * size);
  shadow(px, x, base, 8 * size, 3);
  const h = 9 * size, top = base - h - 2, n = size > 0.7 ? 9 : 6;
  px.part(INK, (p) => {
    // Lá sau xòe ngang trước, lá giữa vươn cao sau.
    const fan = Array.from({ length: n }, (_, i) => ({ a: -Math.PI * (0.1 + (0.8 * i) / (n - 1)) + (hash2(i, seed, 1) - 0.5) * 0.18, i })).sort((q, r) => Math.abs(Math.cos(r.a)) - Math.abs(Math.cos(q.a)));
    for (const { a, i } of fan) leaf(p, x + Math.cos(a) * 1.5 * size, top + 1, a, (12 + Math.abs(Math.sin(a)) * 7 + hash2(i, seed, 2) * 3) * size, 6.4 * size, R.leafCool, (i + seed) % 2);
  });
  px.part(INK, (p) => {
    p.poly(roundCorners([[x - 5.5 * size, top + 2], [x + 5.5 * size, top + 2], [x + 4 * size, base - 1], [x - 4 * size, base - 1]], 2 * size), (i) => (i > x + 2 * size ? pot[2] : pot[1]) as Hex);
    p.slab(x - 6.5 * size, top, 13 * size, 3.5 * size, 1.6 * size, (i) => (i < x - 2 * size ? lift(pot[0] as Hex, 0.25) : (pot[0] as Hex)), undefined, 1, true);
  });
}
export function bush(px: Px, x: number, base: number, w: number, h: number, seed: number, flowers = false): void {
  const n = Math.max(2, Math.round(w / 16));
  const blobs = Array.from({ length: n }, (_, i) => [x + (w * (i + 0.5)) / n, base - h * 0.5, w / n * 0.75 + 2, h * 0.52] as const);
  clump(px, blobs, R.leaf, seed, flowers ? { accent: [0xfff6d6, 0xf9b6c4, 0xf9d45e], accentRate: 0.2 } : {});
}

export function trophy(px: Px, x: number, base: number, s = 1): void {
  const h = 15 * s, w = 5 * s, cy = base - h + 1;
  px.part(INK, (p) => {
    for (const d of [-1, 1]) p.ring(x + 0.5 + d * w * 1.05, cy + h * 0.24, 2.6 * s, 2.9 * s, Math.max(0.6, 1 * s), R.gold[2]);
    p.poly(roundCorners([[x + 0.5 - w, cy], [x + 0.5 + w, cy], [x + 0.5 + w * 0.75, cy + h * 0.42], [x + 0.5 + 1.2 * s, cy + h * 0.56], [x + 0.5 - 1.2 * s, cy + h * 0.56], [x + 0.5 - w * 0.75, cy + h * 0.42]], 1.6 * s), (i) => (i < x - w * 0.35 ? 0xfff0a8 : i > x + w * 0.5 ? 0xe9ad3a : 0xfbcf4f));
    p.slab(x - 0.6 * s, cy + h * 0.5, 2.2 * s, h * 0.28, 0.6, 0xe9ad3a); p.slab(x + 0.5 - w * 0.75, base - 3.5 * s, w * 1.5, 3.5 * s - 1, 1, R.wood[3]);
  });
  if (s >= 0.8) star(px, x + 0.5, cy + h * 0.24, 2 * s, 0xfff6d0);
}

export function locker(px: Px, x: number, base: number, w: number, h: number, ramp: Tones = R.metal, glass = false): void {
  shadow(px, x + w / 2, base, w / 2 + 3, 4);
  block(px, x, base, w, h, 5, ramp, 4);
  const dw = (w - 6) / 2, top = base - h + 3.5, dh = h - 7, line = mixHex(ramp[2], ramp[3], 0.55);
  for (const i of [0, 1]) {
    const X = x + 2.5 + i * (dw + 1), wood = WOODY.has(ramp);
    px.slab(X, top, dw, dh, 2, null, line, 0.5);
    if (glass) {
      const gh = dh * 0.56;
      px.slab(X + 2, top + 2, dw - 4, gh, 1.6, (a, b) => { const g = (((a - X) * 1.1 + (b - top)) % 19 + 19) % 19; return g < 4 ? 0xeaf7f9 : g > 7 && g < 8.6 ? 0xd6edf2 : wash([0xb9dde7, 0x98c6d5], (b - top) / gh, a, b); }, line, 0.5, true);
      if (dh > 30) px.slab(X + 2, top + 2 + gh * 0.5, dw - 4, 1, 0.4, lift(ramp[1], 0.3));
    } else if (wood) px.slab(X + 2, top + 2.5, dw - 4, dh - 5, 2, null, mixHex(ramp[1], ramp[2], 0.6), 0.5);
    else for (let k = 0; k < Math.min(3, Math.floor(dh / 10)); k++) px.slab(X + 2.5, top + 3.5 + k * 2.6, dw - 5, 1.2, 0.6, line);
    px.slab(X + (i ? 1.4 : dw - 2.9), base - h * 0.4, 1.5, 5, 0.75, wood ? R.gold[1] : ramp[4]);
  }
}

// ---------------------------------------------------------------------------
// Đèn, quạt, máy móc
// ---------------------------------------------------------------------------

/** Đèn chùm nhỏ của bậc cao nhất. */
export function chandelier(px: Px, x: number): void {
  px.tintEllipse(x + 0.5, 18, 28, 16, 0xfff2b0, 0.16); px.tintEllipse(x + 0.5, 18, 17, 11, 0xfff2b0, 0.16);
  px.rect(x, 0, 1, 12, R.gold[3]);
  px.part(INK, (p) => { p.curve([[x - 12, 15], [x - 8, 20], [x + 0.5, 18.5], [x + 9, 20], [x + 13, 15]], R.gold[2], 1.6); p.slab(x - 1.5, 11, 4, 8, 2, R.gold[1]); for (const dx of [-12, -6, 6.5, 12.5]) { p.slab(x + dx - 1, 11 + (Math.abs(dx) < 8 ? 3 : 0), 3, 4.5, 1.5, 0xfff6c8); } });
  for (const dx of [-8, 0, 8]) px.slab(x + dx - 0.25, 21.5, 1.5, 2.5, 0.7, 0xe0f1f4);
}
/** Bóng đèn tròn treo dây của phòng cũ. */
export function bareBulb(px: Px, x: number, len = 15): void {
  px.tintEllipse(x + 0.5, len + 6, 18, 13, 0xffe58a, 0.12); px.tintEllipse(x + 0.5, len + 6, 11, 8, 0xffe58a, 0.16);
  px.rect(x, -24, 1, len + 24, 0x7a625a); px.part(INK_SOFT, (p) => { p.slab(x - 1, len - 1, 3, 4, 1, R.plastic[0]); p.ellipse(x + 0.5, len + 6, 3, 3.6, 0xffe79a); }); px.speck(x - 0.5, len + 5, 0xffffff);
}
export function lamp(px: Px, x: number, len: number, ramp: Ramp = R.board): void {
  px.tintPoly(roundCorners([[x - 6, len + 10], [x + 7, len + 10], [x + 17, len + 34], [x - 16, len + 34]], 6), 0xfff2b8, 0.13);
  px.rect(x, -24, 1, len + 24, 0x7a625a);
  px.ellipse(x + 0.5, len + 9.5, 4, 2, 0xfff0b8);
  px.part(INK, (p) => p.polyFine(Array.from({ length: 13 }, (_, i) => { const a = Math.PI + (i / 12) * Math.PI; return [x + 0.5 + Math.cos(a) * 8, len + 9 + Math.sin(a) * 8.5] as Pt; }), (i) => (i < x - 2.5 ? lift(ramp[0] as Hex, 0.3) : i > x + 4.5 ? (ramp[2] as Hex) : (ramp[1] as Hex))));
}
export function tubeLight(px: Px, x: number, y = 7, w = 34): void {
  px.tintPoly(roundCorners([[x + 1, y + 5], [x + w - 1, y + 5], [x + w + 12, y + 28], [x - 12, y + 28]], 8), 0xfff6cc, 0.12); px.tintPoly(roundCorners([[x + 3, y + 5], [x + w - 3, y + 5], [x + w + 4, y + 17], [x - 4, y + 17]], 6), 0xfff6cc, 0.13);
  for (const dx of [6, w - 7]) px.rect(x + dx, -24, 0.5, y + 24, 0x8a93a0);
  px.part(INK_SOFT, (p) => { p.slab(x + 1, y + 0.5, w - 2, 4, 2, (_, j) => (j < y + 1.6 ? 0xffffff : R.steelBlue[0]), undefined, 1, true); });
  px.slab(x + 2.5, y + 3.5, w - 5, 2, 1, 0xfffbe2);
}
export function wallFan(px: Px, x: number, y: number, frame = 0): void {
  px.part(INK, (p) => p.slab(x + 7, y + 2, 4, 13, 2, R.metal[1]));
  px.part(INK, (p) => p.ellipse(x, y, 8.5, 8.5, (i, j) => { const a = Math.atan2(j - y, i - x) + frame * 0.5; return frac((a + 7) / ((Math.PI * 2) / 3)) < 0.55 ? 0x9fd0e2 : 0xeaf3f5; }));
  px.ring(x + 0.5, y + 0.5, 6, 6, 0.5, R.metal[1]); px.ellipse(x, y, 2, 2, R.steelBlue[2]); px.speck(x - 0.5, y - 0.5, 0xffffff);
}
export function aircon(px: Px, x: number, y: number, w = 40): void {
  px.tintPoly(roundCorners([[x + 1, y + 3], [x + w + 2, y + 3], [x + w + 2, y + 15], [x + 1, y + 15]], 3), 0x4a3350, 0.15);
  px.part(INK_SOFT, (p) => p.slab(x + 1, y + 1, w - 2, 10, 3.5, (_, j) => (j < y + 3 ? 0xffffff : j > y + 8.5 ? 0xdfe5ea : 0xf4f6f7), undefined, 1, true));
  px.slab(x + 4, y + 7, w - 8, 1.5, 0.7, 0xa9b9c4); px.slab(x + w - 7, y + 3.5, 1.5, 1.5, 0.7, 0x6fd68a);
}
export function monitor(px: Px, x: number, base: number, on: boolean, big = false): void {
  const [w, h] = big ? [26, 19] : [22, 17], top = base - h - 4;
  px.part(INK, (p) => { p.slab(x + w / 2 - 1.5, base - 6, 3, 5, 0.8, R.plastic[1]); p.slab(x + w / 2 - 5, base - 2, 10, 1.5, 0.7, R.plastic[0]); });
  px.part(INK, (p) => p.slab(x + 1, top + 1, w - 2, h - 2, 2.4, R.plastic[1]));
  px.slab(x + 2.5, top + 2.5, w - 5, h - 6, 1.4, (i, j) => (on ? wash([0xb8ecf7, 0x86d0ea, 0x62b0d8], (i - x + j - top) / (w + h), i, j) : (i - x + j - top) % 17 < 2.5 ? 0x59636e : 0x414a54), undefined, 1, true);
  if (on) { px.slab(x + 4.5, top + 4.5, 7, 1.5, 0.7, 0xffffff); px.slab(x + 4.5, top + 7.5, 11, 1, 0.5, 0xeaf8fc); }
}

export function officeChair(px: Px, x: number, base: number, ramp: Ramp = R.plastic): void {
  shadow(px, x, base, 9, 3);
  px.part(INK, (p) => { p.curve([[x - 6, base - 1.5], [x + 0.5, base - 4], [x + 7, base - 1.5]], 0x5d5560, 1.4); p.slab(x - 0.5, base - 11, 2, 8, 0.8, 0x6f6872); });
  px.part(INK, (p) => p.slab(x - 6.5, base - 29, 14, 13, 4.5, (_, j) => (j < base - 27 ? lift(ramp[0] as Hex, 0.25) : j > base - 19 ? mixHex(ramp[1] as Hex, ramp[2] as Hex, 0.6) : mixHex(ramp[0] as Hex, ramp[1] as Hex, 0.6)), undefined, 1, true));
  px.part(INK, (p) => p.slab(x - 7.5, base - 15, 16, 4.5, 2.2, (_, j) => (j < base - 13.6 ? (ramp[0] as Hex) : (ramp[1] as Hex)), undefined, 1, true));
}
/** Ghế nhựa có lỗ cầm và chân cong. */
export function stool(px: Px, x: number, base: number, ramp: Ramp): void {
  shadow(px, x, base, 8, 3);
  px.part(INK, (p) => {
    p.poly(roundCorners([[x - 4.5, base - 13], [x + 5.5, base - 13], [x + 6.5, base - 1], [x - 5.5, base - 1]], 1.6), (i) => (i < x - 2 ? ramp[1] : mixHex(ramp[1] as Hex, ramp[2] as Hex, 0.6)) as Hex);
    p.slab(x - 5.5, base - 15.5, 12, 4, 2, (_, j) => (j < base - 14.2 ? lift(ramp[0] as Hex, 0.3) : (ramp[0] as Hex)), undefined, 1, true);
  });
  px.poly(roundCorners([[x - 2, base], [x - 1.6, base - 6], [x + 0.5, base - 7.6], [x + 2.6, base - 6], [x + 3, base]], 1), ramp[3] as Hex);
}

// ---------------------------------------------------------------------------
// Xe
// ---------------------------------------------------------------------------

function wheel(px: Px, cx: number, cy: number, r: number): void {
  for (let k = 0; k < 4; k++) { const t = (k / 4) * Math.PI + 0.4; px.line(cx - Math.cos(t) * (r - 1.5), cy - Math.sin(t) * (r - 1.5), cx + Math.cos(t) * (r - 1.5), cy + Math.sin(t) * (r - 1.5), 0xb9c4cb, 0.5); }
  px.ring(cx, cy, r, r, 1.4, 0x574a50); px.ring(cx, cy, r - 1.4, r - 1.4, 0.5, 0xd3dade); px.ellipse(cx - 0.25, cy - 0.25, 1, 1, 0x7d727a);
}
export function bicycle(px: Px, x: number, base: number, color: Hex, flip = false): void {
  const X = (v: number) => x + (flip ? -v : v), dark = mixHex(color, INK, 0.45), tube = (pts: readonly Pt[], c: Hex, th: number) => px.curve(pts, c, th);
  shadow(px, x, base, 19, 3, 0.28);
  for (const wx of [-11, 11]) wheel(px, X(wx), base - 8, 8);
  const frame: readonly (readonly Pt[])[] = [[[X(-11), base - 8], [X(-1), base - 8]], [[X(-1), base - 8], [X(7), base - 19]], [[X(7), base - 19], [X(-5), base - 18.5]], [[X(-5), base - 18.5], [X(-11), base - 8]], [[X(-1), base - 8], [X(-6), base - 23]], [[X(11), base - 8], [X(6.5), base - 24]]];
  for (const s of frame) tube(s, dark, 2.2);
  for (const s of frame) tube(s, color, 1.2);
  // Chắn bùn ôm bánh, yên, tay lái, giỏ mây.
  for (const wx of [-11, 11]) tube([[X(wx - 7), base - 13.5], [X(wx), base - 17], [X(wx + 7), base - 13.5]], dark, 0.8);
  px.part(INK, (p) => { p.slab(X(-6) - 4, base - 25.5, 8, 2.5, 1.2, 0x6b5a58); }); tube([[X(6.5), base - 24.5], [X(4), base - 27.5], [X(1), base - 27]], 0x6b5a58, 1.4);
  px.part(INK, (p) => p.poly(roundCorners([[X(8), base - 23], [X(16), base - 23], [X(14.5), base - 16.5], [X(9.5), base - 16.5]], 1.4), (_, j) => (j % 2 ? 0xe9c48e : 0xd9ac70)));
}
export function scooter(px: Px, x: number, base: number, ramp: Ramp): void {
  shadow(px, x, base, 22, 3, 0.28);
  for (const wx of [-14, 14]) { px.part(INK, (p) => p.ellipse(x + wx, base - 6, 5.4, 5.4, 0x5a525a)); px.ellipse(x + wx, base - 6, 2.4, 2.4, 0xd9dfe2); px.ellipse(x + wx, base - 6, 1, 1, 0x8b939b); }
  px.part(INK, (p) => {
    p.poly(roundCorners([[x - 20, base - 17], [x - 4, base - 18], [x + 2, base - 7], [x - 9, base - 6], [x - 18, base - 10]], 3.5), (_, j) => (j < base - 14 ? lift(ramp[0] as Hex, 0.2) : j < base - 9 ? ramp[1] : ramp[2]) as Hex);
    p.slab(x - 3, base - 8, 13, 3, 1.4, ramp[2] as Hex);
    p.poly(roundCorners([[x + 8, base - 6], [x + 6.5, base - 26], [x + 12, base - 25], [x + 17, base - 12], [x + 12, base - 8.5]], 2.6), (i) => (i < x + 9.5 ? lift(ramp[0] as Hex, 0.2) : i < x + 13 ? ramp[1] : ramp[2]) as Hex);
    p.slab(x - 21, base - 21, 18, 4, 2, (_, j) => (j < base - 19.6 ? 0x8a7a78 : 0x6b5a58), undefined, 1, true);
    p.curve([[x + 9, base - 26.5], [x + 6.5, base - 29.5], [x + 3, base - 29.5]], 0x6b5a58, 1.6);
  });
  px.ellipse(x + 12, base - 22.5, 1.6, 1.6, 0xfff0b8, 0xb8926a);
}

/** Tranh phong cảnh nhỏ nhìn qua khung kính, dùng cho cửa sổ trong nhà. */
export const pane = (px: Px, x: number, y: number, w: number, h: number, view: 'tree' | 'sky' = 'sky'): void => px.slab(x, y, w, h, 1.6, (i, j) => outdoors(i - x, j - y, w, h, view), undefined, 1, true);
export { backWindow };

// ---------------------------------------------------------------------------
// Món riêng của từng phòng
// ---------------------------------------------------------------------------

export function wallClock(px: Px, x: number, y: number, r: number): void {
  px.part(INK, (p) => p.ellipse(x, y, r - 1, r - 1, R.wood[1])); px.ellipse(x, y, r - 2, r - 2, 0xfffdf6);
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; px.speck(x + 0.25 + Math.cos(a) * (r - 3), y + 0.25 + Math.sin(a) * (r - 3), 0xc79a86); }
  px.line(x + 0.25, y + 0.25, x + 0.25, y - r * 0.42, 0x6b5058, 0.5); px.line(x + 0.25, y + 0.25, x + r * 0.34, y + r * 0.2, 0x6b5058, 0.5); px.slab(x - 0.25, y - 0.25, 1, 1, 0.5, 0xe2553f);
}
/** Gương có khung bo góc, hai vệt sáng chéo mềm. */
export function mirror(px: Px, x: number, y: number, w: number, h: number, rim: Hex): void {
  px.part(INK, (p) => p.slab(x + 1, y + 1, w - 2, h - 2, 4, (_, j) => (j < y + 2.6 ? lift(rim, 0.4) : rim), undefined, 1, true));
  px.slab(x + 3, y + 3, w - 6, h - 6, 2.6, (i, j) => { const g = (((i - x) + (j - y)) % 30 + 30) % 30; return g < 5 ? 0xffffff : g > 8 && g < 10 ? 0xf3fbfd : wash([0xd9f0f6, 0xbfe2ec], (j - y) / h, i, j); }, undefined, 1, true);
}
/** Tủ kính, vách kính: khung mảnh, kính trong. */
export function showcase(px: Px, x: number, y: number, w: number, h: number, rim: Ramp = R.metal): void {
  px.slab(x, y, w, h, 2.4, (i, j) => { const g = (((i - x) + (j - y) * 0.8) % 26 + 26) % 26; return g < 4 ? 0xffffff : g > 6.5 && g < 8 ? 0xf6fcfd : 0xe0f1f5; }, mixHex(rim[2] as Hex, INK, 0.25), 1, true);
  px.slab(x + 1, y + 1, w - 2, 1, 0.5, 0xffffff);
}
/** Màn hình treo trên tường bên. */
export function sideScreen(px: Px, w: number, side: 'left' | 'right', u0: number, u1: number, h0: number, h1: number): void {
  onSide(px, w, side, u0, u1, h0, h1, (a, b, W, H) => { const x = Math.min(a, W - a), y = Math.min(b, H - b), e = x < 2.6 && y < 2.6 ? 2.6 - Math.hypot(2.6 - x, 2.6 - y) : Math.min(x, y); return e < 0 ? null : e < 0.6 ? 0x4a4350 : e < 2.2 ? R.plastic[0] : a + b * 0.5 < W * 0.7 ? 0xb8ecf7 : 0x8fd6ec; });
}
/** Bảng treo trên tường bên, có vài dòng chữ mờ. */
export function sideBoard(px: Px, w: number, side: 'left' | 'right', u0: number, u1: number, h0: number, h1: number, rim: Ramp, face0: Hex): void {
  onSide(px, w, side, u0, u1, h0, h1, (a, b, W, H) => { const x = Math.min(a, W - a), y = Math.min(b, H - b), e = x < 2.4 && y < 2.4 ? 2.4 - Math.hypot(2.4 - x, 2.4 - y) : Math.min(x, y); return e < 0 ? null : e < 0.6 ? mixHex(rim[3] as Hex, INK, 0.3) : e < 2 ? (rim[1] as Hex) : b > 5 && b < H - 5 && (b - 5) % 6 < 1 && x > 3.6 ? mixHex(face0, face0 > 0x800000 ? 0x9a7a6a : 0xffffff, 0.4) : face0; });
}
/** Rèm vải thả từ thanh ngang: nếp mềm, gấu lượn. */
export function hangCloth(px: Px, x: number, y: number, w: number, h: number, ramp: Ramp, folds = 3): void {
  px.slab(x, y, w, h + 2, 1.5, (i, j) => { const s = Math.sin(((i - x) / w) * Math.PI * 2 * folds + (j - y) / 30), hem = y + h + Math.sin(((i - x) / w) * Math.PI * 2 * folds) * 1.2; return j > hem ? null : j > hem - 0.8 || i < x + 0.5 || i > x + w - 0.6 ? (ramp[3] as Hex) : s > 0.5 ? lift(ramp[0] as Hex, 0.2) : s > -0.45 ? mixHex(ramp[0] as Hex, ramp[1] as Hex, 0.6) : mixHex(ramp[1] as Hex, ramp[2] as Hex, 0.7); }, undefined, 1, true);
}
/** Màn nhung sân khấu: hai cánh vén bằng dây vàng, diềm vỏ sò phía trên. */
export function stageCurtain(px: Px, x: number, y: number, w: number, h: number, ramp: Ramp): void {
  const cloth = (s: number): Hex => (s > 0.5 ? mixHex(ramp[0] as Hex, ramp[1] as Hex, 0.35) : s > -0.4 ? (ramp[1] as Hex) : mixHex(ramp[1] as Hex, ramp[2] as Hex, 0.8)), W = 40;
  for (const side of [0, 1]) px.slab(side ? x + w - W : x, y, W, h, 0, (i, j) => {
    const a = side ? x + w - i : i - x, v = (j - y) / h, tie = 0.62, wide = v < tie ? W - (W - 15) * (v / tie) ** 1.6 : 15 + 9 * ((v - tie) / (1 - tie)) ** 0.7;
    if (a > wide) return null;
    if (Math.abs(v - tie) < 0.022) return R.gold[1];
    return a > wide - 0.8 ? (ramp[3] as Hex) : cloth(Math.sin((a / wide) * Math.PI * 7));
  }, undefined, 1, true);
  px.slab(x, y, w, 20, 0, (i, j) => { const n = Math.abs(Math.sin(((i - x) / w) * Math.PI * 9)), end = y + 8 + n * 7; return j > end ? null : j > end - 1.4 ? R.gold[1] : j < y + 2.5 ? R.gold[1] : j < y + 3.2 ? R.gold[3] : cloth(Math.sin(((i - x) / w) * Math.PI * 54)); }, undefined, 1, true);
}
/** Lá cờ đỏ sao vàng gợn nhẹ. */
export function wavingFlag(px: Px, x: number, y: number, w: number, h: number): void {
  px.slab(x, y, w, h, 2, (i, j) => { const s = Math.sin(((i - x) / w) * Math.PI * 3 + (j - y) / 18); return s > 0.72 ? 0xf0705a : s < -0.75 ? 0xcf3f32 : 0xe2523f; }, 0xa8352c, 0.5, true);
  star(px, x + w / 2, y + h / 2 + 0.5, h * 0.33, 0xfbcf4f);
}
/** Mặt trống đồng: vành tròn đều, sao nhiều cánh giữa tâm, chấm nổi quanh vành. */
export function bronzeDrum(px: Px, x: number, y: number, r: number): void {
  px.part(INK, (p) => p.ellipse(x, y, r - 1, r - 1, R.gold[2]));
  for (const [k, c] of [[0.8, R.gold[1]], [0.58, R.gold[2]], [0.46, R.gold[1]]] as const) px.ellipse(x, y, r * k, r * k, c);
  for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8; px.slab(x + Math.cos(a) * r * 0.69, y + Math.sin(a) * r * 0.69, 1, 1, 0.5, 0xfff0a8); }
  px.poly(Array.from({ length: 24 }, (_, i) => { const a = (i * Math.PI) / 12, k = r * (i % 2 ? 0.16 : 0.4); return [x + 0.25 + Math.cos(a) * k, y + 0.25 + Math.sin(a) * k] as Pt; }), 0xfff0a8);
}
/** Khuông nhạc lượn sóng năm dòng kẻ liền, nốt nhạc tròn. */
export function staves(px: Px, x: number, y: number, w: number, notes: number, color: Hex = 0x9a7bb8): void {
  const wave = (at: number) => Math.sin((at - x) / 10) * 2.6, pts = (dy: number): Pt[] => Array.from({ length: Math.ceil(w / 4) + 1 }, (_, i) => [x + Math.min(w, i * 4), y + dy + wave(x + Math.min(w, i * 4))] as Pt);
  const draw = (p: Px) => {
    for (let i = 0; i < 5; i++) p.curve(pts(i * 3), color, 0.5);
    for (let n = 0; n < notes; n++) { const X = x + 8 + (n * (w - 14)) / Math.max(1, notes - 1), Y = y + 5 + (n % 3) * 3 + wave(X), c = [0x7d5f9c, 0xe07a94, 0x5b8fc4][n % 3] as Hex; p.ellipse(X, Y, 1.9, 1.5, c); p.slab(X + 1.6, Y - 9, 0.75, 9, 0.3, c); p.curve([[X + 2, Y - 9], [X + 4, Y - 7.5], [X + 4.4, Y - 5]], c, 0.8); }
  };

  draw(px);
}
export function guitar(px: Px, x: number, y: number, ramp: Ramp): void {
  px.part(INK, (p) => { p.slab(x - 4, y + 4, 9.5, 2.4, 1, R.metal[1]); p.slab(x - 0.5, y - 4, 2.5, 9, 1, R.metal[2]); });
  px.part(INK, (p) => { p.slab(x - 0.5, y + 4, 2.5, 26, 1, R.wood[3]); p.slab(x - 1.5, y - 1, 4.5, 7, 1.8, R.wood[2]); p.ellipse(x + 0.5, y + 27, 5, 4.6, ramp[1] as Hex); p.ellipse(x + 0.5, y + 35, 7.4, 6.6, ramp[1] as Hex); });
  px.ellipse(x - 1.5, y + 34, 3.4, 4, mixHex(ramp[0] as Hex, ramp[1] as Hex, 0.3)); px.ellipse(x + 0.5, y + 31, 2.2, 2.2, 0x5a3a34); px.slab(x - 1.5, y + 37.5, 4.5, 1.2, 0.6, R.wood[3]); px.rect(x + 0.5, y + 5, 0.5, 33, 0xfff3dc);
}
export function micStand(px: Px, x: number, base: number, h = 44): void {
  px.part(INK, (p) => { p.slab(x - 5, base - 2, 12, 2, 1, R.plastic[0]); p.slab(x, base - h, 1.6, h, 0.8, R.metal[1]); });
  px.part(INK, (p) => p.ellipse(x + 0.5, base - h - 3, 2.6, 3.4, R.plastic[0])); px.slab(x - 0.6, base - h - 5, 1.2, 1.2, 0.6, 0xd9dfe2);
}
export function speaker(px: Px, x: number, base: number, h = 40): void {
  px.part(INK, (p) => p.slab(x + 1, base - h + 1, 20, h - 2, 3.4, (_, j) => (j < base - h + 2.6 ? 0x8b949d : R.plastic[0]), undefined, 1, true));
  for (const [cy, r] of [[base - h * 0.32, Math.min(7, h * 0.2)], [base - h * 0.76, Math.min(4, h * 0.12)]] as const) { px.ellipse(x + 11, cy, r, r, 0x434b54); px.ellipse(x + 11, cy, r * 0.68, r * 0.68, 0x717b86); px.ellipse(x + 11, cy, r * 0.3, r * 0.3, 0x434b54); }
}
/** Giá vẽ ba chân, tranh trên giá; `kind` đổi bức tranh. */
export function easel(p: Px, x: number, base: number, w: number, kind: number): void {
  const top = base - 58;
  p.part(INK, (q) => { q.curve([[x + w / 2, top], [x + 3, base - 1]], R.wood[1], 1.8); q.curve([[x + w / 2, top], [x + w - 3, base - 1]], R.wood[1], 1.8); q.slab(x + w / 2 - 1, top - 2, 2.2, 52, 1, R.wood[2]); });
  p.part(INK, (q) => q.slab(x + 1, base - 53, w - 2, 34, 2, 0xfffdf6));
  if (kind === 0) { p.ellipse(x + w * 0.36, base - 41, 5, 5, 0xc3a7dc); p.ellipse(x + w * 0.62, base - 35, 5, 5, 0xa9d774); p.ellipse(x + w * 0.45, base - 28, 3.4, 3.4, 0xf5907a); }
  else if (kind === 1) { p.curve([[x + w / 2, base - 22], [x + w / 2 - 1, base - 34]], 0x669f40, 1); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * Math.PI * 2) / 5; p.ellipse(x + w / 2 - 1 + Math.cos(a) * 4.6, base - 39 + Math.sin(a) * 4.6, 3.4, 3.4, 0xf7a9ba); } p.ellipse(x + w / 2 - 1, base - 39, 2.4, 2.4, 0xfbd266); p.ellipse(x + w / 2 + 3, base - 27, 2.8, 1.4, 0x8fc04f); }
  else p.slab(x + 3, base - 51, w - 6, 30, 1.5, (i, j) => { const u = i - x, v = j - base + 51; return Math.hypot(u - w * 0.7, v - 8) < 4 ? 0xfdc36a : v > 20 + Math.sin(u / 4) * 1.4 ? 0x9cc9ea : v > 14 + Math.sin(u / 6 + 1) * 5 ? 0xa3cf72 : 0xe0f2f6; }, undefined, 1, true);
  p.part(INK, (q) => q.slab(x, base - 20, w, 3, 1.5, R.wood[0]));
}
/** Đàn dương cầm đứng, phím trắng đen thẳng hàng, bản nhạc trên giá. */
export function piano(p: Px, x: number, base: number, w: number): void {
  shadow(p, x + w / 2, base, w / 2 + 3, 4);
  block(p, x + 4, base, w - 4, 42, 8, R.woodDark, 3);
  p.slab(x + 9, base - 37, w - 14, 11, 2.4, null, R.woodDark[2], 0.5);
  p.part(INK, (q) => { q.slab(x + 1, base - 24, w + 1, 7, 2, R.woodDark[1]); for (const lx of [x + 2, x + w - 2]) q.slab(lx, base - 18, 2.5, 17, 1.2, R.woodDark[2]); });
  p.slab(x + 3, base - 24, w - 3, 3.5, 1, 0xfffdf6); for (let i = 0; i < Math.floor((w - 6) / 3); i++) p.slab(x + 5 + i * 3, base - 24, 1, 2, 0.4, i % 7 === 2 || i % 7 === 6 ? 0xfffdf6 : 0x5a4a50);
  p.part(INK_SOFT, (q) => q.slab(x + w / 2 - 7, base - 42, 17, 13, 1.6, 0xfffdf6)); for (let i = 0; i < 3; i++) p.slab(x + w / 2 - 4, base - 39 + i * 3, 11, 0.75, 0.3, 0xb9aec4);
}

/** Tấm mút tiêu âm: ô phồng bo góc, sáng ở nửa trên. */
export function foam(px: Px, x: number, y: number, w: number, h: number, ramp: Ramp): void {
  px.slab(x, y, w, h, 2.6, (i, j) => { const u = (i - x) / w, v = (j - y) / h, d = Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)); return d < 0.17 ? lift(ramp[1] as Hex, 0.12) : v < 0.5 - Math.abs(u - 0.5) + 0.02 ? (ramp[0] as Hex) : v > 0.5 + Math.abs(u - 0.5) ? mixHex(ramp[1] as Hex, ramp[2] as Hex, 0.55) : (ramp[1] as Hex); }, mixHex(ramp[2] as Hex, ramp[3] as Hex, 0.5), 0.5, true);
}
/** Đèn đứng có chao vải và đế tròn. */
export function floorLamp(px: Px, x: number, base: number, h: number): void {
  px.tintEllipse(x + 0.5, base - h + 12, 26, 22, 0xfff2b8, 0.16);
  shadow(px, x, base, 9, 2.5);
  px.part(INK, (p) => { p.slab(x, base - h + 8, 1.8, h - 9, 0.9, R.wood[2]); p.ellipse(x + 0.5, base - 1, 6, 1.6, R.wood[2]); });
  px.part(INK, (p) => p.poly(roundCorners([[x - 5, base - h], [x + 6, base - h], [x + 10, base - h + 13], [x - 9, base - h + 13]], 2.4), (_, j) => (j > base - h + 9 ? 0xfff6d6 : 0xffe49a)));
}
/** Bảng treo dụng cụ: búa, tua vít, kéo, cờ lê, cưa. */
export function toolBoard(px: Px, x: number, y: number, w: number, h: number): void {
  px.part(INK, (p) => p.slab(x + 1, y + 1, w - 2, h - 2, 3.5, (_, j) => (j < y + 2.6 ? lift(R.woodPale[0], 0.3) : R.woodPale[0]), undefined, 1, true));
  for (let j = y + 6; j < y + h - 4; j += 5.5) for (let i = x + 6; i < x + w - 4; i += 5.5) px.slab(i, j, 1, 1, 0.5, R.woodPale[2]);
  const gap = (w - 14) / 5, T = y + 9, at = (n: number) => x + 7 + n * gap;
  px.part(INK, (p) => { p.slab(at(0) - 1, T + 3, 3, 21, 1.4, R.wood[1]); p.slab(at(0) - 4.5, T - 1, 10, 6, 2, R.metal[1]); });
  px.part(INK, (p) => { p.slab(at(1) - 0.5, T, 2, 12, 0.8, R.metal[0]); p.slab(at(1) - 2, T + 11, 5, 13, 2.4, 0xee6b5b); });
  px.part(INK, (p) => { p.ring(at(2) - 2, T + 20, 3.2, 3.6, 1.6, 0x7fb2dc); p.ring(at(2) + 4, T + 20, 3.2, 3.6, 1.6, 0x7fb2dc); p.curve([[at(2) - 1, T + 16], [at(2) + 3, T - 1]], R.metal[0], 1.8); p.curve([[at(2) + 3, T + 16], [at(2) - 1, T - 1]], R.metal[1], 1.8); });
  px.part(INK, (p) => { p.ring(at(3) + 0.5, T + 2, 4, 4, 2, R.metal[1]); p.slab(at(3) - 1, T + 5, 3, 16, 1.4, R.metal[1]); p.ring(at(3) + 0.5, T + 22, 3, 3, 1.5, R.metal[1]); });
  px.part(INK, (p) => { p.poly([[at(4) - 1, T + 6], [at(4) + 8, T + 8], [at(4) + 6, T + 25], [at(4) + 2, T + 25]], R.metal[0]); p.slab(at(4) - 3, T - 1, 10, 9, 3.4, R.gold[1]); });
}
/** Rô bốt nhỏ mắt tròn, má hồng, có ăng ten và bánh xe. `x` là giữa thân, `base` là mặt đất. */
export function robot(px: Px, x: number, base: number, ramp: Ramp, s = 1): void {
  shadow(px, x, base, 9 * s, 2.5);
  px.part(INK, (p) => { for (const d of [-4, 4]) p.ellipse(x + d * s, base - 2.4 * s, 2.4 * s, 2.4 * s, R.plastic[0]); p.slab(x - 6 * s, base - 15 * s, 12.5 * s, 11 * s, 3 * s, ramp[0] as Hex); for (const d of [-9, 6.5]) p.slab(x + d * s, base - 13 * s, 3 * s, 7 * s, 1.5 * s, ramp[1] as Hex); });
  px.part(INK, (p) => { p.slab(x, base - 31 * s, 1, 5 * s, 0.4, R.metal[2]); p.ellipse(x, base - 31 * s, 1.6 * s, 1.6 * s, 0xee6b5b); p.slab(x - 8 * s, base - 27 * s, 16.5 * s, 12 * s, 4 * s, (_, j) => (j < base - 25 * s ? 0xffffff : 0xe9eef1), undefined, 1, true); });
  px.slab(x - 6 * s, base - 24.5 * s, 12.5 * s, 7 * s, 2.6 * s, 0x4b5a66);
  for (const d of [-3, 2.4]) { px.ellipse(x + d * s, base - 21.6 * s, 1.3 * s, 1.5 * s, 0x9fe6f5); } px.curve([[x - 1.4 * s, base - 19.2 * s], [x + 0.2, base - 18.6 * s], [x + 1.8 * s, base - 19.2 * s]], 0x9fe6f5, 0.5);
  heart(px, x + 0.2, base - 10 * s, 1.8 * s, 0xffffff);
}
/** Bình tưới có vòi sen và quai tròn. */
export function wateringCan(px: Px, x: number, base: number): void {
  shadow(px, x + 13, base, 15, 3);
  px.part(INK, (p) => { p.ring(x + 12, base - 18, 8, 7, 1.6, R.blue[1]); p.curve([[x + 22, base - 6], [x + 28, base - 11], [x + 31, base - 17]], R.blue[1], 2.4); p.poly(roundCorners([[x + 28, base - 19], [x + 35, base - 16], [x + 33, base - 13], [x + 28, base - 16]], 1), R.blue[0]); });
  px.part(INK, (p) => p.slab(x + 1, base - 18, 23, 17, 4.5, (i, j) => (j < base - 16 ? lift(R.blue[0], 0.35) : i > x + 19 ? R.blue[1] : R.blue[0]), undefined, 1, true)); heart(px, x + 12, base - 9.5, 2.6, 0xffffff);
}
/** Trống trường: tang gỗ sơn đỏ phình giữa, hai vành đinh, mặt da. */
export function bigDrum(px: Px, x: number, base: number, r: number, h: number): void {
  px.part(INK, (p) => { p.polyFine(Array.from({ length: 24 }, (_, i) => { const t = i < 12 ? i / 11 : (23 - i) / 11, s = i < 12 ? -1 : 1; return [x + s * (r - 2 + Math.sin(t * Math.PI) * 3), base - h + 5 + t * (h - 7)] as Pt; }), (i, j) => { const v = (j - base + h) / h; return Math.abs(v - 0.36) < 0.035 || Math.abs(v - 0.82) < 0.035 ? R.gold[1] : i < x - r * 0.45 ? R.red[0] : i > x + r * 0.55 ? R.red[2] : R.red[1]; }); p.ellipse(x, base - 3, r - 2, 3, R.red[2]); p.ellipse(x, base - h + 5, r - 1, r * 0.34, R.wood[1]); });
  px.ellipse(x, base - h + 4.6, r - 3, r * 0.34 - 1.4, 0xfff6e0); px.ellipse(x, base - h + 4.6, r * 0.45, r * 0.13, 0xf6e2ba);
}
/** Dây cờ đuôi nheo tam giác, dây võng đều, cờ treo sát dây. */
export function bunting(px: Px, x0: number, x1: number, y: number, colors: readonly Hex[]): void {
  const n = Math.round((x1 - x0) / 13), wide = (x1 - x0) / n, sag = (x: number) => y + Math.abs(Math.sin(((x - x0) / (x1 - x0)) * Math.PI * Math.max(1, Math.round((x1 - x0) / 110)))) * 5;
  for (let i = 0; i < n; i++) { const a = x0 + i * wide + 1.5, b = a + wide - 3; px.part(INK_SOFT, (p) => p.poly(roundCorners([[a, sag(a)], [b, sag(b)], [(a + b) / 2, sag((a + b) / 2) + 10]], 1.6), colors[i % colors.length] as Hex)); }
  px.curve(Array.from({ length: Math.ceil((x1 - x0) / 6) + 1 }, (_, i) => { const x = Math.min(x1, x0 + i * 6); return [x, sag(x)] as Pt; }), 0x8a6a60, 1);
}
export function ball(px: Px, x: number, y: number, r: number, c: Hex, dark: Hex = mixHex(c, INK, 0.35)): void {
  px.part(INK, (p) => p.ellipse(x, y, r - 0.6, r - 0.6, c));
  px.curve([[x - r + 1.4, y - 0.6], [x + 0.2, y + 0.8], [x + r - 0.8, y - 0.6]], dark, 0.5); px.curve([[x + 0.6, y - r + 1.4], [x - 0.8, y], [x + 0.6, y + r - 0.8]], dark, 0.5); px.slab(x - r * 0.5, y - r * 0.55, 1.5, 1.2, 0.6, 0xffffff);
}
/** Vành rổ và lưới; `x` là giữa vành. */
export function hoop(px: Px, x: number, y: number): void {
  for (let k = 0; k < 5; k++) px.curve([[x - 6.5 + k * 3.4, y + 1.5], [x - 4.6 + k * 2.4, y + 6], [x - 4 + k * 2.1, y + 11]], 0xffffff, 0.5);
  for (const d of [4, 8]) px.curve([[x - 6 + d * 0.22, y + d], [x + 0.3, y + d + 1], [x + 6.6 - d * 0.22, y + d]], 0xffffff, 0.5);
  px.part(INK, (p) => p.slab(x - 8, y - 1, 17, 2.5, 1.2, 0xf5794f));
}
