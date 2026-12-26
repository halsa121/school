import { describe, expect, it } from 'vitest';
import { PROVINCES_34 } from '../src/data/provinces34';
import { SCHOOL_LEVELS } from '../src/data/schoolLevels';
import { bellsFor, changesSeason } from '../src/engine/bells';
import { ageOf, contractEnd, growthOf, monthlyPay, retiringSoon, staminaCap } from '../src/engine/careers';
import { makeSchool, playUntil } from './helpers';
import { getEvent, resolveEvent } from '../src/engine/eventsEngine';
import { enqueueEvent } from '../src/engine/eventQueue';
import { teachersPay } from '../src/engine/economy';
import { newRng } from '../src/engine/rng';
import { weeklyPeriods } from '../src/engine/scheduler';
import { hireTeacher, makePermanent, settleCareers } from '../src/engine/staff';
import { newAffinity, parseSave, serialize } from '../src/engine/storage';
import { allRoles, dismissWorker, hireWorker, refreshWorkerMarket, workerNeed, workersJoy } from '../src/engine/workers';
import type { Place, SchoolState } from '../src/types';

const at = (name: string): Place => ({ provinceId: PROVINCES_34.find((p) => p.name === name)!.id, ward: 0 });
const school = makeSchool();
const choose = (s: SchoolState, choiceId: string): SchoolState => {
  const active = s.eventQueue[0]!, event = getEvent(active.eventId), choice = event.choices.find((c) => c.id === choiceId);
  if (!choice) throw new Error(`không có lựa chọn ${choiceId}`);
  return resolveEvent(s, choice, newRng(s, 3)).state;
};
const face = (s: SchoolState, eventId: string, teacherId: string): SchoolState => enqueueEvent({ ...s, eventQueue: [] }, { eventId, studentIds: [], teacherIds: [teacherId] }, 0);

describe('giờ học theo tỉnh, thành và mùa', () => {
  it('miền Bắc: mùa hè 7:15 và 14:00, mùa đông 7:30 và 13:15', () => {
    const he = bellsFor(at('Hà Nội'), '2026-09-08'), dong = bellsFor(at('Hà Nội'), '2026-11-10');
    expect([he.review, he.morning[0]![0], he.recess[0], he.recess[1], he.noon, he.afternoon[0]![0]]).toEqual([420, 435, 530, 550, 690, 840]);
    expect([dong.review, dong.morning[0]![0], dong.noon, dong.afternoon[0]![0]]).toEqual([435, 450, 705, 795]);
  });
  it('chỉ miền Bắc và Bắc Trung Bộ đổi giờ theo mùa', () => {
    for (const name of ['Hà Nội', 'Lào Cai', 'Nghệ An']) expect(changesSeason(at(name)), name).toBe(true);
    for (const name of ['TP. Hồ Chí Minh', 'Cà Mau', 'Huế']) expect(changesSeason(at(name)), name).toBe(false);
  });
  it('tỉnh nào, ngày nào cũng đủ 5 tiết sáng, 3 tiết chiều, mỗi tiết 45 phút, không chồng nhau', () => {
    for (const p of PROVINCES_34) for (const date of ['2026-09-08', '2026-12-08', '2027-01-12', '2027-04-06'] as const) for (const temp of [6, 25]) {
      const b = bellsFor({ provinceId: p.id, ward: 0 }, date, temp), all = [...b.morning, ...b.afternoon];
      expect(b.morning).toHaveLength(5); expect(b.afternoon).toHaveLength(3);
      for (const [from, to] of all) expect(to - from).toBe(45);
      for (let i = 1; i < all.length; i++) expect(all[i]![0]).toBeGreaterThanOrEqual(all[i - 1]![1]);
      expect(b.review).toBeLessThan(b.morning[0]![0]); expect(b.leave).toBeLessThan(b.night);
    }
  });
  it('rét đậm vùng núi thì cả buổi sáng lùi lại', () => {
    const cold = bellsFor(at('Lào Cai'), '2027-01-12', 6), mild = bellsFor(at('Lào Cai'), '2027-01-12', 18);
    expect(cold.late).toBe(true); expect(cold.morning[0]![0] - mild.morning[0]![0]).toBe(15);
  });
  it('bản tin 1/11 và 1/4 báo đổi giờ', () => {
    const feed = playUntil(school, '2026-11-02').confessions.map((c) => c.templateId);
    expect(feed).toContain('doi_gio_dong');
  });
});

describe('tim khởi đầu thấp', () => {
  it('khai giảng: đa số từ nửa tim tới gần hai tim, chỉ vài cặp học chung cấp hai cao hơn', () => {
    for (const seed of [1, 2, 3, 4]) {
      const ties = makeSchool(seed).students.flatMap((s) => s.friends.map((f) => f.affinity));
      expect(Math.max(...ties)).toBeLessThanOrEqual(25);
      expect(ties.filter((v) => v > 18).length).toBeLessThan(ties.length * 0.35);
    }
  });
  it('học chung một học kỳ vẫn hiếm đôi bạn thân', () => {
    const s = playUntil(school, '2026-12-30'), ties = s.students.flatMap((x) => x.friends.map((f) => f.affinity));
    expect(ties.filter((v) => v >= 70).length).toBeLessThan(s.students.length * 0.4);
    expect(ties.reduce((a, b) => a + b, 0) / ties.length).toBeGreaterThan(14);
  }, 60_000);
  it('bản lưu cũ quy tim về thang mới, giữ nguyên thứ tự; đôi quý mến không rớt mốc', () => {
    let last = -1;
    for (let v = 0; v <= 100; v += 5) { const m = newAffinity(v, false); expect(m).toBeGreaterThan(last); last = m; }
    expect(newAffinity(62, false)).toBeCloseTo(70); expect(newAffinity(40, false)).toBeCloseTo(35); expect(newAffinity(66, true)).toBeGreaterThanOrEqual(72);
  });
});

describe('giáo viên: hợp đồng, tuổi nghề', () => {
  const rich = { ...school, level: 6, fund: 900_000_000 }, candidate = rich.teacherMarket.candidates[0] ?? null;
  const open = candidate ? rich : { ...rich, teacherMarket: { month: '2026-09', candidates: makeSchool(77).teachers.map((t) => ({ ...t, id: `${t.id}-moi`, homeroomClass: null })) } };
  const first = open.teacherMarket.candidates[0]!;
  it('bốn loại hợp đồng có hạn riêng', () => {
    expect(contractEnd('co_huu', '2026-10-01')).toBeNull();
    expect(contractEnd('hoc_ky', '2026-10-01')).toBe('2026-12-31'); expect(contractEnd('hoc_ky', '2027-02-01')).toBe('2027-05-31');
    expect(contractEnd('nam_hoc', '2026-10-01')).toBe('2027-05-31'); expect(contractEnd('thinh_giang', '2027-07-01')).toBe('2028-05-31');
  });
  it('hợp đồng chỉ trả lương tháng dạy; thỉnh giảng trả theo tiết, có trần tiết', () => {
    const hired = hireTeacher(open, first.id, 'thinh_giang'); expect(hired.ok).toBe(true);
    const t = hired.state.teachers.find((x) => x.id === first.id)!;
    expect(t.homeroomClass).toBeNull(); expect(monthlyPay(t, 7, 10)).toBe(0); expect(monthlyPay(t, 10, 10)).toBeGreaterThan(0); expect(monthlyPay(t, 10, 4)).toBeLessThan(monthlyPay(t, 10, 10));
    const l = weeklyPeriods(hired.state).get(t.id); expect(l ? l.own : 0).toBeLessThanOrEqual(12);
    expect(teachersPay(hired.state, 7)).toBe(teachersPay(open, 7));
  });
  it('hết hạn: gia hạn, vào cơ hữu hoặc chấm dứt', () => {
    const s = { ...hireTeacher(open, first.id, 'hoc_ky').state, date: '2026-12-31', eventQueue: [] }, asked = settleCareers(s).state;
    expect(asked.eventQueue.map((e) => e.eventId)).toEqual(['het_han_hop_dong']);
    expect(choose(asked, 'gia_han').teachers.find((t) => t.id === first.id)!.contract.until).toBe('2027-05-31');
    expect(choose(asked, 'co_huu').teachers.find((t) => t.id === first.id)!.contract.kind).toBe('co_huu');
    expect(choose(asked, 'cham_dut').teachers.some((t) => t.id === first.id)).toBe(false);
    expect(makePermanent(s, first.id).ok).toBe(true);
  });
  it('trẻ học nghề nhanh hơn, lớn tuổi thì độ bền có trần', () => {
    const aged = (birthDate: string) => ({ birthDate });
    expect(growthOf(aged('1998-01-01'), '2026-10-01')).toBeGreaterThan(growthOf(aged('1970-01-01'), '2026-10-01'));
    expect(staminaCap(aged('1968-01-01'), '2026-10-01')).toBeLessThan(staminaCap(aged('1990-01-01'), '2026-10-01'));
  });
  it('tới tuổi thì nghỉ hưu cuối tháng 5, có tên trong sổ ghi nhớ, mời ở lại được', () => {
    const [a, ...rest] = open.teachers, old = { ...a!, birthDate: a!.gender === 'nu' ? '1967-03-03' : '1965-03-03', stats: { ...a!.stats, chuyenMon: 88 } };
    const s: SchoolState = { ...open, date: '2027-05-31', teachers: [old, ...rest], eventQueue: [] };
    expect(ageOf(old, s.date) + 1).toBe(old.gender === 'nu' ? 60 : 62); expect(retiringSoon(old, s.date)).toBe(true);
    const asked = settleCareers(s).state; expect(asked.eventQueue[0]!.eventId).toBe('nghi_huu_moi_lai');
    const stay = choose(asked, 'moi_thinh_giang'), gone = choose(asked, 'le_lon');
    expect(stay.teachers.find((t) => t.id === old.id)!.contract.kind).toBe('thinh_giang'); expect(stay.teachers.find((t) => t.id === old.id)!.homeroomClass).toBeNull();
    expect(gone.teachers.some((t) => t.id === old.id)).toBe(false); expect(gone.retirees[0]!.fullName).toBe(old.fullName);
    expect(gone.confessions[0]!.text).not.toMatch(/[{}]/);
  });
  it('nộp đơn thì báo trước một đến hai tuần, giữ lại được hoặc đúng ngày mới đi', () => {
    const t = open.teachers.at(-1)!, s: SchoolState = { ...open, teachers: open.teachers.map((x) => (x.id === t.id ? { ...x, leaving: { on: '2026-10-20', reason: 'bat_man' } } : x)) };
    const kept = choose(face(s, 'xin_nghi_viec', t.id), 'giu_lai').teachers.find((x) => x.id === t.id)!;
    expect(kept.leaving).toBeNull(); expect(kept.monthlySalary).toBeGreaterThan(t.monthlySalary);
    expect(settleCareers({ ...s, date: '2026-10-19' }).state.teachers.some((x) => x.id === t.id)).toBe(true);
    const after = settleCareers({ ...s, date: '2026-10-20' }).state; expect(after.teachers.some((x) => x.id === t.id)).toBe(false);
    for (const table of Object.values(after.timetables)) expect(table!.some((cell) => cell.teacherId === t.id)).toBe(false);
  });
  it('đình chỉ một tháng có người dạy thay, hết hạn thì về đúng lớp cũ', () => {
    const t = open.teachers.find((x) => x.homeroomClass)!, s = choose(face(open, 'vp_thien_vi', t.id), 'dinh_chi'), away = s.teachers.find((x) => x.id === t.id)!;
    expect(away.suspended).not.toBeNull(); expect(away.homeroomClass).toBeNull();
    const cover = s.teachers.find((x) => x.contract.coverFor === t.id)!; expect(cover.subjectGroup).toBe(t.subjectGroup);
    const back = settleCareers({ ...s, date: away.suspended!.until, eventQueue: [] }).state;
    expect(back.teachers.some((x) => x.id === cover.id)).toBe(false); expect(back.teachers.find((x) => x.id === t.id)!.assignedClasses.length).toBeGreaterThan(0);
    expect(choose(face(open, 'vp_bo_tiet', t.id), 'thoi_viec').teachers.some((x) => x.id === t.id)).toBe(false);
  });
});

describe('nhân viên trường học', () => {
  const grown = (level: number): SchoolState => ({ ...school, level, workers: [], workerMarket: { month: '', candidates: [] } });
  it('số người tối đa theo cấp; phòng chưa xây thì chưa tuyển', () => {
    expect([1, 2, 6, 11, 16, 20].map((l) => workerNeed(grown(l), 'bao_ve').max)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(workerNeed(grown(9), 'thu_thu').max).toBe(0);
    for (let l = 2; l <= 20; l++) for (const role of ['bao_ve', 'lao_cong'] as const) { const n = workerNeed(grown(l), role); expect(n.need).toBeLessThanOrEqual(n.max); expect(n.max).toBeGreaterThanOrEqual(workerNeed(grown(l - 1), role).max); }
  });
  it('tuyển, đủ người thì thôi, cho nghỉ; thiếu người làm Hạnh phúc giảm', () => {
    let s = refreshWorkerMarket(grown(2)); const guards = s.workerMarket.candidates.filter((w) => w.role === 'bao_ve'); expect(guards).toHaveLength(3);
    const before = workersJoy(s); expect(before).toBeLessThan(0);
    s = hireWorker(s, guards[0]!.id).state; expect(s.workers).toHaveLength(1); expect(workersJoy(s)).toBeGreaterThan(before);
    expect(hireWorker(s, guards[1]!.id).ok).toBe(false); expect(dismissWorker(s, guards[0]!.id).state.workers).toHaveLength(0);
  });
});

describe('Hạnh phúc và bản lưu', () => {
  it('mọi cấp từ 2 tới 20 đều đòi Hạnh phúc, càng cao càng khó', () => {
    let last = 0;
    for (const def of SCHOOL_LEVELS.filter((l) => l.level > 1)) {
      const need = def.conditions.find((r) => r.metric === 'happiness') as { min: number } | undefined;
      expect(need, `Cấp ${def.level}`).toBeDefined(); expect(need!.min).toBeGreaterThan(last); last = need!.min;
    }
    expect(last).toBe(90);
  });
  it('bản lưu V2+ thiếu mọi phần mới vẫn mở được và chơi tiếp', () => {
    const now = playUntil(school, '2026-10-10');
    const raw = JSON.parse(JSON.stringify({ ...now, level: 5 })) as Record<string, unknown> & { teachers: Record<string, unknown>[] };
    for (const key of ['workers', 'workerMarket', 'retirees']) delete raw[key];
    for (const t of raw.teachers) for (const key of ['contract', 'joinedOn', 'leaving', 'unhappyDays', 'suspended']) delete t[key];
    const text = serialize(raw as unknown as SchoolState), back = parseSave(text);
    if (!back.ok) throw new Error(JSON.stringify(back));
    expect(back.data.school.teachers.every((t) => t.contract.kind === 'co_huu')).toBe(true);
    expect(allRoles(back.data.school).filter((r) => r.mood === 'thieu')).toHaveLength(0);
    const again = parseSave(serialize(back.data.school)); if (!again.ok) throw new Error('lưu lần hai');
    for (const [i, f] of again.data.school.students[0]!.friends.entries()) expect(f.affinity).toBeCloseTo(back.data.school.students[0]!.friends[i]!.affinity, 0);
    expect(playUntil(back.data.school, '2026-10-20').date >= '2026-10-20').toBe(true);
  });
});
