import { fitted } from './assets';

/** Một tấm hình nên có sẵn: tên để khỏi vẽ lại, và cách vẽ nó. */
export type Study = readonly [name: string, paint: () => HTMLCanvasElement];

/** Nghỉ giữa hai tấm hình nặng, để việc vẽ sẵn không chen vào nhịp chuyển động. */
const REST = 60;

/**
 * Giá vẽ chờ: những mảng nền, phòng, hành lang quanh màn hình được vẽ sẵn từng tấm một lúc máy rảnh.
 * Nhờ vậy khi kéo cảnh hay đổi tầng thì hình đã có, không phải dừng lại để vẽ.
 */
export class Easel {
  private done = new Set<string>();
  private busy = false;
  private ready = 0;

  /** Trường đổi diện mạo thì hình cũ đã bỏ, phải vẽ sẵn lại. */
  clear(): void { this.done.clear(); this.ready = 0; }
  /** Gọi mỗi khung hình với danh sách xếp theo thứ tự cần trước. */
  offer(studies: () => Iterable<Study>, coarse: boolean): void {
    if (this.busy || performance.now() < this.ready) return;
    for (const [name, paint] of studies()) {
      const key = coarse ? `${name}|gon` : name;
      if (this.done.has(key)) continue;
      this.done.add(key);
      this.busy = true;
      const later = window.requestIdleCallback ?? ((run: () => void) => window.setTimeout(run, 50));
      later(() => {
        const start = performance.now();
        // Cảnh nhìn xa dùng bản rút gọn, nên rút gọn luôn một thể.
        try { fitted(paint()); } finally { this.busy = false; }
        const spent = performance.now() - start;
        this.ready = spent < 3 ? 0 : performance.now() + REST;
      });
      return;
    }
    // Đã đủ hình cho chỗ đang đứng: lát nữa mới dò lại.
    this.ready = performance.now() + 250;
  }
}
