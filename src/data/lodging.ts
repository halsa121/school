import type { ScaleGroup } from './provinceScale';

/** Năm hạng Ký túc xá, cứ hai bậc phòng lên một hạng. Hạng càng cao xét nhận càng kỹ. */
export interface DormGrade { name: string; /** Rèn luyện tối thiểu. */ conduct: number; /** Trung bình tối thiểu. */ average: number }
export const DORM_GRADES: readonly DormGrade[] = [
  { name: 'Phổ thông', conduct: 45, average: 0 },
  { name: 'Tiêu chuẩn', conduct: 50, average: 0 },
  { name: 'Khang trang', conduct: 55, average: 5 },
  { name: 'Chất lượng cao', conduct: 60, average: 6 },
  { name: 'Kiểu mẫu', conduct: 65, average: 6.5 },
];
export const LODGING = {
  /** Tiền phòng và tiền ăn ở mỗi tháng của một em nhà bình thường. */
  room: 900_000, living: 1_600_000,
  /** Mức sống theo nhóm địa phương. */
  price: { 1: 1.45, 2: 1.15, 3: 1, 4: 0.88 } satisfies Record<ScaleGroup, number>,
  spend: { tri_thuc: 1.15, kinh_doanh: 1.4, binh_di: 1, vuot_kho: 0.8, tu_lap: 0.86 },
  /** Gia đình thích cho con ở ngoài, không nộp đơn vào Ký túc xá. */
  stayOut: { tri_thuc: 0.12, kinh_doanh: 0.4, binh_di: 0.07, vuot_kho: 0, tu_lap: 0.05 },
  /** Số giường giữ riêng cho em có hoàn cảnh khó khăn, thu nửa phí. */
  priority: 0.25,
  /** Cộng vào tỉ lệ đi muộn, ngủ gật mỗi ngày (phần trăm). */
  slip: { di_muon: 0.9, ngu_gat: 1.2 }, steady: 0.35, shaky: 1.7,
  absence: 1.15,
  conduct: { steady: 2, shaky: -3, dorm: 1.5 },
  truancy: 0.6,
  /** Mỗi tháng, em ở trọ nhà khó khăn dễ gặp chuyện tiền nong. */
  strain: 0.16, strainHelped: 0.05, strainDays: 4,
} as const;
/** Tên hạng theo bậc phòng. */
export const dormGradeName = (level: number): string => (DORM_GRADES[Math.min(DORM_GRADES.length, Math.ceil(level / 2)) - 1] ?? DORM_GRADES[0])?.name ?? '';
