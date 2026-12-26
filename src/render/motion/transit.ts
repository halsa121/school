import type { Beat } from './clock';
import { clamp01, easeInOutQuad, easeOutCubic, follow, sineWave } from './easing';

const DOOR = 0.35, DIP = 0.3;
interface Bus { x: number; stopped: boolean; since: number; door: number; seen: number; rolled: number; puff: number }
export interface BusView { x: number; /** Thân xe nhún xuống, tính bằng đơn vị cảnh. */ dy: number; /** Cửa mở 0–1. */ door: number; /** Bánh đã lăn được bao xa. */ rolled: number; /** Tốc độ đang chạy, đơn vị mỗi giây. */ pace: number; stopped: boolean; blink: boolean; puff: boolean }

/** Nhịp phanh, nhún, mở cửa của từng xe buýt, suy ra từ vị trí mà mô phỏng đưa. */
export class Transit {
  private readonly buses = new Map<string, Bus>();
  view(id: string, x: number, stopped: boolean, boarding: boolean, { raw, dt, time, speed }: Beat): BusView {
    let b = this.buses.get(id);
    if (!b || Math.abs(b.x - x) > 500) this.buses.set(id, (b = { x, stopped, since: stopped ? 9 : 0, door: stopped && boarding ? 1 : 0, seen: time, rolled: 0, puff: 0 }));
    const before = b.x;
    b.x = follow(b.x, x, raw, 0.035);
    if (Math.abs(b.x - x) < 0.15) b.x = x;
    if (stopped !== b.stopped) { b.stopped = stopped; b.since = 0; }
    b.since += raw; b.rolled += Math.abs(b.x - before); b.seen = time;
    // Dừng hẳn rồi mới mở cửa; đủ người thì khép cửa trước khi lăn bánh.
    const open = stopped && boarding && b.since > 0.12, step = (raw * Math.min(4, Math.max(1, speed))) / DOOR;
    b.door = clamp01(b.door + (open ? step : -step));
    const moving = Math.abs(b.x - before) / Math.max(1e-3, raw);
    b.puff += dt;
    const puff = b.puff > (moving > 20 ? 0.09 : 0.5);
    if (puff) b.puff = 0;
    const dip = stopped && b.since < DIP ? (b.since < DIP * 0.6 ? 1 : 0) : 0, idle = stopped && b.since > 0.6 && sineWave(time, 0.7) > 0.72 ? 1 : 0, sway = !stopped && moving > 60 ? Math.floor(b.rolled / 26) & 1 : 0;
    return { x: b.x, dy: dip + idle - sway, door: easeInOutQuad(b.door), rolled: b.rolled, pace: moving, stopped, blink: (time % 0.5) < 0.25, puff };
  }
  prune(time: number): void { for (const [id, b] of this.buses) if (time - b.seen > 6) this.buses.delete(id); }
}

/** Cánh cổng và thanh chắn: ai tới gần thì mở, vãn người thì khép lại. */
export class GateMotion {
  private gate = 1;
  private bar = 1;
  private lastSeen = 0;
  /** 0 khép kín, 1 mở hết. */
  get open(): number { return easeInOutQuad(this.gate); }
  /** Góc thanh chắn 0 (nằm ngang) – 1 (dựng đứng); cuối đường bật ngược lại một chút rồi đứng yên. */
  get barrier(): number { return easeInOutQuad(this.bar); }
  get recoil(): number { return this.bar > 0.9 && this.bar < 0.98 ? 1 : 0; }
  update(raw: number, speed: number, someone: boolean, keepOpen: boolean): void {
    this.lastSeen = someone ? 0 : this.lastSeen + raw;
    const quick = Math.min(4, Math.max(1, speed)), step = (up: boolean, now: number, seconds: number) => clamp01(now + ((up ? 1 : -1) * raw * quick) / seconds);
    this.gate = step(keepOpen || this.lastSeen < 7, this.gate, 1.1);
    this.bar = step(this.lastSeen < 1.4, this.bar, 0.8);
  }
}

/** Một em đang bước lên (hoặc `out`: bước xuống) bậc cửa xe. */
export interface Boarding { id: string; bus: string; fromX: number; y: number; age: number; out: boolean }
export const BOARD_WALK = 0.45, BOARD_STEP = 0.4;
export const boardingOver = (b: Boarding): boolean => b.age >= (b.out ? BOARD_STEP : BOARD_WALK + BOARD_STEP);
/** Đi dọc lề tới cửa (0–1), rồi nhấc người lên bậc (0–1). */
export const boardingAt = (b: Boarding): { walk: number; climb: number } => ({ walk: easeOutCubic(b.age / BOARD_WALK), climb: clamp01((b.age - BOARD_WALK) / BOARD_STEP) });
