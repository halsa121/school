import { describe, expect, it } from 'vitest';
import { COMBOS, planOf } from '../src/data/combos';
import { OFFICER_ROLES } from '../src/data/classLife';
import { DEPARTMENTS, POSTS } from '../src/data/posts';
import { SUBJECTS, SUBJECT_GROUPS } from '../src/data/subjects';
import { acceptEntrance, admissionApplicants, chosenRival, entranceResults, holdEntranceExam, runCampaign, startNewYear } from '../src/engine/academicYear';
import { electOfficers } from '../src/engine/classLife';
import { prepCost } from '../src/engine/festive';
import { careerLift, postHolder, postsPay, teachingLift } from '../src/engine/posts';
import { publishRanking, rankRegion, rivalsOf } from '../src/engine/region';
import { newRng } from '../src/engine/rng';
import { allClashes, arrangeTimetables, setCombo, subjectCounts, weeklyPeriods } from '../src/engine/scheduler';
import { appointPost, trainTeacher } from '../src/engine/staff';
import { admissionCapacity } from '../src/engine/summer';
import type { ClassId, Room, SchoolState } from '../src/types';
import { makeSchool, playUntil } from './helpers';

const base = makeSchool(), classId = '10A1' as ClassId;
const high: SchoolState = { ...base, level: 8, fund: 900_000_000 };
const room = (n: number): Room => ({ ...base.rooms.find((r) => r.type === 'phong_hoc')!, id: `them_${n}`, slot: `t3-${n}`, classId: null });

describe('trường bạn và bảng xếp hạng', () => {
  it('số trường bạn theo quy mô tỉnh, tên khác nhau, số liệu hợp lý, năm nào cũng cho cùng kết quả', () => {
    for (const provinceId of ['01', '79', '46', '92']) for (const ward of [0, 3, 9]) {
      const list = rivalsOf({ place: { provinceId, ward }, seed: 7 }, 2027);
      expect(list.length).toBeGreaterThanOrEqual(5); expect(list.length).toBeLessThanOrEqual(15); expect(new Set(list.map((r) => r.name)).size).toBe(list.length);
      for (const r of list) { expect(r.average).toBeGreaterThan(5); expect(r.average).toBeLessThan(9); expect(r.cutoff).toBeLessThanOrEqual(26.25); expect(r.graduation).toBeLessThanOrEqual(100); }
      expect(rivalsOf({ place: { provinceId, ward }, seed: 7 }, 2027)).toEqual(list);
    }
  });
  it('tháng 6 công bố một lần, xếp theo tổng điểm', () => {
    const s = playUntil(base, '2027-06-21'); expect(s.rankings).toHaveLength(1);
    const { rows, year } = s.rankings[0]!; expect(year).toBe(2027); expect(rows.filter((r) => r.mine)).toHaveLength(1); expect(rows.find((r) => r.mine)!.graduation).toBeNull();
    for (let i = 1; i < rows.length; i++) expect(rows[i - 1]!.score).toBeGreaterThanOrEqual(rows[i]!.score);
    expect(rankRegion(s, 2030)).toBeNull(); expect(publishRanking({ ...s, date: '2030-06-20' }).feed).toHaveLength(0);
  }, 60_000);
});

describe('kỳ thi tuyển sinh có cạnh tranh', () => {
  const july: SchoolState = { ...high, date: '2027-07-02', rooms: [...high.rooms, room(1), room(2)], admission: { year: 2027, seed: 4321, status: 'open', cutoff: null, basis: { level: 8, reputation: 30, wordOfMouth: 10 }, accepted: [] } };
  it('chỉ tiêu và điểm sàn đều được tôn trọng; em chọn trường bạn thì không tính', () => {
    const s = holdEntranceExam(july, 15, 20).state, { list, accepted } = entranceResults(s);
    expect(accepted.length).toBeLessThanOrEqual(20);
    for (const r of list) { if (r.passed && !r.scores.claims.direct) expect(r.scores.total).toBeGreaterThanOrEqual(15); if (r.rival) expect(r.passed).toBe(false); }
    expect(holdEntranceExam(july, 15, 9999).state.admission!.quota).toBe(admissionCapacity(july).seats);
  });
  it('học bổng và tư vấn chỉ làm một lần, thêm thí sinh và giữ được em giỏi', () => {
    const talk = runCampaign(july, 'tu_van'); expect(talk.ok).toBe(true); expect(runCampaign(talk.state, 'tu_van').ok).toBe(false);
    expect(admissionApplicants(talk.state).length).toBeGreaterThan(admissionApplicants(july).length);
    const award = runCampaign(july, 'hoc_bong').state, rivals = rivalsOf(july, 2027), all = admissionApplicants(july);
    const lost = (s: SchoolState) => all.filter((x) => chosenRival(s, rivals, x, 25.5)).length;
    expect(lost(award)).toBeLessThan(lost(july));
    const done = acceptEntrance(holdEntranceExam(award, 12).state).state; expect(done.admission!.accepted[0]!.monthlyTuition).toBe(0); expect(done.lastCutoff).toEqual({ year: 2027, value: 12, outOf: 30 });
  });
  it('lớp chọn dồn em giỏi vào lớp đầu, chia đều thì hai lớp ngang nhau', () => {
    const admitted = acceptEntrance(holdEntranceExam(july, 6).state).state;
    const gap = (split: SchoolState['classSplit']) => { const s = startNewYear({ ...admitted, classSplit: split, date: '2027-09-01' }, newRng(july, 1)).state, avg = (c: string) => { const m = s.students.filter((x) => x.classId === c); return m.reduce((a, b) => a + b.entryAverage, 0) / m.length; }; expect(s.combos['10A1' as ClassId]).toBeDefined(); return avg('10A1') - avg('10A2'); };
    expect(gap('lop_chon')).toBeGreaterThan(0.6); expect(Math.abs(gap('deu'))).toBeLessThan(0.4);
  });
});

describe('tổ hợp môn', () => {
  it('mỗi tổ hợp giữ nguyên tổng số tiết từng khối giờ, không môn nào mất hẳn buổi sáng', () => {
    for (const c of COMBOS) for (let i = 0; i < 4; i++) {
      const plan = planOf(c.id); expect(plan.reduce((a, s) => a + s.weekly[i]!, 0)).toBe(SUBJECTS.reduce((a, s) => a + s.weekly[i]!, 0));
      for (const s of plan) { expect(s.weekly[i]!).toBeGreaterThanOrEqual(0); expect(s.weekly[0]).toBeGreaterThan(0); }
    }
  });
  it('đổi tổ hợp là lịch khớp số tiết mới, không trùng giờ; xếp tự động cũng theo tổ hợp', () => {
    expect(setCombo({ ...high, level: 6 }, classId, 'xa_hoi').ok).toBe(false);
    for (const c of COMBOS) {
      const s = setCombo(high, classId, c.id).state;
      for (const next of [s, arrangeTimetables(s).state]) { expect(allClashes(next)).toHaveLength(0); for (const r of subjectCounts(next, classId)) expect(r.count, `${c.id} ${r.subject.name}`).toBe(r.standard); }
    }
  });
});

describe('bổ nhiệm và tập huấn', () => {
  const t = high.teachers[0]!, dept = DEPARTMENTS.find((d) => d.groups.includes(t.subjectGroup))!;
  it('bảy nhóm môn nằm gọn trong bốn tổ', () => { for (const g of SUBJECT_GROUPS) expect(DEPARTMENTS.filter((d) => d.groups.includes(g.id))).toHaveLength(1); expect(DEPARTMENTS).toHaveLength(4); });
  it('đúng cấp, đúng tổ, đúng loại hợp đồng mới được bổ nhiệm; mỗi người một việc', () => {
    expect(appointPost({ ...high, level: 5 }, 'hieu_pho_cm', t.id).ok).toBe(false); expect(appointPost(high, 'hieu_pho_pt', t.id).ok).toBe(false);
    const wrong = DEPARTMENTS.find((d) => !d.groups.includes(t.subjectGroup))!; expect(appointPost(high, wrong.id, t.id).ok).toBe(false);
    const guest = { ...high, teachers: high.teachers.map((x) => (x.id === t.id ? { ...x, contract: { kind: 'nam_hoc' as const, until: '2027-05-31' } } : x)) }; expect(appointPost(guest, dept.id, t.id).ok).toBe(false);
    const s = appointPost(appointPost(high, dept.id, t.id).state, 'doan', t.id).state; expect(postHolder(s, dept.id)).toBeNull(); expect(postHolder(s, 'doan')!.id).toBe(t.id);
    expect(postsPay(s)).toBe(POSTS.find((p) => p.id === 'doan')!.allowance);
  });
  it('tổ trưởng làm cả tổ dạy tốt hơn; phụ trách Đoàn bớt 15–25% tiền ngày lễ; Hiệu phó được bớt tiết', () => {
    const s = appointPost(high, dept.id, t.id).state; expect(teachingLift(s, t.subjectGroup)).toBeGreaterThan(0); expect(careerLift(s, t)).toBeGreaterThan(1);
    const union = appointPost(high, 'doan', t.id).state, cut = 1 - prepCost(union, 2) / prepCost(high, 2); expect(cut).toBeGreaterThan(0.14); expect(cut).toBeLessThan(0.26);
    const busy = high.teachers.map((x) => ({ x, n: weeklyPeriods(high).get(x.id)!.own + weeklyPeriods(high).get(x.id)!.substitute })).sort((a, b) => b.n - a.n)[0]!, deputy = appointPost(high, 'hieu_pho_cm', busy.x.id).state;
    const l = weeklyPeriods(deputy).get(busy.x.id)!; expect(l.own + l.substitute).toBeLessThan(busy.n); expect(l.own + l.substitute).toBeLessThanOrEqual(10); expect(allClashes(deputy)).toHaveLength(0);
  });
  it('tập huấn chỉ mùa hè, mỗi người một lần, chỉ số giữ mãi', () => {
    expect(trainTeacher(high, t.id).ok).toBe(false); const june = { ...high, date: '2027-06-10' }, s = trainTeacher(june, t.id); expect(s.ok).toBe(true);
    expect(s.state.teachers[0]!.stats.chuyenMon).toBeGreaterThan(t.stats.chuyenMon); expect(trainTeacher(s.state, t.id).ok).toBe(false);
  });
  it('ban cán sự có bốn vị trí, bầu nhanh đủ bốn người khác nhau', () => {
    expect(OFFICER_ROLES.map((r) => r.name)).toEqual(['Lớp trưởng', 'Bí thư lớp', 'Lớp phó học tập', 'Lớp phó Văn – Thể – Mỹ']);
    expect(new Set(Object.values(electOfficers(high, [classId]).state.officers[classId]!)).size).toBe(4);
  });
  it('Hội giảng 20/11 tự mở ở Cấp 7', () => {
    const s = { ...high, date: '2026-11-15', minuteOfDay: 1280 }; let seen = false;
    for (let x: SchoolState = s, i = 0; i < 3 && !seen; i++) { x = playUntil(x, '2026-11-16', 5); x = playUntil({ ...x, eventQueue: x.eventQueue }, '2026-11-17', 5); seen = x.eventLog.some((e) => e.eventId === 'hoi_giang'); }
    expect(seen).toBe(true);
  });
});
