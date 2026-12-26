import { mix, skyAt, type RGB, type SkyState } from '../skyLighting';
import { easeInOutQuad, follow } from './easing';

/** Bầu trời trôi về màu mới trong chừng 2 giây, dù đồng hồ vừa nhảy qua cả đêm. */
const TAU = 0.6;
/** Bản xem thử: chiều tối rồi sáng lại, cho thấy đèn bật từng cụm. */
const DEMO_SECONDS = 16;

export class Daylight {
  private sky: SkyState | null = null;
  private grey = 0;
  private demo = -1;
  /** 0–1: mặt trời, mặt trăng mờ đi rồi hiện ở chỗ mới khi giờ nhảy xa. */
  orb = 1;
  private shown = 0;

  /** Chạy thử một vòng ngày – đêm nhanh; giờ thật của trường không đổi. */
  playDemo(): void { this.demo = 0; }
  /** Giữ nguyên một giờ trong ngày để ngắm cảnh; `null` là theo giờ thật. */
  held: number | null = null;
  get demoing(): boolean { return this.demo >= 0; }

  /** Giờ dùng để tô trời và bật đèn. */
  minute(real: number): number {
    if (this.demo < 0) return this.held ?? real;
    const t = this.demo / DEMO_SECONDS, day = 15.6 * 60, dark = 20.2 * 60;
    return t < 0.45 ? day + (dark - day) * easeInOutQuad(t / 0.45) : t < 0.65 ? dark : dark - (dark - day) * easeInOutQuad((t - 0.65) / 0.35);
  }
  update(raw: number, minute: number, grey: number): void {
    if (this.demo >= 0 && (this.demo += raw) > DEMO_SECONDS) this.demo = -1;
    const at = this.minute(minute), to = skyAt(at), jump = Math.abs(at - this.shown);
    this.shown = at;
    if (jump > 45 && jump < 1395) this.orb = 0;
    this.orb = Math.min(1, this.orb + raw / 1.6);
    if (!this.sky) { this.sky = to; this.grey = grey; this.orb = 1; return; }
    const from = this.sky, k = 1 - follow(1, 0, raw, TAU), blend = (a: RGB, b: RGB): RGB => mix(a, b, k);
    this.sky = { top: blend(from.top, to.top), middle: blend(from.middle, to.middle), bottom: blend(from.bottom, to.bottom), tint: blend(from.tint, to.tint), night: from.night + (to.night - from.night) * k };
    this.grey = follow(this.grey, grey, raw, TAU);
  }
  get now(): SkyState { return this.sky ?? skyAt(this.shown); }
  get cloud(): number { return this.grey; }
}
