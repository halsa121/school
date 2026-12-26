import type { Camera } from '../camera';
import { easeOutCubic } from './easing';

/** Chữ bay lên từ một chỗ trong cảnh: thu chi, điểm vừa vào sổ, thi đua cộng trừ. */
export const LIFE = 1.15, RISE = 18, STAGGER = 0.22, ROW = 23;
const POOL = 32, SIZE = 20;
export type FloatTone = 'thu' | 'chi' | 'hoc' | 'tiem_nang' | 'hanh_phuc' | 'thien_cam' | 'uy_tin' | 'vi_pham';
/** Màu chữ và viền tối cùng tông; dấu đi kèm là đồng xu xoay hoặc hai chấm sao. */
export const TONES: Readonly<Record<FloatTone, { ink: string; edge: string; mark?: 'xu' | 'sao' }>> = {
  thu: { ink: '#fbe997', edge: '#5c3f17', mark: 'xu' }, chi: { ink: '#f26e57', edge: '#59121d', mark: 'xu' }, hoc: { ink: '#b8dceb', edge: '#1c3859', mark: 'sao' }, tiem_nang: { ink: '#fbe997', edge: '#5c3f17', mark: 'sao' },
  hanh_phuc: { ink: '#a9de9b', edge: '#24472d' }, thien_cam: { ink: '#fac3c8', edge: '#662734' }, uy_tin: { ink: '#fbe997', edge: '#5c3f17' }, vi_pham: { ink: '#f5978e', edge: '#5e2026' },
};
interface Float { live: boolean; text: string; tone: FloatTone; x: number; y: number; /** Đợi rồi mới bay, để mấy dòng cùng lúc không chồng lên nhau. */ wait: number; age: number; row: number }
/** Rõ nét 70% đầu rồi tắt theo ba bậc dứt khoát. */
export const fadeOf = (age: number): number => { const t = age / LIFE; return t < 0.7 ? 1 : t < 0.8 ? 0.65 : t < 1 ? 0.3 : 0; };

export class Floats {
  private readonly pool: Float[] = Array.from({ length: POOL }, () => ({ live: false, text: '', tone: 'hoc', x: 0, y: 0, wait: 0, age: 0, row: 0 }));
  add(text: string, tone: FloatTone, x: number, y: number): void {
    const free = this.pool.find((f) => !f.live);
    if (!free) return;
    // Hàng thấp nhất còn trống quanh chỗ này: mỗi dòng một độ cao riêng.
    const rows = this.pool.filter((f) => f.live && f.age < LIFE && Math.abs(f.x - x) < 70 && Math.abs(f.y - y) < 40).map((f) => f.row);
    let row = 0; while (rows.includes(row)) row++;
    Object.assign(free, { live: true, text, tone, x, y, wait: row * STAGGER, age: 0, row });
  }
  update(raw: number): void { for (const f of this.pool) if (f.live) { if (f.wait > 0) f.wait -= raw; else if ((f.age += raw) >= LIFE) f.live = false; } }
  get count(): number { let n = 0; for (const f of this.pool) if (f.live) n++; return n; }
  /** Những dòng đang hiện: độ cao so với chỗ xuất phát, để kiểm tra không dòng nào đè dòng nào. */
  lines(): { text: string; up: number }[] { return this.pool.filter((f) => f.live).map((f) => ({ text: f.text, up: easeOutCubic(f.age / 0.95) * RISE + f.row * ROW })); }

  private readonly images = new Map<string, HTMLCanvasElement>();
  /** Chữ được chốt về đúng ô pixel rồi viền tối quanh một điểm, vẽ một lần dùng lại nhiều lần. */
  private imageOf(text: string, tone: FloatTone): HTMLCanvasElement {
    const key = `${tone}|${text}`, found = this.images.get(key);
    if (found) return found;
    if (this.images.size > 120) this.images.clear();
    const raw = document.createElement('canvas'), pen = raw.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D, font = `400 ${SIZE}px VT323, monospace`;
    pen.font = font; raw.width = Math.ceil(pen.measureText(text).width) + 2; raw.height = SIZE + 8; pen.font = font; pen.fillStyle = TONES[tone].ink; pen.textBaseline = 'alphabetic'; pen.fillText(text, 1, SIZE);
    const image = pen.getImageData(0, 0, raw.width, raw.height);
    for (let i = 3; i < image.data.length; i += 4) image.data[i] = (image.data[i] ?? 0) > 105 ? 255 : 0;
    pen.putImageData(image, 0, 0);
    const out = document.createElement('canvas'); out.width = raw.width + 2; out.height = raw.height + 2;
    const ctx = out.getContext('2d') as CanvasRenderingContext2D;
    for (const [dx, dy] of [[0, 1], [2, 1], [1, 0], [1, 2], [0, 0], [2, 2], [2, 0], [0, 2]] as const) ctx.drawImage(raw, dx, dy);
    ctx.globalCompositeOperation = 'source-in'; ctx.fillStyle = TONES[tone].edge; ctx.fillRect(0, 0, out.width, out.height);
    ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(raw, 1, 1);
    this.images.set(key, out);
    return out;
  }
  /** Phông chữ vừa tải xong thì vẽ lại chữ. */
  forget(): void { this.images.clear(); }

  /** Đang có chữ bay hay không. */
  get busy(): boolean { return this.count > 0; }

  /** Vẽ theo điểm màn hình để chữ luôn đủ to; tọa độ chốt nguyên. */
  draw(ctx: CanvasRenderingContext2D, camera: Camera): void {
    if (camera.step === 0 || this.count === 0) return;
    const dpr = camera.pixelRatio;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.imageSmoothingEnabled = false;
    for (const f of this.pool) {
      if (!f.live || f.wait > 0) continue;
      const at = camera.worldToScreen(f.x, f.y), image = this.imageOf(f.text, f.tone), { ink, edge, mark } = TONES[f.tone], lead = mark === 'xu' ? 11 : 0;
      const x = Math.round(at.x - (image.width - lead) / 2), y = Math.round(at.y - SIZE - easeOutCubic(f.age / 0.95) * RISE - f.row * ROW);
      ctx.globalAlpha = fadeOf(f.age);
      ctx.drawImage(image, x, y);
      if (mark === 'xu') {
        // Đồng xu nhỏ xoay nhẹ: bốn khung, bề ngang 8 – 6 – 2 – 6.
        const wide = [8, 6, 2, 6][Math.floor(f.age * 9) % 4] ?? 8, cx = x - 6, cy = y + 9;
        ctx.fillStyle = '#5c3f17'; ctx.fillRect(cx - wide / 2 - 1, cy, wide + 2, 8); ctx.fillRect(cx - wide / 2, cy - 1, wide, 10);
        ctx.fillStyle = '#e5b742'; ctx.fillRect(cx - wide / 2, cy, wide, 8); ctx.fillStyle = '#fbe997'; ctx.fillRect(cx - wide / 2, cy, Math.max(2, wide - 4), 6);
      } else if (mark === 'sao') for (const [sx, sy, lag] of [[x - 5, y + 6, 0], [x + image.width + 4, y + 13, 1]] as const) {
        const r = Math.floor(f.age * 6 + lag) % 2 ? 3 : 1;
        ctx.fillStyle = edge; ctx.fillRect(sx - r - 1, sy - 1, r * 2 + 3, 3); ctx.fillRect(sx - 1, sy - r - 1, 3, r * 2 + 3);
        ctx.fillStyle = ink; ctx.fillRect(sx - r, sy, r * 2 + 1, 1); ctx.fillRect(sx, sy - r, 1, r * 2 + 1);
      }
    }
    ctx.restore();
  }
}
