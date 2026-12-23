import type { Conduct, FamilyBackgroundId, Nature, PotentialLean, PotentialTier } from '../types';

export const OPEN_NAME: Readonly<Record<Nature['open'], string>> = { noi: 'Hướng nội', can_bang: 'Cân bằng', ngoai: 'Hướng ngoại' };
export const ORDER_NAME: Readonly<Record<Nature['order'], string>> = { chin_chu: 'Chỉn chu, tự giác', binh_thuong: 'Bình thường', phong_khoang: 'Phóng khoáng, dễ lơ là' };
export const natureText = (n: Nature): string => `${OPEN_NAME[n.open]} · ${ORDER_NAME[n.order]}`;

/** Những gì đã biết về một em trước khi chọn cá tính. */
export interface TraitContext {
  nature: Nature;
  home: FamilyBackgroundId;
  tier: PotentialTier;
  lean: PotentialLean;
  /** Điểm trung bình hiện tại, chưa có thì lấy điểm hồ sơ. */
  average: number;
  /** Điểm hồ sơ thuộc tốp đầu của đợt tuyển. */
  top: boolean;
  conduct: Conduct;
  /** Sức học trung bình: Lý, Hóa, Sinh, Tin, Công nghệ. */
  practical: number;
  /** Sức học trung bình: Văn, Sử, Địa, Kinh tế và Pháp luật. */
  social: number;
  english: number;
  /** Có hai môn vượt hẳn các môn còn lại. */
  skewed: boolean;
  /** Có lý do khiến điểm thấp: tự lập phải đi làm thêm, hoặc mới phải ở trọ. */
  excused: boolean;
  /** Điểm miệng kém bài 45 phút, cuối kỳ chừng này điểm; `null` khi chưa đủ điểm. */
  oralGap: number | null;
  /** Bài 15 phút kém bài 45 phút ở Văn, Sử, Địa chừng này điểm; `null` khi chưa đủ điểm. */
  cramGap: number | null;
}

type Three = readonly [number, number, number];
export interface TraitFit {
  /** Hướng nội, cân bằng, hướng ngoại. 0 là chặn hẳn. */
  open: Three;
  /** Chỉn chu, bình thường, phóng khoáng. 0 là chặn hẳn. */
  order: Three;
  /** Điểm cao, trung bình, thấp. */
  band: Three;
  /** Điều kiện để được gán lúc chọn. */
  gain?: (c: TraitContext) => boolean;
  /** Đã có mà rơi vào đây thì không còn hợp nữa. */
  lose?: (c: TraitContext) => boolean;
  /** Nhân thêm theo gia cảnh, năng lực. */
  lift?: (c: TraitContext) => number;
}

export const HIGH_MARK = 8, LOW_MARK = 6, POOR_MARK = 5;
/** Đang học đều, điểm cao và giữ Hạnh kiểm Tốt. */
export const steady = (c: Pick<TraitContext, 'average' | 'conduct'>): boolean => c.average >= HIGH_MARK && c.conduct === 'tot';
/** Vừa học yếu vừa Hạnh kiểm kém, không có lý do riêng. */
export const struggling = (c: Pick<TraitContext, 'average' | 'conduct' | 'excused'>): boolean => c.average < POOR_MARK && (c.conduct === 'yeu' || c.conduct === 'trung_binh') && !c.excused;
const not = (test: (c: TraitContext) => boolean) => (c: TraitContext) => !test(c);

const slack = { gain: not(steady), lose: steady }, earnest = { gain: not(struggling), lose: struggling };

export const TRAIT_FIT: Readonly<Record<string, TraitFit>> = {
  // --- Học tập ---
  hoc_gioi_huong_noi: { open: [2, 0, 0], order: [1.2, 1, 0.3], band: [2.5, 0.8, 0], gain: (c) => c.average >= 7.5 || c.top, lose: (c) => c.average < 6 },
  can_cu: { open: [1, 1, 1], order: [2, 1, 0], band: [1, 1.2, 0.7], gain: (c) => c.tier <= 3 },
  thong_minh_luoi: { open: [1, 1, 1], order: [0, 0, 6], band: [0.8, 1.6, 1.6], gain: (c) => c.tier >= 3 && !steady(c), lose: (c) => c.tier < 3 || steady(c) },
  mot_sach: { open: [1.6, 1, 0.4], order: [1.2, 1, 0.7], band: [1.4, 1, 0.4], gain: (c) => c.social >= c.practical - 0.2 },
  nuoc_den_chan: { open: [1, 1, 1], order: [0, 1, 1.8], band: [0.3, 1, 1.1], gain: (c) => !steady(c) && (c.cramGap === null || c.cramGap >= 1), lose: (c) => steady(c) || (c.cramGap !== null && c.cramGap < 0.1) },
  hoc_lech: { open: [1, 1, 1], order: [0.6, 1, 1.2], band: [1, 1, 1], gain: (c) => c.skewed, lift: () => 9 },
  chep_bai_dep: { open: [1.2, 1, 0.8], order: [2, 1, 0.2], band: [2, 1, 0.4], ...earnest },
  dung_gio: { open: [1, 1, 1], order: [2.2, 0.7, 0], band: [1.8, 1, 0.5] },
  ro_muc_tieu: { open: [1, 1, 1], order: [1.6, 1, 0.3], band: [2, 0.9, 0.3], ...earnest },
  cang_vap: { open: [0.9, 1, 1.1], order: [1.4, 1, 0.5], band: [1.8, 1.1, 0.8] },
  thuc_hanh: { open: [1, 1, 1], order: [1, 1, 1], band: [1.8, 1.1, 0.8], gain: (c) => c.practical >= c.social + 0.2, lose: (c) => c.practical < c.social - 0.4 },
  hay_quen: { open: [1, 1, 1], order: [0, 1, 1.9], band: [0.15, 0.7, 1.8] },
  nong_ret: { open: [1, 1, 1], order: [0.5, 1, 1.3], band: [0.2, 0.8, 1.7] },
  // --- Giao tiếp ---
  cay_hai_cua_lop: { open: [0, 0.8, 1.8], order: [0.4, 1, 1.5], band: [0.6, 1, 1.1] },
  lop_truong_guong_mau: { open: [0.6, 1.1, 1.3], order: [2.2, 0.8, 0], band: [2, 1, 0.4], ...earnest },
  hoa_dong: { open: [0, 1, 2.2], order: [1, 1, 1], band: [1, 1, 1] },
  tram_lang: { open: [2.4, 0.4, 0], order: [1.1, 1, 0.9], band: [1, 1, 1] },
  trong_tinh_cam: { open: [1.2, 1, 0.9], order: [1, 1, 1], band: [0.8, 1, 1] },
  thao_tin: { open: [0, 0.8, 1.8], order: [0.4, 1, 1.5], band: [0.4, 1, 1.2] },
  giup_ban: { open: [0.3, 1.1, 1.6], order: [1.2, 1, 0.7], band: [2.2, 0.7, 0.1], lose: (c) => c.average < POOR_MARK },
  kheo_ngoai_giao: { open: [0, 0.7, 2], order: [1.1, 1, 0.8], band: [1, 1, 0.9] },
  rieng_tu: { open: [2.2, 0.5, 0], order: [1.1, 1, 0.9], band: [1, 1, 1] },
  so_len_bang: { open: [2.2, 0, 0], order: [1, 1, 1], band: [0.6, 1, 1.2], gain: (c) => c.oralGap === null || c.oralGap >= 1, lose: (c) => c.oralGap !== null && c.oralGap < 0.1 },
  // --- Đời sống ---
  cu_dem: { open: [1.1, 1, 1], order: [0.2, 1, 1.8], band: [0.2, 0.8, 1.8], ...slack },
  buong_binh: { open: [0.7, 1, 1.2], order: [0, 0.7, 2], band: [0.2, 0.9, 1.3], ...slack },
  the_thao: { open: [0.4, 1, 2], order: [1, 1, 1], band: [0.8, 1, 1.1] },
  me_an_can_tin: { open: [0.8, 1, 1.2], order: [0.5, 1, 1.4], band: [0.4, 1, 1.8] },
  hay_om_vat: { open: [1.1, 1, 0.9], order: [1, 1, 1], band: [0.7, 0.8, 0.9] },
  truong_thanh_som: { open: [1, 1, 1], order: [1.5, 1, 0.3], band: [1.1, 1, 0.9], lift: (c) => ({ tu_lap: 3, vuot_kho: 2.2, binh_di: 0.8, kinh_doanh: 0.1, tri_thuc: 0.2 })[c.home] },
  sach_se: { open: [1.1, 1, 1], order: [2.2, 0.8, 0.15], band: [1.2, 1, 0.7] },
  lach_noi_quy: { open: [0.6, 1, 1.3], order: [0, 0.4, 2.2], band: [0.1, 0.6, 1.8], ...slack },
  // --- Tâm lý, năng khiếu ---
  ap_luc_gia_dinh: { open: [1.2, 1, 0.8], order: [1.3, 1, 0.7], band: [1.4, 1, 0.8], lift: (c) => ({ tri_thuc: 2.6, kinh_doanh: 1.2, binh_di: 0.4, vuot_kho: 0.4, tu_lap: 0.1 })[c.home] },
  hay_tui_than: { open: [2, 0.6, 0.2], order: [1, 1, 1], band: [0.6, 1, 1.2] },
  da_tai_nghe_thuat: { open: [0, 0.8, 2], order: [0.8, 1, 1.2], band: [0.8, 1, 1], lift: (c) => (c.lean === 'sang_tao' ? 1.7 : 1) },
  vung_tam_ly: { open: [0.8, 1, 1.2], order: [1.4, 1, 0.6], band: [1.7, 1, 0.3] },
  cau_toan_so_sai: { open: [1.5, 1, 0.6], order: [1.8, 1, 0.2], band: [1.4, 1, 0.3] },
  dau_tau_phong_trao: { open: [0, 1, 2], order: [1, 1, 1], band: [1, 1, 0.8] },
  // Tiếng Anh từ khá trở lên, và nhà khá giả hoặc thật sự có sức săn học bổng.
  uoc_mo_du_hoc: { open: [0.8, 1, 1.2], order: [1.4, 1, 0.5], band: [2, 1.2, 0.2], gain: (c) => c.english >= 6.5 && (c.home === 'kinh_doanh' || c.home === 'tri_thuc' || (c.nature.order === 'chin_chu' && c.tier >= 3)), lose: (c) => c.english < 5.5, lift: () => 1.8 },
};
