import { academicStartYear, buildAcademicCalendar } from '../data/calendarVN';
import { FINAL_PAPERS, getSubject, type SubjectDef } from '../data/subjects';
import type { CalendarEntry, ClassId, ISODate, LessonId, SchoolState, ScoredSubjectId, Teacher, TimetableCell } from '../types';
import { addDays, diffDays, parseISO } from '../utils/date';
import type { Bells, Span } from './bells';

export type DayKind = 'school' | 'half' | 'ceremony' | 'off' | 'summer';

const calendars = new Map<number, CalendarEntry[]>();
export function calendarOf(date: ISODate): CalendarEntry[] {
  const year = academicStartYear(date);
  let entries = calendars.get(year);
  if (!entries) calendars.set(year, (entries = buildAcademicCalendar(year)));
  return entries;
}
export const entriesOn = (date: ISODate): CalendarEntry[] => calendarOf(date).filter((e) => date >= e.start && date <= e.end);

/** Một đợt thi cuối kỳ: ngày nào thi môn gì. */
export interface FinalExam { entry: CalendarEntry; semester: 0 | 1; days: readonly { date: ISODate; papers: readonly ScoredSubjectId[] }[] }
const finals = new Map<CalendarEntry, FinalExam>();
/** Đợt thi cuối kỳ đang diễn ra, hoặc sắp tới trong `ahead` ngày. */
export function finalExamNear(date: ISODate, ahead = 0): FinalExam | null {
  const entry = calendarOf(date).find((e) => e.id.startsWith('cuoi_ky') && date <= e.end && addDays(date, ahead) >= e.start);
  if (!entry) return null;
  let exam = finals.get(entry);
  if (!exam) {
    const days: { date: ISODate; papers: readonly ScoredSubjectId[] }[] = [];
    for (let d = entry.start; d <= entry.end; d = addDays(d, 1)) { const papers = FINAL_PAPERS[days.length]; if (papers && parseISO(d).getUTCDay() !== 0) days.push({ date: d, papers }); }
    finals.set(entry, (exam = { entry, semester: entry.id.endsWith('_2') ? 1 : 0, days }));
  }
  return exam;
}
const EXAM_MONTH = /^\d+-(12|05)-/;
/** Các môn thi cuối kỳ sáng hôm đó; `null` = không phải ngày thi. */
export const papersOn = (date: ISODate): readonly ScoredSubjectId[] | null => (EXAM_MONTH.test(date) ? finalExamNear(date)?.days.find((d) => d.date === date)?.papers ?? null : null);

/** Ngày hôm đó trường hoạt động thế nào. Ngày lễ bắt buộc vẫn diễn ra khi trùng cuối tuần. */
export function dayKindOf(date: ISODate, saturdayMorning: boolean): DayKind {
  const today = entriesOn(date);
  if (today.some((e) => e.kind === 'he')) return 'summer';
  if (today.some((e) => e.kind === 'nghi' || e.id === 'chuan_bi')) return 'off';
  if (today.some((e) => e.kind === 'le' && e.mandatory)) return 'ceremony';
  // Ngày thi cuối kỳ chỉ có buổi sáng, chiều cả trường nghỉ.
  if (papersOn(date)) return 'half';
  const weekday = parseISO(date).getUTCDay();
  if (weekday === 0) return today.some((e) => e.id === 'hop_phu_huynh_1') ? 'half' : 'off';
  if (weekday === 6) return saturdayMorning ? 'half' : 'off';
  return 'school';
}
export const isExamDay = (date: ISODate): boolean => entriesOn(date).some((e) => e.kind === 'thi' && e.schoolOpen && parseISO(date).getUTCDay() !== 0);

/** Tuần học tính từ ngày khai giảng, dùng cho HUD. */
export const schoolWeek = (date: ISODate): number => Math.max(1, Math.floor(diffDays(`${academicStartYear(date)}-08-31`, date) / 7) + 1);

export const PERIODS_PER_DAY = 8;
/** 0 = Thứ 2 … 5 = Thứ 7; −1 = Chủ nhật. */
export const weekdayIndex = (date: ISODate): number => parseISO(date).getUTCDay() - 1;
export const slotOf = (weekday: number, period: number): number => weekday * PERIODS_PER_DAY + period;
/** Tiết 1 Thứ 2 của mọi lớp dành cho chào cờ, không xếp môn nào vào được. */
export const FLAG_SLOT = 0;
export const isFlagPeriod = (date: ISODate, period: number): boolean => period === 0 && weekdayIndex(date) === 0 && !papersOn(date);

/** Tiết cuối cùng của tuần là Sinh hoạt lớp: Thứ 7 nếu trường có học, không thì Thứ 6. */
export function classHourSlot(state: Pick<SchoolState, 'afternoonMode' | 'saturdayMorningClasses'>): number {
  if (state.saturdayMorningClasses) return slotOf(5, 4);
  return slotOf(4, state.afternoonMode === 'tu_do' ? 4 : state.afternoonMode === 'tang_cuong' ? 7 : 6);
}
export const isClassHour = (state: Pick<SchoolState, 'afternoonMode' | 'saturdayMorningClasses'>, date: ISODate, period: number): boolean => { const day = weekdayIndex(date); return day >= 0 && slotOf(day, period) === classHourSlot(state); };
/** Tiết Sinh hoạt lớp: chủ nhiệm tổng kết tuần, không cho điểm. */
const CLASS_HOUR: LessonSubject = { id: 'sinh_hoat', name: 'Sinh hoạt lớp', short: 'Sinh hoạt', group: 'van', field: 'xa_hoi', weekly: [0, 0, 0, 0] };

export type LessonSubject = Omit<SubjectDef, 'id'> & { id: LessonId };
/** Môn học của tiết này; tiết Sinh hoạt lớp thì không có môn. */
export const subjectOfLesson = (lesson: Pick<Lesson, 'subject'>): SubjectDef | null => (lesson.subject.id === 'sinh_hoat' ? null : getSubject(lesson.subject.id));
export interface Lesson {
  classId: ClassId;
  subject: LessonSubject;
  teacher: Teacher | null;
  /** Dạy thay vì lớp thiếu giáo viên đúng chuyên môn. */
  substitute: boolean;
}

/** Tiết học của mọi lớp ở một ngày và một tiết (0–4 sáng, 5–7 chiều), theo đúng thời khóa biểu. Lớp tự học thì không có trong danh sách. */
export function lessonsAt(state: Pick<SchoolState, 'timetables' | 'teachers' | 'afternoonMode' | 'saturdayMorningClasses'>, date: ISODate, period: number): Lesson[] {
  const weekday = weekdayIndex(date);
  if (weekday < 0 || isFlagPeriod(date, period) || papersOn(date)) return [];
  if (isClassHour(state, date, period)) return (Object.keys(state.timetables) as ClassId[]).map((classId) => ({ classId, subject: CLASS_HOUR, teacher: state.teachers.find((t) => t.homeroomClass === classId) ?? null, substitute: false }));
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
  if (weekday < 0 || !cells || papersOn(date)) return false;
  for (let p = 0; p < PERIODS_PER_DAY; p++) if (cells[slotOf(weekday, p)]?.subject === 'the_chat') return true;
  return false;
}

/** Tiết đang diễn ra ở phút này, `null` nếu là giờ nghỉ. */
export function periodAt(minute: number, kind: DayKind, bells: Bells): number | null {
  if (kind !== 'school' && kind !== 'half') return null;
  const find = (list: readonly Span[]) => list.findIndex(([from, to]) => minute >= from && minute < to);
  const morning = find(bells.morning);
  if (morning >= 0) return morning;
  if (kind === 'half') return null;
  const afternoon = find(bells.afternoon);
  return afternoon >= 0 ? 5 + afternoon : null;
}
/** Tiết sắp vào trong 5 phút chuyển tiết; ngoài lúc đó thì giống `periodAt`. */
export function periodSoon(minute: number, kind: DayKind, bells: Bells): number | null {
  const now = periodAt(minute, kind, bells);
  if (now !== null || (kind !== 'school' && kind !== 'half') || minute < bells.review || minute >= bells.leave) return now;
  const next = [...bells.morning, ...(kind === 'school' ? bells.afternoon : [])].findIndex(([from]) => from > minute);
  return next < 0 ? null : next;
}

export type Phase = 'arrive' | 'review' | 'lesson' | 'break' | 'lunch' | 'afternoon' | 'free' | 'ceremony' | 'dismiss' | 'closed';
export function phaseAt(minute: number, kind: DayKind, freeAfternoon: boolean, bells: Bells): Phase {
  if (kind === 'off' || kind === 'summer') return 'closed';
  const { review, morning, recess, noon, afternoon, leave } = bells, first = morning[0]?.[0] ?? review;
  if (minute < (kind === 'ceremony' ? first : review)) return 'arrive';
  if (kind === 'ceremony') return minute < recess[1] ? 'ceremony' : minute < noon ? 'break' : 'dismiss';
  if (minute < first) return 'review';
  if (minute < recess[0]) return 'lesson';
  if (minute < recess[1]) return 'break';
  if (minute < noon) return 'lesson';
  if (kind === 'half') return minute < noon + (bells.linger ?? 0) ? 'break' : 'dismiss';
  if (minute < (afternoon[0]?.[0] ?? noon)) return 'lunch';
  if (minute < leave) return freeAfternoon ? 'free' : 'afternoon';
  return 'dismiss';
}

export function phaseLabel(minute: number, kind: DayKind, freeAfternoon: boolean, bells: Bells, date?: ISODate): string {
  const period = periodAt(minute, kind, bells), papers = date ? papersOn(date) : null;
  if (papers) {
    const phase = phaseAt(minute, kind, freeAfternoon, bells), paper = period === null ? undefined : papers[period];
    if (paper) return `THI ${getSubject(paper).name.toLocaleUpperCase('vi')}`;
    if (phase === 'review') return 'VÀO PHÒNG THI';
    if (phase === 'break') return minute < bells.noon ? 'GIỮA HAI MÔN THI' : 'THI XONG';
  }
  if (date && kind === 'school' && period === 0 && isFlagPeriod(date, 0)) return 'CHÀO CỜ';
  switch (phaseAt(minute, kind, freeAfternoon, bells)) {
    case 'arrive': return 'ĐẾN TRƯỜNG';
    case 'review': return 'TRUY BÀI';
    case 'lesson': return period === null ? 'CHUYỂN TIẾT' : `TIẾT ${period + 1}`;
    case 'afternoon': return period === null ? 'CHUYỂN TIẾT CHIỀU' : `CA CHIỀU, TIẾT ${period - 4}`;
    case 'free': return 'CHIỀU TỰ DO';
    case 'break': return 'RA CHƠI';
    case 'lunch': return 'NGHỈ TRƯA';
    case 'ceremony': return 'NGÀY LỄ';
    case 'dismiss': return minute < (kind === 'school' ? bells.leave : bells.noon) + 45 ? 'TAN HỌC' : minute < 18 * 60 ? 'BUỔI CHIỀU' : 'BUỔI TỐI';
    case 'closed': return kind === 'summer' ? 'NGHỈ HÈ' : 'NGÀY NGHỈ';
  }
}
