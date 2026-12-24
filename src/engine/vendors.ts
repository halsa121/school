import { GAME_CONFIG } from '../config/gameConfig';
import { VENDORS, getVendor, type ShiftId, type VendorDef } from '../data/vendors';
import type { ClassId, SchoolState } from '../types';
import { formatVND } from '../utils/format';
import { diffDays } from '../utils/date';
import { clamp } from '../utils/format';
import { cooldownLeft, spend, type ActionResult } from './actions';
import { bellsOf } from './bells';
import { todayKind } from './dayEngine';
import { gatesOf } from './gates';
import { hashId } from './hash';
import { worldWidth } from './worldLayout';
import { isAbsent } from './learning';
import { hasNight } from './night';
import { placeInfo } from './place';
import type { DayKind } from './timetable';
import { isRaining, weatherToday, type Weather } from './weather';

/** Một quầy đang có mặt trước cổng ở phút này. */
export interface Stall {
  vendor: VendorDef;
  x: number;
  y: number;
  /** Đang đẩy hàng sang phải (1), sang trái (−1) hay đã bày hàng (0). */
  moving: 1 | 0 | -1;
  /** Phút dọn hàng. */
  until: number;
}
interface Post { vendor: VendorDef; x: number; home: number; from: number; until: number }

/** Ba chỗ trước hàng rào, chừa cổng, bốt trực và bến xe buýt. Chỗ thứ ba có khi trường đã đông. */
export const STALL_SPOTS = [385, 62, 517] as const;
/** Đứng trước gốc cây và bồn hoa để không bị che. */
export const STALL_Y = 716;
const HOME_X = -90;
/** Bước chân đẩy hàng, tính theo một phút trong trường. */
const PUSH_SPEED = 70;
/** Khách đứng chờ bên phải quầy, tính từ tâm quầy. */
export const CUSTOMER_SPOTS = [{ dx: 54, dy: 3 }, { dx: 78, dy: 6 }, { dx: 101, dy: 2 }, { dx: 66, dy: 14 }] as const;

/** Giờ bày hàng bám theo khung giờ của trường: sáng từ 30 phút trước truy bài tới tiết 1, trưa từ 10 phút trước trống tan buổi sáng tới 20 phút trước giờ vào ca chiều, tan học từ 15 phút trước giờ tan và kéo dài một tiếng, tối có lớp học thêm thì từ 20:45 tới 21:30. */
function hoursOf(state: SchoolState, kind: DayKind): Partial<Record<ShiftId, readonly [number, number]>> {
  if (kind === 'off' || kind === 'summer') return {};
  const { review, morning, noon, afternoon, leave } = bellsOf(state), sang = [review - 30, morning[0]?.[0] ?? review] as const, toi = hasNight(state) ? { toi: [1245, 1290] as const } : {};
  return kind === 'school' && afternoon.length > 0 ? { sang, trua: [noon - 10, Math.min(noon + 75, (afternoon[0]?.[0] ?? noon + 95) - 20)], chieu: [leave - 15, leave + 45], ...toi } : { sang, trua: [noon - 15, noon + 45], ...toi };
}
const SHIFTS: readonly ShiftId[] = ['sang', 'trua', 'chieu', 'toi'];

/** Có thêm cổng phụ thì hàng quán chia đều: cứ một quầy ở cổng chính lại một quầy ở mỗi cổng phụ. */
export function stallSpots(state: Pick<SchoolState, 'level' | 'rooms' | 'workers' | 'gateModes' | 'grounds'>): { x: number; home: number }[] {
  const main = STALL_SPOTS.slice(0, stallCount(state.level)).map((x) => ({ x, home: HOME_X })), right = worldWidth(state.grounds) + 90;
  const sides = gatesOf(state).filter((g) => g.id !== 'chinh').map((g) => [g.x + 156, g.x - 150].map((x) => ({ x, home: right })));
  const out = main.flatMap((spot, i) => [spot, ...sides.flatMap((s) => (s[i] ? [s[i]] : []))]);
  return out.slice(0, main.length + sides.length);
}
export const stallCount = (level: number): number => (level >= GAME_CONFIG.vendors.thirdSpotLevel ? 3 : 2);

function chance(v: VendorDef, shift: ShiftId, weather: Weather, wet: boolean, kind: DayKind): number {
  if (!v.shifts.includes(shift)) return 0;
  const mood = v.mood ?? {};
  // Trên 25°C bày đồ mát, dưới 18°C bày đồ nóng, ở giữa thì món nào cũng có. Áo mưa chỉ bày khi có mưa.
  const cool = (mood.hot ?? 1) > 1, warm = (mood.cold ?? 1) > 1;
  const air = v.id === 'ao_mua' ? 0 : weather.temp > 25 ? (warm ? (shift === 'sang' ? 0.35 : 0) : (mood.hot ?? 1) * (cool ? 2 : 0.7)) : weather.temp < 18 ? (cool ? 0 : (mood.cold ?? 1) * (warm ? 2 : 0.6)) : 1;
  if (wet) return mood.wet ?? 0;
  return air * (kind === 'ceremony' ? v.festive ?? 1 : v.festive ? 0.5 : 1);
}

const cache = new Map<string, Post[]>();
/** Ai bán ở đâu trong ngày, suy ra từ ngày và thời tiết nên không phải lưu. */
function postsOf(state: SchoolState): Post[] {
  const spots = stallSpots(state), key = `${state.seed}|${state.date}|${placeInfo(state.place).region}|${spots.map((s) => s.x).join()}|${state.saturdayMorningClasses}|${hasNight(state)}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const kind = todayKind(state), weather = weatherToday(state), hours = hoursOf(state, kind), posts: Post[] = [];
  // Sáng hàng này thì trưa, chiều hàng khác; chỉ khi không còn ai mới có người bán lại. Áo mưa thì buổi nào mưa cũng cần.
  const sold = new Set<string>();
  if (weather.kind !== 'bao') for (const shift of SHIFTS) {
    const open = hours[shift];
    if (!open) continue;
    const wet = weather.rain !== null && weather.rain[0] < open[1] && weather.rain[1] > open[0];
    const ranked = VENDORS.map((vendor) => {
      const weight = chance(vendor, shift, weather, wet, kind);
      return { vendor, score: weight > 0 ? hashId(`${vendor.id}|${state.date}|${state.seed}|${shift}`, 90) ** (1 / weight) : 0 };
    }).filter((r) => r.score > 0).sort((a, b) => Number(sold.has(a.vendor.id)) - Number(sold.has(b.vendor.id)) || b.score - a.score);
    const groups = new Set<string>();
    for (const { vendor } of ranked) {
      const turn = groups.size, spot = spots[turn];
      if (!spot || (shift === 'toi' && turn >= 1)) break;
      if (groups.has(vendor.group)) continue;
      groups.add(vendor.group);
      if (vendor.id !== 'ao_mua') sold.add(vendor.id);
      posts.push({ vendor, ...spot, from: open[0] + turn * 3, until: open[1] + turn * 2 });
    }
  }
  if (cache.size > 60) cache.clear();
  cache.set(key, posts);
  return posts;
}

/** Các quầy trên vỉa hè lúc này, kể cả người đang đẩy hàng tới hoặc đang dọn về. */
export function stallsAt(state: SchoolState, minute: number): Stall[] {
  const out: Stall[] = [];
  for (const { vendor, x, home, from, until } of postsOf(state)) {
    const way = Math.abs(x - home) / PUSH_SPEED, side = Math.sign(x - home) as 1 | -1;
    if (minute < from - way || minute >= until + way) continue;
    const left = minute < from ? (from - minute) * PUSH_SPEED : minute >= until ? (minute - until) * PUSH_SPEED : 0;
    out.push({ vendor, x: x - left * side, y: Math.round(STALL_Y + Math.min(20, left / 3)), moving: minute < from ? side : minute >= until ? (-side as 1 | -1) : 0, until });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Giọng ba miền
// ---------------------------------------------------------------------------

const NORTH: readonly (readonly [string, string])[] = [
  ['tụi con', 'bọn cháu'], ['tụi nhỏ', 'bọn trẻ'], ['tụi nó', 'chúng nó'], ['trả liền à', 'trả ngay'], ['chạy ra liền', 'chạy ra ngay'], ['kem liền', 'kem ngay'], ['ra đây liền', 'ra đây ngay'], ['hết xảy', 'nhất'], ['mập ú', 'béo ú'], ['đá banh', 'đá bóng'],
  ['tập vở', 'sách vở'], ['muỗng', 'thìa'], ['cây kem', 'que kem'], ['tàu hũ', 'tào phớ'], ['trái cây dĩa', 'hoa quả đĩa'], ['trái cây', 'hoa quả'], ['đậu phộng', 'lạc'], ['nước cốt dừa', 'cốt dừa'], ['bữa nào', 'hôm nào'], ['một xíu', 'một tí'],
  ['nè', 'này'], ['ngàn', 'nghìn'], ['vậy', 'thế'], ['coi', 'xem'], ['chụp hình', 'chụp ảnh'], ['đó(?=[.!?])', 'đấy'], ['vô', 'vào'], ['hông', 'không'], ['xíu', 'tí'], ['lẹ', 'nhanh'], ['giùm', 'giúp'], ['lận', 'cơ'], ['ly', 'cốc'], ['bịch', 'túi'], ['trái', 'quả'], ['ghiền', 'nghiện'], ['thiệt', 'thật'], ['vầy', 'thế này'], ['kẻo', 'không là'], ['chén', 'bát'], ['xài', 'dùng'], ['nha', 'nhé'], ['đứng ké', 'đứng nhờ'], ['tụi', 'bọn'], ['nhỏ bạn', 'cô bạn'],
];
const word = (text: string) => new RegExp(`(?<!\\p{L})${text}(?!\\p{L})`, 'giu');
const RULES = NORTH.map(([from, to]) => [word(from), to] as const);
/** Người trẻ xưng "con" ở miền Nam, xưng "cháu" ở miền Bắc; con cá, con mèo thì giữ nguyên. */
const SELF = /(?<!\p{L})con(?!\p{L})(?! (?:cá|mèo|này|đuôi|gái|đi học)(?!\p{L}))/giu;
const cased = (from: string, to: string) => (from.charAt(0) !== from.charAt(0).toLocaleLowerCase('vi') ? to.charAt(0).toLocaleUpperCase('vi') + to.slice(1) : to);
export function accent(text: string, north: boolean, self = true): string {
  if (!north) return text;
  const out = RULES.reduce((t, [from, to]) => t.replace(from, (m) => cased(m, to)), text);
  return self ? out.replace(SELF, (m) => cased(m, 'cháu')) : out;
}
export const speaksNorth = (state: Pick<SchoolState, 'place'>): boolean => placeInfo(state.place).region === 'bac';

// ---------------------------------------------------------------------------
// Hiệu trưởng ghé quầy
// ---------------------------------------------------------------------------

export interface StallVisit { name: string; line: string; menu: { name: string; price: number }[] }
export function visitStall(state: SchoolState, vendorId: string): StallVisit {
  const v = getVendor(vendorId), north = speaksNorth(state);
  const line = v.chats[Math.abs(diffDays('2026-01-01', state.date)) % v.chats.length] ?? '';
  return { name: accent(v.name, north, false), line: accent(line, north, false), menu: v.menu.map(([name, price]) => ({ name: accent(name, north, false), price: price * 1000 })) };
}

const eaters = (state: SchoolState, classId: ClassId) => state.students.filter((s) => s.classId === classId && !isAbsent(state, s));
export interface TreatOffer { heads: number; cost: number; /** Lý do chưa mời được. */ problem: string | null }
export function treatOffer(state: SchoolState, vendorId: string, classId: ClassId): TreatOffer {
  const heads = eaters(state, classId).length, cost = heads * (getVendor(vendorId).menu[0]?.[1] ?? 0) * 1000;
  const wait = cooldownLeft(state.treats[classId] ?? null, state.date, GAME_CONFIG.vendors.treatCooldownDays);
  const problem = heads === 0 ? `Lớp ${classId} hôm nay không có ai.` : wait > 0 ? `Lớp ${classId} mới được mời, chờ thêm ${wait} ngày.` : state.fund < cost ? 'Ngân quỹ không đủ.' : null;
  return { heads, cost, problem };
}
/** Mời cả lớp một món: tốn tiền thật, đổi lại các em vui thêm một chút. */
export function treatClass(state: SchoolState, vendorId: string, classId: ClassId): ActionResult {
  const { heads, cost, problem } = treatOffer(state, vendorId, classId);
  if (problem) return { state, ok: false, message: problem };
  const { name, menu } = visitStall(state, vendorId), dish = (menu[0]?.name ?? '').toLocaleLowerCase('vi');
  const gain = GAME_CONFIG.vendors.treatHappiness * (heads / Math.max(1, state.students.length));
  const paid = spend(state, 'thuong', `Mời lớp ${classId}, ${name}`, cost);
  return {
    state: { ...paid, happiness: clamp(paid.happiness + gain, 0, 100), treats: { ...paid.treats, [classId]: state.date } },
    ok: true,
    message: `Lớp ${classId} được mời ${heads} phần ${dish}, hết ${formatVND(cost)}.`,
  };
}

/** Trời đang mưa thì người bán khoác áo mưa. */
export const sellerInRaincoat = (state: SchoolState, minute: number): boolean => isRaining(weatherToday(state), minute);
