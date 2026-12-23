import type { Appearance, Gender, Student, Teacher } from '../types';
import { hashId } from './hash';
import { addDays, diffDays } from '../utils/date';
import { calendarOf } from './timetable';
import { STREET_GATE_X } from './worldLayout';

/** Cách tới trường. Không đổi suốt thời gian học, suy ra từ mã học sinh và hoàn cảnh gia đình. */
export type Transport = 'xe_dap' | 'xe_dien' | 'xe_buyt' | 'bo_me' | 'xe_may' | 'di_bo';
export const TRANSPORT_LABEL: Record<Transport, string> = { xe_dap: 'Tự đạp xe', xe_dien: 'Xe đạp điện', xe_buyt: 'Xe buýt', bo_me: 'Bố mẹ đưa đón', xe_may: 'Xe máy', di_bo: 'Đi bộ' };

export { hashId };

const HABITS: Record<Student['family']['backgroundId'], readonly (readonly [Transport, number])[]> = {
  vuot_kho: [['xe_dap', 0.6], ['xe_buyt', 0.9], ['di_bo', 1]],
  binh_di: [['xe_dap', 0.36], ['xe_dien', 0.45], ['xe_buyt', 0.75], ['bo_me', 0.95], ['di_bo', 1]],
  tri_thuc: [['xe_dap', 0.16], ['xe_dien', 0.32], ['xe_buyt', 0.6], ['bo_me', 1]],
  kinh_doanh: [['xe_dien', 0.2], ['xe_buyt', 0.35], ['bo_me', 1]],
  tu_lap: [['xe_dap', 0.5], ['xe_dien', 0.6], ['xe_buyt', 0.8], ['di_bo', 1]],
};
export function transportOf(person: Student | Teacher): Transport {
  const roll = hashId(person.id, 77);
  if (person.kind === 'teacher') return roll < 0.75 ? 'xe_may' : 'di_bo';
  // Xa nhà thì đi về từ phòng trọ, chặng ngắn: không bao giờ có bố mẹ đưa đón. Ở Ký túc xá thì ở ngay trong trường.
  // Khu Ký túc xá xa trường thì xe buýt của trường đón, khu gần thì đi bộ.
  if (person.lodging?.site) return person.lodging.site.startsWith('xa') ? 'xe_buyt' : 'di_bo';
  if (person.lodging) return person.lodging.kind === 'ky_tuc' || roll < 0.6 ? 'di_bo' : roll < 0.88 ? 'xe_dap' : 'xe_dien';
  return HABITS[person.family.backgroundId].find(([, upTo]) => roll < upTo)?.[0] ?? 'di_bo';
}

/** Dòng "Đến trường" trong hồ sơ. */
export function wayText(student: Student): string {
  if (student.lodging?.site) return student.lodging.site.startsWith('xa') ? 'Xe buýt từ Ký túc xá' : 'Đi bộ từ Ký túc xá';
  if (student.lodging?.kind === 'ky_tuc') return 'Ở ngay trong trường';
  const way = TRANSPORT_LABEL[transportOf(student)];
  return student.lodging ? `${way} từ phòng trọ` : way;
}
/** Bố mẹ ở xa chỉ lên trường vào ngày khai giảng, và đón con về ăn Tết, nghỉ hè. */
export function farParentsDay(date: string, job: Vehicle['job']): boolean {
  if (job === 'tha') return date.endsWith('-09-05');
  return calendarOf(addDays(date, 1)).some((e) => (e.id === 'tet_nguyen_dan' || e.id === 'nghi_he') && diffDays(date, e.start) > 0 && diffDays(date, e.start) <= 3);
}
const visitsToday = (date: string, job: Vehicle['job'], s: Student): boolean => s.lodging !== undefined && transportOf(s) === 'di_bo' && hashId(s.id + date, 169) < 0.6 && farParentsDay(date, job);

/** Phương tiện tự lái, gửi ở lán xe. */
export type OwnVehicle = 'xe_dap' | 'xe_dien' | 'xe_may';
export function ownVehicleOf(person: Student | Teacher): OwnVehicle | null {
  const way = transportOf(person);
  return way === 'xe_dap' || way === 'xe_dien' || way === 'xe_may' ? way : null;
}

/** Xe chở người dừng ở lề đường trước cổng: xe buýt trường hoặc xe máy của bố mẹ. */
export interface Vehicle {
  id: string;
  kind: 'xe_buyt' | 'bo_me';
  /** Thả học sinh buổi sáng hay đón về buổi chiều. */
  job: 'tha' | 'don';
  x: number;
  y: number;
  stopX: number;
  phase: 'toi' | 'dung' | 'di';
  delay: number;
  timer: number;
  /** Người sẽ lên hoặc xuống xe. */
  passengers: string[];
  /** Người đang ngồi trên xe. */
  aboard: string[];
  driver: Appearance;
  /** Trường càng rộng xe chạy từ xa càng nhanh để vẫn kịp giờ. */
  haste: number;
}

/** Xe đi sát lề phía trường, từ phải sang trái như luật đi bên phải. */
export const BUS_LANE_Y = 770;
export const SCOOTER_LANE_Y = 758;
export const CURB_Y = 736;
export const BUS_SEATS = 14;
const BUS_SPEED = 270, SCOOTER_SPEED = 230;
/** Lề đường trước cổng chỉ đủ chỗ cho chừng này xe; các em còn lại đi bộ từ trạm gần đó. */
const MAX_BUSES = 5, MAX_SCOOTERS = 34;

const HAIR: readonly Appearance['hairColor'][] = ['den', 'nau_dam', 'nau_sang'];
const SHIRTS: readonly Appearance['outfitColor'][] = ['teal', 'red', 'purple', 'blue'];
/** Diện mạo người lớn đi đường (bố mẹ, tài xế, khách qua lại), cố định theo mã. */
export function adultLook(id: string, gender?: Gender): Appearance {
  const dad = gender ? gender === 'nam' : hashId(id, 3) < 0.5;
  return {
    gender: dad ? 'nam' : 'nu', hairStyle: dad ? 'nam_re_gon' : 'nu_ngang_vai_thang', fringe: dad ? 'mai_nam_cheo' : 'ngoi_lech',
    hairColor: HAIR[Math.floor(hashId(id, 4) * HAIR.length)] ?? 'den', skin: hashId(id, 5) < 0.5 ? 'vang' : 'ngam',
    outfit: 'gv_so_mi', outfitColor: SHIRTS[Math.floor(hashId(id, 6) * SHIRTS.length)] ?? 'blue', accessories: [],
  };
}

/** Lập đội xe cho một buổi sáng hoặc một buổi tan trường. */
export function dispatch(students: readonly Student[], job: Vehicle['job'], edge: number, date: string, gateOf: (s: Student) => number = () => STREET_GATE_X): Vehicle[] {
  const fleet: Vehicle[] = [];
  const make = (id: string, kind: Vehicle['kind'], stopX: number, delay: number, passengers: string[]): Vehicle => ({
    id, kind, job, x: edge + 90, y: kind === 'xe_buyt' ? BUS_LANE_Y : SCOOTER_LANE_Y, stopX, phase: 'toi', delay, timer: 0, passengers, aboard: job === 'tha' ? [...passengers] : [], driver: adultLook(id), haste: Math.max(1, edge / 2600),
  });
  const by = (t: Transport) => students.filter((s) => (visitsToday(date, job, s) ? 'bo_me' : transportOf(s)) === t);
  // Bố mẹ và xe buýt thả ở cổng gần lớp em nhất; ở cổng phụ xe dừng thưa hai bên lối vào.
  const near = new Map<number, Student[]>();
  for (const s of by('bo_me')) near.set(gateOf(s), [...(near.get(gateOf(s)) ?? []), s]);
  const riders = by('xe_buyt').sort((a, b) => gateOf(a) - gateOf(b)), buses = new Map<number, number>();
  for (let i = 0; i < MAX_BUSES && i * BUS_SEATS < riders.length; i++) {
    const seats = riders.slice(i * BUS_SEATS, (i + 1) * BUS_SEATS), gate = gateOf(seats[Math.floor(seats.length / 2)] as Student), turn = buses.get(gate) ?? 0;
    buses.set(gate, turn + 1);
    fleet.push(make(`buyt-${i}`, 'xe_buyt', gate + 255 + turn * 172, i * 1.2, seats.map((s) => s.id)));
  }
  for (const [gate, children] of near) children.slice(0, MAX_SCOOTERS).forEach((s, i) => fleet.push(make(`bo-me-${s.id}`, 'bo_me', gate - 67 + ((i * 47) % 200), 1.5 + (i % 9) * 1.9 + hashId(s.id, 8) * 1.5, [s.id])));
  return fleet;
}

/** Thuê xe buýt chở cả đoàn đi xa; hết chỗ thì các em còn lại đi bộ ra bến. */
export function charter(ids: readonly string[], edge: number): Vehicle[] {
  return Array.from({ length: Math.min(MAX_BUSES, Math.ceil(ids.length / BUS_SEATS)) }, (_, i): Vehicle => ({ id: `doan-${i}`, kind: 'xe_buyt', job: 'don', x: edge + 90, y: BUS_LANE_Y, stopX: 500 + i * 172, phase: 'toi', delay: i * 1.2, timer: 0, passengers: ids.slice(i * BUS_SEATS, (i + 1) * BUS_SEATS), aboard: [], driver: adultLook(`doan-${i}`), haste: Math.max(1, edge / 1400) }));
}

/** Nơi đứng chờ hoặc bước xuống của người thứ `index` trên xe. */
export const curbSpot = (v: Vehicle, index: number): { x: number; y: number } => ({ x: v.stopX - (v.kind === 'xe_buyt' ? 62 - (index % 5) * 15 : 12), y: CURB_Y - (index % 3) * 3 });

/**
 * Cho đội xe chạy một bước. `release` được gọi mỗi khi có người xuống xe;
 * `giveUp` khi xe phải đi mà vẫn còn người chưa kịp lên.
 */
export function stepFleet(fleet: Vehicle[], dt: number, release: (id: string, v: Vehicle, index: number) => void, giveUp: (id: string) => void): Vehicle[] {
  for (const v of fleet) {
    if (v.delay > 0) { v.delay -= dt; continue; }
    const top = (v.kind === 'xe_buyt' ? BUS_SPEED : SCOOTER_SPEED) * v.haste;
    if (v.phase === 'toi') {
      const left = v.x - v.stopX;
      // Phanh dần khi gần tới chỗ dừng.
      v.x = Math.max(v.stopX, v.x - Math.min(top, 26 + left * 1.7) * dt);
      if (v.x - v.stopX < 0.5) { v.x = v.stopX; v.phase = 'dung'; v.timer = 0; }
    } else if (v.phase === 'dung') {
      v.timer += dt;
      if (v.job === 'tha') {
        const next = v.aboard[0];
        if (next && v.timer > 0.55) { const index = v.passengers.indexOf(next); v.aboard.shift(); v.timer = 0; release(next, v, index); }
        else if (!next && v.timer > 1.3) { v.phase = 'di'; v.timer = 0; }
      } else if (v.aboard.length >= v.passengers.length ? v.timer > 1 : v.timer > 75) {
        v.passengers.filter((id) => !v.aboard.includes(id)).forEach(giveUp);
        v.phase = 'di';
        v.timer = 0;
      }
    } else {
      v.timer += dt;
      v.x -= Math.min(top, 20 + v.timer * 150) * dt;
    }
  }
  return fleet.filter((v) => v.x > -180);
}
