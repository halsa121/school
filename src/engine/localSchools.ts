import { scaleOf, type ScaleGroup } from '../data/provinceScale';
import type { Place, SchoolKind } from '../types';
import { hashId } from './hash';
import { getProvince, wardKm, wardsOf, type Ward } from './place';

export const KIND_NAME: Readonly<Record<SchoolKind, string>> = { chuyen: 'Trường THPT Chuyên', top: 'Công lập tốp đầu', cong_lap: 'Công lập đại trà', tu_thuc: 'Tư thục' };
export interface LocalSchool { name: string; kind: SchoolKind; ward: number }

const PEOPLE = ['Nguyễn Trãi', 'Lê Quý Đôn', 'Trần Hưng Đạo', 'Lương Thế Vinh', 'Nguyễn Bỉnh Khiêm', 'Chu Văn An', 'Phan Châu Trinh', 'Lý Thường Kiệt', 'Nguyễn Huệ', 'Lê Lợi', 'Hai Bà Trưng', 'Trần Phú', 'Ngô Quyền', 'Phan Bội Châu', 'Nguyễn Du', 'Hàn Thuyên', 'Đinh Tiên Hoàng', 'Lê Hồng Phong', 'Võ Thị Sáu', 'Huỳnh Thúc Kháng', 'Tô Hiến Thành', 'Nguyễn Khuyến', 'Hoàng Hoa Thám', 'Lê Thánh Tông', 'Trần Quang Khải', 'Phạm Ngũ Lão', 'Đoàn Thị Điểm', 'Hồ Xuân Hương'];
const PRIVATE_NAMES = ['Bình Minh', 'Ánh Dương', 'Hoa Sen', 'Trí Đức', 'Sao Mai', 'Hướng Dương', 'Nắng Mai', 'Tân Phú', 'Đông Đô', 'Nam Việt', 'Hồng Hà', 'Thăng Tiến', 'Hòa Bình', 'Minh Đức', 'Văn Lang', 'Lạc Hồng', 'Đại Việt', 'Phương Nam', 'An Bình', 'Khai Trí', 'Đức Trí', 'Tân Tiến', 'Thành Công', 'Việt Hưng', 'Hùng Vương', 'Âu Lạc', 'Mai Vàng', 'Tuổi Trẻ', 'Tri Thức', 'Phúc Lâm', 'Kim Đồng', 'Đất Việt', 'Thiên Hương', 'Trường Sơn', 'Cửu Long', 'Bách Việt'];

const lists = new Map<string, readonly LocalSchool[]>();
/** Mọi trường THPT đang có trong tỉnh, đủ bốn loại hình theo quy mô thật; chưa tính trường của người chơi. */
export function schoolsIn(provinceId: string): readonly LocalSchool[] {
  let list = lists.get(provinceId);
  if (list) return list;
  const { gifted, priv, top } = scaleOf(provinceId), province = getProvince(provinceId), wards = wardsOf(provinceId);
  const seats = wards.flatMap((w) => Array.from({ length: w.highSchools }, (_, i) => ({ ward: w, i, key: `${provinceId}|${w.name}|${i}` })));
  const kinds = new Map<string, SchoolKind>();
  // Trường Chuyên, tốp đầu và tư thục dồn về phường trung tâm.
  const pick = (count: number, kind: SchoolKind, salt: number, city: number) => [...seats].filter((s) => !kinds.has(s.key)).sort((a, b) => hashId(a.key, salt) - (a.ward.kind === 'phuong' ? city : 0) - hashId(b.key, salt) + (b.ward.kind === 'phuong' ? city : 0)).slice(0, count).forEach((s) => kinds.set(s.key, kind));
  pick(gifted, 'chuyen', 183, 2); pick(Math.round(seats.length * top), 'top', 184, 0.35); pick(Math.round(seats.length * priv), 'tu_thuc', 185, 0.8);
  const used = new Set<string>(), order = (names: readonly string[], salt: number) => [...names].sort((a, b) => hashId(a + provinceId, salt) - hashId(b + provinceId, salt));
  const people = order(PEOPLE, 186), fancy = order(PRIVATE_NAMES, 187);
  const unique = (...names: string[]) => { const name = names.find((n) => !used.has(n)) ?? names[0] as string; used.add(name); return name; };
  // Mỗi danh nhân chỉ đặt cho một trường trong tỉnh.
  const honour = (prefix: string): string[] => people.length > 0 ? [`${prefix} ${people.shift() as string}`] : [];
  const nameOf = (ward: Ward, i: number, kind: SchoolKind): string => {
    const plain = [`THPT ${ward.name}`, ...[2, 3, 4, 5, 6].map((n) => `THPT số ${n} ${ward.name}`)];
    if (kind === 'chuyen') return used.has(`THPT Chuyên ${province.name}`) ? unique(...honour('THPT Chuyên'), `THPT Chuyên ${ward.name}`) : unique(`THPT Chuyên ${province.name}`);
    if (kind === 'top') return unique(...honour('THPT'), ...plain);
    return kind === 'tu_thuc' ? unique(...fancy.map((p) => `THPT Tư thục ${p}`), `THPT Tư thục ${ward.name}`, ...[2, 3, 4].map((n) => `THPT Tư thục ${ward.name} ${n + i}`)) : unique(...plain);
  };
  list = seats.map(({ ward, i, key }) => { const kind = kinds.get(key) ?? 'cong_lap'; return { name: nameOf(ward, i, kind), kind, ward: ward.index }; });
  lists.set(provinceId, list);
  return list;
}

/** Số đối thủ trực tiếp ít nhất, nhiều nhất của từng nhóm địa phương; xã vùng xa miền núi chỉ một, hai trường. */
export const DIRECT: Readonly<Record<ScaleGroup, readonly [number, number]>> = { 1: [10, 15], 2: [7, 10], 3: [5, 8], 4: [2, 4] };
const near = new Map<string, readonly LocalSchool[]>();
/** Các trường gần nhất, cùng tranh học sinh với trường mình. */
export function directRivals(place: Place): readonly LocalSchool[] {
  const key = `${place.provinceId}-${place.ward}`;
  let found = near.get(key);
  if (!found) {
    const { group } = scaleOf(place.provinceId), ward = wardsOf(place.provinceId)[place.ward], remote = group === 4 && ward?.kind !== 'phuong' && (ward?.highSchools ?? 0) === 0;
    const [low, high] = remote ? [1, 2] as const : DIRECT[group];
    // Phường đông trường thì nhiều đối thủ hơn.
    const count = Math.min(high, low + Math.floor(((ward?.highSchools ?? 0) / 4) * 0.6 * (high - low + 1) + hashId(key, 188) * 0.4 * (high - low + 1)));
    found = schoolsIn(place.provinceId).map((s) => ({ s, km: wardKm(place.provinceId, place.ward, s.ward) + hashId(s.name + key, 189) * 0.5 })).sort((a, b) => a.km - b.km).slice(0, count).map(({ s }) => s);
    near.set(key, found);
  }
  return found;
}
/** Trường Chuyên và công lập tốp đầu đại diện của tỉnh, không trùng nhóm gần trường. */
export function leaders(place: Place): readonly LocalSchool[] {
  const close = new Set(directRivals(place).map((s) => s.name)), rest = schoolsIn(place.provinceId).filter((s) => !close.has(s.name));
  return [...rest.filter((s) => s.kind === 'chuyen'), ...rest.filter((s) => s.kind === 'top').slice(0, 3)];
}

/** "13 trường: 1 Chuyên, 2 công lập tốp đầu, 6 công lập, 4 tư thục". */
export function mixText(schools: readonly LocalSchool[]): string {
  const n = (kind: SchoolKind) => schools.filter((s) => s.kind === kind).length;
  const parts = [[n('chuyen'), 'Chuyên'], [n('top'), 'công lập tốp đầu'], [n('cong_lap'), 'công lập'], [n('tu_thuc'), 'tư thục']] as const;
  return `${schools.length} trường: ${parts.filter(([count]) => count > 0).map(([count, name]) => `${count} ${name}`).join(', ')}`;
}
/** Một trường bạn quen mặt, đổi theo ngày. */
export const rivalOn = (place: Place, date: string): string => { const list = directRivals(place); return list[Math.floor(hashId(date, 190) * list.length)]?.name ?? 'Trường bên cạnh'; };
