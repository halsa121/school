import { describe, expect, it } from 'vitest';
import { GAME_CONFIG, PIXEL_PALETTE } from '../src/config/gameConfig';
import { buildAcademicCalendar, getSeasonLabel, getUpcomingEntries } from '../src/data/calendarVN';
import { CONFESSION_TEMPLATES } from '../src/data/confessions';
import { DISCIPLINE_FOLLOW_UPS } from '../src/data/discipline';
import { EVENTS, FOLLOW_UP_EVENTS } from '../src/data/events';
import { ROOM_DEFS, ROOM_TYPE_IDS } from '../src/data/rooms';
import { SCHOOL_LEVELS } from '../src/data/schoolLevels';
import { ALL_TRAITS, STUDENT_TRAITS, TEACHER_TRAITS, describeEffect } from '../src/data/traits';
import { assignHomeroom, encourageStudent, giveBonus, raiseSalary, remindStudent, toggleAssignedClass, togglePin } from '../src/engine/actions';
import { FixedStepLoop } from '../src/engine/clock';
import { projectYear } from '../src/engine/economy';
import { getMaxClassesPerGrade } from '../src/engine/progression';
import { generateStudentApplicants, generateTeacherCandidates } from '../src/engine/recruitment';
import { STAFF_FOLLOW_UPS } from '../src/data/eventsStaff';
import { validateNewSchool } from '../src/engine/school';
import { ActorSystem } from '../src/engine/actors';
import { weeklyPeriods } from '../src/engine/scheduler';
import { isAbsent } from '../src/engine/learning';
import { ownVehicleOf } from '../src/engine/traffic';
import { COLUMN_SIZES, MAX_FLOORS, SLOTS, WORLD, worldWidth } from '../src/engine/worldLayout';
import { Camera } from '../src/render/camera';
import { skyAt } from '../src/render/skyLighting';
import { weekdayName } from '../src/utils/date';
import { formatVND } from '../src/utils/format';
import type { SchoolState } from '../src/types';
import { makeSchool } from './helpers';

const SEEDS = Array.from({ length: 150 }, (_, i) => 1000 + i * 37);

describe('dữ liệu', () => {
  it('có đủ 20 cấp, liên tục, phí 40–60% ngân quỹ yêu cầu', () => {
    expect(SCHOOL_LEVELS).toHaveLength(20);
    SCHOOL_LEVELS.forEach((def, i) => {
      expect(def.level).toBe(i + 1);
      if (i === 0) return;
      const fund = def.conditions.find((c) => c.metric === 'fund');
      const ratio = def.upgradeCost / (fund as { min: number }).min;
      expect(ratio).toBeGreaterThanOrEqual(0.4);
      expect(ratio).toBeLessThanOrEqual(0.6);
      const previous = SCHOOL_LEVELS[i - 1]!;
      expect(def.tuition.min).toBeGreaterThanOrEqual(previous.tuition.min);
      expect(def.caps.maxTeachers).toBeGreaterThanOrEqual(previous.caps.maxTeachers);
    });
  });

  it('không cấp nào đòi thứ mà cấp trước chưa mở', () => {
    SCHOOL_LEVELS.slice(1).forEach((def, i) => {
      const reachable = i + 1;
      const caps = SCHOOL_LEVELS[i]!.caps;
      const need = (type: (typeof ROOM_TYPE_IDS)[number], level = 1) =>
        expect(ROOM_DEFS[type].levels[level - 1]!.requiredSchoolLevel, `${def.name}: ${type} Lv.${level}`).toBeLessThanOrEqual(reachable);
      for (const c of def.conditions) {
        if (c.metric === 'teacherCount') expect(c.min).toBeLessThanOrEqual(caps.maxTeachers);
        if (c.metric === 'studentCount') expect(c.min).toBeLessThanOrEqual(caps.maxStudentsPerClass * caps.maxClassesPerGrade * 3);
        if (c.metric === 'functionalRoomsAtLevel') expect(ROOM_TYPE_IDS.filter((id) => ROOM_DEFS[id].functional && ROOM_DEFS[id].levels[c.level - 1]!.requiredSchoolLevel <= reachable).length, def.name).toBeGreaterThanOrEqual(c.min);
        if (c.metric === 'roomBuilt') need(c.room);
        if (c.metric === 'roomsAtLevel') c.rooms.forEach((room) => need(room, c.level));
        if (c.metric === 'allFunctionalRoomsBuilt') ROOM_TYPE_IDS.filter((id) => ROOM_DEFS[id].functional && ROOM_DEFS[id].levels[0]!.requiredSchoolLevel < 17).forEach((id) => need(id));
        if (c.metric === 'distinctRoomTypes')
          expect(ROOM_TYPE_IDS.filter((id) => ROOM_DEFS[id].levels[0]!.requiredSchoolLevel <= reachable).length).toBeGreaterThanOrEqual(c.min);
      }
      for (const u of def.unlocks) {
        if (u.kind === 'room') expect(ROOM_DEFS[u.room].levels[0]!.requiredSchoolLevel).toBe(def.level);
        if (u.kind === 'roomLevel') expect(ROOM_DEFS[u.room].levels[u.level - 1]!.requiredSchoolLevel).toBe(def.level);
      }
    });
  });

  it('càng lên cao điều kiện càng nhiều và càng gắt', () => {
    const conditions = SCHOOL_LEVELS.slice(1).map((l) => l.conditions);
    const value = (list: (typeof conditions)[number], metric: string) => list.flatMap((c) => (c.metric === metric && 'min' in c ? [c.min] : []))[0] ?? 0;
    for (const metric of ['fund', 'reputation']) conditions.forEach((list, i) => { if (i > 0) expect(value(list, metric), `${metric} cấp ${i + 2}`).toBeGreaterThan(value(conditions[i - 1]!, metric)); });
    expect(conditions[18]!.length).toBeGreaterThan(conditions[0]!.length);
  });

  it('số lớp mỗi khối tăng dần từ 1 tới 15', () => {
    const list = SCHOOL_LEVELS.map((l) => getMaxClassesPerGrade(l.level));
    list.forEach((n, i) => { if (i > 0) expect(n).toBeGreaterThanOrEqual(list[i - 1]!); });
    expect([list[0], list[19]]).toEqual([1, 15]);
  });

  it('cấp nào cũng đủ ô cho mọi phòng đã mở và số lớp tối đa', () => {
    expect(SLOTS).toHaveLength(320);
    for (const { level, caps } of SCHOOL_LEVELS) {
      const open = ROOM_TYPE_IDS.filter((id) => id !== 'phong_hoc' && ROOM_DEFS[id].size && !ROOM_DEFS[id].groundFloorOnly && ROOM_DEFS[id].levels[0]!.requiredSchoolLevel <= level);
      const have = (size: 'L' | 'S') => COLUMN_SIZES.slice(0, caps.maxColumns).filter((x) => x === size).length * (Math.min(MAX_FLOORS, caps.maxFloors) - 1);
      expect(open.filter((id) => ROOM_DEFS[id].size === 'L').length + caps.maxClassesPerGrade * 3, `Cấp ${level}`).toBeLessThanOrEqual(have('L'));
      expect(open.filter((id) => ROOM_DEFS[id].size === 'S').length, `Cấp ${level}`).toBeLessThanOrEqual(have('S'));
    }
  });

  it('có ít nhất 12 sự kiện, delayedEvent luôn trỏ tới sự kiện tồn tại', () => {
    expect(EVENTS.length).toBeGreaterThanOrEqual(12);
    const all = [...EVENTS, ...FOLLOW_UP_EVENTS, ...STAFF_FOLLOW_UPS, ...DISCIPLINE_FOLLOW_UPS];
    const ids = new Set(all.map((e) => e.id));
    expect(ids.size).toBe(all.length);
    for (const event of all) {
      expect(event.choices.length).toBeGreaterThanOrEqual(2);
      const text = [event.title, event.description, ...event.choices.map((c) => c.outcome)].join(' ');
      if (text.includes('{hs2}')) expect(event.involves.students).toBe(2);
      if (text.includes('{hs1}')) expect(event.involves.students).toBeGreaterThanOrEqual(1);
      if (text.includes('{gv}')) expect(event.involves.teachers).toBeGreaterThanOrEqual(1);
      if (text.includes('{gv2}')) expect(event.involves.teachers).toBe(2);
      for (const choice of event.choices)
        for (const effect of choice.effects) if (effect.kind === 'delayedEvent') expect(ids.has(effect.eventId)).toBe(true);
    }
  });

  it('Confessions tham chiếu trait và mốc lịch có thật', () => {
    const calendar = new Set(buildAcademicCalendar(2026).map((e) => e.id));
    const traits = new Set(ALL_TRAITS.map((t) => t.id));
    for (const { condition } of CONFESSION_TEMPLATES) {
      if (condition.kind === 'daysUntil') expect(calendar.has(condition.calendarId)).toBe(true);
      if (condition.kind === 'teacherTrait') expect(traits.has(condition.trait)).toBe(true);
    }
  });

  it('đủ số trait, mỗi trait có tác động định lượng', () => {
    expect(STUDENT_TRAITS).toHaveLength(38);
    expect(TEACHER_TRAITS).toHaveLength(12);
    for (const trait of ALL_TRAITS) {
      expect(trait.effects.length).toBeGreaterThan(0);
      trait.effects.forEach((e) => expect(describeEffect(e)).toMatch(/[+−]\d/));
      trait.excludes?.forEach((id) => expect(ALL_TRAITS.some((t) => t.id === id)).toBe(true));
    }
  });

  it('bảng màu 28–36 màu, không có đen tuyền', () => {
    const colors = new Set<string>(Object.values(PIXEL_PALETTE));
    expect(colors.size).toBeGreaterThanOrEqual(28);
    expect(colors.size).toBeLessThanOrEqual(36);
    expect(colors.has('#000000')).toBe(false);
  });
});

describe('lịch', () => {
  it('năm học 2026–2027 đúng ngày, đúng thứ', () => {
    expect(weekdayName('2026-09-01')).toBe('Thứ 3');
    expect(weekdayName('2026-09-05')).toBe('Thứ 7');
    expect(getUpcomingEntries('2026-09-01', 1)[0]!.id).toBe('khai_giang');
    expect(getSeasonLabel('2026-09-01')).toBe('Chuẩn bị năm học');
    expect(getSeasonLabel('2027-02-06')).toBe('Nghỉ Tết');
    expect(getSeasonLabel('2027-07-01')).toBe('Nghỉ hè');
  });
  it('Tết nghỉ 10–14 ngày, tuần thi bắt đầu Thứ 2, khối 12 thi tốt nghiệp từ 2029', () => {
    for (let year = 2026; year < 2045; year++) {
      const entries = buildAcademicCalendar(year);
      const get = (id: string) => entries.find((e) => e.id === id);
      const tet = get('tet_nguyen_dan')!;
      const days = (Date.parse(tet.end) - Date.parse(tet.start)) / 86_400_000 + 1;
      expect(days).toBeGreaterThanOrEqual(10);
      expect(days).toBeLessThanOrEqual(14);
      expect(weekdayName(get('giua_ky_1')!.start)).toBe('Thứ 2');
      const hk2 = get('hoc_ky_2')!.start;
      expect(hk2 >= tet.start && hk2 <= tet.end).toBe(false);
      expect(!!get('tot_nghiep')).toBe(year >= 2028);
      expect(entries.every((e) => e.start <= e.end)).toBe(true);
    }
  });
});

describe('tuyển chọn', () => {
  it('mọi seed đều cho hồ sơ hợp lệ', () => {
    for (const seed of SEEDS) {
      const students = generateStudentApplicants(seed);
      expect(students.length).toBeGreaterThanOrEqual(30);
      expect(students.length).toBeLessThanOrEqual(35);
      expect(new Set(students.map((s) => s.fullName)).size).toBe(students.length);
      for (const s of students) {
        expect(s.entryAverage).toBeGreaterThanOrEqual(GAME_CONFIG.entryRange.min - 0.5);
        expect(s.entryAverage).toBeLessThanOrEqual(GAME_CONFIG.entryRange.max + 0.5);
        expect(s.mastery.every((m) => m >= 0 && m <= 10)).toBe(true);
        expect(s.monthlyTuition).toBeGreaterThanOrEqual(3_000_000);
        expect(s.monthlyTuition).toBeLessThanOrEqual(3_500_000);
      }
      const teachers = generateTeacherCandidates(seed);
      expect(teachers.length).toBeGreaterThanOrEqual(10);
      expect(teachers.length).toBeLessThanOrEqual(12);
      expect(new Set(teachers.map((t) => t.subjectGroup)).size).toBe(7);
      for (const t of teachers) {
        expect(t.monthlySalary).toBeGreaterThanOrEqual(6_000_000);
        expect(t.monthlySalary).toBeLessThanOrEqual(7_800_000);
      }
    }
  });

  it('cùng seed cho cùng danh sách', () => {
    expect(generateStudentApplicants(99)).toEqual(generateStudentApplicants(99));
    expect(generateTeacherCandidates(99)).toEqual(generateTeacherCandidates(99));
  });

  it('chọn theo gợi ý thì năm 1 luôn có dòng tiền dương', () => {
    for (const seed of SEEDS) {
      const school = makeSchool(seed);
      expect(school.students).toHaveLength(18);
      expect(projectYear(school).net).toBeGreaterThan(0);
    }
  });

  it('chặn bắt đầu khi thiếu người hoặc thiếu GVCN', () => {
    const students = generateStudentApplicants(5);
    const teachers = generateTeacherCandidates(5);
    const base = { seed: 5, name: 'A', students: students.slice(0, 15), teachers: teachers.slice(0, 4) };
    expect(validateNewSchool({ ...base, homeroomTeacherId: teachers[0]!.id })).toEqual([]);
    expect(validateNewSchool({ ...base, homeroomTeacherId: null })).toHaveLength(1);
    expect(validateNewSchool({ ...base, homeroomTeacherId: teachers[7]!.id })).toHaveLength(1);
    expect(validateNewSchool({ ...base, students: students.slice(0, 14), homeroomTeacherId: teachers[0]!.id })).toHaveLength(1);
    expect(validateNewSchool({ ...base, students: students.slice(0, 21), homeroomTeacherId: teachers[0]!.id })).toHaveLength(1);
  });

  it('tình bạn đối xứng hai chiều', () => {
    const { students } = makeSchool();
    for (const s of students) {
      expect(s.friends.length).toBeGreaterThan(0);
      for (const f of s.friends) {
        const back = students.find((o) => o.id === f.studentId)!.friends.find((x) => x.studentId === s.id);
        expect(back?.affinity).toBe(f.affinity);
      }
    }
  });
});

describe('hành động trong hồ sơ', () => {
  it('ghim tối đa 3 học sinh', () => {
    let school = makeSchool();
    for (const s of school.students.slice(0, 3)) school = togglePin(school, s.id).state;
    const fourth = togglePin(school, school.students[3]!.id);
    expect(fourth.ok).toBe(false);
    expect(fourth.state.students.filter((s) => s.pinned)).toHaveLength(3);
  });

  it('động viên và nhắc nhở có tác dụng, mỗi ngày một lần', () => {
    const school = makeSchool();
    const target = school.students[0]!;
    const once = encourageStudent(school, target.id);
    expect(once.state.students[0]!.drive).toMatchObject({ value: 1 });
    expect(encourageStudent(once.state, target.id).ok).toBe(false);
    expect(encourageStudent({ ...once.state, date: '2026-09-20' }, target.id).ok).toBe(true);
    const reminded = remindStudent(school, target.id).state.students[0]!;
    expect(reminded.conduct).toBeGreaterThan(target.conduct);
    expect(reminded.drive?.value ?? -1).toBe(-1);
  });

  it('thưởng nóng trừ quỹ và ghi sổ; tăng lương đổi lương tháng', () => {
    const school = makeSchool();
    const teacher = school.teachers[0]!;
    const paid = giveBonus(school, teacher.id).state;
    expect(paid.fund).toBe(school.fund - 1_000_000);
    expect(paid.ledger[0]!.amount).toBe(-1_000_000);
    expect(giveBonus({ ...school, fund: 10 }, teacher.id).ok).toBe(false);
    expect(raiseSalary(school, teacher.id).state.teachers[0]!.monthlySalary).toBeGreaterThan(teacher.monthlySalary);
  });

  it('lớp luôn có đúng một GVCN và không bao giờ trống giáo viên', () => {
    let school = makeSchool();
    for (const t of school.teachers) {
      school = assignHomeroom(school, t.id, '10A1').state;
      expect(school.teachers.filter((x) => x.homeroomClass === '10A1')).toHaveLength(1);
    }
    for (const t of school.teachers) school = toggleAssignedClass(school, t.id, '10A1').state;
    expect(school.teachers.filter((t) => t.homeroomClass === '10A1')).toHaveLength(1);
    expect(school.teachers.find((t) => t.homeroomClass)!.assignedClasses).toContain('10A1');
  });

  it('tiết dạy trong tuần cộng lại đúng bằng số ô có môn trong thời khóa biểu', () => {
    const school = makeSchool();
    const total = [...weeklyPeriods(school).values()].reduce((sum, l) => sum + l.own + l.substitute, 0);
    expect(total).toBeGreaterThan(25);
    expect(total).toBeLessThanOrEqual(48);
  });
});

describe('vòng lặp, NPC, camera, ánh sáng', () => {
  it('đổi tab lâu không làm nổ tick', () => {
    let ticks = 0;
    const loop = new FixedStepLoop(() => ticks++, () => {});
    loop.speedMultiplier = 16;
    loop.advance(600);
    expect(ticks).toBeLessThanOrEqual(Math.ceil((0.05 * 16) / GAME_CONFIG.fixedStepSeconds));
  });

  /** Chạy cảnh ở x1: mỗi phút game là một giây. */
  const play = (school: SchoolState, from: number, to: number, look: (system: ActorSystem, minute: number) => void): ActorSystem => {
    const system = new ActorSystem();
    for (let minute = from; minute < to; minute += 0.5) {
      system.sync(school, minute);
      for (let i = 0; i < 5; i++) system.step(0.1, school);
      look(system, minute);
    }
    return system;
  };

  it('NPC đi hết một ngày học, luôn ở trong khuôn viên và về hết lúc tối', () => {
    const school = { ...makeSchool(), date: '2026-09-08' };
    const seen = new Set<string>();
    let seated = 0;
    const system = play(school, GAME_CONFIG.dayStartMinute, 1260, (s) => {
      for (const a of s.actors) {
        seen.add(a.pose);
        if (Number.isNaN(a.x + a.y) || a.x < -120 || a.x > worldWidth(school.grounds) + 200 || a.y > WORLD.height + 20) throw new Error(`NPC lạc: ${a.x}, ${a.y}`);
      }
      seated = Math.max(seated, s.actors.filter((a) => a.pose === 'sit_back' || a.pose === 'sleep_back').length);
    });
    expect(seated).toBeGreaterThan(12);
    expect(system.actors).toHaveLength(school.students.length + school.teachers.length);
    for (const pose of ['walk', 'teach', 'sit_back', 'bike', 'ride', 'sit_chat']) expect(seen.has(pose), pose).toBe(true);
    expect(system.actors.every((a) => a.zone === 'away')).toBe(true);
    expect(system.fleet).toHaveLength(0);
    expect(system.parked.size).toBe(0);
  });

  it('sáng: xe buýt và bố mẹ thả hết học sinh, xe đạp nằm trong lán, vào tiết là ngồi đủ lớp', () => {
    const school = { ...makeSchool(), date: '2026-09-08' };
    const kinds = new Set<string>();
    const system = play(school, GAME_CONFIG.dayStartMinute, 445, (s) => s.fleet.forEach((v) => kinds.add(v.kind)));
    expect([...kinds].sort()).toEqual(['bo_me', 'xe_buyt']);
    const sick = new Set(school.students.filter((s) => isAbsent(school, s)).map((s) => s.id));
    expect(system.actors.every((a) => a.aboard === null && a.vehicle === null && (a.zone !== 'away') === !sick.has(a.personId))).toBe(true);
    const riders = [...school.students, ...school.teachers].filter((p) => !sick.has(p.id)).filter((p) => ownVehicleOf(p) !== null);
    expect([...system.parked].sort()).toEqual(riders.map((p) => p.id).sort());
    expect(system.actors.filter((a) => a.kind === 'student' && a.zone.startsWith('room:'))).toHaveLength(school.students.length - sick.size);
  });

  it('không có lán xe thì không ai gửi xe, mọi người vẫn tới trường', () => {
    const base = makeSchool();
    const school = { ...base, date: '2026-09-08', rooms: base.rooms.filter((r) => !r.type.startsWith('lan_xe')) };
    const system = play(school, GAME_CONFIG.dayStartMinute, 445, () => undefined);
    expect(system.parked.size).toBe(0);
    expect(system.actors.filter((a) => a.zone === 'away').length).toBe(school.students.filter((s) => isAbsent(school, s)).length);
  });

  it('giờ ra chơi có trò chơi ngoài sân lẫn trong lớp, chỉ bắt đầu khi đủ người', () => {
    // Thứ 4: Thứ 3 và Thứ 5 cả trường tập thể dục giữa giờ nên không mở trò chơi ngoài sân.
    const school = { ...makeSchool(), date: '2026-09-09' };
    const system = play(school, 526, 549, (s) => s.games.forEach((g) => { if (g.clock === null) return; g.players.forEach((id) => expect(s.actors.find((a) => a.personId === id)?.zone).toBe(g.zone)); }));
    expect(system.games.filter((g) => g.zone === 'yard' && g.clock !== null).length).toBeGreaterThan(1);
    expect(system.games.some((g) => g.zone.startsWith('room:') && g.clock !== null)).toBe(true);
    const everyone = system.games.flatMap((g) => g.players);
    expect(new Set(everyone).size).toBe(everyone.length);
  });

  it('camera đổi tọa độ khớp hai chiều ở mọi mức phóng và DPR', () => {
    for (const dpr of [1, 1.25, 1.5, 2]) {
      const camera = new Camera();
      camera.resize(1400, 760, dpr);
      for (let step = 0; step < 6; step++) {
        camera.panByScreen(-333, 41);
        const world = camera.screenToWorld(700, 300);
        const back = camera.worldToScreen(world.x, world.y);
        expect(back.x).toBeCloseTo(700, 6);
        expect(back.y).toBeCloseTo(300, 6);
        camera.zoomBy(1, 700, 300);
      }
    }
  });

  it('ánh sáng liên tục, tối sau 18:30, sáng lúc trưa', () => {
    for (let m = 0; m < 1440; m++) expect(Math.abs(skyAt(m + 1).night - skyAt(m).night)).toBeLessThan(0.05);
    expect(skyAt(12 * 60).night).toBe(0);
    expect(skyAt(18.75 * 60).night).toBe(1);
  });
});

it('định dạng tiền kiểu Việt Nam', () => {
  expect(formatVND(180_000_000)).toBe('180.000.000 đ');
});
