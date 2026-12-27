import { describe, expect, it } from 'vitest';
import { GAME_CONFIG } from '../src/config/gameConfig';
import { RULES } from '../src/data/classLife';
import { CONFESSION_TEMPLATES } from '../src/data/confessions';
import { FOLLOW_UP_EVENTS, MAIN_EVENTS } from '../src/data/events';
import { LECTURES } from '../src/data/lectures';
import { CONCERNS } from '../src/data/meeting';
import { SUBJECTS } from '../src/data/subjects';
import { LEGACY_TRAITS, STUDENT_TRAITS, TEACHER_TRAITS, modernTraits, traitsClash } from '../src/data/traits';
import { admissionApplicants, holdOpenDay, openDayProblem } from '../src/engine/academicYear';
import { ActorSystem } from '../src/engine/actors';
import { clubMembers, rulesProblem, setRules, toggleClub } from '../src/engine/classLife';
import { advanceTime, blockReason, todayKind } from '../src/engine/dayEngine';
import { chatScript, encourageScript, lessonScript, officeScript, staffScript } from '../src/engine/dialogue';
import { buildRoom, openSlots, placementProblem } from '../src/engine/building';
import { markConfession } from '../src/engine/eventsEngine';
import { fillMeeting } from '../src/engine/meeting';
import { bellsOf } from '../src/engine/bells';
import { PRINCIPAL_ID, principalAt } from '../src/engine/principal';
import { generateStudentApplicants, generateTeacherCandidates } from '../src/engine/recruitment';
import { affinityBetween, friendGroups, shiftRomance } from '../src/engine/relations';
import { parseSave, serialize } from '../src/engine/storage';
import { lessonsAt, periodAt } from '../src/engine/timetable';
import { fillText, politeName } from '../src/utils/names';
import type { SchoolState } from '../src/types';
import { answer, attendMeeting, makeSchool, playUntil } from './helpers';

const school = makeSchool();
const clean = (text: string) => expect(text, text).not.toMatch(/[{}]|undefined|NaN/);

describe('cá tính', () => {
  it('đúng 38 cá tính học sinh, 12 cá tính giáo viên, mỗi cái đều có tác dụng', () => {
    expect(STUDENT_TRAITS).toHaveLength(38);
    expect(TEACHER_TRAITS).toHaveLength(12);
    for (const t of [...STUDENT_TRAITS, ...TEACHER_TRAITS]) expect(t.effects.length, t.name).toBeGreaterThan(0);
  });
  it('không ai mang hai cá tính trái ngược, mỗi người một đến hai cá tính', () => {
    for (let seed = 1; seed <= 25; seed++) for (const p of [...generateStudentApplicants(seed), ...generateTeacherCandidates(seed)]) {
      expect(p.traits.length).toBeGreaterThanOrEqual(1);
      expect(p.traits.length).toBeLessThanOrEqual(2);
      if (p.traits.length === 2) expect(traitsClash(p.traits[0]!, p.traits[1]!), p.traits.join('+')).toBe(false);
    }
    for (const [a, b] of [['hoc_gioi_huong_noi', 'hoa_dong'], ['hoc_gioi_huong_noi', 'cay_hai_cua_lop'], ['lop_truong_guong_mau', 'buong_binh'], ['lop_truong_guong_mau', 'thong_minh_luoi'], ['can_cu', 'thong_minh_luoi'], ['can_cu', 'nuoc_den_chan'], ['vung_tam_ly', 'ap_luc_gia_dinh'], ['vung_tam_ly', 'cau_toan_so_sai'], ['the_thao', 'hay_om_vat'], ['the_thao', 'cu_dem'], ['nghiem_khac', 'vui_tinh'], ['tan_tam', 'coi_trong_dai_ngo']]) expect(traitsClash(a!, b!), `${a}+${b}`).toBe(true);
  });
  it('mã cá tính của bản lưu cũ đổi được hết sang bộ mới', () => {
    const known = new Set([...STUDENT_TRAITS, ...TEACHER_TRAITS].map((t) => t.id));
    for (const old of Object.keys(LEGACY_TRAITS)) for (const id of modernTraits([old])) expect(known.has(id), old).toBe(true);
  });
});

describe('sự kiện', () => {
  it('có 15 sự kiện chính, sự kiện nào cũng có hồi sau trong 2–14 ngày', () => {
    expect(MAIN_EVENTS).toHaveLength(15);
    const later = new Set(FOLLOW_UP_EVENTS.map((e) => e.id));
    for (const e of MAIN_EVENTS) {
      const next = e.choices.flatMap((c) => c.effects).flatMap((x) => (x.kind === 'delayedEvent' ? [x] : []));
      expect(next.length, e.title).toBeGreaterThan(0);
      for (const n of next) { expect(later.has(n.eventId)).toBe(true); expect(n.afterDays).toBeGreaterThanOrEqual(2); expect(n.afterDays).toBeLessThanOrEqual(14); }
    }
    expect(CONFESSION_TEMPLATES.length).toBeGreaterThanOrEqual(20);
  });
  it('chơi một học kỳ: nhật ký có ghi, mỗi tuần tối đa hai sự kiện mới', () => {
    const s = playUntil(school, '2026-12-20');
    expect(s.eventLog.length).toBeGreaterThan(3);
    const week = new Map<number, number>();
    for (const e of s.eventLog) if (e.kind !== 'hoi_sau' && e.kind !== 'nhanh') { const w = Math.floor((Date.parse(e.date) / 864e5 + 3) / 7); week.set(w, (week.get(w) ?? 0) + 1); }
    expect(Math.max(...week.values())).toBeLessThanOrEqual(GAME_CONFIG.events.perWeek);
    for (const e of s.eventLog) clean(`${e.title} ${e.choice} ${e.outcome}`);
    expect(s.confessions.length).toBeGreaterThan(5);
    for (const c of s.confessions) clean(c.text);
    const first = s.confessions[0]!;
    expect(markConfession(s, first.id, 'pinned').state.confessions.find((c) => c.id === first.id)?.pinned).toBe(true);
  });
});

describe('nội quy, nhóm chiều, họp phụ huynh, ngày hội', () => {
  it('nội quy mở từ Cấp 2, chốt rồi thì giữ hết học kỳ', () => {
    expect(RULES).toHaveLength(2);
    expect(setRules(school, ['phu_cap_gv']).ok).toBe(false);
    const two = { ...school, level: 2 };
    expect(setRules(two, ['quy_vuot_kho']).state.rules).not.toContain('quy_vuot_kho');
    const set = setRules(two, ['phu_cap_gv']).state;
    expect(set.rules).toEqual(['phu_cap_gv']);
    expect(rulesProblem(set)).not.toBeNull();
    expect(rulesProblem({ ...set, date: '2027-01-12' })).toBeNull();
  });
  it('tối đa hai nhóm, mở từ Cấp 3', () => {
    expect(toggleClub(school, 'van_nghe').ok).toBe(false);
    let s: SchoolState = { ...school, level: 3 };
    for (const id of ['van_nghe', 'doi_ban'] as const) s = toggleClub(s, id).state;
    expect(s.clubs).toHaveLength(2);
    expect(toggleClub(s, 'the_thao').ok).toBe(false);
    expect(clubMembers(s, 'doi_ban').length).toBeGreaterThan(0);
  });
  it('cuối Học kỳ I họp phụ huynh: đồng hồ đợi, hai đến ba người nói, xong mới chạy tiếp', () => {
    let s = playUntil(school, '2026-12-28');
    for (let i = 0; i < 400 && blockReason(s) !== 'meeting' && s.date < '2026-12-29'; i++) s = step(s);
    expect(blockReason(s)).toBe('meeting');
    expect(s.meeting!.speakers.length).toBeGreaterThanOrEqual(2);
    expect(s.meeting!.speakers.length).toBeLessThanOrEqual(3);
    const done = attendMeeting(s);
    expect(done.meeting!.closed).toBe(true);
    expect(done.reputation).not.toBe(s.reputation);
    expect(done.wordOfMouth).toBe(s.wordOfMouth);
    expect(blockReason(done)).not.toBe('meeting');
    for (const c of CONCERNS) for (const text of [...c.texts, ...c.replies.flatMap((r) => [r.text, r.answer])]) clean(fillMeeting(s, s.students[0]!, text));
  });
  it('tầng trệt kín chỗ vẫn xây được căn tin để lên Cấp 3', () => {
    let s: SchoolState = { ...school, level: 2, fund: 5e9 };
    for (const slot of openSlots(s).filter((x) => x.floor === 1)) s = { ...s, rooms: [...s.rooms, { id: slot.id, type: 'phong_hoc', level: 1, slot: slot.id, classId: null, builtOn: s.date }] };
    expect(openSlots(s).some((slot) => placementProblem(s, 'can_tin', slot) === null)).toBe(true);
  });
  it('ngày hội tuyển sinh từ Cấp 5 làm tăng số hồ sơ', () => {
    let s = playUntil(school, '2027-06-10');
    s = playUntil(buildRoom({ ...s, fund: 5e9, level: 5 }, 'phong_hoc', 't3-2').state, '2027-07-03');
    expect(s.admission?.status).toBe('open');
    expect(openDayProblem(s)).toBeNull();
    const held = holdOpenDay(s, 'lon');
    expect(held.ok, held.message).toBe(true);
    expect(admissionApplicants(held.state).length).toBeGreaterThan(admissionApplicants(s).length);
    expect(holdOpenDay(held.state, 'nho').ok).toBe(false);
  });
});

/** Tiến vài phút, tự trả lời sự kiện. */
const step = (s: SchoolState): SchoolState => (blockReason(s) === 'event' ? answer(s) : advanceTime(s, 5).state);

describe('phòng Hiệu trưởng và hội thoại', () => {
  it('phòng Hiệu trưởng có sẵn ở Tầng 2; bản lưu chưa có thì được thêm', () => {
    const office = school.rooms.find((r) => r.type === 'phong_hieu_truong')!;
    expect(office.slot).toBe('t2-1');
    const old = parseSave(serialize({ ...school, rooms: school.rooms.filter((r) => r !== office) }));
    expect(old.ok && old.data.school.rooms.some((r) => r.type === 'phong_hieu_truong')).toBe(true);
    expect(principalAt(school, 540, todayKind(school))?.roomId).toBe(office.id);
    const kept = parseSave(serialize({ ...school, clubs: ['van_nghe'], principal: 'nu' }));
    expect(kept.ok && [kept.data.school.clubs, kept.data.school.principal]).toEqual([['van_nghe'], 'nu']);
  });
  it('môn nào cũng có bài giảng, câu nào cũng điền đủ chữ', () => {
    for (const { id } of SUBJECTS) expect(LECTURES[id]?.length, id).toBeGreaterThan(0);
    const [teacher] = school.teachers, mates = school.students;
    for (const subject of SUBJECTS) for (const classId of ['10A1', '11A1', '12A1'] as const) for (let period = 0; period < 4; period++) {
      const { lines } = lessonScript(school, { classId, subject, teacher: teacher!, substitute: false }, period, mates);
      expect(lines.length).toBeGreaterThan(6);
      lines.forEach((l) => clean(l.text));
    }
    for (let turn = 0; turn < 60; turn++) {
      const a = mates[turn % mates.length]!, b = mates[(turn + 1) % mates.length]!;
      const script = [...chatScript(school, a, b, turn), ...encourageScript(school, a), ...officeScript(school, teacher!, turn), ...staffScript(school, teacher!, school.teachers[1]!, turn)];
      script.forEach((l) => clean(l.text));
    }
    expect(officeScript(school, teacher!)[0]?.speakerId).toBe(PRINCIPAL_ID);
  });
  it('trên cảnh: giờ học thầy cô giảng bài, ra chơi học sinh nói chuyện, một người chỉ nói một câu', () => {
    const day = playUntil(school, '2026-09-08'), actors = new ActorSystem();
    const run = (minute: number, seconds: number) => {
      const s = { ...day, minuteOfDay: minute }, heard = new Set<string>();
      for (let t = 0; t < seconds; t += 0.05) { actors.sync(s, minute); actors.step(0.05, s); for (const id of actors.talks.speeches.keys()) heard.add(id); }
      return { s, heard };
    };
    const minute = 460, { s, heard } = run(minute, 60), lesson = lessonsAt(s, s.date, periodAt(minute, todayKind(s), bellsOf(s))!)[0]!;
    expect(heard.has(lesson.teacher!.id)).toBe(true);
    expect([...heard].some((id) => s.students.some((x) => x.id === id))).toBe(true);
    const rest = run(540, 40).heard;
    expect([...rest].filter((id) => s.students.some((x) => x.id === id)).length).toBeGreaterThan(1);
  });
  it('gọi giáo viên là thầy, cô; đứng đầu câu thì viết hoa', () => {
    expect(fillText('{gv} tới rồi. {gv} cười, cả lớp nhìn {gv}.', { gv: politeName({ gender: 'nu', fullName: 'Nguyễn Thị Hoa' }) })).toBe('Cô Hoa tới rồi. Cô Hoa cười, cả lớp nhìn cô Hoa.');
  });
  it('sau giờ tan học, nhóm chiều còn ở lại sinh hoạt rồi mới về', () => {
    const s = { ...playUntil(school, '2026-10-07'), clubs: ['van_nghe', 'doi_ban'] as SchoolState['clubs'] }, actors = new ActorSystem();
    actors.sync(s, 1000); actors.step(0.05, s);
    const at = (minute: number) => { for (let t = 0; t < 60; t += 0.05) { actors.sync(s, minute); actors.step(0.05, s); } return actors.actors.filter((a) => a.kind === 'student' && a.zone !== 'away').map((a) => a.personId); };
    const stay = at(1010).filter((id) => actors.actors.find((a) => a.personId === id)?.task === null && !actors.games.some((g) => g.players.includes(id)));
    expect(stay.length).toBeGreaterThan(3);
    const members = new Set([...clubMembers(s, 'van_nghe'), ...clubMembers(s, 'doi_ban')].map((x) => x.id));
    expect(stay.every((id) => members.has(id))).toBe(true);
    expect(at(1060)).toHaveLength(0);
  });
  it('hội bạn thân ba đến bốn em; tình cảm chỉ đi từng bậc', () => {
    const s = playUntil(school, '2027-04-01');
    for (const g of friendGroups(s.students)) { expect(g.members.length).toBeGreaterThanOrEqual(3); expect(g.members.length).toBeLessThanOrEqual(4); }
    const [a, b] = s.students, base = { ...s, romances: [] };
    expect(affinityBetween(a!, b!)).toBeGreaterThanOrEqual(0);
    const one = shiftRomance(base, a!.id, b!.id, 1);
    expect(one.romances[0]?.stage).toBe(1);
    expect(shiftRomance(one, b!.id, a!.id, 1).romances[0]?.stage).toBe(2);
    expect(shiftRomance(one, a!.id, b!.id, -1).romances).toHaveLength(0);
  });
});
