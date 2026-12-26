import { INK, INK_BLUE, INK_SOFT } from './ramps';
import { mixHex, type Fill, type Hex, type Px } from './px';

/**
 * Chuẩn nét chung "sắc mà ấm" của game. Mọi hình đều đi qua đây:
 *  - Mảng màu tách thành từng bậc rõ, không loang, không hạt nhiễu.
 *  - Viền 1px mang sắc đậm của chính vật (da viền nâu, vải trắng viền xanh xám, gỗ viền nâu sẫm, lá viền rêu); cạnh đón nắng nhạt đi một bậc.
 *  - Nắng từ trên trái: đúng một đường sáng ở mép trên và trái, một đường tối ở mép dưới và phải, không tô tối đều quanh vật.
 *  - Vùng sáng ngả kem, vùng tối ngả lam tím.
 *  - Góc ngoài của vật rời vát đúng 1 điểm.
 */
export const LIGHT: { readonly x: number; readonly y: number } = { x: -1, y: -1 };
/** Bảng màu trung tâm của ánh sáng, bóng và viền. */
export const TONE = { sun: 0xfff1cf, cool: 0x39365f, line: 0x2b2030, shadow: 'rgba(58,44,78,.28)', ground: 'rgba(58,44,78,.2)' } as const;

/** Sáng thêm: pha kem ấm. Tối đi: dịch về lam tím. */
export const lit = (c: Hex, t: number): Hex => mixHex(c, TONE.sun, t);
export const shaded = (c: Hex, t: number): Hex => mixHex(c, TONE.cool, t);
/** Màu viền cho một vật liệu: vẫn nhận ra sắc của vật; `bright` là cạnh đón nắng. */
export const lineOf = (c: Hex, bright = false): Hex => mixHex(c, TONE.line, bright ? 0.5 : 0.68);

/** Khối chữ nhật vát góc 1px: viền, mặt, một đường sáng trên trái, một đường tối dưới phải. */
export function chamfer(px: Px, x: number, y: number, w: number, h: number, base: Hex, line: Hex = lineOf(base)): void {
  px.rect(x + 1, y, w - 2, h, line);
  px.rect(x, y + 1, w, h - 2, line);
  px.rect(x + 1, y + 1, w - 2, h - 2, base);
  px.rect(x + 1, y + 1, w - 2, 1, lit(base, 0.32));
  px.rect(x + 1, y + 2, 1, h - 4, lit(base, 0.2));
  px.rect(x + 1, y + h - 2, w - 2, 1, shaded(base, 0.24));
  px.rect(x + w - 2, y + 2, 1, h - 4, shaded(base, 0.16));
}
/** Tô theo bậc dứt khoát trên một dải màu. */
export const banded = (ramp: readonly Hex[], light: (x: number, y: number) => number): Fill => (x, y) => ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor((1 - light(x, y)) * ramp.length)))] as Hex;

const INKS: readonly Hex[] = [INK, INK_BLUE, INK_SOFT, 0x5c3527, 0x201a18];
const luma = (r: number, g: number, b: number): number => (r * 0.3 + g * 0.59 + b * 0.11) / 255;
const isInk = (r: number, g: number, b: number): boolean => luma(r, g, b) < 0.3 && INKS.some((ink) => Math.abs(r - (ink >> 16)) + Math.abs(g - ((ink >> 8) & 255)) + Math.abs(b - (ink & 255)) < 34);

export interface CrispOptions {
  /** Hai màu chênh nhau dưới mức này thì thuộc cùng một mảng. */
  blend?: number;
  /** Hình chỉ gồm ánh sáng hay hạt nhỏ: nét tối hòa hẳn vào màu bên cạnh, không kẻ viền. */
  outline?: boolean;
  /** Vát góc 1px cho vật có nền trong suốt. */
  corner?: boolean;
  /** Mảng nền lớn thì giảm bão hòa để người và đồ vật nổi lên, 0–1. */
  calm?: number;
  /** Độ cao một bậc sáng tối, 0–1. */
  band?: number;
}

/** Hoàn thiện một hình theo chuẩn nét chung. Chỉ đọc điểm ảnh gốc nên mọi điểm đều dứt khoát, không điểm nào là màu pha giữa hai vật. */
export function crisp<T extends Px>(px: T, { blend = 60, outline = true, corner = true, calm = 0, band = 0.05 }: CrispOptions = {}): T {
  const { pw: w, ph: h, data, k } = px, n = w * h, source = data.slice(), ink = new Uint8Array(n), light = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const v = source[i] as number;
    if (v >>> 24 === 0) continue;
    const r = v & 255, g = (v >> 8) & 255, b = (v >> 16) & 255;
    light[i] = luma(r, g, b);
    if (isInk(r, g, b)) ink[i] = 1;
  }
  const near = (a: number, b: number): boolean => Math.abs((a & 255) - (b & 255)) + Math.abs(((a >> 8) & 255) - ((b >> 8) & 255)) + Math.abs(((a >> 16) & 255) - ((b >> 16) & 255)) <= blend;
  const kin: number[] = [], reach = k, pick = new Int32Array(n), level = new Int16Array(n).fill(-1);
  // Lượt đầu, lấy điểm đứng giữa trong đám cùng tông: hạt lẻ biến mất mà cạnh giữa hai mảng giữ nguyên.
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, v = source[i] as number;
    if (v >>> 24 === 0 || ink[i]) continue;
    // Mảng phẳng sẵn thì khỏi xét.
    if (x >= reach && y >= reach && x < w - reach && y < h - reach && source[i - reach] === v && source[i + reach] === v && source[i - reach * w] === v && source[i + reach * w] === v) pick[i] = i;
    else {
      kin.length = 0;
      for (let dy = -reach; dy <= reach; dy += reach) for (let dx = -reach; dx <= reach; dx += reach) {
        const X = x + dx, Y = y + dy;
        if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
        const j = Y * w + X;
        if (!ink[j] && (source[j] as number) >>> 24 && near(source[j] as number, v)) kin.push(j);
      }
      kin.sort((p, q) => (light[p] as number) - (light[q] as number));
      pick[i] = kin[kin.length >> 1] ?? i;
    }
    level[i] = Math.round(Math.max(0.02, light[pick[i] as number] as number) / band);
  }
  // Mép giữa hai bậc sáng liền nhau thì là thẳng, không để răng cưa lắt nhắt.
  const steps = level.slice();
  for (let y = 0; y < h; y++) for (let x = 2; x < w - 2; x++) {
    const i = y * w + x, own = steps[i] as number;
    if (own < 0) continue;
    let up = 0, down = 0;
    for (const j of [i - 2, i - 1, i + 1, i + 2]) { const o = steps[j] as number; if (o === own + 1) up++; else if (o === own - 1) down++; }
    if (up >= 3) level[i] = own + 1; else if (down >= 3) level[i] = own - 1;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, v = source[i] as number, alpha = v >>> 24;
    if (alpha === 0) continue;
    let r: number, g: number, b: number;
    if (ink[i]) {
      // Viền lấy sắc của mảng màu đậm nhất sát bên cạnh; nằm ở phía đón nắng thì nhạt đi một bậc.
      let best = -1, dist = 9, sunny = true;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const X = x + dx, Y = y + dy;
        if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
        const j = Y * w + X;
        if ((source[j] as number) >>> 24 === 0) continue;
        if (ink[j]) continue;
        const d = Math.abs(dx) + Math.abs(dy);
        if (dx + dy < 0) sunny = false;
        if (d < dist || (d === dist && best >= 0 && (light[j] as number) < (light[best] as number))) { best = j; dist = d; }
      }
      const c = best >= 0 ? (source[best] as number) : v, t = !outline ? 0 : best < 0 ? 0.2 : sunny ? 0.5 : 0.66;
      r = (c & 255) * (1 - t) + 0x2b * t; g = ((c >> 8) & 255) * (1 - t) + 0x20 * t; b = ((c >> 16) & 255) * (1 - t) + 0x30 * t;
    } else {
      const c = source[pick[i] as number] as number;
      r = c & 255; g = (c >> 8) & 255; b = (c >> 16) & 255;
      // Chia bậc sáng tối.
      const gain = ((level[i] as number) * band) / Math.max(0.02, luma(r, g, b));
      r *= gain; g *= gain; b *= gain;
      // Một đường sáng trên trái, một đường tối dưới phải của mỗi khối có viền.
      if (y >= k && x >= k && y < h - k && x < w - k) {
        if (ink[i - w] || ink[i - 1]) { r += (0xff - r) * 0.2; g += (0xf1 - g) * 0.2; b += (0xcf - b) * 0.2; }
        else if (ink[i + w] || ink[i + 1]) { r += (0x39 - r) * 0.17; g += (0x36 - g) * 0.17; b += (0x5f - b) * 0.17; }
      }
      const m = luma(r, g, b), warm = Math.max(0, m - 0.62) * 0.16, cold = Math.max(0, 0.46 - m) * 0.34;
      r += (0xff - r) * warm + (0x46 - r) * cold; g += (0xf1 - g) * warm + (0x3c - g) * cold; b += (0xcf - b) * warm + (0x64 - b) * cold;
      if (calm > 0) { const grey = luma(r, g, b) * 255; r += (grey - r) * calm; g += (grey - g) * calm; b += (grey - b) * calm; }
    }
    const q = (c: number) => Math.max(0, Math.min(255, Math.round(c)));
    // Khói, hơi nước: vài nấc trong suốt rõ ràng, đủ nổi trên nền sáng.
    const veil = alpha < 255 && alpha > 24 && luma(r, g, b) > 0.8 ? (alpha < 90 ? 150 : alpha < 170 ? 205 : 255) : alpha;
    data[i] = ((veil << 24) | (q(b) << 16) | (q(g) << 8) | q(r)) >>> 0;
  }
  if (corner) {
    const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && (source[y * w + x] as number) >>> 24 !== 0;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) if (ink[y * w + x] && solid(x - 1, y) !== solid(x + 1, y) && solid(x, y - 1) !== solid(x, y + 1)) data[y * w + x] = 0;
  }
  return px;
}
