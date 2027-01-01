import { WORLD, worldTop, worldWidth } from '../engine/worldLayout';
import { clamp } from '../utils/format';
import { easeInOutCubic } from './motion/easing';

/**
 * Năm bậc phóng, tính bằng số điểm màn hình cho một đơn vị cảnh. Hình vẽ ở mật độ 2 điểm mỗi đơn vị nên từ 2 trở lên chỉ dùng số chẵn:
 * điểm nào cũng to bằng nhau, không phải kéo giãn hay làm mịn. Bậc đầu lùi xa để nhìn trọn tòa nhà cao tầng, bậc thứ hai là khung nhìn mặc định.
 */
const ZOOMS = { 1: [0.5, 1, 2, 4, 6], 2: [1, 2, 4, 6, 8], 4: [2, 4, 6, 8, 10] } as const;
export const ZOOM_LEVELS = 5;

/** Từ mép trái sân trường đến hết lán xe. */
const OVERVIEW_WIDTH = 1650;

/**
 * Camera của cảnh. `scale` là số pixel thiết bị cho 1 pixel nghệ thuật.
 * Mức mặc định thấy gần trọn sân trường và các cột phòng đầu tiên.
 */
export class Camera {
  step = 1;
  private top = 0;
  private width = 2400;
  x = 0;
  y = 0;
  private cssWidth = 1;
  private cssHeight = 1;
  private dpr = 1;

  /** Trớn còn lại sau khi thả tay, tính bằng đơn vị cảnh mỗi giây. */
  /** Cảnh còn vẽ thêm bao nhiêu dưới mép chung, để hàng nút không che mặt đường. */
  private below = 0;
  private vx = 0;
  private vy = 0;
  private glide: { x0: number; y0: number; x1: number; y1: number; age: number; seconds: number } | null = null;

  resize(cssWidth: number, cssHeight: number, dpr: number): void {
    const center = this.x + this.viewWidth / 2, bottom = this.y + this.viewHeight;
    this.cssWidth = Math.max(1, cssWidth);
    this.cssHeight = Math.max(1, cssHeight);
    this.dpr = dpr;
    this.x = center - this.viewWidth / 2;
    this.y = bottom - this.viewHeight;
    this.clampToWorld();
  }

  /** Khuôn viên lớn dần khi xây thêm tầng và mở rộng. */
  fitGrounds(grounds: { floors: number; columns: number; stairs?: number }): void {
    this.top = worldTop(grounds);
    this.width = worldWidth(grounds);
  }

  /** Cảnh khác không theo khung nhà của trường: tự cho mép trên và bề ngang. */
  fitWorld(top: number, width: number, below = 0): void { this.top = top; this.width = width; this.below = below; }

  get scale(): number {
    const landscape = this.cssWidth > this.cssHeight;
    const fit = Math.min((this.cssHeight * this.dpr) / WORLD.height, (this.cssWidth * this.dpr) / (landscape ? OVERVIEW_WIDTH : 560));
    return ZOOMS[fit < 1.5 ? 1 : fit < 3.2 ? 2 : 4][this.step] ?? 1;
  }
  get pixelRatio(): number {
    return this.dpr;
  }
  get viewWidth(): number {
    return (this.cssWidth * this.dpr) / this.scale;
  }
  get viewHeight(): number {
    return (this.cssHeight * this.dpr) / this.scale;
  }

  screenToWorld(cssX: number, cssY: number): { x: number; y: number } {
    return { x: this.x + (cssX * this.dpr) / this.scale, y: this.y + (cssY * this.dpr) / this.scale };
  }
  worldToScreen(worldX: number, worldY: number): { x: number; y: number } {
    return { x: ((worldX - this.x) * this.scale) / this.dpr, y: ((worldY - this.y) * this.scale) / this.dpr };
  }

  panByScreen(dxCss: number, dyCss: number): void {
    this.x -= (dxCss * this.dpr) / this.scale;
    this.y -= (dyCss * this.dpr) / this.scale;
    this.glide = null;
    this.clampToWorld();
  }
  /** Thả tay lúc đang kéo nhanh: cảnh trôi thêm một đoạn rồi hãm êm. Tốc độ tính bằng điểm màn hình mỗi giây. */
  fling(vxCss: number, vyCss: number): void {
    const k = this.dpr / this.scale, most = 2600;
    this.vx = -clamp(vxCss, -most, most) * k; this.vy = -clamp(vyCss, -most, most) * k;
  }
  halt(): void { this.vx = 0; this.vy = 0; this.glide = null; }
  /** Lướt tới một chỗ trong chừng 0,4 giây rồi dừng đúng tọa độ nguyên. */
  glideTo(worldX: number, worldY: number, seconds = 0.4): void {
    const { x, y } = this;
    this.centerOn(worldX, worldY);
    const x1 = Math.round(this.x), y1 = Math.round(this.y);
    this.x = x; this.y = y; this.vx = 0; this.vy = 0;
    this.glide = { x0: x, y0: y, x1, y1, age: 0, seconds };
  }
  /** Đẩy khung nhìn một bước bằng phím, có lướt chứ không nhảy. */
  nudge(dxCss: number, dyCss: number): void {
    const to = this.glide ? { x: this.glide.x1, y: this.glide.y1 } : { x: this.x, y: this.y }, k = this.dpr / this.scale;
    this.glideTo(to.x + this.viewWidth / 2 - dxCss * k, to.y + this.viewHeight / 2 - dyCss * k, 0.22);
  }
  get moving(): boolean { return this.glide !== null || this.vx !== 0 || this.vy !== 0; }
  /** Gọi mỗi khung hình với số giây thật vừa trôi. */
  update(raw: number): void {
    const g = this.glide;
    if (g) {
      g.age += raw;
      const t = easeInOutCubic(g.age / g.seconds);
      this.x = g.x0 + (g.x1 - g.x0) * t; this.y = g.y0 + (g.y1 - g.y0) * t;
      if (g.age >= g.seconds) this.glide = null;
      this.clampToWorld();
    } else if (this.vx !== 0 || this.vy !== 0) {
      this.x += this.vx * raw; this.y += this.vy * raw;
      const keep = Math.exp(-raw * 6.5);
      this.vx *= keep; this.vy *= keep;
      if (Math.hypot(this.vx, this.vy) < 8) { this.vx = 0; this.vy = 0; this.x = Math.round(this.x); this.y = Math.round(this.y); }
      this.clampToWorld();
    }
  }

  /** Đổi mức phóng và giữ nguyên điểm thế giới dưới con trỏ. */
  zoomBy(direction: 1 | -1, cssX = this.cssWidth / 2, cssY = this.cssHeight / 2): void {
    const next = clamp(this.step + direction, 0, ZOOM_LEVELS - 1);
    if (next === this.step) return;
    this.halt();
    const before = this.screenToWorld(cssX, cssY);
    this.step = next;
    this.x = before.x - (cssX * this.dpr) / this.scale;
    this.y = before.y - (cssY * this.dpr) / this.scale;
    this.clampToWorld();
  }

  centerOn(worldX: number, worldY: number): void {
    this.x = worldX - this.viewWidth / 2;
    this.y = worldY - this.viewHeight / 2;
    this.clampToWorld();
  }

  clampToWorld(): void {
    const freeX = this.width - this.viewWidth;
    const lowest = WORLD.height + this.below - this.viewHeight;
    this.x = freeX <= 0 ? freeX / 2 : clamp(this.x, 0, freeX);
    this.y = lowest <= this.top ? lowest : clamp(this.y, this.top, lowest);
  }
}
