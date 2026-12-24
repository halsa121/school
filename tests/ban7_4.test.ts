import { describe, expect, it } from 'vitest';
import { QUOTAS, TEAM_SUBJECTS } from '../src/data/teams';
import { getContest } from './teamKit';
import { SCORED_SUBJECTS, scoredIndex } from '../src/data/subjects';
import { scaleOf } from '../src/data/provinceScale';
import { runContest } from '../src/engine/contests';
import { commonTestToday, runPeriod } from '../src/engine/learning';
import { newRng } from '../src/engine/rng';
import { attendees } from '../src/engine/societies';
import { parseSave, serialize } from '../src/engine/storage';
import { excused, membersOf, onLeave, prizeOf, seasonOf, teamDay } from '../src/engine/teamCore';
import { candidates, closeSquads, holdSelection, makeUpDay, provinceRound, quotaOf, selectionProblem, setLeave, setTutor, toggleSlot, teamMorning, trainTeams } from '../src/engine/teams';
import type { SchoolState, Squad, Student } from '../src/types';
import { addDays } from '../src/utils/date';
import { ActorSystem } from '../src/engine/actors';
import { bellsOf } from '../src/engine/bells';
import { bigSchool, playUntil } from './helpers';

const at = (s: SchoolState, date: string, minuteOfDay = 420): SchoolState => ({ ...s, date, minuteOfDay, dayOpened: true });
const award = (title: string, date: string) => ({ title, date });
const toan = scoredIndex('toan');
/** Trường có nhiều em giỏi Toán, đã có giải ở kỳ thi bên dưới. */
function gifted(title: string, date: string, level = 16, count = 30, mark = 8.9): SchoolState {
  const s = bigSchool(level);
  return { ...s, reputation: 70, students: s.students.map((x, i) => (i % 2 === 0 && i < count * 2 ? { ...x, mastery: x.mastery.map((m, k) => (k === toan ? mark + (i % 7) * 0.1 : m)), awards: [award(title, date)] } : x)) };
}
const HUYEN = 'Giải Nhì môn Toán, Học sinh Giỏi cấp Quận, Huyện', TINH = 'Giải Nhì môn Toán, Học sinh Giỏi cấp thành phố Hà Nội';
const squadOf = (s: SchoolState, kind: Squad['kind'], subject = 'toan'): Squad => s.teams.squads.find((q) => q.kind === kind && q.subject === subject)!;

describe('đọc giải trong Học bạ', () => {
  it('đúng kỳ thi, môn, hạng', () => {
    expect(prizeOf(award(TINH, '2026-03-12'))).toMatchObject({ contest: 'tinh', subject: 'toan', place: 1, year: 2025 });
    expect(prizeOf(award('Giải Ba môn Ngữ văn, kỳ thi Học sinh Giỏi thành phố Huế', '2027-03-12'))).toMatchObject({ contest: 'tinh', place: 2, year: 2026 });
    expect(prizeOf(award('Huy chương Vàng môn Vật lý, Olympic Truyền thống 30/4', '2027-04-08'))).toMatchObject({ contest: 'cum_nam', place: 0 });
    expect(prizeOf(award('Nhất môn Toán, Học sinh Giỏi cấp Trường', '2026-10-14'))).toMatchObject({ contest: 'truong', place: 0 });
    expect(prizeOf(award('Học sinh Giỏi năm học', '2026-10-14'))).toBeNull();
  });
});

describe('điều kiện và chỉ tiêu', () => {
  it('cấp Tỉnh cần Giải Ba Quận, Huyện; Khuyến khích thì chưa đủ', () => {
    const s = bigSchool(6).students[0]!, w = (title: string, date = '2026-12-08'): Student => ({ ...s, awards: [award(title, date)] });
    expect(selectionProblem(s, 'tinh', 'toan', 2026)).not.toBeNull();
    expect(selectionProblem(w(HUYEN), 'tinh', 'toan', 2026)).toBeNull();
    expect(selectionProblem(w(HUYEN, '2025-12-08'), 'tinh', 'toan', 2026)).toBeNull();
    expect(selectionProblem(w(HUYEN, '2024-12-08'), 'tinh', 'toan', 2026)).not.toBeNull();
    expect(selectionProblem(w(HUYEN), 'tinh', 'ly', 2026)).not.toBeNull();
    expect(selectionProblem(w('Giải Khuyến khích môn Toán, Học sinh Giỏi cấp Quận, Huyện'), 'tinh', 'toan', 2026)).not.toBeNull();
  });
  it('Quốc gia chỉ nhận khối 11, 12 có Giải Ba cấp Tỉnh; cụm chuyên chỉ khối 10, 11', () => {
    const s = bigSchool(16).students[0]!, w = (classId: string): Student => ({ ...s, classId: classId as never, awards: [award(TINH, '2026-03-12')] });
    expect(selectionProblem(w('10A1'), 'quoc_gia', 'toan', 2026)).not.toBeNull();
    for (const c of ['11A1', '12A1']) expect(selectionProblem(w(c), 'quoc_gia', 'toan', 2026)).toBeNull();
    expect(selectionProblem(w('12A1'), 'cum', 'toan', 2026)).toMatch(/khối 10 và 11/);
    expect(selectionProblem(w('11A1'), 'cum', 'toan', 2026)).toBeNull();
  });
  it('chỉ tiêu nằm trong khung của bốn nhóm tỉnh, lớn dần theo bậc trường', () => {
    for (const provinceId of ['01', '31', '46', '11']) {
      const place = { provinceId, ward: 0 }, row = QUOTAS[scaleOf(provinceId).group];
      [6, 13, 16].forEach((level, i) => { for (const id of TEAM_SUBJECTS) { const { quota } = quotaOf({ ...bigSchool(level), place, reputation: 80 }, 'tinh', id, 2026); expect(quota).toBeGreaterThanOrEqual(row.tinh[i]![0]); expect(quota).toBeLessThanOrEqual(row.tinh[i]![1]); } });
      const s = { ...bigSchool(16), place, reputation: 80 };
      for (const id of TEAM_SUBJECTS) { const c = quotaOf(s, 'cum', id, 2026).quota, q = quotaOf(s, 'quoc_gia', id, 2026); expect(c).toBeGreaterThanOrEqual(2); expect(c).toBeLessThanOrEqual(4); expect(q.province).toBeGreaterThanOrEqual(row.quoc_gia[0]); expect(q.province).toBeLessThanOrEqual(row.quoc_gia[1]); expect(q.quota).toBeGreaterThanOrEqual(2); }
    }
  });
  it('giải Nhất, Nhì năm trước mở thêm suất nhưng không vượt trần', () => {
    const plain = { ...bigSchool(6), reputation: 0 }, won = { ...plain, students: plain.students.map((s, i) => (i < 3 ? { ...s, awards: [award(TINH, '2026-03-12')] } : s)) };
    expect(quotaOf(won, 'tinh', 'toan', 2026).quota).toBeGreaterThan(quotaOf(plain, 'tinh', 'toan', 2026).quota);
    expect(quotaOf(won, 'tinh', 'toan', 2026).quota).toBeLessThanOrEqual(QUOTAS[scaleOf(plain.place.provinceId).group].tinh[0][1]);
  });
});

describe('vòng chọn', () => {
  it('đầu tháng 1 tự thi chọn: đậu, dự bị, chưa đạt xếp đúng điểm và suất', () => {
    const s = teamMorning(at(gifted(HUYEN, '2026-12-08', 6), '2027-01-05')).state, q = squadOf(s, 'tinh'), dau = membersOf(q);
    expect(dau.length).toBeGreaterThan(0); expect(dau.length).toBeLessThanOrEqual(q.quota);
    for (const e of q.entries) if (e.status !== 'truot') expect(e.score).toBeGreaterThanOrEqual(q.floor);
    expect(q.entries.map((e) => e.score)).toEqual([...q.entries.map((e) => e.score)].sort((a, b) => b - a));
    expect(teamMorning(s).state.teams.squads).toEqual(s.teams.squads);
    expect(teamMorning(at(gifted(HUYEN, '2026-12-08', 5), '2027-01-05')).state.teams.squads).toHaveLength(0);
  });
  it('không đọc tiềm năng còn ẩn', () => {
    const s = at(gifted(HUYEN, '2026-12-08', 6), '2027-01-05'), flip = (tier: 1 | 5): SchoolState => ({ ...s, students: s.students.map((x) => ({ ...x, potential: { ...x.potential, tier } })) });
    expect(holdSelection(flip(1), 'tinh').state.teams.squads).toEqual(holdSelection(flip(5), 'tinh').state.teams.squads);
  });
  it('em dưới điểm sàn thì không được cử, dù còn suất', () => {
    const q = squadOf(holdSelection(at(gifted(HUYEN, '2026-12-08', 6, 30, 4), '2027-01-05'), 'tinh').state, 'tinh');
    expect(membersOf(q)).toHaveLength(0); expect(q.entries.every((e) => e.status === 'truot')).toBe(true);
  });
  it('cụm chuyên tách đội khối 10 và khối 11', () => {
    const s = teamMorning(at(gifted('Nhất môn Toán, Học sinh Giỏi cấp Trường', '2026-10-14', 13), '2027-01-27')).state, two = s.teams.squads.filter((q) => q.kind === 'cum' && q.subject === 'toan');
    expect(two.map((q) => q.grade)).toEqual([10, 11]);
    const grade = new Map(s.students.map((x) => [x.id, x.classId!.slice(0, 2)]));
    for (const q of two) for (const e of q.entries) expect(grade.get(e.id)).toBe(String(q.grade));
  });
  it('Quốc gia hai chặng: trường cử, rồi tranh suất với trường bạn; lớp 11 vượt cấp', () => {
    const one = teamMorning(at(gifted(TINH, '2026-03-12', 16, 40, 9.3), '2026-09-14')).state, first = squadOf(one, 'quoc_gia');
    expect(first.round).toBe(1); expect(first.province).toBeGreaterThan(0); expect(teamDay(one).train.size).toBe(0);
    const two = provinceRound(at(one, '2026-09-26')).state, q = squadOf(two, 'quoc_gia');
    expect(q.round).toBe(2); expect(q.cut).toBeGreaterThanOrEqual(q.floor); expect(membersOf(q).length).toBeLessThanOrEqual(q.province!); expect(q.entries.length).toBe(membersOf(first).length);
    const young = two.students.filter((s) => membersOf(q).includes(s.id) && s.classId!.startsWith('11'));
    expect(young.length).toBeGreaterThan(0); expect(young.every((s) => s.notes.some((n) => n.text.includes('vượt cấp')))).toBe(true);
  });
});

/** Đội tuyển Quốc gia đã chốt, đang giữa nước rút. */
function sprint(leave: 1 | 2 | 3, date = '2026-12-09'): { s: SchoolState; q: Squad; ids: string[] } {
  let s = provinceRound(at(teamMorning(at(gifted(TINH, '2026-03-12', 16, 40, 9.3), '2026-09-14')).state, '2026-09-26')).state;
  s = setLeave(s, squadOf(s, 'quoc_gia').id, leave).state;
  s = { ...s, teams: { ...s.teams, squads: s.teams.squads.map((x) => ({ ...x, slots: [0, 2, 4].map((day) => ({ day, half: 'chieu' as const, room: null })) })) } };
  const q = squadOf(s, 'quoc_gia');
  return { s: at(s, date), q, ids: membersOf(q) };
}
describe('ôn chiều và đặc cách', () => {
  it('đặc cách chỉ có hiệu lực trong năm tuần cuối', () => {
    const { s, ids } = sprint(3), id = ids[0]!;
    expect(onLeave(s, id)).toBe(true); expect(onLeave(at(s, '2026-11-04'), id)).toBe(false); expect(onLeave(at(s, '2027-01-08'), id)).toBe(false);
    expect(excused(s, id, 0, 'su')).toBe('dac_cach'); expect(excused(at(s, '2026-11-04'), id, 0, 'su')).toBeNull(); expect(excused(at(s, '2026-11-04'), id, 6, 'su')).toBe('doi_tuyen');
  });
  it('một phần thì vẫn học Văn, Toán, Ngoại ngữ; không đặc cách thì học đủ sáng', () => {
    const { s, ids } = sprint(2), id = ids[0]!; expect(excused(s, id, 1, 'van')).toBeNull(); expect(excused(s, id, 1, 'su')).toBe('dac_cach');
    const none = sprint(1); expect(excused(none.s, none.ids[0]!, 1, 'su')).toBeNull();
  });
  it('Sổ đầu bài ghi nhãn riêng, không tính vắng, không có tên vi phạm', () => {
    const { s, ids } = sprint(3), after = runPeriod(s, 1, 1).state, lines = Object.values(after.classBooks).flatMap((w) => w?.[0]?.lines ?? []);
    expect(lines.reduce((n, l) => n + (l.dt?.[1] ?? 0), 0)).toBeGreaterThan(0);
    for (const l of lines) for (const [who] of l.ten ?? []) expect(ids).not.toContain(who);
    for (const id of ids) expect(after.students.find((x) => x.id === id)!.absences).toBe(s.students.find((x) => x.id === id)!.absences);
  });
  it('ôn thì tiến bộ môn thi, đặc cách nhiều ôn nhanh hơn', () => {
    const go = (leave: 1 | 2 | 3) => { const { s, q } = sprint(leave), out = trainTeams(s).state; return { out, prep: Math.max(...squadOf(out, 'quoc_gia').entries.map((e) => e.prep)), s, q }; }, a = go(1), c = go(3);
    expect(a.prep).toBeGreaterThan(0); expect(c.prep).toBeGreaterThan(a.prep);
    const id = membersOf(a.q)[0]!, m = (s: SchoolState) => s.students.find((x) => x.id === id)!.mastery;
    expect(m(a.out)[toan]!).toBeGreaterThan(m(a.s)[toan]!); expect(m(a.out).filter((_, i) => i !== toan)).toEqual(m(a.s).filter((_, i) => i !== toan));
  });
  it('giờ ôn thì các em ngồi trong Phòng Đội tuyển, không ngồi ở lớp', () => {
    const { s, ids } = sprint(1), room = { id: 'phong-900', type: 'phong_doi_tuyen' as const, level: 5 as const, slot: 't3-5', classId: null, builtOn: s.date }, school = { ...s, rooms: [...s.rooms.filter((r) => r.slot !== 't3-5'), room] }, start = bellsOf(school).afternoon[0]![0], scene = new ActorSystem();
    for (let m = start + 6; m < start + 9; m += 0.5) { scene.sync(school, m); scene.step(0.5, school); }
    const inside = scene.actors.filter((a) => a.zone === 'room:phong-900'); expect(inside.filter((a) => a.kind === 'student').length).toBeGreaterThan(1); for (const a of inside) if (a.kind === 'student') expect(ids.concat([...teamDay(school).train])).toContain(a.personId);
  });
  it('miễn sinh hoạt câu lạc bộ trùng buổi ôn', () => {
    const { s, ids } = sprint(1), club: SchoolState = { ...s, societies: { ...s.societies, co: { since: s.date, advisorId: null, leaderId: null, members: ids, budget: 'vua', paused: [], steadySince: null, sessions: 0 } } };
    expect(teamDay(club).train.size).toBeGreaterThan(0); expect(attendees(club, 'co')).toHaveLength(0);
  });
  it('thi Quốc gia về phải kiểm tra bù cho đủ điểm Học kỳ I, phụ đạo thì hụt ít hơn', () => {
    const { s, ids } = sprint(3), holes = { ...s, students: s.students.map((x) => (ids.includes(x.id) ? { ...x, books: [{ ...x.books[0], marks: SCORED_SUBJECTS.map(() => [null, null, null, null] as never) }, x.books[1]] as Student['books'] } : { ...x })) };
    let done = closeSquads(at(holes, '2027-01-08'), 'quoc_gia'); expect(Object.keys(done.teams.makeup).sort()).toEqual([...ids].sort());
    expect(setTutor(s, true).ok).toBe(false);
    let tutored = setTutor(done, true).state;
    for (let d = '2027-01-11'; d < '2027-02-28'; d = addDays(d, 1)) { done = makeUpDay(at(done, d)).state; tutored = makeUpDay(at(tutored, d)).state; }
    const average = (x: SchoolState) => { const all = x.students.filter((y) => ids.includes(y.id)).flatMap((y) => y.books[0].marks.flat()); expect(all).not.toContain(null); return (all as number[]).reduce((a, b) => a + b, 0) / all.length; };
    expect(done.teams.makeup).toEqual({}); expect(average(tutored)).toBeGreaterThan(average(done)); expect(tutored.fund).toBeLessThan(done.fund);
  });
  it('đang nghỉ toàn phần thì không bị chấm bài thi cuối kỳ', () => {
    const { s } = sprint(3, '2026-12-18'); expect(commonTestToday(s)).not.toBeNull(); expect(teamDay(s).full.size).toBeGreaterThan(0);
  });
});

describe('ngày thi thật', () => {
  it('đi thi là đội đã chọn, ôn kỹ thì nhiều giải hơn', () => {
    const base = at(teamMorning(at(gifted(HUYEN, '2026-12-08', 6, 30, 8.4), '2027-01-05')).state, '2027-03-12'), team = membersOf(squadOf(base, 'tinh'));
    const count = (prep: number) => { let n = 0; for (let seed = 0; seed < 30; seed++) { const s = { ...base, seed, teams: { ...base.teams, squads: base.teams.squads.map((q) => ({ ...q, entries: q.entries.map((e) => ({ ...e, prep })) })) } }, out = runContest(s, getContest('tinh'), newRng(s, 14)).state; for (const x of out.students) { const more = x.awards.length - s.students.find((y) => y.id === x.id)!.awards.length; if (more > 0) { expect(team).toContain(x.id); n += more; } } } return n; };
    expect(count(1)).toBeGreaterThan(count(0));
  });
  it('đã thi chọn mà không ai đậu thì trường không có đội dự thi', () => {
    const s = at(teamMorning(at(gifted(HUYEN, '2026-12-08', 6, 30, 4), '2027-01-05')).state, '2027-03-12'), out = runContest(s, getContest('tinh'), newRng(s, 14));
    expect(out.state.students).toEqual(s.students); expect(out.feed[0]?.text).toContain('không có đội tuyển');
  });
  it('các mốc xếp đúng thứ tự: chọn, ôn, thi', () => {
    for (const provinceId of ['01', '14', '79']) for (const kind of ['tinh', 'cum', 'quoc_gia'] as const) { const s = seasonOf({ place: { provinceId, ward: 0 } }, kind, 2026); expect(s.select < s.train && s.train < s.exam).toBe(true); }
  });
});

describe('bản lưu', () => {
  it('giữ nguyên đội tuyển; bản cũ chưa có thì để trống', () => {
    const { s } = sprint(2), back = parseSave(serialize(s)); expect(back.ok && back.data.school.teams).toEqual(s.teams);
    const raw = JSON.parse(serialize(s)); delete raw.school.teams; const old = parseSave(JSON.stringify(raw)); expect(old.ok && old.data.school.teams).toEqual({ squads: [], held: {}, makeup: {}, tutor: false, home: null, picks: {} });
  });
  it('chạy từ vòng chọn tới sau kỳ thi cấp Tỉnh, đội có tiến độ và khép lại', () => {
    const s = playUntil({ ...at(gifted(HUYEN, '2026-12-08', 8), '2027-01-04'), dayOpened: true }, '2027-03-14'), q = squadOf(s, 'tinh');
    expect(q.done).toBe(true); expect(q.sessions).toBeGreaterThan(12); expect(Math.max(...q.entries.map((e) => e.prep))).toBeGreaterThan(0.3);
    expect(toggleSlot(s, q.id, 1, 'toi').ok).toBe(false); expect(candidates(s, 'tinh', 'toan', null).length).toBeGreaterThan(0);
  });
});
