import { describe, expect, it } from 'vitest';
import { ActorSystem, type Actor } from '../src/engine/actors';
import { gateLoad, lateToday } from '../src/engine/gates';
import { isAbsent } from '../src/engine/learning';
import { ownVehicleOf } from '../src/engine/traffic';
import { WORLD, SHED_DOOR, shedDoorX, roomRect, parkingSpot } from '../src/engine/worldLayout';
import type { ClassId, Room, SchoolState } from '../src/types';
import { makeSchool } from './helpers';

const small: SchoolState = { ...makeSchool(), date: '2026-09-09' };
/** Trường mười tầng, mỗi tầng một lớp chép từ lớp 10A1, dùng chung một cầu thang. */
const tall: SchoolState = (() => {
  const model = small.rooms.find((r) => r.type === 'phong_hoc') as Room, seats = small.seating[model.classId as ClassId] ?? [];
  const copies = Array.from({ length: 8 }, (_, i) => ({ n: i + 2, classId: `10A${i + 2}` as ClassId }));
  return {
    ...small,
    grounds: { ...small.grounds, floors: 11 },
    rooms: [...small.rooms, ...copies.map(({ n, classId }) => ({ ...model, id: `lop_${n}`, slot: `t${n + 2}-1`, classId }))],
    students: [...small.students, ...copies.flatMap(({ n, classId }) => small.students.map((s) => ({ ...s, id: `${s.id}_${n}`, classId })))],
    seating: { ...small.seating, ...Object.fromEntries(copies.map(({ n, classId }) => [classId, seats.map((id) => (id ? `${id}_${n}` : id))])) },
  };
})();
const play = (s: SchoolState, from: number, to: number, look: (scene: ActorSystem) => void, scene = new ActorSystem()): ActorSystem => {
  for (let t = 0; t < (to - from) * 20; t++) { scene.sync(s, from + t / 20); scene.step(0.05, s); if (t % 5 === 0) look(scene); }
  return scene;
};
/** Đang bước trên vế thang, tức là đã cao hơn mặt sàn một quãng. */
const climbing = (a: Actor): boolean => a.zone === 'hall:1' && a.route.length > 0 && a.x > WORLD.corridorX + 125 && a.x < WORLD.corridorX + 195 && a.y < WORLD.baseY - 50 && a.y > WORLD.baseY - 152;

describe('đi lại trong trường', () => {
  it('trường đông: trên một vế thang không ai chồng lên ai, mọi người vẫn vào lớp kịp tiết 1', () => {
    let most = 0;
    const scene = play(tall, 375, 445, ({ actors }) => {
      const on = actors.filter(climbing);
      most = Math.max(most, on.length);
      for (const a of on) for (const b of on) if (a.personId < b.personId) expect(Math.hypot(a.x - b.x, a.y - b.y), `${a.personId} và ${b.personId}`).toBeGreaterThan(8);
    });
    expect(tall.students.length).toBeGreaterThan(120);
    expect(most).toBeGreaterThan(2);
    expect(most).toBeLessThanOrEqual(8);
    const here = tall.students.filter((s) => !isAbsent(tall, s)).length;
    expect(scene.actors.filter((a) => a.kind === 'student' && a.zone.startsWith('room:') && a.route.length === 0).length).toBe(here);
  }, 30_000);
  it('trường đông: đúng giờ vào tiết 1 và tiết 3 không còn em nào ở ngoài cầu thang, trừ em đi muộn', () => {
    const late = new Set(tall.students.filter((s) => lateToday(tall, gateLoad(tall).jam, s)).map((s) => s.id));
    const out = (scene: ActorSystem) => scene.actors.filter((a) => a.kind === 'student' && !late.has(a.personId) && a.route.length > 0 && !a.zone.startsWith('room:')).length;
    const scene = play(tall, 375, 435, () => undefined);
    expect(out(scene)).toBe(0);
    expect(out(play(tall, 435, 553, () => undefined, scene))).toBeLessThanOrEqual(tall.students.length * 0.08);
    // Đo trên chín ngày khác nhau: em cuối cùng ngồi vào chỗ trong khoảng 9:14 đến 9:18, tùy hôm ấy ai đứng xa cầu thang.
    expect(out(play(tall, 553, 558, () => undefined, scene))).toBe(0);
  }, 30_000);
  it('hết giờ ra chơi không còn ai kẹt lại ở cầu thang', () => {
    const scene = play(tall, 526, 580, () => undefined);
    expect(scene.actors.filter((a) => a.route.length > 0).length).toBe(0);
  }, 30_000);
  it('xe đi qua cổng trường, chéo sân rồi vào và ra bằng cửa sau nhà gửi xe', () => {
    const sheds = new Map(small.rooms.filter((r) => r.type.startsWith('lan_xe')).map((r) => [`room:${r.id}` as string, r] as const)), staff = new Set(small.teachers.map((t) => t.id)), rode = new Set<string>(), gated = new Set<string>();
    const look = ({ actors }: ActorSystem): void => {
      for (const a of actors) if (a.vehicle) {
        if (a.zone === 'away') continue;
        if (a.zone === 'walk' || a.zone === 'yard') {
          // Ngoài cổng thì chạy dưới lòng đường, vào sân thì phải lọt đúng khoảng cửa.
          if (a.y > 686 && a.y < 730) { expect(a.x).toBeGreaterThan(170); expect(a.x).toBeLessThan(330); gated.add(a.personId); }
          continue;
        }
        const shed = sheds.get(a.zone) as Room, rect = roomRect(shed);
        expect(shed.type).toBe(staff.has(a.personId) ? 'lan_xe_gv' : 'lan_xe');
        rode.add(a.personId);
        if (a.y > rect.y + SHED_DOOR.sill && !(a.route[0]?.act)) expect(a.x).toBeGreaterThan(rect.x);
      }
    };
    const owners = [...small.students, ...small.teachers].filter((p) => ownVehicleOf(p) !== null && !(p.kind === 'student' && isAbsent(small, p)));
    const scene = play(small, 375, 440, look);
    expect(rode.size).toBe(owners.length);
    expect(scene.parked.size).toBe(owners.length);
    expect(gated.size).toBe(owners.length);
    rode.clear(); gated.clear();
    play(small, 1000, 1100, look, play(small, 940, 1000, () => undefined, scene));
    expect(rode.size).toBe(owners.length);
    expect(gated.size).toBe(owners.length);
    expect(scene.parked.size).toBe(0);
    expect(scene.actors.every((a) => a.zone === 'away' && a.vehicle === null)).toBe(true);
  }, 30_000);
  it('chỗ dựng xe chừa lối dắt từ cửa sau xuống', () => {
    for (const total of [1, 12, 60, 160]) for (const width of [256, 384]) for (let i = 0; i < total; i++) expect(Math.abs(parkingSpot(i, total, width).x - shedDoorX(width))).toBeGreaterThan(24);
  });
});
