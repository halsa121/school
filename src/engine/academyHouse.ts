import { ELDER_NAMES, FAMILIES_ELITE, FIRM_FIRST, FIRM_LAST } from '../data/academyHouses';
import { KINH_SURNAMES } from '../data/namesVN';
import type { Heir } from '../types';
import { hashId } from './hash';

/** Gia đình của một em: suy ra từ mã của em nên lần nào mở thẻ cũng như nhau, không phải ghi vào bản lưu. */
export interface House {
  /** Họ của gia đình; em mang tên dân tộc không có họ thì để trống. */
  clan: string | null;
  firm: string; trade: string; father: string; mother: string;
  /** Con gái chủ Ngân hàng Khải Viễn. */
  title: string;
}
const seen = new WeakMap<object, House>();
const pick = <T>(list: readonly T[], id: string, salt: number): T => list[Math.floor(hashId(id, salt) * list.length)] as T;
const clanOf = (name: string): string | null => {
  if (name.startsWith('Tôn Thất ')) return 'Tôn Thất';
  const first = name.split(' ')[0] ?? '';
  return (KINH_SURNAMES as readonly string[]).includes(first) ? first : null;
};

export function houseOf(h: Pick<Heir, 'id' | 'name' | 'sex' | 'family'>): House {
  const known = seen.get(h);
  if (known) return known;
  const { id } = h, kind = FAMILIES_ELITE[h.family], clan = clanOf(h.name), old = h.family === 'dong_ho';
  const brand = `${pick(FIRM_FIRST, id, 850)} ${pick(FIRM_LAST, id, 851)}`, roll = hashId(id, 852);
  // Nhà làm nghề lâu đời lấy họ làm tên; công ty thường thỉnh thoảng cũng vậy.
  const own = clan && clan !== 'Hoàng' && !clan.includes(' ') ? (old ? `${clan} Gia` : roll < 0.3 ? `${clan} Gia ${pick(FIRM_LAST, id, 851)}` : brand) : brand;
  const line = pick(kind.lines, id, 854), firm = `${line.firm} ${own}`, roles = pick(kind.roles, id, 855);
  const raw = line.n[0] + hashId(id, 856) * (line.n[1] - line.n[0]), n = raw >= 300 ? Math.round(raw / 50) * 50 : Math.round(raw);
  const elder = (sex: 'nam' | 'nu', family: string, salt: number): string => `${family} ${pick(ELDER_NAMES[sex].middle, id, salt)} ${pick(ELDER_NAMES[sex].given, id, salt + 1)}`;
  const house: House = {
    clan, firm, trade: line.text.replace('{n}', n.toLocaleString('vi-VN')).replace('{noi}', pick(line.seats, id, 857)),
    father: `Ông ${elder('nam', clan ?? pick(ELDER_NAMES.surnames, id, 858), 859)}, ${roles[0]}`, mother: `Bà ${elder('nu', pick(ELDER_NAMES.surnames, id, 861), 862)}, ${roles[1]}`,
    title: old ? `${h.sex === 'nam' ? 'Cháu đích tôn' : 'Cháu gái'} nhà ${firm}` : `${h.sex === 'nam' ? 'Con trai' : 'Con gái'} chủ ${firm}`,
  };
  seen.set(h, house);
  return house;
}
