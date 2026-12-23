import { describe, expect, it } from 'vitest';
import { GAME_CONFIG } from '../src/config/gameConfig';
import { SOCIETIES } from '../src/data/societies';
import { aidList, aidReason, alumniGifts, amountOf, canTeach, grantAid, returnedCount, returningTeacher, topEntrant, withReturning } from '../src/engine/alumniNet';
import { graduateSeniors, makeRecord } from '../src/engine/academicYear';
import { bookInspection, inspectionCriteria, inspectionProblem, receiveInspection, topRateNeeded } from '../src/engine/inspection';
import { levelUpStatus } from '../src/engine/progression';
import { hireTeacher } from '../src/engine/staff';
import { parseSave, serialize } from '../src/engine/storage';
import { newRng } from '../src/engine/rng';
import type { Alumni, ClassId, SchoolState, Society, SocietyId } from '../src/types';
import { addDays } from '../src/utils/date';
import { bigSchool, playUntil } from './helpers';

const N = GAME_CONFIG.alumniNet;
/** Trường Cấp 16 có 24 cựu học sinh thành đạt khóa `year`. */
function veteran(date: string, year: number, level = 16): SchoolState {
  const s = bigSchool(level), first = s.students[0]!.classId, asSenior = { ...s, students: s.students.map((x) => (x.classId === first ? { ...x, classId: '12A9' as ClassId } : x)) };
  const out = graduateSeniors({ ...asSenior, date: `${year}-06-10` }, newRng(s, 1)).state;
  const alumni = out.alumni.map((a): Alumni => { const { pending: _p, ...rest } = a; return { ...rest, graduationYear: year, universityAdmitted: true, successful: true, admitted: { wish: 1, school: 'dhqghn', major: 'su_pham_toan', total: 26 } }; });
  return { ...s, date, alumni, students: s.students.filter((x) => x.classId !== first).map((x) => ({ ...x, classId: x.classId && (`10${x.classId.slice(2)}` as ClassId) })), dayOpened: true, minuteOfDay: 420 };
}

describe('Quỹ Học bổng Cựu học sinh', () => {
  it('người thành đạt góp mỗi quý vào quỹ riêng, từ Cấp 14', () => {
    const s = veteran('2032-10-01', 2028), got = alumniGifts(s);
    expect(got.state.alumniFund.balance).toBeGreaterThan(0); expect(got.state.fund).toBe(s.fund); expect(got.feed).toHaveLength(1);
    expect(got.state.alumni.reduce((n, a) => n + a.donatedTotal, 0)).toBe(got.state.alumniFund.balance);
    expect(alumniGifts({ ...s, date: '2032-11-01' }).feed).toHaveLength(0); expect(alumniGifts({ ...s, level: 13 }).feed).toHaveLength(0);
    const ordinary = { ...s, alumni: s.alumni.map((a) => ({ ...a, successful: false })) }; expect(alumniGifts(ordinary).state.alumniFund.balance).toBe(0);
  });
  it('chỉ Thủ khoa đầu vào và em vượt khó; không trừ ngân quỹ; mỗi học kỳ một lần', () => {
    const raw = veteran('2032-10-02', 2028), s: SchoolState = { ...raw, alumniFund: { balance: 20_000_000, log: [] }, students: raw.students.map((x, i) => ({ ...x, family: { ...x.family, backgroundId: i < 3 ? 'vuot_kho' as const : i === 3 ? 'tu_lap' as const : 'tri_thuc' as const }, ...(i === 3 ? { lodging: { kind: 'o_tro' as const, since: '2032-09-01' } } : {}) })) };
    const list = aidList(s), top = topEntrant(s)!; expect(list[0]!.student.id).toBe(top.id); expect(list[0]!.reason).toBe('thu_khoa');
    expect(list.some((x) => x.student.id === s.students[3]!.id)).toBe(true); expect(list.length).toBeLessThanOrEqual(5);
    const rich = s.students.find((x) => x.family.backgroundId === 'tri_thuc' && x.id !== top.id)!; expect(aidReason(s, rich)).toBeNull(); expect(grantAid(s, [rich.id]).ok).toBe(false);
    const done = grantAid(s, [top.id]); expect(done.ok).toBe(true); expect(done.state.fund).toBe(s.fund); expect(done.state.alumniFund.balance).toBe(20_000_000 - amountOf('thu_khoa'));
    expect(grantAid(done.state, [top.id]).ok).toBe(false); expect(grantAid({ ...done.state, date: addDays(s.date, N.termDays + 1) }, [top.id]).ok).toBe(true);
    const all = grantAid(s, list.map((x) => x.student.id)); expect(all.state.alumniFund.balance).toBeGreaterThanOrEqual(0);
    expect(grantAid({ ...s, alumniFund: { balance: 0, log: [] } }, [top.id]).message).toMatch(/chưa đủ/);
  });
});

describe('cựu học sinh về làm giáo viên', () => {
  it('chỉ ngành sư phạm hoặc trường top đầu, sau ít nhất bốn năm', () => {
    const [a] = veteran('2032-10-01', 2028).alumni as [Alumni];
    expect(canTeach(a, 2031)).toBe(false); expect(canTeach(a, 2032)).toBe(true); expect(canTeach({ ...a, teaching: true }, 2032)).toBe(false);
    const other = { ...a, admitted: { ...a.admitted!, school: 'dhgtvt', major: 'co_khi' } }; expect(canTeach(other, 2033)).toBe(false); expect(canTeach({ ...other, topUniversity: 'Đại học Bách khoa Hà Nội' }, 2033)).toBe(true);
  });
  it('nộp đơn với truyền cảm hứng và hài lòng rất cao, nhận về thì Sổ ghi nghề mới', () => {
    const s = veteran('2032-10-01', 2028), months = Array.from({ length: 12 }, (_, i) => withReturning({ ...s, date: `2033-${String(i + 1).padStart(2, '0')}-01`, teacherMarket: { month: '', candidates: [] } })), hit = months.find((m) => m.teacherMarket.candidates.length > 0)!;
    expect(hit).toBeDefined(); const t = hit.teacherMarket.candidates[0]!, a = s.alumni.find((x) => `cuu-${x.studentId}` === t.id)!;
    expect(t.fullName).toBe(a.fullName); expect(t.stats.truyenCamHung).toBeGreaterThanOrEqual(88); expect(t.stats.haiLong).toBeGreaterThanOrEqual(92); expect(t.subjectGroup).toBe('toan'); expect(returningTeacher(s, a)?.fullName).toBe(t.fullName);
    for (const kind of ['co_huu', 'thinh_giang'] as const) {
      const done = hireTeacher({ ...hit, teachers: hit.teachers.slice(0, 20) }, t.id, kind); expect(done.ok).toBe(true); expect(returnedCount(done.state)).toBe(1);
      expect(done.state.alumni.find((x) => x.studentId === a.studentId)?.teaching).toBe(true);
      const back = parseSave(serialize(done.state)); expect(back.ok && returnedCount(back.data.school)).toBe(1);
    }
  });
});

describe('Kiểm định cấp Tỉnh', () => {
  function ready(): SchoolState {
    const s = veteran('2032-10-05', 2032, 14), club: Society = { since: '2031-09-05', advisorId: s.teachers[0]!.id, leaderId: null, members: [], budget: 'vua', paused: [], steadySince: '2032-03-01', sessions: 9 };
    const kid = s.alumni[0]!, year = makeRecord({ ...s.students[0]!, awards: [{ date: '2032-04-08', title: 'Huy chương Vàng môn Toán, Olympic Truyền thống 30/4' }, { date: '2032-04-08', title: 'Huy chương Bạc môn Vật lý, Olympic Truyền thống 30/4' }] }, '11A1', 2031, 'Cô Lan');
    return { ...s, happiness: 85, rooms: s.rooms.map((r) => ({ ...r, level: 7 as const })), societies: Object.fromEntries(SOCIETIES.slice(0, 4).map((d) => [d.id, club])) as Partial<Record<SocietyId, Society>>, alumni: [{ ...kid, records: [year] }, ...s.alumni.slice(1)], counters: { ...s.counters, cohorts: [{ graduationYear: 2032, studentCount: 40, passRate: 100, universityRate: 90, topCount: 12, averageScore: 8.6 }] } };
  }
  it('đủ năm tiêu chí thì nhận cờ và mở đường lên Cấp 15', () => {
    const s = ready(); expect(inspectionCriteria(s).map((c) => c.ok)).toEqual([true, true, true, true, true]);
    const flag = (x: SchoolState) => levelUpStatus(x).conditions.find((c) => c.label.startsWith('Cờ Thi đua'))?.ok; expect(flag(s)).toBe(false);
    const booked = bookInspection(s); expect(booked.ok).toBe(true); expect(inspectionProblem(booked.state)).toMatch(/Đoàn đến/);
    const got = receiveInspection({ ...booked.state, date: booked.state.inspection.on! }).state; expect(got.inspection.status).toBe('dat'); expect(flag(got)).toBe(true); expect(got.reputation).toBeGreaterThan(s.reputation);
  });
  it('thiếu một tiêu chí là trượt; hẹn lại sau 90 ngày; không nhận trong hè', () => {
    const s = ready(), broken: [string, SchoolState][] = [
      ['Câu lạc bộ', { ...s, societies: Object.fromEntries(Object.entries(s.societies).map(([id, c], i) => [id, i === 0 ? { ...c!, paused: ['Thiếu cố vấn'] } : c!])) }],
      ['Phòng học, phòng chức năng', { ...s, rooms: s.rooms.map((r) => ({ ...r, level: 5 as const })) }],
      ['Mũi nhọn', { ...s, alumni: s.alumni.map((a) => ({ ...a, records: [] })), students: s.students.map((x) => ({ ...x, awards: [] })) }],
      ['Đại học top đầu', { ...s, counters: { ...s.counters, cohorts: s.counters.cohorts.map((c) => ({ ...c, topCount: 1 })) } }],
      ['Hạnh phúc', { ...s, happiness: 82 }],
    ];
    for (const [name, x] of broken) { expect(inspectionCriteria(x).filter((c) => !c.ok).map((c) => c.name)).toEqual([name]); expect(receiveInspection({ ...x, inspection: { status: 'hen', on: x.date } }).state.inspection.status).toBe('truot'); }
    expect(inspectionProblem({ ...s, inspection: { status: 'truot', on: s.date } })).toMatch(/Đăng ký lại/); expect(inspectionProblem({ ...s, date: '2032-07-02' })).toMatch(/năm học/); expect(inspectionProblem({ ...s, level: 13 })).toMatch(/Cấp 14/);
    expect(topRateNeeded(s)).toBe(15);
  });
  it('bản lưu cũ có quỹ trống, chưa kiểm định; chơi tiếp cả quý không hỏng', () => {
    const s = ready(), raw = JSON.parse(serialize({ ...s, alumniFund: { balance: 9_000_000, log: [] } })); expect(raw.school.alumniFund.balance).toBe(9_000_000);
    delete raw.school.alumniFund; delete raw.school.inspection; const old = parseSave(JSON.stringify(raw)); expect(old.ok && [old.data.school.alumniFund.balance, old.data.school.inspection.status]).toEqual([0, 'chua']);
    const end = playUntil(bookInspection(s).state, '2033-01-03'); expect(['dat', 'truot']).toContain(end.inspection.status); expect(end.alumniFund.balance).toBeGreaterThan(0);
  }, 60000);
});
