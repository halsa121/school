import { describe, expect, it } from 'vitest';
import { parseSave, raiseBuilding, serialize } from '../src/engine/storage';
import { LOBBY_SLOT, SLOTS, SLOT_WIDTH, getSlot, parkingSpot } from '../src/engine/worldLayout';
import type { Room, RoomTypeId } from '../src/types';
import { makeSchool } from './helpers';

const room = (type: RoomTypeId, slot: string, i: number): Room => ({ id: `phong-${i}`, type, level: 3, slot, classId: type === 'phong_hoc' ? '10A1' : null, builtOn: '2026-08-06' });

describe('Bản 5: Tầng 1 để trống làm sảnh và nhà xe', () => {
  it('bản lưu cũ được kê lên một tầng, không phòng nào đè lên nhau', () => {
    const old = [room('phong_hieu_truong', 't1-1', 1), room('phong_giao_vien', 't1-2', 2), room('lan_xe', 't1-3', 3), room('nha_ve_sinh', 't1-4', 4), room('phong_hoc', 't2-1', 5), room('cong_phu', 't1-8', 6), room('san_the_duc', 'san', 7)];
    const next = raiseBuilding({ grounds: { floors: 2, columns: 9, stairs: 1 }, rooms: old }, '2026-10-05');
    const at = Object.fromEntries(next.rooms.map((r) => [r.type, r.slot]));
    expect(next.grounds).toEqual({ floors: 3, columns: 9, stairs: 1 });
    expect(at).toEqual({ phong_hieu_truong: 't2-1', phong_giao_vien: 't2-2', lan_xe: 't1-2', lan_xe_gv: 't1-3', nha_ve_sinh: 't2-4', phong_hoc: 't3-1', cong_phu: 't1-8', san_the_duc: 'san' });
    expect(next.rooms.find((r) => r.type === 'lan_xe_gv')?.level).toBe(3);
    expect(new Set(next.rooms.map((r) => r.id)).size).toBe(next.rooms.length);
    // Cổng phụ đang nằm đúng chỗ nhà xe giáo viên thì dời sang ô hẹp còn trống.
    const gate = raiseBuilding({ grounds: { floors: 2, columns: 9, stairs: 1 }, rooms: [room('cong_phu', 't1-3', 1), room('lan_xe', 't1-4', 2)] }, '2026-10-05');
    expect(gate.rooms.find((r) => r.type === 'cong_phu')?.slot).toBe('t1-4');
    expect(new Set(gate.rooms.map((r) => r.slot)).size).toBe(gate.rooms.length);
  });

  it('mở bản lưu cũ chỉ dời tầng đúng một lần', () => {
    const now = makeSchool(), { layout: _, ...old } = now;
    const down = { ...old, grounds: { ...now.grounds, floors: 2 }, rooms: now.rooms.filter((r) => r.type !== 'lan_xe_gv' && !(r.type === 'nha_ve_sinh' && r.slot !== 't2-3')).map((r) => ({ ...r, slot: r.type === 'lan_xe' ? 't1-3' : r.slot.replace(/^t(\d+)-(\d+)/, (_m, f: string, c: string) => `t${Number(f) - 1}-${f === '2' && c === '3' ? '4' : c}`) })) };
    const first = parseSave(serialize(down as unknown as typeof now));
    if (!first.ok) throw new Error('không mở được');
    expect(first.data.school.grounds.floors).toBe(3);
    const second = parseSave(serialize(first.data.school));
    expect(second.ok && second.data.school.grounds.floors).toBe(3);
    expect(second.ok && second.data.school.rooms.map((r) => r.slot)).toEqual(first.data.school.rooms.map((r) => r.slot));
    for (const r of first.data.school.rooms) { const slot = getSlot(r.slot); expect(slot.floor === 1).toBe(r.type.startsWith('lan_xe')); expect(slot.id).not.toBe(LOBBY_SLOT); }
  });

  it('phòng rộng hơn trước, chỗ dựng xe nằm gọn trong nhà xe', () => {
    expect(SLOT_WIDTH.L).toBeGreaterThan(300);
    expect(SLOTS.every((s) => s.rect.h > 160)).toBe(true);
    for (const width of [SLOT_WIDTH.S, SLOT_WIDTH.L]) for (const total of [1, 18, 70, 500]) for (let i = 0; i < total; i++) { const { x } = parkingSpot(i, total, width); expect(x).toBeGreaterThan(20); expect(x).toBeLessThan(width - 20); }
  });
});
