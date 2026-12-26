import { shadow } from './furniture';
import { INK, R } from './ramps';
import { Rng } from '../engine/rng';
import { soften } from './soften';
import { crisp } from './crisp';
import { Px, finePx, hash2, mixHex, smoothNoise, type Hex, type Pt, type Ramp } from './px';

/** Vỏ cây từ nắng tới khuất bóng: phượng vỏ xám nâu, cây đa vỏ nâu ấm. */
const BARK_GREY: Ramp = [0xd8c3a5, 0xbda287, 0x9b8069, 0x7a6252, 0x5b4840, 0x433533];
const BARK_WARM: Ramp = [0xcfa57c, 0xae8460, 0x8d674b, 0x6d4e3b, 0x503a30, 0x3a2b29];
/** Lá: ngọn ngả vàng, trong tán ngả lam. */
const LEAF_LIGHT: Ramp = [0xd3e27c, 0xaecf63, 0x86b651, 0x639b48, 0x477f44, 0x33653f, 0x264e3b];
const LEAF_DEEP: Ramp = [0xb7d673, 0x8dbf5d, 0x68a350, 0x4c8849, 0x386e45, 0x2a573e, 0x1f4337];
const BLOOM: Ramp = [0xffc56b, 0xff8a4a, 0xf4592f, 0xdd3a29, 0xb52a2a, 0x8a2229, 0x641c28];

const pickTone = (ramp: Ramp, v: number): Hex => ramp[Math.max(0, Math.min(ramp.length - 1, Math.round(v * (ramp.length - 1))))] as Hex;

/** Đường cong trơn đi qua các điểm. */
function curve(pts: readonly Pt[], t: number): Pt {
  const n = pts.length - 1, u = Math.min(n - 1e-6, Math.max(0, t * n)), i = Math.floor(u), f = u - i;
  const p = (k: number) => pts[Math.max(0, Math.min(n, k))] as Pt, [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
  const at = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f ** 3);
  return [at(0), at(1)];
}

/** Một đoạn thân, cành hoặc rễ: khối tròn sáng bên trái, vân vỏ chạy dọc theo chiều cong. */
function limb(px: Px, pts: readonly Pt[], w0: number, w1: number, bark: Ramp, seed: number, flare = 0, root = false): void {
  const length = pts.slice(1).reduce((n, q, i) => { const p = pts[i] as Pt; return n + Math.hypot(q[0] - p[0], q[1] - p[1]); }, 0), steps = Math.ceil(length * 6);
  for (let k = 0; k <= steps; k++) {
    const t = k / steps, [x, y] = curve(pts, t), [x2, y2] = curve(pts, Math.min(1, t + 0.04)), [x1, y1] = curve(pts, Math.max(0, t - 0.04));
    const l = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / l, ny = (x2 - x1) / l;
    // Rễ mọc dần ra từ thân nên phía trên còn mảnh.
    const s = t * length, half = (root ? Math.min(1, 0.12 + t / 0.42) : 1) * (w0 + (w1 - w0) * t ** 0.8 + flare * Math.max(0, 1 - s / 34) ** 2.4) / 2 + (smoothNoise(s / 9, 2, seed) - 0.5) * Math.min(2.4, w0 * 0.12);
    for (let d = -half; d <= half; d += 0.35) {
      const u = d / half, X = x + nx * d, Y = y + ny * d;
      // Nắng từ trái trên: mặt nào quay về đó thì sáng.
      const facing = nx * u * -0.75 + ny * u * -0.65, round = Math.sqrt(Math.max(0, 1 - u * u));
      const ridge = smoothNoise(d / 2.3 + smoothNoise(s / 16, d / 9, seed + 3) * 3, s / 15, seed), crack = smoothNoise(d / 1.5 + 40, s / 24, seed + 7);
      px.speck(X, Y, pickTone(bark, 0.66 - facing * 0.36 - round * 0.2 + (ridge - 0.5) * 0.42 + (crack > 0.72 ? 0.17 : 0)));
    }
  }
}

type Mass = readonly [x: number, y: number, rx: number, ry: number];
interface Crown { ramp: Ramp; seed: number; /** Cỡ mỗi chùm lá. */ size: number; /** Chùm dẹt hay tròn. */ flat: number; /** Phần mặt trên phủ hoa, 0–1. */ bloom?: number; /** Chùm nằm lọt trong tán: viền nhạt cho lẫn vào lá phía sau. */ inner?: boolean }
/** Tán lá ghép từ nhiều chùm nhỏ: chùm dưới gối lên bóng của chùm trên, mép tán lởm chởm lá. */
function crown(px: Px, masses: readonly Mass[], { ramp, seed, size, flat, bloom = 0, inner = false }: Crown): void {
  const rng = new Rng(seed), layer = new Px(px.w, px.h, px.k), tone = ramp[ramp.length - 1] as Hex;
  const top = Math.min(...masses.map((m) => m[1] - m[3])), bottom = Math.max(...masses.map((m) => m[1] + m[3])), left = Math.min(...masses.map((m) => m[0] - m[2])), right = Math.max(...masses.map((m) => m[0] + m[2]));
  const clumps: { x: number; y: number; r: number; hue: number }[] = [];
  for (const [cx, cy, rx, ry] of masses) {
    const count = Math.round((rx * ry * 3.1) / (size * size * flat * 0.85));
    for (let i = 0; i < count; i++) {
      // Rải theo vòng xoắn để chùm lá đều tay, không dồn cục.
      const a = i * 2.39996 + seed, d = Math.sqrt((i + 0.5) / count);
      clumps.push({ x: cx + Math.cos(a) * d * rx * 0.86 + rng.range(-3, 3), y: cy + Math.sin(a) * d * ry * 0.84 + rng.range(-2, 2), r: size * rng.range(0.8, 1.22), hue: rng.range(-0.06, 0.06) });
    }
  }
  clumps.sort((p, q) => p.y - q.y);
  const step = 1 / px.k;
  for (const [n, { x, y, r, hue }] of clumps.entries()) {
    const ry = r * flat, high = (y - top) / (bottom - top), side = (x - left) / (right - left), base = 0.3 + high * 0.27 + side * 0.08 + hue;
    const color = (X: number, Y: number, nx: number, ny: number, jitter: number): Hex => {
      const v = base + ny * 0.4 + nx * 0.15 + jitter;
      const red = bloom > 0 && smoothNoise(X / 5, Y / 3.4, seed + 5) + (0.25 - ny * 0.42) + jitter * 0.6 > 1.12 - bloom * 0.52;
      return red ? pickTone(BLOOM, v * 0.92) : pickTone(ramp, v);
    };
    for (let j = -ry * 1.3; j <= ry * 1.3; j += step) for (let i = -r * 1.3; i <= r * 1.3; i += step) {
      const a = Math.atan2(j / ry, i / r), rim = 0.94 + Math.sin(a * 7 + n) * 0.06 + (smoothNoise(a * 3 + n * 7, n, seed) - 0.5) * 0.3, d = Math.hypot(i / r, j / ry);
      if (d > rim) continue;
      layer.speck(x + i, y + j, color(x + i, y + j, i / r, j / ry, (smoothNoise((x + i) / 2.2, (y + j) / 1.7, seed + 1) - 0.5) * 0.24));
    }
    // Lá rời: nét ngắn chéo hai bên, vài lá chìa hẳn ra ngoài mép chùm.
    for (let i = 0; i < r * ry * 0.62; i++) {
      const a = rng.range(0, Math.PI * 2), d = Math.sqrt(rng.next()) * 1.08, nx = Math.cos(a) * d, ny = Math.sin(a) * d, X = x + nx * r, Y = y + ny * ry;
      const c = color(X, Y, nx, ny, rng.range(-0.2, 0.12)), lean = nx < 0 ? -0.5 : 0.5;
      layer.speck(X, Y, c); layer.speck(X + lean, Y, c); layer.speck(X + lean, Y + 0.5, c); layer.speck(X + lean * 2, Y + 0.5, c);
      if (d > 0.9) layer.speck(X + lean * 3, Y + 1, c);
    }
  }
  layer.outline(inner ? ramp[Math.max(0, ramp.length - 3)] as Hex : mixHex(ramp[Math.max(0, ramp.length - 2)] as Hex, tone, 0.3));
  px.overlay(layer);
}

/** Cỏ mọc sát gốc, che chỗ rễ cắm xuống đất. */
function tufts(px: Px, x: number, y: number, w: number, seed: number): void {
  for (let i = 0; i < w * 1.3; i++) {
    const u = hash2(i, seed) * 2 - 1, X = x + (u * w) / 2, Y = y + Math.sqrt(1 - u * u) * 3 + hash2(i, seed + 1) * 2, h = 2 + hash2(i, seed + 2) * 3.4, lean = hash2(i, seed + 3) - 0.5;
    for (let t = 0; t <= 1; t += 0.5 / h) px.speck(X + lean * 3 * t, Y - h * t, LEAF_LIGHT[t > 0.6 ? 1 + (i % 2) : 3 + (i % 2)] as Hex);
  }
}

/** Cành lớn mang theo cành con và nhánh nhỏ, càng ra xa càng mảnh, đầu nhánh vươn vào trong chùm lá. */
function bough(px: Px, pts: readonly Pt[], w0: number, w1: number, bark: Ramp, seed: number, depth = 1): void {
  if (depth > 0) for (const [n, t] of [0.52, 0.7, 0.86, 1].entries()) {
    const [x, y] = curve(pts, t), [x0, y0] = curve(pts, Math.max(0, t - 0.08)), side = (n + seed) % 2 ? 1 : -1;
    const along = Math.atan2(y - y0, x - x0), bend = 0.45 + hash2(n, seed, 5) * 0.4;
    // Nhánh chỉ mọc ngang hoặc lên, không chĩa xuống đất.
    const turn = Math.sin(along + side * bend) > 0.05 ? along - side * bend : along + side * bend, size = (t > 0.8 ? 9 : 17) + hash2(n, seed, 6) * (t > 0.8 ? 5 : 13), w = (w0 + (w1 - w0) * t) * 0.62;
    // Nhánh con cong dần lên phía có nắng.
    const mid: Pt = [x + Math.cos(turn) * size * 0.55, y + Math.sin(turn) * size * 0.5 - 2], tip: Pt = [x + Math.cos(turn) * size, y + Math.sin(turn) * size * 0.8 - 7];
    bough(px, [[x, y], mid, tip], w, 1.2, bark, seed * 3 + n, depth - 1);
  }
  limb(px, pts, w0, w1, bark, seed);
}

/** Phượng vĩ: thân thấp chẻ nhánh sớm, cành xòe ngang đỡ từng tầng lá, mùa hè phủ kín hoa đỏ. */
export function paintPhuong(bloom: number): Px {
  const px = finePx(262, 268), full = bloom >= 0.3, leaf = { ramp: LEAF_LIGHT, size: 13, flat: 0.55, bloom: full ? 1 : 0 }, b = BARK_GREY;
  // Lớp lá khuất trong lòng tán, nhìn thấy qua kẽ cành.
  crown(px, [[60, 108, 38, 13], [96, 90, 42, 16], [160, 88, 44, 16], [200, 106, 38, 13], [128, 78, 46, 20]], { ...leaf, ramp: LEAF_LIGHT.slice(2), seed: 5, bloom: 0 });
  px.part(INK, (p) => {
    for (const [to, w, n] of [[[88, 257], 9, 1], [[164, 256], 9, 2], [[106, 260], 10, 3], [[146, 260], 10, 4]] as const) limb(p, [[125, 226], [(125 + to[0]) / 2 + (to[0] < 125 ? 5 : -5), 246], to as Pt], w, 3, b, n);
    // Ba cành cái mọc so le, mỗi cành lại chẻ đôi trước khi vào tán.
    bough(p, [[128, 158], [131, 128], [126, 96], [130, 58]], 9, 2.4, b, 21);
    bough(p, [[130, 134], [146, 108], [160, 82], [170, 60]], 6, 2, b, 22); bough(p, [[129, 128], [112, 104], [102, 84], [92, 66]], 6, 2, b, 23);
    bough(p, [[125, 180], [106, 158], [74, 140], [46, 126], [28, 112]], 11, 2.4, b, 24); bough(p, [[88, 147], [74, 122], [64, 102], [56, 82]], 6.5, 2, b, 25);
    bough(p, [[126, 170], [152, 150], [184, 134], [212, 120], [230, 108]], 11, 2.4, b, 26); bough(p, [[166, 142], [184, 118], [194, 98], [206, 78]], 6.5, 2, b, 27);
    limb(p, [[126, 258], [122, 226], [128, 196], [125, 168], [129, 140]], 21, 9, b, 15, 15);
  });
  // Tầng lá nằm trên đầu cành: hai bên xòe thấp, giữa vồng cao, nên mép dưới tán cong theo cành.
  crown(px, [[130, 40, 44, 18], [92, 52, 40, 16], [170, 48, 42, 16], [56, 72, 40, 15], [208, 68, 40, 15], [38, 102, 26, 11], [222, 98, 25, 11], [128, 66, 40, 13]], { ...leaf, seed: 11 });
  // Vài chùm nhỏ rủ trước cành, để cành và lá đan vào nhau.
  crown(px, [[78, 100, 19, 7], [182, 96, 20, 7], [112, 88, 16, 6], [150, 84, 15, 6], [54, 116, 17, 6], [208, 112, 16, 6]], { ...leaf, size: 9, seed: 31, inner: true });
  tufts(px, 125, 256, 88, 3);
  return crisp(px, { blend: 54, band: 0.06 });
}

/** Cây đa sân trường: gốc bạnh nhiều rễ tròn, tán dày tròn trịa. */
export function paintBanyan(): Px {
  const px = finePx(222, 272), b = BARK_WARM, leaf = { ramp: LEAF_DEEP, size: 18, flat: 0.74 };
  crown(px, [[62, 112, 42, 20], [160, 110, 42, 20], [110, 104, 54, 26]], { ...leaf, ramp: LEAF_DEEP.slice(2), size: 15, seed: 8 });
  px.part(INK, (p) => {
    // Rễ bạnh: rễ ngoài vẽ trước, rễ giữa đè lên, đều thuôn dần rồi lẩn vào cỏ.
    for (const [x, y, w, n] of [[56, 257, 12, 1], [168, 257, 12, 2], [72, 262, 14, 3], [152, 262, 14, 4], [92, 265, 15, 5], [132, 265, 15, 6]] as const) limb(p, [[111 + (x - 111) * 0.16, 186], [111 + (x - 111) * 0.3, 226], [111 + (x - 111) * 0.62, 250], [x, y]], w, 3, b, 20 + n, 0, true);
    bough(p, [[112, 150], [120, 120], [132, 96], [140, 70]], 11, 3, b, 33); bough(p, [[110, 148], [98, 118], [90, 92], [78, 70]], 11, 3, b, 34);
    bough(p, [[107, 184], [84, 156], [58, 138], [36, 116]], 15, 3, b, 31); bough(p, [[82, 154], [66, 126], [58, 100]], 8, 2.4, b, 36);
    bough(p, [[116, 176], [140, 150], [166, 134], [186, 112]], 15, 3, b, 32); bough(p, [[144, 147], [158, 122], [166, 98]], 8, 2.4, b, 37);
    limb(p, [[111, 262], [109, 226], [113, 192], [111, 164], [112, 136]], 34, 15, b, 35, 12);
    // Hốc cây nhỏ cho thân đỡ trơn.
    p.ellipse(105, 204, 3.4, 5, b[5] as Hex); p.ellipse(105.6, 205, 2, 3.4, 0x2a2024); p.path([[101, 201], [104, 198], [108, 199]], b[1] as Hex);
  });
  crown(px, [[110, 40, 54, 30], [60, 62, 42, 25], [158, 58, 42, 26], [112, 76, 46, 22], [42, 100, 26, 17], [176, 96, 26, 17], [74, 92, 32, 15], [148, 90, 32, 15]], { ...leaf, seed: 21 });
  crown(px, [[56, 118, 20, 9], [166, 116, 20, 9], [94, 106, 18, 8], [130, 108, 17, 8]], { ...leaf, size: 11, seed: 41, inner: true });
  tufts(px, 111, 260, 116, 9);
  return soften(px, { blend: 46, line: 0.8 });
}

/** Cây nhỏ trên vỉa hè, trồng trong bồn xi măng. */
export function paintStreetTree(seed: number): Px {
  const px = finePx(140, 176), b = BARK_GREY;
  shadow(px, 70, 164, 40, 8);
  px.poly([[42, 158], [92, 158], [102, 150], [52, 150]], R.leafCool[3], INK); px.box(40, 158, 54, 9, R.stone[2], INK); px.poly([[93, 158], [103, 149], [103, 158], [93, 167]], R.stone[3], INK);
  px.part(INK, (p) => {
    bough(p, [[70, 122], [54, 100], [42, 84], [36, 66]], 6, 2, b, 1); bough(p, [[70, 114], [86, 96], [98, 80], [106, 64]], 6, 2, b, 2);
    limb(p, [[70, 157], [68, 130], [71, 104], [70, 72]], 10, 6, b, 3, 7);
  });
  tufts(px, 71, 153, 30, 5);
  crown(px, [[70, 32, 36, 22], [40, 52, 26, 18], [102, 50, 26, 18], [70, 58, 36, 16], [32, 74, 17, 10], [110, 72, 17, 10]], { ramp: LEAF_LIGHT, size: 14, flat: 0.72, seed: seed + 20 });
  crown(px, [[50, 82, 13, 6], [92, 78, 13, 6]], { ramp: LEAF_LIGHT, size: 9, flat: 0.7, seed: seed + 40, inner: true });
  return soften(px, { blend: 46, line: 0.8 });
}
