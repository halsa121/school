import { describe, expect, it } from 'vitest';
import { GAME_CONFIG } from '../src/config/gameConfig';
import { acceptEntrance, entranceResults, mainSeats, startNewYear } from '../src/engine/academicYear';
import { openSite, sellLand } from '../src/engine/campus';
import { balanceTarget, branchCosts, branchProblem, branchWeek, fairnessOf, moveClass, moveTeacher, openBranch, raiseWing, setBranchClubs, withBranch, buyShuttle } from '../src/engine/branch';
import { atBranch, branchCalm, branchClasses, branchJoy, branchLesson, branchStudents, classroomLevel, shuttleNeed } from '../src/engine/branchCore';
import { branchView, mainView } from '../src/engine/branchScene';
import { gateLoad } from '../src/engine/gates';
import { postHolder, postProblem, postsPay } from '../src/engine/posts';
import { newRng } from '../src/engine/rng';
import { parseSave, serialize } from '../src/engine/storage';
import { roomNeed } from '../src/engine/summer';
import { BRANCH_POST } from '../src/data/posts';
import type { BranchAim, SchoolState } from '../src/types';
import { bigSchool, playUntil } from './helpers';

const B = GAME_CONFIG.summit.branch;
const land = (s: SchoolState, kind: 'gan' | 'xa' = 'gan'): SchoolState => ({ ...s, campus: { ...s.campus, lands: [{ id: 'dat-1', kind, name: 'Đất Thử', ward: 0, price: 1_000_000_000, boughtOn: s.date }] } });
const branched = (kind: 'gan' | 'xa' = 'gan', aim: BranchAim = 'giam_tai'): SchoolState => { const r = openBranch(land(bigSchool(17, 20), kind), 'dat-1', aim); expect(r.message).toContain('Phân hiệu'); return r.state; };
const headed = (s: SchoolState): SchoolState => ({ ...s, posts: { ...s.posts, hieu_pho_ph: s.teachers.find((t) => postProblem(s, BRANCH_POST, t) === null)!.id } });

describe('Bản 5 đợt 2: Phân hiệu', () => {
  it('chỉ dựng trên đất trống từ Cấp 17, một trường một cơ sở', () => {
    const s = land(bigSchool(17, 20));
    expect(branchProblem({ ...s, level: 16 }, 'dat-1')).toContain('Cấp 17');
    expect(branchProblem(s, 'dat-1')).toBeNull();
    const open = openBranch(s, 'dat-1', 'giam_tai');
    expect(open.state.fund).toBeLessThan(s.fund);
    expect(branchProblem(open.state, 'dat-1')).toContain('đã có');
    expect(sellLand(open.state, 'dat-1').ok).toBe(false);
    expect(openSite(open.state, 'dat-1').ok).toBe(false);
    expect(openBranch(s, 'dat-1', 'lien_cap').ok).toBe(false);
  });

  it('chuyển lớp qua lại, phòng ở trường chính trống ra và đủ tiết học', () => {
    const s = branched(), moved = moveClass(s, '10A2').state;
    expect(atBranch(moved, '10A2')).toBe(true);
    expect(moved.rooms.some((r) => r.classId === '10A2')).toBe(false);
    expect(classroomLevel(moved, '10A2')).toBe(B.startWing);
    expect(moved.timetables['10A2']!.filter((c) => c.subject && !c.teacherId).length).toBe(s.timetables['10A2']!.filter((c) => c.subject && !c.teacherId).length);
    expect(gateLoad(moved).pressure).toBeLessThanOrEqual(gateLoad(s).pressure);
    const back = moveClass(moved, '10A2').state;
    expect(branchClasses(back)).toEqual([]);
    expect(back.rooms.filter((r) => r.classId === '10A2')).toHaveLength(1);
  });

  it('hai cảnh chia đúng người, không ai có mặt ở hai nơi', () => {
    const s = moveClass(branched(), '11A1').state, main = mainView(s), there = branchView(s);
    expect(main.students.length + there.students.length).toBe(s.students.length);
    expect(there.students.every((x) => x.classId === '11A1')).toBe(true);
    expect(there.rooms.find((r) => r.classId === '11A1')).toBeDefined();
    expect(new Set(there.rooms.map((r) => r.slot)).size).toBe(there.rooms.length);
    expect(branchView(s)).toBe(there);
    expect(branchView({ ...s, fund: 1 }).students).toBe(there.students);
  });

  it('thiếu Phó Hiệu trưởng phụ trách thì sa sút, người dạy thay nắm được việc', () => {
    const s = moveClass(branched(), '10A2').state, led = headed(s);
    expect(branchLesson(led, '10A2')).toBeGreaterThan(branchLesson(s, '10A2'));
    expect(balanceTarget(led)).toBeGreaterThan(balanceTarget(s) + B.noHead / 2);
    expect(postsPay(led) - postsPay(s)).toBe(BRANCH_POST.allowance);
    const boss = postHolder(led, 'hieu_pho_ph')!, cover = { ...boss, id: 'gv-thay', contract: { ...boss.contract, kind: 'hoc_ky' as const, coverFor: boss.id } };
    const off = { ...led, teachers: [...led.teachers.map((t) => (t.id === boss.id ? { ...t, suspended: { from: s.date, until: '2027-12-01' } as unknown as typeof t.suspended } : t)), cover] };
    expect(postHolder(off, 'hieu_pho_ph')?.id).toBe('gv-thay');
  });

  it('bỏ bê thì so bì, đầu tư đều thì hết', () => {
    let poor = moveClass(branched(), '10A2').state;
    for (let i = 0; i < 6; i++) poor = branchWeek(poor).state;
    expect(poor.summit.branch!.balance).toBeLessThan(B.fair);
    expect(poor.summit.branch!.envy).toBe(poor.date);
    expect(poor.confessions.some((c) => c.templateId === 'v5c_so_bi' || c.templateId === 'v5c_xe_trung_chuyen')).toBe(true);
    expect(branchJoy(poor)).toBeLessThan(0);
    let rich = setBranchClubs(headed(moveClass(branched(), '10A2').state), 2).state;
    for (let i = 0; i < 7; i++) for (const id of ['phong_hoc', 'chuc_nang', 'san_choi', 'nha_an', 'phong_gv'] as const) rich = raiseWing(rich, id).state;
    for (let i = 0; i < 8; i++) rich = branchWeek(rich).state;
    expect(fairnessOf(rich)).toHaveLength(3);
    expect(rich.summit.branch!.balance).toBeGreaterThan(B.fair);
    expect(branchJoy(rich)).toBeCloseTo(0, 5);
  });

  it('đất xa cần xe trung chuyển, đất gần thì không', () => {
    const near = moveClass(branched('gan'), '10A2').state, far = moveClass(branched('xa'), '10A2').state;
    expect(shuttleNeed(near).riders).toBe(0);
    expect(shuttleNeed(far).short).toBe(1);
    const bus = buyShuttle(far).state;
    expect(shuttleNeed(bus).short).toBeLessThan(1);
    expect(branchLesson(bus, '10A2')).toBeGreaterThan(branchLesson(far, '10A2'));
    expect(branchCosts(bus, false).total).toBeGreaterThan(branchCosts(far, false).total);
  });

  it('thầy cô chuyển hẳn chỉ dạy các lớp ở Phân hiệu', () => {
    const s = moveClass(branched(), '10A2').state, t = s.teachers.find((x) => !x.homeroomClass)!, next = moveTeacher(s, t.id).state;
    expect(next.teachers.find((x) => x.id === t.id)!.assignedClasses).toEqual(['10A2']);
    expect(Object.entries(next.timetables).filter(([c]) => c !== '10A2').every(([, cells]) => cells!.every((c) => c.teacherId !== t.id))).toBe(true);
    expect(next.timetables['10A2']!.every((c) => !c.subject || c.teacherId)).toBe(s.timetables['10A2']!.every((c) => !c.subject || c.teacherId));
  });

  it('cơ sở mũi nhọn giúp Lớp Chuyên học vào và nhẹ áp lực hơn', () => {
    const base = branched('gan', 'mui_nhon'), s = headed(moveClass({ ...base, streams: { '10A1': 'c_toan' } }, '10A1').state), plain = withBranch(s, { aim: 'giam_tai' });
    expect(branchLesson(s, '10A1')).toBeGreaterThan(branchLesson(plain, '10A1'));
    expect(branchCalm(s, '10A1')).toBeLessThan(0);
    expect(branchCalm(plain, '10A1')).toBe(0);
  });

  it('phòng học Phân hiệu tính vào chỗ đón lớp 10, năm mới lớp lên khối đúng nơi', () => {
    const all = moveClass({ ...branched(), reputation: 95, wordOfMouth: 95 }, '10A2').state, s: SchoolState = { ...all, students: all.students.filter((x) => !x.classId?.startsWith('12')), rooms: all.rooms.map((r) => (r.classId?.startsWith('12') ? { ...r, classId: null } : r)) };
    expect(roomNeed(s).have).toBe(s.rooms.filter((r) => r.type === 'phong_hoc').length + B.halls);
    const next = playUntil(s, '2027-09-10');
    expect(next.summit.branch!.classes).toContain('11A2');
    expect(next.rooms.some((r) => r.classId === '11A2')).toBe(false);
    expect(branchStudents(next).length).toBeGreaterThan(0);
    const placed = [...next.rooms.flatMap((r) => (r.classId ? [r.classId] : [])), ...branchClasses(next)], classes = new Set(next.students.map((x) => x.classId));
    expect(new Set(placed).size).toBe(placed.length);
    for (const c of classes) expect(placed).toContain(c);
    const saved = parseSave(serialize(next));
    expect(saved.ok && saved.data.school.summit.branch).toEqual(next.summit.branch);
  }, 60_000);

  it('bỏ bê Phân hiệu thì điểm chuẩn riêng thấp hơn trường chính', () => {
    const base = branched(), full = base.rooms.filter((r) => r.classId !== '12A2').map((r) => (r.classId === '12A1' ? { ...r, classId: null } : r));
    const june = playUntil({ ...base, rooms: full, students: base.students.filter((x) => !x.classId?.startsWith('12')), reputation: 95, wordOfMouth: 100, date: '2027-06-28', dayOpened: false, counters: { ...base.counters, academicYearsCompleted: 2 } }, '2027-07-03');
    const open = (balance: number): SchoolState => { const s = withBranch(june, { balance }); return { ...s, admission: { ...s.admission!, cutoff: 5 } }; };
    expect(june.admission?.status).toBe('open');
    expect(mainSeats(june)).toBeLessThan(entranceResults(open(100)).list.length);
    const shy = (s: SchoolState) => entranceResults(s).list.filter((r) => r.rival?.includes('Phân hiệu')).length;
    expect(shy(open(100))).toBe(0);
    expect(shy(open(10))).toBeGreaterThan(0);
    const done = acceptEntrance(open(100)).state;
    expect(done.summit.branch!.cutoff?.year).toBe(2027);
    const next = startNewYear({ ...done, date: '2027-09-01' }, newRng(done, 1)).state;
    expect(next.summit.branch!.classes.some((c) => c.startsWith('10'))).toBe(true);
    const homes = next.rooms.flatMap((r) => (r.classId ? [r.classId] : []));
    expect(next.students.every((x) => x.classId === null || homes.includes(x.classId) !== atBranch(next, x.classId))).toBe(true);
  }, 60_000);
});
