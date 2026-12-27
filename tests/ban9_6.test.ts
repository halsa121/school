import { describe, expect, it } from 'vitest';
import { GAME_CONFIG } from '../src/config/gameConfig';
import { STORMS_LIST } from '../src/data/summit';
import { getEvent, resolveEvent } from '../src/engine/eventsEngine';
import { jubileeMorning, jubileeToday, nextJubilee } from '../src/engine/jubilee';
import { bookLesson, bookPower, heirPower } from '../src/engine/mentorCore';
import { bookProblem, heirsFor, honourTeacher, isHonoured, pairPause, pairShare, pairUp, pillars, staffLegacyMorning, startBook } from '../src/engine/mentoring';
import { newRng } from '../src/engine/rng';
import { removeTeacher, suspendTeacher } from '../src/engine/staff';
import { parseSave, serialize } from '../src/engine/storage';
import { answerStorm, hidePenalty, stormChance, stormEvent, stormWeek } from '../src/engine/storm';
import type { Room, SchoolState, Teacher } from '../src/types';
import { addDays } from '../src/utils/date';
import { bigSchool } from './helpers';

const L = GAME_CONFIG.summit.legacy, W = GAME_CONFIG.summit.storm;
const hall = (type: Room['type'], n: number): Room => ({ id: `phong-9${n}`, type, level: 6, slot: `t9-${n}`, classId: null, builtOn: '2026-09-01' });
/** Trường có một thầy cô trụ cột sắp nghỉ và một người trẻ cùng tổ. */
function base(date = '2030-10-14', level = 19): SchoolState {
  const s = bigSchool(level, 12), [a, b, ...rest] = s.teachers as [Teacher, Teacher, ...Teacher[]];
  const old: Teacher = { ...a, gender: 'nu', birthDate: '1972-03-03', subjectGroup: 'toan', contract: { kind: 'co_huu', until: null }, joinedOn: '2020-09-01', stats: { ...a.stats, chuyenMon: 94, haiLong: 60 } };
  const young: Teacher = { ...b, birthDate: '2002-03-03', subjectGroup: 'toan', contract: { kind: 'co_huu', until: null }, stats: { ...b.stats, chuyenMon: 70 } };
  return { ...s, date, reputation: 80, rooms: [...s.rooms, hall('thu_vien', 3)], teachers: [old, young, ...rest.map((t) => ({ ...t, birthDate: '1990-01-01', stats: { ...t.stats, chuyenMon: Math.min(80, t.stats.chuyenMon) } }))] };
}
const teach = (s: SchoolState, days: number): SchoolState => { let x = s; for (let i = 0; i < days; i++) x = staffLegacyMorning(x, true, false).state; return x; };
const pick = (s: SchoolState, id: string): SchoolState => resolveEvent(s, getEvent(s.eventQueue[0]!.eventId).choices.find((c) => c.id === id)!, newRng(s, 3)).state;

describe('Bản 5 đợt 6: truyền nghề, tài liệu, săn chất xám, dư luận, Đại lễ', () => {
  it('truyền nghề: đúng tuổi, cùng tổ, tạm nghỉ thì giữ tiến độ, xong thì nối nghề', () => {
    const s = base(), [mentor] = pillars(s), heir = heirsFor(s, mentor!)[0]!;
    expect(mentor?.stats.chuyenMon).toBe(94);
    expect(pillars({ ...s, date: '2025-10-14' })).toHaveLength(0);
    const on = pairUp(s, mentor!.id, heir.id).state, half = teach(on, 60);
    expect(pairShare(half.summit.mentoring[0]!)).toBeCloseTo(60 / L.mentor.days);
    const ill = suspendTeacher(half, heir.id, 30, true), later = teach(ill, 20);
    expect(pairPause(ill, ill.summit.mentoring[0]!)).toContain('tạm nghỉ');
    expect(later.summit.mentoring[0]!.days).toBe(60);
    const done = teach(half, L.mentor.days);
    expect(done.summit.mentoring[0]!.done).toBeDefined();
    expect(done.teachers.find((t) => t.id === heir.id)!.stats.chuyenMon).toBeGreaterThan(80);
    expect(heirPower(done, heir.id)).toBeGreaterThan(1);
    expect(staffLegacyMorning(removeTeacher(half, mentor!.id, 'cho_thoi_viec'), true, false).state.summit.mentoring).toHaveLength(0);
    expect(staffLegacyMorning(removeTeacher(teach(on, 150), mentor!.id, 'cho_thoi_viec'), true, false).state.summit.mentoring[0]!.done).toBeDefined();
  });

  it('bộ tài liệu viết một học kỳ, còn mãi khi tác giả nghỉ, đổi người viết tiếp không mất công', () => {
    const s = base(), started = startBook(s, 'toan').state, half = teach(started, 40), author = half.summit.books[0]!.authorId;
    expect(bookPower(half, 'toan')).toBe(1);
    const alone = removeTeacher(half, author, 'nghi_viec');
    expect(teach(alone, 10).summit.books[0]!.days).toBe(40);
    const other = { ...alone, teachers: alone.teachers.map((t, i) => (i === 0 ? { ...t, subjectGroup: 'toan' as const, contract: { kind: 'co_huu' as const, until: null }, stats: { ...t.stats, chuyenMon: 90 } } : t)) };
    expect(bookProblem(other, 'toan')).toBeNull();
    expect(startBook(other, 'toan').state.summit.books[0]!.days).toBe(40);
    const done = removeTeacher(teach(half, 60), author, 'cho_thoi_viec');
    expect(bookPower(done, 'toan')).toBeGreaterThan(1.03);
    expect(bookPower(done, 'toan')).toBeLessThan(1.1);
    expect(bookLesson(done, 'toan')).toBeGreaterThan(0);
    expect(bookPower(done, 'van')).toBe(1);
  });

  it('săn chất xám có thời gian chờ; danh hiệu và Hài lòng cao giữ được người', () => {
    let s = base(), asked: SchoolState | null = null;
    for (let i = 0; i < 80 && !asked; i++) { s = { ...s, date: addDays(s.date, 7) }; const r = staffLegacyMorning(s, true, true).state; if (r.summit.poachedOn) asked = r; }
    expect(asked).not.toBeNull();
    const target = asked!.eventQueue[0]!.teacherIds[0]!, at = (x: SchoolState) => x.teachers.find((t) => t.id === target)!;
    expect(at(asked!).leaving).not.toBeNull();
    expect(staffLegacyMorning({ ...asked!, date: addDays(asked!.date, 7) }, true, true).state.eventQueue).toHaveLength(asked!.eventQueue.length);
    const kept = pick(asked!, 'danh_hieu');
    expect(at(kept).leaving).toBeNull();
    expect(isHonoured(kept, target)).toBe(true);
    expect(at(pick(asked!, 'tang_luong')).monthlySalary).toBeGreaterThan(at(asked!).monthlySalary);
    expect(at(pick(asked!, 'de_di')).leaving).not.toBeNull();
    const loved = { ...asked!, teachers: asked!.teachers.map((t) => ({ ...t, stats: { ...t.stats, haiLong: 100 } })) }, hated = { ...asked!, teachers: asked!.teachers.map((t) => ({ ...t, stats: { ...t.stats, haiLong: 0 } })) };
    expect(at(pick(hated, 'tin_tuong')).leaving).not.toBeNull();
    expect([null, at(asked!).leaving]).toContainEqual(at(pick(loved, 'tin_tuong')).leaving);
    expect(honourTeacher(base(), base().teachers[0]!.id).ok).toBe(true);
  });

  it('bốn chuyện dư luận chỉ nổ ra khi có cớ, nói thật thì sửa tận gốc, giấu thì có thể vỡ lở', () => {
    const s = base(), j = s.summit.juniors, open: SchoolState = { ...s, streams: { '10A1': 'c_toan' }, summit: { ...s.summit, chuyen: { ...s.summit.chuyen, strain: Object.fromEntries(s.students.map((x) => [x.id, 95])) }, juniors: { ...j, fee: 'cao', blocks: [{ grade: 6, pupils: 60, order: 60, quality: 60, stars: [] }], incident: { on: s.date, kind: 'an_trua', count: 1 }, lunch: { on: true, meal: 'tiet_kiem', checks: 0 }, routes: [{ id: 'tuyen-1', name: 'A', seats: 16, minder: false }] } } };
    expect(STORMS_LIST.filter((id) => stormChance(s, id) > 0)).toEqual([]);
    expect(stormChance({ ...open, date: '2031-06-10' }, 'chay_suat')).toBeGreaterThan(0);
    for (const id of ['ep_hoc', 'hoc_phi', 'an_toan'] as const) expect(stormChance(open, id)).toBeGreaterThan(0);
    const calm = answerStorm(open, stormEvent('an_toan'), 'minh_bach').summit.juniors;
    expect([calm.lunch.checks, calm.routes[0]!.minder]).toEqual([2, true]);
    expect(answerStorm(open, stormEvent('hoc_phi'), 'minh_bach').summit.juniors.fee).toBe('vua');
    expect(Math.max(...Object.values(answerStorm(open, stormEvent('ep_hoc'), 'minh_bach').summit.chuyen.strain))).toBeLessThan(95);
    const hid = answerStorm(open, stormEvent('ep_hoc'), 'che_giau');
    expect(hidePenalty(hid)).toBe(W.hide.mark);
    let x = hid, blown = 0;
    for (let i = 0; i < W.hide.weeks && blown === 0; i++) { x = { ...stormWeek({ ...x, date: addDays(x.date, 7), eventQueue: [] }).state }; blown = x.summit.storms.filter((e) => e.blown).length; }
    expect(blown).toBe(1);
    expect(x.reputation).toBeLessThan(hid.reputation - 4);
    expect(hidePenalty(x)).toBe(W.hide.blown);
    expect(hidePenalty({ ...x, date: addDays(x.date, 365 * 4) })).toBe(0);
    expect(x.confessions.some((c) => c.templateId === 'v5d_vo_lo')).toBe(true);
  });

  it('chuyện dư luận không dồn dập khi tua nhanh nhiều năm', () => {
    const s = base(), j = s.summit.juniors;
    let x: SchoolState = { ...s, streams: { '10A1': 'c_toan' }, summit: { ...s.summit, juniors: { ...j, fee: 'cao', blocks: [{ grade: 6, pupils: 60, order: 60, quality: 60, stars: [] }] } } }, count = 0;
    for (let week = 0; week < 52 * 6; week++) { x = stormWeek({ ...x, date: addDays(x.date, 7) }).state; const e = x.eventQueue.find((q) => q.eventId.startsWith('bao_')); if (e) { count++; x = { ...answerStorm(x, e.eventId, 'minh_bach'), eventQueue: [], summit: { ...answerStorm(x, e.eventId, 'minh_bach').summit, juniors: x.summit.juniors } }; } }
    expect(count).toBeGreaterThan(2);
    expect(count).toBeLessThanOrEqual(12);
  });

  it('Đại lễ đúng mốc 5 năm, hỏi trước, quyên góp và để lại kỷ vật', () => {
    const s = base('2031-08-20'), asked = jubileeMorning(s).state;
    expect(asked.eventQueue[0]!.eventId).toBe('chuan_bi_dai_le');
    const plan = pick(asked, 'lon');
    expect(plan.summit.jubileePlan).toBe('lon');
    const day = { ...plan, date: '2031-09-05', teachers: plan.teachers.map((t) => ({ ...t, stats: { ...t.stats, haiLong: 50 } })) };
    expect(jubileeToday(day)).toBe(true);
    expect(jubileeToday({ ...day, date: '2032-09-05' })).toBe(false);
    const yard = jubileeMorning(day).state, stage = jubileeMorning({ ...day, rooms: [...day.rooms, hall('nha_hat', 5)] }).state;
    expect([yard.summit.jubilees[0]!.venue, stage.summit.jubilees[0]!.venue]).toEqual(['san_truong', 'nha_hat']);
    expect(stage.reputation).toBeGreaterThan(yard.reputation);
    expect(yard.teachers[0]!.stats.haiLong).toBe(64);
    expect(yard.confessions.filter((c) => c.templateId === 'v5l_dai_le').length).toBe(2);
    expect(jubileeMorning(yard).state).toBe(yard);
    expect(nextJubilee('2031-09-06')).toEqual({ age: 10, year: 2036 });
    const back = parseSave(serialize(stage));
    expect(back.ok && back.data.school.summit).toEqual(stage.summit);
  });
});
