import type { ContestId } from '../types';

export interface ContestDef {
  id: ContestId; name: string; level: number;
  /** Ngày thi, dạng tháng-ngày. */
  date: string;
  /** Mốc điểm cao hơn (dương) hay thấp hơn kỳ thi cấp Tỉnh bao nhiêu. */
  bar: number;
  prizes: readonly [string, string, string, string?];
  /** Tiếng vang so với giải cấp Tỉnh; 0 là chuyện trong trường. */
  weight: number;
  grades: readonly number[];
  /** Thí sinh trường khác ở mỗi môn: bao nhiêu em mạnh, mức điểm giữa, độ chênh; và tổng số suất tính tới từng bậc giải. Kỳ thi trong trường thì chỉ xếp hạng trong trường. */
  field: { count: number; base: number; spread: number; places: readonly number[] };
  /** Có lịch riêng: chọn đội ở Vòng 2 cấp Quốc gia, không cử thẳng từ trường. */
  own?: true;
  /** Chỉ dành cho trường ở vùng này. */
  zone?: 'nam' | 'nui' | 'duyen_hai';
}
const CUPS = ['Giải Nhất', 'Giải Nhì', 'Giải Ba', 'Giải Khuyến khích'] as const, MEDALS = ['Huy chương Vàng', 'Huy chương Bạc', 'Huy chương Đồng'] as const;
/** Ngày thi Học sinh Giỏi Quốc gia, dạng tháng-ngày. */
export const NATIONAL_DAY = '01-08';
export const CONTESTS: readonly ContestDef[] = [
  { id: 'truong', name: 'Học sinh Giỏi cấp Trường', level: 1, date: '10-14', bar: -0.6, prizes: ['Nhất', 'Nhì', 'Ba'], weight: 0, field: { count: 0, base: 0, spread: 0, places: [1, 2, 3] }, grades: [10, 11, 12] },
  { id: 'quan', name: 'Học sinh Giỏi cấp Quận, Huyện', level: 3, date: '12-08', bar: 0.15, prizes: CUPS, weight: 0.4, field: { count: 18, base: 8.95, spread: 1.4, places: [1, 3, 6, 10] }, grades: [10, 11, 12] },
  { id: 'tinh', name: 'Học sinh Giỏi cấp Tỉnh, Thành phố', level: 6, date: '03-12', bar: 0.75, prizes: CUPS, weight: 1, field: { count: 28, base: 9.6, spread: 1.4, places: [1, 4, 9, 15] }, grades: [10, 11, 12] },
  { id: 'cum_nam', name: 'Olympic Truyền thống 30/4', level: 13, date: '04-08', bar: 1.5, prizes: MEDALS, weight: 1.2, field: { count: 32, base: 10, spread: 1.5, places: [2, 7, 14] }, grades: [10, 11], zone: 'nam' },
  { id: 'cum_nui', name: 'Trại hè Hùng Vương', level: 13, date: '07-29', bar: 1.5, prizes: MEDALS, weight: 1.2, field: { count: 32, base: 10, spread: 1.5, places: [2, 7, 14] }, grades: [10, 11], zone: 'nui' },
  { id: 'cum_duyen_hai', name: 'Học sinh Giỏi Cụm Duyên hải và Đồng bằng Bắc Bộ', level: 13, date: '04-20', bar: 1.5, prizes: MEDALS, weight: 1.2, field: { count: 32, base: 10, spread: 1.5, places: [2, 7, 14] }, grades: [10, 11], zone: 'duyen_hai' },
  { id: 'quoc_gia', name: 'Học sinh Giỏi Quốc gia', level: 16, date: NATIONAL_DAY, bar: 2.1, prizes: CUPS, weight: 2, field: { count: 40, base: 10.1, spread: 1.6, places: [1, 6, 14, 24] }, grades: [11, 12] },
  { id: 'olympic_kv', name: 'Olympic khu vực Châu Á', level: 17, date: '05-12', bar: 2.2, prizes: MEDALS, weight: 2.5, field: { count: 0, base: 0, spread: 0, places: [] }, grades: [11, 12], own: true },
  { id: 'olympic', name: 'Olympic Quốc tế', level: 17, date: '07-10', bar: 2.2, prizes: MEDALS, weight: 3, own: true, field: { count: 30, base: 9.9, spread: 1.6, places: [2, 6, 12] }, grades: [11, 12] },
];
