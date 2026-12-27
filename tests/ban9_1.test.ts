import { describe, expect, it } from 'vitest';
import { GAME_CONFIG } from '../src/config/gameConfig';
import { CHUYEN, SHARP, STREAMS } from '../src/data/elite';
import { acceptEntrance, admissionApplicants, entranceResults } from '../src/engine/academicYear';
import { applicants, buildDormRoom, buyLand, defaultAid, openSite, plotsFor } from '../src/engine/campus';
import { chuyenReport, chuyenWeek, coachStudent, grantScholars, lighterClass, moveToLighter, promoteClass, promotions, scholarCost } from '../src/engine/chuyen';
import { chuyenLack, chuyenLimit, streamOf, toggleStream } from '../src/engine/elite';
import { describeEffects, getEvent, resolveEvent } from '../src/engine/eventsEngine';
import { newRng } from '../src/engine/rng';
import { parseSave, serialize } from '../src/engine/storage';
import { strainDrag, strainOf } from '../src/engine/strain';
import type { SchoolState } from '../src/types';
import { bigSchool, playUntil } from './helpers';

const school = (level = 16): SchoolState => { const s = bigSchool(level, 20); return { ...s, streams: { '10A1': 'c_toan', '11A1': 'toan_tin' }, teachers: s.teachers.map((t) => ({ ...t, stats: { ...t.stats, chuyenMon: 88 } })) }; };
const tired = (s: SchoolState): SchoolState => ({ ...s, summit: { ...s.summit, chuyen: { ...s.summit.chuyen, strain: Object.fromEntries(s.students.filter((x) => x.classId === '10A1').map((x, i) => [x.id, i < 5 ? 80 : 20])) } } });

describe('Bản 5 đợt 1: Trường Chuyên', () => {
  it('đủ chín Lớp Chuyên, mỗi lớp một môn', () => {
    expect(CHUYEN.map((c) => c.subjects[0])).toEqual(['toan', 'tin', 'ly', 'hoa', 'sinh', 'van', 'su', 'dia', 'anh']);
    expect(STREAMS).toHaveLength(CHUYEN.length + SHARP.length);
    expect([15, 16, 17, 18, 19].map(chuyenLimit)).toEqual([0, 3, 5, 7, 9]);
  });

  it('phải đủ thầy cô cơ hữu vững chuyên môn mới mở được', () => {
    const s = school(), weak = { ...s, teachers: s.teachers.map((t) => ({ ...t, stats: { ...t.stats, chuyenMon: 60 } })) };
    expect(chuyenLack(s, 'c_van')).toBeNull();
    expect(chuyenLack(weak, 'c_van')).toContain('Cần 1 giáo viên cơ hữu môn Ngữ văn');
    expect(promotions(s, '11A1').map((p) => p.id)).toEqual(['c_toan', 'c_tin']);
    expect(promotions({ ...s, level: 15 }, '11A1')).toEqual([]);
    const up = promoteClass(s, '11A1', 'c_tin');
    expect(up.ok).toBe(true);
    expect(streamOf(up.state, '11A1')).toBe('c_tin');
  });

  it('bản lưu cũ chưa có phần này vẫn mở được, bản lưu mới giữ nguyên', () => {
    const s = tired(school()), raw = JSON.parse(serialize(s)) as { school: Record<string, unknown> };
    const back = parseSave(JSON.stringify(raw));
    expect(back.ok && back.data.school.summit).toEqual(s.summit);
    delete raw.school.summit;
    const old = parseSave(JSON.stringify(raw));
    expect(old.ok && old.data.school.summit.names[0]?.name).toBe(s.name);
    raw.school.summit = { chuyen: 5, branch: { landId: 'không có' }, experts: [{ id: 1 }], storms: 'x' };
    const broken = parseSave(JSON.stringify(raw));
    expect(broken.ok && broken.data.school.summit.branch).toBeNull();
    expect(broken.ok && broken.data.school.summit.experts).toEqual([]);
  });

  it('áp lực dồn từng tuần, quá sức thì học chậm lại', () => {
    let s = school();
    const id = s.students.find((x) => x.classId === '10A1')?.id as string, plain = s.students.find((x) => x.classId === '10A2')?.id as string;
    for (let i = 0; i < 20; i++) s = chuyenWeek({ ...s, afternoonMode: 'tang_cuong' }, false);
    expect(strainOf(s, id)).toBeGreaterThan(30);
    expect(strainOf(s, plain)).toBe(0);
    const after = chuyenWeek(s, true);
    expect(strainOf(after, id)).toBeLessThan(strainOf(s, id));
    expect(strainDrag(tired(s), id)).toBeGreaterThan(0);
  });

  it('cuối học kỳ có báo cáo: kèm riêng, chuyển lớp, học bổng', () => {
    const out = chuyenReport({ ...tired(school()), date: '2026-12-29' }, 1), report = out.state.summit.chuyen.report;
    expect(report?.cases).toHaveLength(5);
    expect(out.state.eventQueue.at(-1)?.eventId).toBe('bao_cao_lop_chuyen');
    const [a, b] = report?.cases.map((c) => c.id) ?? [];
    const coached = coachStudent(out.state, a as string);
    expect(coached.ok).toBe(true);
    expect(coached.state.fund).toBe(out.state.fund - GAME_CONFIG.summit.chuyen.strain.coachFee);
    const mover = coached.state.students.find((x) => x.id === b)!, to = lighterClass(coached.state, mover);
    expect(to).toBe('10A2');
    const moved = moveToLighter(coached.state, mover.id);
    expect(moved.state.students.find((x) => x.id === b)?.classId).toBe('10A2');
    expect(moved.state.seating['10A2']).toContain(b);
    expect(moved.state.seating['10A1']).not.toContain(b);
    expect(strainOf(moved.state, mover.id)).toBe(0);
    const paid = grantScholars({ ...moved.state, summit: { ...moved.state.summit, chuyen: { ...moved.state.summit.chuyen, report: { ...report!, scholars: [a as string] } } } }, [a as string]);
    expect(paid.state.fund).toBe(moved.state.fund - scholarCost(1));
    expect(paid.state.summit.chuyen.granted.count).toBe(1);
    expect(grantScholars(paid.state, [a as string]).ok).toBe(false);
  });

  it('hộp thoại báo cáo làm đúng điều đã hứa', () => {
    const out = chuyenReport({ ...tired(school()), date: '2026-12-29' }, 1).state, event = getEvent('bao_cao_lop_chuyen');
    for (const c of event.choices) expect(describeEffects(c.effects).every((e) => e.text.length > 0)).toBe(true);
    const kem = resolveEvent(out, event.choices[0]!, newRng(out, 3)).state, chuyen = resolveEvent(out, event.choices[1]!, newRng(out, 3)).state;
    expect(kem.summit.chuyen.report?.cases.every((c) => c.choice === 'kem')).toBe(true);
    // Lớp 10A2 chỉ còn bốn chỗ: em thứ năm nằm lại trong báo cáo, chờ cách khác.
    expect(chuyen.students.filter((s) => s.classId === '10A1')).toHaveLength(16);
    expect(chuyen.summit.chuyen.report?.cases.filter((c) => c.choice === null)).toHaveLength(1);
  });

  it('mùa tuyển sinh có thêm thí sinh giỏi ở xa, vào Lớp Chuyên thì ở trọ', () => {
    let s = playUntil({ ...bigSchool(16, 20), date: '2027-06-28', dayOpened: false, counters: { ...bigSchool(16, 20).counters, academicYearsCompleted: 2 } }, '2027-07-03');
    s = { ...s, teachers: s.teachers.map((t) => ({ ...t, stats: { ...t.stats, chuyenMon: 90 } })) };
    expect(s.admission?.status).toBe('open');
    const before = admissionApplicants(s).length, on = toggleStream(s, 'c_toan');
    expect(on.ok).toBe(true);
    const list = admissionApplicants(on.state), extra = list.slice(before);
    expect(extra.length).toBeGreaterThan(0);
    expect(extra.every((x) => x.lodging?.kind === 'o_tro')).toBe(true);
    expect(new Set(list.map((x) => x.id)).size).toBe(list.length);
    const held = { ...on.state, admission: { ...on.state.admission!, cutoff: 15 } }, result = entranceResults(held);
    expect(result.list[0]!.key).toBeGreaterThanOrEqual(result.list[0]!.scores.total);
    const done = acceptEntrance(held).state;
    expect(done.admission?.status).not.toBe('open');
  });

  it('em mang giải Quốc gia về được xét phòng đơn miễn phí', () => {
    let s: SchoolState = { ...school(), date: '2026-10-06', minuteOfDay: 420, dayOpened: true };
    const ok = (r: { ok: boolean; message: string; state: SchoolState }): void => { expect(r.ok, r.message).toBe(true); s = r.state; };
    const land = plotsFor(s)[0]!.id, star = s.students[0]!;
    ok(buyLand(s, land)); ok(openSite(s, land)); ok(buildDormRoom(s, land, 2, 'dac_biet'));
    s = { ...s, students: s.students.map((x) => (x === star ? { ...x, conduct: 95, awards: [{ date: '2026-02-01', title: 'Giải Nhì môn Toán, HSG Quốc gia' }] } : x)) };
    const found = applicants(s).find((a) => a.student.id === star.id);
    expect(found?.cases).toContain('vinh_du');
    expect(found?.rank).toBe('dac_biet');
    expect(found && defaultAid(s, found)).toBe('mien');
  });
});
