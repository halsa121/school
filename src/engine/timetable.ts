import { GAME_CONFIG } from '../config/gameConfig';
import { academicStartYear, buildAcademicCalendar } from '../data/calendarVN';
import { getSubject, type SubjectDef } from '../data/subjects';
import type { CalendarEntry, ClassId, ISODate, SchoolState, Teacher, TimetableCell } from '../types';
import { diffDays, parseISO } from '../utils/date';

export type DayKind = 'school' | 'half' | 'ceremony' | 'off' | 'summer';

const calendars = new Map<number, CalendarEntry[]>();
export function calendarOf(date: ISODate): CalendarEntry[] {
  const year = academicStartYear(date);
  let entries = calendars.get(year);
  if (!entries) calendars.set(year, (entries = buildAcademicCalendar(year)));
  return entries;
}
export const entriesOn = (date: ISODate): CalendarEntry[] => calendarOf(date).filter((e) => date >= e.start && date <= e.end);

/** Ngày hôm đó trường hoạt động thế nào. Ngày lễ bắt buộc vẫn diễn ra khi trùng cuối tuần. */
export function dayKindOf(date: ISODate, saturdayMorning: boolean): DayKind {
  const today = entriesOn(date);
  if (today.some((e) => e.kind === 'he')) return 'summer';
  if (today.some((e) => e.kind === 'nghi' || e.id === 'chuan_bi')) return 'off';
  if (today.some((e) => e.kind === 'le' && e.mandatory)) return 'ceremony';
  const weekday = parseISO(date).getUTCDay();
  if (weekday === 0) return today.some((e) => e.id === 'hop_phu_huynh_1') ? 'half' : 'off';
  if (weekday === 6) return saturdayMorning || today.some((e) => e.kind === 'thi') ? 'half' : 'off';
  return 'school';
}
export const isExamDay = (date: ISODate): boolean => entriesOn(date).some((e) => e.kind === 'thi' && e.schoolOpen);

/** Tuần học tính từ ngày khai giảng, dùng cho HUD. */
export const schoolWeek = (date: ISODate): number => Math.max(1, Math.floor(diffDays(`${academicStartYear(date)}-08-31`, date) / 7) + 1);

export const PERIODS_PER_DAY = 8;
/** 0 = Thứ 2 … 5 = Thứ 7; −1 = Chủ nhật. */
export const weekdayIndex = (date: ISODate): number => parseISO(date).getUTCDay() - 1;
export const slotOf = (weekday: number, period: number): number => weekday * PERIODS_PER_DAY + period;
/** Tiết 1 Thứ 2 của mọi lớp dành cho chào cờ, không xếp môn nào vào được. */
export const FLAG_SLOT = 0;
export const isFlagPeriod = (date: ISODate, period: number): boolean => period === 0 && weekdayIndex(date) === 0;

export interface Lesson {
  classId: ClassId;
  subject: SubjectDef;
  teacher: Teacher | null;
  /** Dạy thay vì lớp thiếu giáo viên đúng chuyên môn. */
  substitute: boolean;
}

/** Tiết học của mọi lớp ở một ngày và một tiết (0–4 sáng, 5–7 chiều), theo đúng thời khóa biểu. Lớp tự học thì không có trong danh sách. */
export function lessonsAt(state: Pick<SchoolState, 'timetables' | 'teachers'>, date: ISODate, period: number): Lesson[] {
  const weekday = weekdayIndex(date);
  if (weekday < 0 || isFlagPeriod(date, period)) return [];
  const teachers = teacherIndex(state.teachers);
  const out: Lesson[] = [];
  for (const [classId, cells] of Object.entries(state.timetables) as [ClassId, TimetableCell[]][]) {
    const cell = cells[slotOf(weekday, period)];
    if (!cell?.subject) continue;
    const subject = getSubject(cell.subject), teacher = (cell.teacherId && teachers.get(cell.teacherId)) || null;
    out.push({ classId, subject, teacher, substitute: teacher !== null && teacher.subjectGroup !== subject.group });
  }
  return out;
}
const teacherIndexes = new WeakMap<readonly Teacher[], Map<string, Teacher>>();
function teacherIndex(teachers: readonly Teacher[]): Map<string, Teacher> {
  let map = teacherIndexes.get(teachers);
  if (!map) teacherIndexes.set(teachers, (map = new Map(teachers.map((t) => [t.id, t]))));
  return map;
}
/** Lớp có tiết Giáo dục Thể chất trong ngày: cả lớp mặc đồng phục thể dục. */
export function hasSportOn(state: Pick<SchoolState, 'timetables'>, classId: ClassId | null, date: ISODate): boolean {
  const weekday = weekdayIndex(date), cells = classId ? state.timetables[classId] : undefined;
  if (weekday < 0 || !cells) return false;
  for (let p = 0; p < PERIODS_PER_DAY; p++) if (cells[slotOf(weekday, p)]?.subject === 'the_chat') return true;
  return false;
}

/** Tiết đang diễn ra ở phút này, `null` nếu là giờ nghỉ. */
export function periodAt(minute: number, kind: DayKind): number | null {
  if (kind !== 'school' && kind !== 'half') return null;
  const find = (list: readonly (readonly [number, number] | readonly number[])[]) => list.findIndex((p) => minute >= (p[0] ?? 0) && minute < (p[1] ?? 0));
  const morning = find(GAME_CONFIG.morningPeriods);
  if (morning >= 0) return morning;
  if (kind === 'half') return null;
  const afternoon = find(GAME_CONFIG.afternoonPeriods);
  return afternoon >= 0 ? 5 + afternoon : null;
}

export type Phase = 'arrive' | 'lesson' | 'break' | 'lunch' | 'afternoon' | 'free' | 'ceremony' | 'dismiss' | 'closed';
export function phaseAt(minute: number, kind: DayKind, freeAfternoon: boolean): Phase {
  if (kind === 'off' || kind === 'summer') return 'closed';
  if (minute < 420) return 'arrive';
  if (kind === 'ceremony') return minute < 570 ? 'ceremony' : minute < 690 ? 'break' : 'dismiss';
  if (minute < 570) return 'lesson';
  if (minute < 600) return 'break';
  if (minute < 690) return 'lesson';
  if (kind === 'half') return 'dismiss';
  if (minute < 810) return 'lunch';
  if (minute < 1005) return freeAfternoon ? 'free' : 'afternoon';
  return 'dismiss';
}

export function phaseLabel(minute: number, kind: DayKind, freeAfternoon: boolean, date?: ISODate): string {
  if (date && kind === 'school' && isFlagPeriod(date, 0) && minute >= 420 && minute < 465) return 'CHÀO CỜ';
  const period = periodAt(minute, kind);
  switch (phaseAt(minute, kind, freeAfternoon)) {
    case 'arrive': return 'ĐẾN TRƯỜNG';
    case 'lesson': return `TIẾT ${(period ?? (minute < 600 ? 1 : 3)) + 1}`;
    case 'afternoon': return `CA CHIỀU, TIẾT ${(period ?? 5) - 4}`;
    case 'free': return 'CHIỀU TỰ DO';
    case 'break': return 'RA CHƠI';
    case 'lunch': return 'NGHỈ TRƯA';
    case 'ceremony': return 'NGÀY LỄ';
    case 'dismiss': return minute < 1050 ? 'TAN HỌC' : 'BUỔI TỐI';
    case 'closed': return kind === 'summer' ? 'NGHỈ HÈ' : 'NGÀY NGHỈ';
  }
}
