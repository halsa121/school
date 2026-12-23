import type { ScoredSubjectId, TeamKind } from '../types';
import type { ScaleGroup } from './provinceScale';

export interface TeamDef {
  id: TeamKind; name: string; short: string; level: number;
  /** Ngày thi chọn, dạng tháng-ngày. Trại hè Hùng Vương chọn muộn hơn, xem `HUNG_VUONG`. */
  select: string;
  /** Ngày bắt đầu ôn. */
  train: string;
  /** Điểm sàn vòng chọn, thang 10. */
  floor: number;
  /** Số buổi để ôn xong khi điều kiện trung bình. */
  sessions: number;
  /** Ôn đủ thì cộng chừng này điểm vào bài thi thật. */
  lift: number;
}
export const TEAM_DEFS: Readonly<Record<TeamKind, TeamDef>> = {
  tinh: { id: 'tinh', name: 'Đội tuyển cấp Tỉnh', short: 'Cấp Tỉnh', level: 6, select: '01-05', train: '01-14', floor: 7.5, sessions: 30, lift: 0.62 },
  cum: { id: 'cum', name: 'Đội tuyển Cụm Chuyên', short: 'Cụm Chuyên', level: 13, select: '01-27', train: '02-03', floor: 7.8, sessions: 32, lift: 0.66 },
  quoc_gia: { id: 'quoc_gia', name: 'Đội tuyển Quốc gia', short: 'Quốc gia', level: 16, select: '09-14', train: '09-28', floor: 8.1, sessions: 62, lift: 1.05 },
};
export const TEAM_KINDS = Object.keys(TEAM_DEFS) as TeamKind[];
/** Thi cuối tháng 7 nên chọn sau Cuối kỳ II, ôn tập trung trong hè. */
export const HUNG_VUONG = { select: '05-28', train: '06-02' } as const;
/** Vòng chọn chính thức của Sở, sau vòng loại trong trường. */
export const PROVINCE_ROUND = '09-26';
/** Nước rút Quốc gia: năm tuần cuối. */
export const SPRINT_DAYS = 35;

/** Các môn có đội tuyển. */
export const TEAM_SUBJECTS: readonly ScoredSubjectId[] = ['toan', 'ly', 'hoa', 'sinh', 'tin', 'van', 'su', 'dia', 'anh'];
/** Đặc cách một phần vẫn học ba môn nền này. */
export const CORE: readonly string[] = ['van', 'toan', 'anh'];

type Range = readonly [number, number];
export interface QuotaRow {
  /** Suất cấp Tỉnh mỗi môn: trường thường, trường Chất lượng cao, trường Chuyên. */
  tinh: readonly [Range, Range, Range];
  /** Suất cụm chuyên mỗi môn mỗi khối, và mức trần. */
  cum: Range; cumMax: number;
  /** Chỉ tiêu Quốc gia cả tỉnh mỗi môn. */
  quoc_gia: Range;
}
/** Khung chỉ tiêu tham khảo theo bốn nhóm tỉnh, thành. */
export const QUOTAS: Readonly<Record<ScaleGroup, QuotaRow>> = {
  1: { tinh: [[3, 6], [8, 12], [12, 20]], cum: [3, 3], cumMax: 4, quoc_gia: [16, 20] },
  2: { tinh: [[2, 5], [6, 10], [10, 15]], cum: [3, 3], cumMax: 4, quoc_gia: [10, 10] },
  3: { tinh: [[2, 4], [5, 8], [8, 12]], cum: [3, 3], cumMax: 4, quoc_gia: [8, 10] },
  4: { tinh: [[2, 3], [4, 6], [6, 10]], cum: [2, 3], cumMax: 4, quoc_gia: [6, 10] },
};
/** Cấp trường từ đây được tính là Chất lượng cao, rồi Chuyên. */
export const RANK_FROM = [1, 13, 16] as const;

export const STATUS_LABEL = { dau: 'Đậu chính thức', du_bi: 'Dự bị', truot: 'Chưa đạt ngưỡng' } as const;
export const LEAVE_LABEL = { 1: 'Không đặc cách', 2: 'Một phần', 3: 'Toàn phần' } as const;
export const LEAVE_NOTE = {
  1: 'Sáng học đủ ở lớp, chiều ôn', 2: 'Sáng chỉ học Ngữ văn, Toán, Ngoại ngữ', 3: 'Tách khỏi lớp cả ngày để luyện đề',
} as const;
/** Nhãn ghi trong Sổ đầu bài. */
export const LEAVE_SIGN = 'Nghỉ ôn Đội tuyển (đặc cách)', TRAIN_SIGN = 'Nghỉ ôn Đội tuyển';
