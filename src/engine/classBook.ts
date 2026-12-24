import { GAME_CONFIG } from '../config/gameConfig';
import { GRADES, LESSON_NOTES, TEST_NOTES } from '../data/classBook';
import type { BookLine, BookWeek, ClassId, FeedItem, LessonGrade, OffenceId, SchoolState, Student, SubjectId, Teacher } from '../types';
import { addDays } from '../utils/date';
import { clamp } from '../utils/format';
import type { ActionResult } from './actions';
import { bellsOf } from './bells';
import { enqueueEvent } from './eventQueue';
import { hashId } from './hash';
import { mondayOf, weekdayIndex } from './timetable';

const B = GAME_CONFIG.classBook;
export { mondayOf };

/** Tiết nào hôm nay em lỡ làm gì để bị ghi tên; em nền nếp kém thì dễ dính hơn. */
function offenceIn(state: SchoolState, s: Student, period: number, sleepy: boolean, calm: number): OffenceId | null {
  const day = s.id + state.date;
  if (sleepy && Math.floor(hashId(day, 24) * 5) === period) return 'ngu_gat';
  if (period === 5 && state.policies.nghi_trua === 'tu_do' && hashId(day, 74) < B.lateAfternoon) return 'vao_muon';
  const loose = clamp((74 - s.conduct) / 14, 0.1, 3.5) * (1 - calm * 0.5), roll = hashId(day, 75 + period);
  const phone = state.policies.dien_thoai === 'thu' ? 0.2 : state.policies.dien_thoai === 'tra_cuu' ? 2 : 1, snack = state.policies.an_vat === 'cam' ? 1.3 : 0.4;
  const parts: readonly [OffenceId, number][] = [['noi_chuyen', B.offence], ['dien_thoai', B.offence * 0.5 * phone], ['an_vat', B.offence * 0.5 * snack], ['quen_vo', B.offence * 0.4]];
  let edge = 0;
  for (const [id, weight] of parts) if (roll < (edge += weight * loose)) return id;
  return null;
}

export interface LessonFacts { classId: ClassId; subject: SubjectId; teacher: Teacher | null; period: number; mates: readonly Student[]; present: readonly Student[]; calm: number; hot: boolean; sleepy: (s: Student) => boolean }
/** Một dòng Sổ đầu bài, thầy cô ghi ngay khi hết tiết. */
export function writeLine(state: SchoolState, f: LessonFacts): BookLine {
  const salt = `${f.classId}-${state.date}-${f.period}`;
  const ten = f.present.flatMap((s): [string, OffenceId][] => { const what = offenceIn(state, s, f.period, f.sleepy(s), f.calm); return what ? [[s.id, what]] : []; }).slice(0, 3);
  const away = f.mates.length - f.present.length, kp = f.mates.filter((s) => !f.present.includes(s) && !(s.suspendedUntil && s.suspendedUntil > state.date) && !(s.restUntil && s.restUntil > state.date) && hashId(s.id + state.date, 92) < clamp((72 - s.conduct) / 60, 0.02, 0.5)).length;
  const t = f.teacher?.stats, skill = t ? (t.kyLuat * 0.4 + t.truyenCamHung * 0.3 + t.chuyenMon * 0.3) / 100 : 0.1, order = f.mates.reduce((sum, s) => sum + s.conduct, 0) / Math.max(1, f.mates.length) / 100;
  const trouble = clamp(0.55 - skill * 0.35 - order * 0.35 - f.calm * 0.08 + ten.length * 0.22 + kp * 0.05 + (f.hot ? 0.05 : 0), 0.004, 0.7), roll = hashId(salt, 71);
  const xl: LessonGrade = roll < trouble * 0.05 ? 'D' : roll < trouble * 0.24 ? 'C' : roll < trouble ? 'B' : 'A';
  return { o: weekdayIndex(state.date) * 8 + f.period, mon: f.subject, gv: f.teacher?.id ?? null, xl, cp: away - kp, kp, nx: Math.floor(hashId(salt, 72) * LESSON_NOTES[xl].length), ...(ten.length ? { ten } : {}) };
}
/** Dòng của tiết kiểm tra 45 phút: chỉ ghi sĩ số và nhận xét buổi làm bài. */
export function testLine(state: SchoolState, f: Pick<LessonFacts, 'classId' | 'subject' | 'teacher' | 'period' | 'mates' | 'present'>): BookLine {
  const salt = `${f.classId}-${state.date}-${f.period}`;
  return { o: weekdayIndex(state.date) * 8 + f.period, mon: f.subject, gv: f.teacher?.id ?? null, xl: 'A', cp: f.mates.length - f.present.length, kp: 0, nx: Math.floor(hashId(salt, 72) * TEST_NOTES.length), p45: true };
}
/** Thêm các dòng vừa ghi; mỗi lớp giữ tuần này và bốn tuần trước. Em bị ghi tên lần thứ ba trong tháng thì mất điểm Hạnh kiểm. */
export function fileLines(state: SchoolState, lines: readonly (readonly [ClassId, BookLine])[]): SchoolState {
  if (lines.length === 0) return state;
  const monday = mondayOf(state.date), classBooks = { ...state.classBooks }, thrice: string[] = [];
  for (const [classId, line] of lines) {
    const weeks = classBooks[classId] ?? [], [now, ...rest] = weeks;
    classBooks[classId] = now?.monday === monday ? [{ monday, lines: [...now.lines, line] }, ...rest] : [{ monday, lines: [line] }, ...weeks].slice(0, B.weeks);
    for (const [id] of line.ten ?? []) if (namedThisMonth(classBooks[classId] ?? [], id, state.date) === B.strikes) thrice.push(id);
  }
  let next: SchoolState = { ...state, classBooks };
  if (thrice.length === 0) return next;
  next = { ...next, students: next.students.map((s) => (thrice.includes(s.id) ? { ...s, conduct: clamp(s.conduct - B.strikeConduct, 0, 100) } : s)) };
  return (state.eventCooldowns['ghi_ten_nhieu'] ?? '') <= state.date ? enqueueEvent(next, { eventId: 'ghi_ten_nhieu', studentIds: [thrice[0] as string], teacherIds: [] }, B.strikeWait) : next;
}
/** Số lần một em bị ghi tên trong tháng của `date`. */
export const namedThisMonth = (weeks: readonly BookWeek[], id: string, date: string): number => weeks.reduce((sum, w) => sum + w.lines.reduce((n, l) => n + (l.ten && addDays(w.monday, Math.floor(l.o / 8)).slice(0, 7) === date.slice(0, 7) ? l.ten.filter(([who]) => who === id).length : 0), 0), 0);

const POINTS = new Map(GRADES.map((g) => [g.id, g.points]));
/** Điểm Sổ đầu bài của một tuần: tiết Tốt cộng, tiết Trung bình và Yếu trừ nặng, mỗi lần ghi tên trừ một điểm. */
export function weekPoints(week: BookWeek | undefined): number {
  if (!week || week.lines.length === 0) return 0;
  const total = week.lines.reduce((sum, l) => sum + (POINTS.get(l.xl) ?? 0), 0), named = week.lines.reduce((sum, l) => sum + (l.ten?.length ?? 0), 0);
  return Math.round((total / week.lines.length) * 10 - named);
}
export const isCleanWeek = (week: BookWeek | undefined): boolean => week !== undefined && week.lines.length >= B.cleanMin && week.lines.every((l) => l.xl === 'A' && !l.ten);
export const weekOf = (state: Pick<SchoolState, 'classBooks'>, classId: ClassId, monday: string): BookWeek | undefined => state.classBooks[classId]?.find((w) => w.monday === monday);

// ---------------------------------------------------------------------------
// Ký duyệt
// ---------------------------------------------------------------------------

/** Tuần đang chờ ký: tuần này từ lúc tan buổi học cuối tuần, còn đầu tuần thì là tuần trước. */
export function weekToSign(state: Pick<SchoolState, 'date' | 'minuteOfDay' | 'seed' | 'place'> & Partial<Pick<SchoolState, 'saturdayMorningClasses'>>): string {
  const day = weekdayIndex(state.date), monday = mondayOf(state.date);
  const last = state.saturdayMorningClasses ? 5 : 4;
  return day === -1 || day > last || (day === last && state.minuteOfDay >= bellsOf(state).noon) ? monday : addDays(monday, -7);
}
export function signProblem(state: SchoolState): string | null {
  const monday = weekToSign(state);
  if (!Object.values(state.classBooks).some((weeks) => weeks?.some((w) => w.monday === monday))) return 'Tuần này chưa có gì để ký.';
  return state.bookSigned.includes(monday) ? 'Đã ký. Tan học cuối tuần có sổ tuần mới.' : null;
}
/** Hiệu trưởng ký đều thì lớp nào cũng giữ sổ cẩn thận, và được cộng điểm khi đón Đoàn Thẩm định. */
export function signBooks(state: SchoolState): ActionResult {
  const problem = signProblem(state);
  if (problem) return { state, ok: false, message: problem };
  const bookSigned = [weekToSign(state), ...state.bookSigned].slice(0, 40);
  return { state: { ...state, bookSigned, students: state.students.map((s) => (s.classId ? { ...s, conduct: clamp(s.conduct + B.signConduct, 0, 100) } : s)) }, ok: true, message: `Đã ký Sổ đầu bài của ${Object.keys(state.classBooks).length} lớp.` };
}
/** Tỉ lệ tuần được ký trong tám tuần học gần nhất, 0–1. */
export function signingHabit(state: Pick<SchoolState, 'bookSigned' | 'date'>): number {
  const from = addDays(mondayOf(state.date), -7 * 8);
  return Math.min(1, state.bookSigned.filter((d) => d >= from).length / 7);
}

/** Sáng Thứ 2: cộng điểm Sổ đầu bài tuần trước, tìm lớp có tuần học Tốt. */
export function reviewBooks(state: SchoolState, classIds: readonly ClassId[]): { points: Map<ClassId, number>; clean: ClassId[]; feed: FeedItem[] } {
  const monday = addDays(mondayOf(state.date), -7), weeks = classIds.map((id) => [id, weekOf(state, id, monday)] as const);
  const clean = weeks.filter(([, w]) => isCleanWeek(w)).map(([id]) => id);
  return { points: new Map(weeks.map(([id, w]) => [id, weekPoints(w)])), clean, feed: clean.length ? [{ icon: 'le', text: `Lớp ${clean.join(', ')} đạt danh hiệu Tuần học Tốt — Sổ đầu bài Sạch.`, tone: 'tot' }] : [] };
}
