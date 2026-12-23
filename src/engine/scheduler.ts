import { GAME_CONFIG } from '../config/gameConfig';
import { COMBOS, getCombo, planOf } from '../data/combos';
import { fieldIndexes, getSubject, isNearGroup, type SubjectDef } from '../data/subjects';
import { mean } from './grades';
import type { AfternoonMode, ClassId, ComboId, SchoolState, Student, SubjectId, Teacher, TimetableCell } from '../types';
import type { ActionResult } from './actions';
import { groupByClass } from './classLife';
import { Rng } from './rng';
import { FLAG_SLOT, PERIODS_PER_DAY, classHourSlot, slotOf } from './timetable';

export const CELLS = 6 * PERIODS_PER_DAY;
export const WEEKDAY_NAMES = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'] as const;
export const slotLabel = (slot: number): string => {
  const period = slot % PERIODS_PER_DAY;
  return `${WEEKDAY_NAMES[Math.floor(slot / PERIODS_PER_DAY)] ?? ''}, tiết ${period < 5 ? period + 1 : `${period - 4} chiều`}`;
};

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const weekdaySlots = (days: readonly number[], periods: readonly number[]) => days.flatMap((d) => periods.map((p) => slotOf(d, p)));
/** Bốn khối giờ xếp riêng, khớp với bốn cột `weekly` của môn học. */
const SECTIONS: readonly (readonly number[])[] = [
  weekdaySlots(range(5), range(5)).filter((s) => s !== FLAG_SLOT),
  weekdaySlots(range(5), [5, 6]),
  weekdaySlots(range(5), [7]),
  weekdaySlots([5], range(5)),
];
/** Ô có thật sự được dạy với cách tổ chức hiện tại không. */
export function slotActive(slot: number, mode: AfternoonMode, saturday: boolean): boolean {
  if (slot === FLAG_SLOT || slot === classHourSlot({ afternoonMode: mode, saturdayMorningClasses: saturday })) return false;
  const weekday = Math.floor(slot / PERIODS_PER_DAY), period = slot % PERIODS_PER_DAY;
  if (weekday === 5) return saturday && period < 5;
  return period < 5 || (mode === 'chinh_khoa' && period < 7) || mode === 'tang_cuong';
}

/** Thỉnh giảng và Hiệu phó chỉ dạy ít tiết mỗi tuần. */
export const periodCap = (t: Pick<Teacher, 'id' | 'contract'>, posts: SchoolState['posts'] = {}): number => (t.contract.kind === 'thinh_giang' ? GAME_CONFIG.career.guestPeriods : posts.hieu_pho_cm === t.id || posts.hieu_pho_pt === t.id ? GAME_CONFIG.posts.deputyPeriods : CELLS);
interface Lesson { classId: ClassId; subject: SubjectId; teacherId: string | null }

/**
 * Xếp thời khóa biểu mọi lớp, không giáo viên nào đứng hai lớp cùng lúc.
 * Chia người dạy theo tải trước, rồi tô màu cạnh đồ thị hai phía lớp – giáo viên: mỗi màu là một tiết,
 * đổi màu theo đường xen kẽ nên luôn xếp vừa khi không ai quá số tiết của tuần.
 */
export function buildTimetables(classes: readonly ClassId[], teachers: readonly Teacher[], seed: number, { posts = {}, combos = {} }: Partial<Pick<SchoolState, 'posts' | 'combos'>> = {}): Partial<Record<ClassId, TimetableCell[]>> {
  const rng = new Rng(seed ^ 0x51ab3c7);
  const out: Partial<Record<ClassId, TimetableCell[]>> = {};
  for (const c of classes) out[c] = range(CELLS).map(() => ({ subject: null, teacherId: null }));
  const load = new Map<string, number[]>(teachers.map((t) => [t.id, [0, 0, 0, 0]]));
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
  return out;
}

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
      const section = SECTIONS[rng.chance(0.75) ? 0 : 1] as readonly number[];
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

const withCells = (state: SchoolState, classId: ClassId, patch: (cells: TimetableCell[]) => void): SchoolState => {
  const cells = [...(state.timetables[classId] ?? range(CELLS).map((): TimetableCell => ({ subject: null, teacherId: null })))];
  patch(cells);
  return { ...state, timetables: { ...state.timetables, [classId]: cells } };
};
const teacherName = (state: SchoolState, id: string | null) => state.teachers.find((t) => t.id === id)?.fullName ?? 'Giáo viên';

/** Đặt môn và người dạy vào một ô. Trùng giờ thì chặn và nói rõ trùng với lớp nào. */
export function setCell(state: SchoolState, classId: ClassId, slot: number, cell: TimetableCell): ActionResult {
  if (slot === FLAG_SLOT) return { state, ok: false, message: 'Tiết 1 Thứ 2 dành cho chào cờ, không xếp môn khác được.' };
  if (slot === classHourSlot(state)) return { state, ok: false, message: 'Tiết cuối tuần dành cho Sinh hoạt lớp với chủ nhiệm.' };
  if (cell.teacherId) {
    const clash = clashAt(state, cell.teacherId, slot, classId);
    if (clash) return { state, ok: false, message: `${teacherName(state, cell.teacherId)} đang dạy lớp ${clash} vào ${slotLabel(slot)}.` };
  }
  return { state: withCells(state, classId, (cells) => { cells[slot] = cell; }), ok: true, message: cell.subject ? `${slotLabel(slot)}: ${getSubject(cell.subject).name}.` : `${slotLabel(slot)}: tự học.` };
}
/** Lý do không đổi được hai tiết của một lớp; `null` = đổi được. */
export function swapProblem(state: SchoolState, classId: ClassId, a: number, b: number): string | null {
  if (a === FLAG_SLOT || b === FLAG_SLOT) return 'Tiết chào cờ không đổi được.';
  if ([a, b].includes(classHourSlot(state))) return 'Tiết Sinh hoạt lớp không đổi được.';
  const cells = state.timetables[classId];
  for (const [from, to] of [[a, b], [b, a]] as const) {
    const id = cells?.[from]?.teacherId;
    const clash = id ? clashAt(state, id, to, classId) : null;
    if (id && clash) return `${teacherName(state, id)} đang dạy lớp ${clash} vào ${slotLabel(to)}.`;
  }
  return null;
}
export function swapCells(state: SchoolState, classId: ClassId, a: number, b: number): ActionResult {
  const problem = swapProblem(state, classId, a, b);
  if (problem) return { state, ok: false, message: problem };
  return { state: withCells(state, classId, (cells) => { [cells[a], cells[b]] = [cells[b] as TimetableCell, cells[a] as TimetableCell]; }), ok: true, message: `Đã đổi ${slotLabel(a)} với ${slotLabel(b)}.` };
}

export interface TeacherOption { teacher: Teacher; clash: ClassId | null; own: boolean; near: boolean }
/** Người dạy được môn này ở lớp này, kèm lớp đang trùng giờ nếu có; đúng chuyên môn và đang rảnh đứng trước. */
export function teacherOptions(state: SchoolState, classId: ClassId, slot: number, subject: SubjectDef): TeacherOption[] {
  return state.teachers
    .filter((t) => t.assignedClasses.includes(classId))
    .map((teacher) => ({ teacher, clash: clashAt(state, teacher.id, slot, classId), own: teacher.subjectGroup === subject.group, near: isNearGroup(teacher.subjectGroup, subject.group) }))
    .sort((a, b) => Number(b.own) - Number(a.own) || Number(b.near) - Number(a.near) || Number(a.clash !== null) - Number(b.clash !== null) || b.teacher.stats.chuyenMon - a.teacher.stats.chuyenMon);
}
/** Những ô có thể đổi với `slot` mà không ai bị trùng giờ, gợi ý tối đa `limit` ô. */
export function swapSuggestions(state: SchoolState, classId: ClassId, slot: number, limit = 4): number[] {
  const mine = state.timetables[classId]?.[slot]?.subject;
  return (SECTIONS.find((s) => s.includes(slot)) ?? []).filter((s) => s !== slot && state.timetables[classId]?.[s]?.subject !== mine && swapProblem(state, classId, slot, s) === null).slice(0, limit);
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
  return { state: { ...state, timetables: buildTimetables(classes, state.teachers, state.seed ^ salt, state) }, ok: true, message: `Đã xếp thời khóa biểu cho ${classes.length} lớp, không ai trùng giờ.` };
}

/**
 * Giữ thời khóa biểu khớp với nhân sự: lớp mới thì xếp mới, người dạy đã nghỉ thì tìm người thay,
 * có giáo viên đúng chuyên môn đang rảnh thì nhận lại những tiết đang dạy thay hoặc tự học.
 */
export function repairTimetables(state: SchoolState): SchoolState {
  const classes = activeClassIds(state);
  if (classes.some((c) => state.timetables[c]?.length !== CELLS)) return { ...state, timetables: buildTimetables(classes, state.teachers, state.seed + classes.length, state) };
  const known = new Map(state.teachers.map((t) => [t.id, t]));
  const busy = new Set<string>();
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
      if (current && !over && current.subjectGroup === subject.group && current.assignedClasses.includes(classId)) return;
      const free = staff.filter((t) => !busy.has(`${t.id}|${slot}`) && (count.get(t.id) ?? 0) < periodCap(t, state.posts));
      const main = free.find((t) => t.subjectGroup === subject.group && cells.some((o) => o.subject === cell.subject && o.teacherId === t.id));
      const keep = current?.assignedClasses.includes(classId) ? current : undefined, stay = over ? undefined : keep;
      const near = stay && isNearGroup(stay.subjectGroup, subject.group) ? stay : free.find((t) => isNearGroup(t.subjectGroup, subject.group));
      // Quá tiết mà chỉ còn người trái tổ nhận thì vẫn để người đúng tổ dạy.
      const next = main ?? free.find((t) => t.subjectGroup === subject.group) ?? near ?? (keep?.subjectGroup === subject.group ? keep : undefined) ?? stay ?? free[0] ?? keep ?? null;
      if ((next?.id ?? null) === cell.teacherId) return;
      if (cell.teacherId) { busy.delete(`${cell.teacherId}|${slot}`); count.set(cell.teacherId, (count.get(cell.teacherId) ?? 1) - 1); }
      if (next) { busy.add(`${next.id}|${slot}`); count.set(next.id, (count.get(next.id) ?? 0) + 1); }
      cells[slot] = { subject: cell.subject, teacherId: next?.id ?? null };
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
export function subjectCounts(state: SchoolState, classId: ClassId): { subject: SubjectDef; count: number; standard: number }[] {
  const active = range(CELLS).filter((s) => slotActive(s, state.afternoonMode, state.saturdayMorningClasses));
  // Tiết cuối tuần nhường cho Sinh hoạt lớp nên môn nằm ở ô đó bớt một tiết.
  const given = state.timetables[classId]?.[classHourSlot(state)]?.subject;
  return planOf(state.combos[classId]).map((subject) => ({
    subject,
    count: active.filter((s) => state.timetables[classId]?.[s]?.subject === subject.id).length,
    standard: subject.weekly[0] + (state.afternoonMode === 'tu_do' ? 0 : subject.weekly[1]) + (state.afternoonMode === 'tang_cuong' ? subject.weekly[2] : 0) + (state.saturdayMorningClasses ? subject.weekly[3] : 0) - (given === subject.id ? 1 : 0),
  }));
}
