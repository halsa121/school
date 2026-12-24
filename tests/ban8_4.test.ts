import { describe, expect, it } from 'vitest';
import { ROOM_TYPE_IDS } from '../src/data/rooms';
import { buildRoom, placesFor, roomTypeProblem } from '../src/engine/building';
import { gateLoad } from '../src/engine/gates';
import { ActorSystem } from '../src/engine/actors';
import { isAbsent } from '../src/engine/learning';
import { nightsToday } from '../src/engine/night';
import { openMeeting } from '../src/engine/meeting';
import { parseSave, serialize } from '../src/engine/storage';
import { holdSelection, teamMorning, toggleSlot } from '../src/engine/teams';
import { membersOf } from '../src/engine/teamCore';
import { sessionsOf, slotProblem } from '../src/engine/teamTable';
import type { SchoolState, Squad } from '../src/types';
import { newRng } from '../src/engine/rng';
import { bigSchool } from './helpers';

const reload = (s: SchoolState): SchoolState => { const r = parseSave(serialize(s)); if (!r.ok) throw new Error('không mở được'); return r.data.school; };
const playing = bigSchool(10);
const PRIZES = ['Toán', 'Vật lý', 'Hóa học', 'Tiếng Anh', 'Ngữ văn'].flatMap((mon) => [{ date: '2026-12-08', title: `Giải Nhì môn ${mon}, Học sinh Giỏi cấp Quận, Huyện` }, { date: '2027-01-20', title: `Giải Nhì môn ${mon}, Học sinh Giỏi cấp thành phố Hà Nội` }]);
const base: SchoolState = { ...bigSchool(16), date: '2027-01-27', students: bigSchool(16).students.map((s, i) => ({ ...s, mastery: s.mastery.map(() => 9.2), conduct: 90, awards: i % 3 === 0 ? PRIZES : [] })) };
const chosen = holdSelection(base, 'tinh').state, live = (s: SchoolState): Squad[] => s.teams.squads.filter((q) => !q.done && membersOf(q).length > 0);

describe('bản lưu giữ nguyên việc đang dở', () => {
  it('đang họp phụ huynh mà mở lại thì vẫn còn buổi họp', () => {
    const open = openMeeting({ ...playing, date: '2027-01-10' }, 1, newRng(playing, 9));
    expect(open.meeting).not.toBeNull(); expect(reload(open).meeting).toEqual(open.meeting);
  });
  it('uy tín chốt đầu mùa tuyển sinh không đổi khi mở lại', () => {
    const basis = { level: 5, reputation: 61, wordOfMouth: 12, appeal: 3 }, s: SchoolState = { ...playing, reputation: 40, wordOfMouth: 30, termAverage: 7, admission: { year: 2027, seed: 5, status: 'open', cutoff: null, basis, accepted: [] } };
    expect(reload(s).admission?.basis).toEqual(basis);
  });
});
describe('đội tuyển', () => {
  it('có em ở hai đội thì đội vẫn có buổi học, và không em nào ngồi hai nơi một ca', () => {
    const next = holdSelection(chosen, 'cum').state; expect(live(next).length).toBeGreaterThan(5);
    for (const q of live(next)) { expect(q.slots.length, q.id).toBeGreaterThan(0); for (const s of q.slots) expect(slotProblem(next, q, s.day, s.half), q.id).toBeNull(); }
    for (const date of ['2027-03-01', '2027-03-02', '2027-03-03', '2027-03-06']) for (const half of ['chieu', 'toi'] as const) { const ids = sessionsOf({ ...next, date }, half).flatMap((x) => x.ids); expect(new Set(ids).size).toBe(ids.length); }
  });
  it('thầy cô bồi dưỡng nghỉ việc thì có người nhận thay, không còn ai thì để trống', () => {
    const q = live(chosen).find((x) => x.coachId)!, gone = { ...chosen, teachers: chosen.teachers.filter((t) => t.id !== q.coachId) }, after = teamMorning(gone).state.teams.squads.find((x) => x.id === q.id)!;
    expect(after.coachId).not.toBe(q.coachId); if (after.coachId) expect(gone.teachers.some((t) => t.id === after.coachId)).toBe(true);
    expect(teamMorning({ ...chosen, teachers: [] }).state.teams.squads.every((x) => x.done || x.coachId === null)).toBe(true);
  });
  it('đội chưa có thầy cô thì không học buổi tối', () => {
    const q = live(chosen)[0]!, alone: SchoolState = { ...chosen, teams: { ...chosen.teams, squads: chosen.teams.squads.map((x) => (x.id === q.id ? { ...x, coachId: null, slots: [] } : x)) } };
    expect(toggleSlot(alone, q.id, 2, 'toi').ok).toBe(false);
  });
});
describe('chỉ ai có việc mới tới trường', () => {
  const met = (s: SchoolState, from: number, to: number): Set<string> => {
    const scene = new ActorSystem(), seen = new Set<string>(); scene.sync(s, from - 1);
    for (let m = from; m < to; m++) { scene.sync(s, m); for (let i = 0; i < 4; i++) { scene.step(0.25, s); for (const a of scene.actors) if (a.kind === 'student' && a.zone !== 'away') seen.add(a.personId); } }
    return seen;
  };
  it('em xin nghỉ ốm không ra tới cổng', () => {
    const s: SchoolState = { ...playing, date: '2026-10-06', students: playing.students.map((x, i) => (i % 10 === 0 ? { ...x, restUntil: '2026-10-09' } : x)) }, seen = met(s, 370, 425);
    expect(seen.size).toBeGreaterThan(80); expect(s.students.filter((x) => isAbsent(s, x) && seen.has(x.id))).toHaveLength(0);
  });
  it('tối ôn đội tuyển chỉ có các em của đội', () => {
    const q = live(chosen).find((x) => x.coachId)!, s: SchoolState = { ...chosen, nightClasses: [], date: '2027-02-23', teams: { ...chosen.teams, squads: [{ ...q, slots: [{ day: 1, half: 'toi', room: null }] }] } }, team = new Set(nightsToday(s).flatMap((n) => n.students.map((x) => x.id)));
    expect(team.size).toBeGreaterThan(0); expect(met(s, 1090, 1170)).toEqual(team);
  });
});
describe('xây dựng', () => {
  it('loại phòng nào mở khóa cũng có chỗ để xây, kể cả Cổng phụ ở Tầng 1', () => {
    const empty: SchoolState = { ...playing, level: 20, rooms: [], grounds: { floors: 15, columns: 20, stairs: 3 } };
    for (const type of ROOM_TYPE_IDS) if (roomTypeProblem(empty, type) === null) expect(placesFor(empty, type).length, type).toBeGreaterThan(0);
    const s: SchoolState = { ...playing, level: 6, grounds: { floors: 4, columns: 5 } }, spots = placesFor(s, 'cong_phu');
    expect(spots.length).toBeGreaterThan(0); expect(spots.every((x) => x.floor === 1)).toBe(true);
    const built = buildRoom({ ...s, fund: 1e9 }, 'cong_phu', spots[0]!.id); expect(built.ok).toBe(true); expect(gateLoad(built.state).capacity).toBeGreaterThan(gateLoad(s).capacity);
  });
});
