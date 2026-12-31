import { hallDef, rankDef } from '../data/campus';
import type { DormRank, HallId, SchoolState, Student } from '../types';
import type { Pose } from '../art/character';
import { bellsOf } from './bells';
import { bathLevel, berthOf, busRiders, hallLevel, keeperOf, livingFloors, residentsOf, siteById, type Site } from './campusCore';
import { campusEmpty } from './campusLife';
import { hashId } from './hash';
import { isAbsent } from './learning';
import { NIGHT_END, nightsToday } from './night';
import { teamDay } from './teamCore';
import { stayersOf } from './teamTable';
import { schoolWeek, type DayKind } from './timetable';
import { FLOOR_STRIDE, ROOM_H, WORLD } from './worldLayout';
import { isRaining, weatherToday } from './weather';
import { onBreak } from './review';

/** Bản vẽ mặt bằng khu Ký túc xá: sân bên trái, cầu thang, rồi sáu ô phòng mỗi tầng. */
export const PLAN = { gateX: 60, dryX: 214, courtX: 446, stairX: 800, roomsX: 999, step: 264, roomW: 256, slots: 6 } as const;
export const planRight = PLAN.roomsX + PLAN.slots * PLAN.step - 8;
export const planWidth = planRight + 230;
export interface Box { x: number; y: number; w: number; h: number }
export const cellRect = (floor: number, slot: number): Box => ({ x: PLAN.roomsX + slot * PLAN.step, y: WORLD.baseY - (floor - 1) * FLOOR_STRIDE - ROOM_H, w: PLAN.roomW, h: ROOM_H });
export type CellKind = { kind: 'hall'; id: Exclude<HallId, 'phoi_do' | 'san'>; level: number } | { kind: 'bath'; floor: number; level: number } | { kind: 'room'; id: string; floor: number; slot: number; rank: DormRank } | { kind: 'free'; floor: number; slot: number } | { kind: 'yard'; id: 'phoi_do' | 'san'; level: number };
export interface Cell { key: string; rect: Box; what: CellKind }
/** Mọi ô bấm được trong khu, kể cả ô còn trống. */
export function cellsOf(site: Site): Cell[] {
  const out: Cell[] = [], { dorm } = site;
  for (const id of ['truc', 'nha_an', 'tu_hoc', 'sinh_hoat', 'giat_ui', 'tap_hoa'] as const) out.push({ key: `khu:${id}`, rect: cellRect(1, hallDef(id).slot - 1), what: { kind: 'hall', id, level: hallLevel(dorm, id) } });
  out.push({ key: 'khu:phoi_do', rect: { x: PLAN.dryX, y: 592, w: 220, h: 110 }, what: { kind: 'yard', id: 'phoi_do', level: hallLevel(dorm, 'phoi_do') } }, { key: 'khu:san', rect: { x: PLAN.courtX, y: 600, w: 300, h: 102 }, what: { kind: 'yard', id: 'san', level: hallLevel(dorm, 'san') } });
  for (const floor of livingFloors(site.land)) {
    out.push({ key: `tam:${floor}`, rect: cellRect(floor, 0), what: { kind: 'bath', floor, level: bathLevel(dorm, floor) } });
    for (let slot = 1; slot < PLAN.slots; slot++) { const room = dorm.rooms.find((r) => r.floor === floor && r.slot === slot); out.push({ key: `phong:${floor}-${slot}`, rect: cellRect(floor, slot), what: room ? { kind: 'room', id: room.id, floor, slot, rank: room.rank } : { kind: 'free', floor, slot } }); }
  }
  return out;
}

interface Spot { x: number; y: number; pose: Pose; facing: 1 | -1; /** Nằm trên giường: thứ tự lớp vẽ riêng. */ base?: number }
const at = (x: number, y: number, pose: Pose, facing: 1 | -1 = 1): Spot => ({ x, y, pose, facing });
const bed = (x: number, y: number, base: number): Spot => ({ x, y, pose: 'lie', facing: 1, base });
/** Giường, rồi chỗ ngồi học, đứng nói chuyện của từng hạng phòng. */
export const ROOM_PLAN: Record<DormRank, { beds: Spot[]; day: Spot[] }> = {
  pho_thong: { beds: [bed(88, 116, 131), bed(220, 116, 131), bed(82, 158, 172), bed(228, 158, 172), bed(88, 84, 131), bed(220, 84, 131), bed(82, 126, 172), bed(228, 126, 172)], day: [at(130, 188, 'read'), at(104, 184, 'talk', 1), at(156, 186, 'talk', -1), bed(82, 158, 172), at(112, 146, 'idle'), at(148, 147, 'idle', -1), bed(228, 126, 172), bed(220, 116, 131)] },
  kha: { beds: [bed(92, 120, 135), bed(220, 120, 135), bed(88, 162, 176), bed(92, 88, 135), bed(220, 88, 135), bed(88, 130, 176)], day: [at(114, 184, 'sit_back'), at(156, 184, 'sit_back'), at(198, 184, 'sit_back'), at(232, 186, 'read', -1), bed(88, 162, 176), at(130, 146, 'talk')] },
  tieu_chuan: { beds: [bed(82, 102, 153), bed(226, 102, 153), bed(82, 74, 153), bed(226, 74, 153)], day: [at(96, 190, 'sit_side'), at(160, 190, 'sit_side'), at(212, 184, 'read', -1), at(130, 152, 'idle')] },
  cao_cap: { beds: [bed(100, 130, 150), bed(96, 164, 184)], day: [at(146, 176, 'sit_side'), at(204, 190, 'sit_side')] },
  dac_biet: { beds: [bed(112, 146, 166)], day: [at(166, 188, 'sit_side')] },
};
const row = (xs: readonly number[], y: number, pose: Pose, facing: 1 | -1 = 1): Spot[] => xs.map((x, i) => at(x, y, pose, i % 2 ? (facing === 1 ? -1 : 1) : facing));
export const HALL_SPOTS: Record<HallId | 'tam', Spot[]> = {
  nha_an: [...row([44, 66, 88], 172, 'sit_back'), ...row([150, 172, 194], 176, 'sit_back'), ...row([62, 84, 106], 195, 'sit_back'), ...row([160, 182, 204], 197, 'sit_back'), at(150, 140, 'idle', -1), at(168, 142, 'idle', -1)],
  tu_hoc: [...row([46, 66, 86], 168, 'sit_back'), ...row([146, 166, 186], 170, 'sit_back'), ...row([70, 90, 110], 195, 'sit_back'), ...row([170, 190, 210], 197, 'sit_back'), at(118, 138, 'write')],
  sinh_hoat: [at(56, 168, 'sit_chat'), at(82, 168, 'sit_chat', -1), at(118, 172, 'racket', 1), at(228, 172, 'racket', -1), at(106, 190, 'cheer'), at(160, 192, 'talk'), at(180, 192, 'talk', -1), at(210, 190, 'idle', -1)],
  giat_ui: [at(60, 144, 'idle'), at(140, 146, 'idle', -1), at(100, 188, 'talk'), at(146, 188, 'talk', -1)],
  tap_hoa: [at(70, 192, 'idle'), at(104, 192, 'talk', -1), at(170, 176, 'idle', -1), at(196, 190, 'snack', -1)],
  truc: [at(180, 176, 'sit_chat', -1)],
  tam: [at(58, 190, 'back'), at(92, 190, 'back'), at(166, 190, 'back'), at(200, 190, 'back'), at(114, 192, 'idle', -1), at(224, 192, 'idle', -1)],
  san: [at(40, 40, 'racket', 1), at(200, 34, 'racket', -1), at(70, 52, 'kick', 1), at(110, 40, 'run', 1), at(170, 54, 'cheer', -1), at(240, 50, 'jump', -1), at(264, 40, 'talk', -1), at(22, 54, 'talk', 1)],
  phoi_do: [at(60, 100, 'hold_up'), at(150, 104, 'hold_up', -1)],
};

export interface Dweller { id: string; student: Student | null; role: 'hoc_sinh' | 'quan_nhiem' | 'bep' | 'tap_hoa'; x: number; y: number; base: number; pose: Pose; facing: 1 | -1; /** Đổi chỗ thì hình mờ dần rồi hiện lại; đi đường thì liền mạch. */ where: string; walking: boolean; home: boolean }
export interface BusView { x: number; seats: 29 | 45; moving: boolean; dir: 1 | -1 }
const BATH_MEN = [0, 1, 4] as const, BATH_WOMEN = [2, 3, 5] as const;
type Place = HallId | 'tam' | 'phong' | 'ngoai' | 'di' | 've';

const DOOR_X = PLAN.stairX + 90, STOP_X = 560, WALK = 14;
interface Hours { school: boolean; out: number; back: number }
function hoursOf(state: SchoolState, site: Site, kind: DayKind): Hours {
  const b = bellsOf(state), school = kind === 'school' || kind === 'half' || kind === 'ceremony';
  return { school, out: b.review - (site.land.kind === 'xa' ? 34 : 20), back: (kind === 'school' ? b.leave : b.noon) + 18 };
}
/** Giờ xe đón và trả của ngày hôm nay, để ghi lên lịch xe. */
export function busTimes(state: SchoolState, kind: DayKind): { label: string; minute: number }[] {
  const b = bellsOf(state), school = kind === 'school' || kind === 'half' || kind === 'ceremony';
  if (!school) return [];
  const out = [{ label: 'Đón đi học', minute: b.review - 34 }], stay = stayersOf(state), { train } = teamDay(state), main = kind === 'school' ? b.leave : b.noon;
  // Có lớp không học phụ đạo thì thêm một chuyến buổi trưa.
  if (stay && stay.size < state.students.length) out.push({ label: 'Về buổi trưa', minute: b.noon + 18 });
  out.push({ label: kind === 'school' && b.afternoon.length > 0 ? 'Về sau giờ tan chiều' : 'Về buổi trưa', minute: main + 18 });
  if (train.size > 0 && b.team.chieu[1] > main) out.push({ label: 'Về sau ca chiều đội tuyển', minute: b.team.chieu[1] + 12 });
  if (nightsToday(state).length > 0) out.push({ label: 'Chuyến muộn sau lớp tối', minute: NIGHT_END + 5 });
  return out;
}

function placeOf(state: SchoolState, site: Site, s: Student, minute: number, h: Hours, wet: boolean, late: ReadonlySet<string>): Place {
  const has = (id: HallId) => hallLevel(site.dorm, id) > 0, shift = hashId(s.id, 440) * 40, block = Math.floor((minute + shift) / 40), r = hashId(`${s.id}${state.date}${block}`, 441), home = berthOf(state, s), shared = home?.rank.sharedBath === true && bathLevel(site.dorm, home.room.floor) > 0;
  const pick = (list: readonly (readonly [Place, number])[]): Place => { let left = r; for (const [p, share] of list) { if (left < share) return p !== 'phong' && p !== 'tam' && !has(p as HallId) ? 'phong' : p === 'tam' && !shared ? 'phong' : (p === 'san' || p === 'phoi_do') && wet ? 'phong' : p; left -= share; } return 'phong'; };
  const evening = (): Place => (late.has(s.id) && h.school && minute < NIGHT_END + 6 ? 'ngoai' : minute < 1150 ? pick([['nha_an', 0.5], ['tam', 0.22]]) : minute < 1170 ? pick([['sinh_hoat', 0.4], ['tap_hoa', 0.1]]) : pick([['tu_hoc', 0.42], ['sinh_hoat', 0.12], ['tap_hoa', 0.06], ['tam', 0.05]]));
  if (h.school) {
    const lag = hashId(s.id, 442) * 5;
    if (minute < h.out - WALK) return pick([['nha_an', 0.45], ['tam', 0.3]]);
    if (minute >= h.out - WALK && minute < h.back + WALK && isAbsent(state, s)) return 'phong';
    if (minute < h.out - 5 + lag) return 'di';
    if (minute < h.back) return 'ngoai';
    if (late.has(s.id)) return 'ngoai';
    if (minute < h.back + WALK - 5 + lag) return 've';
    return minute < 1080 ? pick([['san', 0.3], ['tam', 0.14], ['giat_ui', 0.08], ['phoi_do', 0.06], ['tap_hoa', 0.1], ['sinh_hoat', 0.08]]) : evening();
  }
  // Cuối tuần một phần các em về thăm nhà.
  if (hashId(`${s.id}${schoolWeek(state.date)}`, 443) < 0.3) return 'ngoai';
  if (minute < 480) return pick([['nha_an', 0.35], ['tam', 0.12]]);
  if (minute < 660) return pick([['tu_hoc', 0.28], ['san', 0.2], ['giat_ui', 0.1], ['phoi_do', 0.06], ['sinh_hoat', 0.12]]);
  if (minute < 740) return pick([['nha_an', 0.55]]);
  if (minute < 840) return 'phong';
  return minute < 1080 ? pick([['san', 0.24], ['sinh_hoat', 0.2], ['tu_hoc', 0.16], ['tap_hoa', 0.08], ['giat_ui', 0.06], ['tam', 0.06]]) : evening();
}

/** Ai đang ở đâu trong khu vào phút này. */
export function dwellersOf(state: SchoolState, siteId: string, minute: number, kind: DayKind): Dweller[] {
  const site = siteById(state, siteId);
  if (!site) return [];
  const out: Dweller[] = [], away = campusEmpty(state, kind), usual = hoursOf(state, site, kind), bells = bellsOf(state), stay = stayersOf(state), training = usual.school ? teamDay(state).train : new Set<string>(), wet = isRaining(weatherToday(state), minute);
  const used = new Map<string, number>(), take = (key: string): number => { const n = used.get(key) ?? 0; used.set(key, n + 1); return n; };
  const late = new Set(usual.school ? nightsToday(state).flatMap((n) => n.night.students) : []);
  const put = (s: Student, key: string, box: { x: number; y: number }, spot: Spot, home: boolean) => out.push({ id: s.id, student: s, role: 'hoc_sinh', x: box.x + spot.x, y: box.y + spot.y, base: box.y + (spot.base ?? spot.y), pose: spot.pose, facing: spot.facing, where: key, walking: false, home });
  if (!away) for (const s of residentsOf(state, siteId)) {
    const berth = berthOf(state, s);
    if (!berth || onBreak(state, s)) continue;
    // Em ôn đội tuyển về chuyến sau.
    const h = training.has(s.id) ? { ...usual, back: Math.max(usual.back, bells.team.chieu[1] + 18) } : stay && !stay.has(s.id) ? { ...usual, back: bells.noon + 18 } : usual;
    let place = placeOf(state, site, s, minute, h, wet, late);
    if (place === 'ngoai') continue;
    if (place === 'di' || place === 've') {
      // Đi bộ giữa cửa nhà với cổng, hoặc với chỗ xe buýt đỗ.
      const lag = hashId(s.id, 442) * 5, target = site.land.kind === 'xa' ? STOP_X + hashId(s.id, 444) * 90 : 20, start = place === 'di' ? h.out - WALK : h.back + lag, t = Math.max(0, Math.min(1, (minute - start - (place === 'di' ? lag : 0)) / (WALK - 5))), k = place === 'di' ? t : 1 - t;
      const x = DOOR_X + (target - DOOR_X) * k, y = 704 + hashId(s.id, 445) * 22;
      out.push({ id: s.id, student: s, role: 'hoc_sinh', x, y, base: y, pose: t > 0 && t < 1 ? 'walk' : 'idle', facing: place === 'di' ? -1 : 1, where: 'duong', walking: true, home: false });
      continue;
    }
    const spots = place === 'phong' ? null : HALL_SPOTS[place];
    if (place !== 'phong' && spots) {
      // Phòng tắm: nam đứng nửa bên trái, nữ nửa bên phải, đúng biển treo.
      const half = place === 'tam' ? (s.gender === 'nam' ? BATH_MEN : BATH_WOMEN) : null, turn = take(half ? `tam:${berth.room.floor}:${s.gender}` : place), n = half ? half[turn] ?? -1 : turn, spot = spots[n];
      if (spot) {
        const box = place === 'tam' ? cellRect(berth.room.floor, 0) : place === 'san' ? { x: PLAN.courtX, y: 646 } : place === 'phoi_do' ? { x: PLAN.dryX, y: 596 } : cellRect(1, hallDef(place as HallId).slot - 1);
        put(s, `${place}${n}`, box, spot, true); continue;
      }
      place = 'phong';
    }
    const plan = ROOM_PLAN[berth.room.rank], resting = isAbsent(state, s) || minute < 400 || (minute >= 745 && minute < 840), list = resting ? plan.beds : plan.day, n = take(`${berth.room.id}${resting ? 'n' : ''}`), spot = list[n % list.length];
    if (spot) put(s, `${berth.room.id}${resting ? 'n' : ''}${n}`, cellRect(berth.room.floor, berth.room.slot), spot, true);
  }
  // Thầy cô Quản nhiệm trực từ chiều, 21 giờ đi một vòng các tầng.
  const keeper = keeperOf(state), floors = livingFloors(site.land);
  if (keeper && !away && site.no === 1 && (minute < usual.out || minute >= 1050 || !usual.school)) {
    const round = minute >= NIGHT_END, floor = floors[Math.min(floors.length - 1, Math.floor((minute - NIGHT_END) / (30 / floors.length)))] ?? 2, t = (minute % 10) / 10, box = cellRect(1, 0);
    out.push({ id: keeper.id, student: null, role: 'quan_nhiem', x: round ? PLAN.roomsX + 60 + t * 1300 : box.x + 72, y: round ? cellRect(floor, 0).y + ROOM_H + 26 : box.y + (hallLevel(site.dorm, 'truc') > 0 ? 190 : 214), base: round ? cellRect(floor, 0).y + ROOM_H + 26 : box.y + 190, pose: round ? 'walk' : 'read', facing: 1, where: round ? `tuan${floor}` : 'truc', walking: round, home: true });
  }
  const crew = (role: 'bep_ktx' | 'tap_hoa_ktx', hall: 'nha_an' | 'tap_hoa', as: 'bep' | 'tap_hoa', x: number, y: number, open: boolean) => { const w = state.workers.filter((m) => m.role === role)[site.no - 1]; if (w && open && !away && hallLevel(site.dorm, hall) > 0) { const box = cellRect(1, hallDef(hall).slot - 1); out.push({ id: w.id, student: null, role: as, x: box.x + x, y: box.y + y, base: box.y + y, pose: 'idle', facing: 1, where: hall, walking: false, home: true }); } };
  crew('bep_ktx', 'nha_an', 'bep', 88, 122, minute < 460 || (minute > 600 && minute < 780) || minute > 990);
  crew('tap_hoa_ktx', 'tap_hoa', 'tap_hoa', 96, 142, minute < 430 || minute > 960 || !usual.school);
  return out;
}
/** Xe buýt đậu trước cổng khu xa trường: đón sáng, trả chiều và chuyến muộn. */
export function busesAt(state: SchoolState, site: Site, minute: number, kind: DayKind): BusView[] {
  if (site.land.kind !== 'xa' || campusEmpty(state, kind)) return [];
  const riders = busRiders(state).length, runs = busTimes(state, kind);
  if (riders === 0 || runs.length === 0) return [];
  const out: BusView[] = [];
  state.campus.buses.slice(0, 3).forEach((bus, i) => {
    for (const [n, run] of runs.entries()) {
      // Chuyến sáng đợi các em lên rồi mới chạy; chuyến về thả xong là đi.
      const stay = n === 0 ? 14 : 8, come = (n === 0 ? run.minute - stay : run.minute - 2) + i, leave = come + stay, stop = STOP_X - 120 + i * 190;
      if (minute < come - 5 || minute > leave + 6) continue;
      const x = minute < come ? stop + (come - minute) * 320 : minute > leave ? stop - (minute - leave) * 320 : stop;
      out.push({ x, seats: bus.seats, moving: minute < come || minute > leave, dir: -1 });
    }
  });
  return out;
}
export const roomName = (cell: Cell): string => {
  const { what } = cell;
  switch (what.kind) {
    case 'room': return `Phòng ${what.id}, hạng ${rankDef(what.rank).name}`;
    case 'bath': return what.level > 0 ? `Phòng tắm chung Tầng ${what.floor}, bậc ${what.level}` : `Chỗ xây Phòng tắm chung Tầng ${what.floor}`;
    case 'free': return `Ô trống Tầng ${what.floor}, bấm để xây`;
    default: return what.level > 0 ? `${hallDef(what.id).name}, bậc ${what.level}` : `Chỗ xây ${hallDef(what.id).name}`;
  }
};
