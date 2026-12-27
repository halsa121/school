import { describe, expect, it } from 'vitest';
import { COURT, COURT_BACK, HALL_ROOF, HOOP_POST, NET, paintCourt, paintCourtBack, paintCourtHoop, paintCourtNet } from '../src/art/scenery';
import { GAMES, yardGames } from '../src/engine/play';
import { Rng } from '../src/engine/rng';
import { STREET_GATE_X, WASHERS, WASH_TROUGH, YARD_SLOT } from '../src/engine/worldLayout';

/** Mép phải của sân tập ở độ sâu y, theo hình vẽ. */
const rightEdge = (y: number): number => 166 - (52 * (y - 464)) / 146;
const LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

describe('Sân tập nằm dọc bên trái cổng', () => {
  it('sân dài theo chiều sâu, không lấn lối từ cổng vào', () => {
    expect(YARD_SLOT.rect.h).toBeGreaterThan(110);
    // Lối vào rộng chừng 180 quanh tim cổng, nghiêng sang phải khi đi sâu vào trong.
    for (let y = 470; y <= 610; y += 10) expect(rightEdge(y)).toBeLessThan(STREET_GATE_X - 90 + (640 - y) * 0.4);
    for (const level of LEVELS) for (const [px, x] of [[paintCourt(level), COURT.x], [paintCourtNet(level), NET.x], [paintCourtHoop(level), HOOP_POST.x], [paintCourtBack(level), COURT_BACK[level >= 6 ? 'hall' : 'open'].x]] as const) {
      const box = px.bounds();
      expect(box).not.toBeNull();
      expect(x + (box?.x1 ?? 999) / px.k).toBeLessThan(212);
    }
    for (const [x] of HALL_ROOF) expect(x).toBeLessThanOrEqual(200);
  });
  it('bồn rửa tay nằm ngay dưới sân, người rửa đứng sau bồn', () => {
    expect(WASH_TROUGH.base).toBeGreaterThan(YARD_SLOT.rect.y + YARD_SLOT.rect.h);
    expect(WASH_TROUGH.x + 37).toBeLessThan(118);
    for (const w of WASHERS) { expect(w.y).toBeLessThan(WASH_TROUGH.base); expect(Math.abs(w.x - WASH_TROUGH.x)).toBeLessThan(37); }
  });
  it('hai bạn đánh cầu lông đứng hai bên lưới, trong vạch sân', () => {
    const game = yardGames(true, new Rng(3)).find((g) => g.kind === 'cau_long_doc');
    expect(game).toBeDefined(); expect(yardGames(false, new Rng(3)).some((g) => g.kind === 'cau_long_doc')).toBe(false);
    const at = GAMES.cau_long_doc.players.map((p) => ({ x: (game?.x ?? 0) + p.dx, y: (game?.y ?? 0) + p.dy }));
    expect(at.filter((p) => p.y > NET.baseline)).toHaveLength(1);
    for (const p of at) { expect(p.x).toBeLessThan(rightEdge(p.y) - 8); expect(p.x).toBeGreaterThan(rightEdge(p.y) - 100); expect(p.y).toBeGreaterThan(470); expect(p.y).toBeLessThan(606); }
  });
});
