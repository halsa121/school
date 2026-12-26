import { afterEach, describe, expect, it } from 'vitest';
import { paintCampusRoom, type CampusFace } from '../src/art/campusRooms';
import { paintCourtGear, paintDormCourt, paintDryingYard } from '../src/art/dormYard';
import { DORM_RANKS, HALLS } from '../src/data/campus';
import * as Ride from '../src/art/vehicles';
import { busSigns, stopStage, busGeneration } from '../src/render/motion/busView';
import { NO_PREVIEW, stage } from '../src/render/motion/stage';
import { previewOf } from '../src/render/preview';
import type { Px } from '../src/art/px';
import { makeSchool } from './helpers';

afterEach(() => { stage.preview = NO_PREVIEW; });
const print = (list: readonly Px[]): string => list.map((p) => p.data.join()).join('|');
const room = (face: CampusFace): string => { const art = paintCampusRoom(face); return print([art.base, ...art.props.map((p) => p.sprite)]) + JSON.stringify(art.texts ?? []); };
const GENS = [1, 2, 3, 4, 5] as const, LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

describe('Hình khu Ký túc xá', () => {
  it('năm hạng phòng, nam và nữ, mười hình khác nhau', () => {
    const seen = DORM_RANKS.flatMap((r) => (['nam', 'nu'] as const).map((who) => room({ kind: 'room', rank: r.id, who })));
    expect(new Set(seen).size).toBe(10);
  });
  it.each(['tam', ...HALLS.map((h) => h.id)] as const)('khu %s đổi hình ở từng cấp', (id) => {
    const seen = LEVELS.map((level) => (id === 'san' ? print([paintDormCourt(level), paintCourtGear(level)]) : id === 'phoi_do' ? print([paintDryingYard(level)]) : room(id === 'tam' ? { kind: 'bath', level } : { kind: 'hall', id, level })));
    expect(new Set(seen).size).toBe(10);
  }, 30_000);
  it('xem thử hạng phòng và cấp khu chung không ghi vào trường', () => {
    const real = makeSchool(), before = JSON.stringify(real);
    stage.preview = { ...NO_PREVIEW, rank: 'dac_biet', who: 'nu', halls: 10, bus: { fleet: 'ktx', gen: 5, parked: true } };
    previewOf(real);
    expect(JSON.stringify(real)).toBe(before);
  });
});

describe('Hai đội xe buýt', () => {
  it('mười chiếc khác nhau, cửa mở khác cửa đóng, cùng khổ hình để chỗ đứng chờ không xê dịch', () => {
    const cars = (['hs', 'ktx'] as const).flatMap((fleet) => GENS.map((gen) => ({ fleet, gen, art: Ride.paintBus(0, gen, fleet) })));
    expect(new Set(cars.map((c) => print([c.art]))).size).toBe(10);
    for (const { fleet, gen, art } of cars) {
      expect([art.w, art.h]).toEqual([cars[0]!.art.w, cars[0]!.art.h]);
      expect(print([Ride.paintBusDoor(0, gen, fleet)])).not.toBe(print([Ride.paintBusDoor(Ride.BUS_DOOR.steps, gen, fleet)]));
    }
  });
  it('không ai ngồi vào ô cửa lên xuống', () => {
    for (const gen of GENS) { const seats = Ride.seatColumns(gen); expect(seats).not.toContain(Ride.BUS_DOOR.column); expect(seats.length).toBeGreaterThanOrEqual(3); }
    expect(Ride.seatColumns(4)).not.toContain(4);
  });
  it('bến chờ năm giai đoạn, mỗi giai đoạn bốn cấp trường', () => {
    expect(new Set(GENS.map((s) => print([Ride.paintBusStop(s)]))).size).toBe(5);
    expect([1, 4, 5, 8, 9, 12, 13, 16, 17, 20].map(stopStage)).toEqual([1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
    expect(busGeneration(20)).toBe(5);
  });
  it('bảng điện tử chạy chữ, bảng sơn đứng yên', () => {
    const read = (gen: Ride.BusGen, time: number) => busSigns({ fleet: 'ktx', gen, crowd: 0 }, 0, 0, time, 'KTX 2').map((s) => s.text);
    expect(read(3, 0)).toEqual(read(3, 5)); expect(read(4, 0)).not.toEqual(read(4, 1)); expect(read(1, 0)).toEqual(['KTX 2']);
  });
});
