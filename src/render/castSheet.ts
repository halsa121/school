import { DEFAULT_UNIFORMS } from '../data/uniforms';
import { CREW_GEAR } from '../engine/crew';
import { principalLook } from '../engine/principal';
import { getVendor } from '../data/vendors';
import { ADULT_HAIR, type AdultHair } from '../data/looksAdult';
import { HAIR_STYLES, type AnyHair, type HairStyle } from '../data/looks';
import type { ToolId } from '../data/activities';
import type { TailoredId } from '../data/tailored';
import { withStature, type Costume, type Mood, type Pose } from '../art/character';
import type { Appearance, Gender, HairColor, SkinTone, StaffGear, UniformConfig } from '../types';

/** Bảng phân vai để soi nhân vật trong bảng thử nghiệm: mỗi vai một kiểu tóc, bộ đồ, đồ đeo và món đồ cầm tay. */
type Wear = readonly [costume: Costume, hair: AnyHair, color?: HairColor];
export interface Role {
  id: string; name: string; group: 'Học sinh' | 'Ban giám hiệu, giáo viên' | 'Nhân viên' | 'Khách';
  nam?: Wear; nu?: Wear; gear?: readonly StaffGear[]; prop: ToolId; rise?: number;
}
const TEACHERS = 'Ban giám hiệu, giáo viên' as const;
export const ROLES: readonly Role[] = [
  { id: 'k10', name: 'Khối 10', group: 'Học sinh', nam: ['dp_chinh_khoa', 'nam_hoc_sinh'], nu: ['dp_chinh_khoa', 'nu_hai_bim_toc'], prop: 'choi', rise: -1 },
  { id: 'k11', name: 'Khối 11', group: 'Học sinh', nam: ['dp_chinh_khoa', 'nam_ngoi_7_3'], nu: ['dp_chinh_khoa', 'nu_duoi_ngua_cao'], prop: 'coc_nuoc' },
  { id: 'k12', name: 'Khối 12', group: 'Học sinh', nam: ['dp_chinh_khoa', 'nam_two_block', 'nau_dam'], nu: ['dp_chinh_khoa', 'nu_dai_thang'], prop: 'gie_lau' },
  { id: 'hieu_truong', name: 'Hiệu trưởng', group: TEACHERS, nam: ['th_vest_than', principalLook('nam').hairStyle], nu: ['co_dai_lua', principalLook('nu').hairStyle, 'nau_dam'], prop: 'giao_an' },
  { id: 'gv_tre', name: 'Giáo viên trẻ', group: TEACHERS, nam: ['th_xanh_nhat', 'gvm_ngoi_7_3'], nu: ['co_dai_trang', 'gvn_nua_kep', 'nau_sang'], prop: 'giao_an' },
  { id: 'gv_trung_nien', name: 'Giáo viên trung niên', group: TEACHERS, nam: ['th_be', 'gvm_re_chuan'], nu: ['co_so_mi_soc', 'gvn_bui_gay', 'nau_dam'], prop: 'giao_an' },
  { id: 'gv_lon_tuoi', name: 'Giáo viên lớn tuổi', group: TEACHERS, nam: ['th_gile_len', 'gvm_hoi_roi', 'muoi_tieu'], nu: ['co_len_mong', 'gvn_bui_lech', 'muoi_tieu'], gear: ['kinh_lao'], prop: 'giao_an' },
  { id: 'gv_the_duc', name: 'Giáo viên thể dục', group: TEACHERS, nam: ['th_the_thao', 'gvm_hui_cao'], nu: ['co_the_thao', 'gvn_duoi_vua', 'nau_dam'], gear: ['coi'], prop: 'dong_ho' },
  { id: 'gv_quoc_phong', name: 'Giáo viên quốc phòng', group: TEACHERS, nam: ['th_quan_phuc', 'gvm_dinh_ba_phan'], nu: ['co_quan_phuc', 'gvn_duoi_thap'], prop: 'giao_an' },
  { id: 'gv_doan', name: 'Bí thư Đoàn', group: TEACHERS, nam: ['th_ao_doan', 'gvm_ngan_lech', 'nau_dam'], nu: ['co_ao_doan', 'gvn_xuong_don'], prop: 'giao_an' },
  { id: 'quan_nhiem', name: 'Quản nhiệm Ký túc xá', group: TEACHERS, nam: ['th_len_cai', 'gvm_vien_gon'], nu: ['co_len_mong', 'gvn_ngang_cam'], prop: 'chum_chia_khoa' },
  { id: 'bao_ve', name: 'Bảo vệ', group: 'Nhân viên', nam: ['bv_xanh_nhat', 'gvm_vien_gon', 'muoi_tieu'], nu: ['bv_xanh_nhat', 'gvn_duoi_thap'], prop: 'gay_chi_duong' },
  { id: 'lao_cong', name: 'Lao công', group: 'Nhân viên', nam: ['lc_bo_xanh', 'gvm_thang_ngan'], nu: ['lc_ao_thuong', 'gvn_duoi_thap'], prop: 'choi_tre' },
  { id: 'can_tin', name: 'Căn tin', group: 'Nhân viên', nam: ['ct_ao_bep', 'gvm_thang_ngan'], nu: ['ct_hoa_yem', 'gvn_bui_gay'], prop: 'khay_com' },
  { id: 'thu_thu', name: 'Thủ thư', group: 'Nhân viên', nam: ['th_be', 'gvm_ngoi_giua'], nu: ['co_so_mi_trang', 'gvn_bui_tet', 'nau_dam'], gear: ['kinh_tron', 'the_ten'], prop: 'giao_an' },
  { id: 'y_te', name: 'Y tế', group: 'Nhân viên', nam: ['yt_ngan_tay', 'gvm_re_chuan'], nu: ['yt_vay', 'gvn_bui_gay'], prop: 'hop_cuu_thuong' },
  { id: 'ky_thuat', name: 'Thợ sửa chữa', group: 'Nhân viên', nam: ['lc_ka_ki', 'gvm_thang_ngan'], nu: ['lc_ka_ki', 'gvn_duoi_vua'], prop: 'hop_do_nghe' },
  { id: 'lam_vuon', name: 'Làm vườn', group: 'Nhân viên', nam: ['lc_lam_vuon', 'gvm_thang_ngan', 'muoi_tieu'], nu: ['lc_lam_vuon', 'gvn_duoi_thap'], prop: 'binh_tuoi' },
  { id: 'bep_ktx', name: 'Bếp Ký túc xá', group: 'Nhân viên', nam: ['ct_chia_com', 'gvm_thang_ngan'], nu: ['ct_chia_com', 'gvn_bui_gay'], prop: 'khay_com' },
  { id: 'phu_huynh', name: 'Phụ huynh', group: 'Khách', nam: ['th_caro_nho', 'gvm_re_chuan'], nu: ['co_nhat_vay_xoe', 'gvn_lo_cup', 'hat_de'], prop: 'coc_nuoc' },
  { id: 'hang_rong', name: 'Hàng rong', group: 'Khách', nam: [getVendor('banh_ran').look.costume, 'gvm_vien_gon', 'muoi_tieu'], nu: ['bh_do_bo', 'gvn_bui_gay', 'muoi_tieu'], gear: ['non_la'], prop: 'vun_banh' },
  { id: 'thanh_tra', name: 'Thanh tra Sở', group: 'Khách', nam: ['th_vest_xam', 'gvm_vuot_bong'], nu: ['co_bo_vest', 'gvn_cuon_dung', 'nau_dam'], gear: ['the_ten'], prop: 'giao_an' },
];

export type OutfitChoice = 'theo_vai' | 'ao_dai' | 'the_duc' | 'mua_dong' | 'quoc_phong' | 'xung_kich' | 'ao_mua' | 'do_ngu' | 'khoac_gio' | 'blazer_do';
const OUTFITS: Readonly<Record<OutfitChoice, string>> = { theo_vai: 'Thường ngày', ao_dai: 'Áo dài', the_duc: 'Thể dục', mua_dong: 'Mùa đông', khoac_gio: 'Khoác gió xanh', blazer_do: 'Blazer đỏ đô', quoc_phong: 'Quốc phòng', xung_kich: 'Xung kích', ao_mua: 'Áo mưa', do_ngu: 'Đồ ngủ KTX' };
const STUDENT_WEAR: Readonly<Record<Exclude<OutfitChoice, 'theo_vai'>, Costume>> = { ao_dai: 'ao_dai_trang', the_duc: 'dp_the_duc', mua_dong: 'dp_mua_dong', khoac_gio: 'dp_mua_dong', blazer_do: 'dp_mua_dong', quoc_phong: 'quoc_phong', xung_kich: 'dp_chinh_khoa', ao_mua: 'bh_ao_mua', do_ngu: 'ngu_ktx' };
const ADULT_WEAR: Partial<Record<OutfitChoice, Readonly<Record<Gender, TailoredId>>>> = {
  ao_dai: { nam: 'th_dai_gam', nu: 'co_dai_sen' }, the_duc: { nam: 'th_the_thao', nu: 'co_the_thao' }, mua_dong: { nam: 'th_khoac_da', nu: 'co_mang_to' }, quoc_phong: { nam: 'th_quan_phuc', nu: 'co_quan_phuc' }, ao_mua: { nam: 'bh_ao_mua', nu: 'bh_ao_mua' },
};
/** Hai bộ mùa đông mẫu, mặc kèm khăn len. */
const WINTER_SETS: Partial<Record<OutfitChoice, UniformConfig>> = {
  khoac_gio: { ...DEFAULT_UNIFORMS, winter: { ...DEFAULT_UNIFORMS.winter, top: 'ao_gio', color: 'xanh_bien' } },
  blazer_do: { ...DEFAULT_UNIFORMS, winter: { ...DEFAULT_UNIFORMS.winter, top: 'vest_mong', color: 'do_do', girl: 'vay_xep_ly' } },
};
/** Những bộ vai này mặc được: nam sinh không có áo dài, băng Xung kích và đồ ngủ chỉ dành cho học sinh. */
export const outfitsFor = (role: Role, gender: Gender): [OutfitChoice, string][] =>
  (Object.entries(OUTFITS) as [OutfitChoice, string][]).filter(([id]) => id === 'theo_vai' || (role.group === 'Học sinh' ? id !== 'ao_dai' || gender === 'nu' : ADULT_WEAR[id] !== undefined));

export type Glasses = 'khong' | 'can' | 'lao' | 'tron' | 'ram';
export const GLASSES: readonly (readonly [Glasses, string])[] = [['khong', 'Không kính'], ['can', 'Kính cận'], ['lao', 'Kính lão'], ['tron', 'Kính tròn'], ['ram', 'Kính râm']];
const LENS: Partial<Record<Glasses, StaffGear>> = { lao: 'kinh_lao', tron: 'kinh_tron', ram: 'kinh_ram' };
const EYEWEAR: ReadonlySet<StaffGear> = new Set(['kinh_lao', 'kinh_tron', 'kinh_ram']);
export const SKINS: readonly (readonly [SkinTone, string])[] = [['sang', 'Da sáng'], ['vang', 'Da vừa'], ['ngam', 'Da ngăm']];
export const MOODS: readonly (readonly [Mood, string])[] = [['binh_thuong', 'Bình thường'], ['vui', 'Vui'], ['tap_trung', 'Tập trung'], ['met', 'Buồn ngủ'], ['buon', 'Buồn'], ['lo_au', 'Lo lắng'], ['gian', 'Giận'], ['ngai', 'Ngại ngùng'], ['om', 'Ốm'], ['dau', 'Đau']];

/** Các kiểu tóc hợp giới tính và lứa tuổi. */
export const hairsFor = (role: Role, gender: Gender): readonly { id: AnyHair; label: string }[] =>
  role.group === 'Học sinh'
    ? (Object.keys(HAIR_STYLES) as HairStyle[]).filter((id) => HAIR_STYLES[id].gender === gender).map((id) => ({ id, label: HAIR_STYLES[id].label }))
    : (Object.keys(ADULT_HAIR) as AdultHair[]).filter((id) => ADULT_HAIR[id].gender === gender).map((id) => ({ id, label: ADULT_HAIR[id].label }));

export interface CastChoice { role: string; gender: Gender; skin: SkinTone; hair: AnyHair | null; mood: Mood; glasses: Glasses | null; outfit: OutfitChoice; pose: PoseChoice }
export const FIRST_CAST: CastChoice = { role: 'k12', gender: 'nu', skin: 'vang', hair: null, mood: 'binh_thuong', glasses: null, outfit: 'theo_vai', pose: 'dung' };
export const roleOf = (id: string): Role => ROLES.find((r) => r.id === id) ?? (ROLES[0] as Role);

const fringeOf = (hair: AnyHair): Appearance['fringe'] => (Object.hasOwn(ADULT_HAIR, hair) ? ADULT_HAIR[hair as AdultHair].fringe : HAIR_STYLES[hair as HairStyle].fringes[0]) ?? 'mai_thua';
/** Ghép các lựa chọn thành một người để vẽ. */
export function castOf(c: CastChoice): { look: Appearance; costume: Costume; student: boolean; prop: ToolId } {
  const role = roleOf(c.role), student = role.group === 'Học sinh', [own, ownHair, color] = (role[c.gender] ?? role.nu ?? role.nam) as Wear, hair = c.hair ?? ownHair;
  const costume: Costume = c.outfit === 'theo_vai' ? own : student ? STUDENT_WEAR[c.outfit] : ADULT_WEAR[c.outfit]?.[c.gender] ?? own;
  const worn = c.outfit === 'theo_vai' ? [...(role.gear ?? []), ...(CREW_GEAR[costume as TailoredId] ?? [])] : (role.gear ?? []).filter((g) => EYEWEAR.has(g));
  const lens = c.glasses === null ? undefined : LENS[c.glasses], gear = [...worn.filter((g) => c.glasses === null || !EYEWEAR.has(g)), ...(lens ? [lens] : []), ...(c.outfit === 'xung_kich' ? (['bang_xung_kich'] as const) : [])];
  const winter = student ? WINTER_SETS[c.outfit] : undefined;
  const base: Appearance = { gender: c.gender, hairStyle: hair, fringe: fringeOf(hair), hairColor: color ?? 'den', skin: c.skin, outfit: 'so_mi_quan_tay', outfitColor: 'blue', accessories: [...(c.glasses === 'can' ? (['kinh'] as const) : []), ...(winter ? (['khan_len'] as const) : [])], ...(winter ? { uniform: winter } : {}), ...(gear.length > 0 ? { gear } : {}) };
  return { look: withStature(base, role.rise ?? 0), costume, student, prop: role.prop };
}

export type PoseChoice = 'dung' | 'di_bo' | 'chay' | 'cau_thang' | 'ngoi_hoc' | 'cam_do' | 'gio';
export const POSES: readonly { id: PoseChoice; name: string; pose: Pose }[] = [
  { id: 'dung', name: 'Đứng thở', pose: 'idle' }, { id: 'di_bo', name: 'Đi bộ', pose: 'walk' }, { id: 'chay', name: 'Chạy', pose: 'run' }, { id: 'cau_thang', name: 'Lên cầu thang', pose: 'walk' },
  { id: 'ngoi_hoc', name: 'Ngồi bàn học', pose: 'sit_side' }, { id: 'cam_do', name: 'Cầm đạo cụ', pose: 'idle' }, { id: 'gio', name: 'Trời gió mạnh', pose: 'idle' },
];
