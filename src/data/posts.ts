import type { PostId, SubjectGroup } from '../types';

export interface PostDef {
  id: PostId;
  name: string;
  /** Cấp trường mở vị trí này. */
  level: number;
  duty: string;
  /** Phụ cấp mỗi tháng. */
  allowance: number;
  /** Tổ chuyên môn gồm những nhóm môn nào. */
  groups?: readonly SubjectGroup[];
}
const TR = 1_000_000;
export const DEPUTY_POSTS: readonly PostDef[] = [
  { id: 'hieu_pho_cm', name: 'Hiệu phó Chuyên môn', level: 6, duty: 'Cả trường học vào hơn, thầy cô lên tay nghề nhanh hơn', allowance: 3 * TR },
  { id: 'hieu_pho_pt', name: 'Hiệu phó Phong trào và Cơ sở vật chất', level: 12, duty: 'Hạnh phúc cao hơn, tiền bảo trì và tổ chức ngày lễ bớt đi', allowance: 3 * TR },
];
export const KEEPER_POST: PostDef = { id: 'quan_nhiem', name: 'Giáo viên Quản nhiệm Ký túc xá', level: 12, duty: 'Trực khu nội trú, 22:00 điểm danh; càng nghiêm thì chuyện ban đêm càng ít', allowance: 2.2 * TR };
export const BRANCH_POST: PostDef = { id: 'hieu_pho_ph', name: 'Phó Hiệu trưởng phụ trách Phân hiệu', level: 17, duty: 'Giữ nề nếp và chất lượng dạy học ở Phân hiệu; để trống thì cơ sở mới sa sút', allowance: 3.6 * TR };
export const UNION_POST: PostDef = { id: 'doan', name: 'Giáo viên phụ trách Đoàn', level: 4, duty: 'Lo Đội Xung kích, hoạt động Đoàn, lao động; ngày lễ đỡ tốn 15% đến 25%', allowance: 0.8 * TR };
export const DEPARTMENTS: readonly (PostDef & { groups: readonly SubjectGroup[] })[] = [
  { id: 'to_toan_tin', name: 'Tổ Toán – Tin', level: 7, duty: 'Dự giờ, góp ý giáo án cho cả tổ', allowance: 1 * TR, groups: ['toan', 'tin_cn'] },
  { id: 'to_van_xh', name: 'Tổ Ngữ văn – Xã hội', level: 7, duty: 'Dự giờ, góp ý giáo án cho cả tổ', allowance: 1 * TR, groups: ['van', 'khxh'] },
  { id: 'to_khtn', name: 'Tổ Khoa học tự nhiên', level: 7, duty: 'Dự giờ, góp ý giáo án cho cả tổ', allowance: 1 * TR, groups: ['khtn'] },
  { id: 'to_nn_tc', name: 'Tổ Ngoại ngữ – Thể chất', level: 7, duty: 'Dự giờ, góp ý giáo án cho cả tổ', allowance: 1 * TR, groups: ['ngoai_ngu', 'the_chat'] },
];
export const POSTS: readonly PostDef[] = [...DEPUTY_POSTS, UNION_POST, KEEPER_POST, BRANCH_POST, ...DEPARTMENTS];
export const departmentOf = (group: SubjectGroup): PostDef & { groups: readonly SubjectGroup[] } => DEPARTMENTS.find((d) => d.groups.includes(group)) as PostDef & { groups: readonly SubjectGroup[] };
