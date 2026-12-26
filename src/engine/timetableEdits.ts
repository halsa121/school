import type { AfternoonMode, ClassId, ComboId, ISODate, SchoolState, TimetableCell } from '../types';
import { addDays, formatDate } from '../utils/date';
import type { ActionResult } from './actions';
import { bellsOf } from './bells';
import { CELLS, arrangeTimetables, setAfternoon, setCell, setCombo, setSaturday, swapCells, weekTables } from './scheduler';
import { PERIODS_PER_DAY, dayKindFor, mondayOf } from './timetable';

const learning = (state: SchoolState, date: ISODate): boolean => { const kind = dayKindFor(state, date); return kind === 'school' || kind === 'half'; };
/** Ngày đã học xong hoặc đang học: lịch giữ nguyên, không sửa được nữa. */
export function dayLocked(state: SchoolState, date: ISODate): boolean {
  return date < state.date || (date === state.date && learning(state, date) && state.minuteOfDay >= bellsOf(state).review);
}
export const slotLocked = (state: SchoolState, monday: ISODate, slot: number): boolean => dayLocked(state, addDays(monday, Math.floor(slot / PERIODS_PER_DAY)));
/** Tuần sớm nhất mà một thay đổi lớn được áp dụng: tuần này nếu chưa học buổi nào, không thì từ Thứ 2 tuần sau. */
export function openWeek(state: SchoolState): ISODate {
  const monday = mondayOf(state.date), begun = Array.from({ length: 6 }, (_, d) => addDays(monday, d)).some((date) => learning(state, date) && dayLocked(state, date));
  return begun ? addDays(monday, 7) : monday;
}

/** Giữ nguyên lịch cũ của mọi tuần trước `from`, cùng những ngày đã học của tuần này. */
function keepEarlier(before: SchoolState, after: SchoolState, from: ISODate): SchoolState {
  const now = mondayOf(before.date), weekCells = { ...after.weekCells };
  for (let week = now; week <= from; week = addDays(week, 7)) {
    const old = weekTables(before, week), fresh = weekTables(after, week);
    for (const [classId, cells] of Object.entries(old) as [ClassId, TimetableCell[]][]) {
      const own: Record<number, TimetableCell> = {};
      for (let slot = 0; slot < CELLS; slot++) {
        if (week === from && !slotLocked(before, week, slot)) continue;
        const a = cells[slot], b = fresh[classId]?.[slot];
        if (a && b && (a.subject !== b.subject || a.teacherId !== b.teacherId)) own[slot] = a;
      }
      if (Object.keys(own).length > 0) weekCells[classId] = { ...weekCells[classId], [week]: { ...weekCells[classId]?.[week], ...own } };
    }
  }
  return { ...after, weekCells };
}
const dayMonth = (date: ISODate): string => formatDate(date).slice(0, 5);
const LOCKED = 'Ngày này đã học hoặc đang học nên không đổi được nữa.';
const settle = (state: SchoolState, result: ActionResult, monday: ISODate, once: boolean): ActionResult =>
  !result.ok ? { ...result, state } : once ? result : { ...result, state: keepEarlier(state, result.state, monday), message: `${result.message.replace(/\.$/, '')}, từ tuần ${dayMonth(monday)}.` };

export function editCell(state: SchoolState, classId: ClassId, slot: number, cell: TimetableCell, monday: ISODate, once: boolean): ActionResult {
  if (slotLocked(state, monday, slot)) return { state, ok: false, message: LOCKED };
  return settle(state, setCell(state, classId, slot, cell, once ? monday : undefined), monday, once);
}
export function editSwap(state: SchoolState, classId: ClassId, a: number, b: number, monday: ISODate, once: boolean): ActionResult {
  if (slotLocked(state, monday, a) || slotLocked(state, monday, b)) return { state, ok: false, message: LOCKED };
  return settle(state, swapCells(state, classId, a, b, once ? monday : undefined), monday, once);
}
/** Xếp lại cả trường từ tuần đang xem; tuần đã học dở thì để yên, áp dụng từ tuần sau. */
export function editAll(state: SchoolState, monday: ISODate): ActionResult {
  const open = openWeek(state), from = monday > open ? monday : open;
  return settle(state, arrangeTimetables(state), from, false);
}
export const editCombo = (state: SchoolState, classId: ClassId, combo: ComboId): ActionResult => settle(state, setCombo(state, classId, combo), openWeek(state), false);

export type Rhythm = Pick<SchoolState, 'afternoonMode' | 'saturdayMorningClasses'>;
/** Nếp học buổi chiều và Thứ 7 sẽ dùng, kể cả khi còn chờ sang tuần. */
export const rhythmOf = (state: SchoolState): Rhythm => state.rhythm ?? { afternoonMode: state.afternoonMode, saturdayMorningClasses: state.saturdayMorningClasses };
/** Đổi nếp buổi chiều hoặc Thứ 7 cho cả trường. Tuần đang học dở thì hẹn sang Thứ 2 tuần sau. */
export function planRhythm(state: SchoolState, change: { afternoonMode?: AfternoonMode; saturdayMorningClasses?: boolean }): ActionResult {
  const from = openWeek(state), wanted = { ...rhythmOf(state), ...change }, { rhythm: _, ...rest } = state, bare = rest as SchoolState;
  if (wanted.afternoonMode === state.afternoonMode && wanted.saturdayMorningClasses === state.saturdayMorningClasses) return { state: bare, ok: true, message: 'Giữ nếp học như tuần này.' };
  if (from > mondayOf(state.date)) return { state: { ...bare, rhythm: { ...wanted, from } }, ok: true, message: `Áp dụng từ Thứ 2, ${dayMonth(from)}. Tuần này vẫn học như cũ.` };
  return change.afternoonMode !== undefined ? setAfternoon(bare, wanted.afternoonMode) : setSaturday(bare, wanted.saturdayMorningClasses);
}
