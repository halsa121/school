import { GAME_CONFIG } from '../config/gameConfig';
import type { ActingRole, Maternity, PostId, SchoolState, SocietyId, Teacher } from '../types';
import { diffDays, formatDate } from '../utils/date';

export const M = GAME_CONFIG.maternity;
/** Đang nghỉ thai sản: vẫn thuộc biên chế, chức vụ và lớp cũ được giữ chỗ. */
export const onLeave = (t: Teacher): boolean => t.maternity?.stage === 'dang_nghi';
/** Sáu tháng đầu trở lại, con còn nhỏ. */
export const nursing = (t: Pick<Teacher, 'maternity'>): boolean => t.maternity?.stage === 'con_nho';
export const postRole = (id: PostId): ActingRole => `cv:${id}`;
export const clubRole = (id: SocietyId): ActingRole => `clb:${id}`;
/** Người tạm quyền một việc của thầy cô đang nghỉ thai sản. */
export function actingFor(state: Pick<SchoolState, 'teachers'>, owner: Teacher | undefined, role: ActingRole): Teacher | null {
  const id = owner && onLeave(owner) ? owner.maternity?.acting[role] : undefined;
  return (id && state.teachers.find((t) => t.id === id && !t.suspended)) || null;
}
/** Người dạy thay theo hợp đồng của một thầy cô. */
export const coverOf = (state: Pick<SchoolState, 'teachers'>, id: string): Teacher | undefined => state.teachers.find((t) => t.contract.coverFor === id);
export const monthsLeft = (m: Pick<Maternity, 'until'>, date: string): number => Math.max(1, Math.ceil(diffDays(date, m.until) / 30.5));
export function maternityLabel(t: Pick<Teacher, 'maternity'>, date: string): string | null {
  const m = t.maternity;
  if (!m) return null;
  if (m.stage === 'bao_truoc') return `Sắp nghỉ thai sản — dự kiến ${formatDate(m.from)}`;
  if (m.stage === 'con_nho') return 'Đang nuôi con nhỏ';
  return `Đang nghỉ thai sản (còn ${monthsLeft(m, date)} tháng)`;
}
/** Phụ cấp tháng cho những người cùng tổ dạy tăng tiết. */
export const overtimePay = (state: Pick<SchoolState, 'teachers'>): number => state.teachers.reduce((sum, t) => sum + (t.maternity?.stage === 'dang_nghi' ? Object.keys(t.maternity.helpers).length * M.overtime.pay : 0), 0);
