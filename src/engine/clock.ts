import { GAME_CONFIG } from '../config/gameConfig';

/**
 * Vòng lặp tách mô phỏng khỏi render.
 * - `step` chạy theo bước cố định, nhân `speedMultiplier`.
 * - `render` chạy mỗi khung hình của trình duyệt.
 * - dt bị chặn trên để đổi tab rồi quay lại không làm nổ số tick.
 */
export class FixedStepLoop {
  speedMultiplier = 1;
  private accumulator = 0;
  private last: number | null = null;
  private frameId = 0;
  private readonly step: (dt: number) => void;
  private readonly render: (timeSeconds: number) => void;

  constructor(step: (dt: number) => void, render: (timeSeconds: number) => void) {
    this.step = step;
    this.render = render;
  }

  /** Tách khỏi requestAnimationFrame để kiểm thử được. Trả về số bước đã chạy. */
  advance(frameDelta: number): number {
    const dt = Math.min(Math.max(frameDelta, 0), GAME_CONFIG.maxFrameDeltaSeconds);
    this.accumulator += dt * this.speedMultiplier;
    let steps = 0;
    while (this.accumulator >= GAME_CONFIG.fixedStepSeconds) {
      this.step(GAME_CONFIG.fixedStepSeconds);
      this.accumulator -= GAME_CONFIG.fixedStepSeconds;
      steps++;
    }
    return steps;
  }

  start(): void {
    if (this.frameId) return;
    const frame = (now: number) => {
      const seconds = now / 1000;
      this.advance(this.last === null ? 0 : seconds - this.last);
      this.last = seconds;
      this.render(seconds);
      this.frameId = requestAnimationFrame(frame);
    };
    this.frameId = requestAnimationFrame(frame);
  }

  stop(): void {
    cancelAnimationFrame(this.frameId);
    this.frameId = 0;
    this.last = null;
  }
}
