import { describe, expect, it } from 'vitest';
import { GAME_CONFIG } from '../src/config/gameConfig';
import { admissionApplicants } from '../src/engine/academicYear';
import { entranceScores, feederBonus } from '../src/engine/entry';
import { ID, chooseIdentity, identityProblem } from '../src/engine/identity';
import { addRoute, asFeeders, demandOf, feederCount, hireLead, incident, juniorBudget, juniorClose, juniorMonth, juniorNewYear, juniorWeek, leadOf, openStage, pupilCount, safetyRisk, seatsPerGrade, setLunch, setMinder, setSite, stageProblem } from '../src/engine/juniors';
import { renameSchool } from '../src/engine/manage';
import { societyPower } from '../src/engine/societyCore';
import { parseSave, serialize } from '../src/engine/storage';
import type { SchoolState } from '../src/types';
import { bigSchool, playUntil } from './helpers';

const J = GAME_CONFIG.summit.juniors;
const kitchen = (s: SchoolState): SchoolState => ({ ...s, rooms: s.rooms.some((r) => r.type === 'can_tin') ? s.rooms.map((r) => (r.type === 'can_tin' ? { ...r, level: 6 } : r)) : [...s.rooms, { ...s.rooms[0]!, id: 'phong-ct', type: 'can_tin', level: 6, classId: null, slot: 't2-9' }] });
const base = (level = 19): SchoolState => ({ ...kitchen(bigSchool(level, 12)), reputation: 80, fund: 60_000_000_000 });
const thcs = (level = 19): SchoolState => { const r = openStage(base(level), 'thcs'); expect(r.ok, r.message).toBe(true); return r.state; };
const staffed = (s: SchoolState): SchoolState => s.summit.juniors.blocks.reduce((x, b) => hireLead(x, x.summit.juniors.market.list.find((t) => t.grade === b.grade)!.id).state, s);

describe('Bản 5 đợt 4: tên trường, bản sắc, liên cấp, bán trú, xe tuyến', () => {
  it('đổi tên giữ nguyên cựu học sinh, giải thưởng và ghi lịch sử', () => {
    const s = base(18), r = renameSchool(s, 'Trường Hồng Hà');
    expect(r.ok).toBe(true);
    expect(r.state.alumni).toBe(s.alumni);
    expect(r.state.students).toBe(s.students);
    expect(r.state.summit.names.map((n) => n.name)).toEqual([s.name, 'Trường Hồng Hà']);
    expect(r.state.confessions.length).toBeGreaterThan(s.confessions.length);
    expect(renameSchool(base(17), 'Trường X').ok).toBe(false);
  });

  it('bản sắc chọn một hướng, ba năm học mới đổi được, tác dụng thật', () => {
    const s = base(18);
    expect(identityProblem({ ...s, level: 17 }, 'han_lam')).toContain('Cấp 18');
    const a = chooseIdentity(s, 'toan_dien').state;
    expect(chooseIdentity(a, 'han_lam').ok).toBe(false);
    expect(chooseIdentity({ ...a, date: `${Number(s.date.slice(0, 4)) + ID.every}-10-10` }, 'han_lam').ok).toBe(true);
    const club = { ...a, societies: { co: { members: [], leaderId: null, advisorId: null, budget: 'vua', paused: [], sessions: 0 } } } as unknown as SchoolState;
    expect(societyPower(club, 'co')).toBeCloseTo(societyPower({ ...club, summit: { ...club.summit, identity: null } }, 'co') * ID.clubs);
    expect(demandOf(a)).toBeGreaterThan(demandOf(s));
  });

  it('mở THCS từ Cấp 18; Tiểu học cần Cấp 19 và bán trú đạt chuẩn', () => {
    expect(stageProblem(base(17), 'thcs')).toContain('Cấp 18');
    const s = thcs();
    expect(s.summit.juniors.blocks.map((b) => b.grade)).toEqual([6, 7, 8, 9]);
    expect(stageProblem(s, 'tieu_hoc')).toContain('bán trú');
    const fed = setLunch(s, { on: true }).state;
    expect(stageProblem(fed, 'tieu_hoc')).toBeNull();
    const all = openStage(fed, 'tieu_hoc').state;
    expect(all.summit.juniors.blocks).toHaveLength(9);
    expect(setLunch(all, { on: false }).ok).toBe(false);
    expect(setLunch(all, { checks: 0 }).ok).toBe(false);
    expect(setSite(all, 'phan_hieu').ok).toBe(false);
  });

  it('có người phụ trách thì nề nếp, chất lượng lên; bỏ trống thì tụt', () => {
    let good = staffed(thcs()), bad = thcs();
    expect(leadOf(good, 9)).toBeDefined();
    for (let i = 0; i < 20; i++) { good = juniorWeek(good).state; bad = juniorWeek(bad).state; }
    const mean = (s: SchoolState) => s.summit.juniors.blocks.reduce((n, b) => n + b.quality, 0) / 4;
    expect(mean(good)).toBeGreaterThan(mean(bad) + 15);
  });

  it('bán trú và xe tuyến thu đều mỗi tháng; lơ là an toàn thì rủi ro tăng vọt', () => {
    const s = staffed(thcs()), run = addRoute(setLunch(s, { on: true }).state, 'Phường Thử', 29).state, before = juniorBudget(s), after = juniorBudget(run);
    expect(after.service).toBeGreaterThan(after.cost - before.cost);
    const paid = juniorMonth({ ...run, date: '2027-10-01' }).state;
    expect(paid.fund).toBeGreaterThan(run.fund);
    expect(juniorMonth({ ...run, date: '2027-07-01' }).state.fund).toBeLessThan(run.fund);
    const careless = setMinder(setLunch(run, { meal: 'tiet_kiem', checks: 0 }).state, run.summit.juniors.routes[0]!.id, false).state;
    expect(safetyRisk(careless).lunch).toBeGreaterThan(safetyRisk(run).lunch * 8);
    expect(safetyRisk(careless).bus).toBeGreaterThan(safetyRisk(run).bus * 8);
    const hit = incident(careless, 'an_trua').state, twice = incident(hit, 'xe').state;
    expect(hit.reputation).toBeLessThan(careless.reputation);
    expect(hit.reputation - twice.reputation).toBeGreaterThan(careless.reputation - hit.reputation);
  });

  it('lên lớp mỗi năm, sĩ số không quá chỗ, khóa Lớp 9 gieo mầm cho Lớp 10', () => {
    const s = staffed(thcs()), closed = juniorClose({ ...s, date: '2028-05-31' }).state, leavers = closed.summit.juniors.leavers!;
    expect(leavers.year).toBe(2028);
    expect(feederCount(closed, 2028)).toBeGreaterThan(10);
    expect(feederCount(closed, 2029)).toBe(0);
    const open: SchoolState = { ...closed, date: '2028-07-10', admission: { year: 2028, seed: 99, status: 'open', accepted: [], cutoff: null } as unknown as SchoolState['admission'] };
    const own = admissionApplicants(open).filter((x) => x.feeder), stars = own.filter((x) => x.feeder === 'sao');
    expect(own).toHaveLength(feederCount(closed, 2028));
    expect(stars.map((x) => x.fullName).sort()).toEqual(leavers.stars.map((x) => x.name).sort());
    expect(stars.every((x) => x.insight.stage < 2 && x.insight.points < GAME_CONFIG.insight.full)).toBe(true);
    const kid = stars[0]!;
    expect(feederBonus(kid)).toBe(J.feeder.starBonus);
    expect(entranceScores(kid, '01').bonus).toBeCloseTo(entranceScores({ ...kid, feeder: undefined } as unknown as typeof kid, '01').bonus + J.feeder.starBonus);
    expect(asFeeders(closed, []).length).toBe(0);
    const next = juniorNewYear({ ...closed, date: '2028-09-01' }).state;
    expect(next.summit.juniors.blocks.find((b) => b.grade === 7)!.stars[0]!.name).toBe(closed.summit.juniors.blocks.find((b) => b.grade === 6)!.stars[0]!.name);
    for (const b of next.summit.juniors.blocks) expect(b.pupils).toBeLessThanOrEqual(seatsPerGrade(next));
    expect(next.summit.juniors.leavers).toBeNull();
  });

  it('chơi thật vài tháng rồi lưu, mở lại vẫn y nguyên', () => {
    const s = staffed(setLunch(thcs(), { on: true }).state), end = playUntil(s, '2026-12-05');
    expect(pupilCount(end)).toBeGreaterThanOrEqual(pupilCount(s));
    expect(end.summit.juniors.blocks.every((b) => b.pupils <= seatsPerGrade(end))).toBe(true);
    expect(end.summit.juniors.book.month).toBe('2026-12');
    const back = parseSave(serialize(end));
    expect(back.ok && back.data.school.summit).toEqual(end.summit);
  }, 60_000);
});
