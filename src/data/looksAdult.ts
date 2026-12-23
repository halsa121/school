import type { Fringe } from './looks';

/** Kiểu tóc của giáo viên và người lớn. Cách vẽ nằm ở `src/art/hairAdult.ts`; game chưa dùng khi tạo người mới. */
export type AdultHairColor = 'hat_de' | 'diem_bac' | 'muoi_tieu' | 'bac_trang';
interface HairDef { label: string; gender: 'nam' | 'nu'; group: string; fringe: Fringe; color?: AdultHairColor | 'den' | 'nau_dam' | 'nau_sang' }
const nu = (label: string, fringe: Fringe, color?: HairDef['color']): HairDef => ({ label, gender: 'nu', group: 'nu', fringe, ...(color ? { color } : {}) });
const nam = (group: string) => (label: string, fringe: Fringe, color?: HairDef['color']): HairDef => ({ label, gender: 'nam', group, fringe, ...(color ? { color } : {}) });
const tre = nam('tre'), chuan = nam('trung_nien'), khoe = nam('the_duc'), gia = nam('lon_tuoi');

export const ADULT_HAIR = {
  gvn_dai_thang: nu('Tóc dài đen thẳng', 'mai_bay', 'den'),
  gvn_dai_gon: nu('Tóc dài gợn sóng mềm', 'ngoi_lech', 'nau_dam'),
  gvn_dai_tang: nu('Tóc dài tỉa tầng', 'mai_cheo', 'nau_sang'),
  gvn_lo_cup: nu('Tóc lỡ tỉa tầng uốn cụp', 'mai_bay', 'hat_de'),
  gvn_xuong_don: nu('Tóc thẳng ngang xương đòn', 'ngoi_giua', 'den'),
  gvn_ngang_cam: nu('Tóc ngắn ngang cằm', 'mai_bang', 'den'),
  gvn_suon_vai: nu('Tóc suôn ngang vai', 'ngoi_lech', 'nau_dam'),
  gvn_uon_phong: nu('Tóc uốn phồng bồng bềnh', 'mai_cheo', 'hat_de'),
  gvn_xoan_ngan: nu('Tóc ngắn uốn xoăn', 'mai_cheo', 'nau_dam'),
  gvn_tang_ngan: nu('Tóc ngắn tỉa tầng đứng tuổi', 'mai_cheo', 'diem_bac'),
  gvn_tem: nu('Tóc tém gọn gàng', 'ngoi_lech', 'den'),
  gvn_mai_lech: nu('Tóc lỡ mái lệch', 'mai_cheo', 'nau_sang'),
  gvn_bui_gay: nu('Tóc búi gáy', 'ngoi_giua', 'den'),
  gvn_cuon_dung: nu('Tóc cuộn đứng sau gáy', 'mai_cheo', 'nau_dam'),
  gvn_xoan_kep: nu('Tóc xoắn kẹp càng cua', 'mai_bay', 'hat_de'),
  gvn_nua_kep: nu('Tóc nửa đầu kẹp càng cua', 'mai_bay', 'nau_sang'),
  gvn_nua_no: nu('Tóc nửa đầu kẹp nơ', 'ngoi_lech', 'den'),
  gvn_duoi_thap: nu('Tóc buộc thấp suôn', 'ngoi_giua', 'den'),
  gvn_duoi_vua: nu('Tóc buộc vừa gọn gàng', 'mai_cheo', 'nau_dam'),
  gvn_bui_tet: nu('Tóc búi tết thấp', 'ngoi_lech', 'nau_dam'),
  gvn_bui_cao: nu('Tóc búi cao gọn', 'mai_kep', 'den'),
  gvn_bui_lech: nu('Tóc búi thấp lệch bên', 'mai_bay', 'muoi_tieu'),

  gvm_ngoi_7_3: tre('Tóc rẽ ngôi 7/3 trẻ trung', 'mai_nam_cheo'),
  gvm_ngoi_6_4: tre('Tóc rẽ ngôi 6/4 trẻ trung', 'mai_nam_vuot'),
  gvm_ngan_lech: tre('Tóc ngắn chải lệch nhẹ', 'mai_nam_cheo', 'nau_dam'),
  gvm_ngan_tia: tre('Tóc ngắn tỉa rối', 'mai_nam_tia'),
  gvm_cao_gay: tre('Tóc cạo gáy gọn', 'mai_nam_hai_ben'),
  gvm_vuot_ngan: tre('Tóc ngắn vuốt lên', 'mai_nam_vuot', 'nau_dam'),
  gvm_thon_gay: tre('Tóc cạo mờ thon gáy', 'mai_nam_vuot'),
  gvm_dau_phay: tre('Tóc dấu phẩy mềm', 'mai_nam_phay', 'nau_dam'),
  gvm_tang_lich_su: tre('Tóc ngắn tỉa tầng lịch sự', 'mai_nam_cheo'),
  gvm_gon_tu_nhien: tre('Tóc ngắn gợn tự nhiên', 'mai_nam_tia', 'nau_sang'),

  gvm_re_chuan: chuan('Tóc rẽ ngôi chuẩn mực', 'mai_nam_cheo'),
  gvm_chai_ngang: chuan('Tóc ngắn chải ngang', 'mai_nam_cheo', 'diem_bac'),
  gvm_vuot_bong: chuan('Tóc vuốt ngược bóng mượt', 'mai_nam_vuot'),
  gvm_vien_gon: chuan('Tóc ngắn viền gọn', 'mai_nam_khong'),
  gvm_phong_thap: chuan('Tóc vuốt phồng thấp', 'mai_nam_vuot', 'nau_dam'),
  gvm_chai_nguoc: chuan('Tóc chải ngược gọn', 'mai_nam_vuot', 'diem_bac'),
  gvm_thang_ngan: chuan('Tóc thẳng cắt ngắn', 'mai_nam_bang'),
  gvm_hoi_roi: chuan('Tóc hơi rối kiểu học giả', 'mai_nam_tia', 'muoi_tieu'),
  gvm_ngoi_giua: chuan('Tóc rẽ ngôi giữa kiểu xưa', 'mai_nam_hai_ben'),
  gvm_day_lech: chuan('Tóc dày vuốt lệch', 'mai_nam_cheo', 'nau_dam'),

  gvm_hui_cao: khoe('Tóc húi cao gọn', 'mai_nam_khong'),
  gvm_dinh_ba_phan: khoe('Tóc húi cua', 'mai_nam_khong'),
  gvm_nha_binh: khoe('Tóc nhà binh cạo cao', 'mai_nam_khong'),
  gvm_dinh_bang: khoe('Tóc ngắn đỉnh bằng', 'mai_nam_khong'),
  gvm_dinh_nhon: khoe('Tóc ngắn vuốt nhọn', 'mai_nam_tia'),
  gvm_mai_ngan: khoe('Tóc ngắn mái cụt', 'mai_nam_bang'),
  gvm_cao_mo: khoe('Tóc húi cua cạo mờ', 'mai_nam_khong'),

  gvm_hoi_tran: gia('Tóc gọn hói trán', 'mai_nam_khong', 'diem_bac'),
  gvm_muoi_tieu: gia('Tóc muối tiêu rẽ ngôi', 'mai_nam_cheo', 'muoi_tieu'),
  gvm_mai_bac: gia('Tóc điểm bạc hai bên', 'mai_nam_vuot', 'diem_bac'),
  gvm_thua_dinh: gia('Tóc ngắn thưa đỉnh', 'mai_nam_khong', 'muoi_tieu'),
  gvm_bac_vuot: gia('Tóc bạc trắng vuốt ngược', 'mai_nam_vuot', 'bac_trang'),
  gvm_bac_ngan: gia('Tóc bạc trắng cắt ngắn', 'mai_nam_khong', 'bac_trang'),
  gvm_dau_troc: gia('Đầu cạo trọc', 'mai_nam_khong'),
  gvm_hoi_dinh: gia('Hói đỉnh, tóc gọn hai bên', 'mai_nam_khong', 'muoi_tieu'),
  gvm_nghe_si: gia('Tóc gợn dài chấm cổ kiểu nghệ sĩ', 'mai_nam_hai_ben', 'muoi_tieu'),
} as const satisfies Record<string, HairDef>;
export type AdultHair = keyof typeof ADULT_HAIR;
export const adultHairOf = (id: AdultHair): HairDef => ADULT_HAIR[id];
export const isAdultHair = (id: string): id is AdultHair => Object.hasOwn(ADULT_HAIR, id);
