/**
 * Quy chế tuyển sinh lớp 10: năm trường hợp tuyển thẳng, hai mức điểm ưu tiên và điểm khuyến khích.
 * `chance` là tỉ lệ gặp trong game, không phải số liệu thống kê.
 */
export type DirectId = 'noi_tru' | 'rat_it_nguoi' | 'khuyet_tat' | 'giai_quoc_gia' | 'giai_quoc_te';
export const DIRECT_LABEL: Readonly<Record<DirectId, string>> = {
  noi_tru: 'Học sinh trường phổ thông dân tộc nội trú cấp THCS', rat_it_nguoi: 'Người dân tộc thiểu số rất ít người', khuyet_tat: 'Học sinh khuyết tật',
  giai_quoc_gia: 'Đạt giải cấp quốc gia', giai_quoc_te: 'Đạt giải quốc tế',
};
/** Các dân tộc có số dân dưới mười nghìn người theo danh mục rất ít người. */
export const FEW_PEOPLE: ReadonlySet<string> = new Set(['ngai', 'lu', 'la_hu', 'si_la', 'cong', 'lo_lo', 'pa_then', 'bo_y', 'co_lao', 'pu_peo', 'la_ha', 'chut']);

export interface PriorityRule { points: 2 | 1; label: string; chance: number }
/** Diện cộng 2 điểm. Hai diện cuối có trong quy chế, còn khóa sinh từ 2011 thì không còn gặp. */
export const PRIORITY_TWO: readonly PriorityRule[] = [
  { points: 2, label: 'Con liệt sĩ', chance: 0.0025 },
  { points: 2, label: 'Con thương binh mất sức lao động 81% trở lên', chance: 0.0035 },
  { points: 2, label: 'Con bệnh binh mất sức lao động 81% trở lên', chance: 0.0025 },
  { points: 2, label: 'Con người hưởng chính sách như thương binh, suy giảm khả năng lao động 81% trở lên', chance: 0.002 },
  { points: 2, label: 'Con người hoạt động kháng chiến bị nhiễm chất độc hóa học', chance: 0.0025 },
  { points: 2, label: 'Con người hoạt động cách mạng trước ngày 01/01/1945', chance: 0 },
  { points: 2, label: 'Con người hoạt động cách mạng từ ngày 01/01/1945 đến khởi nghĩa tháng Tám năm 1945', chance: 0 },
];
export const PRIORITY_ONE = { nguoi_dtts: 'Người dân tộc thiểu số', cha_me_dtts: 'Có cha hoặc mẹ là người dân tộc thiểu số', kho_khan: 'Ở vùng đặc biệt khó khăn' } as const;

export type PrizeRank = 'Nhất' | 'Nhì' | 'Ba';
/** Cuộc thi quy mô quốc gia có vòng cấp tỉnh, và em thiên hướng nào hay dự. */
export const ENTRY_CONTESTS = { tu_nhien: 'Khoa học Kỹ thuật', sang_tao: 'Sáng tạo Thanh thiếu niên và nhi đồng', xa_hoi: 'An toàn giao thông cho nụ cười ngày mai', the_thao: 'Hội khỏe Phù Đổng' } as const;

/** Mức khuyến khích Nhất, Nhì, Ba; tỉnh nào dùng mức nào thì cố định, không đâu quá 1,5 điểm. Hà Nội theo mức đầu tiên. */
export const PRIZE_SCALES: readonly (readonly [number, number, number])[] = [[1.5, 1, 0.5], [1.5, 1.25, 1], [1, 0.75, 0.5]];
/** Thang điểm thi: tổng ba bài thi, chưa kể điểm cộng. */
export const ENTRY_TOTAL = 30 as const;
