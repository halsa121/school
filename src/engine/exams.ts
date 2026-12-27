import type { ClassId, ExamMode, ExamPlan, Grade, Room, SchoolState, Student, Teacher } from '../types';
import { scoredIndex, getSubject } from '../data/subjects';
import { addDays, formatDate } from '../utils/date';
import type { ActionResult } from './actions';
import { groupByClass, seatMap } from './classLife';
import { compareClass } from './scheduler';
import { finalExamNear, papersOn, type FinalExam } from './timetable';
import { CLASS_SEATS } from './worldLayout';

/** Chốt phòng thi trước ngày thi đầu tiên bấy nhiêu ngày. */
const SPLIT_BEFORE = 3;
export const EXAM_MODES: readonly { id: ExamMode; name: string; effect: string; lift: number; risk: number }[] = [
  { id: 'theo_lop', name: 'Giữ nguyên lớp', effect: 'Quen chỗ nên điểm nhỉnh hơn, nhưng dễ nhắc bài', lift: 0.1, risk: 1.35 },
  { id: 'theo_ten', name: 'Số báo danh theo tên', effect: 'Trộn các lớp, ít quay cóp hơn', lift: 0, risk: 0.85 },
  { id: 'xen_lop', name: 'Ngồi xen kẽ các lớp', effect: 'Bạn cùng bàn khác lớp, gần như không nhắc bài được', lift: -0.05, risk: 0.55 },
];
const modeInfo = new Map(EXAM_MODES.map((m) => [m.id, m]));
export const examKey = (exam: FinalExam): string => `${exam.entry.id}|${exam.entry.start}`;
/** Đợt thi đang diễn ra hoặc sẽ bắt đầu trong ba ngày tới. */
export const examSeason = (state: Pick<SchoolState, 'date'>): FinalExam | null => finalExamNear(state.date, SPLIT_BEFORE);

type ExamState = Pick<SchoolState, 'date' | 'students' | 'rooms' | 'teachers' | 'seating' | 'examPlan'>;
const gradeOf = (classId: ClassId): Grade => Number(classId.slice(0, 2)) as Grade;
export const modeOf = (state: Pick<SchoolState, 'examPlan'>, grade: Grade): ExamMode => state.examPlan?.modes[grade] ?? 'theo_lop';
/** Các khối có từ hai lớp trở lên, phải chia phòng thi. */
export function splitGrades(state: Pick<SchoolState, 'students'>): Grade[] {
  const count = new Map<Grade, number>();
  for (const classId of groupByClass(state.students).keys()) count.set(gradeOf(classId), (count.get(gradeOf(classId)) ?? 0) + 1);
  return [...count].filter(([, n]) => n >= 2).map(([g]) => g).sort((a, b) => a - b);
}

export interface Examinee { student: Student; /** Số báo danh. */ code: string; seat: number }
export interface ExamRoom { room: Room; grade: Grade; /** Phòng thi số mấy của khối. */ order: number; list: Examinee[]; proctor: Teacher | null }
const byName = (a: Student, b: Student): number => {
  const last = (s: Student) => s.fullName.split(' ').slice(-1)[0] ?? '';
  return last(a).localeCompare(last(b), 'vi') || a.fullName.localeCompare(b.fullName, 'vi') || (a.id < b.id ? -1 : 1);
};

/** Danh sách phòng thi: ai ngồi phòng nào, bàn nào, thầy cô nào coi. */
export function examRooms(state: ExamState): ExamRoom[] {
  const classes = [...groupByClass(state.students)].sort((a, b) => compareClass(a[0], b[0])), home = new Map(state.rooms.flatMap((r) => (r.classId ? [[r.classId, r] as const] : []))), seats = seatMap(state.seating);
  const out: ExamRoom[] = [];
  for (const grade of [10, 11, 12] as const) {
    const mine = classes.filter(([id]) => gradeOf(id) === grade && home.has(id)), rooms = mine.flatMap(([id]) => home.get(id) ?? []);
    if (rooms.length === 0) continue;
    const mode = rooms.length < 2 ? 'theo_lop' : modeOf(state, grade), lists = mine.map(([, mates]) => [...mates].sort(byName));
    const all = mode === 'theo_ten' ? lists.flat().sort(byName) : mode === 'xen_lop' ? Array.from({ length: Math.max(...lists.map((l) => l.length)) }, (_, i) => lists.flatMap((l) => l[i] ?? [])).flat() : lists.flat();
    const code = new Map((mode === 'theo_lop' ? lists.flat() : lists.flat().sort(byName)).map((s, i) => [s.id, `${grade}${String(i + 1).padStart(3, '0')}`]));
    let at = 0;
    rooms.forEach((room, i) => {
      const size = mode === 'theo_lop' ? 0 : Math.min(CLASS_SEATS, Math.ceil((all.length - at) / (rooms.length - i)));
      const list = mode === 'theo_lop' ? lists[i] ?? [] : all.slice(at, at + size);
      at += size;
      out.push({ room, grade, order: i + 1, proctor: null, list: list.map((student, n) => ({ student, code: code.get(student.id) ?? '', seat: mode === 'theo_lop' ? seats.get(student.id)?.seat ?? n : n })) });
    });
  }
  return assignProctors(state, out);
}

/** Mỗi phòng một người coi: theo ý Hiệu trưởng trước, còn lại xoay vòng theo ngày, tránh chủ nhiệm của phòng và người dạy môn đang thi. */
function assignProctors(state: ExamState, rooms: ExamRoom[]): ExamRoom[] {
  const chosen = state.examPlan?.proctors ?? {}, busy = new Set<string>(), able = new Map(state.teachers.map((t) => [t.id, t]));
  for (const r of rooms) { const t = able.get(chosen[r.room.id] ?? ''); if (t && !busy.has(t.id)) { r.proctor = t; busy.add(t.id); } }
  const exam = finalExamNear(state.date, SPLIT_BEFORE), day = Math.max(0, exam?.days.findIndex((d) => d.date === state.date) ?? 0), groups = new Set((papersOn(state.date) ?? []).map((id) => getSubject(id).group));
  rooms.forEach((r, i) => {
    if (r.proctor) return;
    const free = state.teachers.filter((t) => !busy.has(t.id)), from = (day * 3 + i) % Math.max(1, free.length), turn = [...free.slice(from), ...free.slice(0, from)];
    const cost = (t: Teacher) => (t.homeroomClass === r.room.classId ? 2 : 0) + (groups.has(t.subjectGroup) ? 1 : 0);
    r.proctor = turn.sort((a, b) => cost(a) - cost(b))[0] ?? null;
    if (r.proctor) busy.add(r.proctor.id);
  });
  return rooms;
}

/** Điểm cộng thêm vì ngồi đúng lớp quen, hoặc phòng không có ai coi. */
export function examLift(state: SchoolState): (student: Student) => number {
  const lone = new Set(examRooms(state).filter((r) => !r.proctor).flatMap((r) => r.list.map((x) => x.student.id))), split = new Set(splitGrades(state));
  return (s) => (s.classId && split.has(gradeOf(s.classId)) ? modeInfo.get(modeOf(state, gradeOf(s.classId)))?.lift ?? 0 : 0) + (lone.has(s.id) ? 0.15 : 0);
}
/** Dễ xảy ra chuyện quay cóp tới đâu; 1 = như thường. */
export function cheatRisk(state: SchoolState): number {
  if (!papersOn(state.date)) return 1;
  const rooms = examRooms(state), split = splitGrades(state), strict = rooms.reduce((sum, r) => sum + (r.proctor?.stats.kyLuat ?? -40), 0) / Math.max(1, rooms.length);
  const mode = split.length === 0 ? 1 : split.reduce((sum, g) => sum + (modeInfo.get(modeOf(state, g))?.risk ?? 1), 0) / split.length;
  return mode * (1.4 - strict / 125);
}

// ---------------------------------------------------------------------------
// Chốt phòng thi
// ---------------------------------------------------------------------------

/** Đầu ngày: còn ba ngày là thi thì mở bảng chia phòng, khối nào cũng chỉ một lớp thì khỏi hỏi. */
export function openExamPlan(state: SchoolState): SchoolState {
  const exam = examSeason(state);
  if (!exam || state.students.length === 0 || addDays(state.date, SPLIT_BEFORE) !== exam.entry.start) return state;
  return { ...state, examPlan: { key: examKey(exam), modes: state.examPlan?.modes ?? {}, proctors: {}, done: splitGrades(state).length === 0 } };
}
export const examPlanOpen = (state: Pick<SchoolState, 'examPlan'>): boolean => state.examPlan !== null && !state.examPlan.done;

/** Đã phát đề môn đầu tiên thì không đổi phòng nữa. */
export function examLocked(state: SchoolState): boolean {
  const exam = examSeason(state);
  return !exam || state.date >= exam.entry.start;
}
function editPlan(state: SchoolState, change: (plan: ExamPlan) => ExamPlan, message: string): ActionResult {
  const exam = examSeason(state);
  if (!exam || examLocked(state)) return { state, ok: false, message: 'Đã vào thi, không đổi phòng được nữa.' };
  const key = examKey(exam), plan: ExamPlan = state.examPlan?.key === key ? state.examPlan : { key, modes: state.examPlan?.modes ?? {}, proctors: {}, done: true };
  return { state: { ...state, examPlan: change(plan) }, ok: true, message };
}
export const setExamMode = (state: SchoolState, grade: Grade, mode: ExamMode): ActionResult =>
  editPlan(state, (p) => ({ ...p, modes: { ...p.modes, [grade]: mode } }), `Khối ${grade}: ${modeInfo.get(mode)?.name.toLocaleLowerCase('vi') ?? ''}.`);
/** Đổi người coi thi; người đó đang coi phòng khác thì hai phòng đổi cho nhau. */
export function setProctor(state: SchoolState, roomId: string, teacherId: string): ActionResult {
  const rooms = examRooms(state), here = rooms.find((r) => r.room.id === roomId), there = rooms.find((r) => r.proctor?.id === teacherId), teacher = state.teachers.find((t) => t.id === teacherId);
  if (!here || !teacher) return { state, ok: false, message: 'Không tìm thấy phòng thi này.' };
  return editPlan(state, (p) => ({ ...p, proctors: { ...p.proctors, [roomId]: teacherId, ...(there && there !== here && here.proctor ? { [there.room.id]: here.proctor.id } : {}) } }), `${teacher.fullName} coi phòng thi ${here.order} khối ${here.grade}.`);
}
export const closeExamPlan = (state: SchoolState): ActionResult =>
  state.examPlan ? { state: { ...state, examPlan: { ...state.examPlan, done: true } }, ok: true, message: `Đã chốt phòng thi, ngày ${formatDate(examSeason(state)?.entry.start ?? state.date)} bắt đầu thi.` } : { state, ok: false, message: 'Chưa có đợt thi nào.' };

/** Môn vừa thi xong gần nhất, tính tới phút này trong ngày; dùng cho chuyện trò sau giờ thi. */
export function lastPaper(state: Pick<SchoolState, 'date' | 'students'>, done: number): { index: number; name: string } | null {
  const id = papersOn(state.date)?.[done - 1];
  return id ? { index: scoredIndex(id), name: getSubject(id).name } : null;
}
