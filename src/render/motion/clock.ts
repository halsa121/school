/** Mỗi khung hình tối đa tính chừng này giây: ẩn trang rồi quay lại thì không ai nhảy cóc. */
export const MAX_FRAME = 0.05;
/** Cảnh vật chỉ nhanh lên chút ít khi tua: ×1 giữ nguyên, ×16 chừng 1,8 lần. */
export const ambientRate = (speed: number): number => (speed <= 1 ? 1 : Math.min(1.8, 1 + 0.2 * Math.log2(speed)));
/** Nhịp chân, nhịp tay của người: nhanh theo tốc độ rồi chặn trần để tua ×16 vẫn đọc được từng bước. */
export const gaitRate = (speed: number): number => (speed <= 1 ? speed : Math.min(1.8, 1 + 0.4 * Math.log2(speed)));

/** Một nhịp vẽ: `time` là đồng hồ môi trường, `dt` là phần vừa trôi của nó, `raw` là giây thật. */
export interface Beat { time: number; dt: number; raw: number; speed: number }

/** Đồng hồ của cảnh vật, tách khỏi đồng hồ mô phỏng. */
export class AmbientClock {
  private last: number | null = null;
  readonly beat: Beat = { time: 0, dt: 0, raw: 0, speed: 1 };

  /** Khởi đầu ở giây nào thì gió và mây ở chỗ ấy. */
  tick(nowSeconds: number, speed: number): Beat {
    // Máy vẽ chậm thì hai nhịp cách nhau xa hơn; vẫn chặn trên để không nhảy cóc.
    const raw = this.last === null ? 0 : Math.max(0, Math.min(MAX_FRAME * 2, nowSeconds - this.last)), { beat } = this;
    if (this.last === null) beat.time = nowSeconds;
    this.last = nowSeconds;
    beat.raw = raw;
    beat.speed = speed;
    beat.dt = raw * ambientRate(speed);
    beat.time += beat.dt;
    return beat;
  }
}
