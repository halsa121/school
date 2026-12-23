import { INK, INK_BLUE, INK_SOFT } from './ramps';
import { hash2, smoothNoise, type Hex, type Px } from './px';

/**
 * Lớp hoàn thiện "mềm" cho phòng, đồ đạc và cảnh vật. Mọi thứ vẫn nằm trên lưới pixel:
 *  1. Gộp các chấm li ti cùng tông thành mảng chuyển sắc, giữ nguyên cạnh của vật.
 *  2. Thay nét viền đen bằng sắc đậm của chính vật nằm cạnh nó.
 *  3. Bo góc nhọn của vật rời.
 *  4. Nâng vùng tối và ngả cả bảng màu về phía nắng ấm.
 *  5. Ở mật độ cao, thêm sáng tối mỏng sát mép vật và vân mịn trên bề mặt để mảng màu không phẳng lì.
 */
const INKS: readonly Hex[] = [INK, INK_BLUE, INK_SOFT, 0x5c3527, 0x201a18];

const toHex = (v: number): Hex => ((v & 255) << 16) | (v & 0xff00) | ((v >> 16) & 255);
const far = (a: Hex, b: Hex): number => Math.abs((a >> 16) - (b >> 16)) + Math.abs(((a >> 8) & 255) - ((b >> 8) & 255)) + Math.abs((a & 255) - (b & 255));
const luma = (c: Hex): number => ((c >> 16) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11) / 255;
const isInk = (c: Hex): boolean => luma(c) < 0.3 && INKS.some((ink) => far(c, ink) < 34);

/** Các điểm lấy mẫu quanh một pixel: dx, dy, trọng số. */
const ring = (reach: number, skip: (d: number) => boolean = () => false): number[] => {
  const out: number[] = [];
  for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) if (!skip(Math.abs(dx) + Math.abs(dy))) out.push(dx, dy, dx === 0 && dy === 0 ? 2 : dx === 0 || dy === 0 ? 1.4 : 0.8);
  return out;
};
const NEAR = ring(1), WIDE = ring(2), FINE_NEAR = [0, 0, 2, 1, 0, 1.4, -1, 0, 1.4, 0, 1, 1.4, 0, -1, 1.4, 2, 0, 0.8, -2, 0, 0.8, 0, 2, 0.8, 0, -2, 0.8], FINE_WIDE = ring(3, (d) => d > 4 || d === 0);

/** Vân bề mặt tính sẵn một ô vuông rồi lặp lại; mép ô khớp nhau. */
const TILE = 128;
let veins: Float32Array | null = null;
const veinTile = (): Float32Array => {
  if (veins) return veins;
  veins = new Float32Array(TILE * TILE);
  const wrap = (x: number, y: number) => { const [a, b] = [x / TILE, y / TILE], n = (u: number, v: number) => smoothNoise(u / 5, v / 4, 31); return (n(x, y) * (1 - a) + n(x - TILE, y) * a) * (1 - b) + (n(x, y - TILE) * (1 - a) + n(x - TILE, y - TILE) * a) * b; };
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) veins[y * TILE + x] = (wrap(x, y) - 0.5) * 0.05 + (hash2(x, y, 17) - 0.5) * 0.01;
  return veins;
};

export interface SoftenOptions {
  /** Ngưỡng coi hai pixel là cùng một mảng (tổng chênh lệch ba kênh). */
  blend?: number;
  /** Bo góc cho vật có nền trong suốt. */
  round?: boolean;
  /** Độ đậm của viền theo màu vật, 0–1. */
  line?: number;
  /** Mức ngả màu nắng, 0–1. */
  warmth?: number;
}

export function soften<T extends Px>(px: T, { blend = 78, round = true, line = 0.6, warmth = 0.07 }: SoftenOptions = {}): T {
  const { pw: w, ph: h, data, k } = px, fine = k > 1;
  const source = data.slice();
  const ink = new Uint8Array(w * h);
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && (source[y * w + x] ?? 0) >>> 24 !== 0;
  const vein = fine ? veinTile() : null;
  for (let i = 0; i < source.length; i++) if ((source[i] ?? 0) >>> 24 && isInk(toHex(source[i] ?? 0))) ink[i] = 1;

  /** Nét nằm giữa hai mảng cùng tông là nét trong lòng vật: vẽ nhạt để không cắt vật thành từng mảnh. */
  const calm = (i: number, step: number, room: number, back: number): boolean => {
    let a = -1, b = -1;
    for (let n = 1; n <= 4; n++) { if (a < 0 && n <= back && !ink[i - n * step]) a = i - n * step; if (b < 0 && n <= room && !ink[i + n * step]) b = i + n * step; }
    if (a < 0 || b < 0) return false;
    const p = source[a] as number, q = source[b] as number;
    return p >>> 24 !== 0 && q >>> 24 !== 0 && far(toHex(p), toHex(q)) < 96;
  };
  const [near, wide] = fine ? [FINE_NEAR, FINE_WIDE] : [NEAR, WIDE];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    const value = source[i] ?? 0;
    if (value >>> 24 === 0) continue;
    const own = toHex(value), or = own >> 16, og = (own >> 8) & 255, ob = own & 255, dark = ink[i] === 1;
    let r = 0, g = 0, b = 0, n = 0;
    const kernel = dark ? wide : near;
    for (let q = 0; q < kernel.length; q += 3) {
      const X = x + (kernel[q] as number), Y = y + (kernel[q + 1] as number);
      if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
      const j = Y * w + X, v = source[j] as number;
      if (v >>> 24 === 0 || ink[j] === 1) continue;
      const cr = v & 255, cg = (v >> 8) & 255, cb = (v >> 16) & 255;
      if (!dark && Math.abs(cr - or) + Math.abs(cg - og) + Math.abs(cb - ob) > blend) continue;
      const weight = kernel[q + 2] as number;
      r += cr * weight; g += cg * weight; b += cb * weight; n += weight;
    }
    if (n > 0) { r /= n; g /= n; b /= n; } else { r = or; g = og; b = ob; }
    let t = 0;
    if (dark) { t = n > 0 ? (fine && (calm(i, 1, w - 1 - x, x) || calm(i, w, h - 1 - y, y)) ? line * 0.5 : line) : 0.9; r += (0x3b - r) * t; g += (0x23 - g) * t; b += (0x31 - b) * t; }
    else if (vein) {
      // Mép trên, mép trái bắt sáng; mép dưới, mép phải ngả bóng; thêm vân mịn của bề mặt.
      t = vein[(y % TILE) * TILE + (x % TILE)] as number;
      if (x > 1 && x < w - 2 && y > 1 && y < h - 3) {
        t += ink[i - w] || ink[i - 1] ? 0.13 : ink[i - 2 * w] || ink[i - 2] ? 0.07 : 0;
        t -= ink[i + w] || ink[i + 1] ? 0.13 : ink[i + 2 * w] || ink[i + 2] ? 0.08 : ink[i + 3 * w] ? 0.04 : 0;
      }
      if (t > 0) { r += (0xff - r) * t; g += (0xf6 - g) * t; b += (0xe4 - b) * t; }
      else { r += (r - 0x54) * t; g += (g - 0x39) * t; b += (b - 0x4a) * t; }
    }
    // Vùng tối nâng về sắc chiều, rồi cả mảng ngả nắng ấm.
    t = Math.max(0, 0.42 - (r * 0.3 + g * 0.59 + b * 0.11) / 255) * 0.5;
    r += (0x5a - r) * t; g += (0x41 - g) * t; b += (0x52 - b) * t;
    data[i] = ((255 << 24) | (Math.round(b + (0xcf - b) * warmth) << 16) | (Math.round(g + (0xe9 - g) * warmth) << 8) | Math.round(r + (0xff - r) * warmth)) >>> 0;
  }
  if (round) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!ink[y * w + x]) continue;
    const [l, rt, u, d] = [solid(x - 1, y), solid(x + 1, y), solid(x, y - 1), solid(x, y + 1)];
    if (x > 0 && y > 0 && x < w - 1 && y < h - 1 && l !== rt && u !== d) data[y * w + x] = 0;
  }
  return px;
}
