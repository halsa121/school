/** Bốn nhóm quy mô địa phương. */
export type ScaleGroup = 1 | 2 | 3 | 4;
export interface ProvinceScale {
  group: ScaleGroup;
  /** Tổng số trường THPT trên địa bàn, ước lượng theo quy mô thật sau sắp xếp 34 tỉnh thành. */
  schools: number;
  /** Số trường Chuyên. */
  gifted: number;
  /** Tỉ lệ trường tư thục. */
  priv: number;
  /** Tỉ lệ công lập tốp đầu. */
  top: number;
}
const s = (group: ScaleGroup, schools: number, gifted: number, priv: number, top: number): ProvinceScale => ({ group, schools, gifted, priv, top });

export const PROVINCE_SCALE: Readonly<Record<string, ProvinceScale>> = {
  // Đô thị đặc biệt
  '01': s(1, 215, 4, 0.4, 0.1), '79': s(1, 240, 5, 0.36, 0.1),
  // Thành phố lớn và tỉnh đông dân
  '31': s(2, 105, 2, 0.2, 0.1), '24': s(2, 85, 2, 0.2, 0.1), '38': s(2, 105, 1, 0.1, 0.1), '40': s(2, 92, 2, 0.16, 0.1), '75': s(2, 100, 2, 0.2, 0.09),
  '25': s(2, 110, 2, 0.12, 0.09), '33': s(2, 75, 2, 0.16, 0.1), '22': s(2, 58, 1, 0.2, 0.1), '37': s(2, 100, 2, 0.12, 0.1), '48': s(2, 58, 2, 0.16, 0.1), '92': s(2, 60, 2, 0.12, 0.1),
  // Tỉnh quy mô trung bình
  '19': s(3, 50, 1, 0.08, 0.1), '42': s(3, 44, 1, 0.1, 0.1), '44': s(3, 60, 2, 0.05, 0.08), '46': s(3, 41, 2, 0.08, 0.1), '51': s(3, 55, 1, 0.06, 0.08), '52': s(3, 70, 2, 0.05, 0.08), '56': s(3, 50, 1, 0.1, 0.09),
  '66': s(3, 68, 2, 0.07, 0.08), '68': s(3, 70, 2, 0.06, 0.08), '80': s(3, 52, 1, 0.06, 0.08), '82': s(3, 65, 2, 0.04, 0.08), '86': s(3, 66, 2, 0.05, 0.08), '91': s(3, 68, 2, 0.04, 0.08), '96': s(3, 48, 1, 0.04, 0.08),
  // Tỉnh miền núi, dân cư thưa
  '04': s(4, 29, 1, 0, 0.07), '08': s(4, 44, 1, 0.02, 0.07), '11': s(4, 30, 1, 0, 0.07), '12': s(4, 23, 1, 0, 0.08), '14': s(4, 33, 1, 0.02, 0.07), '15': s(4, 45, 2, 0.02, 0.07), '20': s(4, 28, 1, 0.03, 0.07),
};
export const SCALE_NAME: Record<ScaleGroup, string> = { 1: 'Đô thị đặc biệt', 2: 'Thành phố lớn, tỉnh đông dân', 3: 'Tỉnh quy mô vừa', 4: 'Tỉnh miền núi, dân cư thưa' };

export function scaleOf(provinceId: string): ProvinceScale {
  const found = PROVINCE_SCALE[provinceId];
  if (!found) throw new Error(`Chưa có quy mô cho tỉnh ${provinceId}`);
  return found;
}
