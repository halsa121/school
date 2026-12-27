import type { IdentityId, JuniorGrade, JuniorStage } from '../types';

export interface IdentityDef { id: IdentityId; name: string; note: string }
export const IDENTITIES: readonly IdentityDef[] = [
  { id: 'han_lam', name: 'Mũi nhọn Hàn lâm & Olympic', note: 'Đội tuyển ôn nhanh hơn, thí sinh giỏi ở xa tới thi Lớp Chuyên đông hơn' },
  { id: 'hoi_nhap', name: 'Hội nhập & Du học', note: 'Dễ có học bổng du học hơn, giữ trường kết nghĩa đỡ tốn hơn' },
  { id: 'toan_dien', name: 'Giáo dục Toàn diện & Hạnh phúc', note: 'Hạnh phúc hồi nhanh, câu lạc bộ mạnh hơn, THCS và Tiểu học đông học sinh hơn' },
];
export const identityName = (id: IdentityId): string => IDENTITIES.find((d) => d.id === id)?.name ?? '';

export const STAGES: readonly { id: JuniorStage; name: string; full: string; grades: readonly JuniorGrade[] }[] = [
  { id: 'thcs', name: 'THCS', full: 'Bậc THCS (Lớp 6 đến 9)', grades: [6, 7, 8, 9] },
  { id: 'tieu_hoc', name: 'Tiểu học', full: 'Bậc Tiểu học (Lớp 1 đến 5)', grades: [1, 2, 3, 4, 5] },
];
export const stageOfGrade = (grade: JuniorGrade): JuniorStage => (grade >= 6 ? 'thcs' : 'tieu_hoc');
/** Đồng phục riêng từng bậc, tách hẳn đồng phục THPT. */
export const JUNIOR_UNIFORMS: Readonly<Record<JuniorStage, readonly string[]>> = {
  thcs: ['Áo trắng, quần xanh than, khăn quàng đỏ', 'Áo trắng viền xanh, quần be, khăn quàng đỏ', 'Áo xanh nhạt, váy và quần xám, khăn quàng đỏ'],
  tieu_hoc: ['Áo trắng, quần short và váy xanh', 'Áo vàng nhạt, yếm nâu', 'Áo trắng, quần short và váy kẻ đỏ'],
};
export const FEES = [{ id: 'thap', name: 'Thấp' }, { id: 'vua', name: 'Vừa' }, { id: 'cao', name: 'Cao' }] as const;
export const MEALS = [{ id: 'tiet_kiem', name: 'Tiết kiệm' }, { id: 'du_chat', name: 'Đủ chất' }, { id: 'ngon', name: 'Ngon' }] as const;
export const CHECKS = ['Không kiểm', 'Kiểm mẫu mỗi tuần', 'Kiểm mẫu mỗi bữa'] as const;
