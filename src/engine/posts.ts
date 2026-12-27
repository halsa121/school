import { DEPARTMENTS, POSTS, departmentOf, type PostDef } from '../data/posts';
import type { PostId, SchoolState, SubjectGroup, Teacher } from '../types';
import { S as CLB, societyOn } from './societyCore';
import { clamp } from '../utils/format';
import { isStaff, isTeaching } from './careers';
import { actingFor, postRole } from './maternityCore';

type PostState = Pick<SchoolState, 'posts' | 'teachers' | 'level'> & Partial<Pick<SchoolState, 'campus' | 'summit'>>;
const byId = new Map(POSTS.map((p) => [p.id, p]));

/** Người đang giữ một chức vụ; người đã nghỉ, đang bị đình chỉ hoặc không còn cơ hữu thì coi như trống. */
export function postHolder(state: PostState, id: PostId): Teacher | null {
  const teacherId = state.posts[id];
  if (!teacherId || state.level < (byId.get(id)?.level ?? 1)) return null;
  const holder = state.teachers.find((t) => t.id === teacherId && isStaff(t) && isTeaching(t));
  // Phân hiệu không thể vắng người trông coi, nên người dạy thay cũng nắm luôn việc này.
  return holder ?? actingFor(state, state.teachers.find((t) => t.id === teacherId), postRole(id)) ?? (id === 'hieu_pho_ph' ? state.teachers.find((t) => t.contract.coverFor === teacherId) : undefined) ?? null;
}
export const postsOf = (state: PostState, teacherId: string): PostDef[] => POSTS.filter((p) => postHolder(state, p.id)?.id === teacherId);
/** Vì sao người này không giữ được chức vụ; `null` = giữ được. */
export function postProblem(state: PostState, post: PostDef, teacher: Teacher): string | null {
  if (state.level < post.level) return `Mở khóa ở Cấp ${post.level}.`;
  if (post.id === 'quan_nhiem' && !state.campus?.lands.some((l) => l.dorm)) return 'Cần có khu Ký túc xá trước.';
  if (post.id === 'hieu_pho_ph' && !state.summit?.branch) return 'Cần có Phân hiệu trước.';
  if (!isStaff(teacher)) return 'Chỉ giáo viên cơ hữu mới giữ chức vụ.';
  if (!isTeaching(teacher)) return `${teacher.fullName} ${teacher.suspended?.baby ? 'đang nghỉ thai sản' : teacher.suspended?.ill ? 'đang nghỉ ốm' : 'đang bị tạm đình chỉ'}.`;
  if (post.groups && !post.groups.includes(teacher.subjectGroup)) return `${teacher.fullName} không thuộc ${post.name}.`;
  return null;
}
/** Mức hợp chức vụ, 0–100: tổ trưởng cần chuyên môn, việc phong trào cần truyền cảm hứng. */
export const postFit = (post: PostDef, t: Teacher): number =>
  post.id === 'quan_nhiem' ? t.stats.kyLuat * 0.75 + t.stats.truyenCamHung * 0.25 : post.id === 'doan' || post.id === 'hieu_pho_pt' ? t.stats.truyenCamHung * 0.7 + t.stats.kyLuat * 0.3 : post.id === 'hieu_pho_cm' || post.id === 'hieu_pho_ph' ? t.stats.chuyenMon * 0.6 + t.stats.kyLuat * 0.4 : t.stats.chuyenMon * 0.75 + t.stats.truyenCamHung * 0.25;

/** Sức ảnh hưởng 0–1 của người giữ chức; 0 khi còn trống. */
export function postPower(state: PostState, id: PostId): number {
  const holder = postHolder(state, id), post = byId.get(id);
  return holder && post ? clamp((postFit(post, holder) - 30) / 60, 0.15, 1) : 0;
}
export const headPower = (state: PostState, group: SubjectGroup): number => postPower(state, departmentOf(group).id);
export const postsPay = (state: PostState): number => POSTS.reduce((sum, p) => (postHolder(state, p.id) ? sum + p.allowance : sum), 0);

/** Phần trăm học vào thêm nhờ tổ trưởng và Hiệu phó Chuyên môn. */
export const teachingLift = (state: PostState, group: SubjectGroup): number => headPower(state, group) * 4 + postPower(state, 'hieu_pho_cm') * 4;
/** Hệ số lên tay nghề của một thầy cô. */
export const careerLift = (state: PostState, t: Teacher): number => 1 + headPower(state, t.subjectGroup) * 0.4 + postPower(state, 'hieu_pho_cm') * 0.2;
/** Ngày lễ đỡ tốn 15–25% khi có người phụ trách Đoàn, thêm 5% khi có Hiệu phó Phong trào. */
export function festivalDiscount(state: PostState & Partial<Pick<SchoolState, 'societies'>>): number {
  const union = postPower(state, 'doan');
  return (union > 0 ? 0.15 + 0.1 * union : 0) + (postHolder(state, 'hieu_pho_pt') ? 0.05 : 0) + (state.societies && societyOn({ societies: state.societies }, 'my_thuat') ? CLB.decor : 0);
}
export const upkeepDiscount = (state: PostState): number => postPower(state, 'hieu_pho_pt') * 0.1;
export const postsJoy = (state: PostState): number => postPower(state, 'hieu_pho_pt') * 2.5 + postPower(state, 'doan');
/** Chức vụ đã mở mà chưa có ai. */
export const openPosts = (state: PostState): PostDef[] => POSTS.filter((p) => state.level >= p.level && !postHolder(state, p.id) && state.teachers.some((t) => postProblem(state, p, t) === null));
export const departmentStaff = (state: PostState, dept: PostDef): Teacher[] => state.teachers.filter((t) => dept.groups?.includes(t.subjectGroup));
export { DEPARTMENTS };
