import { describe, expect, it } from 'vitest';
import { roomEffect, getRoomSign, getRoomTitle, toiletSeats } from '../src/data/rooms';
import { toiletKinds } from '../src/data/toilets';
import { ActorSystem, type Actor } from '../src/engine/actors';
import { toiletShortage } from '../src/engine/eventsEngine';
import { teacherComfort, teacherNeedsOf } from '../src/engine/needs';
import { parseSave, serialize } from '../src/engine/storage';
import { bellsOf } from '../src/engine/bells';
import { dayKindFor } from '../src/engine/timetable';
import { weatherToday } from '../src/engine/weather';
import { addDays } from '../src/utils/date';
import type { Room, SchoolState } from '../src/types';
import { makeSchool } from './helpers';

const base = makeSchool();
const canteen: Room = { id: 'phong-90', type: 'can_tin', level: 3, slot: 't2-5', classId: null, builtOn: base.date };
const kindIn = (s: SchoolState, a: Actor) => toiletKinds(s.rooms).get(a.zone.slice(5));
/** Một ngày học khô ráo có buổi chiều. */
const day = (() => { for (let i = 20; i < 90; i++) { const s = { ...base, date: addDays(base.date, i), dayOpened: true }; if (dayKindFor(s, s.date) === 'school' && weatherToday(s).rain === null && bellsOf(s).afternoon.length > 0) return s; } throw new Error('không có ngày nào'); })();
/** Cho cảnh chạy từ phút này tới phút kia, mỗi bước một phần tư giây. */
function watch(s: SchoolState, from: number, to: number, see: (a: Actor, minute: number) => void): void {
  const scene = new ActorSystem();
  for (let m = from; m < to; m += 0.25) { scene.sync(s, m); for (let i = 0; i < 5; i++) scene.step(0.05, s); for (const a of scene.actors) see(a, m); }
}

describe('nhà vệ sinh chia sẵn lúc mở trường', () => {
  it('có đủ phòng cho học sinh nam, học sinh nữ, thầy và cô, phòng nào ghi rõ phòng ấy', () => {
    const wc = base.rooms.filter((r) => r.type === 'nha_ve_sinh'), kinds = toiletKinds(base.rooms);
    expect(wc.map((r) => kinds.get(r.id))).toEqual(['hs_nam', 'hs_nu', 'gv_nam', 'gv_nu']);
    expect(wc.map((r) => getRoomTitle(r, base.rooms))).toEqual(['Nhà vệ sinh học sinh nam', 'Nhà vệ sinh học sinh nữ', 'Nhà vệ sinh giáo viên nam', 'Nhà vệ sinh giáo viên nữ']);
    expect(new Set(wc.map((r) => getRoomSign(r, kinds.get(r.id)))).size).toBe(4);
    expect(new Set(base.rooms.map((r) => r.slot)).size).toBe(base.rooms.length);
    expect(roomEffect(wc[0]!, base.rooms, 1)).toContain('học sinh'); expect(roomEffect(wc[2]!, base.rooms, 1)).toContain('thầy cô');
  });
  it('phòng của thầy cô không tính vào chỗ cho học sinh', () => {
    const seats = toiletSeats(base.rooms); expect(seats).toEqual({ students: 50, nam: 6, nu: 6 });
    const many = { ...base, students: Array.from({ length: 80 }, (_, i) => ({ ...base.students[0]!, id: `em${i}` })) };
    expect(toiletShortage(base)).toBe(0); expect(toiletShortage(many)).toBeCloseTo(30 / 80, 5);
  });
  it('bản lưu cũ chỉ có một nhà vệ sinh vẫn mở được và giữ nguyên phòng', () => {
    const old = { ...base, rooms: base.rooms.filter((r) => r.type !== 'nha_ve_sinh' || r.slot === 't2-3') }, back = parseSave(serialize(old));
    expect(back.ok && back.data.school.rooms.map((r) => r.slot)).toEqual(old.rooms.map((r) => r.slot));
    expect([...toiletKinds(old.rooms).values()]).toEqual(['hs_chung']); expect(getRoomTitle(old.rooms.find((r) => r.type === 'nha_ve_sinh')!, old.rooms)).toBe('Nhà vệ sinh');
  });
});

describe('thầy cô cũng ăn uống, đi vệ sinh, nghỉ ngơi', () => {
  it('đủ phòng riêng, có căn tin, ít tiết thì các nhu cầu cao hơn và hồi sức nhanh hơn', () => {
    const t = base.teachers[0]!, now = teacherNeedsOf(base, t), shared = { ...base, rooms: base.rooms.filter((r) => r.type !== 'nha_ve_sinh' || r.slot === 't3-3') };
    for (const v of Object.values(now)) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(100); }
    expect(teacherNeedsOf(shared, t).ve_sinh).toBeLessThan(now.ve_sinh);
    expect(teacherNeedsOf({ ...base, rooms: [...base.rooms, canteen] }, t).an).toBeGreaterThan(now.an);
    const easy = teacherComfort(base, t, 10), hard = teacherComfort(base, t, 32), worse = teacherComfort({ ...shared, date: base.date }, t, 32);
    expect(easy.recover).toBeGreaterThan(hard.recover); expect(easy.mood).toBeGreaterThan(hard.mood); expect(worse.mood).toBeLessThan(hard.mood);
  });
  it('trên cảnh: thầy cô chỉ vào phòng của mình, học sinh không vào phòng thầy cô', () => {
    const { recess, morning } = bellsOf(day), used = new Map<string, Set<string>>(), who = new Map([...day.students, ...day.teachers].map((p) => [p.id, p]));
    for (let i = 0; i < 14; i++) { const s = { ...day, date: addDays(day.date, i) }; if (dayKindFor(s, s.date) !== 'school') continue; watch(s, morning[0]![0] + 8, recess[1], (a) => { const kind = a.using?.includes('buong') && kindIn(s, a); if (kind) { const p = who.get(a.personId)!, me = `${p.kind === 'teacher' ? 'gv' : 'hs'}_${p.gender}`; used.set(me, (used.get(me) ?? new Set()).add(kind)); } }); }
    expect([...used.keys()].some((k) => k.startsWith('gv'))).toBe(true); expect([...used.keys()].some((k) => k.startsWith('hs'))).toBe(true);
    for (const [me, kinds] of used) expect([...kinds], me).toEqual([me]);
  });
  it('nghỉ trưa: người ăn cơm hộp, người xuống căn tin, ăn xong thì chợp mắt rồi dậy trước giờ dạy', () => {
    const { noon, afternoon } = bellsOf(day), start = afternoon[0]![0], seen = { an_com: 0, nghi_trua: 0, can_tin: 0 }, late: string[] = [], teacher = (a: Actor) => a.kind === 'teacher';
    for (const rooms of [day.rooms, [...day.rooms, canteen]]) watch({ ...day, rooms }, noon - 6, start - 1, (a, m) => {
      if (!teacher(a)) return;
      if (a.task === 'an_com' && a.route.length === 0) { seen.an_com++; expect(m).toBeLessThan(noon + (start - noon) * 0.45 + 1); }
      if (a.task === 'nghi_trua' && a.route.length === 0) { seen.nghi_trua++; if (m > start - 13) late.push(a.personId); }
      if (a.dining && a.zone === `room:${canteen.id}`) seen.can_tin++;
    });
    expect(Math.min(...Object.values(seen)), JSON.stringify(seen)).toBeGreaterThan(0); expect(late).toEqual([]);
  });
});
