import { semesterIndex } from '../data/calendarVN';
import { HAIR_STYLES } from '../data/looks';
import { SCORED_SUBJECTS, getSubject, isNearGroup, scoredIndex } from '../data/subjects';
import type { ActiveEvent, ClassId, HairColor, MarkEffect, SchoolState, ScoredSubjectId, Student, StudentEffect, SubjectMarks } from '../types';
import { addDays } from '../utils/date';
import { clamp } from '../utils/format';
import { bellsOf } from './bells';
import { setLasting } from './lasting';
import { formatMark, round1, schoolTermAverage } from './grades';
import { commonTestToday, rollMark } from './learning';
import type { Rng } from './rng';
import { TEST_PERIODS, papersOn, testsAt } from './timetable';

const KIND_NAME = ['miệng', '15 phút', '45 phút', 'thi cuối kỳ'] as const;
type Cell = { semester: 0 | 1; subject: number; column: 0 | 1 | 2 | 3 };

/** Bài kiểm tra chung vừa thu hôm nay; ngày thi hai môn thì lấy môn mới thi xong. */
export function paperTaken(state: SchoolState): Cell | null {
  const test = commonTestToday(state);
  if (!test) return null;
  if (test.kind === 'p45') {
    // Bài 45 phút vừa nộp gần nhất trong buổi sáng.
    const bells = bellsOf(state), sat = TEST_PERIODS.flatMap((p) => ((bells.morning[p]?.[1] ?? 9999) <= state.minuteOfDay ? testsAt(state, state.date, p) : []));
    return { semester: test.semester, subject: sat.length > 0 ? scoredIndex(sat[sat.length - 1] as ScoredSubjectId) : test.subjects[0] ?? 0, column: 2 };
  }
  const bells = bellsOf(state), done = (papersOn(state.date) ?? []).filter((_, i) => (bells.morning[i]?.[1] ?? 9999) <= state.minuteOfDay).length;
  return { semester: test.semester, subject: test.subjects[Math.max(0, done - 1)] ?? 0, column: 3 };
}
/** Ô điểm mà một hệ quả nhắm tới trong sổ của em này. */
function cellOf(state: SchoolState, s: Student, which: MarkEffect['which']): Cell | null {
  if (which === 'thi') return paperTaken(state);
  const semester = semesterIndex(state.date), rows = s.books[semester].marks;
  if (which === 'khong') {
    const at = rows.flatMap((row, subject) => ([3, 2, 1] as const).filter((column) => row[column] === 0).map((column): Cell => ({ semester, subject, column })))[0];
    return at ?? null;
  }
  const column = which === 'p15' ? 1 : 0, marked = rows.flatMap((row, i) => (row[column] === null ? [] : [i]));
  // Chưa có bài 15 phút nào thì ghi vào cột kiểm tra miệng của môn đang yếu nhất.
  if (which === 'p15' && marked.length === 0) return cellOf(state, s, 'mieng');
  const empty = rows.flatMap((row, i) => (row[column] === null ? [i] : [])), pool = which === 'mieng' && empty.length > 0 ? empty : marked;
  const subject = [...pool].sort((a, b) => (s.mastery[a] ?? 0) - (s.mastery[b] ?? 0))[0];
  return subject === undefined ? null : { semester, subject, column };
}
const KINDS = ['mieng', 'p15', 'p45', 'cuoi_ky'] as const;
function remark(s: Student, { semester, subject, column }: Cell, value: (old: number | null) => number): Student {
  const book = s.books[semester], next = { ...book, marks: book.marks.map((row, i): SubjectMarks => { if (i !== subject) return row; const out: SubjectMarks = [...row]; out[column] = round1(clamp(value(row[column]), 0, 10)); return out; }) };
  return { ...s, books: semester === 0 ? [next, s.books[1]] : [s.books[0], next] };
}
/** Sửa điểm thật trong sổ: hủy bài, thi lại, chấm lại. */
export function changeMarks(state: SchoolState, active: ActiveEvent, effect: MarkEffect, rng: Rng): SchoolState {
  const { who = 'involved' } = effect;
  const group = state.teachers.find((t) => t.id === active.teacherIds[0])?.subjectGroup;
  const picked = who === 'cham_lai' ? new Set(rng.shuffle(state.students.filter((s) => s.classId)).slice(0, 3).map((s) => s.id)) : null;
  const students = state.students.map((s) => {
    if (!s.classId || !(who === 'all' || (picked ? picked.has(s.id) : active.studentIds[0] === s.id))) return s;
    let cell = cellOf(state, s, effect.which);
    if (picked && cell && group) { const { semester, column } = cell, own = s.books[semester].marks.findIndex((row, i) => row[column] !== null && isNearGroup(getSubject(SCORED_SUBJECTS[i] ?? 'toan').group, group)); if (own >= 0) cell = { ...cell, subject: own }; }
    if (!cell) return s;
    const { subject, column } = cell;
    return remark(s, cell, (old) => {
      if (effect.to !== undefined) return effect.to;
      if (effect.add !== undefined) return (old ?? s.mastery[subject] ?? 5) + effect.add;
      return Math.min(effect.cap ?? 10, rollMark(s, subject, KINDS[column], { rng, hot: false, driving: 0, front: false, conflict: false, extra: effect.redo ?? 0 }));
    });
  });
  const term = semesterIndex(state.date), closed = state.students.some((s) => s.classId) && state.students.every((s) => !s.classId || s.books[term].marks.every((row) => row[3] !== null));
  return { ...state, students, termAverage: closed ? schoolTermAverage(students, term) ?? state.termAverage : state.termAverage };
}
/** Điểm của người trong cuộc đã đổi ra sao, kể ngay sau kết quả. */
export function marksChanged(before: SchoolState, after: SchoolState, ids: readonly string[]): string[] {
  return ids.flatMap((id) => {
    const a = before.students.find((s) => s.id === id), b = after.students.find((s) => s.id === id);
    if (!a || !b || a.books === b.books) return [];
    return b.books.flatMap((book, term) => book.marks.flatMap((row, i) => row.flatMap((mark, column) => {
      const old = a.books[term]?.marks[i]?.[column] ?? null;
      return mark === old || mark === null ? [] : [`Điểm ${KIND_NAME[column]} môn ${getSubject(SCORED_SUBJECTS[i] ?? 'toan').name}: ${old === null ? '' : `${formatMark(old)} thành `}${formatMark(mark)}.`];
    })));
  });
}

/** Những hệ quả nhìn thấy được trên người, chỗ ngồi và phiên trực của học sinh. */
export function changeStudents(state: SchoolState, active: ActiveEvent, effect: StudentEffect, rng: Rng): SchoolState {
  const [first, second] = active.studentIds, lead = state.students.find((s) => s.id === first), classId: ClassId | null = lead?.classId ?? null;
  switch (effect.kind) {
    case 'hair': {
      // Ba kiểu: một mình em đổi màu, vài bạn trong lớp nhuộm theo, hoặc cả lớp nhuộm đen trở lại.
      const mates = state.students.filter((s) => s.classId === classId && s.id !== first), paint = new Map<string, HairColor>();
      if (effect.who === 'lan_ra') rng.shuffle(mates).slice(0, 2).forEach((s, i) => paint.set(s.id, i === 0 ? 'do_ruou' : 'xanh_reu'));
      else for (const s of effect.who === 'ca_lop' ? [...mates.filter((m) => m.dyed), ...(lead ? [lead] : [])] : lead ? [lead] : []) paint.set(s.id, effect.color);
      return { ...state, students: state.students.map((s) => { const color = paint.get(s.id); return color ? { ...s, dyed: color !== 'den', appearance: { ...s.appearance, hairColor: color } } : s; }) };
    }
    case 'fringe':
      return { ...state, students: state.students.map((s) => {
        if (s.id !== first) return s;
        const open = s.gender === 'nam' ? ['mai_nam_vuot', 'mai_nam_tia', 'mai_nam_khong'] : ['mai_kep', 'ngoi_giua', 'ngoi_lech', 'mai_cheo'], list: readonly string[] = s.appearance.hairStyle in HAIR_STYLES ? HAIR_STYLES[s.appearance.hairStyle as keyof typeof HAIR_STYLES].fringes : [];
        const next = open.find((f) => list.includes(f) && f !== s.appearance.fringe);
        return next ? { ...s, appearance: { ...s.appearance, fringe: next as Student['appearance']['fringe'] } } : s;
      }) };
    case 'seat': {
      const id = effect.to === 'cuoi_lop' ? first : second, seats = classId ? state.seating[classId] : undefined, from = seats && id ? seats.indexOf(id) : -1;
      if (!classId || !seats || !id || from < 0) return state;
      const near = effect.to === 'cuoi_lop' ? -1 : seats.indexOf(first ?? ''), order = seats.map((who, i) => ({ who, i })).filter((x) => x.who !== first || effect.to === 'cuoi_lop');
      const to = effect.to === 'cuoi_lop' ? Math.max(...order.filter((x) => x.who).map((x) => x.i)) : order.filter((x) => x.who).sort((a, b) => Math.abs(b.i - near) - Math.abs(a.i - near))[0]?.i ?? from;
      const next = [...seats];
      [next[from], next[to]] = [next[to] ?? null, next[from] ?? null];
      return { ...state, seating: { ...state.seating, [classId]: next } };
    }
    case 'duty':
      return classId ? { ...state, duty: { ...state.duty, [classId]: { ids: active.studentIds.slice(0, 2), until: addDays(state.date, effect.days) } } } : state;
    case 'restStudent':
      return { ...state, students: state.students.map((s) => (s.id === first ? { ...s, restUntil: addDays(state.date, effect.days) } : s)) };
    case 'lasting': {
      if (effect.id === 've_som') return setLasting(state, 've_som', state.date, state.minuteOfDay + 5);
      if (effect.id === 'ngoai_san') return setLasting(state, 'ngoai_san', state.date, classId ?? state.students[0]?.classId ?? '', bellsOf(state).afternoon.find(([, to]) => to > state.minuteOfDay)?.[1] ?? state.minuteOfDay + 30);
      return setLasting(state, effect.id, addDays(state.date, effect.days));
    }
  }
}
