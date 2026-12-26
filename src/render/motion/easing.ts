/** Các đường cong chuyển động dùng chung cho cả game. Mọi hàm nhận và trả về số thực; chỉ làm tròn khi vẽ. */
export const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
/** Dừng xe, mở bảng, chữ bay lên: vào nhanh rồi êm dần. */
export const easeOutCubic = (t: number): number => 1 - (1 - clamp01(t)) ** 3;
/** Lăn bánh khởi hành. */
export const easeInQuad = (t: number): number => clamp01(t) ** 2;
/** Cổng, cửa, chuyển sáng tối. */
export const easeInOutQuad = (t: number): number => { const k = clamp01(t); return k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; };
/** Camera lướt tới chỗ mới. */
export const easeInOutCubic = (t: number): number => { const k = clamp01(t); return k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; };
/** Bong bóng bật nảy: vượt quá đích một chút rồi về chỗ. */
export const easeOutBack = (t: number): number => { const k = clamp01(t) - 1; return 1 + 2.70158 * k ** 3 + 1.70158 * k ** 2; };
/** Nhịp thở, gió, lá, mặt nước: dao động −1 đến 1 theo chu kỳ giây. */
export const sineWave = (time: number, period: number, phase = 0): number => Math.sin((time / period + phase) * Math.PI * 2);
/** Độ mờ theo từng bậc để hạt tan ra vẫn là pixel gọn. */
export const alphaStep = (a: number, steps = 4): number => Math.ceil(clamp01(a) * steps) / steps;
/** Bám đích theo hàm mũ, kết quả không đổi theo số khung hình mỗi giây. */
export const follow = (from: number, to: number, dt: number, tau: number): number => (tau <= 0 ? to : to + (from - to) * Math.exp(-dt / tau));
