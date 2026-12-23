import { describe, expect, it } from 'vitest';
import { MAJORS, SCHOOL_GROUPS, UNIVERSITIES, getMajor, getUniversity } from '../src/data/universities';
import { graduateSeniors } from '../src/engine/academicYear';
import { getEvent, resolveEvent } from '../src/engine/eventsEngine';
import { newRng } from '../src/engine/rng';
import { parseSave, serialize } from '../src/engine/storage';
import { adviceProblem, adviseWishes, admitSeniors, blockTotal, cutoffOf, ensureWishes, examYear, lightOf, overallLight, runMock, seniorsOf, valedictorian } from '../src/engine/wishes';
import type { ClassId, SchoolState } from '../src/types';
import { makeSchool, playUntil } from './helpers';

const base = makeSchool();
/** Lớp duy nhất của trường thử nay là lớp 12, sức học trải từ yếu tới giỏi. */
const senior = (date: string, level = 9, spread = true): SchoolState => ensureWishes({
  ...base, level, date, minuteOfDay: 400, dayOpened: true, fund: 900_000_000, eventQueue: [],
  students: base.students.map((s, i) => ({ ...s, classId: '12A1' as ClassId, mastery: s.mastery.map((m) => (spread ? 4.6 + (i / base.students.length) * 5 + (m % 1) * 0.4 : m)) })),
  teachers: base.teachers.map((t) => ({ ...t, homeroomClass: t.homeroomClass ? ('12A1' as ClassId) : null, assignedClasses: ['12A1' as ClassId] })),
  rooms: base.rooms.map((r) => (r.classId ? { ...r, classId: '12A1' as ClassId } : r)), timetables: { ['12A1' as ClassId]: base.timetables['10A1' as ClassId]! }, seating: { ['12A1' as ClassId]: base.seating['10A1' as ClassId]! },
});

describe('trường đại học và ngành', () => {
  it('đủ bốn nhóm ở cả ba miền, ngành nào cũng có thật, điểm chuẩn nhóm trên cao hơn nhóm dưới', () => {
    for (const u of UNIVERSITIES) { expect(u.majors.length).toBeGreaterThan(0); for (const m of u.majors) expect(getMajor(m), `${u.name}: ${m}`).toBeDefined(); }
    for (const region of ['bac', 'trung', 'nam'] as const) for (const g of SCHOOL_GROUPS) expect(UNIVERSITIES.some((u) => u.group === g.id && (u.region === region || u.region === 'ca_nuoc')), `${region} ${g.name}`).toBe(true);
    const mean = (g: string) => { const l = UNIVERSITIES.filter((u) => u.group === g); return l.reduce((a, u) => a + u.base, 0) / l.length; };
    expect(mean('top')).toBeGreaterThan(mean('kha')); expect(mean('kha')).toBeGreaterThan(mean('vung')); expect(mean('vung')).toBeGreaterThan(mean('cao_dang'));
    for (const m of MAJORS) expect(UNIVERSITIES.some((u) => u.majors.includes(m.id)), m.name).toBe(true);
  });
});

describe('nguyện vọng và thi thử', () => {
  it('em nào ở lớp 12 cũng có ba nguyện vọng khác nhau, lớp dưới thì không', () => {
    const s = senior('2029-03-10'); expect(seniorsOf(s)).toHaveLength(s.students.length);
    for (const x of s.students) { expect(new Set(x.wishes!.picks.map((w) => `${w.school}${w.major}`)).size).toBe(3); for (const w of x.wishes!.picks) expect(getUniversity(w.school)!.majors).toContain(w.major); }
    expect(ensureWishes(base).students.some((x) => x.wishes)).toBe(false);
  });
  it('hai đợt thi thử chỉ từ Cấp 8, đúng ngày, có điểm từng môn', () => {
    expect(runMock(senior('2029-03-16', 7), newRng(base, 1)).feed).toHaveLength(0);
    const one = playUntil(senior('2029-03-15'), '2029-03-17'), two = playUntil({ ...one, date: '2029-05-10' }, '2029-05-12');
    expect(one.students.every((x) => x.mocks?.length === 1 && x.mocks[0]!.marks.length === 11)).toBe(true); expect(two.students.every((x) => x.mocks?.length === 2)).toBe(true);
  });
  it('đèn xanh khi dư điểm, đỏ khi thiếu nhiều; có em tự chọn quá sức', () => {
    const s = senior('2029-03-10'), year = examYear(s.date), w = s.students[0]!.wishes!.picks[0], own = { ...s.students[0]!, mastery: s.students[0]!.mastery.map(() => 9.9) }, weak = { ...s.students[0]!, mastery: s.students[0]!.mastery.map(() => 3) };
    expect(lightOf(own, w, year)).toBe('xanh'); expect(lightOf(weak, w, year)).toBe('do');
    const lights = s.students.map((x) => overallLight(x, year)); expect(new Set(lights).size).toBeGreaterThan(1);
  });
  it('mỗi em được tư vấn một lần, trước khi khóa sổ cuối tháng 5; xong thì có chỗ chắc hơn', () => {
    const s = senior('2029-03-10'), year = examYear(s.date), risky = s.students.filter((x) => overallLight(x, year) !== 'xanh').at(-1)!;
    for (const a of ['giu_mo', 'vua_suc'] as const) {
      const next = adviseWishes(s, risky.id, a); expect(next.ok).toBe(true); const x = next.state.students.find((y) => y.id === risky.id)!;
      expect(x.wishes!.advised).toBe(a); expect(overallLight(x, year)).toBe('xanh'); expect(adviseWishes(next.state, risky.id, a).ok).toBe(false);
      if (a === 'giu_mo') { expect(x.wishes!.picks[0]).toEqual(risky.wishes!.picks[0]); expect(x.drive!.value).toBe(1); }
    }
    expect(adviceProblem({ date: '2029-06-02' }, risky)).not.toBeNull(); expect(adviceProblem({ date: '2029-03-10' }, base.students[0]!)).not.toBeNull();
  });
});

describe('tháng 6 thi, tháng 7 có kết quả', () => {
  const s = senior('2029-06-10'), out = playUntil(s, '2029-07-19'), done = playUntil(out, '2029-07-21');
  it('trước 20/07 còn chờ, sau đó xét đúng thứ tự nguyện vọng', () => {
    expect(out.alumni).toHaveLength(base.students.length); expect(out.alumni.every((a) => a.pending && !a.universityAdmitted)).toBe(true); expect(out.counters.cohorts[0]!.pending).toBe(true);
    expect(done.alumni.some((a) => a.pending)).toBe(false); expect(done.counters.cohorts[0]!.pending).toBeUndefined();
    for (const a of done.alumni) {
      const ok = a.wishes!.map((w) => a.passed && blockTotal(a.examMarks!, getMajor(w.major)!.field) >= cutoffOf(w, 2029));
      expect(a.admitted?.wish ?? 0).toBe(ok.indexOf(true) + 1);
      if (a.admitted) { const m = getMajor(a.admitted.major)!; expect(a.career).toBe(a.successful ? m.star : m.job); expect(a.universityAdmitted).toBe(getUniversity(a.admitted.school)!.group !== 'cao_dang'); }
    }
    expect(new Set(done.alumni.map((a) => a.admitted?.wish ?? 0)).size).toBeGreaterThan(1); expect(done.counters.cohorts[0]!.universityRate).toBeGreaterThan(0);
    expect(valedictorian(done.alumni, 2029)!.graduationScore).toBe(Math.max(...done.alumni.map((a) => a.graduationScore)));
  });
  it('lưu rồi mở lại giữa lúc chờ vẫn ra cùng kết quả', () => {
    const back = parseSave(serialize(out)); if (!back.ok) throw new Error(back.errors.join());
    expect(admitSeniors({ ...back.data.school, date: '2029-07-20' }, newRng(out, 18)).state.alumni.map((a) => a.career)).toEqual(admitSeniors({ ...out, date: '2029-07-20' }, newRng(out, 18)).state.alumni.map((a) => a.career));
  });
  it('Lễ Tri ân ngày 28/05 từ Cấp 9 lưu kỷ yếu vào sổ', () => {
    const at = (level: number) => playUntil(senior('2029-05-27', level), '2029-05-29');
    const book = at(9).yearbooks[0]!; expect(book.year).toBe(2029); expect(book.classes[0]!.count).toBe(base.students.length); expect(at(8).yearbooks).toHaveLength(0);
    const queued = { ...senior('2029-05-28'), eventQueue: [{ eventId: 'le_tri_an', studentIds: [], teacherIds: [] }] }, none = getEvent('le_tri_an').choices.find((c) => c.id === 'khong')!;
    expect(resolveEvent(queued, none, newRng(base, 3)).state.yearbooks).toHaveLength(0);
  });
  it('trường không có khối 12 thì không có gì xảy ra', () => { expect(graduateSeniors(base, newRng(base, 1)).feed).toHaveLength(0); expect(admitSeniors(base, newRng(base, 1)).feed).toHaveLength(0); });
});
