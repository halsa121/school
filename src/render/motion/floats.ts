import type { Camera } from '../camera';
import { alphaStep, easeOutCubic } from './easing';

/** Chữ bay lên từ một chỗ trong cảnh: điểm vừa vào sổ, thi đua cộng trừ. */
const LIFE = 1.7, RISE = 30, STAGGER = 0.16, MOST = 28;
export type FloatTone = 'tot' | 'xau' | 'tien';
const COLOR: Record<FloatTone, string> = { tot: '#2f7d46', xau: '#b8342b', tien: '#9a6412' };
interface Float { text: string; tone: FloatTone; x: number; y: number; /** Đợi rồi mới bay, để mấy số cùng lúc không chồng lên nhau. */ wait: number; age: number; row: number }

export class Floats {
  private items: Float[] = [];
  add(text: string, tone: FloatTone, x: number, y: number): void {
    if (this.items.length >= MOST) return;
    const near = this.items.filter((f) => f.age < 0.9 && Math.abs(f.x - x) < 46 && Math.abs(f.y - y) < 30);
    this.items.push({ text, tone, x, y, wait: near.length * STAGGER, age: 0, row: near.length % 4 });
  }
  update(raw: number): void {
    for (const f of this.items) if (f.wait > 0) f.wait -= raw; else f.age += raw;
    if (this.items.some((f) => f.age >= LIFE)) this.items = this.items.filter((f) => f.age < LIFE);
  }
  get count(): number { return this.items.length; }
  /** Vẽ theo điểm màn hình để chữ luôn đủ to; tọa độ chốt nguyên. */
  draw(ctx: CanvasRenderingContext2D, camera: Camera): void {
    if (this.items.length === 0 || camera.step === 0) return;
    const dpr = camera.pixelRatio;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = "400 20px VT323, monospace"; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'center';
    for (const f of this.items) {
      if (f.wait > 0) continue;
      const at = camera.worldToScreen(f.x, f.y), x = Math.round(at.x), y = Math.round(at.y - easeOutCubic(f.age / 0.9) * RISE - f.row * 17);
      ctx.globalAlpha = alphaStep(Math.min(1, (LIFE - f.age) / 0.5));
      ctx.fillStyle = '#fffaf0'; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]] as const) ctx.fillText(f.text, x + dx, y + dy);
      ctx.fillStyle = COLOR[f.tone]; ctx.fillText(f.text, x, y);
    }
    ctx.restore();
  }
}
