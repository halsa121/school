import type { Camera } from './camera';
import type { SignText } from './signs';

type Ctx = CanvasRenderingContext2D;
export interface SceneCanvases { sky: HTMLCanvasElement; world: HTMLCanvasElement; top: HTMLCanvasElement }
/** Trời trôi rất chậm nên chỉ vẽ lại chừng này lần mỗi giây; đang kéo cảnh lên xuống thì dày hơn. */
const SKY_RATE = 12, SKY_PAN_RATE = 30;

/**
 * Cảnh gồm ba lớp chồng nhau: trời, cảnh trường, rồi chữ và lời thoại.
 * Trình duyệt tự ghép và phóng các lớp, nên mỗi khung hình không phải chép cả màn hình qua lại.
 */
export class Layers {
  readonly top: Ctx;
  private readonly sky: Ctx;
  private readonly world: Ctx;
  private skyAt = -1;
  private skyKey = '';
  private skyRow = NaN;
  private placed = '';

  constructor(readonly canvases: SceneCanvases) {
    const of = (canvas: HTMLCanvasElement, alpha: boolean): Ctx => canvas.getContext('2d', { alpha }) as Ctx;
    this.top = of(canvases.top, true); this.world = of(canvases.world, true); this.sky = of(canvases.sky, false);
  }

  /** Lớp trên cùng khớp đúng điểm màn hình để chữ sắc nét. Đặt lại kích thước là xóa trắng, nên chỉ làm khi thật sự đổi cỡ. */
  resize(cssWidth: number, cssHeight: number, dpr: number): void {
    fitTo(this.canvases.top, Math.max(1, Math.round(cssWidth * dpr)), Math.max(1, Math.round(cssHeight * dpr)));
    this.spoil();
  }

  /** Mở lớp cảnh cho một khung hình mới: đã xóa sạch, tọa độ tính theo đơn vị cảnh. */
  open(camX: number, camY: number, w: number, h: number, k: number): Ctx {
    const ctx = this.world;
    fitTo(this.canvases.world, w * k, h * k);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, w * k, h * k);
    ctx.setTransform(k, 0, 0, k, -camX * k, -camY * k);
    return ctx;
  }

  /** Lớp cảnh đang vẽ dở của khung hình này. */
  get scene(): Ctx { return this.world; }

  /** Vẽ lớp trời nếu tới lượt. `lively` là lúc trời đang chớp, phải vẽ đủ mọi khung hình. */
  paintSky(camY: number, w: number, h: number, k: number, lively: boolean, paint: (ctx: Ctx) => void): void {
    const now = performance.now() / 1000, key = `${w}|${h}|${k}`, gap = now - this.skyAt;
    if (!lively && key === this.skyKey && gap < 1 / SKY_RATE && (camY === this.skyRow || gap < 1 / SKY_PAN_RATE)) return;
    this.skyAt = now; this.skyKey = key; this.skyRow = camY;
    const ctx = this.sky;
    fitTo(this.canvases.sky, w * k, h * k);
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = false;
    paint(ctx);
  }

  /** Đặt trời và cảnh vào đúng điểm màn hình. Tỉ lệ luôn là số nguyên lần mật độ hình nên phóng thẳng, không làm mịn. */
  place(camera: Camera, camX: number, camY: number, k: number): void {
    const { scale, pixelRatio } = camera, zoom = scale / k / pixelRatio;
    const move = `translate(${Math.round((camX - camera.x) * scale) / pixelRatio}px, ${Math.round((camY - camera.y) * scale) / pixelRatio}px) scale(${zoom})`;
    if (move !== this.placed) { this.placed = move; this.canvases.world.style.transform = move; this.canvases.sky.style.transform = move; }
  }

  private topKey = '';
  /** Lớp chữ có gì đổi thì xóa sạch để viết lại; biển hiệu đứng yên thì giữ nguyên hình cũ. */
  topDue(signs: readonly SignText[], view: string, lively: boolean): boolean {
    let key = view;
    for (const s of signs) key += `|${s.text},${s.cx},${s.base},${s.size},${s.color}`;
    const due = lively || key !== this.topKey;
    this.topKey = lively ? '' : key;
    if (!due) return false;
    const { canvas } = this.top;
    this.top.setTransform(1, 0, 0, 1, 0, 0);
    this.top.clearRect(0, 0, canvas.width, canvas.height);
    return true;
  }
  /** Có hình khác vừa đè lên lớp chữ (màn chuyển khu, đổi cỡ): lần sau phải viết lại. */
  spoil(): void { this.topKey = ''; }
}
const fitTo = (canvas: HTMLCanvasElement, w: number, h: number): void => { if (canvas.width !== w) canvas.width = w; if (canvas.height !== h) canvas.height = h; };
