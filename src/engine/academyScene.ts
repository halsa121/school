import { CAR_COLORS, CAR_KINDS, carDoor, type CarKind } from '../data/familyCars';
import type { Costume, Pose } from '../art/character';
import type { Academy, AcademyUniform, Appearance, ForeignMentor, Heir, SchoolState } from '../types';
import { academyOf, mentorTitle, roomName } from './academy';
import { GARDEN_SPOTS, MANOR, SALON_SPOTS, TEACH_SPOTS, hallX, manorRight, salonCells, type SalonCell, type SalonId, type Spot } from './academyPlan';
import { todayKind } from './dayEngine';
import { hashId } from './hash';
import { weekdayIndex } from './timetable';
import { isRaining, weatherToday } from './weather';

/** Mã khu vực của Học viện trên nút chuyển khu. */
export const ACADEMY_AREA = 'hoc_vien';

export type GuestRole = 'hoc_sinh' | 'co_van' | 'giao_vien' | 'quan_gia' | 'phuc_vu' | 'tai_xe' | 'lam_vuon' | 'gac_cong';
export interface Guest {
  id: string; role: GuestRole; heir: Heir | null; mentor: ForeignMentor | null;
  x: number; y: number; base: number; pose: Pose; facing: 1 | -1;
  /** Đổi chỗ thì hình mờ dần rồi hiện lại; đang đi thì chạy liền. */
  where: string; walking: boolean; sunk?: number;
}
export interface Ride { id: string; kind: CarKind; color: number; x: number; moving: boolean; /** Cửa sau đang mở. */ open: boolean }

/** Giờ giấc ở Học viện, tính bằng phút trong ngày. */
export const ACADEMY_HOURS = { come: 430, study: 485, rest: 580, again: 600, lunch: 690, after: 780, clubs: 860, home: 935 } as const;
const H = ACADEMY_HOURS;
/** Xe đi từng tốp ba chiếc: tốp trước lăn bánh thì tốp sau vào. */
const TROOP = 3, EVERY = 6, STAY = 2.4, RUN = 2.6, MOST = 24, GAP = 205, FAR_LEFT = -140, FAR_RIGHT = MANOR.width + 140;
const STROLL = 2.4, CURB_Y = 729;
const stopX = (i: number): number => hallX - 190 - (i % TROOP) * GAP;

/** Học viện có học hôm nay không: thứ Hai đến thứ Sáu, theo lịch nghỉ của trường chính. */
export function academyOpenToday(state: SchoolState): boolean {
  const kind = todayKind(state), day = weekdayIndex(state.date);
  return day >= 0 && day <= 4 && kind !== 'off' && kind !== 'summer';
}

interface Trip { car: number; riders: Heir[]; stop: number; morning: number; evening: number }
const tripsOf = (() => {
  let last: { pupils: Heir[]; trips: Trip[]; of: Map<string, Trip> } | null = null;
  return (a: Academy): { pupils: Heir[]; trips: Trip[]; of: Map<string, Trip> } => {
    if (last?.pupils === a.pupils) return last;
    const list = [...a.pupils].sort((p, q) => hashId(p.id, 830) - hashId(q.id, 830)), count = Math.min(MOST, list.length), of = new Map<string, Trip>();
    const trips = Array.from({ length: count }, (_, i): Trip => ({ car: list[i]?.car ?? i, riders: list.filter((_h, n) => n % count === i), stop: stopX(i), morning: H.come + Math.floor(i / TROOP) * EVERY, evening: H.home + Math.floor(i / TROOP) * EVERY }));
    for (const t of trips) for (const h of t.riders) of.set(h.id, t);
    return (last = { pupils: a.pupils, trips, of });
  };
})();
const carKind = (car: number): CarKind => { const kinds: readonly CarKind[] = ['sedan', 'limousine', 'suv', 'sedan', 'co_dien', 'mui_tran', 'chuyen_co', 'suv', 'sedan', 'limousine']; return kinds[Math.abs(car) % kinds.length] ?? 'sedan'; };
/** Xe nhà của một em, để ghi trên thẻ học sinh. */
export function familyCar(h: Pick<Heir, 'car'>): { kind: CarKind; color: number; name: string } {
  const kind = carKind(h.car), colors = CAR_COLORS[kind];
  return { kind, color: colors[Math.floor(Math.abs(h.car) / 10) % colors.length] ?? 0x23252e, name: CAR_KINDS.find((k) => k.id === kind)?.name ?? '' };
}
const ease = (t: number): number => 1 - (1 - t) * (1 - t);
/** Những chiếc xe đang có mặt trên đường vào sảnh. */
export function ridesAt(state: SchoolState, minute: number): Ride[] {
  const a = academyOf(state);
  if (!a || !academyOpenToday(state)) return [];
  return tripsOf(a).trips.flatMap((t, i): Ride[] => {
    const own = familyCar(t);
    for (const come of [t.morning, t.evening]) {
      const since = minute - come;
      if (since < -RUN || since > STAY + RUN) continue;
      // Ba xe nối đuôi nhau cả lúc vào lẫn lúc ra, nên cộng cùng một quãng đường.
      const x = since < 0 ? t.stop + (FAR_LEFT - hallX + 190) * (1 - ease(1 + since / RUN)) : since > STAY ? t.stop + (FAR_RIGHT - hallX + 190 + GAP * 2) * ((since - STAY) / RUN) ** 2 : t.stop;
      return [{ id: `xe-hv-${i}`, ...own, x, moving: since < 0 || since > STAY, open: since > 0.25 && since < STAY - 0.25 }];
    }
    return [];
  });
}

const seatOf = (cell: SalonCell, n: number): { spot: Spot; where: string } | null => {
  const spot = SALON_SPOTS[cell.salon][n];
  return spot ? { spot: { ...spot, x: cell.x + spot.x, y: cell.y + spot.y }, where: `${cell.key}#${n}` } : null;
};
const CLUBS: readonly SalonId[] = ['ho_boi', 'hoa_nhac', 'thu_vien', 'phong_nghi', 'trung_bay', 'thien_van', 'ngon_ngu', 'tu_van'];
/** Phòng chuyên mà một nửa lớp sang học ở từng tiết. */
const LABS: readonly SalonId[] = ['ngon_ngu', 'thu_vien', 'hoa_nhac', 'ho_boi', 'tu_van'];

/** Xếp chỗ cả ngày cho học sinh và người làm việc ở Học viện; cùng một phút thì luôn ra cùng một cảnh. */
export function guestsAt(state: SchoolState, minute: number): Guest[] {
  const a = academyOf(state);
  if (!a) return [];
  const open = academyOpenToday(state), raining = isRaining(weatherToday(state), minute), cells = salonCells(a.streams), out: Guest[] = [];
  const put = (id: string, role: GuestRole, spot: Spot, where: string, extra: Partial<Guest> = {}): void => { out.push({ id, role, heir: null, mentor: null, x: spot.x, y: spot.y, base: spot.y, pose: spot.pose, facing: spot.facing, where, walking: false, ...(spot.sunk === undefined ? {} : { sunk: spot.sunk }), ...extra }); };
  const inRoom = (cell: SalonCell, spot: Spot): Spot => ({ ...spot, x: cell.x + spot.x, y: cell.y + spot.y }), first = (salon: SalonId) => cells.find((c) => c.salon === salon);
  const used = new Map<string, number>();
  const take = (salon: SalonId): { spot: Spot; where: string } | null => {
    for (const cell of cells) {
      if (cell.salon !== salon) continue;
      const n = used.get(cell.key) ?? 0, seat = seatOf(cell, n);
      if (seat) { used.set(cell.key, n + 1); return seat; }
    }
    return null;
  };
  let lawn = 0;
  const garden = (): { spot: Spot; where: string } | null => { const n = lawn, spot = GARDEN_SPOTS[n]; if (!spot || raining) return null; lawn++; return { spot, where: `vuon#${n}` }; };

  if (open) {
    const { of } = tripsOf(a), study = (minute >= H.study && minute < H.rest) || (minute >= H.again && minute < H.lunch) || (minute >= H.after && minute < H.clubs);
    const block = minute < H.rest ? 0 : minute < H.lunch ? 1 : 2, sitting = minute < (H.lunch + H.after) / 2 ? 0 : 1, busy = new Set<string>();
    const rooms = new Map<number, number>();
    for (const h of [...a.pupils].sort((p, q) => hashId(p.id, 831) - hashId(q.id, 831))) {
      const trip = of.get(h.id);
      if (!trip) continue;
      const nth = trip.riders.indexOf(h), lag = nth * 0.28, out0 = trip.morning + 0.5 + lag, go = trip.evening + 0.4 - STROLL + lag, door = trip.stop + carDoor(familyCar(trip).kind), steps = { x: hallX + (nth % 2 ? 14 : -12), y: MANOR.stairY };
      const walk = (t: number, home: boolean): void => {
        const k = Math.max(0, Math.min(1, home ? 1 - t : t)), x = door + (steps.x - door) * k, y = CURB_Y + (steps.y - CURB_Y) * k, right = steps.x >= door !== home;
        put(h.id, 'hoc_sinh', { x, y, pose: t >= 1 && home ? 'idle' : 'walk', facing: right ? 1 : -1 }, 'duong', { heir: h, walking: true });
      };
      if (minute < out0 || minute >= go + STROLL) continue;
      if (minute < out0 + STROLL) { walk((minute - out0) / STROLL, false); continue; }
      if (minute >= go) { walk((minute - go) / STROLL, true); continue; }
      const klass = h.room * 3 + h.grade - 10, own = cells.find((c) => c.klass === klass), nthIn = rooms.get(klass) ?? 0;
      rooms.set(klass, nthIn + 1);
      const desk = own ? seatOf(own, nthIn) : null, pick = (salt: number, list: readonly SalonId[]): SalonId => list[Math.floor(hashId(h.id + state.date, salt) * list.length)] ?? 'dai_sanh';
      let seat: { spot: Spot; where: string } | null = null;
      if (study) {
        // Mỗi tiết nửa lớp sang phòng chuyên, các lớp đổi phòng cho nhau.
        const lab = LABS[(klass * 2 + block + weekdayIndex(state.date)) % LABS.length] ?? 'thu_vien';
        seat = nthIn % 2 === (block + klass) % 2 ? take(lab) ?? desk : desk;
      } else if (minute >= H.lunch && minute < H.after) seat = hashId(h.id, 832) < 0.5 === (sitting === 0) ? take('phong_tiec') ?? take('phong_nghi') ?? take('dai_sanh') : (hashId(h.id, 833) < 0.4 ? garden() : null) ?? take(pick(834, ['phong_nghi', 'dai_sanh', 'thu_vien', 'trung_bay']));
      else if (minute >= H.clubs) seat = take(pick(835, CLUBS)) ?? (hashId(h.id, 836) < 0.5 ? garden() : null) ?? take('dai_sanh');
      else seat = (hashId(h.id + state.date, 837) < 0.35 ? garden() : null) ?? take(pick(838, ['dai_sanh', 'phong_nghi', 'trung_bay']));
      const at = seat ?? (desk && !busy.has(desk.where) ? desk : null);
      if (!at || busy.has(at.where)) continue;
      busy.add(at.where);
      put(h.id, 'hoc_sinh', at.spot, at.where, { heir: h });
    }
    if (minute >= H.come - 10 && minute < H.home + 40) {
      // Mỗi ban có người đứng đầu thì người ấy dạy ở phòng của ban mình.
      const post: Record<ForeignMentor['field'], SalonId> = { ngon_ngu: 'ngon_ngu', hoc_thuat: 'thu_vien', ho_so: 'tu_van' };
      for (const m of a.staff) { const cell = first(post[m.field]), spot = TEACH_SPOTS[post[m.field]]; if (cell && spot) put(m.id, 'co_van', inRoom(cell, spot), `${cell.key}#day`, { mentor: m }); }
      if (study) for (const cell of cells) {
        const spot = TEACH_SPOTS[cell.salon];
        if (!spot || out.some((g) => g.where === `${cell.key}#day`) || !out.some((g) => g.heir && g.where.startsWith(`${cell.key}#`))) continue;
        put(`hvgv-${cell.key}`, 'giao_vien', inRoom(cell, spot), `${cell.key}#day`);
      }
      for (const [i, t] of tripsOf(a).trips.entries()) for (const come of [t.morning, t.evening]) if (minute > come + 0.2 && minute < come + STAY - 0.2) put(`hvtx-${i}`, 'tai_xe', { x: t.stop + carDoor(familyCar(t).kind) + 24, y: CURB_Y - 2, pose: 'idle', facing: -1 }, `duong#${i}`);
      const greet = (minute >= H.come - 6 && minute < H.study) || minute >= H.home - 6, hall = first('dai_sanh');
      if (greet) put('hv-quan-gia', 'quan_gia', { x: hallX + 54, y: MANOR.stairY - 1, pose: raining ? 'umbrella' : Math.floor(minute / 3) % 3 === 0 ? 'wave' : 'idle', facing: -1 }, 'them');
      else if (hall) put('hv-quan-gia', 'quan_gia', inRoom(hall, { x: 168, y: 178, pose: 'hands_back', facing: 1 }), `${hall.key}#qg`);
      const feast = first('phong_tiec');
      if (feast && minute >= H.lunch - 30) for (const [n, x] of [[0, 22], [1, 226]] as const) put(`hv-phuc-vu-${n}`, 'phuc_vu', inRoom(feast, { x, y: 168 + n * 4, pose: 'hands_back', facing: n ? -1 : 1 }), `${feast.key}#pv${n}`);
    }
  }
  if (!raining && ((minute >= 330 && minute < 425) || (minute >= 990 && minute < 1050))) {
    const t = minute / 7, way = Math.floor(t) % 2 === 0, k = t % 1, near = MANOR.gardenX - 90, far = MANOR.gardenX + 260;
    put('hv-lam-vuon', 'lam_vuon', { x: way ? near + (far - near) * k : far - (far - near) * k, y: 698, pose: 'sweep', facing: way ? 1 : -1 }, 'vuon-quet', { walking: true });
  }
  if (minute >= 330 && minute < 1320) put('hv-gac-cong', 'gac_cong', { x: MANOR.gateX + 74, y: 700, pose: raining ? 'umbrella' : 'idle', facing: -1 }, 'cong');
  return out;
}

const ROLE_NAMES: Readonly<Record<Exclude<GuestRole, 'hoc_sinh' | 'co_van'>, string>> = { giao_vien: 'Giáo viên Học viện', quan_gia: 'Quản gia', phuc_vu: 'Người phục vụ', tai_xe: 'Bác tài', lam_vuon: 'Người làm vườn', gac_cong: 'Người gác cổng' };
export const guestName = (g: Guest): string => (g.heir ? g.heir.name : g.mentor ? mentorTitle(g.mentor) : g.role === 'hoc_sinh' || g.role === 'co_van' ? '' : ROLE_NAMES[g.role]);

const SALON_NAMES: Readonly<Record<SalonId, string>> = { dai_sanh: 'Đại sảnh', phong_tiec: 'Phòng tiệc', tu_van: 'Tư vấn du học', ngon_ngu: 'Phòng ngôn ngữ', ho_boi: 'Hồ bơi', thu_vien: 'Thư viện', hoa_nhac: 'Phòng hòa nhạc', lop: 'Lớp', phong_nghi: 'Phòng trà', trung_bay: 'Phòng trưng bày', thien_van: 'Đài thiên văn' };
export const salonName = (c: SalonCell): string => (c.klass === undefined ? SALON_NAMES[c.salon] : `Lớp ${roomName(10 + (c.klass % 3), Math.floor(c.klass / 3))}`);
export const MANOR_BOX = { x: MANOR.x - 10, w: manorRight - MANOR.x + 20 } as const;

/** Trang phục theo mùa: trời nóng mặc áo ngắn tay, trời lạnh khoác áo dạ, xuống hồ thì đồ thể thao. */
export function heirWear(state: SchoolState, g: Pick<Guest, 'sunk'>): Costume {
  const { temp } = weatherToday(state);
  return g.sunk !== undefined ? 'hv_the_thao' : temp < 18 ? 'hv_dong' : temp >= 29 ? 'hv_he' : 'hv_chinh';
}
/** Món đồ không đi cùng đồng phục Học viện. */
const LEFT_AT_HOME = new Set<string>(['ao_chong_nang', 'non_la', 'quat_nhua', 'the_hoc_sinh', 'bang_ten', 'huy_hieu_doan', 'tui_vai', 'mu_len', 'gang_tay', 'bang_do']);
const dressed = new WeakMap<Appearance, { uniform: AcademyUniform; look: Appearance }>();
/** Mặc đồng phục Học viện đang dùng vào diện mạo riêng của em. */
export function heirLook(look: Appearance, uniform: AcademyUniform): Appearance {
  const kept = dressed.get(look);
  if (kept?.uniform === uniform) return kept.look;
  const made = { look: { ...look, accessories: look.accessories.filter((x) => !LEFT_AT_HOME.has(x)), academy: uniform }, uniform };
  dressed.set(look, made);
  return made.look;
}
