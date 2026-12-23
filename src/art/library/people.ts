import { ADULT_HAIR, type AdultHair } from '../../data/looksAdult';
import { TAILORED, type TailoredId } from '../../data/tailored';
import type { Appearance } from '../../types';
import { mixHex, type Px } from '../px';
import { CAST, look, object, person, still, type LibraryItem } from './kit';
import { WORN, type WornId } from './worn';

const hairs = Object.keys(ADULT_HAIR) as AdultHair[], clothes = Object.keys(TAILORED) as TailoredId[];
const teacherHair = (id: AdultHair, more: Partial<Appearance> = {}): Appearance => {
  const def = ADULT_HAIR[id] as { gender: 'nam' | 'nu'; fringe: Appearance['fringe']; color?: Appearance['hairColor'] };
  return look(def.gender, id, def.fringe, { hairColor: def.color ?? 'den', ...more });
};
const hairItems = (group: string): LibraryItem[] => hairs.filter((id) => ADULT_HAIR[id].group === group).map((id) => still(id, ADULT_HAIR[id].label, () => person(teacherHair(id), ADULT_HAIR[id].gender === 'nu' ? 'co_so_mi_trang' : group === 'the_duc' ? 'th_the_thao' : 'th_trang_ngan')));

const WOMEN = ['gvn_bui_gay', 'gvn_nua_kep', 'gvn_lo_cup', 'gvn_duoi_thap', 'gvn_ngang_cam', 'gvn_uon_phong'] as const, MEN = ['gvm_re_chuan', 'gvm_ngoi_7_3', 'gvm_vuot_ngan', 'gvm_muoi_tieu', 'gvm_vien_gon'] as const;
const PUPILS = [CAST.hoa, CAST.an, CAST.lan, CAST.binh, CAST.mai, CAST.cuong, CAST.thu, CAST.dung] as const;
const model = (id: TailoredId, i: number): Appearance => {
  const t = TAILORED[id];
  if (t.group === 'ao_khoac_hoc_sinh') return { ...(PUPILS[i % PUPILS.length] ?? CAST.an), accessories: [] };
  const pool: readonly AdultHair[] = t.gender === 'nam' ? MEN : WOMEN;
  return teacherHair(pool[i % pool.length] ?? 'gvm_re_chuan', { skin: (['vang', 'sang', 'ngam'] as const)[i % 3] ?? 'vang' });
};
const outfitItems = (group: string): LibraryItem[] => clothes.filter((id) => TAILORED[id].group === group).map((id, i) => still(id, TAILORED[id].label, () => person(model(id, i), id)));
const wearing = (id: WornId, who: Appearance, costume: TailoredId): LibraryItem => still(id, WORN[id], () => person(who, costume, 'idle', 0, [id], 'vui'));

/** Đôi giày đặt cạnh nhau, nhìn ngang. */
const shoes = (id: string, label: string, draw: (p: Px, x: number, y: number) => void) => still(id, label, () => object(44, 20, (p) => { draw(p, 2, 13); draw(p, 23, 16); }));
type Shoe = { c: number; sole?: number; heel?: number; open?: boolean; laces?: boolean; tall?: boolean };
const shoe = ({ c, sole = 0x3a2e2e, heel = 1, open, laces, tall }: Shoe) => (p: Px, x: number, y: number) => {
  p.part(0x2a2028, (q) => {
    q.poly([[x, y - (tall ? 9 : 6)], [x + (open ? 3 : 6), y - (tall ? 9 : 6)], [x + 8, y - (open ? 2.6 : 4.4)], [x + 14, y - 2.6], [x + 16, y], [x + 15, y + 1], [x, y + 1]], (_, j) => (j > y - 1 ? mixHex(c, 0x2a2028, 0.25) : j < y - 4 ? mixHex(c, 0xffffff, 0.12) : c));
    q.rect(x + 5, y + 1, 11, 1, sole); q.rect(x, y + 1, 4, heel, sole);
  });
  if (open) { p.ellipse(x + 7, y - 4, 3.6, 1.6, 0xe8b48c); p.line(x + 1, y - 6, x + 7, y - 6, c); } else p.rect(x + 1, y - (tall ? 9 : 6), 4.5, 1, 0x3a2a30);
  if (laces) for (let i = 0; i < 3; i++) p.line(x + 6 + i * 1.6, y - 4 + i * 0.5, x + 8 + i * 1.6, y - 4.6 + i * 0.5, 0xffffff);
  p.line(x + 10, y - 2, x + 14, y - 1, 0xffffff);
};

const nhuom = ([['nau_dam', 'Tóc nhuộm nâu trà', 'nau_dam'], ['hat_de', 'Tóc nhuộm nâu hạt dẻ', 'hat_de'], ['nau_nhat', 'Tóc nâu tự nhiên', 'nau_sang'], ['muoi_tieu', 'Tóc muối tiêu thanh lịch', 'muoi_tieu'], ['diem_bac', 'Tóc điểm bạc thái dương', 'diem_bac']] as const);
export const HAIR_WOMEN: readonly LibraryItem[] = hairItems('nu');
export const HAIR_WOMEN_EXTRA: readonly LibraryItem[] = [
  ...nhuom.map(([id, label, color]) => still(`mau_${id}`, label, () => person(teacherHair(id === 'muoi_tieu' || id === 'diem_bac' ? 'gvn_mai_lech' : 'gvn_lo_cup', { hairColor: color }), 'co_so_mi_trang'))),
  wearing('kep_doi_moi', teacherHair('gvn_duoi_vua'), 'co_so_mi_trang'), wearing('kep_ngoc', teacherHair('gvn_suon_vai'), 'co_dai_lua'), wearing('kep_den', teacherHair('gvn_ngang_cam', { hairColor: 'nau_sang' }), 'co_so_mi_soc'), wearing('chun_nhung', teacherHair('gvn_duoi_thap'), 'co_lua_no'), wearing('kinh_chu_nhat', teacherHair('gvn_bui_tet'), 'co_vest_quan'),
];
export const HAIR_MEN: readonly LibraryItem[] = ['tre', 'trung_nien', 'the_duc', 'lon_tuoi'].flatMap(hairItems);
export const CLOTHES_WOMEN: readonly LibraryItem[] = ['co_hang_ngay', 'co_thu_dong', 'co_bo_mon'].flatMap(outfitItems);
export const CLOTHES_MEN: readonly LibraryItem[] = ['thay_hang_ngay', 'thay_le_nghi', 'thay_thu_dong', 'thay_bo_mon'].flatMap(outfitItems);
export const JACKETS: readonly LibraryItem[] = outfitItems('ao_khoac_hoc_sinh');

export const EXTRAS_WOMEN: readonly LibraryItem[] = [
  shoes('giay_mui_nhon', 'Giày da mũi nhọn gót thấp', shoe({ c: 0x4a3038, heel: 3 })), shoes('giay_got_vuong', 'Giày da gót vuông', shoe({ c: 0x8a5a4a, heel: 4, sole: 0x5a3a30 })), shoes('giay_quai_got', 'Giày quai hậu gót thấp', shoe({ c: 0xcfa58a, heel: 3, open: true })), shoes('giay_bet_tron', 'Giày bệt mũi tròn', shoe({ c: 0xd9899a })), shoes('giay_vai_trang', 'Giày trắng êm chân', shoe({ c: 0xf4f6f8, sole: 0xc3cad4, laces: true, heel: 2 })),
  still('tui_xach_da', 'Túi da xách tay của cô', () => object(40, 34, (p) => { p.path([[10, 15], [13, 4], [26, 4], [29, 15]], 0x5a2f2a, 2); p.part(0x2a1c20, (q) => q.poly([[6, 14], [33, 14], [36, 31], [3, 31]], (x, y) => (y > 27 ? 0x7a4038 : x < 8 ? 0xb87068 : 0x9c564c))); p.rect(5, 19, 30, 1, 0x7a4038); p.rect(17, 17, 5, 4, 0xe9c46a); })),
  wearing('kinh_chu_nhat', CAST.co, 'co_so_mi_trang'), wearing('dong_ho_da', CAST.coTre, 'co_dai_cach_tan'), wearing('bong_tai', teacherHair('gvn_tem'), 'co_dai_nhung'), wearing('khan_lua', teacherHair('gvn_xuong_don'), 'co_khoac_da'), wearing('coi', teacherHair('gvn_duoi_vua'), 'co_the_thao'), wearing('the_ten', CAST.co, 'co_xoe_eo'),
];
export const EXTRAS_MEN: readonly LibraryItem[] = [
  shoes('giay_da_buoc_day', 'Giày da đen buộc dây', shoe({ c: 0x2f2b33, laces: false, heel: 2 })), shoes('giay_luoi', 'Giày lười da nâu', shoe({ c: 0x8a5636, sole: 0x4a2f22, heel: 2 })), shoes('giay_tap_trang', 'Giày trắng đế êm', shoe({ c: 0xf4f6f8, sole: 0x9ab0c0, laces: true, heel: 2 })), shoes('sandal_quai_da', 'Dép quai hậu da', shoe({ c: 0x6a4630, open: true })),
  wearing('that_lung', CAST.thay, 'th_trang_ngan'), wearing('dong_ho_thep', teacherHair('gvm_ngoi_6_4'), 'th_soc_manh'),
  still('tui_may_tinh', 'Túi đeo chéo đựng máy tính', () => object(44, 40, (p) => { p.path([[7, 18], [12, 5], [22, 2], [32, 5], [37, 18]], 0x26262c, 2); p.part(0x1b1b20, (q) => q.rect(5, 17, 34, 20, (_, y) => (y < 20 ? 0x5a5f68 : y > 33 ? 0x34383f : 0x474c55))); p.rect(8, 23, 28, 1, 0x2a2d33); p.box(18, 26, 8, 4, 0x8e959e, 0x2a2d33); })),
  still('cap_da_co_dien', 'Cặp da nâu kiểu xưa', () => object(44, 36, (p) => { p.path([[16, 10], [16, 4], [27, 4], [27, 10]], 0x5a3420, 2); p.part(0x2f1c14, (q) => { q.rect(4, 10, 36, 23, (_, y) => (y > 29 ? 0x7a4a2e : 0x9a6238)); q.poly([[4, 10], [40, 10], [38, 21], [6, 21]], 0xb0763f); }); for (const x of [10, 30]) { p.rect(x, 12, 3, 13, 0x6a3d26); p.box(x - 0.5, 20, 4, 4, 0xe2b95c, 0x7a5a2c); } })),
  wearing('kinh_kim_loai', CAST.thayGia, 'th_ca_vat'), wearing('coi_dong_ho', CAST.thayThe, 'th_polo_the_duc'), wearing('loa_giang', CAST.thay, 'th_xanh_nhat'), still('the_ten_thay', 'Thẻ giáo viên đeo cổ', () => person(teacherHair('gvm_tang_lich_su'), 'th_xanh_than', 'idle', 0, ['the_ten'], 'vui')),
];
export const WARM: readonly LibraryItem[] = [wearing('khan_caro', CAST.hoa, 'ak_vest_truong'), wearing('mu_len_gan', CAST.an, 'ak_gio_ni'), wearing('bit_tai', CAST.lan, 'ak_len_cai'), wearing('gang_cam_ung', CAST.binh, 'ak_phao_rong'), wearing('khau_trang', CAST.thu, 'ak_ni_khoa'), wearing('giu_nhiet', CAST.cuong, 'ak_gile_len')];
export const VENDORS: readonly LibraryItem[] = ([['bh_ao_chong_nang', teacherHair('gvn_duoi_thap'), ['non_la', 'khau_trang']], ['bh_polo_tap_de', teacherHair('gvm_chai_ngang', { skin: 'ngam' }), []], ['bh_do_bo', teacherHair('gvn_bui_gay', { hairColor: 'bac_trang' }), ['tui_bao_tu']], ['bh_tap_de_den', teacherHair('gvm_ngan_tia'), ['mu_luoi_trai']], ['bh_ban_bong', teacherHair('gvm_vien_gon', { skin: 'ngam' }), ['mu_vanh', 'tui_bao_tu']], ['bh_ao_mua', teacherHair('gvn_duoi_vua'), ['non_la']]] as const).map(([id, who, worn]) => still(id, TAILORED[id].label, () => person(who, id, 'idle', 0, worn, 'vui')));
