import { describe, expect, it } from 'vitest';
import { GRIP } from '../src/engine/grip';
import { paintGate, paintGateLeaf } from '../src/art/gate';
import { paintCorridor, paintEave, paintHallRail, paintPennants, paintRoofRail, paintWalkway } from '../src/art/frame';
import { paintCrown } from '../src/art/landmark';
import { siteOf } from '../src/art/site';
import { paintBackdrop } from '../src/art/yard';
import { paintStoreroom } from '../src/art/storeroom';
import { DECOR_ART, paintDecor } from '../src/art/decorArt';
import { paintCharacter } from '../src/art/character';
import { DECOR } from '../src/data/decor';
import { layoutDecor } from '../src/render/decorLayout';
import { storePlan, storeSlot } from '../src/engine/storehouse';
import { GLASSES, MOODS, POSES, ROLES, castOf, FIRST_CAST, hairsFor, outfitsFor } from '../src/render/castSheet';
import { NO_PREVIEW, stage } from '../src/render/motion/stage';
import { dressedFor, previewOf, weatherShown } from '../src/render/preview';
import { wardrobeOf } from '../src/engine/wardrobe';
import { SLOTS, frameRight, getSlot } from '../src/engine/worldLayout';
import type { Px } from '../src/art/px';
import { bigSchool, makeSchool } from './helpers';

const print = (px: Px): string => { let h = 7; for (const v of px.data) h = (Math.imul(h, 31) + v) | 0; return `${px.w}x${px.h}:${h}`; };
const LEVELS = Array.from({ length: 20 }, (_, i) => i + 1);

describe('Mặt tiền 20 cấp', () => {
  it('cấp nào cũng có hình riêng, cấp kế tiếp luôn khác cấp trước', () => {
    const looks = LEVELS.map((n) => { const s = siteOf(n); return [paintGate(s), paintGateLeaf(s, 0), paintHallRail(s), paintRoofRail(s), paintCrown(s)].map(print).join('|'); });
    expect(new Set(looks).size).toBe(20);
  }, 30_000);
  it('sân, hành lang, vỉa hè, diềm mái vẽ được ở mọi thời kỳ', () => {
    for (const n of [1, 7, 13, 20]) { const s = siteOf(n); for (const px of [paintBackdrop(1, s), paintCorridor(1, false, s), paintWalkway(true, s), paintEave(s), paintPennants(s)]) expect(px.data.some((v) => v >>> 24 > 0)).toBe(true); }
  }, 30_000);
  it('khổ cổng và lan can không đổi theo cấp, nên chỗ đứng và lối đi giữ nguyên', () => {
    expect(new Set(LEVELS.map((n) => { const g = paintGate(siteOf(n)); return `${g.w}x${g.h}`; })).size).toBe(1);
    expect(new Set(LEVELS.map((n) => { const g = paintHallRail(siteOf(n)); return `${g.w}x${g.h}`; })).size).toBe(1);
  });
});

describe('Bồn hoa và đồ trang trí', () => {
  it('đủ 20 kiểu bồn hoa và 27 món trang trí, mỗi món một tên', () => {
    expect(DECOR.filter((d) => d.kind === 'bon_hoa')).toHaveLength(20);
    expect(DECOR.filter((d) => d.kind === 'trang_tri')).toHaveLength(27);
    expect(new Set(DECOR.map((d) => d.name)).size).toBe(DECOR.length);
    const s = siteOf(12);
    for (const d of DECOR) if (d.at !== 'lien_khoi') { expect(DECOR_ART[d.id], d.name).toBeDefined(); expect(paintDecor(d.id, 0, s).data.some((v) => v >>> 24 > 0), d.name).toBe(true); }
  });
  it('xếp chỗ không sửa trạng thái, nằm trong khuôn viên và không thò ra ngoài tòa nhà', () => {
    for (const level of [1, 5, 9, 14, 20]) {
      const state = bigSchool(level, 4), before = JSON.stringify(state), placed = layoutDecor(state);
      expect(JSON.stringify(state)).toBe(before);
      expect(placed.length).toBeGreaterThan(0);
      for (const p of placed) { expect(p.x, p.def.name).toBeGreaterThanOrEqual(0); expect(p.x + p.w, p.def.name).toBeLessThanOrEqual(frameRight(state.grounds) + 4); expect(level).toBeGreaterThanOrEqual(p.def.from); }
    }
  });
  it('nhà kho nhường ô khi có phòng xây vào, dời sang hiên trống kế bên; Tầng 1 kín thì cất đồ tạm ở gầm cầu thang', () => {
    const state = bigSchool(8, 4), slot = getSlot('t1-4'), free = { ...state, rooms: state.rooms.filter((r) => r.slot !== slot.id) };
    expect(storeSlot(free)?.id).toBe(slot.id);
    const moved = storeSlot({ ...free, rooms: [...free.rooms, { ...free.rooms[0]!, id: 'thu', slot: slot.id }] }); expect(moved?.floor).toBe(1); expect(moved?.id).not.toBe(slot.id);
    const full = { ...free, rooms: SLOTS.filter((s) => s.floor === 1).map((s, i) => ({ ...free.rooms[0]!, id: `kin-${i}`, slot: s.id })) }; expect(storeSlot(full)).toBeNull(); expect(storePlan(full).zone).toBe('hall:1');
    expect(paintStoreroom(slot.rect.w).w).toBe(slot.rect.w);
  });
});

describe('Bảng thử nghiệm', () => {
  it('xem thử cấp, tầng, mùa trên bản sao, trường thật không đổi', () => {
    const real = bigSchool(6, 4), before = JSON.stringify(real);
    expect(previewOf(real)).toBe(real);
    stage.preview = { level: 20, floors: 1, month: 6, rooms: null, rank: null, who: null, halls: null, bus: null, fest: null, festOff: null, weather: 'ret' };
    const seen = previewOf(real);
    expect([seen.level, seen.grounds.floors, seen.date.slice(5, 7)]).toEqual([20, 1, '06']);
    expect(seen.rooms.every((r) => getSlot(r.slot).floor === 1)).toBe(true);
    expect(previewOf(real)).toBe(seen);
    expect(weatherShown(seen, 540).weather.temp).toBeLessThan(15);
    expect(wardrobeOf(dressedFor(seen)).cold).toBe(true);
    stage.preview = { ...NO_PREVIEW, weather: 'giong' };
    expect(weatherShown(real, 540).now.has('sam_set')).toBe(true);
    stage.preview = { ...NO_PREVIEW, weather: 'nong' };
    expect(weatherShown(real, 720).weather.temp).toBeGreaterThan(35);
    expect(wardrobeOf(dressedFor(previewOf(makeSchool()))).cold).toBe(false);
    stage.preview = NO_PREVIEW;
    expect(JSON.stringify(real)).toBe(before);
  });
  it('mọi vai mặc được mọi bộ đồ, đeo được mọi loại kính', () => {
    expect(ROLES).toHaveLength(22);
    for (const role of ROLES) for (const gender of ['nam', 'nu'] as const) {
      expect(GRIP[role.prop]).toBeDefined();
      expect(hairsFor(role, gender).length).toBeGreaterThan(20);
      for (const [outfit] of outfitsFor(role, gender)) { const { look, costume } = castOf({ ...FIRST_CAST, role: role.id, gender, outfit, glasses: 'can' }); expect(paintCharacter(look, costume, 'binh_thuong', 'idle', 0).data.some((v) => v >>> 24 > 0), `${role.name} ${outfit}`).toBe(true); }
    }
    expect(MOODS).toHaveLength(10); expect(POSES).toHaveLength(7); expect(GLASSES).toHaveLength(5);
  });
});
