import { describe, expect, it } from 'vitest';
import { DIRECT_LABEL, ENTRY_TOTAL, FEW_PEOPLE, PRIORITY_TWO } from '../src/data/entry';
import { acceptEntrance, admissionApplicants, entranceResults, holdEntranceExam } from '../src/engine/academicYear';
import { ActorSystem } from '../src/engine/actors';
import { claimsOf, entranceScores, entryNote, prizeScale } from '../src/engine/entry';
import { gatesOf } from '../src/engine/gates';
import { nightProblem, openNight } from '../src/engine/night';
import { generateStudentApplicants, suggestStudents } from '../src/engine/recruitment';
import { parseSave, serialize } from '../src/engine/storage';
import { WORLD } from '../src/engine/worldLayout';
import type { Room, SchoolState, Student } from '../src/types';
import { PROVINCES_34 } from '../src/data/provinces34';
import { makeSchool, playUntil } from './helpers';

const base = makeSchool(), pool = (provinceId: string) => [1, 2, 3, 4, 5].flatMap((n) => generateStudentApplicants(n * 77, { count: 200, place: { provinceId, ward: 0 } }));

describe('ra vào trường phải qua cổng', () => {
  /** Ghi lại mọi chỗ có người bước từ ngoài đường vào trong khuôn viên hoặc ngược lại. */
  const crossings = (state: SchoolState, from: number, to: number): number[] => {
    const scene = new ActorSystem(), last = new Map<string, boolean>(), at: number[] = [];
    for (let m = from; m < to; m += 0.05) {
      scene.sync(state, m); scene.step(0.05, state);
      for (const a of [...scene.actors, ...scene.crew]) {
        if (a.zone === 'away' && a.y < 700) { last.delete(a.personId); continue; } // về phòng Ký túc xá
        const outside = a.zone === 'away' || (a.zone === 'walk' && a.y >= 705), before = last.get(a.personId);
        if (before !== undefined && before !== outside) at.push(a.x);
        last.set(a.personId, outside);
      }
    }
    return at;
  };
  it('chỉ có cổng chính thì sáng tới, trưa mua quà, chiều về đều đi qua cổng chính', () => {
    const s = playUntil(base, '2026-10-07'), xs = [...crossings(s, 370, 440), ...crossings(s, 515, 575), ...crossings(s, 1000, 1080)];
    expect(xs.length).toBeGreaterThan(30); for (const x of xs) { expect(x).toBeGreaterThan(150); expect(x).toBeLessThan(345); }
  }, 60_000);
  it('có cổng phụ thì lan can hành lang chừa lối đúng chỗ cổng phụ', () => {
    const day = playUntil(base, '2026-10-07'), side: Room = { id: 'cong-phu', type: 'cong_phu', level: 5, slot: 't1-8', classId: null, builtOn: day.date }, s: SchoolState = { ...day, level: 13, grounds: { ...day.grounds, columns: 9, stairs: 1 }, rooms: [...day.rooms, side] };
    const doors = gatesOf(s).filter((g) => g.id !== 'chinh').map((g) => g.x), xs = [...crossings(s, 370, 440), ...crossings(s, 1000, 1080)]; expect(doors).toHaveLength(1);
    for (const x of xs) expect((x > 150 && x < 345) || doors.some((d) => Math.abs(d - x) < 36), String(x)).toBe(true);
    expect(doors[0]).toBeGreaterThan(WORLD.corridorX);
  }, 60_000);
});

describe('điểm thi lớp 10', () => {
  it('bằng tổng ba bài thi cộng điểm ưu tiên và khuyến khích', () => {
    for (const p of ['01', '04', '46']) for (const s of pool(p)) {
      const r = entranceScores(s, p); expect(r.total).toBe(r.toan + r.van + r.anh + r.priority + r.bonus); expect([0, 1, 2]).toContain(r.priority); expect(r.bonus).toBeLessThanOrEqual(1.5);
      expect(r.toan + r.van + r.anh).toBeLessThanOrEqual(ENTRY_TOTAL); expect(claimsOf(s)).toEqual(r.claims);
      if (s.ethnicity !== 'kinh') expect(r.priority).toBeGreaterThanOrEqual(1);
      if (FEW_PEOPLE.has(s.ethnicity)) expect(r.claims.direct).not.toBeNull();
    }
    expect(prizeScale('01')).toEqual([1.5, 1, 0.5]); for (const { id } of PROVINCES_34) { const [a, b, c] = prizeScale(id); expect(a).toBeLessThanOrEqual(1.5); expect(a).toBeGreaterThan(b); expect(b).toBeGreaterThan(c); }
  });
  it('đủ năm diện tuyển thẳng, bảy diện cộng 2 điểm; miền núi nhiều em được cộng hơn', () => {
    expect(Object.keys(DIRECT_LABEL)).toHaveLength(5); expect(PRIORITY_TWO).toHaveLength(7);
    const share = (p: string) => pool(p).filter((s) => claimsOf(s).priority).length / 1000; expect(share('04')).toBeGreaterThan(share('01') + 0.3); expect(share('01')).toBeLessThan(0.15);
    const who = (more: Partial<Student>): Student => ({ ...base.students[0]!, id: 'x1', ethnicity: 'kinh', hometown: 'Hà Nội', ...more });
    expect(claimsOf(who({ ethnicity: 'si_la' })).direct?.id).toBe('rat_it_nguoi'); expect(claimsOf(who({ ethnicity: 'tay' })).priority?.points).toBe(1); expect(entryNote(who({ ethnicity: 'si_la' }), '10A1')).toContain('tuyển thẳng');
  });
  const july: SchoolState = { ...base, date: '2027-07-05', level: 8, grounds: { ...base.grounds, floors: 3 }, place: { provinceId: '04', ward: 0 }, admission: { year: 2027, seed: 4321, status: 'open', cutoff: null, basis: { level: 8, reputation: 60, wordOfMouth: 60 }, accepted: [] }, rooms: [...base.rooms, ...['t3-2', 't3-5'].map((slot): Room => ({ id: slot, type: 'phong_hoc', level: 1, slot, classId: null, builtOn: '2027-06-10' }))] };
  it('em tuyển thẳng được xếp chỗ trước dù điểm sàn cao tới đâu, thủ khoa vẫn là em điểm thi cao nhất', () => {
    const s = holdEntranceExam(july, 21).state, { list, accepted, direct } = entranceResults(s); expect(direct).toBeGreaterThan(0);
    expect(list.slice(0, direct).every((r) => r.scores.claims.direct)).toBe(true); for (const r of list.slice(0, direct)) expect(r.passed || r.rival !== null).toBe(true);
    for (const r of list.slice(direct)) if (r.passed) expect(r.scores.total).toBeGreaterThanOrEqual(21);
    const done = acceptEntrance({ ...s, admission: { ...s.admission!, campaigns: ['hoc_bong'] } }).state.admission!.accepted, free = done.filter((x) => x.monthlyTuition === 0); expect(done).toHaveLength(accepted.length); expect(free).toHaveLength(1); expect(claimsOf(free[0]!).direct).toBeNull();
  });
  it('xét hồ sơ cũng gợi ý em tuyển thẳng trước, không quá số chỗ', () => {
    const all = admissionApplicants(july), ids = suggestStudents(all, 20); expect(ids).toHaveLength(20); expect(new Set(ids).size).toBe(20);
    for (const s of all.filter((x) => claimsOf(x).direct).slice(0, 20)) expect(ids).toContain(s.id);
  });
  it('bản lưu cũ ghi điểm sàn thang 10 thì đổi sang tổng ba môn, chỉ đổi một lần', () => {
    const old = { ...july, lastCutoff: { year: 2026, value: 5.25 }, admission: { ...july.admission!, cutoff: 6.5, announced: 7 } }, one = parseSave(serialize(old)); if (!one.ok) throw new Error(one.errors.join());
    expect(one.data.school.lastCutoff).toEqual({ year: 2026, value: 15.75, outOf: 30 }); expect(one.data.school.admission).toMatchObject({ cutoff: 19.5, announced: 21, outOf: 30 });
    const two = parseSave(serialize(one.data.school)); if (!two.ok) throw new Error(two.errors.join()); expect(two.data.school.lastCutoff!.value).toBe(15.75); expect(two.data.school.admission!.cutoff).toBe(19.5);
  });
});

describe('lịch tối mỗi ô một lớp', () => {
  it('khối đã có lớp tối hôm ấy thì không mở thêm môn khác cùng buổi, buổi khác vẫn mở được', () => {
    const s = { ...playUntil(base, '2026-10-07'), nightClasses: [] }, open = openNight(s, { subject: 'toan', grade: 10, days: 't246', paid: false }); expect(open.ok).toBe(true);
    expect(nightProblem(open.state, { subject: 'van', grade: 10, days: 't246', paid: false })).toBe('Khối 10 đã có lớp tối Thứ 2, 4, 6.'); expect(nightProblem(open.state, { subject: 'van', grade: 10, days: 't35', paid: false })).toBeNull();
  }, 30_000);
});
