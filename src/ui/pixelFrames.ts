/**
 * Khung pixel nét sắc cho bảng, nút, thẻ, ô nhập và chú thích.
 * Góc vát đúng 1 pixel, một đường sáng trên trái, một đường sẫm dưới phải, bóng cứng lệch xuống góc phải.
 * Mỗi khung là một ảnh 9 mảnh nhỏ do mã vẽ ra, CSS dùng qua `border-image: var(--fr-ten)`.
 */
interface FrameSpec {
  line: string;
  fill: string;
  /** Đường sáng trên trái và đường sẫm dưới phải; ô lõm xuống thì đảo hai màu này. */
  light: string;
  shade: string;
  /** Đường chỉ mảnh chạy bên trong. */
  inset?: string;
  /** Bóng cứng lệch bao nhiêu pixel. */
  shadow?: number;
  /** Góc bo tròn, mặt nút ngả sáng dần lên trên; không có thì góc vát 1 pixel. */
  soft?: 'lon' | 'nho';
}

/** Mỗi pixel vẽ bằng hai pixel màn hình. */
const SCALE = 2;
const LINE = '#8d6552', SOFT = '#b8937a';
const FRAMES: Record<string, FrameSpec> = {
  panel: { line: '#7d5544', fill: '#fff6e4', light: '#ffffff', shade: '#e2c79e', inset: '#efdcbc', shadow: 2 },
  card: { line: '#b08a6e', fill: '#fffcf3', light: '#ffffff', shade: '#ecd9b8' },
  'card-hover': { line: LINE, fill: '#fff8e2', light: '#ffffff', shade: '#efdcb8', shadow: 1 },
  'card-on': { line: '#c08a2e', fill: '#fff2c6', light: '#fffbe8', shade: '#f4d88c', shadow: 1 },
  'card-off': { line: '#c3b29c', fill: '#f0e6d3', light: '#f6eee0', shade: '#e4d6bd' },
  btn: { line: '#8a5f48', fill: '#fdeccb', light: '#fffaf0', shade: '#dcb985', shadow: 1 },
  'btn-hover': { line: '#8a5f48', fill: '#ffe3b0', light: '#fff6e0', shade: '#d9ae72', shadow: 1 },
  'btn-off': { line: '#bba892', fill: '#eadfca', light: '#f3ebdc', shade: '#d8c9ae' },
  primary: { line: '#2f4a6e', fill: '#47759f', light: '#8cbada', shade: '#345a80', shadow: 1 },
  'primary-hover': { line: '#2f4a6e', fill: '#3f6b95', light: '#9cc4e2', shade: '#2f5276', shadow: 1 },
  on: { line: '#3d6240', fill: '#4b7d4b', light: '#93c086', shade: '#3e6b40', shadow: 1 },
  gold: { line: '#a8742c', fill: '#ffd877', light: '#fff2c4', shade: '#efb649', shadow: 1 },
  danger: { line: '#83373a', fill: '#bf4a48', light: '#ec9a8f', shade: '#a23d3f', shadow: 1 },
  input: { line: LINE, fill: '#ffffff', light: '#efe3d0', shade: '#ffffff' },
  'input-bad': { line: '#c2453f', fill: '#fff6f3', light: '#f5d9d2', shade: '#fff6f3' },
  bar: { line: '#35615a', fill: '#457a6e', light: '#83b3a3', shade: '#39685f' },
  hud: { line: '#2f4d66', fill: '#456c8c', light: '#a3c8df', shade: '#365a78', shadow: 1, soft: 'nho' },
  'hud-hover': { line: '#2f4d66', fill: '#4c7697', light: '#bcdcee', shade: '#3d6484', shadow: 1, soft: 'nho' },
  'hud-on': { line: '#b07a34', fill: '#ffe3a3', light: '#fffdf0', shade: '#f3c263', shadow: 1, soft: 'nho' },
  badge: { line: '#93393f', fill: '#d9544f', light: '#ffb3a6', shade: '#b8434a', soft: 'nho' },
  tool: { line: '#2f4d66', fill: '#456c8c', light: '#a3c8df', shade: '#365a78', shadow: 1, soft: 'lon' },
  'tool-hover': { line: '#2f4d66', fill: '#4c7697', light: '#bcdcee', shade: '#3d6484', shadow: 1, soft: 'lon' },
  'tool-on': { line: '#b07a34', fill: '#ffe3a3', light: '#fffdf0', shade: '#f3c263', shadow: 1, soft: 'lon' },
  tip: { line: '#3a2b33', fill: '#594450', light: '#8a7180', shade: '#4a3843', shadow: 1 },
  notice: { line: '#c9983f', fill: '#fff1c9', light: '#fffbe9', shade: '#f5dc9d' },
  warn: { line: '#c96a5b', fill: '#fde0d6', light: '#fff2ec', shade: '#f4c3b3' },
  good: { line: '#7ba35f', fill: '#dcefc4', light: '#f0fae2', shade: '#c6dfa8' },
  bad: { line: '#cf8673', fill: '#fbd8cb', light: '#ffefe8', shade: '#f2beab' },
  calm: { line: '#7fa3bb', fill: '#dcebf4', light: '#f2f9fd', shade: '#c4dae8' },
  photo: { line: SOFT, fill: '#bfe0e8', light: '#dff1f5', shade: '#a9d0db' },
  track: { line: '#a98670', fill: '#f6ead2', light: '#d8c4a2', shade: '#fffaf0' },
};

type RGB = [number, number, number];
function rgba(hex: string): RGB {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
}

/** Góc bo: mỗi hàng tính từ mép thụt vào bao nhiêu pixel. */
const ROUND = { lon: [4, 2, 1, 1], nho: [2, 1] };
/** Khung mềm: viền chạy theo góc bo, mép trên sáng, mép dưới sẫm, mặt nút ngả màu từng nấc. */
function softPixels(spec: FrameSpec): ReturnType<typeof framePixels> {
  const big = spec.soft === 'lon', round = ROUND[spec.soft ?? 'nho'], pad = spec.shadow ?? 0, slice = pad + (big ? 7 : 4), size = slice * 2 + 2, body = size - pad * 2;
  const data = new Uint8ClampedArray(size * size * 4), line = rgba(spec.line), fill = rgba(spec.fill), light = rgba(spec.light), shade = rgba(spec.shade);
  const mix = (to: RGB, t: number): RGB => fill.map((v, i) => Math.round(v + ((to[i] as number) - v) * t)) as RGB;
  const inside = (x: number, y: number): boolean => { const dx = Math.min(x, body - 1 - x), dy = Math.min(y, body - 1 - y); return dx >= 0 && dy >= 0 && dx >= (round[dy] ?? 0); };
  const edge = (x: number, y: number): boolean => inside(x, y) && !(inside(x - 1, y) && inside(x + 1, y) && inside(x, y - 1) && inside(x, y + 1));
  const put = (x: number, y: number, c: RGB, alpha = 255) => data.set([...c, alpha], (y * size + x) * 4);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = i - pad, y = j - pad, low = body - 1 - y;
    if (inside(x, y)) put(i, j, edge(x, y) ? line : edge(x, y - 1) ? light : edge(x, y + 1) ? shade : y < (big ? 4 : 3) ? mix(light, 0.2) : y < (big ? 6 : 4) ? mix(light, 0.1) : low < 3 ? mix(shade, big ? 0.7 : 0.45) : low < 5 && big ? mix(shade, 0.35) : fill);
    else if (inside(x, y - pad)) put(i, j, [52, 48, 66], 84);
  }
  return { size, slice, pad, data };
}

/** Màu của từng pixel trong khung. */
export function framePixels(spec: FrameSpec): { size: number; slice: number; pad: number; data: Uint8ClampedArray<ArrayBuffer> } {
  if (spec.soft) return softPixels(spec);
  const pad = spec.shadow ?? 0, slice = pad + (spec.inset ? 4 : 2), size = slice * 2 + 2, body = size - pad * 2;
  const data = new Uint8ClampedArray(size * size * 4);
  const inside = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < body && y < body && !((x === 0 || x === body - 1) && (y === 0 || y === body - 1));
  const put = (x: number, y: number, [red, green, blue]: [number, number, number], alpha = 255) => data.set([red, green, blue, alpha], (y * size + x) * 4);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = i - pad, y = j - pad, on = (d: number): boolean => x === d || y === d, off = (d: number): boolean => x === body - 1 - d || y === body - 1 - d;
    if (inside(x, y)) put(i, j, rgba(on(0) || off(0) ? spec.line : off(1) ? spec.shade : on(1) ? spec.light : spec.inset && (on(3) || off(3)) ? spec.inset : spec.fill));
    else if (pad > 0 && inside(x - pad, y - pad)) put(i, j, [84, 58, 62], 92);
  }
  return { size, slice, pad, data };
}

function frameCss(spec: FrameSpec, hollow = false): string {
  const { size, slice, pad, data } = framePixels(spec);
  const small = document.createElement('canvas');
  small.width = small.height = size;
  small.getContext('2d')?.putImageData(new ImageData(data, size, size), 0, 0);
  // Phóng sẵn theo bội số nguyên để cạnh pixel luôn sắc.
  const k = SCALE, big = document.createElement('canvas');
  big.width = big.height = size * k;
  const ctx = big.getContext('2d');
  if (ctx) { ctx.imageSmoothingEnabled = false; ctx.drawImage(small, 0, 0, size * k, size * k); }
  return `url(${big.toDataURL()}) ${slice * k}${hollow ? '' : ' fill'} / ${slice * k}px / ${pad * k}px stretch`;
}

/** Hình tròn bậc thang cho nền sơ đồ quan hệ, dạng đa giác theo phần trăm. */
function steppedDisc(cells = 48): string {
  const half = cells / 2, row = (y: number): number => Math.round(Math.sqrt(half * half - (y + 0.5 - half) ** 2)), at = (x: number, y: number): string => `${((x / cells) * 100).toFixed(2)}% ${((y / cells) * 100).toFixed(2)}%`;
  const right: string[] = [], left: string[] = [];
  for (let y = 0; y < cells; y++) { const w = row(y); right.push(at(half + w, y), at(half + w, y + 1)); left.unshift(at(half - w, y + 1), at(half - w, y)); }
  return `polygon(${[...right, ...left].join()})`;
}

/** Vẽ mọi khung một lần lúc mở trang và gắn vào biến CSS `--fr-*`. */
export function installPixelFrames(): void {
  const { style } = document.documentElement;
  for (const [name, spec] of Object.entries(FRAMES)) style.setProperty(`--fr-${name}`, frameCss(spec));
  style.setProperty('--pixel-disc', steppedDisc());
  // Ô chọn để rỗng ruột vì nền còn phải chứa mũi tên.
  if (FRAMES.input) style.setProperty('--fr-select', frameCss(FRAMES.input, true));
}
