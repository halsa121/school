import { shadow } from './furniture';
import { INK, R } from './ramps';
import { Rng } from '../engine/rng';
import { soften } from './soften';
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
interface Crown { ramp: Ramp; seed: number; /** Cỡ mỗi chùm lá. */ size: number; /** Chùm dẹt hay tròn. */ flat: number; /** Phần mặt trên phủ hoa, 0–1. */ bloom?: number }
/** Tán lá ghép từ nhiều chùm nhỏ: chùm dưới gối lên bóng của chùm trên, mép tán lởm chởm lá. */
function crown(px: Px, masses: readonly Mass[], { ramp, seed, size, flat, bloom = 0 }: Crown): void {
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
  layer.outline(mixHex(ramp[Math.max(0, ramp.length - 2)] as Hex, tone, 0.3));
  px.overlay(layer);
}

/** Cỏ mọc sát gốc, che chỗ rễ cắm xuống đất. */
function tufts(px: Px, x: number, y: number, w: number, seed: number): void {
  for (let i = 0; i < w * 1.3; i++) {
    const u = hash2(i, seed) * 2 - 1, X = x + (u * w) / 2, Y = y + Math.sqrt(1 - u * u) * 3 + hash2(i, seed + 1) * 2, h = 2 + hash2(i, seed + 2) * 3.4, lean = hash2(i, seed + 3) - 0.5;
    for (let t = 0; t <= 1; t += 0.5 / h) px.speck(X + lean * 3 * t, Y - h * t, LEAF_LIGHT[t > 0.6 ? 1 + (i % 2) : 3 + (i % 2)] as Hex);
  }
}

/** Phượng vĩ: thân thấp chẻ nhánh sớm, tán xòe ngang như chiếc ô, mùa hè phủ kín hoa đỏ. */
export function paintPhuong(bloom: number): Px {
  const px = finePx(262, 268), full = bloom >= 0.3, leaf = { ramp: LEAF_LIGHT, size: 15, flat: 0.56, bloom: full ? 1 : 0 };
  // Lớp tán khuất phía sau, tối hơn, nhìn thấy qua kẽ cành.
  crown(px, [[66, 114, 40, 13], [186, 110, 44, 13], [126, 104, 56, 15]], { ...leaf, ramp: LEAF_LIGHT.slice(2), seed: 5, bloom: 0 });
  px.part(INK, (p) => {
    const b = BARK_GREY;
    for (const [to, w, n] of [[[88, 257], 9, 1], [[164, 256], 9, 2], [[106, 260], 10, 3], [[146, 260], 10, 4]] as const) limb(p, [[125, 226], [(125 + to[0]) / 2 + (to[0] < 125 ? 5 : -5), 246], to as Pt], w, 3, b, n);
    limb(p, [[124, 178], [84, 146], [40, 122], [22, 112]], 11, 3, b, 11); limb(p, [[128, 172], [172, 142], [214, 116], [236, 106]], 11, 3, b, 12);
    limb(p, [[122, 168], [104, 132], [84, 104], [78, 84]], 10, 3, b, 13); limb(p, [[130, 164], [146, 128], [168, 98], [178, 78]], 10, 3, b, 14);
    limb(p, [[126, 258], [122, 226], [128, 196], [125, 160], [126, 84]], 21, 8, b, 15, 15);
  });
  crown(px, [[126, 40, 58, 23], [68, 62, 46, 18], [186, 58, 48, 19], [128, 70, 50, 20], [38, 98, 32, 14], [220, 92, 34, 14], [92, 94, 40, 14], [160, 92, 42, 14]], { ...leaf, seed: 11 });
  tufts(px, 125, 256, 88, 3);
  return soften(px, { blend: 46, line: 0.8 });
}

/** Cây đa sân trường: gốc bạnh nhiều rễ tròn, tán dày tròn trịa. */
export function paintBanyan(): Px {
  const px = finePx(222, 272), b = BARK_WARM;
  crown(px, [[64, 124, 40, 17], [158, 122, 42, 17], [110, 116, 56, 22]], { ramp: LEAF_DEEP.slice(2), size: 16, flat: 0.72, seed: 8 });
  px.part(INK, (p) => {
    // Rễ bạnh: rễ ngoài vẽ trước, rễ giữa đè lên, đều thuôn dần rồi lẩn vào cỏ.
    for (const [x, y, w, n] of [[56, 257, 12, 1], [168, 257, 12, 2], [72, 262, 14, 3], [152, 262, 14, 4], [92, 265, 15, 5], [132, 265, 15, 6]] as const) limb(p, [[111 + (x - 111) * 0.16, 186], [111 + (x - 111) * 0.3, 226], [111 + (x - 111) * 0.62, 250], [x, y]], w, 3, b, 20 + n, 0, true);
    limb(p, [[108, 176], [76, 146], [44, 126], [28, 112]], 16, 5, b, 31); limb(p, [[116, 174], [146, 142], [178, 122], [196, 108]], 16, 5, b, 32);
    limb(p, [[106, 166], [88, 122], [72, 92]], 13, 5, b, 33); limb(p, [[116, 166], [134, 120], [152, 90]], 13, 5, b, 34);
    limb(p, [[111, 262], [109, 226], [113, 192], [111, 156], [110, 104]], 34, 13, b, 35, 12);
    // Hốc cây nhỏ cho thân đỡ trơn.
    p.ellipse(105, 204, 3.4, 5, b[5] as Hex); p.ellipse(105.6, 205, 2, 3.4, 0x2a2024); p.path([[101, 201], [104, 198], [108, 199]], b[1] as Hex);
  });
  crown(px, [[110, 40, 54, 30], [60, 64, 42, 26], [160, 60, 44, 27], [112, 78, 50, 26], [38, 98, 30, 20], [178, 94, 30, 21], [80, 106, 38, 20], [142, 104, 40, 20]], { ramp: LEAF_DEEP, size: 19, flat: 0.74, seed: 21 });
  tufts(px, 111, 260, 116, 9);
  return soften(px, { blend: 46, line: 0.8 });
}

/** Cây nhỏ trên vỉa hè, trồng trong bồn xi măng. */
export function paintStreetTree(seed: number): Px {
  const px = finePx(140, 176), b = BARK_GREY;
  shadow(px, 70, 164, 40, 8);
  px.poly([[42, 158], [92, 158], [102, 150], [52, 150]], R.leafCool[3], INK); px.box(40, 158, 54, 9, R.stone[2], INK); px.poly([[93, 158], [103, 149], [103, 158], [93, 167]], R.stone[3], INK);
  px.part(INK, (p) => {
    limb(p, [[70, 116], [54, 94], [40, 74]], 6, 3, b, 1); limb(p, [[70, 112], [88, 90], [102, 72]], 6, 3, b, 2);
    limb(p, [[70, 157], [68, 130], [71, 104], [70, 72]], 10, 6, b, 3, 7);
  });
  tufts(px, 71, 153, 30, 5);
  crown(px, [[70, 32, 36, 22], [38, 54, 28, 18], [104, 52, 28, 19], [70, 66, 40, 18], [30, 76, 20, 11], [112, 74, 20, 11]], { ramp: LEAF_LIGHT, size: 14, flat: 0.72, seed: seed + 20 });
  return soften(px, { blend: 46, line: 0.8 });
}
