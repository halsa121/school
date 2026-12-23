import { Rng } from '../engine/rng';

/** Màu dạng 0xRRGGBB. */
export type Hex = number;
export type Fill = Hex | ((x: number, y: number) => Hex | null);
export type Pt = readonly [number, number];
/** Dải màu của một vật liệu, từ sáng đến tối. */
export type Ramp = readonly Hex[];

const pack = (c: Hex, a = 255) => (((a << 24) | ((c & 255) << 16) | (c & 0xff00) | ((c >> 16) & 255)) >>> 0);

export function mixHex(a: Hex, b: Hex, t: number): Hex {
  const ch = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

/** Ma trận Bayer 4×4 dùng làm nhiễu nhẹ khi chuyển sắc. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bayer = (x: number, y: number) => ((BAYER[(y & 3) * 4 + (x & 3)] ?? 0) + 0.5) / 16;

/** Lấy màu trên dải theo vị trí t (0..1) thành các mảng mềm. */
export function ditherRamp(ramp: Ramp, t: number, x: number, y: number): Hex {
  const p = Math.max(0, Math.min(0.9999, t)) * (ramp.length - 1);
  const i = Math.floor(p);
  // Chia mỗi bậc thành bốn sắc trung gian, mép các mảng hơi lượn thay cho lưới chấm đều.
  const wobble = (smoothNoise(x / 7, y / 5, 21) - 0.5) * 0.3 + (bayer(x, y) - 0.5) * 0.1;
  const step = Math.max(0, Math.min(1, Math.round((p - i + wobble) * 4) / 4));
  return mixHex(ramp[i] ?? 0, ramp[i + 1] ?? ramp[i] ?? 0, step);
}

/** Nhiễu giá trị tất định theo tọa độ. */
export function hash2(x: number, y: number, seed = 0): number {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function smoothNoise(x: number, y: number, seed = 0): number {
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = x - xi, fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed), c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

/** Số điểm ảnh trên mỗi đơn vị cảnh, tính theo từng chiều, của phòng, nhà và cảnh vật. */
export const DETAIL = 2;
const densities = new WeakMap<object, number>();
/** Mật độ của một tấm hình đã dựng; hình nạp từ ngoài vào không khai báo thì là 1. */
export const densityOf = (image: object): number => densities.get(image) ?? 1;
export const markDensity = <T extends object>(image: T, k: number): T => { densities.set(image, k); return image; };

/**
 * Tấm vẽ pixel, tách khỏi Canvas nên có thể kiểm thử và xuất PNG ở mọi môi trường.
 * Mọi lệnh vẽ nhận tọa độ theo đơn vị cảnh (`w` × `h`). Với `k` = 2, mỗi đơn vị có 2×2 điểm ảnh thật:
 * hình khối, đường chéo và tán lá được dựng ở lưới mịn, còn hoa văn của chất liệu vẫn bám lưới đơn vị.
 */
export class Px {
  readonly data: Uint32Array;
  readonly w: number;
  readonly h: number;
  readonly k: number;
  /** Kích thước thật, tính bằng điểm ảnh. */
  readonly pw: number;
  readonly ph: number;
  /** Gốc tọa độ cộng thêm vào mọi lệnh vẽ, theo đơn vị cảnh. */
  ox = 0;
  oy = 0;
  /** Khung bao những điểm đã vẽ, để viền và dán chỉ quét chỗ có hình. */
  private x0 = Infinity;
  private y0 = Infinity;
  private x1 = -1;
  private y1 = -1;

  constructor(w: number, h: number, k = 1) {
    this.w = w; this.h = h; this.k = k;
    this.pw = w * k; this.ph = h * k;
    this.data = new Uint32Array(this.pw * this.ph);
  }

  at(ox: number, oy: number, draw: () => void): void {
    const [px, py] = [this.ox, this.oy];
    this.ox += Math.round(ox);
    this.oy += Math.round(oy);
    draw();
    this.ox = px;
    this.oy = py;
  }

  /** Đặt một điểm ảnh thật; tọa độ tính trên lưới mịn, chưa cộng gốc. */
  private spot(X: number, Y: number, c: Hex): void {
    X += this.ox * this.k; Y += this.oy * this.k;
    if (X < 0 || Y < 0 || X >= this.pw || Y >= this.ph) return;
    this.data[Y * this.pw + X] = pack(c);
    this.touch(X, Y);
  }
  /** Lấy vùng đã vẽ theo một hình cùng cỡ có mật độ thấp hơn. */
  boundsFrom(src: Px): void {
    const r = this.k / src.k;
    if (src.x1 >= 0) { this.touch(src.x0 * r, src.y0 * r); this.touch((src.x1 + 1) * r - 1, (src.y1 + 1) * r - 1); }
  }

  /** Khung bao những điểm đã vẽ từ lần xóa gần nhất, theo đơn vị cảnh. */
  bounds(): { x0: number; y0: number; x1: number; y1: number } | null {
    return this.x1 < 0 ? null : { x0: this.x0 / this.k, y0: this.y0 / this.k, x1: (this.x1 + 1) / this.k, y1: (this.y1 + 1) / this.k };
  }
  clearBounds(): void { this.x0 = this.y0 = Infinity; this.x1 = this.y1 = -1; }

  private touch(X: number, Y: number): void {
    if (X < this.x0) this.x0 = X;
    if (X > this.x1) this.x1 = X;
    if (Y < this.y0) this.y0 = Y;
    if (Y > this.y1) this.y1 = Y;
  }
  /** Chấm nhỏ nhất vẽ được, dùng cho lá, cỏ, tia sáng. */
  speck(x: number, y: number, c: Hex): void {
    this.spot(Math.round(x * this.k), Math.round(y * this.k), c);
  }

  dot(x: number, y: number, c: Hex): void {
    const { k } = this, X = Math.round(x) * k, Y = Math.round(y) * k;
    for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) this.spot(X + i, Y + j, c);
  }

  private shade(X: number, Y: number, c: Hex, a: number): void {
    X += this.ox * this.k; Y += this.oy * this.k;
    if (X < 0 || Y < 0 || X >= this.pw || Y >= this.ph) return;
    const old = this.data[Y * this.pw + X] ?? 0;
    if (old >>> 24 === 0) return;
    const rgb = ((old & 255) << 16) | (old & 0xff00) | ((old >> 16) & 255);
    this.data[Y * this.pw + X] = pack(mixHex(rgb, c, a), old >>> 24);
  }
  /** Pha màu đè lên nền sẵn có; bỏ qua chỗ trong suốt. */
  tint(x: number, y: number, c: Hex, a: number): void {
    const { k } = this, X = Math.round(x * k), Y = Math.round(y * k);
    for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) this.shade(X + i, Y + j, c, a);
  }
  /** Phủ một điểm bán trong suốt, dùng cho mưa, sương, vệt nắng. */
  veil(x: number, y: number, c: Hex, a: number): void {
    const X = Math.round((x + this.ox) * this.k), Y = Math.round((y + this.oy) * this.k);
    if (X >= 0 && Y >= 0 && X < this.pw && Y < this.ph) {
      const i = Y * this.pw + X, old = this.data[i] ?? 0, top = Math.max(0, Math.min(1, a)), below = ((old >>> 24) / 255) * (1 - top), whole = top + below;
      if (whole <= 0) return;
      const under = ((old & 255) << 16) | (old & 0xff00) | ((old >>> 16) & 255);
      this.data[i] = pack(below > 0 ? mixHex(under, c, top / whole) : c, Math.round(whole * 255));
      this.touch(X, Y);
    }
  }

  rect(x: number, y: number, w: number, h: number, c: Fill): void {
    const { k } = this;
    // Chỉ quét phần nằm trong tấm vẽ, để cảnh rộng chia thành từng mảnh nhỏ vẫn vẽ nhanh.
    const x0 = Math.round(x * k), y0 = Math.round(y * k), x1 = x0 + Math.round(w * k), y1 = y0 + Math.round(h * k);
    const top = Math.max(y0, -this.oy * k), bottom = Math.min(y1, this.ph - this.oy * k), left = Math.max(x0, -this.ox * k), right = Math.min(x1, this.pw - this.ox * k);
    for (let Y = top; Y < bottom; Y++) {
      const j = Math.floor(Y / k);
      let last = NaN, v: Hex | null = null;
      for (let X = left; X < right; X++) {
        const i = Math.floor(X / k);
        if (i !== last) { last = i; v = typeof c === 'number' ? c : c(i, j); }
        if (v !== null) this.spot(X, Y, v);
      }
    }
  }

  /** Hình chữ nhật có viền một đơn vị. */
  box(x: number, y: number, w: number, h: number, fill: Fill, line: Hex): void {
    this.rect(x, y, w, h, line);
    this.rect(x + 1, y + 1, w - 2, h - 2, fill);
  }

  tintRect(x: number, y: number, w: number, h: number, c: Hex, a: number): void {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.tint(Math.round(x) + i, Math.round(y) + j, c, a);
  }

  line(x0: number, y0: number, x1: number, y1: number, c: Hex, th = 1): void {
    const { k } = this, size = th * k, o = Math.floor((th - 1) / 2) * k;
    x0 = Math.round(x0 * k); y0 = Math.round(y0 * k); x1 = Math.round(x1 * k); y1 = Math.round(y1 * k);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy;
    for (;;) {
      for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) this.spot(x0 - o + i, y0 - o + j, c);
      if (x0 === x1 && y0 === y1) return;
      const e2 = 2 * e;
      if (e2 >= dy) { e += dy; x0 += sx; }
      if (e2 <= dx) { e += dx; y0 += sy; }
    }
  }

  path(pts: readonly Pt[], c: Hex, th = 1, close = false): void {
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i] as Pt, b = pts[i + 1] as Pt;
      this.line(a[0], a[1], b[0], b[1], c, th);
    }
    const f = pts[0], l = pts[pts.length - 1];
    if (close && f && l) this.line(l[0], l[1], f[0], f[1], c, th);
  }

  private scan(pts: readonly Pt[], visit: (X: number, Y: number) => void): void {
    const { k } = this, ys = pts.map((p) => p[1]);
    for (let Y = Math.floor(Math.min(...ys) * k); Y <= Math.ceil(Math.max(...ys) * k); Y++) {
      const cy = (Y + 0.5) / k;
      const xs: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i] as Pt, b = pts[(i + 1) % pts.length] as Pt;
        if ((a[1] <= cy && b[1] > cy) || (b[1] <= cy && a[1] > cy)) xs.push((a[0] + ((cy - a[1]) / (b[1] - a[1])) * (b[0] - a[0])) * k);
      }
      xs.sort((p, q) => p - q);
      for (let n = 0; n + 1 < xs.length; n += 2)
        for (let X = Math.ceil((xs[n] as number) - 0.5); X < (xs[n + 1] as number) - 0.5 + 1e-6; X++) visit(X, Y);
    }
  }

  poly(pts: readonly Pt[], fill: Fill, line?: Hex): void {
    const { k } = this;
    this.scan(pts, (X, Y) => {
      const v = typeof fill === 'number' ? fill : fill(Math.floor(X / k), Math.floor(Y / k));
      if (v !== null) this.spot(X, Y, v);
    });
    if (line !== undefined) this.path(pts, line, 1, true);
  }

  tintPoly(pts: readonly Pt[], c: Hex, a: number): void {
    this.scan(pts, (X, Y) => this.shade(X, Y, c, a));
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, fill: Fill, line?: Hex): void {
    const { k } = this, [a, b] = [rx + 0.3, ry + 0.3], half = (k - 1) / (2 * k);
    for (let Y = Math.floor(cy - ry - half) * k; Y < (Math.ceil(cy + ry + half) + 1) * k; Y++) for (let X = Math.floor(cx - rx - half) * k; X < (Math.ceil(cx + rx + half) + 1) * k; X++) {
      const x = X / k - half, y = Y / k - half;
      if (((x - cx) / a) ** 2 + ((y - cy) / b) ** 2 > 1) continue;
      const edge = line !== undefined && (((Math.abs(x - cx) + 1) / a) ** 2 + ((y - cy) / b) ** 2 > 1 || ((x - cx) / a) ** 2 + ((Math.abs(y - cy) + 1) / b) ** 2 > 1);
      const v = edge ? (line as Hex) : typeof fill === 'number' ? fill : fill(Math.floor(X / k), Math.floor(Y / k));
      if (v !== null) this.spot(X, Y, v);
    }
  }

  tintEllipse(cx: number, cy: number, rx: number, ry: number, c: Hex, a: number): void {
    const { k } = this;
    for (let Y = Math.floor((cy - ry) * k); Y <= (cy + ry) * k; Y++) for (let X = Math.floor((cx - rx) * k); X <= (cx + rx) * k; X++)
      if (((X / k - cx) / rx) ** 2 + ((Y / k - cy) / ry) ** 2 <= 1) this.shade(X, Y, c, a);
  }

  private solid(X: number, Y: number): boolean {
    return X >= 0 && Y >= 0 && X < this.pw && Y < this.ph && (this.data[Y * this.pw + X] ?? 0) >>> 24 !== 0;
  }

  /** Độ đục ở một đơn vị cảnh; 0 là trống hẳn. */
  alphaAt(x: number, y: number): number {
    for (let j = 0; j < this.k; j++) for (let i = 0; i < this.k; i++) if (this.solid(x * this.k + i, y * this.k + j)) return 255;
    return 0;
  }

  /** Viền một đơn vị quanh mọi vùng có màu (4 hướng), như lệnh Outline của Aseprite. */
  outline(c: Hex): void {
    for (let pass = 0; pass < this.k; pass++) {
      const spots: number[] = [];
      if (this.x1 < 0) return;
      const [left, right, top, bottom] = [Math.max(0, this.x0 - 1), Math.min(this.pw - 1, this.x1 + 1), Math.max(0, this.y0 - 1), Math.min(this.ph - 1, this.y1 + 1)];
      for (let y = top; y <= bottom; y++) for (let x = left; x <= right; x++) {
        if ((this.data[y * this.pw + x] as number) >>> 24) continue;
        if (this.solid(x - 1, y) || this.solid(x + 1, y) || this.solid(x, y - 1) || this.solid(x, y + 1)) spots.push(y * this.pw + x);
      }
      for (const i of spots) this.data[i] = pack(c);
      this.touch(left, top); this.touch(right, bottom);
    }
  }

  /** Dán hình khác lên; hình thưa hơn được nhân điểm cho khớp mật độ. */
  blit(src: Px, x: number, y: number, flip = false): void {
    const { k } = this, r = k / src.k, W = Math.round(src.pw * r), H = Math.round(src.ph * r);
    const X0 = Math.round(x * k) + this.ox * k, Y0 = Math.round(y * k) + this.oy * k;
    if (src.x1 < 0) return;
    for (let j = Math.floor(src.y0 * r); j < Math.min(H, (src.y1 + 1) * r); j++) {
      const Y = Y0 + j;
      if (Y < 0 || Y >= this.ph) continue;
      const row = Math.floor(j / r) * src.pw;
      for (let i = 0; i < W; i++) {
        const u = Math.floor(i / r), v = src.data[row + (flip ? src.pw - 1 - u : u)] ?? 0;
        const X = X0 + i;
        if (v >>> 24 && X >= 0 && X < this.pw) { this.data[Y * this.pw + X] = v; this.touch(X, Y); }
      }
    }
  }

  /** Chồng một lớp cùng kích thước lên đúng chỗ. */
  overlay(p: Px): void {
    if (p.x1 < 0) return;
    for (let y = p.y0; y <= p.y1; y++) for (let i = y * this.pw + p.x0, end = y * this.pw + p.x1; i <= end; i++) { const v = p.data[i] as number; if (v >>> 24) this.data[i] = v; }
    this.touch(p.x0, p.y0); this.touch(p.x1, p.y1);
  }

  /** Vẽ một bộ phận lên lớp tạm, viền nó rồi dán xuống. */
  part(line: Hex, draw: (p: Px) => void): void {
    const p = new Px(this.w, this.h, this.k);
    p.ox = this.ox;
    p.oy = this.oy;
    draw(p);
    p.outline(line);
    this.overlay(p);
  }

  /** Vết ố, bụi, sờn cho bề mặt đỡ phẳng. */
  grain(x: number, y: number, w: number, h: number, c: Hex, amount: number, scale = 9, seed = 1): void {
    const { k } = this;
    const x0 = Math.round(x) * k, y0 = Math.round(y) * k;
    const top = Math.max(y0, -this.oy * k), bottom = Math.min(y0 + h * k, this.ph - this.oy * k), left = Math.max(x0, -this.ox * k), right = Math.min(x0 + w * k, this.pw - this.ox * k);
    for (let Y = top; Y < bottom; Y++) for (let X = left; X < right; X++) {
      const i = X / k, j = Y / k;
      const n = smoothNoise(i / scale, j / scale, seed) * 0.7 + smoothNoise(i / 3, j / 3, seed + 5) * 0.3;
      if (n > 0.62) this.shade(X, Y, c, amount * Math.min(1, (n - 0.62) * 5));
    }
  }

  toCanvas(): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = this.pw;
    canvas.height = this.ph;
    const image = new ImageData(new Uint8ClampedArray(this.data.buffer as ArrayBuffer), this.pw, this.ph);
    canvas.getContext('2d')?.putImageData(image, 0, 0);
    return this.k === 1 ? canvas : markDensity(canvas, this.k);
  }
}

/** Tấm vẽ mật độ cao cho phòng, nhà, cây cối, xe cộ. */
export const finePx = (w: number, h: number): Px => new Px(w, h, DETAIL);

/** Nhân đôi điểm ảnh và vuốt góc bậc thang theo màu hàng xóm, để nhân vật không thô hơn cảnh quanh mình. */
export function smoothDouble(src: Px): Px {
  const out = new Px(src.w, src.h, src.k * 2), { pw, ph, data } = src;
  const get = (x: number, y: number) => (x < 0 || y < 0 || x >= pw || y >= ph ? 0 : data[y * pw + x] ?? 0);
  for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
    const e = get(x, y), up = get(x, y - 1), left = get(x - 1, y), right = get(x + 1, y), down = get(x, y + 1);
    const i = y * 2 * out.pw + x * 2, split = up !== down && left !== right;
    out.data[i] = split && left === up ? left : e;
    out.data[i + 1] = split && up === right ? right : e;
    out.data[i + out.pw] = split && left === down ? left : e;
    out.data[i + out.pw + 1] = split && down === right ? right : e;
  }
  out.boundsFrom(src);
  return out;
}

/** Tán lá: dán hàng nghìn cụm lá nhỏ, sáng ở phía trên bên trái mỗi khối. */
export function foliage(px: Px, blobs: readonly (readonly [number, number, number, number])[], ramp: Ramp, seed: number, opts: { density?: number; accent?: Ramp; accentRate?: number; line?: Hex } = {}): void {
  const rng = new Rng(seed);
  const layer = new Px(px.w, px.h, px.k), fine = px.k > 1;
  layer.ox = px.ox;
  layer.oy = px.oy;
  const dark = ramp[ramp.length - 1] ?? 0;
  for (const [cx, cy, rx, ry] of blobs) layer.ellipse(cx, cy, rx * 0.9, ry * 0.9, dark);
  for (const [cx, cy, rx, ry] of blobs) {
    // Khối lá nằm hẳn ngoài tấm vẽ vẫn phải rút đủ số ngẫu nhiên, để hai mảnh cạnh nhau giống nhau.
    const count = Math.round(rx * ry * (opts.density ?? 0.42) * (fine ? 2.4 : 1));
    const leaves = Array.from({ length: count }, () => {
      const a = rng.range(0, Math.PI * 2), d = Math.sqrt(rng.next());
      return { x: cx + Math.cos(a) * d * rx, y: cy + Math.sin(a) * d * ry, nx: Math.cos(a) * d, ny: Math.sin(a) * d };
    }).sort((p, q) => q.y - p.y + (q.x - p.x) * 0.3);
    for (const leaf of leaves) {
      const light = 0.5 + (leaf.ny * 0.55 + leaf.nx * 0.25) + rng.range(-0.17, 0.17);
      const useAccent = opts.accent && rng.chance(opts.accentRate ?? 0);
      const r = useAccent && opts.accent ? opts.accent : ramp;
      const i = Math.max(0, Math.min(r.length - 1, Math.round(light * (r.length - 1))));
      const c = r[i] as Hex, lo = r[Math.min(r.length - 1, i + 1)] as Hex;
      if (fine) {
        // Lá nhỏ hình thoi, nghiêng ngẫu nhiên sang trái hoặc phải.
        const { x, y } = leaf, s = rng.chance(0.5) ? 0.5 : -0.5;
        for (const [dx, dy] of [[0, 0], [s, 0], [-s, 0], [0, -0.5], [s, -0.5], [s * 2, -0.5]] as const) layer.speck(x + dx, y + dy, c);
        for (const [dx, dy] of [[0, 0.5], [s, 0.5], [-s, 0.5], [-s * 2, 0], [0, 1], [-s, 1]] as const) layer.speck(x + dx, y + dy, lo);
        continue;
      }
      const [x, y] = [Math.round(leaf.x), Math.round(leaf.y)];
      layer.dot(x, y, c); layer.dot(x + 1, y, c); layer.dot(x, y - 1, c); layer.dot(x - 1, y, c);
      layer.dot(x + 1, y + 1, lo); layer.dot(x, y + 1, lo); layer.dot(x + 2, y, lo);
    }
  }
  layer.outline(opts.line ?? mixHex(dark, 0x201a18, 0.55));
  px.overlay(layer);
}
