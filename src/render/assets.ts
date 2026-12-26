import { CHAR_H, CHAR_W, FOOT_Y, MID_X, paintCharacter, type Costume, type Pose } from '../art/character';
import { INK } from '../art/ramps';
import { crisp } from '../art/crisp';
import { Px, densityOf, markDensity, smoothDouble, type Pt } from '../art/px';
import type { Bubble } from '../engine/actors';
import type { Appearance, FaceExpression } from '../types';

/**
 * Kho hình của game. Mặc định mọi hình được vẽ bằng mã trong `src/art`;
 * nếu `public/sprites/manifest.json` có sheet Aseprite chứa khung cùng tên thì dùng khung đó thay thế.
 */
const overrides = new Map<string, HTMLCanvasElement>();
const cache = new Map<string, HTMLCanvasElement>();
const measured = new WeakSet<HTMLCanvasElement>();
export const assetState = { version: 0 };

export function asset(name: string, paint: () => Px): HTMLCanvasElement {
  const own = overrides.get(name);
  if (own) {
    // Hình thay thế có thể vẽ ở lưới thường hoặc lưới mịn: so bề ngang với hình gốc để biết mật độ.
    if (!measured.has(own)) { measured.add(own); markDensity(own, Math.max(1, Math.round(own.width / paint().w))); }
    return own;
  }
  const found = cache.get(name);
  if (found) return found;
  const canvas = paint().toCanvas();
  cache.set(name, canvas);
  return canvas;
}

interface AseFrame {
  filename?: string;
  frame: { x: number; y: number; w: number; h: number };
}

/** Đọc Aseprite JSON (Hash hoặc Array). Sheet lỗi bị bỏ qua, không làm hỏng game. */
export async function loadSpriteOverrides(url = 'sprites/manifest.json'): Promise<string[]> {
  const problems: string[] = [];
  try {
    const manifest = (await (await fetch(url)).json()) as { sheets?: { image: string; json: string }[] };
    for (const sheet of manifest.sheets ?? []) {
      try {
        const base = url.replace(/[^/]*$/, '');
        const data = (await (await fetch(base + sheet.json)).json()) as { frames: Record<string, AseFrame> | AseFrame[] };
        const image = new Image();
        image.src = base + sheet.image;
        await image.decode();
        const frames: [string, AseFrame][] = Array.isArray(data.frames) ? data.frames.map((f) => [f.filename ?? '', f]) : Object.entries(data.frames);
        for (const [name, f] of frames) {
          const canvas = document.createElement('canvas');
          canvas.width = f.frame.w;
          canvas.height = f.frame.h;
          canvas.getContext('2d')?.drawImage(image, f.frame.x, f.frame.y, f.frame.w, f.frame.h, 0, 0, f.frame.w, f.frame.h);
          overrides.set(name.replace(/\.(ase|aseprite|png)$/, ''), canvas);
        }
      } catch {
        problems.push(sheet.image);
      }
    }
  } catch {
    return problems;
  }
  if (overrides.size > 0) assetState.version++;
  return problems;
}

// ---------------------------------------------------------------------------
// Nhân vật
// ---------------------------------------------------------------------------

export { CHAR_H, CHAR_W, FOOT_Y, MID_X };
let characters = new Map<string, HTMLCanvasElement>();
const lookKeys = new WeakMap<Appearance, string>();

function lookKey(a: Appearance): string {
  let key = lookKeys.get(a);
  if (!key) lookKeys.set(a, (key = [a.gender, a.hairStyle, a.fringe, a.hairColor, a.skin, a.outfit, a.outfitColor, ...a.accessories, a.uniform ? JSON.stringify(a.uniform) : '', a.bag ? `${a.bag.code}${a.bag.worn ? 'd' : 'c'}` : '', a.gear?.join('') ?? ''].join('.')));
  return key;
}

/** Hai thế hệ kho hình: đầy thì bỏ thế hệ cũ, hình đang dùng tự được giữ lại. */
let older = new Map<string, HTMLCanvasElement>();
const GENERATION = 4000;
/** Thời gian còn được vẽ hình mới trong khung này; hết thì dùng tạm hình cũ, khung sau vẽ tiếp. */
let budget = Infinity;
/** Mật độ điểm ảnh của nhân vật: 2 khi cảnh đang phóng to, để nét người mịn ngang với cảnh. */
let detail = 1;
export const setCharacterDetail = (k: number): void => { detail = k; };
export const setPaintBudget = (milliseconds: number): void => { budget = milliseconds; };

/** `null` khi đã hết thời gian vẽ của khung hình này. */
export function readySprite(look: Appearance, costume: Costume, expression: FaceExpression, pose: Pose, frame: number): HTMLCanvasElement | null {
  const key = `${lookKey(look)}|${costume}|${expression}|${pose}|${frame}|${detail}`;
  let sprite = characters.get(key);
  if (sprite) return sprite;
  sprite = older.get(key);
  if (!sprite) {
    if (budget <= 0) return null;
    const start = performance.now();
    const drawn = paintCharacter(look, costume, expression, pose, frame);
    sprite = (detail > 1 ? smoothDouble(drawn) : drawn).toCanvas();
    budget -= performance.now() - start;
  }
  if (characters.size >= GENERATION) { older = characters; characters = new Map(); }
  characters.set(key, sprite);
  return sprite;
}
export function characterSprite(look: Appearance, costume: Costume, expression: FaceExpression, pose: Pose, frame: number): HTMLCanvasElement {
  const kept = budget;
  budget = Infinity;
  const sprite = readySprite(look, costume, expression, pose, frame) as HTMLCanvasElement;
  budget = kept;
  return sprite;
}
/** Ảnh chân dung trong bảng luôn dùng lưới gốc, không theo mức phóng của cảnh. */
export function portraitSprite(look: Appearance, costume: Costume, expression: FaceExpression, pose: Pose, frame: number): HTMLCanvasElement {
  const kept = detail;
  detail = 1;
  const sprite = characterSprite(look, costume, expression, pose, frame);
  detail = kept;
  return sprite;
}

const outlines = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
/** Viền sáng 1px quanh nhân vật đang được trỏ hoặc chọn. */
export function outlineOf(sprite: HTMLCanvasElement): HTMLCanvasElement {
  let out = outlines.get(sprite);
  if (!out) {
    const k = densityOf(sprite);
    out = markDensity(document.createElement('canvas'), k);
    out.width = sprite.width + 4 * k;
    out.height = sprite.height + 4 * k;
    const ctx = out.getContext('2d') as CanvasRenderingContext2D;
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, 1], [1, -1], [-1, 1]] as const) ctx.drawImage(sprite, (2 + dx) * k, (2 + dy) * k);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = '#ffe58a';
    ctx.fillRect(0, 0, out.width, out.height);
    outlines.set(sprite, out);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Chữ pixel & bong bóng cảm xúc
// ---------------------------------------------------------------------------

const texts = new Map<string, HTMLCanvasElement>();
/** Chữ không khử răng cưa: vẽ bằng font hệ thống rồi cắt ngưỡng alpha về đúng ô pixel. */
export function pixelText(text: string, size: number, color: string): HTMLCanvasElement {
  const key = `${text}|${size}|${color}`;
  let out = texts.get(key);
  if (out) return out;
  out = document.createElement('canvas');
  const ctx = out.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
  const font = `400 ${size}px VT323, monospace`;
  ctx.font = font;
  out.width = Math.max(1, Math.ceil(ctx.measureText(text).width) + 2);
  out.height = Math.ceil(size * 1.6);
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, 1, Math.round(size * 1.25));
  const image = ctx.getImageData(0, 0, out.width, out.height);
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)) as [number, number, number];
  for (let i = 0; i < image.data.length; i += 4) {
    const on = (image.data[i + 3] ?? 0) > 105;
    image.data.set(on ? [r, g, b, 255] : [0, 0, 0, 0], i);
  }
  ctx.putImageData(image, 0, 0);
  texts.set(key, out);
  return out;
}
export const clearTextCache = (): void => texts.clear();

export function bubbleSprite(kind: Bubble['kind']): HTMLCanvasElement {
  return asset(`bong_bong/${kind}`, () => {
    const px = new Px(32, 30);
    px.part(INK, (p) => { p.rect(3, 1, 26, 21, 0xffffff); p.rect(1, 3, 30, 17, 0xffffff); p.poly([[11, 21], [18, 21], [12, 28]], 0xffffff); });
    px.rect(3, 19, 26, 2, 0xdce2e9);
    const heart: Pt[] = [[16, 18], [8, 10], [8, 7], [11, 5], [16, 8], [21, 5], [24, 7], [24, 10]];
    switch (kind) {
      case 'tim': px.poly(heart, 0xe63946, 0x8a1c26); px.rect(11, 7, 2, 2, 0xffb3ba); break;
      case 'but': px.line(9, 17, 21, 6, 0x8a5a1c, 5); px.line(10, 16, 21, 6, 0xf5b93a, 3); px.rect(20, 4, 4, 4, 0xe78c9d); px.poly([[7, 19], [8, 15], [11, 18]], INK); break;
      case 'banh_mi': px.ellipse(16, 11, 10, 5, (_, y) => (y < 11 ? 0xf0b45c : 0xd38c4b), 0x7d4a22); for (const x of [11, 16, 21]) px.line(x - 1, 8, x + 1, 12, 0xffe0a0); break;
      case 'not_nhac': px.rect(13, 5, 2, 11, 0x7d5f9c); px.rect(21, 4, 2, 10, 0x7d5f9c); px.rect(13, 4, 10, 3, 0x7d5f9c); px.ellipse(12, 16, 3, 2, 0x7d5f9c); px.ellipse(20, 14, 3, 2, 0x7d5f9c); break;
      case 'ngu': for (const [x, y, w] of [[8, 11, 6], [15, 7, 6], [22, 4, 5]] as const) { px.rect(x, y, w, 1, 0x4077ab); px.line(x + w - 1, y, x, y + w - 1, 0x4077ab); px.rect(x, y + w - 1, w, 1, 0x4077ab); } break;
      case 'cham_than': px.rect(14, 4, 4, 9, 0x4077ab); px.rect(14, 15, 4, 3, 0x4077ab); break;
      case 'hoi': px.path([[12, 7], [14, 5], [18, 5], [20, 7], [20, 9], [16, 12]], 0xdca02d, 3); px.rect(15, 16, 3, 3, 0xdca02d); break;
      case 'buc': for (const [x, y] of [[12, 7], [20, 7], [12, 15], [20, 15]] as const) { const sx = x < 16 ? 1 : -1, sy = y < 11 ? 1 : -1; px.path([[x, y + sy * 2], [x + sx * 2, y + sy * 2], [x + sx * 2, y]], 0xdc4a3a, 2); } break;
    }
    return crisp(px);
  });
}

/** Bề ngang, bề cao của hình tính theo đơn vị cảnh, bất kể mật độ điểm ảnh. */
export const widthOf = (image: HTMLCanvasElement): number => image.width / densityOf(image);
export const heightOf = (image: HTMLCanvasElement): number => image.height / densityOf(image);
export const stamp = (ctx: CanvasRenderingContext2D, image: HTMLCanvasElement, x: number, y: number): void => ctx.drawImage(fitted(image), x, y, widthOf(image), heightOf(image));

/** Cảnh đang xem ở cỡ gốc: hình mật độ cao được thay bằng bản rút gọn để không phải làm mịn khi thu nhỏ. */
let coarse = false;
export const setCoarse = (on: boolean): void => { coarse = on; };
/** Ghép sẵn một tấm hình thì luôn dùng bản đủ nét, bất kể đang xem ở mức phóng nào. */
export function inFullDetail<T>(run: () => T): T { const before = coarse; coarse = false; try { return run(); } finally { coarse = before; } }
const halves = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
/** Bản rút gọn một nửa, giữ nguyên nét mảnh. */
export function halfOf(image: HTMLCanvasElement): HTMLCanvasElement {
  let half = halves.get(image);
  if (!half) halves.set(image, (half = halved(image)));
  return half;
}
/** Bản dùng để dán ở mức phóng hiện tại. */
export const fitted = (image: HTMLCanvasElement): HTMLCanvasElement => (coarse && densityOf(image) === 2 ? halfOf(image) : image);
/** Rút 2×2 điểm thành một: màu chiếm đa số thì giữ, còn lại chọn điểm nổi nhất so với vùng 4×4 quanh nó, để nét mảnh dù sáng hay tối đều không đứt quãng. */
function halved(image: HTMLCanvasElement): HTMLCanvasElement {
  const W = image.width, w = Math.max(1, W >> 1), h = Math.max(1, image.height >> 1), out = document.createElement('canvas');
  out.width = w; out.height = h;
  const ctx = out.getContext('2d'), from = image.getContext('2d')?.getImageData(0, 0, W, image.height);
  if (!ctx || !from) return image;
  const source = new Uint32Array(from.data.buffer), to = ctx.createImageData(w, h), data = new Uint32Array(to.data.buffer), H = image.height;
  const alike = (p: number, q: number) => p === q || (p >>> 24 === q >>> 24 && Math.abs((p & 255) - (q & 255)) + Math.abs(((p >> 8) & 255) - ((q >> 8) & 255)) + Math.abs(((p >> 16) & 255) - ((q >> 16) & 255)) < 40);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * 2 * W + x * 2, four = [source[i] ?? 0, source[i + 1] ?? 0, source[i + W] ?? 0, source[i + W + 1] ?? 0];
    let best = 0, votes = 0;
    for (const v of four) {
      let n = 0;
      for (const q of four) if (alike(q, v)) n += 1;
      if (n > votes) { best = v; votes = n; }
    }
    if (votes < 3) {
      let r = 0, g = 0, b = 0, n = 0;
      for (let j = Math.max(0, y * 2 - 1); j < Math.min(H, y * 2 + 3); j++) for (let c = Math.max(0, x * 2 - 1); c < Math.min(W, x * 2 + 3); c++) {
        const v = source[j * W + c] as number;
        if (v >>> 24) { r += v & 255; g += (v >> 8) & 255; b += (v >> 16) & 255; n++; }
      }
      let far = -1;
      for (const v of four) if (v >>> 24) {
        const away = Math.abs((v & 255) * n - r) * 3 + Math.abs(((v >> 8) & 255) * n - g) * 6 + Math.abs(((v >> 16) & 255) * n - b);
        if (away > far) { best = v; far = away; }
      }
    }
    data[y * w + x] = best;
  }
  ctx.putImageData(to, 0, 0);
  return out;
}

/**
 * Dán hình đứng trên mặt đất và ngả theo gió: chân đứng yên, càng lên cao càng xô ngang. Mỗi dải hàng dịch trọn từng điểm ảnh nên nét không nhòe.
 * `shift(cao)` nhận độ cao 0 (gốc) – 1 (ngọn), trả về độ dịch tính theo đơn vị cảnh.
 */
export function stampSwaying(ctx: CanvasRenderingContext2D, image: HTMLCanvasElement, x: number, y: number, shift: (height: number) => number): void {
  const picture = fitted(image), h = heightOf(image), w = widthOf(image), k = picture.width / w, unit = 1 / k, rows = Math.max(2, Math.round(4 * k / 2));
  let from = 0, held = NaN;
  const flush = (to: number): void => { if (to > from) ctx.drawImage(picture, 0, from, picture.width, to - from, x + held, y + from / k, w, (to - from) / k); };
  for (let row = 0; row < picture.height; row += rows) {
    const dx = Math.round(shift(1 - row / k / h) / unit) * unit;
    if (dx !== held) { flush(row); from = row; held = dx; }
  }
  flush(picture.height);
}

const lying = new WeakMap<HTMLCanvasElement, Map<number, HTMLCanvasElement>>();
/** Hình người nằm: đổi hàng thành cột đúng từng điểm ảnh, làm một lần rồi giữ. `turn` 1: đầu quay sang phải khi xoay xuôi kim đồng hồ, -1: ngược lại. */
export function lyingOf(sprite: HTMLCanvasElement, turn: 1 | -1): HTMLCanvasElement {
  const both = lying.get(sprite) ?? new Map<number, HTMLCanvasElement>();
  lying.set(sprite, both);
  let out = both.get(turn);
  if (!out) {
    out = markDensity(document.createElement('canvas'), densityOf(sprite));
    out.width = sprite.height; out.height = sprite.width;
    const ctx = out.getContext('2d') as CanvasRenderingContext2D;
    ctx.imageSmoothingEnabled = false;
    ctx.setTransform(0, turn, -turn, 0, turn > 0 ? out.width : 0, turn > 0 ? 0 : out.height);
    ctx.drawImage(sprite, 0, 0);
    both.set(turn, out);
  }
  return out;
}
