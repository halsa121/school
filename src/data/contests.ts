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
  /** Chỉ dành cho trường ở vùng này. */
  zone?: 'nam' | 'nui' | 'duyen_hai';
}
const CUPS = ['Giải Nhất', 'Giải Nhì', 'Giải Ba', 'Giải Khuyến khích'] as const, MEDALS = ['Huy chương Vàng', 'Huy chương Bạc', 'Huy chương Đồng'] as const;
/** Ngày thi Học sinh Giỏi Quốc gia, dạng tháng-ngày. */
export const NATIONAL_DAY = '01-08';
export const CONTESTS: readonly ContestDef[] = [
  { id: 'truong', name: 'Học sinh Giỏi cấp Trường', level: 1, date: '10-14', bar: -1.4, prizes: ['Nhất', 'Nhì', 'Ba'], weight: 0, grades: [10, 11, 12] },
  { id: 'quan', name: 'Học sinh Giỏi cấp Quận, Huyện', level: 3, date: '12-08', bar: -0.6, prizes: CUPS, weight: 0.4, grades: [10, 11, 12] },
  { id: 'tinh', name: 'Học sinh Giỏi cấp Tỉnh, Thành phố', level: 6, date: '03-12', bar: 0.35, prizes: CUPS, weight: 1, grades: [10, 11, 12] },
  { id: 'cum_nam', name: 'Olympic Truyền thống 30/4', level: 13, date: '04-08', bar: 1.6, prizes: MEDALS, weight: 1.2, grades: [10, 11], zone: 'nam' },
  { id: 'cum_nui', name: 'Trại hè Hùng Vương', level: 13, date: '07-29', bar: 1.6, prizes: MEDALS, weight: 1.2, grades: [10, 11], zone: 'nui' },
  { id: 'cum_duyen_hai', name: 'Học sinh Giỏi Cụm Duyên hải và Đồng bằng Bắc Bộ', level: 13, date: '04-20', bar: 1.6, prizes: MEDALS, weight: 1.2, grades: [10, 11], zone: 'duyen_hai' },
  { id: 'quoc_gia', name: 'Học sinh Giỏi Quốc gia', level: 16, date: NATIONAL_DAY, bar: 2.2, prizes: CUPS, weight: 2, grades: [11, 12] },
  { id: 'olympic', name: 'Olympic Quốc tế', level: 16, date: '07-10', bar: 2, prizes: MEDALS, weight: 3, grades: [11, 12] },
];
