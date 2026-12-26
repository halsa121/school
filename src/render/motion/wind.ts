import { sineWave } from './easing';

/** Một cơn gió chạy từ trái sang phải: đầu gió đi trước, đuôi gió đung đưa rồi lặng. */
const SPEED = 380, FRONT = 90, TAIL = 420;

/**
 * Trường gió của cả khuôn viên. Mọi thứ biết lay động đều hỏi `at(x)`, nên cơn gió đi tới đâu thì cây, cờ, giấy, quần áo ở đó mới động.
 * Trị số 0 là lặng gió, chừng 1 là gió giật; dương là thổi sang phải.
 */
export class Wind {
  /** Sức gió nền theo thời tiết. */
  windStrength = 0.16;
  /** Đầu cơn gió đang ở tọa độ nào. */
  gustWaveX = -1e4;
  private power = 0;
  private wait = 3;
  private time = 0;
  private target = 0.16;
  private turn = 0;

  /** `strength`: 0 lặng, 0,16 ngày thường, 0,5 gió mùa, 1 gió bão. */
  setWeather(strength: number): void { this.target = strength; }
  /** Thổi ngay một cơn gió mạnh từ mép trái khung nhìn. */
  gust(fromX: number, power = 1.25): void { this.gustWaveX = fromX - FRONT; this.power = power; this.wait = 9; }

  update(dt: number, left: number, width: number): void {
    this.time += dt;
    this.windStrength += (this.target - this.windStrength) * Math.min(1, dt * 0.8);
    this.gustWaveX += SPEED * dt;
    this.wait -= dt;
    if (this.wait <= 0 && this.gustWaveX > left + width + TAIL) {
      this.turn += 1;
      const roll = Math.abs(Math.sin(this.turn * 12.9898) * 43758.5453) % 1;
      this.gust(left, 0.35 + this.windStrength * 0.7 + roll * 0.25);
      this.wait = 6 + roll * 7;
    }
  }
  at(x: number): number {
    const behind = this.gustWaveX - x;
    const gust = behind < -FRONT || behind > TAIL * 3 ? 0
      : behind < 0 ? this.power * (1 + behind / FRONT) ** 2
      : this.power * Math.exp(-behind / TAIL) * (0.55 + 0.45 * Math.cos(behind / 95));
    return this.windStrength * (0.62 + 0.38 * sineWave(this.time - x / SPEED, 3.4)) + gust;
  }
  /** Giờ riêng của vật treo ở `x`: vật nằm xa bên phải đón gió trễ hơn. */
  local(x: number): number { return this.time - x / SPEED; }
}
/** Sức gió nền theo hiện tượng thời tiết đang có. */
export function windOf(now: ReadonlyMap<string, number>): number {
  return Math.max(0.16, (now.get('gio_bao') ?? 0) * 1.05, now.has('sam_set') ? 0.5 : 0, now.has('gio_mua') || now.has('gio_lao') ? 0.42 : 0);
}
