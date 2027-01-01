import { FAMILIES_ELITE } from '../data/academyHouses';
import { COMMON_ORIGINS, ELDER_NAMES, ESTATES, FIRM_AVOID, FIRM_FIRST, FIRM_LAST, FIRM_NATURE, FOLK_ORDER, HOUSE_CLANS, NAME_FORMS, type NameForm } from '../data/academyNames';
import { KINH_SURNAMES } from '../data/namesVN';
import type { Heir } from '../types';
import { hashId } from './hash';
import { soundsRight } from './naming';

/** Gia đình của một em: suy ra từ mã của em nên lần nào mở thẻ cũng như nhau, không phải ghi vào bản lưu. */
export interface House {
  /** Họ của gia đình; em mang tên dân tộc không có họ thì để trống. */
  clan: string | null;
  firm: string; trade: string; origin: string; estate: string; father: string; mother: string;
  /** Con gái chủ Ngân hàng Khải Viễn. */
  title: string;
}
const seen = new WeakMap<object, House>();
const pick = <T>(list: readonly T[], id: string, salt: number): T => list[Math.floor(hashId(id, salt) * list.length)] as T;
const isClan = (word: string | undefined): boolean => word !== undefined && (KINH_SURNAMES as readonly string[]).includes(word);
const clanOf = (name: string): string | null => {
  if (name.startsWith('Tôn Thất ')) return 'Tôn Thất';
  const first = name.split(' ')[0];
  return first !== undefined && isClan(first) ? first : null;
};
/** Số lẻ thì giữ nguyên, số lớn thì nói tròn. */
const amount = (id: string, salt: number, low: number, high: number): string => {
  const raw = low + hashId(id, salt) * (high - low), n = raw >= 300 ? Math.round(raw / 50) * 50 : Math.round(raw);
  return n.toLocaleString('vi-VN');
};
/** Thử lần lượt tới khi được tên nghe xuôi tai và không nằm trong danh sách tránh. */
function firstGood(make: (turn: number) => string[], fits: (words: string[]) => boolean): string[] {
  for (let turn = 0; turn < 40; turn++) { const words = make(turn); if (fits(words)) return words; }
  return make(40);
}
const good = (words: readonly string[]): boolean => soundsRight(words) && !FIRM_AVOID.has(words.join(' '));
const tail = (name: string, n: number): string[] => name.split(' ').slice(-n);

function elderName(id: string, sex: 'nam' | 'nu', clan: string, salt: number, child: readonly string[]): string {
  const { middle, given } = ELDER_NAMES[sex];
  // Con không mang tên trùng với tên bố mẹ.
  return firstGood((t) => [clan, pick(middle, id, salt + t * 20), pick(given, id, salt + 1 + t * 20)], (w) => soundsRight(w) && !child.includes(w[2]!)).join(' ');
}

function brandOf(h: Pick<Heir, 'id' | 'name' | 'family'>, clan: string | null, father: string, mother: string): string {
  const { id } = h, forms = NAME_FORMS[FAMILIES_ELITE[h.family].style];
  let roll = hashId(id, 870), form: NameForm = 'han';
  for (const [kind, share] of forms) { if (roll < share) { form = kind; break; } roll -= share; }
  const han = (): string => firstGood((t) => [pick(FIRM_FIRST, id, 871 + t * 20), pick(FIRM_LAST, id, 872 + t * 20)], good).join(' ');
  const papa = tail(father, 1)[0]!, mama = tail(mother, 1)[0]!, child = tail(h.name, 2);
  switch (form) {
    case 'ho_gia': {
      // Họ Hoàng, họ Gia ghép với chữ Gia nghe ra nghĩa khác; họ hai chữ thì dài quá.
      if (!clan || ['Hoàng', 'Gia', 'Văn', 'Ông', 'Công'].includes(clan) || clan.includes(' ')) return han();
      return firstGood((t) => [clan, 'Gia', pick(FIRM_LAST, id, 873 + t * 20)], soundsRight).slice(0, hashId(id, 874) < 0.4 ? 2 : 3).join(' ');
    }
    case 'bo_me': return good([papa, mama]) ? `${papa} ${mama}` : good([mama, papa]) ? `${mama} ${papa}` : han();
    case 'ten_em': return clan && h.name.split(' ').length > 2 && good(child) && !['Thị', 'Văn'].includes(child[0]!) ? child.join(' ') : han();
    case 'canh_vat': return pick(FIRM_NATURE, id, 875);
    case 'ong_ba': {
      const lady = hashId(id, 876) < 0.5, name = pick(ELDER_NAMES[lady ? 'nu' : 'nam'].given, id, 877);
      return hashId(id, 878) < 0.3 ? `Cụ ${name}` : `${lady ? 'Bà' : 'Ông'} ${pick(FOLK_ORDER, id, 879)} ${name}`;
    }
    default: return han();
  }
}

/** Thỉnh thoảng bố mẹ vẫn cùng họ. */
const sameClan = (id: string): boolean => hashId(id, 884) < 0.05;

export function houseOf(h: Pick<Heir, 'id' | 'name' | 'sex' | 'family'>): House {
  const known = seen.get(h);
  if (known) return known;
  const { id } = h, kind = FAMILIES_ELITE[h.family], clan = clanOf(h.name), names = h.name.split(' ');
  // Em mang họ kép thì chữ thứ hai là họ mẹ.
  const second = names.length === 4 && clan && names[1] !== clan && (HOUSE_CLANS as readonly string[]).includes(names[1]!) ? names[1]! : firstGood((t) => [pick(HOUSE_CLANS, id, 861 + t * 20)], ([w]) => w !== clan || sameClan(id))[0]!;
  const father = elderName(id, 'nam', clan ?? pick(HOUSE_CLANS, id, 858), 859, names), mother = elderName(id, 'nu', second, 862, names);
  const line = pick(kind.lines, id, 854), firm = `${line.firm} ${brandOf(h, clan, father, mother)}`, roles = pick(line.roles ?? kind.roles, id, 855), [estate, low, high] = pick(ESTATES, id, 880);
  const boy = h.sex === 'nam', rank = hashId(id, 881), child = h.family === 'dong_ho' ? `${boy ? 'Cháu đích tôn' : 'Cháu gái'} nhà` : `${boy ? 'Con trai' : 'Con gái'}${rank < 0.18 ? ' cả' : rank < 0.36 ? ' út' : ''} chủ`;
  const house: House = {
    clan, firm, trade: line.text.replace('{n}', amount(id, 856, ...line.n)).replace('{noi}', pick(line.seats, id, 857)),
    origin: h.family !== 'dong_ho' && hashId(id, 885) < 0.25 ? pick(COMMON_ORIGINS, id, 882) : pick([...kind.origins, ...(line.from ?? []), ...(line.from ?? [])], id, 882), estate: `${estate.replace('{n}', amount(id, 883, low, high))}.`,
    father: `Ông ${father}, ${roles[0]}`, mother: `Bà ${mother}, ${roles[1]}`, title: `${child} ${firm}`,
  };
  seen.set(h, house);
  return house;
}
