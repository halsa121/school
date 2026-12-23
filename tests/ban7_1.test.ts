import { describe, expect, it } from 'vitest';
import { SOCIETIES, getSociety } from '../src/data/societies';
import { getRoomSign } from '../src/data/rooms';
import { buildRoom, demolishProblem } from '../src/engine/building';
import { toggleClub } from '../src/engine/classLife';
import { advanceTime } from '../src/engine/dayEngine';
import { honourRoll } from '../src/engine/honours';
import { closeSociety, fairDay, foundSociety, inSeason, interest, leaderChoices, meetingToday, needsOf, reviewSocieties, setLeader, societyFair, societyMonth, volunteers } from '../src/engine/societies';
import { S, activeSocieties, advisorOf, societiesOfStudent, societyJoy, societyOn, societyPower } from '../src/engine/societyCore';
import { parseSave, serialize } from '../src/engine/storage';
import { newRng } from '../src/engine/rng';
import { generateWorker } from '../src/engine/workers';
import { weekdayIndex } from '../src/engine/timetable';
import type { RoomTypeId, SchoolState, SocietyId } from '../src/types';
import { bigSchool, playUntil } from './helpers';

const room = (type: RoomTypeId, level: number, slot: string, club?: SocietyId) => ({ id: `phong-${slot}`, type, level: level as 1, slot, classId: null, builtOn: '2026-09-01', ...(club ? { club } : {}) });
const day = (s: SchoolState, date: string, minuteOfDay = 420): SchoolState => ({ ...s, date, minuteOfDay, dayOpened: true });
const big = day({ ...bigSchool(), happiness: 90, reputation: 90, wordOfMouth: 80 }, '2026-10-05');
/** Dựng thẳng câu lạc bộ, bỏ qua điều kiện, để thử phần vận hành. */
function run(s: SchoolState, id: SocietyId, slot = 't8-3'): SchoolState {
  const members = volunteers(s, id).slice(0, 14).map((x) => x.id), base = { ...s, rooms: [...s.rooms, room('phong_clb', 1, slot, id)], societies: { ...s.societies, [id]: { since: s.date, advisorId: s.teachers[0]!.id, leaderId: null, members, budget: 'vua' as const, paused: [], steadySince: s.date, sessions: 0 } } };
  const leader = leaderChoices(base, id)[0];
  return setLeader(base, id, leader!.id).state;
}

describe('mười sáu câu lạc bộ', () => {
  it('đủ mười sáu, bốn bậc khó, cấp mở từ 11 tới 15', () => {
    expect(SOCIETIES).toHaveLength(16);
    expect([1, 2, 3, 4].map((t) => SOCIETIES.filter((s) => s.tier === t).length)).toEqual([4, 5, 4, 3]);
    expect(Math.min(...SOCIETIES.map((s) => s.level))).toBe(11);
    expect(Math.max(...SOCIETIES.map((s) => s.level))).toBe(15);
    for (const s of SOCIETIES) for (const n of needsOf(big, s.id)) { expect(n.text.length, s.name).toBeGreaterThan(5); expect(n.now, `${s.name}: ${n.text}`).not.toBe(''); }
  });
  it('phòng xây ra để trống, có câu lạc bộ dọn vào mới thành phòng của câu lạc bộ đó', () => {
    const built = buildRoom({ ...big, grounds: { ...big.grounds, floors: 9 } }, 'phong_clb', 't8-3');
    expect(built.message).toContain('Khánh thành');
    expect(getRoomSign(built.state.rooms.at(-1)!)).toBe('PHÒNG CÂU LẠC BỘ');
    const ready = { ...built.state, rooms: [...built.state.rooms, room('thu_vien', 5, 't8-1')], workers: [...built.state.workers, generateWorker(newRng(big, 1), 'thu_thu', big.place, 'tt', new Set(), 2026)] };
    expect(needsOf(ready, 'sach').filter((n) => !n.ok)).toEqual([]);
    const done = foundSociety(ready, 'sach');
    expect(done.ok, done.message).toBe(true);
    const home = done.state.rooms.find((r) => r.type === 'phong_clb')!;
    expect(home.club).toBe('sach');
    expect(getRoomSign(home)).toBe('CLB SÁCH');
    expect(done.state.fund).toBe(ready.fund - getSociety('sach').fee);
    expect(demolishProblem(done.state, home)).toContain('CLB Sách');
    const closed = closeSociety(done.state, 'sach').state;
    expect(closed.rooms.find((r) => r.type === 'phong_clb')!.club).toBeUndefined();
  });
  it('thiếu điều kiện thì không mở được, CLB Cờ không cần phòng', () => {
    expect(foundSociety(big, 'khkt').ok).toBe(false);
    const co = foundSociety(big, 'co');
    expect(co.ok, co.message).toBe(true);
    expect(foundSociety({ ...big, happiness: 60 }, 'co').message).toContain('hạnh phúc');
  });
  it('các em chọn theo tính nết và điểm, không ai biết tiềm năng ẩn', () => {
    const s = big.students[0]!, hidden = { ...s, insight: { ...s.insight, stage: 0 as const } };
    for (const d of SOCIETIES) expect(interest({ ...hidden, potential: { ...hidden.potential, tier: 5 } }, d)).toBe(interest({ ...hidden, potential: { ...hidden.potential, tier: 1 } }, d));
  });
  it('Ngày hội rơi vào Thứ 6 tuần hai tháng 9, mỗi em nhiều nhất hai câu lạc bộ, Chủ nhiệm khối 11–12', () => {
    for (let y = 2026; y < 2046; y++) { const d = fairDay(y); expect(weekdayIndex(d)).toBe(4); expect(Number(d.slice(8))).toBeGreaterThanOrEqual(8); expect(Number(d.slice(8))).toBeLessThanOrEqual(14); }
    let s = big;
    for (const [i, d] of SOCIETIES.entries()) s = run(s, d.id, `t${2 + Math.floor(i / 4)}-${20 + i}`);
    s = societyFair(s).state;
    for (const x of s.students) expect(societiesOfStudent(s, x.id).length).toBeLessThanOrEqual(S.perStudent);
    for (const [id, c] of activeSocieties(s)) { const lead = s.students.find((x) => x.id === c.leaderId); expect(lead, id).toBeDefined(); expect(Number(lead!.classId!.slice(0, 2)), id).toBeGreaterThanOrEqual(11); expect(c.members).toContain(lead!.id); }
    expect(activeSocieties(s).length).toBeGreaterThan(8);
  });
  it('sinh hoạt hằng tuần: thân bạn khác lớp, giỏi thêm môn của câu lạc bộ', () => {
    const s = run(big, 'khkt'), wed = day(s, '2026-10-08', 960);
    expect(meetingToday(wed)).toEqual(['khkt']);
    const cross = (x: SchoolState) => { const cls = new Map(x.students.map((p) => [p.id, p.classId])); return x.students.reduce((n, p) => n + p.friends.filter((f) => cls.get(f.studentId) !== p.classId).reduce((a, f) => a + f.affinity, 0), 0); };
    const after = advanceTime(wed, 60 * 4).state;
    expect(after.societies.khkt!.sessions).toBe(1);
    expect(cross(after)).toBeGreaterThan(cross(wed) + 20);
  });
  it('tạm ngưng khi thiếu Chủ nhiệm, cố vấn hay thành viên; cố vấn nghỉ có người dạy thay thì vẫn chạy', () => {
    const s = run(big, 'am_nhac'), gone = reviewSocieties({ ...s, students: s.students.filter((x) => x.id !== s.societies.am_nhac!.leaderId) });
    expect(gone.state.societies.am_nhac!.paused.join()).toContain('Chủ nhiệm');
    expect(societyPower(gone.state, 'am_nhac')).toBe(0);
    expect(societyJoy(gone.state)).toBe(0);
    expect(gone.feed[0]!.text).toContain('tạm ngưng');
    const back = setLeader(gone.state, 'am_nhac', leaderChoices(gone.state, 'am_nhac')[0]!.id).state;
    expect(societyOn(back, 'am_nhac')).toBe(true);
    const few = reviewSocieties({ ...s, societies: { am_nhac: { ...s.societies.am_nhac!, members: s.societies.am_nhac!.members.slice(0, 2) } } }).state;
    expect(few.societies.am_nhac!.paused.length).toBeGreaterThan(0);
    const teacher = s.teachers[0]!, away = { ...s, teachers: s.teachers.map((t) => (t === teacher ? { ...t, suspended: { until: '2026-12-01', classes: [], homeroom: null, ill: true as const } } : t)) };
    expect(reviewSocieties(away).state.societies.am_nhac!.paused.join()).toContain('cố vấn');
    const cover = { ...away, teachers: [...away.teachers, { ...s.teachers[3]!, id: 'thay', contract: { ...s.teachers[3]!.contract, coverFor: teacher.id } }] };
    expect(reviewSocieties(cover).state.societies.am_nhac!.paused).toEqual([]);
    expect(advisorOf(cover, cover.societies.am_nhac!)!.covering!.id).toBe('thay');
  });
  it('quỹ tháng, truyền miệng của CLB Truyền thông, nhóm chiều cùng loại nhường chỗ', () => {
    const s = day(run(big, 'truyen_thong'), '2026-10-25'), paid = societyMonth(s);
    expect(paid.fund).toBeLessThan(s.fund);
    expect(paid.wordOfMouth).toBeGreaterThan(s.wordOfMouth);
    expect(paid.wordOfMouth - s.wordOfMouth).toBeLessThan(0.6);
    expect(inSeason('2027-07-01')).toBe(false);
    expect(toggleClub({ ...run(big, 'the_thao'), clubs: [] }, 'the_thao').ok).toBe(false);
  });
  it('bản lưu cũ nâng cấp được, câu lạc bộ lưu rồi mở lại y nguyên', () => {
    const s = run(big, 'co'), raw = JSON.parse(serialize(s)), again = parseSave(JSON.stringify(raw));
    expect(again.ok && again.data.school.societies).toEqual(s.societies);
    const old = JSON.parse(serialize(big)); delete old.school.societies; delete old.school.deeds; delete old.school.foodFault;
    const up = parseSave(JSON.stringify(old));
    expect(up.ok && up.data.school.societies).toEqual({});
  });
  it('chạy một năm học, câu lạc bộ sống đều và số liệu không vỡ', () => {
    let s: SchoolState = { ...run(run(big, 'the_thao', 't8-3'), 'sach', 't8-4'), date: '2026-10-05', dayOpened: false };
    s = playUntil(s, '2026-12-01', 600);
    expect(s.societies.sach!.sessions).toBeGreaterThan(6);
    expect(Number.isFinite(s.happiness)).toBe(true);
  }, 60_000);
});

describe('bảng vàng ở sảnh', () => {
  it('liệt kê theo khóa, ai đạt danh hiệu gì', () => {
    const s = { ...big, students: big.students.map((x, i) => (i === 0 ? { ...x, awards: [{ date: '2026-11-12', title: 'Giải Nhất môn Toán, Học sinh Giỏi cấp Trường' }] } : x)) }, roll = honourRoll(s);
    expect(roll[0]!.people[0]!.name).toBe(big.students[0]!.fullName);
    expect(roll[0]!.people[0]!.honours[0]!.text).toContain('Giải Nhất');
    expect(roll[0]!.to - roll[0]!.from).toBe(3);
  });
});
