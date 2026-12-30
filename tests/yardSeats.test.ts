import { describe, expect, it } from 'vitest';
import { PODIUM_SPOT } from '../src/engine/yardSet';
import { honourTable, honourTableOf, pupilsFrom, staffSeat } from '../src/engine/yardSeats';
import type { Student, Teacher } from '../src/types';

describe('Chỗ ngồi dưới sân ngày lễ', () => {
  it('bàn đại biểu ở trước thầy cô, không chắn bục và không chen vào hàng học sinh', () => {
    for (const few of [true, false]) for (let staff = 1; staff <= 40; staff++) {
      const table = honourTable(few, staff), seats = Array.from({ length: staff }, (_, i) => staffSeat(few, i)), front = pupilsFrom(few, staff);
      expect(seats.every((s) => s.y < table.base)).toBe(true);
      expect(table.x).toBeGreaterThanOrEqual(Math.min(...seats.map((s) => s.x)));
      expect(table.x).toBeLessThanOrEqual(Math.max(...seats.map((s) => s.x)));
      // Bàn rộng 96: mép bàn cách tâm bục ít nhất nửa bề ngang bục.
      expect(Math.abs(table.x - PODIUM_SPOT.x)).toBeGreaterThan(48 + 14);
      // Một, hai lớp ngồi từ x = 280 trở sang phải; đông lớp thì hàng đầu ngồi hẳn phía dưới chân bàn.
      if (few) expect(table.x + 48).toBeLessThanOrEqual(312); else expect(front).toBeGreaterThanOrEqual(table.base + 10);
      expect(front).toBeGreaterThan(PODIUM_SPOT.y);
    }
  });
  it('bàn theo thầy cô khi trường từ hai lớp lên nhiều lớp', () => {
    const school = (classes: number) => ({ students: Array.from({ length: classes }, (_, i) => ({ classId: `10A${i + 1}` }) as Student), teachers: Array.from({ length: 5 }, () => ({}) as Teacher) });
    expect(honourTableOf(school(1)).x).toBeLessThan(PODIUM_SPOT.x);
    expect(honourTableOf(school(6)).x).toBeGreaterThan(PODIUM_SPOT.x);
  });
});
