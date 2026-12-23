import type { PaletteName } from '../config/gameConfig';
import { CLAW_HAIR, DAILY_OUTFITS, HAIR_STYLES, LEGACY_HAIR, LEGACY_OUTFIT, TIED_HAIR, ACCESSORIES, FRINGES, type DailyOutfit } from '../data/looks';
import { ADULT_HAIR } from '../data/looksAdult';
import type { Accessory, Appearance, Fringe, Gender, HairColor, HairStyle, SkinTone, SubjectGroup, Trait } from '../types';
import type { Rng } from './rng';

const HAIR_COLORS: readonly { value: HairColor; weight: number }[] = [
  { value: 'den', weight: 50 },
  { value: 'nau_dam', weight: 28 },
  { value: 'nau_sang', weight: 14 },
  { value: 'xanh_than', weight: 8 },
];
const SKINS: readonly { value: SkinTone; weight: number }[] = [
  { value: 'sang', weight: 38 },
  { value: 'vang', weight: 42 },
  { value: 'ngam', weight: 20 },
];

type HairDef = { label: string; gender: Gender; weight: number; fringes: readonly Fringe[] };
const STYLES = (Object.keys(HAIR_STYLES) as HairStyle[]).map((value) => ({ value, ...(HAIR_STYLES[value] as HairDef) }));
const OUTFITS = (Object.keys(DAILY_OUTFITS) as DailyOutfit[]).map((value) => ({ value, weight: DAILY_OUTFITS[value].weight, genders: DAILY_OUTFITS[value].genders as readonly Gender[] }));

/** Kiểu tóc chưa ai trong nhóm có được ưu tiên, nên một lớp hiếm khi trùng đầu tóc. */
function pickHair(rng: Rng, gender: Gender, taken: Map<HairStyle, number>, allowed?: readonly HairStyle[]): { hairStyle: HairStyle; fringe: Fringe } {
  const pool = STYLES.filter((s) => s.gender === gender && (!allowed || allowed.includes(s.value))).map((s) => ({ ...s, weight: s.weight / (1 + 5 * (taken.get(s.value) ?? 0)) }));
  const style = rng.weighted(pool);
  taken.set(style.value, (taken.get(style.value) ?? 0) + 1);
  return { hairStyle: style.value, fringe: rng.pick(style.fringes) };
}

/** Phụ kiện tóc hợp với kiểu tóc: tóc buộc cần chun, tóc kẹp cần càng cua. */
function hairAccessory(rng: Rng, hairStyle: HairStyle): Accessory | null {
  if (CLAW_HAIR.includes(hairStyle)) return 'kep_cang_cua';
  if (hairStyle === 'nu_nua_dau_no') return null;
  if (TIED_HAIR.includes(hairStyle)) return rng.weighted<{ value: Accessory; weight: number }>([{ value: 'thun_den', weight: 4 }, { value: 'day_chun_vai', weight: 4 }, { value: 'no_toc', weight: 2 }]).value;
  return rng.chance(0.55) ? rng.weighted<{ value: Accessory; weight: number }>([{ value: 'kep_toc', weight: 3 }, { value: 'kep_tam', weight: 3 }, { value: 'bo_mong', weight: 2 }, { value: 'no_toc', weight: 2 }]).value : null;
}

const WITH_BOW: readonly DailyOutfit[] = ['so_mi_quan_tay', 'so_mi_vay_xanh', 'so_mi_vay_caro', 'blazer_xanh', 'blazer_do', 'gile_len', 'so_mi_xanh', 'cardigan'];

export function studentAppearance(rng: Rng, gender: Gender, traits: readonly Trait[], outfitColor: PaletteName, taken: Map<HairStyle, number>): Appearance {
  const trait = (id: string) => traits.some((t) => t.id === id);
  const girl = gender === 'nu';
  const { hairStyle, fringe } = pickHair(rng, gender, taken);
  const outfit = rng.weighted(OUTFITS.filter((o) => o.genders.includes(gender))).value;
  const accessories: Accessory[] = [];
  const add = (id: Accessory, chance: number) => { if (rng.chance(chance)) accessories.push(id); };
  add('kinh', trait('hoc_gioi_huong_noi') || trait('mot_sach') ? 0.9 : 0.2);
  if (trait('cu_dem') && rng.chance(0.7)) accessories.push('tai_nghe');
  else if (trait('the_thao') && rng.chance(0.7)) accessories.push('bang_do');
  else if (girl) { const clip = hairAccessory(rng, hairStyle); if (clip) accessories.push(clip); }
  if (WITH_BOW.includes(outfit)) add(girl ? 'no' : 'ca_vat', 0.4);
  if (rng.chance(0.75)) accessories.push(rng.chance(girl ? 0.65 : 0.88) ? 'cap_sach' : 'tui_vai');
  add('huy_hieu_doan', 0.45);
  const badge = rng.next();
  if (badge < 0.3) accessories.push('the_hoc_sinh');
  else if (badge < 0.65) accessories.push('bang_ten');
  add('giay_trang', 0.5);
  add('ao_chong_nang', girl ? 0.35 : 0.12);
  if (girl && outfit.startsWith('ao_dai')) add('non_la', 0.5);
  add('quat_nhua', girl ? 0.12 : 0.05);
  return { gender, hairStyle, fringe, hairColor: rng.weighted(HAIR_COLORS).value, skin: rng.weighted(SKINS).value, outfit, outfitColor, accessories };
}

/** Kiểu tóc hợp với người đi dạy. */
const TEACHER_HAIR: readonly HairStyle[] = [
  'nam_crew', 'nam_ivy', 'nam_re_gon', 'nam_chai_lech', 'nam_hoc_sinh', 'nam_tang_ngan', 'nam_dandy', 'nam_ngoi_6_4', 'nam_ngoi_7_3', 'nam_taper', 'nam_quiff', 'nam_vuot_nguoc', 'nam_gon_ngan',
  'nu_dai_thang', 'nu_dai_tang', 'nu_dai_chu_u', 'nu_gon_nhe', 'nu_ngang_xuong_don', 'nu_ngang_vai_thang', 'nu_ngang_vai_tang', 'nu_lo_cup_c', 'nu_bob_co_dien', 'nu_bob_cup', 'nu_bob_dai', 'nu_pixie',
  'nu_duoi_ngua_vua', 'nu_duoi_ngua_thap', 'nu_nua_dau', 'nu_bui_cang_cua', 'nu_nua_dau_cang_cua', 'nu_bui_thap', 'nu_bim_lech',
];

export function teacherAppearance(rng: Rng, gender: Gender, subject: SubjectGroup, taken: Map<HairStyle, number>): Appearance {
  const accessories: Accessory[] = [];
  let outfit: Appearance['outfit'];
  let outfitColor: PaletteName;
  if (subject === 'the_chat') {
    outfit = 'gv_the_thao';
    outfitColor = rng.pick<PaletteName>(['teal', 'red', 'blue']);
  } else if (gender === 'nu') {
    outfit = rng.chance(0.6) ? 'gv_ao_dai' : 'gv_vest';
    outfitColor = rng.pick<PaletteName>(['pink', 'purple', 'teal', 'skyTile', 'gold']);
  } else {
    outfit = rng.chance(0.7) ? 'gv_so_mi' : 'gv_vest';
    outfitColor = rng.pick<PaletteName>(['skyTile', 'creamShade', 'blue', 'gray']);
    if (rng.chance(0.7)) accessories.push('ca_vat');
  }
  if (rng.chance(0.5)) accessories.push('kinh');
  const { hairStyle, fringe } = pickHair(rng, gender, taken, TEACHER_HAIR);
  if (gender === 'nu') { const clip = hairAccessory(rng, hairStyle); if (clip) accessories.push(clip); }
  return { gender, hairStyle, fringe, hairColor: rng.weighted(HAIR_COLORS.filter((c) => c.value !== 'xanh_than')).value, skin: rng.weighted(SKINS).value, outfit, outfitColor, accessories };
}

const pick = <T extends object>(table: T, key: unknown): key is keyof T => typeof key === 'string' && Object.hasOwn(table, key);


const TEACHER_OUTFITS = ['gv_so_mi', 'gv_ao_dai', 'gv_vest', 'gv_the_thao'];

/** Đưa ngoại hình trong bản lưu cũ về danh mục hiện tại; mã lạ được thay bằng kiểu mặc định. */
export function modernize(old: Record<string, unknown>): Appearance {
  const gender: Gender = old.gender === 'nam' ? 'nam' : 'nu';
  const adult = pick(ADULT_HAIR, old.hairStyle) && ADULT_HAIR[old.hairStyle].gender === gender ? { hairStyle: old.hairStyle, fringe: ADULT_HAIR[old.hairStyle].fringe } : null;
  const legacy = pick(LEGACY_HAIR, old.hairStyle) ? LEGACY_HAIR[old.hairStyle] : undefined;
  const known = pick(HAIR_STYLES, old.hairStyle) && HAIR_STYLES[old.hairStyle].gender === gender;
  const fallback = LEGACY_HAIR[gender === 'nam' ? 'nam_ngan' : 'nu_dai'] as { hairStyle: HairStyle; fringe: Fringe };
  const hairStyle = known ? (old.hairStyle as HairStyle) : (legacy ?? fallback).hairStyle;
  const fringe = known ? (pick(FRINGES, old.fringe) && FRINGES[old.fringe].gender === gender ? old.fringe : (HAIR_STYLES[hairStyle].fringes[0] as Fringe)) : (legacy ?? fallback).fringe;
  const outfit = pick(DAILY_OUTFITS, old.outfit) || TEACHER_OUTFITS.includes(String(old.outfit)) ? (old.outfit as Appearance['outfit']) : (LEGACY_OUTFIT[String(old.outfit)] ?? (gender === 'nam' ? 'so_mi_quan_tay' : 'ao_dai_trang'));
  const accessories = (Array.isArray(old.accessories) ? old.accessories : []).filter((x): x is Accessory => pick(ACCESSORIES, x));
  return { ...(old as unknown as Appearance), gender, ...(adult ?? { hairStyle, fringe }), outfit, accessories };
}
