import { GAME_CONFIG } from '../config/gameConfig';
import { COMBOS, getCombo, planOf } from '../data/combos';
import { SCORED_SUBJECTS, fieldIndexes, getSubject, isNearGroup, scoredIndex, type SubjectDef } from '../data/subjects';
import { mean } from './grades';
import type { AfternoonMode, ClassId, ComboId, ISODate, SchoolState, ScoredSubjectId, Student, SubjectId, Teacher, TimetableCell } from '../types';
import type { ActionResult } from './actions';
import { groupByClass } from './classLife';
import { formatDate } from '../utils/date';
import { Rng } from './rng';
import { coachSlots } from './teamCore';
import { FLAG_SLOT, PERIODS_PER_DAY, TUTOR_PERIODS, slotOf } from './slots';
import { classHourSlot, mondayOf } from './timetable';

export const CELLS = 6 * PERIODS_PER_DAY;
export const WEEKDAY_NAMES = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'] as const;
export const slotLabel = (slot: number): string => {
  const period = slot % PERIODS_PER_DAY;
  return `${WEEKDAY_NAMES[Math.floor(slot / PERIODS_PER_DAY)] ?? ''}, tiết ${period < 5 ? period + 1 : `${period - 4} chiều`}`;
};

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const weekdaySlots = (days: readonly number[], periods: readonly number[]) => days.flatMap((d) => periods.map((p) => slotOf(d, p)));
/** Hai khối giờ chính khóa xếp riêng, khớp với hai cột `weekly` của môn học. */
const SECTIONS: readonly (readonly number[])[] = [
  weekdaySlots(range(5), range(5)).filter((s) => s !== FLAG_SLOT),
  weekdaySlots([5], range(4)),
];
/** Các ô buổi chiều có thể mở phụ đạo. */
const TUTOR_SLOTS = weekdaySlots(range(5), TUTOR_PERIODS);
export const isTutorSlot = (slot: number): boolean => TUTOR_SLOTS.includes(slot);
/** Ô có thật sự được dạy với cách tổ chức hiện tại không. */
export function slotActive(slot: number, mode: AfternoonMode, saturday: boolean): boolean {
  if (slot === FLAG_SLOT || slot === classHourSlot({ saturdayMorningClasses: saturday })) return false;
  const weekday = Math.floor(slot / PERIODS_PER_DAY), period = slot % PERIODS_PER_DAY;
  return weekday === 5 ? saturday && period < 5 : period < 5 || (mode !== 'tu_do' && period < 7);
}
/** Số buổi phụ đạo mỗi tuần của một lớp theo từng chế độ. */
export const TUTOR_DAYS: Record<AfternoonMode, number> = { tu_do: 0, chinh_khoa: 3, tang_cuong: 5 };

/** Thỉnh giảng và Hiệu phó chỉ dạy ít tiết mỗi tuần. */
export const periodCap = (t: Pick<Teacher, 'id' | 'contract' | 'maternity'>, posts: SchoolState['posts'] = {}): number => (t.maternity?.light && t.maternity.stage === 'con_nho' ? GAME_CONFIG.maternity.nursing.periods : t.contract.kind === 'thinh_giang' ? GAME_CONFIG.career.guestPeriods : posts.hieu_pho_cm === t.id || posts.hieu_pho_pt === t.id ? GAME_CONFIG.posts.deputyPeriods : CELLS);
export type Needs = Partial<Record<ClassId, readonly ScoredSubjectId[]>>;
interface Lesson { classId: ClassId; subject: SubjectId; teacherId: string | null }

/**
 * Xếp thời khóa biểu mọi lớp, không giáo viên nào đứng hai lớp cùng lúc.
 * Chia người dạy theo tải trước, rồi tô màu cạnh đồ thị hai phía lớp – giáo viên: mỗi màu là một tiết,
 * đổi màu theo đường xen kẽ nên luôn xếp vừa khi không ai quá số tiết của tuần.
 */
export function buildTimetables(classes: readonly ClassId[], teachers: readonly Teacher[], seed: number, { posts = {}, combos = {}, afternoonMode = 'chinh_khoa', needs = {}, away = new Set() }: Partial<Pick<SchoolState, 'posts' | 'combos' | 'afternoonMode'>> & { needs?: Needs; away?: ReadonlySet<string> } = {}): Partial<Record<ClassId, TimetableCell[]>> {
  const rng = new Rng(seed ^ 0x51ab3c7);
  const out: Partial<Record<ClassId, TimetableCell[]>> = {};
  for (const c of classes) out[c] = range(CELLS).map(() => ({ subject: null, teacherId: null }));
  const load = new Map<string, number[]>(teachers.map((t) => [t.id, [0, 0]]));
  const total = (t: Teacher) => (load.get(t.id) ?? []).reduce((a, b) => a + b, 0);
  const sections: Lesson[][] = SECTIONS.map(() => []);

  // Lớp càng ít người dạy càng được xếp trước.
  const staffOf = new Map(classes.map((c) => [c, teachers.filter((t) => t.assignedClasses.includes(c))]));
  const order = [...classes].sort((a, b) => (staffOf.get(a)?.length ?? 0) - (staffOf.get(b)?.length ?? 0) || (a < b ? -1 : 1));
  for (const classId of order) {
    const subjects = [...planOf(combos[classId])].sort((a, b) => b.weekly[0] - a.weekly[0]);
    const staff = staffOf.get(classId) ?? [];
    for (const subject of subjects) {
      const own = staff.filter((t) => t.subjectGroup === subject.group), near = staff.filter((t) => isNearGroup(t.subjectGroup, subject.group));
      let main: Teacher | null = null;
      subject.weekly.forEach((count, section) => {
        const free = (t: Teacher) => (load.get(t.id)?.[section] ?? 0) < (SECTIONS[section]?.length ?? 0) && total(t) < periodCap(t, posts);
        for (let k = 0; k < count; k++) {
          const pick = (pool: readonly Teacher[]) => pool.filter(free).sort((a, b) => total(a) - total(b) || b.stats.chuyenMon - a.stats.chuyenMon)[0] ?? null;
          const teacher: Teacher | null = main && free(main) ? main : pick(own) ?? pick(near) ?? pick(staff);
          if (teacher) { const mine = load.get(teacher.id) as number[]; mine[section] = (mine[section] ?? 0) + 1; main ??= teacher; }
          sections[section]?.push({ classId, subject: subject.id, teacherId: teacher?.id ?? null });
        }
      });
    }
  }
  sections.forEach((lessons, i) => colorLessons(out, rng.shuffle(lessons), SECTIONS[i] as readonly number[]));
  polish(out, rng);
  planTutoring(out, teachers, { posts, afternoonMode, needs, away });
  return out;
}

/** Thứ tự ưu tiên phụ đạo của một lớp: môn nào cả lớp đang yếu thì trước, ba môn thi chung nhỉnh hơn một chút. */
export function tutorNeeds(state: Pick<SchoolState, 'students' | 'combos'>): Needs {
  const out: Needs = {};
  for (const [classId, mates] of groupByClass(state.students)) {
    const field = state.combos[classId] ? getCombo(state.combos[classId] as ComboId).field : null;
    const lack = (id: ScoredSubjectId) => mean(mates.map((s) => s.mastery[scoredIndex(id)] ?? 5)) - (id === 'toan' || id === 'van' || id === 'anh' ? 1.1 : getSubject(id).field === field ? 0.6 : 0);
    out[classId] = [...SCORED_SUBJECTS].map((id) => ({ id, n: lack(id) })).sort((a, b) => a.n - b.n).map((x) => x.id);
  }
  return out;
}
/** Xếp phụ đạo buổi chiều: mỗi buổi một môn, hai tiết liền; các lớp lệch ngày nhau để thầy cô xoay được. */
function planTutoring(out: Partial<Record<ClassId, TimetableCell[]>>, teachers: readonly Teacher[], { posts, afternoonMode, needs, away }: { posts: SchoolState['posts']; afternoonMode: AfternoonMode; needs: Needs; away: ReadonlySet<string> }): void {
  const count = TUTOR_DAYS[afternoonMode], load = new Map<string, number>(), taken = new Set<string>();
  if (count === 0) return;
  for (const cells of Object.values(out)) for (const c of cells ?? []) if (c.teacherId) load.set(c.teacherId, (load.get(c.teacherId) ?? 0) + 1);
  (Object.keys(out) as ClassId[]).sort(compareClass).forEach((classId, i) => {
    const cells = out[classId] as TimetableCell[], days = count === 5 ? range(5) : (i % 2 === 0 ? [0, 2, 4] : [1, 3, 4]).slice(0, count);
    const staff = teachers.filter((t) => t.assignedClasses.includes(classId)), left = [...(needs[classId] ?? (['toan', 'anh', 'van', 'ly', 'hoa'] as const))];
    for (const day of days) {
      const slots = TUTOR_PERIODS.map((p) => slotOf(day, p)), free = (t: Teacher) => slots.every((s) => !taken.has(`${t.id}|${s}`) && !away.has(`${t.id}|${s}`)) && (load.get(t.id) ?? 0) + slots.length <= periodCap(t, posts);
      const pick = left.slice(0, 7).flatMap((id) => { const t = staff.filter((x) => x.subjectGroup === getSubject(id).group && free(x)).sort((a, b) => (load.get(a.id) ?? 0) - (load.get(b.id) ?? 0))[0]; return t ? [{ id, t }] : []; })[0];
      if (!pick) continue;
      left.splice(left.indexOf(pick.id), 1);
      load.set(pick.t.id, (load.get(pick.t.id) ?? 0) + slots.length);
      for (const s of slots) { cells[s] = { subject: pick.id, teacherId: pick.t.id }; taken.add(`${pick.t.id}|${s}`); }
    }
  });
}
/** Mọi thứ cần để xếp lịch cho trường này. */
const planFor = (state: SchoolState) => ({ posts: state.posts, combos: state.combos, afternoonMode: state.afternoonMode, needs: tutorNeeds(state), away: coachSlots(state) });
export const freshTimetables = (state: SchoolState, seed: number, classes: readonly ClassId[] = activeClassIds(state)): SchoolState['timetables'] => buildTimetables(classes, state.teachers, seed, planFor(state));
/** Đổi chế độ buổi chiều: chỉ xếp lại phụ đạo, các tiết sáng giữ nguyên. */
export function setAfternoon(state: SchoolState, mode: AfternoonMode): ActionResult {
  if (mode === state.afternoonMode) return { state, ok: true, message: 'Buổi chiều vẫn như cũ.' };
  const next = { ...state, afternoonMode: mode }, timetables: SchoolState['timetables'] = {};
  for (const [classId, cells] of Object.entries(state.timetables) as [ClassId, TimetableCell[]][]) timetables[classId] = cells.map((c, s) => (s % PERIODS_PER_DAY >= 5 ? { subject: null, teacherId: null } : c));
  planTutoring(timetables, state.teachers, planFor(next));
  // Những tiết sáng đổi riêng một tuần vẫn giữ; chỉ phần phụ đạo được xếp lại.
  const weekCells = Object.fromEntries((Object.entries(state.weekCells) as [ClassId, Record<ISODate, Record<number, TimetableCell>>][]).map(([id, weeks]) => [id, Object.fromEntries(Object.entries(weeks).map(([w, own]) => [w, Object.fromEntries(Object.entries(own).filter(([s]) => Number(s) % PERIODS_PER_DAY < 5))]))]));
  return { state: { ...next, timetables, weekCells }, ok: true, message: mode === 'tu_do' ? 'Buổi chiều các lớp được nghỉ.' : `Mỗi lớp phụ đạo ${TUTOR_DAYS[mode]} buổi chiều mỗi tuần.` };
}
/** Học hoặc nghỉ sáng Thứ 7; nghỉ thì Sinh hoạt lớp dời về tiết cuối sáng Thứ 6. */
export const setSaturday = (state: SchoolState, on: boolean): ActionResult => ({ state: repairTimetables({ ...state, saturdayMorningClasses: on }), ok: true, message: on ? 'Thứ 7 học buổi sáng, tiết cuối là Sinh hoạt lớp.' : 'Thứ 7 được nghỉ, Sinh hoạt lớp dời về tiết 5 Thứ 6.' });

/** Tô màu cạnh: mỗi tiết học là cạnh nối lớp với giáo viên, màu là ô giờ. */
function colorLessons(out: Partial<Record<ClassId, TimetableCell[]>>, lessons: readonly Lesson[], slots: readonly number[]): void {
  const byClass = new Map<string, Map<number, Lesson>>(), byTeacher = new Map<string, Map<number, Lesson>>();
  const table = (map: typeof byClass, key: string) => { let m = map.get(key); if (!m) map.set(key, (m = new Map())); return m; };
  const freeSlot = (m: Map<number, Lesson>) => slots.find((s) => !m.has(s));
  // Tiết tự học không vướng giáo viên nào nên xếp sau cùng.
  for (const lesson of [...lessons].sort((a, b) => Number(a.teacherId === null) - Number(b.teacherId === null))) {
    const mine = table(byClass, lesson.classId);
    const a = freeSlot(mine);
    if (a === undefined) continue;
    if (lesson.teacherId === null) { mine.set(a, lesson); continue; }
    const theirs = table(byTeacher, lesson.teacherId);
    const both = slots.find((s) => !mine.has(s) && !theirs.has(s));
    if (both !== undefined) { mine.set(both, lesson); theirs.set(both, lesson); continue; }
    const b = freeSlot(theirs);
    if (b === undefined) { mine.set(a, { ...lesson, teacherId: null }); continue; }
    // `a` trống ở lớp, `b` trống ở giáo viên: đổi a ↔ b dọc đường xen kẽ xuất phát từ giáo viên.
    const path: Lesson[] = [];
    let node: 'teacher' | 'class' = 'teacher', key = lesson.teacherId, color = a;
    for (let guard = 0; guard < 4000; guard++) {
      const edge = (node === 'teacher' ? byTeacher : byClass).get(key)?.get(color);
      if (!edge) break;
      path.push(edge);
      if (node === 'teacher') { node = 'class'; key = edge.classId; }
      else if (edge.teacherId) { node = 'teacher'; key = edge.teacherId; }
      else break;
      color = color === a ? b : a;
    }
    const colors = path.map((_, i) => (i % 2 === 0 ? a : b));
    path.forEach((e, i) => { byClass.get(e.classId)?.delete(colors[i] as number); if (e.teacherId) byTeacher.get(e.teacherId)?.delete(colors[i] as number); });
    path.forEach((e, i) => { const next = colors[i] === a ? b : a; table(byClass, e.classId).set(next, e); if (e.teacherId) table(byTeacher, e.teacherId).set(next, e); });
    mine.set(a, lesson);
    theirs.set(a, lesson);
  }
  for (const [classId, cells] of byClass) for (const [slot, l] of cells) (out[classId as ClassId] as TimetableCell[])[slot] = { subject: l.subject, teacherId: l.teacherId };
}

/** Điểm trừ của một lớp: môn lặp quá nhiều trong ngày, thể dục giữa trưa, tiết đôi bị xé lẻ. */
function penalty(cells: readonly TimetableCell[]): number {
  let score = 0;
  for (let day = 0; day < 5; day++) {
    const seen = new Map<SubjectId, number[]>();
    for (let p = 0; p < PERIODS_PER_DAY; p++) {
      const subject = cells[slotOf(day, p)]?.subject;
      if (subject) { const list = seen.get(subject); if (list) list.push(p); else seen.set(subject, [p]); }
    }
    for (const [subject, periods] of seen) {
      const morning = periods.filter((p) => p < 5);
      if (morning.length > 2) score += 8;
      if (morning.length === 2 && Math.abs((morning[1] as number) - (morning[0] as number)) > 1) score += 3;
      if (periods.length > 2) score += 2;
      if (subject === 'the_chat' || subject === 'quoc_phong') score += periods.filter((p) => p >= 3).length * 4;
    }
    if (seen.has('the_chat') && seen.has('quoc_phong')) score += 2;
  }
  return score;
}
/** Đổi cặp tiết trong từng lớp cho gọn, chỉ nhận khi không ai bị trùng giờ. */
function polish(tables: Partial<Record<ClassId, TimetableCell[]>>, rng: Rng): void {
  const busy = new Set<string>();
  for (const cells of Object.values(tables)) cells?.forEach((c, slot) => { if (c.teacherId) busy.add(`${c.teacherId}|${slot}`); });
  for (const cells of Object.values(tables)) {
    if (!cells) continue;
    let score = penalty(cells);
    for (let i = 0; i < 500 && score > 0; i++) {
      const section = SECTIONS[0] as readonly number[];
      const s = rng.pick(section), t = rng.pick(section), x = cells[s] as TimetableCell, y = cells[t] as TimetableCell;
      if (s === t || x.subject === y.subject) continue;
      if ((x.teacherId !== y.teacherId) && ((x.teacherId && busy.has(`${x.teacherId}|${t}`)) || (y.teacherId && busy.has(`${y.teacherId}|${s}`)))) continue;
      cells[s] = y; cells[t] = x;
      const next = penalty(cells);
      if (next > score) { cells[s] = x; cells[t] = y; continue; }
      score = next;
      if (x.teacherId !== y.teacherId) {
        if (x.teacherId) { busy.delete(`${x.teacherId}|${s}`); busy.add(`${x.teacherId}|${t}`); }
        if (y.teacherId) { busy.delete(`${y.teacherId}|${t}`); busy.add(`${y.teacherId}|${s}`); }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Kiểm tra trùng giờ và chỉnh tay
// ---------------------------------------------------------------------------

type Tables = Pick<SchoolState, 'timetables'>;
/** Thời khóa biểu của mọi lớp trong tuần bắt đầu từ `monday`, đã gộp những tiết chỉ đổi riêng tuần ấy. */
export function weekTables(state: Pick<SchoolState, 'timetables' | 'weekCells'>, monday: ISODate): SchoolState['timetables'] {
  const out = { ...state.timetables };
  for (const [classId, weeks] of Object.entries(state.weekCells) as [ClassId, Record<ISODate, Record<number, TimetableCell>>][]) {
    const own = weeks[monday], base = out[classId];
    if (own && base) out[classId] = base.map((c, s) => own[s] ?? c);
  }
  return out;
}
/** Lớp khác đang có giáo viên này ở đúng ô giờ đó. */
export function clashAt(state: Tables, teacherId: string, slot: number, exceptClass: ClassId): ClassId | null {
  for (const [classId, cells] of Object.entries(state.timetables) as [ClassId, TimetableCell[]][]) if (classId !== exceptClass && cells[slot]?.teacherId === teacherId) return classId;
  return null;
}
/** Mọi cặp trùng giờ còn trong thời khóa biểu; bình thường luôn rỗng. */
export function allClashes(state: Tables): { teacherId: string; slot: number; classes: ClassId[] }[] {
  const seen = new Map<string, ClassId[]>();
  for (const [classId, cells] of Object.entries(state.timetables) as [ClassId, TimetableCell[]][]) cells.forEach((c, slot) => { if (c.teacherId) { const key = `${c.teacherId}|${slot}`; seen.set(key, [...(seen.get(key) ?? []), classId]); } });
  return [...seen].filter(([, list]) => list.length > 1).map(([key, classes]) => { const [teacherId = '', slot = '0'] = key.split('|'); return { teacherId, slot: Number(slot), classes }; });
}

const EMPTY: TimetableCell = { subject: null, teacherId: null };
/** Ghi các ô mới: `monday` là tuần chỉ đổi riêng, bỏ trống là đổi mọi tuần. */
function withCells(state: SchoolState, classId: ClassId, changes: ReadonlyMap<number, TimetableCell>, monday?: ISODate): SchoolState {
  if (monday) { const weeks = state.weekCells[classId] ?? {}; return { ...state, weekCells: { ...state.weekCells, [classId]: { ...weeks, [monday]: { ...weeks[monday], ...Object.fromEntries(changes) } } } }; }
  const cells = [...(state.timetables[classId] ?? range(CELLS).map(() => EMPTY))], weekCells = { ...state.weekCells };
  for (const [slot, cell] of changes) cells[slot] = cell;
  // Đổi cho mọi tuần thì những chỗ đổi riêng ở đúng ô ấy hết hiệu lực.
  if (weekCells[classId]) weekCells[classId] = Object.fromEntries(Object.entries(weekCells[classId] ?? {}).map(([week, own]) => [week, Object.fromEntries(Object.entries(own).filter(([slot]) => !changes.has(Number(slot))))]));
  return { ...state, timetables: { ...state.timetables, [classId]: cells }, weekCells };
}
/** Bỏ các tuần đã qua. */
export function pruneWeeks(state: SchoolState): SchoolState {
  const monday = mondayOf(state.date), all = Object.entries(state.weekCells) as [ClassId, Record<ISODate, Record<number, TimetableCell>>][];
  if (!all.some(([, weeks]) => Object.keys(weeks).some((w) => w < monday))) return state;
  return { ...state, weekCells: Object.fromEntries(all.map(([id, weeks]) => [id, Object.fromEntries(Object.entries(weeks).filter(([w]) => w >= monday))])) };
}
const teacherName = (state: SchoolState, id: string | null) => state.teachers.find((t) => t.id === id)?.fullName ?? 'Giáo viên';
const ahead = new WeakMap<SchoolState, SchoolState>();
/** Nếp buổi chiều, Thứ 7 đã hẹn thì có hiệu lực từ Thứ 2 của tuần `monday`. */
export function settleRhythm(state: SchoolState, monday: ISODate): SchoolState {
  if (!state.rhythm || monday < state.rhythm.from) return state;
  const kept = ahead.get(state);
  if (kept) return kept;
  const { rhythm, ...rest } = state;
  let next = setAfternoon(rest as SchoolState, rhythm.afternoonMode).state;
  if (next.saturdayMorningClasses !== rhythm.saturdayMorningClasses) next = setSaturday(next, rhythm.saturdayMorningClasses).state;
  ahead.set(state, next);
  return next;
}
/** Nhìn lịch theo một tuần: các hàm kiểm tra trùng giờ đọc đúng tuần đó. */
export const inWeek = (input: SchoolState, monday?: ISODate): SchoolState => { const state = monday ? settleRhythm(input, monday) : input; return monday && Object.keys(state.weekCells).length > 0 ? { ...state, timetables: weekTables(state, monday) } : state; };

/** Đặt môn và người dạy vào một ô. Trùng giờ thì chặn và nói rõ trùng với lớp nào. */
export function setCell(state: SchoolState, classId: ClassId, slot: number, cell: TimetableCell, monday?: ISODate): ActionResult {
  if (slot === FLAG_SLOT) return { state, ok: false, message: 'Tiết 1 Thứ 2 dành cho chào cờ, không xếp môn khác được.' };
  if (slot === classHourSlot(state)) return { state, ok: false, message: 'Tiết cuối tuần dành cho Sinh hoạt lớp với chủ nhiệm.' };
  if (cell.teacherId) {
    if (state.teachers.find((t) => t.id === cell.teacherId)?.suspended) return { state, ok: false, message: `${teacherName(state, cell.teacherId)} đang nghỉ, chưa đứng lớp được.` };
    const clash = clashAt(inWeek(state, monday), cell.teacherId, slot, classId);
    if (clash) return { state, ok: false, message: `${teacherName(state, cell.teacherId)} đang dạy lớp ${clash} vào ${slotLabel(slot)}.` };
    if (coachSlots(state).has(`${cell.teacherId}|${slot}`)) return { state, ok: false, message: `${teacherName(state, cell.teacherId)} đang ôn đội tuyển vào ${slotLabel(slot)}.` };
  }
  return { state: withCells(state, classId, new Map([[slot, cell]]), monday), ok: true, message: `${slotLabel(slot)}: ${cell.subject ? getSubject(cell.subject).name : isTutorSlot(slot) ? 'nghỉ' : 'tự học'}${monday ? `, riêng tuần ${formatDate(monday).slice(0, 5)}` : ''}.` };
}
/** Lý do không đổi được hai tiết của một lớp; `null` = đổi được. */
export function swapProblem(input: SchoolState, classId: ClassId, a: number, b: number, monday?: ISODate): string | null {
  const state = inWeek(input, monday);
  if (a === FLAG_SLOT || b === FLAG_SLOT) return 'Tiết chào cờ không đổi được.';
  if ([a, b].includes(classHourSlot(state))) return 'Tiết Sinh hoạt lớp không đổi được.';
  const cells = state.timetables[classId], coaching = coachSlots(state);
  for (const [from, to] of [[a, b], [b, a]] as const) {
    const id = cells?.[from]?.teacherId;
    const clash = id ? clashAt(state, id, to, classId) : null;
    if (id && clash) return `${teacherName(state, id)} đang dạy lớp ${clash} vào ${slotLabel(to)}.`;
    if (id && coaching.has(`${id}|${to}`)) return `${teacherName(state, id)} đang ôn đội tuyển vào ${slotLabel(to)}.`;
  }
  return null;
}
export function swapCells(state: SchoolState, classId: ClassId, a: number, b: number, monday?: ISODate): ActionResult {
  const problem = swapProblem(state, classId, a, b, monday), cells = inWeek(state, monday).timetables[classId];
  if (problem) return { state, ok: false, message: problem };
  return { state: withCells(state, classId, new Map([[a, cells?.[b] ?? EMPTY], [b, cells?.[a] ?? EMPTY]]), monday), ok: true, message: `Đã đổi ${slotLabel(a)} với ${slotLabel(b)}${monday ? `, riêng tuần ${formatDate(monday).slice(0, 5)}` : ''}.` };
}

export interface TeacherOption { teacher: Teacher; /** Lớp đang bận dạy, hoặc 'đội tuyển'. */ clash: string | null; own: boolean; near: boolean }
/** Người dạy được môn này ở lớp này, kèm lớp đang trùng giờ nếu có; đúng chuyên môn và đang rảnh đứng trước. */
export function teacherOptions(input: SchoolState, classId: ClassId, slot: number, subject: SubjectDef, monday?: ISODate): TeacherOption[] {
  const state = inWeek(input, monday), coaching = coachSlots(state);
  return state.teachers
    .filter((t) => t.assignedClasses.includes(classId))
    .map((teacher) => ({ teacher, clash: clashAt(state, teacher.id, slot, classId) ?? (coaching.has(`${teacher.id}|${slot}`) ? 'đội tuyển' : null), own: teacher.subjectGroup === subject.group, near: isNearGroup(teacher.subjectGroup, subject.group) }))
    .sort((a, b) => Number(b.own) - Number(a.own) || Number(b.near) - Number(a.near) || Number(a.clash !== null) - Number(b.clash !== null) || b.teacher.stats.chuyenMon - a.teacher.stats.chuyenMon);
}
/** Những ô có thể đổi với `slot` mà không ai bị trùng giờ, gợi ý tối đa `limit` ô. */
export function swapSuggestions(input: SchoolState, classId: ClassId, slot: number, monday?: ISODate, limit = 4): number[] {
  const state = inWeek(input, monday);
  const mine = state.timetables[classId]?.[slot]?.subject;
  return (SECTIONS.find((s) => s.includes(slot)) ?? TUTOR_SLOTS).filter((s) => s !== slot && state.timetables[classId]?.[s]?.subject !== mine && swapProblem(state, classId, slot, s) === null).slice(0, limit);
}

/** Đổi tổ hợp môn của một lớp: chỉ thay những tiết thừa bằng môn còn thiếu, phần còn lại của lịch giữ nguyên. */
export function setCombo(state: SchoolState, classId: ClassId, combo: ComboId): ActionResult {
  const { minLevel } = GAME_CONFIG.combos;
  if (state.level < minLevel) return { state, ok: false, message: `Mở khóa ở Cấp ${minLevel}.` };
  const plan = planOf(combo), cells = [...(state.timetables[classId] ?? [])];
  SECTIONS.forEach((slots, section) => {
    const have = new Map<SubjectId, number[]>();
    for (const s of slots) { const id = cells[s]?.subject; if (id) have.set(id, [...(have.get(id) ?? []), s]); }
    const spare = plan.flatMap((s) => (have.get(s.id) ?? []).slice(s.weekly[section]));
    for (const s of plan) for (let k = have.get(s.id)?.length ?? 0; k < (s.weekly[section] ?? 0); k++) { const slot = spare.pop(); if (slot !== undefined) cells[slot] = { subject: s.id, teacherId: null }; }
  });
  const next = { ...state, combos: { ...state.combos, [classId]: combo }, timetables: { ...state.timetables, ...(cells.length === CELLS ? { [classId]: cells } : {}) } };
  return { state: repairTimetables(next), ok: true, message: `Lớp ${classId} học ${getCombo(combo).name}.` };
}
/** Tổ hợp hợp với lớp: em đã lộ tiềm năng thì tính theo tiềm năng, chưa lộ thì chỉ biết nhóm môn đang học khá hơn. */
export function suitedCombo(mates: readonly Student[]): ComboId {
  const votes = COMBOS.map((c) => ({ id: c.id, n: mates.reduce((sum, s) => sum + (s.insight.stage === 2 ? (s.potential.lean === c.field ? s.potential.tier : 0) : mean(fieldIndexes(c.field).map((i) => s.mastery[i] ?? 0)) - mean(s.mastery)), 0) }));
  return (votes.sort((a, b) => b.n - a.n)[0]?.id ?? 'tu_nhien');
}
/** Từ Cấp 7 lớp nào chưa chọn thì được gán tổ hợp hợp nhất; chỉ dùng lúc mở lớp mới và mở bản lưu cũ. */
export function defaultCombos(state: SchoolState): SchoolState {
  if (state.level < GAME_CONFIG.combos.minLevel) return state;
  const combos = { ...state.combos };
  for (const [classId, mates] of groupByClass(state.students)) combos[classId] ??= suitedCombo(mates);
  return { ...state, combos };
}

export const activeClassIds = (state: Pick<SchoolState, 'students'>): ClassId[] => [...groupByClass(state.students).keys()].sort(compareClass);
/** 10A2 đứng trước 10A10. */
export const compareClass = (a: ClassId, b: ClassId): number => Number(a.slice(0, 2)) - Number(b.slice(0, 2)) || Number(a.slice(3)) - Number(b.slice(3));

export function arrangeTimetables(state: SchoolState): ActionResult {
  const classes = activeClassIds(state);
  if (classes.length === 0) return { state, ok: false, message: 'Chưa có lớp nào để xếp.' };
  const salt = Number(state.date.replaceAll('-', '')) + Math.round(state.minuteOfDay);
  return { state: { ...state, timetables: freshTimetables(state, state.seed ^ salt, classes), weekCells: {} }, ok: true, message: `Đã xếp thời khóa biểu cho ${classes.length} lớp, không ai trùng giờ.` };
}

/**
 * Giữ thời khóa biểu khớp với nhân sự: lớp mới thì xếp mới, người dạy đã nghỉ thì tìm người thay,
 * có giáo viên đúng chuyên môn đang rảnh thì nhận lại những tiết đang dạy thay hoặc tự học.
 */
export function repairTimetables(state: SchoolState): SchoolState {
  const classes = activeClassIds(state);
  if (classes.some((c) => state.timetables[c]?.length !== CELLS)) return { ...state, timetables: freshTimetables(state, state.seed + classes.length, classes), weekCells: {} };
  const known = new Map(state.teachers.map((t) => [t.id, t]));
  const coaching = coachSlots(state), busy = new Set<string>(coaching);
  const timetables: SchoolState['timetables'] = {};
  let changed = Object.keys(state.timetables).length !== classes.length;
  const count = new Map<string, number>();
  for (const c of classes) state.timetables[c]?.forEach((cell, slot) => { if (cell.teacherId) { busy.add(`${cell.teacherId}|${slot}`); count.set(cell.teacherId, (count.get(cell.teacherId) ?? 0) + 1); } });
  for (const classId of classes) {
    const cells = [...(state.timetables[classId] as TimetableCell[])];
    const staff = state.teachers.filter((t) => t.assignedClasses.includes(classId));
    cells.forEach((cell, slot) => {
      if (!cell.subject) return;
      const subject = getSubject(cell.subject), current = cell.teacherId ? known.get(cell.teacherId) : undefined;
      // Người dạy quá số tiết được giao thì nhường bớt, miễn là có người nhận.
      const over = current !== undefined && (count.get(current.id) ?? 0) > periodCap(current, state.posts);
      const called = current !== undefined && coaching.has(`${current.id}|${slot}`);
      if (current && !over && !called && current.subjectGroup === subject.group && current.assignedClasses.includes(classId)) return;
      const free = staff.filter((t) => !busy.has(`${t.id}|${slot}`) && (count.get(t.id) ?? 0) < periodCap(t, state.posts));
      const main = free.find((t) => t.subjectGroup === subject.group && cells.some((o) => o.subject === cell.subject && o.teacherId === t.id));
      const keep = !called && current?.assignedClasses.includes(classId) ? current : undefined, stay = over ? undefined : keep;
      const near = stay && isNearGroup(stay.subjectGroup, subject.group) ? stay : free.find((t) => isNearGroup(t.subjectGroup, subject.group));
      // Quá tiết mà chỉ còn người trái tổ nhận thì vẫn để người đúng tổ dạy.
      const next = main ?? free.find((t) => t.subjectGroup === subject.group) ?? near ?? (keep?.subjectGroup === subject.group ? keep : undefined) ?? stay ?? free[0] ?? keep ?? null;
      if ((next?.id ?? null) === cell.teacherId) return;
      if (cell.teacherId) { if (!called) busy.delete(`${cell.teacherId}|${slot}`); count.set(cell.teacherId, (count.get(cell.teacherId) ?? 1) - 1); }
      if (next) { busy.add(`${next.id}|${slot}`); count.set(next.id, (count.get(next.id) ?? 0) + 1); }
      // Buổi phụ đạo không còn ai dạy thì cho lớp nghỉ, không bắt ngồi tự học.
      cells[slot] = next === null && isTutorSlot(slot) ? { subject: null, teacherId: null } : { subject: cell.subject, teacherId: next?.id ?? null };
      changed = true;
    });
    timetables[classId] = cells;
  }
  return changed ? { ...state, timetables } : state;
}

/** Số tiết mỗi tuần đang thật sự đứng lớp của từng giáo viên. */
export function weeklyPeriods(state: Pick<SchoolState, 'timetables' | 'teachers' | 'afternoonMode' | 'saturdayMorningClasses'>): Map<string, { own: number; substitute: number }> {
  const load = new Map(state.teachers.map((t) => [t.id, { own: 0, substitute: 0, group: t.subjectGroup }]));
  for (const cells of Object.values(state.timetables)) cells?.forEach((c, slot) => {
    const entry = c.teacherId ? load.get(c.teacherId) : undefined;
    if (!entry || !c.subject || !slotActive(slot, state.afternoonMode, state.saturdayMorningClasses)) return;
    entry[getSubject(c.subject).group === entry.group ? 'own' : 'substitute']++;
  });
  return load;
}
/** Số tiết từng môn của một lớp so với mức chuẩn. */
export function subjectCounts(state: SchoolState, classId: ClassId): { subject: SubjectDef; count: number; standard: number; extra: number }[] {
  const active = range(CELLS).filter((s) => slotActive(s, state.afternoonMode, state.saturdayMorningClasses));
  // Thứ 7 nghỉ thì tiết 5 Thứ 6 nhường cho Sinh hoạt lớp, môn nằm ở ô đó bớt một tiết.
  const given = state.timetables[classId]?.[classHourSlot(state)]?.subject;
  return planOf(state.combos[classId]).map((subject) => ({
    subject,
    count: active.filter((s) => !isTutorSlot(s) && state.timetables[classId]?.[s]?.subject === subject.id).length,
    standard: subject.weekly[0] + (state.saturdayMorningClasses ? subject.weekly[1] : 0) - (given === subject.id ? 1 : 0),
    extra: state.afternoonMode === 'tu_do' ? 0 : TUTOR_SLOTS.filter((s) => state.timetables[classId]?.[s]?.subject === subject.id).length,
  }));
}
