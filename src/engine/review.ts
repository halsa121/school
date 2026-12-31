import { BLOCKS, GROUP_FALLBACK, REVIEW_CORE, REVIEW_ORDER, REVIEW_TURNS } from '../data/review';
import { getSubject } from '../data/subjects';
import { getMajor } from '../data/universities';
import type { ClassId, ISODate, SchoolState, ScoredSubjectId, Student, Teacher } from '../types';
import { diffDays } from '../utils/date';
import { coachSlots, teamDay } from './teamCore';
import { calendarOf, cellOn, dayKindFor, isFlagPeriod, isClassHour, slotOf, weekdayIndex, type DayState } from './timetable';

/** Lịch ôn thi đại học của khối 12: từ hôm thi xong Học kỳ II tới sát ngày thi Tốt nghiệp. */
export const isSeniorClass = (classId: ClassId | null | undefined): boolean => classId?.startsWith('12') === true;
/** Từ 01/06 khối 10 và 11 đã nghỉ hè, chỉ còn khối 12 tới trường. */
export const inSummer = (date: ISODate): boolean => { const month = date.slice(5, 7); return month === '06' || month === '07' || month === '08'; };

type Classes = Partial<Pick<SchoolState, 'timetables'>>;
/** Đang trong đợt ôn thi, tính cả Chủ nhật xen giữa. */
export function reviewSeason(state: Classes, date: ISODate): boolean {
  const month = date.slice(5, 7);
  if ((month !== '05' && month !== '06') || !state.timetables) return false;
  const span = calendarOf(date).find((e) => e.id === 'on_thi_dh');
  return span !== undefined && date >= span.start && date <= span.end && Object.keys(state.timetables).some((c) => isSeniorClass(c as ClassId));
}
/** Hôm đó khối 12 có buổi ôn: Thứ 2 tới Thứ 6 cả ngày, Thứ 7 buổi sáng nếu trường học Thứ 7. */
export function reviewDay(state: Classes & Partial<Pick<SchoolState, 'saturdayMorningClasses'>>, date: ISODate): boolean {
  if (!reviewSeason(state, date)) return false;
  const day = weekdayIndex(date);
  return day >= 0 && (day < 5 || state.saturdayMorningClasses === true);
}
/** Ngày ôn thi giữa hè: cả trường chỉ có khối 12. */
export const summerReview = (state: Parameters<typeof reviewDay>[0], date: ISODate): boolean => inSummer(date) && reviewDay(state, date);
/** Giữa hè thì khối 10, 11 và em không đủ điều kiện dự thi đều ở nhà, trừ em có buổi ôn đội tuyển. */
export const onBreak = (state: SchoolState, s: Pick<Student, 'id' | 'classId' | 'records'>): boolean =>
  summerReview(state, state.date) && (!isSeniorClass(s.classId) || s.records.at(-1)?.verdict === 'khong_du') && !teamDay(state).train.has(s.id);
/** Số em đi học hôm nay, chưa trừ em nghỉ ốm. */
export const headcount = (state: SchoolState): number => (summerReview(state, state.date) ? state.students.filter((s) => !onBreak(state, s)).length : state.students.length);

// ---------------------------------------------------------------------------
// Hôm nay lớp nào ôn môn gì, ai dạy
// ---------------------------------------------------------------------------

/** Môn ôn của một lớp: Toán, Văn thi Tốt nghiệp bắt buộc, thêm những môn thuộc khối xét tuyển mà nhiều em trong lớp đã chọn. */
export function reviewSubjects(state: Pick<SchoolState, 'combos'>, classId: ClassId, mates: readonly Pick<Student, 'wishes'>[]): ScoredSubjectId[] {
  const votes = new Map<ScoredSubjectId, number>(), vote = (list: readonly ScoredSubjectId[], n: number) => { for (const id of list) if (!REVIEW_CORE.includes(id)) votes.set(id, (votes.get(id) ?? 0) + n); };
  for (const s of mates) s.wishes?.picks.forEach((w, i) => vote(BLOCKS[getMajor(w.major)?.field ?? 'toan_dien'], 3 - i));
  if (votes.size === 0) vote(GROUP_FALLBACK[state.combos[classId] ?? 'chung'], 1);
  return [...votes].sort((a, b) => b[1] - a[1] || REVIEW_ORDER.indexOf(a[0]) - REVIEW_ORDER.indexOf(b[0])).slice(0, 4).map(([id]) => id);
}
export interface ReviewLesson { subject: ScoredSubjectId; teacher: Teacher | null }
type Plan = ReadonlyMap<ClassId, ReadonlyMap<number, ReviewLesson>>;
type Source = DayState & Pick<SchoolState, 'timetables' | 'teachers'> & Partial<Pick<SchoolState, 'weekCells' | 'students' | 'combos' | 'afternoonMode'>>;
const NONE: Plan = new Map();
let kept: { from: Source; date: ISODate; plan: Plan }[] = [];
const same = (a: Source, b: Source): boolean => a.timetables === b.timetables && a.teachers === b.teachers && a.weekCells === b.weekCells && a.students === b.students && a.combos === b.combos && a.saturdayMorningClasses === b.saturdayMorningClasses && a.teams === b.teams && a.afternoonMode === b.afternoonMode;

/** Lịch ôn của mọi lớp 12 trong một ngày. Mỗi ca hai tiết một môn, không thầy cô nào đứng hai lớp cùng lúc. */
export function reviewPlan(state: Source, date: ISODate): Plan {
  if (!reviewDay(state, date)) return NONE;
  const known = kept.find((k) => k.date === date && same(k.from, state));
  if (known) return known.plan;
  const plan = buildPlan(state, date);
  kept = [{ from: state, date, plan }, ...kept].slice(0, 12);
  return plan;
}
function buildPlan(state: Source, date: ISODate): Plan {
  const kind = dayKindFor(state, date), day = weekdayIndex(date), out = new Map<ClassId, Map<number, ReviewLesson>>();
  if (kind !== 'school' && kind !== 'half') return NONE;
  const ids = Object.keys(state.timetables) as ClassId[], seniors = ids.filter(isSeniorClass).sort(), others = inSummer(date) ? [] : ids.filter((c) => !isSeniorClass(c));
  const mates = new Map<ClassId, Student[]>(seniors.map((c) => [c, []]));
  for (const s of state.students ?? []) if (s.classId) mates.get(s.classId)?.push(s);
  const cycles = new Map(seniors.map((c, i) => {
    const extra = reviewSubjects({ combos: state.combos ?? {} }, c, mates.get(c) ?? []);
    // Mỗi ngày nhích ba ca trong vòng tám ca, để không hôm nào cũng mở đầu bằng một môn.
    return [c, { at: i * 2 + diffDays('2028-05-01', date) * 3, list: [REVIEW_CORE[0], extra[0], REVIEW_CORE[1], extra[1] ?? extra[0], REVIEW_CORE[0], extra[2] ?? extra[0], REVIEW_CORE[1], extra[3] ?? extra[1]].filter((x): x is ScoredSubjectId => x !== undefined) }] as const;
  }));
  const staff = state.teachers.filter((t) => !t.suspended);
  for (const [turn, all] of REVIEW_TURNS.entries()) {
    const periods = all.filter((p) => (p < 5 || kind === 'school') && !isFlagPeriod(date, p) && !isClassHour(state, date, p));
    if (periods.length === 0) continue;
    // Trước 01/06 khối 10, 11 vẫn học bình thường: ai đang có tiết ở đó thì không gọi sang ôn.
    const busy = new Set(others.flatMap((c) => periods.flatMap((p) => (p >= 5 && state.afternoonMode === 'tu_do' ? [] : cellOn(state, c, date, slotOf(day, p))?.teacherId ?? []))));
    // Buổi chiều nào dạy đội tuyển thì thầy cô cũng không nhận lớp ôn.
    if (state.teams) for (const t of staff) if (periods.some((p) => coachSlots({ teams: state.teams as SchoolState['teams'] }).has(`${t.id}|${slotOf(day, p)}`))) busy.add(t.id);
    for (const classId of seniors) {
      const cycle = cycles.get(classId);
      if (!cycle) continue;
      // Cả ngày không ôn lại môn đã ôn, trừ khi hết môn hoặc hết người dạy.
      const today = new Set([...(out.get(classId)?.values() ?? [])].map((l) => l.subject)), order = cycle.list.map((_, i) => cycle.list[(cycle.at + turn + i) % cycle.list.length] as ScoredSubjectId);
      const wanted = [...new Set([...order.filter((x) => !today.has(x)), ...order])];
      const free = (id: ScoredSubjectId) => { const able = staff.filter((t) => t.subjectGroup === getSubject(id).group && !busy.has(t.id)); return able.find((t) => t.assignedClasses.includes(classId)) ?? able[0] ?? null; };
      const subject = wanted.find((id) => free(id) !== null) ?? wanted[0];
      if (!subject) continue;
      const teacher = free(subject);
      if (teacher) busy.add(teacher.id);
      const mine = out.get(classId) ?? new Map<number, ReviewLesson>();
      for (const p of periods) mine.set(p, { subject, teacher });
      out.set(classId, mine);
    }
  }
  return out;
}
/** Thầy cô phải tới trường trong một ngày ôn giữa hè: người có tiết ôn, chủ nhiệm khối 12 và người dạy đội tuyển. */
export function reviewStaff(state: SchoolState): ReadonlySet<string> {
  const teaching = [...reviewPlan(state, state.date).values()].flatMap((m) => [...m.values()].flatMap((l) => (l.teacher ? [l.teacher.id] : [])));
  return new Set([...teaching, ...state.teachers.filter((t) => isSeniorClass(t.homeroomClass)).map((t) => t.id), ...state.teams.squads.flatMap((q) => (q.coachId && !q.done ? [q.coachId] : []))]);
}
