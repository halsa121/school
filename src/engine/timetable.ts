import { academicStartYear, buildAcademicCalendar, isExamSlot } from '../data/calendarVN';
import { EXAM_TIMETABLE, FINAL_PAPERS, SCORED_SUBJECTS, getSubject, type SubjectDef } from '../data/subjects';
import { NATIONAL_DAY } from '../data/contests';
import type { CalendarEntry, ClassId, ISODate, LessonId, SchoolState, ScoredSubjectId, Teacher, TimetableCell } from '../types';
import { addDays, diffDays, parseISO } from '../utils/date';
import type { Bells, Span } from './bells';
import { inSummer, isSeniorClass, reviewDay, reviewPlan, summerReview } from './review';
import { FLAG_SLOT, PERIODS_PER_DAY, TUTOR_PERIODS, slotOf } from './slots';

export { FLAG_SLOT, PERIODS_PER_DAY, TUTOR_PERIODS, slotOf };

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
    for (let d = entry.start; d <= entry.end; d = addDays(d, 1)) { const papers = FINAL_PAPERS[days.length]; if (papers && isExamSlot(d)) days.push({ date: d, papers }); }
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
/** Ngày thi Học sinh Giỏi Quốc gia mà trường có em dự thi: trường làm điểm thi, học sinh khác được nghỉ. */
export function nationalExamOn(state: Partial<Pick<SchoolState, 'teams'>>, date: ISODate): boolean {
  if (date.slice(5) !== NATIONAL_DAY) return false;
  const year = academicStartYear(date);
  return state.teams?.squads.some((q) => q.kind === 'quoc_gia' && q.round === 2 && q.year === year && q.entries.some((e) => e.status === 'dau')) === true;
}
export type DayState = Pick<SchoolState, 'saturdayMorningClasses'> & Partial<Pick<SchoolState, 'teams' | 'timetables'>>;
/** Loại ngày của trường này; ngày thi Quốc gia thì cả trường nghỉ, đầu tháng 6 khối 12 còn tới trường ôn thi. */
export function dayKindFor(state: DayState, date: ISODate): DayKind {
  const kind = dayKindOf(date, state.saturdayMorningClasses);
  if (kind === 'summer') return !summerReview(state, date) ? kind : weekdayIndex(date) === 5 ? 'half' : 'school';
  return (kind === 'school' || kind === 'half') && nationalExamOn(state, date) ? 'off' : kind;
}
/** Ngày của riêng một lớp: giữa hè mà khối 12 còn ôn thi thì khối 10, 11 vẫn là nghỉ hè. */
export const classDayKind = (state: DayState, classId: ClassId, date: ISODate): DayKind => (inSummer(date) && !isSeniorClass(classId) ? 'summer' : dayKindFor(state, date));
export const isExamDay = (date: ISODate): boolean => entriesOn(date).some((e) => e.kind === 'thi' && e.schoolOpen && parseISO(date).getUTCDay() !== 0);

/** Tuần học tính từ ngày khai giảng, dùng cho HUD. */
export const schoolWeek = (date: ISODate): number => Math.max(1, Math.floor(diffDays(`${academicStartYear(date)}-08-31`, date) / 7) + 1);

/** 0 = Thứ 2 … 5 = Thứ 7; −1 = Chủ nhật. */
export const weekdayIndex = (date: ISODate): number => parseISO(date).getUTCDay() - 1;
/** Buổi nói chuyện dịp 22/12 rơi vào ngày học gần nhất, thay cho tiết 3 và tiết 4. */
export const TALK_PERIODS = [2, 3] as const;
const talkDays = new Map<string, ISODate>();
export function talkDay(year: string): ISODate {
  let day = talkDays.get(year);
  if (!day) { day = `${year}-12-22`; while (dayKindOf(day, false) !== 'school') day = addDays(day, -1); talkDays.set(year, day); }
  return day;
}
export const isTalkDay = (date: ISODate): boolean => date.slice(5, 7) === '12' && talkDay(date.slice(0, 4)) === date;
export const isTalkPeriod = (date: ISODate, period: number): boolean => (period === TALK_PERIODS[0] || period === TALK_PERIODS[1]) && isTalkDay(date);
export const isFlagPeriod = (date: ISODate, period: number): boolean => period === 0 && weekdayIndex(date) === 0 && !papersOn(date) && !inSummer(date);

/** Sinh hoạt lớp ở tiết cuối sáng Thứ 7; trường cho nghỉ Thứ 7 thì dời về tiết cuối sáng Thứ 6. */
export const classHourSlot = (state: Pick<SchoolState, 'saturdayMorningClasses'>): number => slotOf(state.saturdayMorningClasses ? 5 : 4, 4);
export const isClassHour = (state: Pick<SchoolState, 'saturdayMorningClasses'>, date: ISODate, period: number): boolean => { const day = weekdayIndex(date); return day >= 0 && slotOf(day, period) === classHourSlot(state) && !inSummer(date); };
/** Tiết Sinh hoạt lớp: chủ nhiệm tổng kết tuần, không cho điểm. */
const CLASS_HOUR: LessonSubject = { id: 'sinh_hoat', name: 'Sinh hoạt lớp', short: 'Sinh hoạt', group: 'van', field: 'xa_hoi', weekly: [0, 0] };

export type LessonSubject = Omit<SubjectDef, 'id'> & { id: LessonId };
/** Môn học của tiết này; tiết Sinh hoạt lớp thì không có môn. */
export const subjectOfLesson = (lesson: Pick<Lesson, 'subject'>): SubjectDef | null => (lesson.subject.id === 'sinh_hoat' ? null : getSubject(lesson.subject.id));
export interface Lesson {
  classId: ClassId;
  subject: LessonSubject;
  teacher: Teacher | null;
  /** Dạy thay vì lớp thiếu giáo viên đúng chuyên môn. */
  substitute: boolean;
  /** Giờ này cả trường làm bài 45 phút, thầy cô chỉ coi thi. */
  test?: true;
  /** Tiết trong lịch ôn thi đại học của khối 12. */
  review?: true;
}

/** Ngày Thứ 2 của tuần chứa `date`. */
export const mondayOf = (date: ISODate): ISODate => addDays(date, -((weekdayIndex(date) + 7) % 7));
type Cells = Pick<SchoolState, 'timetables'> & Partial<Pick<SchoolState, 'weekCells'>>;
/** Ô thời khóa biểu của một lớp trong tuần chứa `date`: tuần nào có đổi riêng thì theo tuần ấy. */
export const cellOn = (state: Cells, classId: ClassId, date: ISODate, slot: number): TimetableCell | undefined => state.weekCells?.[classId]?.[mondayOf(date)]?.[slot] ?? state.timetables[classId]?.[slot];
/** Lớp này chiều hôm đó có phụ đạo không. */
export const hasTutoring = (state: Cells & Pick<SchoolState, 'afternoonMode'>, classId: ClassId, date: ISODate): boolean => {
  const day = weekdayIndex(date);
  if (isSeniorClass(classId) && day >= 0 && day < 5 && reviewDay(state, date)) return true;
  return !inSummer(date) && state.afternoonMode !== 'tu_do' && day >= 0 && day < 5 && TUTOR_PERIODS.some((p) => cellOn(state, classId, date, slotOf(day, p))?.subject);
};
type AfternoonState = Partial<Pick<SchoolState, 'timetables' | 'weekCells' | 'afternoonMode' | 'dayFree'>>;
/** Chiều hôm đó không lớp nào có phụ đạo, cả trường nghỉ sau tiết 5. Hôm nay thì theo lịch đã chốt lúc mở cổng. */
export function afternoonFree(state: AfternoonState, date: ISODate): boolean {
  if (state.dayFree?.date === date) return state.dayFree.free;
  if (weekdayIndex(date) < 5 && reviewDay(state, date)) return false;
  if (state.afternoonMode === 'tu_do') return true;
  const { timetables, afternoonMode } = state;
  if (!timetables || !afternoonMode) return false;
  const classes = Object.keys(timetables) as ClassId[];
  return classes.length > 0 && !classes.some((c) => hasTutoring({ timetables, afternoonMode, ...(state.weekCells ? { weekCells: state.weekCells } : {}) }, c, date));
}

/** Đợt kiểm tra 45 phút chung: hôm đó làm những môn nào. */
export interface CommonTest { entry: CalendarEntry; subjects: readonly ScoredSubjectId[]; last: boolean }
export function commonTestOn(state: DayState, date: ISODate): CommonTest | null {
  const entry = calendarOf(date).find((e) => e.id.startsWith('giua_ky') && date >= e.start && date <= e.end);
  if (!entry) return null;
  const days: ISODate[] = [];
  for (let d = entry.start; d <= entry.end; d = addDays(d, 1)) if (['school', 'half'].includes(dayKindFor(state, d))) days.push(d);
  days.splice(EXAM_TIMETABLE.length);
  const at = days.indexOf(date);
  if (at < 0) return null;
  const last = at === days.length - 1, before = EXAM_TIMETABLE.slice(0, at).flat();
  const subjects = last ? SCORED_SUBJECTS.filter((id) => !before.includes(id)) : EXAM_TIMETABLE[at] ?? [];
  return subjects.length > 0 ? { entry, subjects, last } : null;
}
/** Bài 45 phút làm ở các tiết 2, 3, 4 buổi sáng; ngày nào nhiều môn hơn thì các môn sau dồn vào tiết 4. */
export const TEST_PERIODS = [1, 2, 3] as const;
export function testsAt(state: DayState, date: ISODate, period: number): ScoredSubjectId[] {
  const at = TEST_PERIODS.indexOf(period as 1);
  if (at < 0) return [];
  const list = commonTestOn(state, date)?.subjects ?? [];
  return list.filter((_, i) => Math.min(i, TEST_PERIODS.length - 1) === at);
}

/** Tiết học của mọi lớp ở một ngày và một tiết (0–4 sáng, 5–7 chiều), theo đúng thời khóa biểu. Lớp tự học thì không có trong danh sách. */
export function lessonsAt(state: Pick<SchoolState, 'timetables' | 'teachers' | 'afternoonMode' | 'saturdayMorningClasses'> & Partial<Pick<SchoolState, 'weekCells' | 'teams' | 'students' | 'combos'>>, date: ISODate, period: number): Lesson[] {
  const weekday = weekdayIndex(date);
  if (weekday < 0 || isFlagPeriod(date, period) || isTalkPeriod(date, period) || papersOn(date) || (period >= 5 && (period > 6 || weekday > 4))) return [];
  if (isClassHour(state, date, period)) return (Object.keys(state.timetables) as ClassId[]).map((classId) => ({ classId, subject: CLASS_HOUR, teacher: state.teachers.find((t) => t.homeroomClass === classId) ?? null, substitute: false }));
  const teachers = teacherIndex(state.teachers);
  const out: Lesson[] = [], slot = slotOf(weekday, period), [test] = testsAt(state, date, period), changed = state.weekCells && Object.keys(state.weekCells).length > 0;
  const review = reviewPlan(state, date), rest = inSummer(date) || (period >= 5 && state.afternoonMode === 'tu_do');
  for (const [classId, cells] of Object.entries(state.timetables) as [ClassId, TimetableCell[]][]) {
    const own = review.get(classId)?.get(period);
    if (own) { const subject = getSubject(own.subject); out.push({ classId, subject, teacher: own.teacher, substitute: false, review: true }); continue; }
    if (rest) continue;
    const cell = changed ? cellOn(state, classId, date, slot) : cells[slot];
    if (test) { out.push({ classId, subject: getSubject(test), teacher: (cell?.teacherId && teachers.get(cell.teacherId)) || null, substitute: false, test: true }); continue; }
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
export function hasSportOn(state: Cells, classId: ClassId | null, date: ISODate): boolean {
  const weekday = weekdayIndex(date), cells = classId ? state.timetables[classId] : undefined;
  if (weekday < 0 || !cells || papersOn(date) || (isSeniorClass(classId) && reviewDay(state, date))) return false;
  for (let p = 0; p < PERIODS_PER_DAY; p++) if (!isTalkPeriod(date, p) && cellOn(state, classId as ClassId, date, slotOf(weekday, p))?.subject === 'the_chat') return true;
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

/** Mấy phút giải lao để đổi tiết, đổi thầy cô: tiết vừa xong và tiết sắp vào, đếm từ 0. `null` khi không phải lúc đó. */
export function changeover(minute: number, kind: DayKind, bells: Bells): { done: number; next: number; from: number; to: number } | null {
  if (kind !== 'school' && kind !== 'half') return null;
  const spans = [...bells.morning, ...(kind === 'school' ? bells.afternoon : [])], next = spans.findIndex(([from]) => from > minute), before = spans[next - 1], after = spans[next];
  return next > 0 && before && after && minute >= before[1] && after[0] - before[1] <= 10 ? { done: next - 1, next, from: before[1], to: after[0] } : null;
}

export type Phase = 'arrive' | 'review' | 'lesson' | 'break' | 'lunch' | 'afternoon' | 'ceremony' | 'dismiss' | 'closed';
export function phaseAt(minute: number, kind: DayKind, bells: Bells): Phase {
  if (kind === 'off' || kind === 'summer') return 'closed';
  const { review, morning, recess, noon, afternoon, leave } = bells, first = morning[0]?.[0] ?? review;
  if (minute < (kind === 'ceremony' ? first : review)) return 'arrive';
  if (kind === 'ceremony') return minute < recess[1] ? 'ceremony' : minute < noon ? 'break' : 'dismiss';
  if (minute < first) return 'review';
  if (minute < recess[0]) return 'lesson';
  if (minute < recess[1]) return 'break';
  if (minute < noon) return 'lesson';
  if (kind === 'half' || afternoon.length === 0) return minute < noon + (bells.linger ?? 0) ? 'break' : 'dismiss';
  if (minute < (afternoon[0]?.[0] ?? noon)) return 'lunch';
  if (minute < leave) return 'afternoon';
  return 'dismiss';
}

export function phaseLabel(minute: number, kind: DayKind, bells: Bells, date?: ISODate): string {
  const period = periodAt(minute, kind, bells), papers = date ? papersOn(date) : null;
  if (papers) {
    const phase = phaseAt(minute, kind, bells), paper = period === null ? undefined : papers[period];
    if (paper) return `THI ${getSubject(paper).name.toLocaleUpperCase('vi')}`;
    if (phase === 'review') return 'VÀO PHÒNG THI';
    if (phase === 'break') return minute < bells.noon ? 'GIỮA HAI MÔN THI' : 'THI XONG';
  }
  if (date && kind === 'school' && period === 0 && isFlagPeriod(date, 0)) return 'CHÀO CỜ';
  if (date && kind === 'school' && isTalkDay(date) && minute >= (bells.morning[TALK_PERIODS[0]]?.[0] ?? 0) && minute < (bells.morning[TALK_PERIODS[1]]?.[1] ?? 0)) return 'NÓI CHUYỆN 22/12';
  const change = papers ? null : changeover(minute, kind, bells);
  if (change) return `GIẢI LAO, CÒN ${Math.max(1, Math.ceil(change.to - minute))} PHÚT`;
  switch (phaseAt(minute, kind, bells)) {
    case 'arrive': return 'ĐẾN TRƯỜNG';
    case 'review': return 'TRUY BÀI';
    case 'lesson': return period === null ? 'CHUYỂN TIẾT' : `TIẾT ${period + 1}`;
    case 'afternoon': return period === null ? 'CHUYỂN TIẾT CHIỀU' : period === 7 ? 'CUỐI CHIỀU' : `PHỤ ĐẠO, TIẾT ${period - 4}`;
    case 'break': return 'RA CHƠI';
    case 'lunch': return 'NGHỈ TRƯA';
    case 'ceremony': return 'NGÀY LỄ';
    case 'dismiss': return minute < (kind === 'school' ? bells.leave : bells.noon) + 45 ? 'TAN HỌC' : minute < 18 * 60 ? 'BUỔI CHIỀU' : 'BUỔI TỐI';
    case 'closed': return kind === 'summer' ? 'NGHỈ HÈ' : 'NGÀY NGHỈ';
  }
}
