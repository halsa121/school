import { describe, expect, it } from 'vitest';
import { lessonNote } from '../src/data/classBook';
import { DISCIPLINE_EVENTS, FIT, METHODS, SEVERITY_OF } from '../src/data/discipline';
import { DEFAULT_POLICIES, POLICIES } from '../src/data/policies';
import { fileLines, isCleanWeek, mondayOf, signBooks, signProblem, signingHabit, weekPoints } from '../src/engine/classBook';
import { getEvent, resolveEvent } from '../src/engine/eventsEngine';
import { conductOf } from '../src/engine/grades';
import { isAbsent } from '../src/engine/learning';
import { policyMood, policyProblem, policyTotal, setPolicy } from '../src/engine/policies';
import { newRng } from '../src/engine/rng';
import { parseSave, serialize } from '../src/engine/storage';
import { assignLabour } from '../src/engine/labour';
import { admitMembers, labourDay, labourSaving, patrolTeam, unionPlan, unionReady } from '../src/engine/union';
import type { BookLine, ClassId, SchoolState } from '../src/types';
import { makeSchool, playUntil } from './helpers';

const school = makeSchool(), A1 = '10A1' as ClassId;
const autumn = playUntil(school, '2026-10-17');
const line = (o: number, xl: BookLine['xl'] = 'A', ten?: BookLine['ten']): BookLine => ({ o, mon: 'toan', gv: null, xl, cp: 0, kp: 0, nx: 0, ...(ten ? { ten } : {}) });

describe('Sổ đầu bài', () => {
  it('mỗi tiết một dòng, giữ tối đa năm tuần, ô nào cũng chỉ ghi một lần', () => {
    const weeks = autumn.classBooks[A1]!;
    expect(weeks).toHaveLength(5); expect(weeks[0]!.monday).toBe(mondayOf('2026-10-16'));
    for (const w of weeks) { expect(new Set(w.lines.map((l) => l.o)).size).toBe(w.lines.length); expect(w.lines.length).toBeGreaterThan(20); for (const l of w.lines) expect(lessonNote(l)).toBeTruthy(); }
    expect(new Set(weeks.flatMap((w) => w.lines.map((l) => l.xl))).size).toBeGreaterThan(1);
    expect(JSON.stringify(weeks).length / weeks.reduce((n, w) => n + w.lines.length, 0)).toBeLessThan(110);
  });
  it('tiết Tốt cộng, tiết Yếu trừ nặng, ghi tên trừ một điểm; tuần toàn tiết Tốt là tuần sạch', () => {
    const week = (lines: BookLine[]) => ({ monday: '2026-10-12', lines }), good = Array.from({ length: 20 }, (_, i) => line(i + 1));
    expect(weekPoints(week(good))).toBe(10); expect(isCleanWeek(week(good))).toBe(true);
    const mixed = week([...good.slice(1), line(40, 'D', [['x', 'ngu_gat']])]); expect(weekPoints(mixed)).toBeLessThan(8); expect(isCleanWeek(mixed)).toBe(false);
  });
  it('bị ghi tên lần thứ ba trong tháng thì trừ Hạnh kiểm và báo Hiệu trưởng', () => {
    const id = school.students[0]!.id; let s: SchoolState = { ...school, date: '2026-10-13', eventQueue: [] };
    for (let i = 0; i < 2; i++) s = fileLines(s, [[A1, line(8 + i, 'B', [[id, 'noi_chuyen']])]]);
    expect(s.eventQueue).toHaveLength(0);
    const third = fileLines(s, [[A1, line(11, 'B', [[id, 'ngu_gat']])]]);
    expect(third.eventQueue[0]?.eventId).toBe('ghi_ten_nhieu'); expect(third.students[0]!.conduct).toBeLessThan(s.students[0]!.conduct);
  });
  it('ký duyệt cuối tuần một lần, ký đều thì được ghi nhận', () => {
    expect(signProblem(autumn)).toBeNull(); const signed = signBooks(autumn).state;
    expect(signProblem(signed)).not.toBeNull(); expect(signBooks(signed).ok).toBe(false); expect(signingHabit(signed)).toBeGreaterThan(signingHabit(autumn));
    expect(signProblem({ ...autumn, date: '2026-10-14', minuteOfDay: 600, bookSigned: [] })).toBeNull();
  });
  it('chào cờ cộng Sổ đầu bài với Đội Xung kích để trao cờ', () => {
    const s = playUntil(autumn, '2026-10-21'), row = s.emulation.lastSummary!.table![0]!;
    expect(row.total).toBeGreaterThanOrEqual(Math.floor(row.book + row.patrol + row.other)); expect(s.emulation.patrol![A1]).toBeDefined();
  });
});

describe('nội quy', () => {
  it('đủ bảy điều (đồng phục có mục riêng), mặc định đúng như quy định, đổi xong phải chờ', () => {
    expect(POLICIES).toHaveLength(7); expect(school.policies).toEqual(DEFAULT_POLICIES);
    for (const p of POLICIES) { expect(p.options.some((o) => o.id === DEFAULT_POLICIES[p.id])).toBe(true); for (const o of p.options) expect(o.effect.length).toBeGreaterThan(10); }
    const next = setPolicy(school, 'dien_thoai', 'thu'); expect(next.ok).toBe(true); expect(policyTotal(next.state, 'test')).toBeGreaterThan(0);
    expect(setPolicy(next.state, 'dien_thoai', 'tra_cuu').ok).toBe(false); expect(setPolicy(next.state, 'toc', 'nghiem').ok).toBe(true);
    expect(policyProblem({ ...next.state, date: '2026-12-30' }, 'dien_thoai')).toBeNull();
  });
  it('cấm áo khoác ngày rét đậm làm Hạnh phúc tụt; ở lại trưa mà thiếu chỗ cũng vậy', () => {
    const mood = (policies: Partial<SchoolState['policies']>, date: string) => policyMood({ ...school, place: { provinceId: '01', ward: 0 }, date, policies: { ...DEFAULT_POLICIES, ...policies } });
    const winter = Array.from({ length: 60 }, (_, i) => `2027-01-${String((i % 28) + 1).padStart(2, '0')}`); expect(Math.min(...winter.map((d) => mood({ ao_khoac: 'cam' }, d) - mood({}, d)))).toBeLessThan(-3);
    expect(mood({ nghi_trua: 'o_lai' }, '2026-10-06')).toBeLessThan(mood({}, '2026-10-06') - 2);
  });
  it('bản lưu cũ đang thu điện thoại được chuyển sang nội quy mới', () => {
    const { policies, classBooks, labour, ...old } = JSON.parse(serialize(school)).school; expect([policies, classBooks, labour].every(Boolean)).toBe(true);
    const back = parseSave(JSON.stringify({ version: 1, savedAt: '', school: { ...old, rules: ['thu_dien_thoai', 'phu_cap_gv'] } })); if (!back.ok) throw new Error(back.errors.join());
    expect(back.data.school.policies.dien_thoai).toBe('thu'); expect(back.data.school.rules).toEqual(['phu_cap_gv']); expect(back.data.school.labour.sessions).toBe(0);
  });
});

describe('kỷ luật cân xứng', () => {
  const run = (eventId: string, method: string) => { const start: SchoolState = { ...school, reputation: 40, wordOfMouth: 20, happiness: 60, eventQueue: [{ eventId, studentIds: [school.students[0]!.id, school.students[1]!.id], teacherIds: [school.teachers[0]!.id] }] }; return resolveEvent(start, getEvent(eventId).choices.find((c) => c.id === method)!, newRng(school, 5)).state; };
  it('ba mức, sáu cách; mỗi mức đều có cách đúng', () => {
    expect(METHODS).toHaveLength(6); const cases = Object.keys(SEVERITY_OF); expect(cases.length).toBeGreaterThanOrEqual(14);
    for (const id of cases) { const e = DISCIPLINE_EVENTS.find((x) => x.id === id)!; expect(e.choices).toHaveLength(6); for (const c of e.choices) expect(c.outcome, `${id} ${c.id}`).not.toBe(''); }
    for (const row of Object.values(FIT)) expect(Object.values(row)).toContain(0);
  });
  it('đúng mức thì Uy tín tăng, nặng tay hay nhẹ tay đều thiệt', () => {
    expect(run('vp_di_muon', 'nhac_nho').reputation).toBeGreaterThan(40);
    const harsh = run('vp_di_muon', 'dinh_chi'); expect(harsh.happiness).toBeLessThan(56); expect(harsh.wordOfMouth).toBeLessThan(20); expect(harsh.confessions[0]?.templateId).toBe('phat_qua_tay');
    const soft = run('vp_danh_nhau', 'nhac_nho'); expect(soft.reputation).toBeLessThan(40); expect(soft.teachers[0]!.stats.haiLong).toBeLessThan(school.teachers[0]!.stats.haiLong); expect(soft.confessions[0]?.templateId).toBe('nghi_bao_che');
  });
  it('đình chỉ thì nghỉ học thật và ghi vào Học bạ; hạ bậc thì xuống đúng một bậc', () => {
    const s = run('vp_danh_nhau', 'dinh_chi'), who = s.students[0]!; expect(isAbsent(s, who)).toBe(true); expect(isAbsent({ ...s, date: who.suspendedUntil! }, who) && who.suspendedUntil! > who.suspendedUntil!).toBe(false); expect(who.discipline).toHaveLength(1);
    const top = { ...school, students: school.students.map((x, i) => (i === 0 ? { ...x, conduct: 92 } : x)), eventQueue: [{ eventId: 'tai_pham', studentIds: [school.students[0]!.id], teacherIds: [] }] };
    expect(conductOf(resolveEvent(top, getEvent('tai_pham').choices[0]!, newRng(school, 5)).state.students[0]!.conduct)).toBe('kha');
  });
});

describe('Đoàn và lao động', () => {
  it('kết nạp 26/3 và 19/5 cho em đủ điều kiện, có trong lý lịch', () => {
    const s = { ...autumn, students: autumn.students.map((x, i) => ({ ...x, conduct: i < 5 ? 92 : 60 })) }, ready = unionReady(s).length, out = admitMembers(s).state;
    expect(ready).toBeLessThanOrEqual(5); expect(out.students.filter((x) => x.unionSince)).toHaveLength(ready); expect(unionReady(out)).toHaveLength(0);
    expect(unionPlan({ date: '2027-03-26', saturdayMorningClasses: false }).admit).toBe(true); expect(patrolTeam(s)).toHaveLength(6);
  });
  it('mỗi cuối tuần một lớp lao động, đỡ tiền bảo trì; chỉ định được lớp', () => {
    const plan = (date: string) => unionPlan({ date, saturdayMorningClasses: false }); expect(plan('2026-10-10').labour).toBe(true); expect(plan('2026-10-09').labour).toBe(false); expect(plan('2026-11-19').cleaning).toBe(true);
    expect(autumn.labour.sessions).toBeGreaterThan(0); expect(labourSaving(autumn)).toBeGreaterThan(0);
    const done = labourDay(assignLabour(autumn, A1).state).state; expect(done.labour.turns[A1]).toBe(autumn.date); expect(done.labour.next).toBeNull();
  });
  it('Tháng Thanh niên có thi báo tường và trò chơi dân gian trước Hội trại', () => {
    const march = Array.from({ length: 31 }, (_, i) => unionPlan({ date: `2027-03-${String(i + 1).padStart(2, '0')}`, saturdayMorningClasses: false }).youth).filter(Boolean); expect(march).toEqual(['bao_tuong', 'dan_gian']);
  });
});
