import { GAME_CONFIG } from '../config/gameConfig';
import { BATH, DORM_RANKS, HALLS, LANDS, hallDef, landDef, rankDef, type RankDef } from '../data/campus';
import type { Campus, DormRoom, DormSite, HallId, Land, SchoolState, Student, Teacher } from '../types';
import { addDays, diffDays } from '../utils/date';
import { clamp } from '../utils/format';
import { hashId } from './hash';
import { postHolder } from './posts';
import { service } from './workers';
import { isCold, isHot, weatherOn, weatherToday } from './weather';
import { placeInfo } from './place';

/** Phần nhẹ của khu Ký túc xá: ai ở đâu, sống ra sao. Các bộ máy khác chỉ cần tới đây. */
export const C = GAME_CONFIG.campus;
/** Mã trộn 420–459 dành cho khu Ký túc xá. */
export const campusSalt = (n: number): number => 420 + n;
export const freshCampus = (): Campus => ({ lands: [], buses: [], aid: 'giam', thanks: 0, log: [] });

type CampusState = Pick<SchoolState, 'campus'>;
export interface Site { land: Land; dorm: DormSite; /** "KTX Cơ sở 1". */ name: string; no: number }
export const sitesOf = (state: CampusState): Site[] => state.campus.lands.flatMap((land) => (land.dorm ? [{ land, dorm: land.dorm }] : [])).map((s, i) => ({ ...s, no: i + 1, name: `KTX Cơ sở ${i + 1}` }));
export const siteById = (state: CampusState, id: string | null | undefined): Site | null => sitesOf(state).find((s) => s.land.id === id) ?? null;
export const onCampus = (s: Student): boolean => s.lodging?.site !== undefined;
export const siteBeds = (dorm: DormSite): number => dorm.rooms.reduce((sum, r) => sum + rankDef(r.rank).beds, 0);
export const hallLevel = (dorm: DormSite, id: HallId): number => dorm.halls[id] ?? 0;
export const bathLevel = (dorm: DormSite, floor: number): number => dorm.baths[floor] ?? 0;
/** Bậc cao nhất của một khu chung trong mọi cơ sở. */
export const bestHall = (state: CampusState, id: HallId): number => sitesOf(state).reduce((best, s) => Math.max(best, hallLevel(s.dorm, id)), 0);
/** Tầng phòng ở tính từ Tầng 2. */
export const livingFloors = (land: Land): number[] => Array.from({ length: landDef(land.kind).floors }, (_, i) => i + 2);

/** Danh sách nội trú xếp theo khu và theo phòng; giữ sẵn tới khi danh sách học sinh đổi. */
interface Roll { bySite: Map<string, Student[]>; byRoom: Map<string, Student[]>; total: number }
const rolls = new WeakMap<readonly Student[], Roll>();
export function rollOf(state: Pick<SchoolState, 'students'>): Roll {
  let roll = rolls.get(state.students);
  if (!roll) {
    roll = { bySite: new Map(), byRoom: new Map(), total: 0 };
    for (const s of state.students) {
      const { site, room } = s.lodging ?? {};
      if (site === undefined || room === undefined) continue;
      roll.total++;
      for (const [map, key] of [[roll.bySite, site], [roll.byRoom, `${site}/${room}`]] as const) { const list = map.get(key); if (list) list.push(s); else map.set(key, [s]); }
    }
    rolls.set(state.students, roll);
  }
  return roll;
}
export const residentsOf = (state: Pick<SchoolState, 'students'>, siteId: string): Student[] => rollOf(state).bySite.get(siteId) ?? [];
export const matesIn = (state: Pick<SchoolState, 'students'>, siteId: string, roomId: string): Student[] => rollOf(state).byRoom.get(`${siteId}/${roomId}`) ?? [];

export interface Berth { site: Site; room: DormRoom; rank: RankDef }
export function berthOf(state: CampusState, s: Student): Berth | null {
  if (!s.lodging?.site) return null;
  const site = siteById(state, s.lodging.site), room = site?.dorm.rooms.find((r) => r.id === s.lodging?.room);
  return site && room ? { site, room, rank: rankDef(room.rank) } : null;
}

/** Giáo viên Quản nhiệm được bổ nhiệm; thầy cô nghỉ tạm mà có người dạy thay thì người thay trực luôn. */
export function keeperOf(state: Pick<SchoolState, 'posts' | 'teachers' | 'level'>): Teacher | null {
  const own = postHolder(state, 'quan_nhiem');
  if (own) return own;
  const away = state.teachers.find((t) => t.id === state.posts.quan_nhiem && t.suspended);
  return (away && state.teachers.find((t) => t.contract.coverFor === away.id)) ?? null;
}
/** Kỷ cương ban đêm, 0–1: thầy cô Quản nhiệm và Phòng Trực. */
export const nightOrder = (state: SchoolState, dorm: DormSite): number => clamp((keeperOf(state) ? 0.25 + (keeperOf(state)?.stats.kyLuat ?? 0) / 250 : 0) + (hallLevel(dorm, 'truc') > 0 ? 0.12 + hallLevel(dorm, 'truc') * 0.03 : 0), 0, 0.95);

/** Mưa hoặc nồm từ hai ngày trở lên trong ba ngày gần đây. */
export function dampSpell(state: Pick<SchoolState, 'seed' | 'place' | 'date'>): boolean {
  const region = placeInfo(state.place).region;
  return [0, -1, -2].filter((d) => weatherOn(state.seed, region, addDays(state.date, d)).rain !== null).length >= 2;
}

// ---------------------------------------------------------------------------
// Sức chứa
// ---------------------------------------------------------------------------

export const hallServes = (id: HallId, level: number): number => (level <= 0 ? 0 : hallDef(id).serves[0] + hallDef(id).serves[1] * (level - 1));
export const bathServes = (level: number): number => (level <= 0 ? 0 : BATH.serves[level - 1] ?? 0);
/** Số em dùng Phòng tắm chung của một tầng. */
export function bathUsers(state: Pick<SchoolState, 'students'>, site: Site, floor: number): number {
  return site.dorm.rooms.filter((r) => r.floor === floor && rankDef(r.rank).sharedBath).reduce((sum, r) => sum + matesIn(state, site.land.id, r.id).length, 0);
}
/** Tầng có phòng Phổ thông hoặc Khá mà chưa có Phòng tắm chung. */
export const floorsWithoutBath = (dorm: DormSite): number[] => [...new Set(dorm.rooms.filter((r) => rankDef(r.rank).sharedBath && bathLevel(dorm, r.floor) === 0).map((r) => r.floor))].sort((a, b) => a - b);
/** Độ chen chúc của một chỗ dùng chung: 1 là vừa đủ, thiếu hẳn thì tính là 2,2. */
const load = (users: number, serves: number): number => (users === 0 ? 0 : serves === 0 ? 2.2 : users / serves);
export const bathLoad = (state: Pick<SchoolState, 'students'>, site: Site, floor: number): number => load(bathUsers(state, site, floor), bathServes(bathLevel(site.dorm, floor)));
/** Số em cần tới một khu chung. */
export function hallUsers(state: Pick<SchoolState, 'students'>, site: Site, id: HallId): number {
  const living = residentsOf(state, site.land.id);
  if (id !== 'phoi_do' && id !== 'giat_ui') return id === 'tu_hoc' || id === 'sinh_hoat' ? Math.round(living.length * 0.5) : living.length;
  const shared = new Set(site.dorm.rooms.filter((r) => rankDef(r.rank).sharedLaundry).map((r) => r.id));
  return living.filter((s) => shared.has(s.lodging?.room ?? '')).length;
}
export const hallLoad = (state: Pick<SchoolState, 'students'>, site: Site, id: HallId): number => load(hallUsers(state, site, id), hallServes(id, hallLevel(site.dorm, id)));
/** Khu chung có rồi thì giúp được bao nhiêu phần: đông quá sức chứa thì giảm dần. */
const reach = (state: SchoolState, site: Site, id: HallId): number => (hallLevel(site.dorm, id) === 0 ? 0 : Math.min(1, 1 / Math.max(1, hallLoad(state, site, id))));

// ---------------------------------------------------------------------------
// Xe buýt
// ---------------------------------------------------------------------------

/** Em ở khu xa trường phải đi xe buýt của trường. */
export const busRiders = (state: Pick<SchoolState, 'campus' | 'students'>): Student[] => sitesOf(state).filter((s) => s.land.kind === 'xa').flatMap((s) => residentsOf(state, s.land.id));
/** Mỗi xe chạy kịp hai chuyến trước giờ truy bài. */
export const busSeats = (state: CampusState): number => state.campus.buses.reduce((sum, b) => sum + b.seats, 0) * C.busRuns;
/** Phần các em không có chỗ trên xe, 0–1. */
export function busShortage(state: Pick<SchoolState, 'campus' | 'students'>): number {
  const riders = busRiders(state).length;
  return riders === 0 ? 0 : clamp(1 - busSeats(state) / riders, 0, 1);
}

// ---------------------------------------------------------------------------
// Đời sống của một em
// ---------------------------------------------------------------------------

export interface Feeling { text: string; value: number }
/** Còn bao nhiêu ngày nữa thì tân sinh hết nhớ nhà; 0 là đã quen. */
export function homesickDays(state: SchoolState, s: Student): number {
  if (!s.lodging || !s.classId?.startsWith('10')) return 0;
  const site = siteById(state, s.lodging.site), lv = site ? hallLevel(site.dorm, 'sinh_hoat') : 0;
  const span = Math.max(8, (lv > 0 ? 45 - lv * 4 : 60) - (s.nature.open === 'ngoai' ? 8 : 0));
  return Math.max(0, span - diffDays(s.lodging.since, state.date));
}
/** Những điều làm em ở Ký túc xá vui hay buồn hôm nay. */
export function feelingsOf(state: SchoolState, s: Student, berth = berthOf(state, s)): Feeling[] {
  if (!berth) return [];
  const { site, room, rank } = berth, { dorm } = site, w = weatherToday(state), out: Feeling[] = [];
  const add = (text: string, value: number) => { if (Math.abs(value) >= 0.05) out.push({ text, value: Math.round(value * 10) / 10 }); };
  add(`Phòng ${rank.name}`, rank.comfort);
  if (isHot(w) && !rank.hotProof) add('Nắng nóng, phòng chỉ có quạt trần', -1.6);
  const bath = bathLevel(dorm, room.floor);
  if (rank.sharedBath) {
    const queue = bathLoad(state, site, room.floor);
    if (bath === 0) add('Tầng chưa có Phòng tắm chung', -2.6); else if (queue > 1) add('Xếp hàng phòng tắm lâu', -Math.min(2, (queue - 1) * 2.4)); else if (bath >= BATH.fresh) add('Phòng tắm chung sạch sẽ', 0.7);
    if (w.temp < C.freeze && bath > 0 && bath < BATH.hot) add('Trời rét phải tắm nước lạnh', -1.4);
  } else if (!rank.dampProof) add('Phòng tắm khép kín', 0.4);
  if (rank.sharedLaundry) {
    const dryer = hallLevel(dorm, 'giat_ui') >= C.dryer, lines = hallLoad(state, site, 'phoi_do');
    if (dampSpell(state) && !dryer) add('Quần áo phơi mãi không khô', lines > 1 ? -1.3 : -0.8);
    else if (lines > 1.4) add('Thiếu chỗ phơi đồ', -0.5);
    add('Khu Giặt ủi chung', reach(state, site, 'giat_ui') * (isCold(w) ? 1 : 0.5));
  }
  const meals = hallLoad(state, site, 'nha_an'), cook = service(state, 'bep_ktx');
  if (hallLevel(dorm, 'nha_an') === 0) add('Chưa có nhà ăn, ăn uống tạm bợ', -2); else if (meals > 1.05) add('Nhà ăn quá đông', -Math.min(1.4, (meals - 1) * 1.8)); else add(cook < 0.4 ? 'Bếp thiếu người nấu' : 'Ba bữa cơm nóng', cook < 0.4 ? -0.8 : 0.4 + cook * 0.8);
  add('Phòng Sinh hoạt chung', reach(state, site, 'sinh_hoat') * (0.5 + hallLevel(dorm, 'sinh_hoat') * 0.08));
  add('Quầy Tạp hóa', reach(state, site, 'tap_hoa') * 0.4 * (service(state, 'tap_hoa_ktx') > 0 ? 1 : 0));
  add('Sân chơi nội khu', reach(state, site, 'san') * (0.3 + hallLevel(dorm, 'san') * 0.05));
  if (homesickDays(state, s) > 0) add('Nhớ nhà', -1.5);
  if (rank.beds === 1 && hallLevel(dorm, 'sinh_hoat') === 0) add('Ở một mình, ít người nói chuyện', -0.9);
  if (s.nature.open === 'noi' && rank.beds <= 2) add('Hợp với em ưa yên tĩnh', 0.5);
  if (site.land.kind === 'xa' && stranded(state, s)) add('Không có chỗ trên xe buýt', -2.2);
  if (s.lodging?.aid) add(s.lodging.aid === 'mien' ? 'Được miễn phí nội trú' : 'Được giảm phí nội trú', s.lodging.aid === 'mien' ? 1.2 : 0.7);
  return out;
}
export const comfortOf = (state: SchoolState, s: Student, berth = berthOf(state, s)): number => feelingsOf(state, s, berth).reduce((sum, f) => sum + f.value, 0);
/** Hôm nay em này có bị hụt chỗ trên xe không; mỗi ngày một nhóm khác nhau. */
export function stranded(state: Pick<SchoolState, 'campus' | 'students' | 'date'>, s: Student): boolean {
  const site = siteById(state, s.lodging?.site);
  return site?.land.kind === 'xa' && hashId(s.id + state.date, campusSalt(1)) < busShortage(state);
}

/** Cộng thêm vào khả năng đi muộn, ngủ gật trong ngày (phần trăm). */
export function campusSlip(state: Pick<SchoolState, 'campus' | 'students' | 'date'>, s: Student, what: 'di_muon' | 'ngu_gat'): number {
  const berth = berthOf(state, s);
  if (!berth) return 0;
  const queue = berth.rank.sharedBath ? bathLoad(state, berth.site, berth.room.floor) : 0;
  if (what === 'ngu_gat') return berth.rank.beds >= 8 ? 0.3 : berth.rank.beds === 1 ? -0.4 : 0;
  return (stranded(state, s) ? C.lateNoBus : 0) + (queue > 1 ? Math.min(7, (queue - 1) * 6) : 0) + (hallLevel(berth.site.dorm, 'nha_an') === 0 ? 0.8 : 0);
}
/** Hệ số nghỉ ốm của em ở nội trú. */
export function campusSick(state: SchoolState, s: Student): number {
  const berth = berthOf(state, s);
  if (!berth) return 1;
  const { site, room, rank } = berth, w = weatherToday(state), cold = w.temp < C.freeze && rank.sharedBath && bathLevel(site.dorm, room.floor) < BATH.hot;
  return rank.sick * (cold ? 1.35 : 1) * (hallLevel(site.dorm, 'san') > 0 ? 1 - (0.06 + hallLevel(site.dorm, 'san') * 0.02) : 1) * (hallLevel(site.dorm, 'truc') > 0 ? 0.88 : 1);
}

// ---------------------------------------------------------------------------
// Tác động lên cả trường
// ---------------------------------------------------------------------------

const joys = new WeakMap<SchoolState, number>();
/** Trung bình mức dễ chịu của các em nội trú. */
export function averageComfort(state: SchoolState, siteId?: string): number {
  if (siteId === undefined) { const kept = joys.get(state); if (kept !== undefined) return kept; }
  const list = siteId === undefined ? sitesOf(state).flatMap((s) => residentsOf(state, s.land.id)) : residentsOf(state, siteId);
  const value = list.length === 0 ? 0 : list.reduce((sum, s) => sum + comfortOf(state, s), 0) / list.length;
  if (siteId === undefined) joys.set(state, value);
  return value;
}
/** Hạnh phúc toàn trường cộng, trừ từ khu nội trú, theo tỉ lệ em ở nội trú. */
export function campusJoy(state: SchoolState): number {
  const { total } = rollOf(state);
  return total === 0 ? 0 : clamp(averageComfort(state) * Math.min(1, (total / state.students.length) * 3) * C.joy, -4, C.joyMax);
}
/** Uy tín nhờ khu Ký túc xá đàng hoàng, tính như một bậc phòng từ 0 tới 10. */
export function campusLevel(state: CampusState): number {
  const sites = sitesOf(state).filter((s) => s.dorm.rooms.length > 0);
  if (sites.length === 0) return 0;
  return Math.max(...sites.map(({ dorm }) => clamp(Math.round(HALLS.reduce((sum, h) => sum + hallLevel(dorm, h.id), 0) / HALLS.length + dorm.rooms.reduce((sum, r) => sum + rankDef(r.rank).fame, 0)), 1, 10)));
}

/** Phí nội trú một em đóng mỗi tháng. */
export const feeOf = (state: CampusState, s: Student): number => { const rank = berthOf(state, s)?.rank; return rank ? rank.fee * (s.lodging?.aid === 'mien' ? 0 : s.lodging?.aid === 'giam' ? C.half : 1) : 0; };
export interface Budget { fees: number; shop: number; rooms: number; food: number; buses: number }
/** Thu và chi mỗi tháng của các khu Ký túc xá. */
export function campusBudget(state: Pick<SchoolState, 'campus' | 'students' | 'level' | 'rooms' | 'workers'>): Budget {
  const sites = sitesOf(state), living = sites.flatMap((s) => residentsOf(state, s.land.id)), round = (n: number) => Math.round(n / 1000) * 1000;
  const keep = (level: number) => 0.8 + level * 0.2;
  const selling = service(state, 'tap_hoa_ktx');
  return {
    fees: round(living.reduce((sum, s) => sum + feeOf(state, s), 0)),
    shop: round(sites.reduce((sum, s) => { const lv = hallLevel(s.dorm, 'tap_hoa'); return sum + (lv > 0 ? Math.min(residentsOf(state, s.land.id).length, hallServes('tap_hoa', lv)) * (C.shop + lv * C.shopStep) * selling : 0); }, 0)),
    rooms: round(sites.reduce((sum, { dorm }) => sum + dorm.rooms.reduce((n, r) => n + rankDef(r.rank).upkeep, 0) + Object.values(dorm.baths).reduce((n, lv) => n + BATH.upkeep * keep(lv), 0) + HALLS.reduce((n, h) => n + (hallLevel(dorm, h.id) > 0 ? h.upkeep * keep(hallLevel(dorm, h.id)) : 0), 0), 0)),
    food: round(sites.reduce((sum, s) => sum + (hallLevel(s.dorm, 'nha_an') > 0 ? residentsOf(state, s.land.id).length * C.meals : 0), 0)),
    buses: state.campus.buses.reduce((sum, b) => sum + (b.seats === 45 ? 18 : 13) * 1_000_000, 0),
  };
}
export { DORM_RANKS, LANDS };
