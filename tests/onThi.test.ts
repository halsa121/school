import { beforeAll, describe, expect, it, vi } from 'vitest';
import { getUpcomingEntries } from '../src/data/calendarVN';
import { BLOCKS } from '../src/data/review';
import { getSubject } from '../src/data/subjects';
import { getMajor } from '../src/data/universities';
import { autoSpeed } from '../src/engine/autoSpeed';
import { bellsOf } from '../src/engine/bells';
import { advanceTime, todayKind } from '../src/engine/dayEngine';
import { newRng } from '../src/engine/rng';
import { closeAcademicYear } from '../src/engine/academicYear';
import { isAbsent } from '../src/engine/learning';
import { headcount, reviewPlan, reviewSeason, reviewStaff } from '../src/engine/review';
import { setAfternoon } from '../src/engine/scheduler';
import { parseSave, serialize } from '../src/engine/storage';
import { stayersOf } from '../src/engine/teamTable';
import { dayKindFor, lessonsAt, mondayOf } from '../src/engine/timetable';
import { unionPlan } from '../src/engine/union';
import { notesOn, weekView, hourName } from '../src/engine/weekPlan';
import { ensureWishes } from '../src/engine/wishes';
import type { ClassId, SchoolState } from '../src/types';
import { addDays } from '../src/utils/date';
import { bigSchool, makeSchool, playUntil } from './helpers';

const PERIODS = [0, 1, 2, 3, 4, 5, 6], twelve = (c: string | null) => c?.startsWith('12') === true;
const from = (date: string, over: Partial<SchoolState> = {}): SchoolState => ensureWishes({ ...bigSchool(9), date, minuteOfDay: 300, dayOpened: false, eventQueue: [], ...over });
/** Thi xong Học kỳ II năm 2029: ngày đầu và ngày cuối của lịch ôn. */
const span = getUpcomingEntries('2029-05-20', 12).find((e) => e.id === 'on_thi_dh')!;

describe('khi nào khối 12 ôn thi', () => {
  it('từ hôm sau ngày thi cuối kỳ II tới hôm trước ngày thi Tốt nghiệp', () => {
    const exam = getUpcomingEntries('2029-05-01', 12).find((e) => e.id === 'cuoi_ky_2')!, final = getUpcomingEntries('2029-05-20', 12).find((e) => e.id === 'tot_nghiep')!;
    expect(span.start).toBe(addDays(exam.end, 1)); expect(span.end).toBe(addDays(final.start, -1));
    const s = from('2029-05-10');
    expect(reviewSeason(s, exam.end)).toBe(false); expect(reviewSeason(s, span.start)).toBe(true); expect(reviewSeason(s, span.end)).toBe(true); expect(reviewSeason(s, final.start)).toBe(false);
  });
  it('trường chưa có lớp 12 thì hè vẫn là hè', () => {
    const s = makeSchool();
    for (const d of ['2029-05-28', '2029-06-04', '2027-06-04']) expect(reviewSeason(s, d)).toBe(false);
    expect(dayKindFor(s, '2029-06-04')).toBe('summer'); expect(dayKindFor(from('2029-05-01'), '2029-06-04')).toBe('school');
  });
  it('đầu tháng 6: Thứ 2 tới Thứ 6 học cả ngày, Thứ 7 theo nếp của trường, Chủ nhật nghỉ', () => {
    const s = from('2029-06-01', { saturdayMorningClasses: true }), kinds = Array.from({ length: 12 }, (_, i) => dayKindFor(s, addDays('2029-06-01', i)));
    expect(kinds).toEqual(['school', 'half', 'summer', 'school', 'school', 'school', 'school', 'school', 'half', 'summer', 'ceremony', 'ceremony'].map((k, i) => (i < 10 ? k : kinds[i])));
    expect(dayKindFor({ ...s, saturdayMorningClasses: false }, '2029-06-02')).toBe('summer');
    expect(kinds[10]).toBe(dayKindFor(makeSchool(), '2029-06-11'));
  });
});

describe('ôn gì, ai dạy', () => {
  const days = Array.from({ length: 20 }, (_, i) => addDays(span.start, i)).filter((d) => d <= span.end);
  it.each(['tang_cuong', 'chinh_khoa', 'tu_do'] as const)('buổi chiều kiểu %s: lớp 12 đủ tiết, không thầy cô nào đứng hai lớp', (mode) => {
    const s = setAfternoon(from(span.start), mode).state;
    for (const d of days) for (const p of PERIODS) {
      const list = lessonsAt(s, d, p), busy = list.flatMap((l) => (l.teacher ? [l.teacher.id] : []));
      expect(new Set(busy).size, `${d} tiết ${p}`).toBe(busy.length);
      expect(new Set(list.map((l) => l.classId)).size).toBe(list.length);
      if (d >= '2029-06-01') expect(list.every((l) => l.review && twelve(l.classId))).toBe(true);
      if (dayKindFor(s, d) === 'school' && !(d < '2029-06-01' && p === 0)) expect(list.filter((l) => l.review)).toHaveLength(2);
    }
  });
  it('ngày nào cũng có Toán hoặc Văn, còn lại là môn thuộc khối xét tuyển các em chọn', () => {
    const s = from(span.start);
    for (const d of days) for (const [classId, plan] of reviewPlan(s, d)) {
      const wanted = new Set<string>(['toan', 'van', ...s.students.filter((x) => x.classId === classId).flatMap((x) => x.wishes!.picks.flatMap((w) => BLOCKS[getMajor(w.major)!.field]))]);
      const got = [...plan.values()]; expect(got.every((l) => wanted.has(l.subject)), `${d} ${classId}`).toBe(true); expect(got.some((l) => l.subject === 'toan' || l.subject === 'van')).toBe(true);
      for (const l of got) if (l.teacher) expect(l.teacher.subjectGroup).toBe(getSubject(l.subject).group);
    }
  });
  it('khối 10, 11 trong tháng 5 học như cũ, trong tháng 6 không có tiết nào', () => {
    const s = from('2029-05-28'), plain = { ...s, timetables: Object.fromEntries(Object.entries(s.timetables).filter(([c]) => !twelve(c))) as SchoolState['timetables'] };
    for (const p of PERIODS) {
      const pick = (x: SchoolState) => lessonsAt(x, '2029-05-29', p).filter((l) => !twelve(l.classId)).map((l) => [l.classId, l.subject.id, l.teacher?.id]);
      expect(pick(s)).toEqual(pick(plain));
    }
    expect(PERIODS.flatMap((p) => lessonsAt(plain, '2029-06-04', p))).toEqual([]);
  });
  it('thầy cô đang nghỉ dài ngày không được gọi', () => {
    const s = from('2029-06-04'), id = [...reviewStaff(s)][0]!, off = { ...s, teachers: s.teachers.map((t) => (t.id === id ? { ...t, suspended: { until: '2029-07-01', classes: [], homeroom: null } } : t)) };
    expect([...reviewPlan(off, s.date).values()].flatMap((m) => [...m.values()]).some((l) => l.teacher?.id === id)).toBe(false);
  });
});

describe('một ngày ôn giữa hè', () => {
  let before: SchoolState, after: SchoolState, plain: SchoolState;
  beforeAll(() => {
    const may = from('2029-05-30'), closed = { ...closeAcademicYear(may, newRng(may, 12)).state, date: '2029-05-31', dayOpened: false, eventQueue: [], meeting: null };
    before = playUntil(closed, '2029-06-04'); after = playUntil(before, '2029-06-05');
    plain = playUntil({ ...before, timetables: Object.fromEntries(Object.entries(before.timetables).filter(([c]) => !twelve(c))) as SchoolState['timetables'] }, '2029-06-05');
  });
  it('chỉ khối 12 tới trường, thầy cô không dạy ôn thì ở nhà', () => {
    expect(todayKind(before)).toBe('school'); expect(before.students.filter((x) => !twelve(x.classId)).every((x) => isAbsent(before, x))).toBe(true);
    expect(headcount(before)).toBeGreaterThan(0); expect(headcount(before)).toBeLessThanOrEqual(before.students.filter((x) => twelve(x.classId)).length);
    expect([...(stayersOf(before) ?? [])].every((id) => twelve(before.students.find((x) => x.id === id)!.classId))).toBe(true);
    expect(reviewStaff(before).size).toBeLessThan(before.teachers.length);
  });
  it('các em học thêm được, còn thu chi, Uy tín, Hạnh phúc và số buổi vắng như mọi ngày hè', () => {
    const sum = (s: SchoolState, senior: boolean) => s.students.filter((x) => twelve(x.classId) === senior).reduce((n, x) => n + x.mastery.reduce((a, b) => a + b, 0), 0);
    expect(sum(after, true)).toBeGreaterThan(sum(before, true)); expect(sum(after, false)).toBe(sum(before, false));
    expect(after.students.map((x) => x.absences)).toEqual(before.students.map((x) => x.absences)); expect(after.students.map((x) => x.books)).toEqual(before.students.map((x) => x.books));
    expect(after.reputation).toBe(plain.reputation); expect(after.happiness).toBe(plain.happiness); expect(after.counters.schoolDays).toBe(before.counters.schoolDays);
    expect(after.ledger.filter((l) => l.date === '2029-06-04' && l.category !== 'can_tin')).toEqual(plain.ledger.filter((l) => l.date === '2029-06-04' && l.category !== 'can_tin'));
  });
  it('có trống vào tiết, không chào cờ, không họp chi đoàn, không tự lướt nhanh', () => {
    const run = advanceTime({ ...before, minuteOfDay: 300 }, 600), text = run.feed.map((f) => f.text).join('|');
    expect(text).toContain('Khối 12 vào lớp ôn thi'); expect(text).toContain('Ôn thi chiều, tiết 1'); expect(text).not.toContain('Chào cờ');
    expect(unionPlan({ ...before, date: '2029-06-01' }).branch).toBe(false);
    const first = bellsOf(before).morning[0]![0]; expect(hourName(before, first + 5)).toBe('ÔN THI'); expect(autoSpeed(before, first + 5)).toBeNull();
  });
  it('đọc lại bản lưu giữa đợt ôn vẫn ra đúng lịch', () => {
    const again = parseSave(serialize(before)); expect(again.ok).toBe(true);
    if (again.ok) for (const p of PERIODS) expect(lessonsAt(again.data.school, before.date, p).map((l) => [l.classId, l.subject.id, l.teacher?.id])).toEqual(lessonsAt(before, before.date, p).map((l) => [l.classId, l.subject.id, l.teacher?.id]));
  });
  it('qua ngày thi Tốt nghiệp thì khối 12 ra trường, hè trở lại bình thường', () => {
    const done = playUntil(before, '2029-06-13'); expect(done.students.some((x) => twelve(x.classId))).toBe(false); expect(done.alumni.length).toBeGreaterThan(0); expect(todayKind(done)).toBe('summer');
  });
});

describe('thời khóa biểu', () => {
  it('lớp 12 hiện tiết ôn, khối 10 và 11 ghi Nghỉ hè', () => {
    const s = from('2029-06-04', { afternoonMode: 'tu_do' }), week = (c: string, d: string) => weekView(s, c as ClassId, mondayOf(d));
    const mine = week('12A1', '2029-06-04'); expect(mine[0]!.off).toBeNull(); expect(mine[0]!.cells.slice(0, 7).every((c) => c.kind === 'on_thi' && c.subject !== null)).toBe(true);
    expect(mine[0]!.notes.map((n) => n.text)).toContain('Ôn thi đại học'); expect(new Set(mine.slice(0, 5).map((d) => d.cells[0]!.subject)).size).toBeGreaterThan(1);
    for (const c of ['10A1', '11A1']) expect(week(c, '2029-06-04').every((d) => d.off === 'Nghỉ hè')).toBe(true);
    const may = week('12A1', '2029-05-28'); expect(may[0]!.cells[0]!.kind).toBe('chao_co'); expect(may[1]!.cells[0]!.kind).toBe('on_thi');
    expect(week('10A1', '2029-05-28')[1]!.cells.some((c) => c.kind === 'on_thi')).toBe(false);
  });
  it('ngày đầu đợt ôn có ghi chú, trường chưa có lớp 12 thì không', () => {
    expect(notesOn(from('2029-05-20'), span.start).some((n) => n.text.includes('ôn thi đại học'))).toBe(true);
    expect(notesOn({ ...makeSchool(), date: '2029-05-20' }, span.start).some((n) => n.text.includes('ôn thi'))).toBe(false);
  });
});

it('mở tệp luật chơi nào trước cũng khởi động được', async () => {
  const bad: string[] = [];
  for (const [file, load] of Object.entries(import.meta.glob('../src/engine/*.ts'))) { vi.resetModules(); try { await load(); } catch (e) { bad.push(`${file}: ${String(e)}`); } }
  expect(bad).toEqual([]);
}, 60_000);
