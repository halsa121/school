import { describe, expect, it } from 'vitest';
import { paintRoom } from '../src/art/rooms';
import { ROOM_DEFS, ROOM_LEVELS, ROOM_TYPE_IDS } from '../src/data/rooms';
import { PROVINCES_34 } from '../src/data/provinces34';
import { SCHOOL_LEVELS } from '../src/data/schoolLevels';
import { DEFAULT_UNIFORMS, cleanUniforms } from '../src/data/uniforms';
import { SCORED_SUBJECTS, SUBJECT_GROUPS, isNearGroup, subjectsOf } from '../src/data/subjects';
import { teachingFactor } from '../src/engine/learning';
import { contestWord } from '../src/engine/fame';
import { newRng } from '../src/engine/rng';
import { acceptEntrance, admissionApplicants, entranceResults, graduateSeniors, holdEntranceExam, lowerCutoff, submitAdmission, usesEntranceExam } from '../src/engine/academicYear';
import { buildRoom, expandGrounds, expansionProblem, needsStairs, placementProblem, upgradeAll } from '../src/engine/building';
import { appointOfficer, arrangeSeats, classmates, electOfficers, inConflict, swapSeats } from '../src/engine/classLife';
import { conductOf, overallAverage, rankOf, schoolTermAverage, semesterAverage, yearAverage } from '../src/engine/grades';
import { changeUniforms, renameSchool } from '../src/engine/manage';
import { competitionOf, decodeCells, placeInfo, wardsOf } from '../src/engine/place';
import { allClashes, buildTimetables, setCell, swapCells, swapProblem } from '../src/engine/scheduler';
import { parseSave, serialize } from '../src/engine/storage';
import { admitSeniors } from '../src/engine/wishes';
import { admissionCapacity, deadlineCountdown } from '../src/engine/summer';
import { PERIODS_PER_DAY, slotOf } from '../src/engine/timetable';
import { weatherOn } from '../src/engine/weather';
import { SLOTS, WORLD, getSlot, stairBays, stairsOf } from '../src/engine/worldLayout';
import type { ClassId, SchoolState } from '../src/types';
import { makeSchool, playUntil } from './helpers';

const school = makeSchool();
const dates = (year: number, month: number) => Array.from({ length: 28 }, (_, i) => `${year}-${String(month).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`);
const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;

describe('địa phương', () => {
  it('đủ 34 tỉnh thành, bản đồ khớp số phường xã', () => {
    expect(PROVINCES_34).toHaveLength(34);
    expect(new Set(PROVINCES_34.map((p) => p.id)).size).toBe(34);
    let total = 0;
    for (const p of PROVINCES_34) {
      const wards = wardsOf(p.id), cells = new Set(decodeCells(p));
      total += wards.length;
      expect(new Set(wards.map((w) => w.name)).size, p.name).toBe(wards.length);
      expect(cells.size, p.name).toBeGreaterThan(wards.length * 0.9);
      wards.forEach((w) => expect(w.highSchools).toBeGreaterThanOrEqual(0));
    }
    expect(total).toBe(3321);
  });

  it('nơi nhiều trường THPT thì cạnh tranh gắt hơn', () => {
    const wards = wardsOf('01');
    const levels = new Set(wards.map(competitionOf));
    expect(levels.size).toBeGreaterThan(2);
    expect(placeInfo({ provinceId: '01', ward: 0 }).region).toBeTruthy();
  });
});

describe('thời tiết', () => {
  it('cùng ngày luôn cho cùng thời tiết, mùa nào ra mùa ấy', () => {
    expect(weatherOn(7, 'bac', '2026-12-20')).toEqual(weatherOn(7, 'bac', '2026-12-20'));
    const temp = (region: Parameters<typeof weatherOn>[1], month: number) => mean([2027, 2028, 2029].flatMap((y) => dates(y, month).map((d) => weatherOn(7, region, d).temp)));
    expect(temp('bac', 1)).toBeLessThan(21);
    expect(temp('bac', 6)).toBeGreaterThan(temp('bac', 1) + 9);
    expect(temp('nam', 1)).toBeGreaterThan(temp('bac', 1) + 6);
  });
});

describe('điểm số và học bạ', () => {
  it('tính điểm trung bình và xếp loại đúng quy tắc', () => {
    expect(semesterAverage([8, 7, 9, null])).toBeNull();
    expect(yearAverage(6, 9)).toBe(8);
    expect(yearAverage(null, 9)).toBeNull();
    expect(overallAverage([8, null])).toBeNull();
    const all = (n: number) => SCORED_SUBJECTS.map(() => n);
    expect([rankOf(all(8.5), [true]), rankOf(all(7), [true]), rankOf(all(5.5), [true]), rankOf(all(3), [true])]).toEqual(['gioi', 'kha', 'trung_binh', 'yeu']);
    expect([conductOf(90), conductOf(55), conductOf(40), conductOf(10)]).toEqual(['tot', 'kha', 'trung_binh', 'yeu']);
  });

  it('học hết năm thì có đủ trang học bạ, điểm nằm trong 0–10 và làm tròn 0,1', () => {
    const s = playUntil(school, '2027-06-03');
    for (const x of s.students) {
      const page = x.records[0]!;
      expect(page).toMatchObject({ grade: 10, classId: '10A1', year: 2026 });
      expect(page.homeroom.length).toBeGreaterThan(3);
      expect(page.comment.length).toBeGreaterThan(10);
      for (const book of page.books) {
        expect(book.passed.every((p) => p !== null)).toBe(true);
        for (const m of book.marks.flat()) { expect(m).not.toBeNull(); expect(m!).toBeGreaterThanOrEqual(0); expect(m!).toBeLessThanOrEqual(10); expect(Math.abs(m! * 10 - Math.round(m! * 10))).toBeLessThan(1e-6); }
      }
    }
  });

  it('khóa ra trường vẫn giữ đủ ba trang học bạ trong sổ cựu học sinh', () => {
    let s = buildRoom(buildRoom({ ...school, fund: 5e9 }, 'phong_hoc', 't2-2').state, 'phong_hoc', 't2-4').state;
    for (let year = 2027; year <= 2029; year++) s = playUntil({ ...playUntil(s, `${year}-06-10`), fund: 5e9 }, `${year}-07-20`, 600);
    expect(s.alumni.length).toBeGreaterThan(10);
    for (const a of s.alumni) expect(a.records.map((r) => r.grade)).toEqual([10, 11, 12]);
    const back = parseSave(serialize(s));
    expect(back.ok && back.data.school.alumni.map((a) => a.records)).toEqual(s.alumni.map((a) => a.records));
  });
});

describe('thời khóa biểu', () => {
  const classes = [10, 11, 12].flatMap((g) => [1, 2, 3].map((i) => `${g}A${i}` as ClassId));
  const teachers = Array.from({ length: 18 }, (_, i) => ({ ...school.teachers[i % school.teachers.length]!, id: `gv${i}`, assignedClasses: classes.filter((_, k) => k % 3 === i % 3) }));
  const state: SchoolState = { ...school, teachers, timetables: buildTimetables(classes, teachers, 5) };

  it('máy xếp không bao giờ trùng giờ giáo viên, Thứ 2 tiết 1 để chào cờ', () => {
    expect(allClashes(state)).toEqual([]);
    for (const c of classes) expect(state.timetables[c]![0]?.subject ?? null).toBeNull();
  });

  it('tự đổi tiết: báo trùng, không cho đụng tiết chào cờ', () => {
    const slot = slotOf(1, 0), own = state.timetables['10A1']![slot]!;
    const clash = classes.slice(1).map((c) => state.timetables[c]![slot]).find((c) => c?.teacherId)!;
    const blocked = setCell(state, '10A1', slot, clash);
    expect(blocked.ok).toBe(false);
    expect(blocked.message).toContain('đang dạy lớp');
    const forced = { ...state, timetables: { ...state.timetables, '10A1': state.timetables['10A1']!.map((c, i) => (i === slot ? clash : c)) } };
    expect(allClashes(forced)).toHaveLength(1);
    expect(setCell(state, '10A1', 0, own).ok).toBe(false);
    expect(swapProblem(state, '10A1', 0, slot)).not.toBeNull();
    const free = Array.from({ length: 6 * PERIODS_PER_DAY }, (_, i) => i).find((i) => i !== slot && i > 0 && swapProblem(state, '10A1', slot, i) === null)!;
    const swapped = swapCells(state, '10A1', slot, free);
    expect(swapped.ok).toBe(true);
    expect(swapped.state.timetables['10A1']![free]).toEqual(own);
  });
});

describe('lớp học', () => {
  const ten = classmates(school, '10A1');

  it('sơ đồ chỗ ngồi đủ từng em, đổi chỗ và xếp thông minh không làm mất ai', () => {
    const everyone = (s: SchoolState) => s.seating['10A1']!.filter(Boolean).sort();
    const ids = ten.map((x) => x.id).sort();
    expect(everyone(school)).toEqual(ids);
    const swapped = swapSeats(school, '10A1', 0, 20).state;
    expect(swapped.seating['10A1']![20]).toBe(school.seating['10A1']![0]);
    expect(everyone(swapped)).toEqual(ids);
    const smart = arrangeSeats(school, ['10A1']).state;
    expect(everyone(smart)).toEqual(ids);
    const at = smart.seating['10A1']!, of = (id: string | null | undefined) => ten.find((x) => x.id === id);
    for (let i = 0; i < at.length; i += 2) { const a = of(at[i]), b = of(at[i + 1]); if (a && b) expect(inConflict(a, b)).toBe(false); }
  });

  it('một em chỉ giữ một chức, bầu lớp chọn đủ ban cán sự', () => {
    const [a] = ten;
    const first = appointOfficer(school, '10A1', 'lop_truong', a!.id).state;
    const second = appointOfficer(first, '10A1', 'lop_pho_hoc_tap', a!.id);
    const held = Object.values((second.ok ? second.state : first).officers['10A1'] ?? {}).filter((id) => id === a!.id);
    expect(held).toHaveLength(1);
    const elected = Object.values(electOfficers(school, ['10A1']).state.officers['10A1']!);
    expect(new Set(elected).size).toBe(elected.length);
    expect(elected).toHaveLength(4);
  });
});

describe('xây dựng quy mô lớn', () => {
  it('mở tầng và mở ô theo cấp, cao nhất 15 tầng × 20 ô', () => {
    const s = { ...school, fund: 9e9 };
    const three = expandGrounds(s, 'floor');
    expect(three.ok).toBe(true);
    expect(three.state.fund).toBeLessThan(s.fund);
    expect(expansionProblem(three.state, 'floor')).toContain('Lên Cấp');
    let top: SchoolState = { ...s, level: 20, fund: 9e12 };
    for (let i = 0; i < 13; i++) top = expandGrounds(top, 'floor').state;
    for (let i = 0; i < 15; i++) {
      if (needsStairs(top.grounds)) top = expandGrounds(top, 'stairs').state;
      top = expandGrounds(top, 'column').state;
    }
    expect(top.grounds).toEqual({ floors: 15, columns: 20, stairs: 3 });
    expect(expandGrounds(top, 'floor').ok).toBe(false);
    expect(expandGrounds(top, 'column').ok).toBe(false);
    expect(expandGrounds(top, 'stairs').ok).toBe(false);
  });

  it('đủ 5 ô ngang thì phải xây cầu thang rồi mới mở rộng tiếp được', () => {
    const s: SchoolState = { ...school, fund: 9e9, level: 20 };
    expect(expansionProblem(s, 'column')).toContain('cầu thang');
    const stairs = expandGrounds(s, 'stairs');
    expect(stairs.ok).toBe(true);
    expect(stairs.state.fund).toBeLessThan(s.fund);
    expect(expansionProblem(stairs.state, 'stairs')).not.toBeNull();
    let next = stairs.state;
    for (let i = 0; i < 5; i++) { const step = expandGrounds(next, 'column'); expect(step.ok).toBe(true); next = step.state; }
    expect(next.grounds.columns).toBe(10);
    expect(expansionProblem(next, 'column')).toContain('cầu thang');
    // Gian cầu thang nằm giữa cột 5 và cột 6, không đè lên phòng nào.
    const [bay] = stairBays(next.grounds), left = getSlot('t1-5').rect, right = getSlot('t1-6').rect;
    expect(bay).toBeGreaterThanOrEqual(left.x + left.w);
    expect(bay! + WORLD.corridorW).toBeLessThanOrEqual(right.x);
    // Trường cũ đã dài 7 ô mà chưa ghi cầu thang vẫn chơi tiếp bình thường.
    expect(stairsOf({ floors: 2, columns: 7 })).toBe(1);
    expect(expansionProblem({ ...s, grounds: { floors: 2, columns: 7 } }, 'column')).toBeNull();
  });

  it('lán xe chỉ đặt ở Tầng 1, mọi phòng khác đặt tầng nào cũng được', () => {
    const s: SchoolState = { ...school, fund: 9e9, level: 20, rooms: school.rooms.filter((r) => r.type === 'phong_hoc') };
    const upstairs = SLOTS.filter((x) => x.floor === 2 && x.column < 5 && x.id !== 't2-1');
    for (const id of ROOM_TYPE_IDS.filter((t) => t !== 'san_the_duc')) expect(upstairs.some((x) => placementProblem(s, id, x) === null), id).toBe(id !== 'lan_xe');
    expect(placementProblem(s, 'lan_xe', getSlot('t2-3'))).toBe('Lán xe chỉ đặt được ở Tầng 1.');
    expect(placementProblem(s, 'lan_xe', getSlot('t1-3'))).toBeNull();
  });

  it('mỗi lần nâng bậc phòng đổi thấy rõ, vết nứt chỉ có ở bậc 1', () => {
    for (const id of ROOM_TYPE_IDS.filter((t) => t !== 'san_the_duc')) {
      const sheets = ROOM_LEVELS.map((level) => paintRoom(id, level).base);
      for (let i = 1; i < sheets.length; i++) {
        const a = sheets[i - 1]!, b = sheets[i]!;
        let changed = 0;
        a.data.forEach((v, k) => { if (v !== b.data[k]) changed++; });
        expect(changed / a.data.length, `${id} bậc ${i} lên bậc ${i + 1}`).toBeGreaterThan(i === 1 || i === 3 ? 0.3 : 0.02);
      }
    }
    for (const id of ['lan_xe', 'nha_ve_sinh', 'phong_hoc'] as const) expect(ROOM_DEFS[id].levels[1]!.name.toLowerCase()).toContain('trát');
  }, 30_000);

  it('mọi phòng có đủ 10 bậc, càng cao càng đắt và cần cấp trường không giảm', () => {
    for (const id of ROOM_TYPE_IDS) {
      const { levels } = ROOM_DEFS[id];
      expect(levels.map((l) => l.level), id).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
      levels.slice(1).forEach((l, i) => { expect(l.requiredSchoolLevel).toBeGreaterThanOrEqual(levels[i]!.requiredSchoolLevel); expect(l.monthlyMaintenance).toBeGreaterThanOrEqual(levels[i]!.monthlyMaintenance); if (i > 0) expect(l.cost, `${id} bậc ${l.level}`).toBeGreaterThan(levels[i]!.cost); });
    }
    const s = { ...school, level: 20, fund: 9e9 };
    expect(upgradeAll(s, 'phong_hoc').state.rooms.find((r) => r.type === 'phong_hoc')!.level).toBeGreaterThan(1);
  });
});

describe('tuyển sinh và hạn 05/08', () => {
  const june = playUntil(school, '2027-06-10');

  it('đếm ngược tới 05/08, có phòng rồi thì thôi', () => {
    expect(deadlineCountdown(june)).toEqual({ days: 56, missing: 1 });
    expect(deadlineCountdown(buildRoom({ ...june, fund: 5e8 }, 'phong_hoc', 't2-2').state)).toBeNull();
  });

  it('lỡ hạn thì lớp cũ phải chuyển trường nhường phòng, mất uy tín, không có khối 10', () => {
    const before = playUntil(june, '2027-08-04'), after = playUntil(before, '2027-08-06');
    expect(after.reputation).toBeLessThan(before.reputation - 3);
    expect(after.admission?.status).toBe('closed');
    expect(after.students.length).toBeLessThanOrEqual(before.students.length);
  });

  it('từ Cấp 6 thi tuyển: lấy theo điểm từ cao xuống, hạ điểm sàn được một lần nữa', () => {
    const level = SCHOOL_LEVELS.find((l) => l.unlocks.some((u) => u.kind === 'feature' && u.feature === 'thi_tuyen'))!.level;
    expect(level).toBe(6);
    const built = playUntil(buildRoom({ ...june, fund: 5e9, level: 6 }, 'phong_hoc', 't2-2').state, '2027-07-05');
    expect(usesEntranceExam(built)).toBe(true);
    expect(submitAdmission(built, admissionApplicants(built).slice(0, 3).map((s) => s.id)).ok).toBe(false);
    expect(acceptEntrance(built).ok).toBe(false);
    const hard = holdEntranceExam(built, 9.75).state;
    expect(entranceResults(hard).accepted.length).toBeLessThan(admissionCapacity(hard).seats);
    const eased = lowerCutoff(hard, 3).state, { list, accepted } = entranceResults(eased);
    expect(eased.reputation).toBe(hard.reputation - 1);
    expect(accepted.length).toBe(Math.min(admissionCapacity(eased).seats, list.filter((r) => r.scores.average >= 3 && r.rival === null).length));
    expect(Math.min(...accepted.map((a) => list.find((r) => r.student.id === a.id)!.scores.average))).toBeGreaterThanOrEqual(Math.max(3, ...list.filter((r) => !r.passed && r.rival === null).map((r) => r.scores.average)));
    expect(acceptEntrance(eased).state.admission?.status).toBe('done');
  });
});

describe('quản lý trường', () => {
  it('đổi đồng phục vào hè, đổi tên từ Cấp 18', () => {
    const next = { ...DEFAULT_UNIFORMS, sport: { ...DEFAULT_UNIFORMS.sport, color: 'cam' as const } };
    expect(changeUniforms({ ...school, date: '2026-10-10' }, next).ok).toBe(false);
    expect(changeUniforms({ ...school, date: '2027-07-10' }, next).state.uniforms.sport.color).toBe('cam');
    const old = changeUniforms({ ...school, date: '2026-10-10', uniformsUnset: true }, next);
    expect(old.ok).toBe(true);
    expect(old.state.uniformsUnset).toBeUndefined();
    expect(renameSchool({ ...school, level: 17 }, 'Trường Mới').ok).toBe(false);
    expect(renameSchool({ ...school, level: 18 }, 'Trường Mới').state.name).toBe('Trường Mới');
    expect(renameSchool({ ...school, level: 18 }, '   ').ok).toBe(false);
  });
});

describe('uy tín, thành tích, truyền miệng', () => {
  it('bắt đầu từ 10, chưa thi và 0; thi cuối kỳ xong mới có thành tích', () => {
    expect([school.reputation, school.termAverage, school.wordOfMouth]).toEqual([10, null, 0]);
    const before = playUntil(school, '2026-12-18'), after = playUntil(before, '2026-12-27');
    expect(before.termAverage).toBeNull();
    expect(after.termAverage).toBe(schoolTermAverage(after.students, 0));
    expect(after.termAverage!).toBeGreaterThan(4);
    expect(after.termAverage!).toBeLessThan(9);
    expect(after.reputation - school.reputation).toBeLessThan(6);
    expect(after.wordOfMouth).toBe(0);
  });
  it('truyền miệng chỉ tăng nhờ giải Nhất, Nhì và học sinh đỗ đại học top', () => {
    expect(contestWord(['Giải Ba môn Toán', 'Giải Khuyến khích môn Hóa'])).toBe(0);
    expect(contestWord(['Giải Nhất môn Toán', 'Giải Nhì môn Hóa'])).toBeGreaterThan(contestWord(['Giải Nhì môn Hóa']));
    const seniors = (level: number): SchoolState => ({ ...school, date: '2029-06-12', students: school.students.map((s) => ({ ...s, classId: '12A1' as ClassId, mastery: s.mastery.map(() => level) })) });
    const finish = (level: number) => admitSeniors({ ...graduateSeniors(seniors(level), newRng(school, 13)).state, date: '2029-07-20' }, newRng(school, 18)).state, plain = finish(7), bright = finish(9.9);
    expect(plain.wordOfMouth).toBe(0);
    expect(plain.alumni.some((a) => a.topUniversity)).toBe(false);
    expect(bright.wordOfMouth).toBeGreaterThan(5);
    expect(bright.alumni.every((a) => a.topUniversity)).toBe(true);
    expect(bright.counters.cohorts[0]!.topCount).toBe(school.students.length);
  });
  it('bản lưu cũ được quy về thang uy tín mới, vẫn đủ hoặc thiếu mốc như trước', () => {
    const load = (reputation: number) => {
      const { termAverage, ...old } = JSON.parse(serialize({ ...school, reputation, wordOfMouth: 40 })).school;
      expect(termAverage).toBeNull();
      const back = parseSave(JSON.stringify({ version: 1, savedAt: '', school: old }));
      if (!back.ok) throw new Error(back.errors.join(' '));
      return back.data.school;
    };
    expect(load(35).reputation).toBeCloseTo(10);
    expect(load(58).reputation).toBeCloseTo(SCHOOL_LEVELS[4]!.conditions.flatMap((c) => (c.metric === 'reputation' ? c.min : []))[0]!);
    expect(load(100).reputation).toBe(100);
    expect(load(60).wordOfMouth).toBe(0);
    expect(load(60).termAverage).toBeNull();
  });
});

describe('đồng phục chọn từng món và tổ bộ môn tách riêng', () => {
  it('bản lưu cũ giữ nguyên kiểu áo, phần thiếu dùng mẫu mặc định', () => {
    const old = cleanUniforms({ main: { style: 'vien_co', bottom: 'ghi' }, sport: { style: 'co_tron', color: 'cam' }, winter: { style: 'vest_mong', color: 'xanh_than' } });
    expect([old.main.top, old.sport.top, old.winter.top, old.sport.color]).toEqual(['vien_co', 'co_tron', 'vest_mong', 'cam']);
    expect(old.main.boy).toBe(DEFAULT_UNIFORMS.main.boy);
    expect(old.main.girl).toBe(DEFAULT_UNIFORMS.main.girl);
    expect(cleanUniforms(undefined)).toEqual(DEFAULT_UNIFORMS);
    expect(cleanUniforms(old)).toEqual(old);
    const mixed = { ...DEFAULT_UNIFORMS, main: { ...DEFAULT_UNIFORMS.main, boy: 'quan_ke' as const, girl: 'quan_tay' as const } };
    expect(cleanUniforms(JSON.parse(JSON.stringify(mixed)))).toEqual(mixed);
  });

  it('Toán, Khoa học tự nhiên, Ngữ văn, Khoa học xã hội là bốn tổ', () => {
    expect(SUBJECT_GROUPS).toHaveLength(7);
    expect(subjectsOf('toan').map((s) => s.id)).toEqual(['toan']);
    expect(subjectsOf('van').map((s) => s.id)).toEqual(['van']);
    expect(isNearGroup('toan', 'khtn') && isNearGroup('khxh', 'van')).toBe(true);
    expect(isNearGroup('toan', 'van')).toBe(false);
    const math = subjectsOf('toan')[0]!, base = school.teachers[0]!;
    const by = (group: 'toan' | 'khtn' | 'van') => teachingFactor({ ...base, subjectGroup: group }, math);
    expect(by('toan')).toBeGreaterThan(by('khtn'));
    expect(by('khtn')).toBeGreaterThan(by('van'));
  });

  it('bản lưu có tổ gộp cũ được chia về tổ mới', () => {
    const file = JSON.parse(serialize(school));
    file.school.teachers = file.school.teachers.map((t: { subjectGroup: string }) => ({ ...t, subjectGroup: { toan: 'toan_khtn', khtn: 'toan_khtn', van: 'van_khxh', khxh: 'van_khxh' }[t.subjectGroup] ?? t.subjectGroup }));
    const back = parseSave(JSON.stringify(file));
    if (!back.ok) throw new Error(back.errors.join(' '));
    const known = new Set(SUBJECT_GROUPS.map((g) => g.id));
    expect(back.data.school.teachers).toHaveLength(school.teachers.length);
    for (const t of back.data.school.teachers) expect(known.has(t.subjectGroup)).toBe(true);
  });
});
