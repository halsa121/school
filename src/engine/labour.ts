import { GAME_CONFIG } from '../config/gameConfig';
import type { ClassId, SchoolState, Student } from '../types';
import type { ActionResult } from './actions';
import { bellsOf } from './bells';
import { tripToday } from './dayOff';
import { isAbsent } from './learning';
import { parentsHour } from './occasions';
import { dayKindFor } from './timetable';
import { classList, cleaningDay, labourClass, unionPlan } from './union';
import { weatherToday } from './weather';

const L = GAME_CONFIG.labour;
/** Buổi lao động trong ngày: một lớp trực cuối tuần, hoặc cả trường tổng vệ sinh. */
export interface LabourShift {
  /** Lớp trực; `null` là cả trường. */
  classId: ClassId | null;
  /** Lúc xếp hàng nghe phân công, lúc bắt tay làm và lúc xong. */
  gather: number; from: number; to: number;
  /** Ngày nghỉ thì các em từ nhà tới, ngày học thì ở lại sau giờ học. */
  come: boolean;
}
export type LabourStage = 'tap_trung' | 'lam' | 've';

export function labourShift(state: SchoolState): LabourShift | null {
  if (state.students.length === 0) return null;
  const bells = bellsOf(state), kind = dayKindFor(state, state.date), home = kind === 'half' ? bells.noon : bells.leave;
  if ((kind === 'school' || kind === 'half') && cleaningDay(state)) return { classId: null, gather: home, from: home, to: home + L.cleaning, come: false };
  const classId = unionPlan(state).labour ? labourClass(state) : null;
  if (!classId) return null;
  if (kind === 'half') { const from = bells.noon + L.gather; return { classId, gather: bells.noon, from, to: from + L.afterClass, come: false }; }
  // Cả trường đã có hoạt động riêng hôm đó thì lớp trực được nghỉ.
  return tripToday(state) ? null : { classId, gather: L.from - L.early, from: L.from, to: L.from + L.dayOff, come: true };
}
/** Đang tới bước nào của buổi lao động. Hôm có họp phụ huynh thì dọn nhanh trong lớp, không bày ra sân. */
export function labourNow(state: SchoolState, minute: number): { shift: LabourShift; stage: LabourStage } | null {
  const shift = labourShift(state);
  if (!shift || minute < shift.gather || minute >= shift.to + (shift.come ? L.leaving : 0) || parentsHour(state)) return null;
  return { shift, stage: minute < shift.from ? 'tap_trung' : minute < shift.to ? 'lam' : 've' };
}
/** Hôm nay sân được dọn từ lúc nào tới lúc nào, kể cả hôm cả trường đi lao động vệ sinh. */
export interface YardChores { from: number; to: number; /** Quãng mưa: ai nấy vào nhà, sân để nguyên đó. */ rain: readonly [number, number] | null }
export function yardChores(state: SchoolState): YardChores | null {
  const trip = tripToday(state), at = labourShift(state) ?? (trip?.place === 'don_dep' ? trip : null);
  return at && { from: at.from, to: at.to, rain: weatherToday(state).rain };
}
export const labourCrew = (state: SchoolState, shift: Pick<LabourShift, 'classId'>): Student[] => state.students.filter((s) => s.classId !== null && (shift.classId === null || s.classId === shift.classId) && !isAbsent(state, s));
export const labourTitle = (shift: Pick<LabourShift, 'classId'>): string => (shift.classId ? `Lớp ${shift.classId} lao động` : 'Tổng vệ sinh');

export function assignLabour(state: SchoolState, classId: ClassId): ActionResult {
  if (!classList(state).includes(classId)) return { state, ok: false, message: 'Lớp này không còn.' };
  const now = labourNow(state, state.minuteOfDay);
  if (now?.shift.classId && now.stage !== 've') return { state, ok: false, message: `Lớp ${now.shift.classId} đang lao động. Đợi các em làm xong rồi chọn lớp cho tuần sau.` };
  return { state: { ...state, labour: { ...state.labour, next: classId } }, ok: true, message: `Lớp ${classId} lao động cuối tuần này.` };
}
