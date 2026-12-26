import { describe, expect, it } from 'vitest';
import { ActorSystem } from '../src/engine/actors';
import { ceremonyIndoors } from '../src/engine/flagCeremony';
import { lineUp, signBearer } from '../src/engine/lineup';
import { FLOOR_STRIDE, WALKWAY, hallLine, floorBaseline } from '../src/engine/worldLayout';
import type { ClassId, SchoolState } from '../src/types';
import { addDays } from '../src/utils/date';
import { makeSchool } from './helpers';

const base = makeSchool();
const monday = Array.from({ length: 12 }, (_, i) => addDays('2026-10-05', i * 7)).find((date) => !ceremonyIndoors({ ...base, date }))!;
const run = (scene: ActorSystem, s: SchoolState, minute: number, seconds: number): void => { scene.sync(s, minute); for (let i = 0; i < seconds * 20; i++) scene.step(0.05, s); };

describe('sinh hoạt dưới sân theo lớp', () => {
  it('mỗi lớp một khối, lớp trưởng đứng đầu cầm biển, không ai trùng chỗ', () => {
    const lists = Array.from({ length: 9 }, (_, c) => [`10A${c + 1}` as ClassId, base.students.slice(0, 18).map((s) => ({ ...s, id: `${c}-${s.id}` }))] as const);
    const state = { officers: { '10A1': { lop_truong: lists[0]![1][5]!.id } } };
    for (const front of ['tren', 'duoi'] as const) {
      const spots = lineUp(state, lists, { x: 30, y: 506, w: 500, gapX: 23, gapY: 23, depth: 6, front });
      expect(spots).toHaveLength(162); expect(new Set(spots.map((s) => `${s.x}|${s.y}`)).size).toBe(162);
      expect(spots.filter((s) => s.sign).map((s) => s.sign)).toEqual(lists.map(([id]) => id)); expect(spots.find((s) => s.sign === '10A1')!.id).toBe(lists[0]![1][5]!.id);
      for (const [c] of lists.entries()) { const mine = spots.filter((s) => s.id.startsWith(`${c}-`)), head = mine.find((s) => s.sign)!; expect(mine.every((s) => s === head || (front === 'tren' ? s.y > head.y : s.y < head.y))).toBe(true); }
    }
    expect(signBearer({ officers: {} }, '10A1', lists[0]![1])).toBe(lists[0]![1][0]);
  });
  it('chào cờ: đứng khi kéo cờ, ngồi ghế nhựa nghe tổng kết, hết giờ mang ghế và biển lên lớp cất', () => {
    const s = { ...base, date: monday }, scene = new ActorSystem(), pupils = () => scene.actors.filter((a) => a.kind === 'student' && a.destination?.zone !== 'away');
    scene.sync(s, 437); expect(pupils().every((a) => a.stool && a.pose === 'back')).toBe(true); expect(pupils().filter((a) => a.sign)).toHaveLength(1);
    run(scene, s, 460, 1); expect(pupils().every((a) => a.stool && a.destination!.pose === 'sit_back')).toBe(true);
    run(scene, s, 482, 2); expect(pupils().filter((a) => a.stool && a.route.length > 0).length).toBeGreaterThan(5);
    run(scene, s, 486, 60); expect(pupils().every((a) => !a.stool && a.sign === null)).toBe(true);
    // Trong tiết thỉnh thoảng có một em xin ra ngoài.
    expect(pupils().filter((a) => a.route.length > 0).length).toBeLessThanOrEqual(1);
  });
  it('ra sân học thể dục, quốc phòng thì để biển lại cửa lớp', () => {
    let outside = 0;
    for (const date of ['2026-10-06', '2026-10-07', '2026-10-08', '2026-10-09']) for (let minute = 425; minute < 1000; minute += 45) {
      const scene = new ActorSystem(); scene.sync({ ...base, date }, minute);
      const yard = scene.actors.filter((a) => a.costume === 'the_duc' || a.costume === 'quoc_phong'); outside += yard.length; expect(scene.actors.some((a) => a.sign)).toBe(false);
    }
    expect(outside).toBeGreaterThan(0);
  });
  it('hành lang rộng: người đi trước phòng, tản ra nhiều lối, không dẫm lên cảnh phòng', () => {
    expect(FLOOR_STRIDE).toBeGreaterThan(200); for (const f of [2, 3, 9]) { expect(hallLine(f)).toBeGreaterThan(floorBaseline(f) + 10); expect(hallLine(f)).toBeLessThan(floorBaseline(f) + WALKWAY); }
    const s = { ...base, date: monday }, scene = new ActorSystem(), lanes = new Set<number>();
    scene.sync(s, 460); scene.sync(s, 484);
    for (let i = 0; i < 900; i++) { scene.step(0.05, s); for (const a of scene.actors) if (a.zone === 'hall:2' && a.route.length > 0 && a.y > floorBaseline(2)) lanes.add(Math.round(a.y)); }
    expect(lanes.size).toBeGreaterThan(4);
  });
});
