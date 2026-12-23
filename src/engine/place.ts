import { scaleOf, type ScaleGroup } from '../data/provinceScale';
import { PROVINCES_34, type ProvinceDef } from '../data/provinces34';
import type { Place, Region } from '../types';
import { hashId } from './hash';

export interface Ward {
  index: number;
  name: string;
  kind: 'phuong' | 'xa' | 'dac_khu';
  /** "Phường Phú Xuân". */
  fullName: string;
  /** km² */
  area: number;
  /** Số trường THPT đang có, do trò chơi mô phỏng theo loại đơn vị và diện tích. */
  highSchools: number;
  /** Nhóm quy mô của cả tỉnh. */
  scale: ScaleGroup;
  /** Đảo tiền tiêu, không mở trường tư thục trong trò chơi. */
  closed: boolean;
}

export const DEFAULT_PLACE: Place = { provinceId: '01', ward: 0 };

export function getProvince(id: string): ProvinceDef {
  const found = PROVINCES_34.find((p) => p.id === id);
  if (!found) throw new Error(`Không có tỉnh ${id}`);
  return found;
}

const KIND = { P: ['phuong', 'Phường'], X: ['xa', 'Xã'], D: ['dac_khu', 'Đặc khu'] } as const;
const NO_SCHOOL = ['Hoàng Sa', 'Trường Sa'];
/** Co giãn số trường mỗi phường, xã để cả tỉnh cộng lại đúng quy mô thật. */
function fitScale(wards: Ward[], total: number): Ward[] {
  const sum = wards.reduce((n, w) => n + w.highSchools, 0), share = wards.map((w) => (w.highSchools * total) / Math.max(1, sum)), out = share.map(Math.floor);
  const order = share.map((v, i) => ({ i, rest: v - Math.floor(v) })).sort((a, b) => b.rest - a.rest || a.i - b.i);
  for (let left = total - out.reduce((a, b) => a + b, 0), k = 0; left > 0 && order.length > 0; k = (k + 1) % order.length) { const at = order[k]?.i ?? 0; if ((share[at] ?? 0) > 0) { out[at] = (out[at] ?? 0) + 1; left--; } }
  return wards.map((w, i) => ({ ...w, highSchools: out[i] ?? 0 }));
}
const wardLists = new Map<string, Ward[]>();
export function wardsOf(provinceId: string): Ward[] {
  let list = wardLists.get(provinceId);
  if (!list) {
    list = getProvince(provinceId).wards.split('|').map((raw, index): Ward => {
      const [kind, label] = KIND[raw[0] as keyof typeof KIND];
      const space = raw.indexOf(' '), name = raw.slice(space + 1), area = Number(raw.slice(1, space));
      const roll = hashId(`${provinceId}-${name}`, 34), closed = NO_SCHOOL.includes(name);
      // Phường nội đô đông trường; xã vùng xa có khi chưa có trường nào.
      const highSchools = closed ? 0 : kind === 'phuong' ? 1 + Math.floor(roll * (area < 12 ? 4.6 : 3.2)) : kind === 'xa' ? (roll < 0.42 ? 0 : roll < 0.9 ? 1 : 2) : roll < 0.5 ? 0 : 1;
      return { index, name, kind, fullName: `${label} ${name}`, area, highSchools, scale: scaleOf(provinceId).group, closed };
    });
    list = fitScale(list, scaleOf(provinceId).schools - 1);
    wardLists.set(provinceId, list);
  }
  return list;
}

export function getWard(place: Place): Ward {
  const list = wardsOf(place.provinceId);
  return list[place.ward] ?? (list[0] as Ward);
}

/** Ô bản đồ: 0 = ngoài tỉnh, n = phường, xã thứ n − 1. */
export function decodeCells(province: ProvinceDef): Uint16Array {
  const grid = new Uint16Array(province.width * province.height);
  let at = 0;
  for (let i = 0; i < province.cells.length; i += 2) {
    const value = symbol(province.cells.charCodeAt(i)), run = symbol(province.cells.charCodeAt(i + 1));
    grid.fill(value, at, at + run);
    at += run;
  }
  return grid;
}
/** Bảng ký tự lúc nén: 35–126 trừ ` \ $, rồi 0xC0–0x17F. */
const SYMBOLS = new Map<number, number>();
for (let c = 35; c < 127; c++) if (c !== 96 && c !== 92 && c !== 36) SYMBOLS.set(c, SYMBOLS.size);
for (let c = 0xc0; c < 0x180; c++) SYMBOLS.set(c, SYMBOLS.size);
const symbol = (code: number): number => SYMBOLS.get(code) ?? 0;

export type Competition = 0 | 1 | 2 | 3;
export const COMPETITION: readonly { label: string; note: string }[] = [
  { label: 'Rất thấp', note: 'Gần đây chưa có trường nào, uy tín dễ lên nhưng ít hồ sơ hơn.' },
  { label: 'Vừa phải', note: 'Có trường bạn trong vùng, hồ sơ đều đặn.' },
  { label: 'Cao', note: 'Phụ huynh có nhiều lựa chọn, uy tín lên chậm hơn.' },
  { label: 'Gay gắt', note: 'Trường san sát, hồ sơ nhiều nhưng phải nổi bật mới được nhớ tên.' },
];
/** Mật độ trường ngay tại phường, xã; đô thị đặc biệt gắt thêm một nấc, miền núi không bao giờ tới mức gay gắt. */
export function competitionOf(ward: Ward): Competition {
  const near = ward.highSchools === 0 ? 0 : ward.highSchools === 1 ? 1 : ward.highSchools <= 3 ? 2 : 3;
  return (ward.scale === 1 ? Math.min(3, near + 1) : ward.scale === 4 ? Math.min(2, near) : near) as Competition;
}

export interface PlaceInfo {
  province: ProvinceDef;
  ward: Ward;
  region: Region;
  competition: Competition;
  /** "Phường Phú Xuân, Huế". */
  label: string;
  /** "kỳ thi Học sinh Giỏi cấp thành phố Huế". */
  contest: string;
}
const infos = new Map<string, PlaceInfo>();
export function placeInfo(place: Place): PlaceInfo {
  const key = `${place.provinceId}-${place.ward}`;
  let info = infos.get(key);
  if (!info) {
    const province = getProvince(place.provinceId), ward = getWard(place);
    info = {
      province, ward, region: province.region, competition: competitionOf(ward),
      label: `${ward.fullName}, ${province.name}`,
      contest: `kỳ thi Học sinh Giỏi cấp ${province.fullName.replace(/^Thành phố/, 'thành phố').replace(/^Tỉnh/, 'tỉnh')}`,
    };
    infos.set(key, info);
  }
  return info;
}

type Centers = { at: (readonly [number, number] | null)[]; km: number };
const centers = new Map<string, Centers>();
/** Tâm từng phường, xã trên bản đồ ô vuông và số km ứng với một ô. */
function centersOf(provinceId: string): Centers {
  let found = centers.get(provinceId);
  if (!found) {
    const province = getProvince(provinceId), wards = wardsOf(provinceId), grid = decodeCells(province), sum = wards.map(() => [0, 0, 0] as [number, number, number]);
    let filled = 0;
    grid.forEach((value, i) => { const s = value > 0 ? sum[value - 1] : undefined; if (!s) return; filled++; s[0] += i % province.width; s[1] += Math.floor(i / province.width); s[2]++; });
    found = { km: Math.sqrt(wards.reduce((n, w) => n + w.area, 0) / Math.max(1, filled)), at: sum.map(([x, y, n], i) => (n === 0 || province.insets.includes(i) ? null : [x / n, y / n])) };
    centers.set(provinceId, found);
  }
  return found;
}
/** Khoảng cách đường chim bay giữa hai phường, xã cùng tỉnh, tính bằng km; đảo xa thì coi như rất xa. */
export function wardKm(provinceId: string, a: number, b: number): number {
  if (a === b) return 0;
  const { at, km } = centersOf(provinceId), p = at[a], q = at[b];
  return p && q ? Math.hypot(p[0] - q[0], p[1] - q[1]) * km : 200;
}
/** Xa hơn chừng này thì không đi về trong ngày được. */
export const DAILY_KM = 35;

/** Tách "Phường, Tỉnh" trong hồ sơ ra tỉnh và phường xã. */
export function homeWard(hometown: string): { province: ReturnType<typeof getProvince> | null; ward: Ward | null } {
  const cut = hometown.lastIndexOf(', '), name = hometown.slice(cut < 0 ? 0 : cut + 2), province = PROVINCES_34.find((p) => p.name === name) ?? null;
  return { province, ward: province && cut >= 0 ? wardsOf(province.id).find((w) => w.name === hometown.slice(0, cut)) ?? null : null };
}
const homes = new Map<string, boolean>();
/** Nhà ở tỉnh khác, hoặc ở xã quá xa trường. `hometown` là "Phường, Tỉnh" hoặc chỉ tên tỉnh. */
export function livesFar(place: Place, hometown: string): boolean {
  const key = `${place.provinceId}-${place.ward}|${hometown}`;
  let far = homes.get(key);
  if (far === undefined) {
    const own = getProvince(place.provinceId).name, cut = hometown.lastIndexOf(', '), province = hometown.slice(cut < 0 ? 0 : cut + 2), ward = cut < 0 ? null : hometown.slice(0, cut);
    const near = ward === null ? [] : wardsOf(place.provinceId).filter((w) => w.name === ward).map((w) => wardKm(place.provinceId, place.ward, w.index));
    far = province !== own ? hometown !== '' : near.length > 0 && Math.min(...near) > DAILY_KM;
    if (homes.size > 4000) homes.clear();
    homes.set(key, far);
  }
  return far;
}
