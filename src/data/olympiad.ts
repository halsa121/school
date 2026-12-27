import type { ScoredSubjectId } from '../types';

/** Số suất tham khảo của cả nước ở từng môn: khu vực thi tháng 5, quốc tế thi tháng 7. */
export const OLYMPICS: readonly { subject: ScoredSubjectId; khu_vuc: number; quoc_te: number }[] = [
  { subject: 'toan', khu_vuc: 0, quoc_te: 6 }, { subject: 'ly', khu_vuc: 8, quoc_te: 5 }, { subject: 'hoa', khu_vuc: 0, quoc_te: 4 },
  { subject: 'sinh', khu_vuc: 0, quoc_te: 4 }, { subject: 'tin', khu_vuc: 7, quoc_te: 4 }, { subject: 'dia', khu_vuc: 0, quoc_te: 4 },
];
/** Tên giải cấp khu vực, quốc tế trong Học bạ. */
export const WORLD_AWARD = /(Olympic Quốc tế|Olympic khu vực Châu Á|Khoa học Kỹ thuật Quốc tế)$/;
