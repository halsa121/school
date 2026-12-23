import { describe, expect, it } from 'vitest';
import { paintSight, sightArt } from '../src/art/sights';
import { SIGHTS } from '../src/data/sights';
import { TASKS } from '../src/data/activities';
import { ActorSystem } from '../src/engine/actors';
import { happinessTarget } from '../src/engine/dayEngine';
import { buySight, removeSight, sightJoy, sightProblem, sightUpkeep } from '../src/engine/sights';
import { parseSave, serialize } from '../src/engine/storage';
import { BAG_SPECS, bagOf, type BagId } from '../src/art/bags';
import { BAGS } from '../src/art/library/bags';
import { paintStowedBag } from '../src/art/stowed';
import { CLASS_SEATS, DESK_W, bagSpot, classroomDesks } from '../src/engine/worldLayout';
import { makeSchool } from './helpers';

describe('Bản 5, đợt 3', () => {
  it('mỗi món cảnh trí có hình riêng, giá, lời kể; chỗ dùng nào cũng có lời thoại', () => {
    expect(new Set(SIGHTS.map((s) => s.id)).size).toBe(SIGHTS.length);
    for (const s of SIGHTS) {
      const { w, h } = sightArt(s.id), px = paintSight(s.id);
      expect([px.w, px.h], s.id).toEqual([w, h]);
      expect(px.data.some((v) => v >>> 24 !== 0), s.id).toBe(true);
      expect(s.about.length).toBeGreaterThan(20);
      for (const spot of s.spots) expect(TASKS[spot.task].lines.length, spot.task).toBeGreaterThan(0);
    }
  });
  it('mua thì trừ tiền, cộng Hạnh phúc, tốn phí giữ gìn; dỡ thì mất; bản lưu cũ chưa có món nào vẫn mở được', () => {
    const start = { ...makeSchool(), fund: 5e8, level: 9 }, bought = buySight(start, 'ho_ca');
    expect(bought.ok).toBe(true);
    expect(bought.state.fund).toBe(5e8 - 35e6);
    expect(happinessTarget(bought.state) - happinessTarget(start)).toBeCloseTo(sightJoy(bought.state));
    expect(sightUpkeep(bought.state)).toBe(420_000);
    expect(buySight(bought.state, 'ho_ca').ok).toBe(false);
    expect(sightProblem({ ...start, level: 1 }, 'ho_ca')).toContain('Cấp trường');
    expect(removeSight(bought.state, 'ho_ca').state.sights).toEqual([]);
    const { sights: _, ...old } = start, opened = parseSave(serialize(old as typeof start));
    expect(opened.ok && opened.data.school.sights).toEqual([]);
  });
  it('giờ ra chơi có em tới dùng cảnh trí', () => {
    const s = { ...makeSchool(), date: '2026-10-07', sights: SIGHTS.map((x) => x.id) }, seen = new Set<string>();
    for (const day of ['2026-10-05', '2026-10-07', '2026-10-09']) { const system = new ActorSystem(); for (let m = 520; m < 580; m += 2) { system.sync({ ...s, date: day }, m); for (const a of system.actors) if (a.task) seen.add(a.task); } }
    expect([...seen].filter((t) => SIGHTS.some((x) => x.spots.some((p) => p.task === t))).length).toBeGreaterThan(1);
  });
  it('mỗi ghế có một chỗ treo ba lô riêng, sát bàn của mình', () => {
    const spots = Array.from({ length: CLASS_SEATS }, (_, i) => bagSpot(i)), desks = classroomDesks(CLASS_SEATS);
    expect(new Set(spots.map((p) => `${p?.x},${p?.y}`)).size).toBe(CLASS_SEATS);
    spots.forEach((p, i) => { const d = desks[i >> 1]; if (!p || !d) throw new Error('thiếu chỗ'); expect(p.x).toBeGreaterThan(d.x - 9); expect(p.x).toBeLessThan(d.x + DESK_W + 13); });
    // Treo lên hẳn: dưới đáy ba lô còn một khoảng trống rồi mới tới bóng đổ trên sàn.
    for (const kind of Object.keys(BAG_SPECS) as BagId[]) for (const side of [-1, 1] as const) {
    const bag = paintStowedBag(kind, side), solid = (y: number) => Array.from({ length: bag.pw }, (_, x) => (bag.data[y * bag.pw + x] ?? 0) >>> 24).filter((a) => a > 200).length;
    const rows = Array.from({ length: bag.ph }, (_, y) => y).filter((y) => solid(y) > 0);
    expect((rows.at(-1) ?? 0) / bag.ph, kind).toBeLessThan(0.87);
    // Đáy lệch ra phía ngoài bàn: nửa dưới của món nặng về phía `side`.
    let sum = 0, n = 0; for (let y = Math.round(bag.ph * 0.5); y < bag.ph; y++) for (let x = 0; x < bag.pw; x++) if ((bag.data[y * bag.pw + x] ?? 0) >>> 24 > 200) { sum += x; n++; }
    expect((sum / n - bag.pw / 2) * side, kind).toBeGreaterThan(1);
    }
    // Đủ hai mươi tư món của kho đồ họa, món nào cũng có em dùng, mỗi món một độ nghiêng.
    expect(Object.keys(BAG_SPECS).sort()).toEqual(BAGS.map((b) => b.id).sort()); expect(BAGS).toHaveLength(24);
    expect(new Set(Array.from({ length: 997 }, (_, code) => bagOf(code, []))).size).toBe(24);
    expect(new Set(Object.values(BAG_SPECS).map((b) => b.tilt)).size).toBe(24);
  });
});
