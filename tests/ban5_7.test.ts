import { siteOf } from '../src/art/site';
import { describe, expect, it } from 'vitest';
import { FENCE_END, GATE_ORIGIN, paintGate } from '../src/art/scenery';
import { ActorSystem } from '../src/engine/actors';
import { bellsOf } from '../src/engine/bells';
import { isAbsent } from '../src/engine/learning';
import { NOTICE_BOARD, WALKWAY, WORLD, hallLine } from '../src/engine/worldLayout';
import { stallsAt } from '../src/engine/vendors';
import { isRaining, weatherToday } from '../src/engine/weather';
import { addDays } from '../src/utils/date';
import { fullDays, makeSchool } from './helpers';

const base = fullDays(makeSchool());

describe('sân trường cân giữa, rào liền tòa nhà', () => {
  it('trụ cuối của hàng rào là trụ đầu của lan can hành lang Tầng 1, chân hai bên thẳng hàng', () => {
    const end = GATE_ORIGIN.x + paintGate(siteOf(8)).w;
    expect(FENCE_END).toBe(WORLD.corridorX - 20); expect(end).toBeGreaterThan(FENCE_END + 12); expect(end).toBeLessThan(WORLD.corridorX + 16);
    expect(Math.abs(WORLD.baseY + WALKWAY - WORLD.groundY)).toBeLessThanOrEqual(3); expect(hallLine(1)).toBeGreaterThan(WORLD.baseY); expect(hallLine(1)).toBeLessThan(WORLD.baseY + WALKWAY);
  });
  it('cột cờ và bảng tin nằm ở khoảng giữa sân', () => {
    expect(Math.abs(WORLD.flagX - WORLD.corridorX / 2)).toBeLessThan(40);
    expect(NOTICE_BOARD.x).toBeGreaterThan(WORLD.flagX);
  });
});

describe('ra cổng mua quà lúc nghỉ trưa', () => {
  const dry = Array.from({ length: 40 }, (_, i) => ({ ...base, date: addDays('2026-10-05', i) })).filter((s) => { const day = new Date(s.date).getUTCDay(), b = bellsOf(s); return day >= 2 && day <= 5 && !weatherToday(s).rain && stallsAt(s, b.noon + 20).length > 0; }).slice(0, 5);
  it('có em ra mua rồi quay vào, không ai còn ở ngoài cổng khi vào ca chiều', () => {
    expect(dry.length).toBeGreaterThan(2);
    const bought = new Set<string>();
    for (const s of dry) {
      const b = bellsOf(s), start = b.afternoon[0]?.[0] ?? 0, scene = new ActorSystem();
      for (let minute = b.noon - 5; minute < start + 3; minute += 0.1) {
        scene.sync(s, minute); scene.step(0.1, s);
        for (const a of scene.actors) if (a.buying) { bought.add(a.personId); expect(isRaining(weatherToday(s), minute)).toBe(false); }
      }
      for (const a of scene.actors) {
        const pupil = s.students.find((p) => p.id === a.personId);
        if (pupil && !isAbsent(s, pupil)) expect(['walk', 'away'], `${s.date} ${a.personId}`).not.toContain(a.zone);
      }
    }
    expect(bought.size).toBeGreaterThan(1);
  });
});
