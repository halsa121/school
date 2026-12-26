/**
 * Khung pixel bo góc mềm cho bảng, nút, thẻ, ô nhập và chú thích.
 * Mỗi khung là một ảnh 9 mảnh nhỏ do mã vẽ ra, CSS dùng qua `border-image: var(--fr-ten)`.
 */
interface FrameSpec {
  /** Số pixel màn hình cho một pixel vẽ. */
  scale: 2 | 3;
  radius: number;
  line: string;
  fill: string;
  /** Vệt sáng mép trên và vệt sẫm mép dưới. */
  light: string;
  shade: string;
  /** Độ dày vệt sẫm, tính bằng pixel vẽ. */
  lip?: number;
  /** Đường chỉ mảnh chạy bên trong. */
  inset?: string;
  shadow?: number;
  /** Nét sắc: góc chỉ vát đúng 1 pixel, viền sáng trên trái, sẫm dưới phải, bóng cứng lệch xuống góc phải. */
  crisp?: true;
}

const LINE = '#8d6552', SOFT = '#b8937a';
const FRAMES: Record<string, FrameSpec> = {
  panel: { scale: 3, radius: 5, line: LINE, fill: '#fff9ec', light: '#ffffff', shade: '#f0dcbb', lip: 2, inset: '#f3e3c6', shadow: 2 },
  card: { scale: 2, radius: 4, line: SOFT, fill: '#fffdf6', light: '#ffffff', shade: '#f3e4c9', lip: 1, shadow: 1 },
  'card-hover': { scale: 2, radius: 4, line: LINE, fill: '#fff8e2', light: '#ffffff', shade: '#efdcb8', lip: 1, shadow: 1 },
  'card-on': { scale: 2, radius: 4, line: '#c08a2e', fill: '#fff2c6', light: '#fffbe8', shade: '#f4d88c', lip: 2, shadow: 1 },
  'card-off': { scale: 2, radius: 4, line: '#c3b29c', fill: '#f0e6d3', light: '#f6eee0', shade: '#e4d6bd', lip: 1 },
  btn: { scale: 2, radius: 4, line: LINE, fill: '#fff3da', light: '#fffdf5', shade: '#ecd0a2', lip: 2, shadow: 1 },
  'btn-hover': { scale: 2, radius: 4, line: LINE, fill: '#ffeac0', light: '#fffaea', shade: '#e8c48a', lip: 2, shadow: 1 },
  'btn-off': { scale: 2, radius: 4, line: '#c3b29c', fill: '#ebe1ce', light: '#f1e9da', shade: '#dfd2ba', lip: 1 },
  primary: { scale: 2, radius: 4, line: '#38567c', fill: '#47759f', light: '#86b3d6', shade: '#3a628a', lip: 2, shadow: 1 },
  'primary-hover': { scale: 2, radius: 4, line: '#38567c', fill: '#3f6b95', light: '#9cc4e2', shade: '#345a80', lip: 2, shadow: 1 },
  on: { scale: 2, radius: 4, line: '#3d6240', fill: '#4b7d4b', light: '#93c086', shade: '#3e6b40', lip: 2, shadow: 1 },
  gold: { scale: 2, radius: 4, line: '#a8742c', fill: '#ffd877', light: '#fff2c4', shade: '#efb649', lip: 2, shadow: 1 },
  danger: { scale: 2, radius: 4, line: '#83373a', fill: '#bf4a48', light: '#ec9a8f', shade: '#a23d3f', lip: 2, shadow: 1 },
  input: { scale: 2, radius: 3, line: LINE, fill: '#ffffff', light: '#efe3d0', shade: '#ffffff' },
  'input-bad': { scale: 2, radius: 3, line: '#c2453f', fill: '#fff6f3', light: '#f5d9d2', shade: '#fff6f3' },
  bar: { scale: 2, radius: 5, line: '#35615a', fill: '#457a6e', light: '#83b3a3', shade: '#39685f', lip: 2 },
  hud: { scale: 2, radius: 4, line: '#2c4358', fill: '#3a5771', light: '#7899b2', shade: '#304a62', lip: 1, shadow: 1 },
  'hud-hover': { scale: 2, radius: 4, line: '#2c4358', fill: '#476883', light: '#8fb0c7', shade: '#3a5872', lip: 1, shadow: 1 },
  'hud-on': { scale: 2, radius: 4, line: '#a8742c', fill: '#ffe09a', light: '#fff6d6', shade: '#f0bd58', lip: 2, shadow: 1 },
  tip: { scale: 2, radius: 4, line: '#3a2b33', fill: '#594450', light: '#8a7180', shade: '#4a3843', lip: 1, shadow: 1 },
  notice: { scale: 2, radius: 4, line: '#c9983f', fill: '#fff1c9', light: '#fffbe9', shade: '#f5dc9d', lip: 1 },
  warn: { scale: 2, radius: 4, line: '#c96a5b', fill: '#fde0d6', light: '#fff2ec', shade: '#f4c3b3', lip: 1 },
  good: { scale: 2, radius: 3, line: '#7ba35f', fill: '#dcefc4', light: '#f0fae2', shade: '#c6dfa8', lip: 1 },
  bad: { scale: 2, radius: 3, line: '#cf8673', fill: '#fbd8cb', light: '#ffefe8', shade: '#f2beab', lip: 1 },
  calm: { scale: 2, radius: 3, line: '#7fa3bb', fill: '#dcebf4', light: '#f2f9fd', shade: '#c4dae8', lip: 1 },
  photo: { scale: 2, radius: 3, line: SOFT, fill: '#bfe0e8', light: '#dff1f5', shade: '#a9d0db', lip: 2 },
  track: { scale: 2, radius: 2, line: SOFT, fill: '#fffdf8', light: '#efe3d0', shade: '#fffdf8' },
  // Bộ khung nét sắc, đang dùng thử ở bảng thông tin phòng.
  'sac-panel': { scale: 2, radius: 1, line: '#7d5544', fill: '#fff6e4', light: '#ffffff', shade: '#e2c79e', inset: '#efdcbc', shadow: 2, crisp: true },
  'sac-btn': { scale: 2, radius: 1, line: '#8a5f48', fill: '#fdeccb', light: '#fffaf0', shade: '#dcb985', shadow: 1, crisp: true },
  'sac-btn-hover': { scale: 2, radius: 1, line: '#8a5f48', fill: '#ffe3b0', light: '#fff6e0', shade: '#d9ae72', shadow: 1, crisp: true },
  'sac-btn-off': { scale: 2, radius: 1, line: '#bba892', fill: '#eadfca', light: '#f3ebdc', shade: '#d8c9ae', crisp: true },
  'sac-primary': { scale: 2, radius: 1, line: '#2f4a6e', fill: '#47759f', light: '#8cbada', shade: '#345a80', shadow: 1, crisp: true },
  'sac-primary-hover': { scale: 2, radius: 1, line: '#2f4a6e', fill: '#3f6b95', light: '#9cc4e2', shade: '#2f5276', shadow: 1, crisp: true },
  'sac-card': { scale: 2, radius: 1, line: '#b08a6e', fill: '#fffcf3', light: '#ffffff', shade: '#ecd9b8', crisp: true },
  'sac-track': { scale: 2, radius: 1, line: '#a98670', fill: '#f6ead2', light: '#d8c4a2', shade: '#fffaf0', crisp: true },
};

function rgba(hex: string): [number, number, number] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
}

/** Màu của từng pixel trong khung; góc được bo theo đường tròn rồi làm mờ nhẹ một nấc cho mềm. */
export function framePixels(spec: FrameSpec): { size: number; slice: number; pad: number; data: Uint8ClampedArray<ArrayBuffer> } {
  const pad = spec.shadow ?? 0, lip = spec.lip ?? 0;
  const slice = spec.crisp ? pad + (spec.inset ? 4 : 2) : pad + spec.radius + Math.max(1, lip) + (spec.inset ? 1 : 0);
  const size = slice * 2 + 2, body = size - pad * 2, r = spec.radius;
  const data = new Uint8ClampedArray(size * size * 4);
  const inside = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= body || y >= body) return false;
    if (spec.crisp) return !((x === 0 || x === body - 1) && (y === 0 || y === body - 1));
    const dx = Math.max(r - x - 0.5, x + 0.5 - (body - r), 0), dy = Math.max(r - y - 0.5, y + 0.5 - (body - r), 0);
    return dx * dx + dy * dy <= (r - 0.05) ** 2;
  };
  const edge = (x: number, y: number) => !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
  const put = (x: number, y: number, [red, green, blue]: [number, number, number], alpha = 255) => data.set([red, green, blue, alpha], (y * size + x) * 4);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = i - pad, y = j - pad;
    if (spec.crisp && inside(x, y)) {
      const rim = x === 0 || y === 0 || x === body - 1 || y === body - 1, lit = x === 1 || y === 1, dim = x === body - 2 || y === body - 2, ring = spec.inset && (x === 3 || y === 3 || x === body - 4 || y === body - 4);
      put(i, j, rgba(rim ? spec.line : dim ? spec.shade : lit ? spec.light : ring ? spec.inset as string : spec.fill));
    } else if (spec.crisp) { if (pad > 0 && inside(x - pad, y - pad)) put(i, j, [84, 58, 62], 92); }
    else if (inside(x, y)) {
      if (edge(x, y)) { put(i, j, rgba(spec.line)); continue; }
      const top = edge(x, y - 1), low = Array.from({ length: lip }, (_, k) => k + 1).some((k) => !inside(x, y + k) || edge(x, y + k));
      const ring = spec.inset && !top && !low && (x === 2 || x === body - 3 || y === 2 || y === body - 3 - lip);
      put(i, j, rgba(top ? spec.light : low ? spec.shade : ring ? spec.inset as string : spec.fill));
    } else if (pad > 0 && inside(x, y - pad)) put(i, j, [84, 58, 62], 70);
  }
  return { size, slice, pad, data };
}

function frameCss(spec: FrameSpec, hollow = false): string {
  const { size, slice, pad, data } = framePixels(spec);
  const small = document.createElement('canvas');
  small.width = small.height = size;
  small.getContext('2d')?.putImageData(new ImageData(data, size, size), 0, 0);
  // Phóng sẵn theo bội số nguyên để cạnh pixel luôn sắc.
  const k = spec.scale, big = document.createElement('canvas');
  big.width = big.height = size * k;
  const ctx = big.getContext('2d');
  if (ctx) { ctx.imageSmoothingEnabled = false; ctx.drawImage(small, 0, 0, size * k, size * k); }
  return `url(${big.toDataURL()}) ${slice * k}${hollow ? '' : ' fill'} / ${slice * k}px / ${pad * k}px stretch`;
}

/** Vẽ mọi khung một lần lúc mở trang và gắn vào biến CSS `--fr-*`. */
export function installPixelFrames(): void {
  const { style } = document.documentElement;
  for (const [name, spec] of Object.entries(FRAMES)) style.setProperty(`--fr-${name}`, frameCss(spec));
  // Ô chọn để rỗng ruột vì nền còn phải chứa mũi tên.
  if (FRAMES.input) style.setProperty('--fr-select', frameCss(FRAMES.input, true));
}
