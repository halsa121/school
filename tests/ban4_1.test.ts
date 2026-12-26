import { describe, expect, it } from 'vitest';
import { ActorSystem } from '../src/engine/actors';
import { autoSpeed } from '../src/engine/autoSpeed';
import { bellsOf } from '../src/engine/bells';
import { FINAL_PAPERS, SCORED_SUBJECTS, scoredIndex } from '../src/data/subjects';
import { advanceTime, blockReason, todayKind } from '../src/engine/dayEngine';
import { chatScript } from '../src/engine/dialogue';
import { cheatRisk, closeExamPlan, examRooms, setExamMode, setProctor, splitGrades } from '../src/engine/exams';
import { parseSave, serialize } from '../src/engine/storage';
import { dayKindOf, finalExamNear, lessonsAt, papersOn, phaseAt, phaseLabel } from '../src/engine/timetable';
import type { SchoolState } from '../src/types';
import { answer, makeSchool, playUntil } from './helpers';

const base = playUntil(makeSchool(), '2026-12-14');
/** Khối 10 có ba lớp, mỗi lớp một phòng. */
function three(s: SchoolState): SchoolState {
  const model = s.rooms.find((r) => r.type === 'phong_hoc')!, seats = s.seating['10A1'] ?? [];
  const more = [2, 3].map((n) => ({ n, id: `10A${n}` as const }));
  return { ...s, level: 9, grounds: { ...s.grounds, columns: 10 }, rooms: [...s.rooms, ...more.map(({ n, id }) => ({ ...model, id: `lop_${n}`, slot: `t2-${n + 3}`, classId: id }))],
    students: [...s.students, ...more.flatMap(({ n, id }) => s.students.map((x) => ({ ...x, id: `${x.id}_${n}`, classId: id, friends: [] })))],
    seating: { ...s.seating, ...Object.fromEntries(more.map(({ n, id }) => [id, seats.map((x) => x && `${x}_${n}`)])) } };
}
const run = (s: SchoolState, date: string, minute: number): SchoolState => { let x = s; for (let i = 0; i < 9000 && (x.date < date || (x.date === date && x.minuteOfDay < minute)); i++) x = blockReason(x) === 'event' ? answer(x) : advanceTime(x, 5).state; return x; };

describe('lịch thi cuối kỳ', () => {
  it('mỗi sáng nhiều nhất hai môn, số ngày theo số môn, năm nào cũng đủ, thi xong mới học lại', () => {
    expect(FINAL_PAPERS.flat().sort()).toEqual([...SCORED_SUBJECTS].sort());
    for (let y = 2026; y < 2045; y++) for (const start of [`${y}-12-18`, `${y + 1}-05-18`]) {
      const exam = finalExamNear(start)!;
      expect(exam.days).toHaveLength(Math.ceil(SCORED_SUBJECTS.length / 2)); expect(exam.days.at(-1)!.date).toBe(exam.entry.end);
      for (const d of exam.days) { expect(d.papers.length).toBeLessThanOrEqual(2); expect(dayKindOf(d.date, false)).toBe('half'); expect(new Date(d.date).getUTCDay()).not.toBe(0); }
    }
    // Ngày 22/12 để trống cho buổi nói chuyện nên đợt thi lùi thêm một ngày.
    expect(papersOn('2026-12-22')).toBeNull(); expect(dayKindOf('2026-12-22', false)).toBe('school');
    expect(papersOn('2026-12-28')).toBeNull(); expect(dayKindOf('2026-12-28', false)).toBe('school'); expect(lessonsAt(base, '2026-12-28', 1).length).toBeGreaterThan(0);
    expect(lessonsAt(base, '2026-12-21', 0)).toEqual([]); expect(papersOn('2026-10-20')).toBeNull();
  });
  it('giờ thi, tên trên đồng hồ và điểm từng môn vào sổ ngay khi hết giờ', () => {
    const s = run(base, '2026-12-18', 400), b = bellsOf(s), kind = todayKind(s); expect(b.morning).toHaveLength(2);
    expect(phaseLabel(b.morning[0]![0] + 5, kind, b, s.date)).toBe('THI NGỮ VĂN'); expect(phaseLabel(b.morning[1]![0] + 5, kind, b, s.date)).toBe('THI LỊCH SỬ');
    expect(phaseAt(b.noon + 5, kind, b)).toBe('break'); expect(phaseAt(b.noon + 60, kind, b)).toBe('dismiss');
    const mark = (x: SchoolState, id: 'van' | 'su' | 'toan') => x.students[0]!.books[0].marks[scoredIndex(id)]![3];
    const one = run(s, s.date, b.morning[0]![1] + 1); expect(mark(one, 'van')).not.toBeNull(); expect(mark(one, 'su')).toBeNull();
    const two = run(one, s.date, b.noon + 1); expect(mark(two, 'su')).not.toBeNull(); expect(mark(two, 'toan')).toBeNull();
    const books = (x: SchoolState) => JSON.stringify(x.classBooks); expect(books(two)).toBe(books(s));
    const end = run(two, '2026-12-26', 380); expect(end.students.every((x) => x.books[0].marks.every((m) => m.every((v) => v !== null)))).toBe(true); expect(end.termAverage).not.toBeNull();
  });
});

describe('chia phòng thi', () => {
  it('một lớp mỗi khối thì khỏi hỏi; từ hai lớp thì dừng lại chờ chốt', () => {
    expect(run(base, '2026-12-16', 400).examPlan).toMatchObject({ done: true });
    let s = three(base); expect(splitGrades(s)).toEqual([10]);
    for (let i = 0; i < 9000 && blockReason(s) !== 'exam_rooms'; i++) s = blockReason(s) === 'event' ? answer(s) : advanceTime(s, 5).state;
    expect(s.date).toBe('2026-12-15'); expect(advanceTime(s, 500).state.date).toBe('2026-12-15');
    for (const mode of ['theo_lop', 'theo_ten', 'xen_lop'] as const) {
      const rooms = examRooms(setExamMode(s, 10, mode).state), ids = rooms.flatMap((r) => r.list.map((x) => x.student.id));
      expect(rooms).toHaveLength(3); expect(new Set(ids).size).toBe(s.students.length); expect(new Set(rooms.flatMap((r) => r.list.map((x) => x.code))).size).toBe(ids.length); expect(Math.max(...rooms.map((r) => r.list.length))).toBeLessThanOrEqual(24);
      expect(new Set(rooms.map((r) => r.proctor?.id)).size).toBe(3);
      const mixed = rooms[0]!.list.filter((x, i, l) => i > 0 && x.student.classId === l[i - 1]!.student.classId).length;
      if (mode === 'xen_lop') expect(mixed).toBe(0); if (mode === 'theo_lop') expect(mixed).toBe(rooms[0]!.list.length - 1);
    }
    const rooms = examRooms(s), swapped = setProctor(s, rooms[0]!.room.id, rooms[1]!.proctor!.id); expect(swapped.ok).toBe(true);
    const after = examRooms(swapped.state); expect(after[0]!.proctor!.id).toBe(rooms[1]!.proctor!.id); expect(after[1]!.proctor!.id).toBe(rooms[0]!.proctor!.id);
    const done = closeExamPlan(setExamMode(s, 10, 'xen_lop').state).state; expect(blockReason(done)).toBeNull();
    const day = { ...done, date: '2026-12-18' }; expect(cheatRisk(day)).toBeLessThan(cheatRisk({ ...day, examPlan: { ...day.examPlan!, modes: {} } })); expect(setExamMode(day, 10, 'theo_lop').ok).toBe(false);
    const saved = parseSave(serialize(done)); expect(saved.ok && saved.data.school.examPlan).toEqual(done.examPlan);
    const { examPlan: _e, ...old } = done, back = parseSave(JSON.stringify({ ...JSON.parse(serialize(done)), school: old })); expect(back.ok && back.data.school.examPlan).toBeNull();
  });
  it('trên cảnh: ai cũng ngồi đúng phòng thi của mình, giám thị ở trong phòng, thi xong ra sân hỏi bài nhau', () => {
    const s = closeExamPlan(setExamMode({ ...three(base), date: '2026-12-15', examPlan: { key: '', modes: {}, proctors: {}, done: false } }, 10, 'xen_lop').state).state, day = { ...s, date: '2026-12-18', dayOpened: true, minuteOfDay: 470 };
    const scene = new ActorSystem(); scene.sync(day, 470);
    for (const { room, list, proctor } of examRooms(day)) {
      for (const { student } of list) { const a = scene.actors.find((x) => x.personId === student.id)!; if (a.zone !== 'away') expect(a.zone).toBe(`room:${room.id}`); }
      expect(scene.actors.find((x) => x.personId === proctor!.id)).toMatchObject({ zone: `room:${room.id}`, task: 'coi_thi' });
    }
    const [a, b] = day.students, noon = { ...day, minuteOfDay: bellsOf(day).noon + 5 }, said = Array.from({ length: 30 }, (_, i) => chatScript(noon, { ...a!, friends: [] }, { ...b!, friends: [] }, i).map((l) => l.text).join(' ')).join(' ');
    expect(said).toMatch(/năm nào|ý nghĩa|bài|thi/); expect(said).not.toMatch(/\{(mon|sau|gv|diem)\}/);
  });
});

describe('ngày nghỉ', () => {
  it('trống thì x100 và không có học sinh nào đến trường', () => {
    for (const date of ['2026-10-11', '2027-01-01', '2027-07-20']) {
      const s = { ...base, date }; expect(autoSpeed(s, 600)).toMatchObject({ speed: 100 });
      const scene = new ActorSystem(); scene.sync(s, 600); expect(scene.actors.every((x) => x.zone === 'away')).toBe(true);
    }
  });
});
