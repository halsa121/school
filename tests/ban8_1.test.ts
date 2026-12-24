import { describe, expect, it } from 'vitest';
import { bellsOf } from '../src/engine/bells';
import { ActorSystem } from '../src/engine/actors';
import { inWeek, setAfternoon, setCell, setSaturday, subjectCounts } from '../src/engine/scheduler';
import { homeSquad, nationalStage, roomChoices, sessionsOf, slotProblem, squadWeek, stayersOf } from '../src/engine/teamTable';
import { membersOf, teamDay } from '../src/engine/teamCore';
import { clearPicks, foundProblem, pickTeam, provinceRound, setHome, setSlotRoom, teamMorning, teamPlanOf, toggleSlot } from '../src/engine/teams';
import { classHourSlot, commonTestOn, dayKindFor, lessonsAt, mondayOf, slotOf } from '../src/engine/timetable';
import { hourName, weekView } from '../src/engine/weekPlan';
import { parseSave, serialize } from '../src/engine/storage';
import { teamLimit } from '../src/data/teams';
import { scoredIndex } from '../src/data/subjects';
import { ROOM_SPOTS } from '../src/engine/worldLayout';
import type { SchoolState } from '../src/types';
import { addDays } from '../src/utils/date';
import { bigSchool, makeSchool, playUntil } from './helpers';

const base: SchoolState = { ...makeSchool(), date: '2026-10-06', dayOpened: true };
const TINH = 'Giải Nhì môn Toán, Học sinh Giỏi cấp thành phố Hà Nội', TIN = 'Giải Nhì môn Tin học, Học sinh Giỏi cấp thành phố Hà Nội';
/** Đội tuyển Quốc gia môn Toán, Tin đã chốt; đang giữa tháng 10. */
const national: SchoolState = (() => {
  const s = bigSchool(16), i = scoredIndex('toan'), k = scoredIndex('tin');
  const strong: SchoolState = { ...s, date: '2026-09-14', minuteOfDay: 420, dayOpened: true, reputation: 70, students: s.students.map((x, n) => (n % 3 === 2 ? x : { ...x, mastery: x.mastery.map((m, j) => (j === (n % 3 ? k : i) ? 9.4 : m)), awards: [{ title: n % 3 ? TIN : TINH, date: '2026-03-12' }] })) };
  return { ...provinceRound({ ...teamMorning(strong).state, date: '2026-09-26' }).state, date: '2026-10-14' };
})();

describe('khung lịch mới', () => {
  it('sinh hoạt lớp ở tiết cuối sáng Thứ 7; nghỉ Thứ 7 thì dời sang tiết cuối sáng Thứ 6', () => {
    expect(classHourSlot(base)).toBe(slotOf(5, 4)); const off = setSaturday(base, false).state; expect(classHourSlot(off)).toBe(slotOf(4, 4));
    const sat = weekView(base, '10A1', '2026-10-05')[5]!; expect(sat.cells[4]!.kind).toBe('sinh_hoat'); expect(weekView(off, '10A1', '2026-10-05')[5]!.off).not.toBeNull();
    const b = bellsOf({ ...base, date: '2026-10-10' }); expect(hourName({ ...base, date: '2026-10-10' }, b.morning[4]![0] + 5)).toBe('SINH HOẠT LỚP');
  });
  it('chiều chỉ có phụ đạo; lớp không có phụ đạo thì trưa về, trường nghỉ chiều thì tan lúc trưa', () => {
    const cells = base.timetables['10A1']!; for (let d = 0; d < 6; d++) expect(cells[slotOf(d, 7)]?.subject ?? null).toBeNull();
    for (const row of subjectCounts(base, '10A1')) expect(row.count).toBe(row.standard);
    const days = [0, 1, 2, 3, 4].filter((d) => cells[slotOf(d, 5)]?.subject); expect(days).toHaveLength(3);
    const none = setAfternoon(base, 'tu_do').state, b = bellsOf(none); expect(b.afternoon).toHaveLength(0); expect(b.leave).toBeLessThan(b.noon + 30);
    const scene = new ActorSystem(); for (let m = b.noon - 5; m < b.noon + 100; m += 0.25) { scene.sync(none, m); scene.step(0.25, none); }
    expect(scene.actors.filter((a) => a.kind === 'student' && a.zone !== 'away')).toHaveLength(0);
  });
});

describe('thời khóa biểu theo tuần', () => {
  it('ghi rõ kiểm tra 45 phút, thi học kỳ, nghỉ lễ', () => {
    const day = Array.from({ length: 90 }, (_, i) => addDays('2026-09-07', i)).find((d) => commonTestOn(base, d))!, week = weekView(base, '10A1', mondayOf(day)), at = week.find((d) => d.date === day)!;
    expect(at.notes.some((n) => n.text.startsWith('Kiểm tra 45 phút'))).toBe(true); expect(at.cells.filter((c) => c.kind === 'kiem_tra').length).toBeGreaterThan(0);
    for (const c of at.cells) if (c.kind === 'kiem_tra') expect(lessonsAt(base, day, c.slot % 8).every((l) => l.test)).toBe(true);
    expect(weekView(base, '10A1', '2026-12-21')[0]!.cells.filter((c) => c.kind === 'thi')).toHaveLength(2);
    expect(weekView(base, '10A1', '2026-12-28')[4]).toMatchObject({ date: '2027-01-01', off: expect.stringContaining('Tết Dương lịch') as string });
  });
  it('sửa riêng một tuần thì tuần khác giữ nguyên, lưu mở lại vẫn còn', () => {
    const monday = '2026-10-12', slot = slotOf(1, 2), old = base.timetables['10A1']![slot]!, out = setCell(base, '10A1', slot, { subject: null, teacherId: null }, monday); expect(out.ok).toBe(true);
    expect(out.state.timetables).toEqual(base.timetables); expect(inWeek(out.state, monday).timetables['10A1']![slot]!.subject).toBeNull();
    expect(inWeek(out.state, '2026-10-19').timetables['10A1']![slot]).toEqual(old); expect(weekView(out.state, '10A1', monday)[1]!.cells[2]!.own).toBe(true);
    const back = parseSave(serialize(out.state)); expect(back.ok && back.data.school.weekCells).toEqual(out.state.weekCells);
    expect(playUntil(out.state, '2026-10-26').weekCells['10A1']?.[monday]).toBeUndefined();
  });
});

describe('thời khóa biểu đội tuyển', () => {
  it('không lập được mọi môn cùng lúc; tự chọn môn hoặc để trường chọn', () => {
    const s: SchoolState = { ...national, date: '2026-12-14', level: 6, students: national.students.map((x, i) => ({ ...x, awards: [{ title: `Giải Nhì môn ${['Toán', 'Ngữ văn', 'Lịch sử'][i % 3]}, Học sinh Giỏi cấp Quận, Huyện`, date: '2026-12-08' }] })) }; expect(teamLimit('tinh', 6)).toBe(2);
    expect(teamPlanOf(s, 'tinh')).toHaveLength(2); let own = clearPicks(s, 'tinh').state;
    for (const id of ['van', 'su'] as const) own = pickTeam({ ...own, teams: { ...own.teams, picks: { ...own.teams.picks, tinh: own.teams.picks.tinh ?? [] } } }, 'tinh', id).state;
    expect(own.teams.picks.tinh).toEqual(['van', 'su']); expect(foundProblem(own, 'tinh', 'dia')).toContain('2'); expect(pickTeam(own, 'tinh', 'dia').ok).toBe(false);
  });
  it('thêm buổi tối, chọn phòng, không để thầy cô hay học sinh kẹt hai nơi', () => {
    const q = national.teams.squads.find((x) => x.subject === 'toan')!, day = [0, 1, 2, 3, 4].find((d) => !q.slots.some((x) => x.day === d) && slotProblem(national, q, d, 'toi') === null)!;
    const more = toggleSlot(national, q.id, day, 'toi'); expect(more.ok).toBe(true); const mine = more.state.teams.squads.find((x) => x.id === q.id)!, room = roomChoices(more.state, mine, day, 'toi').find((r) => r.classId !== null)!;
    const set = setSlotRoom(more.state, q.id, day, 'toi', room.id).state, now = set.teams.squads.find((x) => x.id === q.id)!; expect(squadWeek(set, now, '2026-10-12').find((w) => w.slot.day === day && w.slot.half === 'toi')!.room!.id).toBe(room.id);
    for (const half of ['chieu', 'toi'] as const) for (let d = 0; d < 6; d++) { const list = sessionsOf({ ...set, date: addDays('2026-10-12', d) }, half), rooms = list.flatMap((x) => x.room?.id ?? []), ids = list.flatMap((x) => x.ids); expect(new Set(rooms).size).toBe(rooms.length); expect(new Set(ids).size).toBe(ids.length); }
  });
  it('giờ đội tuyển thì học với đội, không học phụ đạo với lớp', () => {
    const q = national.teams.squads.find((x) => x.slots.some((s) => s.half === 'chieu'))!, slot = q.slots.find((s) => s.half === 'chieu')!, s = { ...national, date: addDays('2026-10-12', slot.day) }, [from] = bellsOf(s).team.chieu;
    const scene = new ActorSystem(); for (let m = from - 40; m < from + 20; m += 0.5) { scene.sync(s, m); scene.step(0.5, s); }
    const session = sessionsOf(s, 'chieu').find((x) => x.squad.id === q.id)!; expect(session.ids.length).toBeGreaterThan(0); expect(session.ids.every((id) => teamDay(s).train.has(id) && stayersOf(s)?.has(id))).toBe(true);
    for (const id of session.ids) expect(scene.actors.find((a) => a.personId === id)!.zone).toBe(`room:${session.room!.id}`);
  });
  it('phòng đội tuyển rộng 24 chỗ, giao cho một đội, ưu tiên Quốc gia', () => {
    expect(ROOM_SPOTS.phong_doi_tuyen.filter((p) => p.pose === 'sit_back')).toHaveLength(24);
    const s = { ...national, rooms: [...national.rooms, { id: 'phong-900', type: 'phong_doi_tuyen' as const, level: 1 as const, slot: 't3-5', classId: null, builtOn: national.date }] }; expect(homeSquad(s)?.kind).toBe('quoc_gia');
    const other = s.teams.squads.find((q) => q.id !== homeSquad(s)!.id && !q.done)!; expect(homeSquad(setHome(s, other.id).state)?.id).toBe(other.id);
  });
  it('ngày thi Quốc gia cả trường nghỉ, chỉ thí sinh tới trường', () => {
    const s: SchoolState = { ...national, date: '2027-01-08' }, ids = new Set(s.teams.squads.filter((q) => q.kind === 'quoc_gia').flatMap(membersOf)); expect(ids.size).toBeGreaterThan(0);
    expect(dayKindFor(s, s.date)).toBe('off'); expect(nationalStage(s, 480)).toBe('lam_bai'); expect(hourName(s, 480)).toBe('THI HSG QUỐC GIA'); expect(weekView(s, '10A1', '2027-01-04')[4]!.off).toContain('Quốc gia');
    const scene = new ActorSystem(); for (let m = 405; m < 490; m += 0.5) { scene.sync(s, m); scene.step(0.5, s); }
    const here = scene.actors.filter((a) => a.kind === 'student' && a.zone !== 'away').map((a) => a.personId); expect(here.length).toBeGreaterThan(0); expect(here.every((id) => ids.has(id))).toBe(true);
    expect(dayKindFor(base, '2027-01-08')).toBe('school');
  });
});
