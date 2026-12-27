import { describe, expect, it } from 'vitest';
import { EVENTS, FOLLOW_UP_EVENTS } from '../src/data/events';
import { SCORED_SUBJECTS, scoredIndex, getSubject } from '../src/data/subjects';
import { dutyPair } from '../src/engine/activities';
import { ActorSystem } from '../src/engine/actors';
import { bellsOf } from '../src/engine/bells';
import { roomClassProblem, setRoomClass } from '../src/engine/building';
import { paperTaken } from '../src/engine/consequences';
import { advanceTime, todayKind } from '../src/engine/dayEngine';
import { describeEffects, enqueueEvent, fillEventText, getEvent, resolveEvent, rollRandomEvent } from '../src/engine/eventsEngine';
import { bestRoom, isAbsent, runPeriod } from '../src/engine/learning';
import { lasts } from '../src/engine/lasting';
import { newRng } from '../src/engine/rng';
import { parseSave, serialize } from '../src/engine/storage';
import { phaseAt } from '../src/engine/timetable';
import type { SchoolState } from '../src/types';
import { addDays } from '../src/utils/date';
import { fullDays, makeSchool, playUntil } from './helpers';

const base = playUntil(fullDays(makeSchool()), '2026-12-14');
const pick = (s: SchoolState, eventId: string, choiceId: string, students = 1, teachers = 0): SchoolState => {
  const q = enqueueEvent({ ...s, eventQueue: [] }, { eventId, studentIds: s.students.slice(0, students).map((x) => x.id), teacherIds: s.teachers.slice(0, teachers).map((t) => t.id) });
  const choice = getEvent(eventId).choices.find((c) => c.id === choiceId); if (!choice) throw new Error(`${eventId} ${choiceId}`);
  return resolveEvent(q, choice, newRng(q, 3)).state;
};
const exam: SchoolState = (() => { let s: SchoolState = { ...base, date: '2026-12-18', dayOpened: true, minuteOfDay: 400 }; const to = bellsOf(s).morning[0]![1] + 3; while (s.minuteOfDay < to) s = s.eventQueue.length > 0 ? { ...s, eventQueue: [] } : advanceTime(s, to - s.minuteOfDay).state; return { ...s, eventQueue: [] }; })();

describe('chọn gì thì có kết quả thật', () => {
  it('hủy bài là sổ điểm về 0; thi lại, gỡ điểm cũng đổi đúng ô ấy; em khác giữ nguyên', () => {
    const cell = paperTaken(exam)!, at = (s: SchoolState, i = 0) => s.students[i]!.books[0].marks[cell.subject]![3];
    expect(SCORED_SUBJECTS[cell.subject]).toBe('van'); expect(at(exam)).not.toBeNull();
    const zero = pick(exam, 'quay_cop_giua_ky', 'huy_bai', 1, 1); expect(at(zero)).toBe(0); expect(at(zero, 1)).toBe(at(exam, 1));
    expect(zero.eventLog[0]!.outcome).toMatch(/Điểm thi cuối kỳ môn Ngữ văn: .* thành 0,0\./); expect(zero.students[0]!.discipline?.at(-1)?.text).toMatch(/phao/);
    expect(fillEventText(exam, { eventId: 'quay_cop_giua_ky', studentIds: [exam.students[0]!.id], teacherIds: [] }, getEvent('quay_cop_giua_ky').description)).toContain('môn Ngữ văn');
    expect(at(pick(exam, 'quay_cop_giua_ky', 'bo_qua', 1, 1))).toBe(at(exam)); expect(at(pick(exam, 'quay_cop_giua_ky', 'thi_lai', 1, 1))).toBeGreaterThan(0);
    const again = pick(zero, 'phu_huynh_khieu_nai', 'cho_go_diem'); expect(at(again)).toBeGreaterThan(0); expect(at(again)).toBeLessThanOrEqual(6); expect(at(pick(zero, 'phu_huynh_khieu_nai', 'giu_quyet_dinh'))).toBe(0);
    const lights = pick(exam, 'mat_dien_kiem_tra', 'cong_gio', 0); expect(lights.students.every((_, i) => at(lights, i) === Math.min(10, Math.round((at(exam, i)! + 0.2) * 10) / 10))).toBe(true);
    const lap = parseSave(serialize(zero)); expect(lap.ok && at(lap.data.school)).toBe(0);
  });
  it('phao bài 15 phút, trả bài miệng, nâng điểm: con số trong lời kể đúng là con số trong sổ', () => {
    const lowest = (s: SchoolState, c: 0 | 1) => s.students[0]!.books[0].marks.map((m) => m[c]);
    expect(lowest(pick(base, 'vp_quay_cop', 'ha_bac', 1, 1), 1)).toContain(0); expect(pick(base, 'vp_quay_cop', 'nhac_nho', 1, 1).students[0]!.books).toEqual(base.students[0]!.books);
    for (const [event, id, mark, c] of [['doi_uu_ai', 'sua_diem', 8, 1], ['doi_uu_ai', 'giu_diem', 6, 1], ['so_tra_bai_mieng', 'nhu_moi_nguoi', 4, 0], ['tu_lam_bai', 'khen_truoc_lop', 7, 0]] as const) {
      const s = pick(base, event, id), was = lowest(base, c), now = lowest(s, c), moved = now.findIndex((v, i) => v !== was[i]);
      expect(moved === -1 ? was.includes(mark) : now[moved] === mark, `${event} ${id}`).toBe(true);
    }
  });
  it('mái tóc, chỗ ngồi, phiên trực, ngày nghỉ, người dạy thay đều thấy được trong trường', () => {
    const [a, b] = base.students, hair = (s: SchoolState) => s.students[0]!.appearance.hairColor;
    const dyed = enqueueEvent({ ...base, eventQueue: [] }, { eventId: 'nhuom_toc', studentIds: [a!.id], teacherIds: [] }); expect(hair(dyed)).toBe('hat_de');
    expect(hair(pick(base, 'nhuom_toc', 'nhuom_lai'))).toBe('den'); expect(hair(pick(base, 'nhuom_toc', 'hoi_ly_do'))).toBe('hat_de');
    const craze = enqueueEvent(pick(base, 'nhuom_toc', 'hoi_ly_do'), { eventId: 'phong_trao_nhuom_toc', studentIds: [a!.id], teacherIds: [] });
    expect(craze.students.filter((s) => ['do_ruou', 'xanh_reu'].includes(s.appearance.hairColor))).toHaveLength(2);
    const banned = resolveEvent(craze, getEvent('phong_trao_nhuom_toc').choices[1]!, newRng(craze, 3)).state; expect(banned.students.some((s) => s.dyed)).toBe(false);
    const seat = (s: SchoolState, id: string) => s.seating[a!.classId!]!.indexOf(id), apart = pick(base, 'hai_ban_cai_nhau', 'tach_cho', 2);
    expect(Math.abs(seat(apart, a!.id) - seat(apart, b!.id))).toBeGreaterThanOrEqual(Math.abs(seat(base, a!.id) - seat(base, b!.id))); expect(new Set(apart.seating[a!.classId!]).size).toBe(new Set(base.seating[a!.classId!]).size);
    const duty = pick(base, 'hai_ban_cai_nhau', 'truc_nhat_chung', 2); for (let d = 0; d <= 7; d++) expect(dutyPair({ ...duty, date: addDays(base.date, d) }, duty.students).map((s) => s.id).sort()).toEqual([a!.id, b!.id].sort());
    const rest = pick(base, 'nghi_hoc_vi_buon', 'cho_nghi').students[0]!; expect([0, 6, 7].map((d) => isAbsent({ ...base, date: addDays(base.date, d) }, { ...rest, id: 'x' }))).toEqual([true, true, false]);
    const ill = pick(base, 'giao_vien_kiet_suc', 'nghi_co_luong', 0, 1); expect(ill.teachers[0]!.suspended).toMatchObject({ ill: true, until: addDays(base.date, 3) }); expect(ill.teachers.length).toBe(base.teachers.length + 1);
  });
  it('cấm bóng, đóng Căn tin, về sớm, học ngoài sân, máy phát điện có hiệu lực đúng thời hạn', () => {
    const ban = pick(base, 'mat_trat_tu_ra_choi', 'cam_bong'); expect([30, 31].map((d) => lasts({ ...ban, date: addDays(base.date, d) }, 'cam_bong'))).toEqual([true, false]);
    const crowd = (s: SchoolState): SchoolState => ({ ...s, students: Array.from({ length: 5 }, (_, k) => s.students.map((x) => ({ ...x, id: `${x.id}-${k}`, friends: [] }))).flat() });
    const balls = (s: SchoolState) => Array.from({ length: 12 }, (_, i) => addDays('2026-10-05', i)).some((date) => { const scene = new ActorSystem(), day = { ...crowd(s), date }; scene.sync(day, bellsOf(day).recess[0] + 4); return scene.games.some((g) => g.kind === 'da_bong' || g.kind === 'bong_ro'); });
    expect(balls(base)).toBe(true); expect(balls({ ...ban, date: '2026-10-05' })).toBe(false);
    const fed = { ...base, rooms: [...base.rooms, { ...base.rooms[0]!, id: 'ct', type: 'can_tin' as const, level: 3 as const, slot: 't1-9', classId: null }] }, shut = pick(fed, 'thanh_tra_an_toan', 'tam_dong', 0); expect(bestRoom(fed, 'can_tin')).toBe(3); expect(bestRoom(shut, 'can_tin')).toBe(0); expect(bestRoom({ ...shut, date: addDays(shut.date, 8) }, 'can_tin')).toBe(3);
    const b = bellsOf(base), noon = { ...base, minuteOfDay: b.afternoon[1]![0] + 10 }, early = pick(noon, 'mat_dien_ca_chieu', 'cho_ve_som', 0, 1), leave = noon.minuteOfDay + 5;
    expect(bellsOf(early).leave).toBe(leave); expect(phaseAt(leave + 2, todayKind(early), bellsOf(early))).toBe('dismiss'); expect(bellsOf({ ...early, date: addDays(early.date, 1) }).leave).toBe(b.leave);
    const lesson = { ...base, minuteOfDay: b.afternoon[0]![0] + 10 }, out = pick(lesson, 'mat_dien_ca_chieu', 'hoc_ngoai_san', 0, 1), scene = new ActorSystem(); scene.sync(out, out.minuteOfDay); expect(scene.actors.filter((x) => x.kind === 'student' && x.zone === 'yard').length).toBeGreaterThan(3);
    const engine = pick(exam, 'mat_dien_kiem_tra', 'may_phat', 0); for (let i = 0; i < 300; i++) expect(rollRandomEvent({ ...engine, eventCooldowns: {}, eventLog: [], seed: i }, newRng({ ...engine, seed: i }, 9)).eventQueue[0]?.eventId).not.toBe('mat_dien_kiem_tra');
  });
  it('mỗi hệ quả đều nói rõ cho người chơi, không lộ mã', () => {
    for (const e of [...EVENTS, ...FOLLOW_UP_EVENTS]) for (const c of e.choices) for (const d of describeEffects(c.effects)) expect(d.text, e.id).toMatch(/^[\p{L}\d−+]/u);
  });
});

describe('phòng học', () => {
  it('điểm miệng nằm trong Sổ đầu bài, không báo ra ngoài', () => {
    let s: SchoolState = { ...playUntil(makeSchool(), '2026-09-14'), classBooks: {} }; const feed: string[] = [];
    for (let p = 0; p < 5; p++) { const r = runPeriod(s, p, 1); s = r.state; feed.push(...r.feed.map((f) => f.text)); }
    const lines = Object.values(s.classBooks).flatMap((w) => w!.flatMap((x) => x.lines)), oral = lines.flatMap((l) => (l.mieng ?? []).map((m) => ({ l, m })));
    expect(oral.length).toBeGreaterThan(0); expect(feed.join()).not.toMatch(/lên bảng/);
    for (const { l, m } of oral) expect(s.students.find((x) => x.id === m[0])!.books[0].marks[scoredIndex(l.mon)]![0]).toBe(m[1]);
  });
  it('trực nhật chia đều cho cả lớp, ai nghỉ thì bạn kế tiếp làm thay', () => {
    const mates = base.students, count = new Map<string, number>();
    for (let w = 0; w < 12; w++) for (let d = 0; d < 6; d++) for (const s of dutyPair({ date: addDays('2026-09-07', w * 7 + d) }, mates)) count.set(s.id, (count.get(s.id) ?? 0) + 1);
    expect(count.size).toBe(mates.length); expect(Math.max(...count.values()) - Math.min(...count.values())).toBeLessThanOrEqual(1);
    const [first, second] = dutyPair(base, mates); expect(dutyPair(base, mates, (s) => s !== first)[0]).toBe(second);
  });
  it('đổi phòng cho lớp khác thì hai lớp hoán chỗ; phòng thiếu ghế hay đang thi thì không đổi', () => {
    const room = base.rooms.find((r) => r.classId)!, two: SchoolState = { ...base, rooms: [...base.rooms, { ...room, id: 'p2', slot: 't2-4', classId: '10A2' }], students: [...base.students, ...base.students.map((s) => ({ ...s, id: `${s.id}b`, classId: '10A2' as const }))] };
    const r = setRoomClass(two, room.id, '10A2'); expect(r.ok).toBe(true); expect(r.state.rooms.find((x) => x.id === room.id)!.classId).toBe('10A2'); expect(r.state.rooms.find((x) => x.id === 'p2')!.classId).toBe('10A1');
    expect(roomClassProblem({ ...two, date: '2026-12-18' }, room.id, '10A2')).toMatch(/thi/);
    const crowd = { ...two, students: [...two.students, ...Array.from({ length: 80 }, (_, i) => ({ ...two.students[0]!, id: `z${i}`, classId: '10A2' as const }))] }; expect(roomClassProblem(crowd, room.id, '10A2')).toMatch(/chỗ/);
  });
  it('em nào cũng có môn giỏi nhất, học môn đó nhanh hơn; bản lưu cũ tự có', () => {
    for (const s of base.students) expect(getSubject(s.best!)).toBeDefined();
    const fresh = makeSchool(); for (const s of fresh.students) expect(s.mastery[scoredIndex(s.best!)]).toBe(Math.max(...s.mastery));
    const raw = JSON.parse(serialize(base)) as { school: { students: { best?: string }[] } }; raw.school.students.forEach((s) => delete s.best);
    const back = parseSave(JSON.stringify(raw)); if (!back.ok) throw new Error('hỏng bản lưu'); for (const s of back.data.school.students) expect(s.mastery[scoredIndex(s.best!)]).toBe(Math.max(...s.mastery));
  });
});
