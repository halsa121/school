import { WORLD, worldTop, worldWidth } from '../engine/worldLayout';
import { clamp } from '../utils/format';

/** Bậc đầu lùi xa để nhìn trọn tòa nhà cao tầng, bậc thứ hai là khung nhìn mặc định. */
export const ZOOM_STEPS = [0.5, 1, 1.25, 1.75, 2.5, 3.5] as const;

/** Từ mép trái sân trường đến hết lán xe. */
const OVERVIEW_WIDTH = 1650;

/**
 * Camera của cảnh. `scale` là số pixel thiết bị cho 1 pixel nghệ thuật.
 * Mức mặc định thấy trọn sân trường và ba cột phòng đầu tiên; tỉ lệ gần số nguyên được làm tròn để pixel vuông vức tuyệt đối.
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
  fitWorld(top: number, width: number): void { this.top = top; this.width = width; }

  get scale(): number {
    const landscape = this.cssWidth > this.cssHeight;
    const fit = Math.min((this.cssHeight * this.dpr) / WORLD.height, (this.cssWidth * this.dpr) / (landscape ? OVERVIEW_WIDTH : 560));
    const raw = Math.max(0.5, fit) * (ZOOM_STEPS[this.step] ?? 1);
    const whole = Math.round(raw);
    return whole >= 1 && Math.abs(raw - whole) < 0.12 ? whole : raw;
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
    this.clampToWorld();
  }

  /** Đổi mức phóng và giữ nguyên điểm thế giới dưới con trỏ. */
  zoomBy(direction: 1 | -1, cssX = this.cssWidth / 2, cssY = this.cssHeight / 2): void {
    const next = clamp(this.step + direction, 0, ZOOM_STEPS.length - 1);
    if (next === this.step) return;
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
    const lowest = WORLD.height - this.viewHeight;
    this.x = freeX <= 0 ? freeX / 2 : clamp(this.x, 0, freeX);
    this.y = lowest <= this.top ? lowest : clamp(this.y, this.top, lowest);
  }
}
