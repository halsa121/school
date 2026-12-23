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
      return { index, name, kind, fullName: `${label} ${name}`, area, highSchools, closed };
    });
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
  { label: 'Rất thấp', note: 'Chưa có trường nào, uy tín dễ lên nhưng ít hồ sơ hơn.' },
  { label: 'Vừa phải', note: 'Có trường bạn trong vùng, hồ sơ đều đặn.' },
  { label: 'Cao', note: 'Phụ huynh có nhiều lựa chọn, uy tín lên chậm hơn.' },
  { label: 'Gay gắt', note: 'Trường san sát, hồ sơ nhiều nhưng phải nổi bật mới được nhớ tên.' },
];
export const competitionOf = (ward: Ward): Competition => (ward.highSchools === 0 ? 0 : ward.highSchools === 1 ? 1 : ward.highSchools <= 3 ? 2 : 3);

export interface PlaceInfo {
  province: ProvinceDef;
  ward: Ward;
  region: Region;
  competition: Competition;
  /** "Phường Phú Xuân, Huế". */
  label: string;
  /** "kỳ thi Học sinh Giỏi cấp thành phố Huế". */
  contest: string;
  /** Tên trường đối thủ trong vùng, đặt theo địa danh lân cận. */
  rivals: string[];
}
const infos = new Map<string, PlaceInfo>();
export function placeInfo(place: Place): PlaceInfo {
  const key = `${place.provinceId}-${place.ward}`;
  let info = infos.get(key);
  if (!info) {
    const province = getProvince(place.provinceId), ward = getWard(place), all = wardsOf(place.provinceId);
    const others = all.filter((w) => w.index !== ward.index && !w.closed && w.highSchools > 0).sort((a, b) => hashId(a.name + key, 5) - hashId(b.name + key, 5));
    info = {
      province, ward, region: province.region, competition: competitionOf(ward),
      label: `${ward.fullName}, ${province.name}`,
      contest: `kỳ thi Học sinh Giỏi cấp ${province.fullName.replace(/^Thành phố/, 'thành phố').replace(/^Tỉnh/, 'tỉnh')}`,
      rivals: others.slice(0, [3, 4, 4, 5][competitionOf(ward)] ?? 3).map((w) => `THPT ${w.name}`),
    };
    infos.set(key, info);
  }
  return info;
}
