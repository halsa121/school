import { UNIFORM_COLORS } from '../data/uniforms';
import { GAME_CONFIG } from '../config/gameConfig';
import type { Costume } from '../art/outfits';
import { WINTER_OUTFITS, type Accessory, type WinterOutfit } from '../data/looks';
import type { Appearance, ClassId, Person, SchoolState, Student, UniformConfig } from '../types';
import { bellsOf } from './bells';
import { isFreeDay, lastSchoolDay, wintry } from './dressRules';
import { isFormalDay } from './festive';
import { hashId } from './hash';
import { dayKindFor, hasSportOn } from './timetable';
import { isCold, weatherToday } from './weather';
import { inSummer } from './review';

/** Thứ trong tuần, 1 là Thứ 2, 0 là Chủ nhật. */
const weekday = (date: string): number => new Date(`${date}T00:00:00Z`).getUTCDay();

/** Ngày cả trường mặc áo Đoàn: tuần kỷ niệm 26/3 và buổi sinh hoạt Đoàn vào Thứ 6 đầu tháng. */
export function isUnionDay(date: string): boolean {
  const [month, day] = [Number(date.slice(5, 7)), Number(date.slice(8, 10))];
  return (month === 3 && day >= 23 && day <= 28) || (weekday(date) === 5 && day <= 7);
}

export type DressCode = 'chao_co' | 'ao_doan' | 'ao_lop' | 'chinh_khoa';
export function dressCode(date: string): DressCode {
  const day = weekday(date);
  if (day === 1 || date.endsWith('-09-05')) return 'chao_co';
  if (isUnionDay(date)) return 'ao_doan';
  return day === 5 || day === 6 ? 'ao_lop' : 'chinh_khoa';
}

/** Quy định của trường áp lên lịch mặc chung: ngày cuối tuần học mặc tự do, hoặc đồng phục cả tuần. */
export function dressToday(state: WearState): DressCode | 'tu_do' {
  const code = dressCode(state.date);
  // Giữa hè khối 12 tới ôn thi thì Thứ 2 không chào cờ, mặc như ngày thường.
  if (code === 'chao_co' && inSummer(state.date)) return 'chinh_khoa';
  if (code !== 'ao_lop') return code === 'ao_doan' || code === 'chao_co' || !isFreeDay(state) ? code : 'tu_do';
  return state.policies.tu_do === 'tat' ? 'chinh_khoa' : lastSchoolDay(state) ? 'tu_do' : 'ao_lop';
}
type WearState = Pick<SchoolState, 'seed' | 'place' | 'date' | 'uniforms' | 'timetables' | 'saturdayMorningClasses' | 'policies'>;
/** Câu mô tả hôm nay cả trường mặc gì. */
export function dressLabel(state: WearState): string {
  if (wintry(state)) return state.policies.mua_dong === 'lich_thang' ? 'đồng phục mùa đông theo lịch tháng' : 'đồng phục mùa đông vì trời dưới 20°C';
  switch (dressToday(state)) {
    case 'chao_co': return state.uniforms.main.aoDaiMonday ? `nữ áo dài ${UNIFORM_COLORS[state.uniforms.main.aoDai].label.toLowerCase()}, nam đồng phục chính khóa để chào cờ` : 'đồng phục chính khóa để chào cờ';
    case 'ao_doan': return 'áo xanh thanh niên';
    case 'ao_lop': return 'áo lớp';
    case 'tu_do': return 'áo lớp hoặc đồ lịch sự tự chọn';
    case 'chinh_khoa': return state.policies.the_duc === 'ca_buoi' ? 'đồng phục chính khóa; lớp có tiết Thể dục mặc đồ thể dục' : 'đồng phục chính khóa; tới tiết Thể dục mới thay đồ';
  }
}

const WINTER_CHOICES: readonly WinterOutfit[] = ['dong_gio', 'dong_gile', 'dong_vest', 'dong_phao', 'dong_phao', 'dong_len'];
/** Áo ấm riêng của từng em, mặc vào ngày nghỉ. */
export const winterOutfitOf = (person: { id: string }): WinterOutfit => WINTER_CHOICES[Math.floor(hashId(person.id, 5) * WINTER_CHOICES.length)] as WinterOutfit;
export const winterLabel = (person: { id: string }): string => WINTER_OUTFITS[winterOutfitOf(person)].label;

const SUMMER_ITEMS: readonly Accessory[] = ['ao_chong_nang', 'non_la', 'quat_nhua'];
/** Tóc búi, tóc dựng trên đỉnh đầu thì không đội mũ len. */
const HIGH_HAIR = /cao|chum|cang_cua|dinh|dung|bui|quiff|mao_ga|vuot_nguoc|pompadour/;

/** Khoác đồng phục của trường lên một ngoại hình; cùng đầu vào luôn trả về cùng một đối tượng để kho hình nhận ra. */
const dressed = new WeakMap<UniformConfig, WeakMap<Appearance, Appearance>>();
export function inUniform(look: Appearance, uniform: UniformConfig): Appearance {
  let table = dressed.get(uniform);
  if (!table) dressed.set(uniform, (table = new WeakMap()));
  let out = table.get(look);
  if (!out) table.set(look, (out = { ...look, uniform }));
  return out;
}
const wrapped = new WeakMap<Appearance, Appearance>();
/** Trời lạnh thì cất đồ chống nắng, thêm khăn, mũ và găng len. */
function warmly(person: Person): Appearance {
  let look = wrapped.get(person.appearance);
  if (!look) {
    const accessories = person.appearance.accessories.filter((a) => !SUMMER_ITEMS.includes(a));
    if (hashId(person.id, 11) < 0.5) accessories.push('khan_len');
    if (person.kind === 'student') {
      if (hashId(person.id, 12) < 0.28 && !HIGH_HAIR.test(person.appearance.hairStyle)) accessories.push('mu_len');
      if (hashId(person.id, 13) < 0.3) accessories.push('gang_tay');
    }
    look = { ...person.appearance, accessories };
    wrapped.set(person.appearance, look);
  }
  return look;
}

/** Ngày lễ cô giáo mặc áo dài, thầy giáo mặc vét hoặc áo dài gấm. */
const FORMAL: Record<Person['gender'], readonly Costume[]> = { nu: ['co_dai_lua', 'co_dai_hoa', 'co_dai_sen', 'co_dai_nhung', 'co_dai_gam', 'co_dai_von', 'co_dai_cach_tan'], nam: ['th_vest_den', 'th_vest_than', 'th_vest_xam', 'th_vest_than', 'th_dai_gam'] };
export const formalOutfitOf = (person: Pick<Person, 'id' | 'gender'>): Costume => { const list = FORMAL[person.gender]; return list[Math.floor(hashId(person.id, 17) * list.length)] as Costume; };

/** Từ mức nào em này khoác thêm áo ngoài: em hay ốm mặc sớm, em mê thể thao mặc muộn. */
export const coatBelow = (person: Pick<Student, 'traits'>): number => { const P = GAME_CONFIG.policies; return person.traits.includes('hay_om_vat') ? P.coatFrail + 1 : person.traits.includes('the_thao') ? P.coatSporty + 1 : P.coatBelow; };
export const wearsCoat = (state: Pick<SchoolState, 'policies'>, person: Pick<Student, 'traits'>, temp: number): boolean => state.policies.ao_khoac === 'cho_phep' && temp < coatBelow(person);

/** Mỗi em một chiếc cặp dùng suốt ba năm. */
export const bagCode = (id: string): number => Math.floor(hashId(id, 141) * 997);
const packed = new WeakMap<Appearance, [Appearance | null, Appearance | null]>();
/** Đeo cặp lên vai hoặc cất cặp vào bàn; cùng đầu vào luôn trả về cùng một đối tượng. */
export function withBag(look: Appearance, id: string, worn: boolean): Appearance {
  let pair = packed.get(look);
  if (!pair) packed.set(look, (pair = [null, null]));
  return (pair[worn ? 1 : 0] ??= { ...look, bag: { code: bagCode(id), worn } });
}

export interface Wardrobe {
  cold: boolean;
  look: (person: Person) => Appearance;
  /** Bộ đồ mặc tới trường. Áo dài chào cờ chỉ mặc buổi sáng. */
  outfit: (person: Person, minute: number) => Costume;
  /** Đồ thay trong tiết học ngoài trời hoặc trò chơi. */
  activity: (costume: Costume) => Costume;
}

let last: { state: WearState; wardrobe: Wardrobe } | null = null;
/** Tủ đồ của cả trường trong ngày. */
export function wardrobeOf(state: WearState): Wardrobe {
  const p = last?.state;
  if (last && p && p.date === state.date && p.uniforms === state.uniforms && p.timetables === state.timetables && p.place === state.place && p.policies === state.policies && p.seed === state.seed) return last.wardrobe;
  const { date, uniforms } = state;
  const { temp } = weatherToday(state), cold = isCold(weatherToday(state)), winter = wintry(state), code = dressToday(state), kind = dayKindFor(state, date);
  const resting = kind === 'off' || kind === 'summer', formal = !resting && isFormalDay(date);
  const sports = new Map<ClassId | null, boolean>();
  const sporty = (s: Student) => { let on = sports.get(s.classId); if (on === undefined) sports.set(s.classId, (on = hasSportOn(state, s.classId, date))); return on; };
  const wardrobe: Wardrobe = {
    cold,
    look: (person) => { const look = cold ? warmly(person) : person.appearance; return person.kind === 'student' ? inUniform(look, uniforms) : look; },
    outfit: (person, minute) => {
      if (person.kind === 'teacher') return formal ? formalOutfitOf(person) : cold && person.appearance.outfit === 'gv_so_mi' ? 'gv_vest' : person.appearance.outfit;
      if (resting) return cold ? winterOutfitOf(person) : person.appearance.outfit;
      if (cold && wearsCoat(state, person, temp)) return hashId(person.id, 142) < 0.6 ? 'dong_phao' : 'dong_gio';
      const sport = state.policies.the_duc === 'ca_buoi' && sporty(person);
      if (winter) return sport ? 'dp_the_duc_dong' : 'dp_mua_dong';
      if (code === 'chao_co' && uniforms.main.aoDaiMonday && person.gender === 'nu' && minute < bellsOf(state).noon) return 'ao_dai_trang';
      if (sport) return 'dp_the_duc';
      if (code === 'tu_do') return hashId(person.id, 143) < 0.55 ? 'ao_lop' : person.appearance.outfit;
      return code === 'ao_doan' ? 'ao_doan' : code === 'ao_lop' ? 'ao_lop' : 'dp_chinh_khoa';
    },
    activity: (costume) => (costume === 'the_duc' ? (winter ? 'dp_the_duc_dong' : 'dp_the_duc') : costume === 'ao_clb' && winter ? 'dp_the_duc_dong' : costume),
  };
  last = { state, wardrobe };
  return wardrobe;
}
