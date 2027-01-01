/** Ô giờ trong tuần. Tệp này không gọi tệp nào khác nên ai cũng dùng được ngay lúc khởi động. */
export const PERIODS_PER_DAY = 8;
export const slotOf = (weekday: number, period: number): number => weekday * PERIODS_PER_DAY + period;
/** Tiết 1 Thứ 2 của mọi lớp dành cho chào cờ, không xếp môn nào vào được. */
export const FLAG_SLOT = 0;
/** Buổi phụ đạo mỗi chiều có hai tiết. */
export const TUTOR_PERIODS = [5, 6] as const;
