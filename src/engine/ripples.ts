import type { ClassId, ISODate, Ripple, RippleId, SchoolLife, SchoolState } from '../types';
import type { SubjectDef } from '../data/subjects';
import { addDays } from '../utils/date';

type Holder = { date: ISODate; life?: SchoolLife | undefined };
/** Dư âm còn hiệu lực hôm nay; `until` là ngày cuối cùng còn tác dụng. */
const live = (state: Holder, id: RippleId): Ripple[] => (state.life?.ripples ?? []).filter((r) => r.id === id && r.until >= state.date);
/** Cộng dồn dư âm chung của cả trường, thêm phần riêng của lớp nếu có. */
export const rippleOf = (state: Holder, id: RippleId, classId?: ClassId | null): number => live(state, id).reduce((sum, r) => (r.studentId || (r.classId && r.classId !== classId) ? sum : sum + r.power), 0);
/** Phần trăm học vào của lớp ở một môn. */
export const rippleStudy = (state: Holder, classId: ClassId, subject: Pick<SubjectDef, 'group' | 'field'>): number =>
  live(state, 'hoc_vao').reduce((sum, r) => (r.studentId || (r.classId && r.classId !== classId) || (r.group && r.group !== subject.group) || (r.field && r.field !== 'toan_dien' && r.field !== subject.field) ? sum : sum + r.power), 0);
/** Dư âm riêng của từng em, để tra nhanh trong một tiết học. */
export const ripplesByStudent = (state: Holder, id: RippleId): ReadonlyMap<string, number> => {
  const out = new Map<string, number>();
  for (const r of live(state, id)) if (r.studentId) out.set(r.studentId, (out.get(r.studentId) ?? 0) + r.power);
  return out;
};
/** Thêm một dư âm; cùng chuyện, cùng người thì thay cái cũ chứ không cộng chồng. */
export function addRipple(state: SchoolState, ripple: Omit<Ripple, 'until'> & { days: number }): SchoolState {
  const { days, ...rest } = ripple, next: Ripple = { ...rest, until: addDays(state.date, days) };
  const same = (r: Ripple) => r.id === next.id && r.from === next.from && r.classId === next.classId && r.studentId === next.studentId;
  return { ...state, life: { ...state.life, ripples: [...state.life.ripples.filter((r) => !same(r)), next] } };
}
export const dropRipples = (state: SchoolState, which: (r: Ripple) => boolean): SchoolState => ({ ...state, life: { ...state.life, ripples: state.life.ripples.filter((r) => !which(r)) } });
/** Đầu ngày: bỏ những dư âm đã hết. */
export const settleRipples = (state: SchoolState): SchoolState => (state.life.ripples.some((r) => r.until < state.date) ? dropRipples(state, (r) => r.until < state.date) : state);
