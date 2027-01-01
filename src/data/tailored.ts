/**
 * Trang phục khai báo bằng dữ liệu: đồ của giáo viên, áo khoác mùa đông của học sinh, đồ của người bán hàng.
 * Mỗi bộ là một dòng; cách vẽ từng kiểu cổ, hoa văn và chi tiết nằm ở `src/art/tailoredArt.ts`.
 */
export type Print = 'hoa' | 'sen' | 'gam' | 'chuyen_sac' | 'nhung' | 'soc' | 'caro' | 'da' | 'tran_bong' | 'tran_ngang' | 'long_cuu' | 'gan' | 'van_len';
export type Neck = 'ao_dai' | 'so_mi' | 'ca_vat' | 'no' | 'vest' | 'tim' | 'co_lo' | 'tron' | 'khoa' | 'polo' | 'mu' | 'cai_giua' | 'ba_ba';
export type Trim = 'that_lung' | 'khan_lua' | 'xoe_eo' | 'quan_ham' | 'tap_de' | 'huy_hieu' | 'doan' | 'khuy_go' | 'mu_long' | 'soc_tay' | 'tui_duoi' | 'phoi_vai' | 'chu_ngang' | 'in_hinh' | 'soc_tap_de' | 'yem' | 'cao_su' | 'phan_quang' | 'cau_vai' | 'vien_xanh' | 'ong_nghe' | 'chu_thap';
export interface Tailored {
  label: string; gender: 'nam' | 'nu' | 'ca_hai'; group: string;
  top: number; sleeve?: number; short?: true; bottom?: number;
  legs?: 'quan' | 'vay'; hem?: number; flare?: number; dress?: true; outer?: true; loose?: number;
  /** Vạt áo khoác dài quá hông chừng này điểm. */
  coat?: number;
  neck: Neck; print?: Print; ink?: number; under?: number; accent?: number; trims?: readonly Trim[]; shoes?: 'trang' | 'den' | 'nau';
}
type Rest = Partial<Omit<Tailored, 'label' | 'gender' | 'group' | 'top' | 'neck'>>;
const make = (group: string, gender: Tailored['gender']) => (label: string, top: number, neck: Neck, bottom: number | undefined, rest: Rest = {}): Tailored => ({ label, gender, group, top, neck, ...(bottom === undefined ? {} : { bottom }), ...rest });
const cN = make('co_hang_ngay', 'nu'), cD = make('co_thu_dong', 'nu'), cB = make('co_bo_mon', 'nu');
const tN = make('thay_hang_ngay', 'nam'), tL = make('thay_le_nghi', 'nam'), tD = make('thay_thu_dong', 'nam'), tB = make('thay_bo_mon', 'nam');
const ao = make('ao_khoac_hoc_sinh', 'ca_hai');
const ky = make('ky_yeu', 'ca_hai');
const hV = make('hoc_vien', 'ca_hai'), vB = make('nv_bao_ve', 'ca_hai'), vC = make('nv_can_tin', 'ca_hai'), vL = make('nv_lao_cong', 'ca_hai'), vY = make('nv_y_te', 'ca_hai');
const DEN = 0x444c5e, THAN = 0x334163, TRANG = 0xfcfcfb, KEM = 0xf0e4cc, NAU = 0x7a5a40, OLIU = 0x657249, DOAN = 0x2e6da8;
const dai = { dress: true as const };

export const TAILORED = {
  // --- Cô giáo: hằng ngày -----------------------------------------------------
  co_dai_lua: cN('Áo dài lụa sen hồng', 0xd97a96, 'ao_dai', TRANG, dai),
  co_dai_hoa: cN('Áo dài lụa in hoa', 0xbfdcea, 'ao_dai', TRANG, { ...dai, print: 'hoa', ink: 0xe2708a }),
  co_dai_sen: cN('Áo dài thêu hoa sen', 0x6ca39e, 'ao_dai', TRANG, { ...dai, print: 'sen', ink: 0xf28ba8 }),
  co_dai_nhung: cN('Áo dài nhung trang trọng', 0x5c2440, 'ao_dai', 0x2f2430, { ...dai, print: 'nhung', ink: 0xa85a7c }),
  co_dai_gam: cN('Áo dài gấm hoa văn', 0xb8352f, 'ao_dai', 0xf3e3b8, { ...dai, print: 'gam', ink: 0xf2c95c }),
  co_dai_von: cN('Áo dài voan chuyển sắc', 0xf3c7d8, 'ao_dai', TRANG, { ...dai, print: 'chuyen_sac', ink: 0x8f7fd0 }),
  co_dai_trang: cN('Áo dài trắng cô giáo trẻ', TRANG, 'ao_dai', TRANG, dai),
  co_dai_cach_tan: cN('Áo dài cách tân tay ngắn', 0xe5c167, 'ao_dai', KEM, { ...dai, short: true, print: 'hoa', ink: 0xfaf7f0 }),
  co_so_mi_trang: cN('Sơ mi trắng, quần tây đen', TRANG, 'so_mi', DEN),
  co_von_but_chi: cN('Áo voan tay phồng, váy bút chì', 0xf6dfe2, 'so_mi', 0x3b3f55, { legs: 'vay', hem: 5, loose: 0.8 }),
  co_lua_no: cN('Áo lụa thắt nơ, quần ống rộng', 0xe9e0f2, 'no', 0x5b5470, { flare: 2.6, accent: 0xc7b3dd }),
  co_nhat_vay_xoe: cN('Sơ mi màu nhạt, váy xòe', 0xd6ebdc, 'so_mi', 0x86a58f, { legs: 'vay', hem: 6 }),
  co_xoe_eo: cN('Áo xòe eo, quần sẫm', 0xd98a94, 'tron', DEN, { trims: ['xoe_eo'], outer: true }),
  co_so_mi_soc: cN('Sơ mi kẻ sọc, quần xanh than', 0xeaf1f8, 'so_mi', THAN, { print: 'soc', ink: 0x7fa8cc }),
  co_dam_so_mi: cN('Đầm sơ mi thắt lưng', 0xa9bfd6, 'so_mi', 0xa9bfd6, { legs: 'vay', hem: 6, trims: ['that_lung'], ink: 0x7a5a40 }),
  co_dam_xep_ly: cN('Đầm xếp ly kín đáo', 0x9c5a72, 'tron', 0x9c5a72, { legs: 'vay', hem: 7 }),
  co_dam_da: cN('Đầm suông viền dạ', 0xf2e8d8, 'tron', 0xf2e8d8, { legs: 'vay', hem: 4, short: true, print: 'da', ink: 0x4a4f63 }),
  // --- Cô giáo: thu đông ------------------------------------------------------
  co_vest_quan: cD('Vét khoác ngoài, quần tây', 0x4d5f82, 'vest', DEN, { outer: true }),
  co_bo_vest: cD('Bộ vét công sở', 0x8a8494, 'vest', 0x8a8494, { outer: true, under: 0xf6dfe2 }),
  co_bo_da: cD('Áo dạ dệt cùng chân váy', 0xe3cfc0, 'cai_giua', 0xe3cfc0, { legs: 'vay', hem: 4, outer: true, print: 'da', ink: 0x8f5f6a }),
  co_len_mong: cD('Áo len mỏng khoác đầm', 0xd8b88e, 'cai_giua', 0x6b7fa0, { legs: 'vay', hem: 6, outer: true, under: 0x6b7fa0 }),
  co_co_lo: cD('Áo len cổ lọ, váy dạ xếp ly', 0xc9a48a, 'co_lo', 0x5a4a50, { legs: 'vay', hem: 6, outer: true, loose: 0.4 }),
  co_mang_to: cD('Măng tô thắt đai', 0xcfae7c, 'vest', DEN, { outer: true, coat: 9, trims: ['that_lung'], ink: 0x8a6a45, under: KEM }),
  co_khoac_da: cD('Áo khoác dạ dài, khăn lụa', 0x7d4a55, 'vest', DEN, { outer: true, coat: 10, trims: ['khan_lua'], accent: 0xe9c46a }),
  co_gile_bong: cD('Áo gi lê trần bông, sơ mi dài tay', 0x6f8f7f, 'khoa', DEN, { outer: true, sleeve: TRANG, print: 'tran_bong' }),
  // --- Cô giáo: bộ môn ----------------------------------------------------------
  co_the_thao: cB('Bộ thể thao của cô thể dục', 0xd9584a, 'khoa', 0x2f3a58, { outer: true, loose: 0.6, trims: ['soc_tay'], shoes: 'trang' }),
  co_polo_the_duc: cB('Áo cổ bẻ, quần thể thao', 0x5fa9d0, 'polo', 0x2f3a58, { short: true, shoes: 'trang' }),
  co_ao_blu: cB('Áo blu trắng phòng thí nghiệm', TRANG, 'vest', THAN, { outer: true, coat: 8, under: 0xa9cdee, trims: ['tui_duoi'] }),
  co_ao_doan: cB('Áo xanh Đoàn, quần sẫm', DOAN, 'so_mi', DEN, { trims: ['doan'] }),
  co_quan_phuc: cB('Trang phục dạy quốc phòng', OLIU, 'so_mi', OLIU, { trims: ['quan_ham', 'that_lung'], ink: 0x6d4a30 }),
  co_tap_de: cB('Tạp dề vải lanh dạy mỹ thuật', 0xf3efe6, 'so_mi', 0x6a7f9c, { trims: ['tap_de'], accent: 0xc9a878 }),
  co_nhan_vien: cB('Áo nhân viên, quần bò sẫm', 0x4f8f86, 'polo', 0x42566e, { short: true, trims: ['huy_hieu'], shoes: 'trang' }),
  // --- Thầy giáo: hằng ngày -------------------------------------------------------
  th_trang_ngan: tN('Sơ mi trắng ngắn tay, quần đen', TRANG, 'so_mi', DEN, { short: true }),
  th_trang_xan: tN('Sơ mi trắng xắn tay, quần xanh than', TRANG, 'so_mi', THAN, { short: true, loose: 0.6 }),
  th_xanh_nhat: tN('Sơ mi xanh nhạt, quần xám than', 0xa9cdee, 'so_mi', 0x4a4e58),
  th_soc_manh: tN('Sơ mi kẻ sọc mảnh, quần đen', 0xf1f3f8, 'so_mi', DEN, { print: 'soc', ink: 0x93a7c4 }),
  th_caro_nho: tN('Sơ mi ca rô nhỏ, quần ka ki', 0xdfe8ee, 'so_mi', 0x9a7f58, { print: 'caro', ink: 0x5f86a8 }),
  th_be: tN('Sơ mi màu be, quần nâu', 0xeadbbd, 'so_mi', NAU),
  th_bo_ngoai: tN('Sơ mi vạt bằng thả ngoài', 0xc7d9c6, 'so_mi', 0x55585f, { short: true, outer: true, loose: 0.8, trims: ['tui_duoi'] }),
  th_polo_sam: tN('Áo cổ bẻ sẫm, quần tây', 0x3f5a52, 'polo', 0x4a4038, { short: true }),
  th_xanh_than: tN('Sơ mi xanh than, quần xám', 0x35466e, 'so_mi', 0x8d93a3),
  // --- Thầy giáo: lễ nghi ----------------------------------------------------------
  th_ca_vat: tL('Sơ mi trắng, cà vạt lụa', TRANG, 'ca_vat', DEN, { accent: 0x3f6fb0 }),
  th_vest_den: tL('Bộ vét đen, cà vạt đỏ', 0x3a3d4a, 'vest', 0x3a3d4a, { outer: true, accent: 0x9c3038 }),
  th_vest_than: tL('Bộ vét xanh than', 0x334163, 'vest', 0x334163, { outer: true, accent: 0x8fa9cc }),
  th_vest_xam: tL('Bộ vét xám, cà vạt kẻ', 0x444c5e, 'vest', 0x444c5e, { outer: true, accent: 0xb0883a }),
  th_dai_gam: tL('Áo dài gấm nam truyền thống', 0x24406e, 'ao_dai', TRANG, { ...dai, print: 'gam', ink: 0x6f9bd0 }),
  th_dai_cach_tan: tL('Áo dài nam cách tân vạt ngắn', 0x8a3038, 'ao_dai', DEN, { outer: true, coat: 6, print: 'gam', ink: 0xd98a5c }),
  // --- Thầy giáo: thu đông -----------------------------------------------------------
  th_blazer_than: tD('Vét xanh than, quần xám', THAN, 'vest', 0x9a9fab, { outer: true }),
  th_gile_len: tD('Gi lê len cổ tim, sơ mi', 0x7d4a4a, 'tim', 0x4a4e58, { outer: true, sleeve: TRANG, print: 'van_len' }),
  th_len_co_tron: tD('Áo len cổ tròn, sơ mi trong', 0x5f7f9c, 'tron', 0x4a4038, { outer: true, loose: 0.4, under: TRANG }),
  th_len_cai: tD('Áo len cài cúc khoác sơ mi', 0x8a7458, 'cai_giua', DEN, { outer: true, loose: 0.4 }),
  th_ao_gio: tD('Áo gió khóa kéo sẫm', 0x3d4454, 'khoa', 0x55585f, { outer: true, loose: 0.8 }),
  th_ao_bong: tD('Áo trần bông mỏng', 0x4b6050, 'khoa', DEN, { outer: true, loose: 1, print: 'tran_ngang' }),
  th_khoac_da: tD('Áo khoác dạ dài', 0x3a3a42, 'vest', DEN, { outer: true, coat: 11, accent: 0x7a3038 }),
  th_co_lo_vest: tD('Áo len cổ lọ trong vét', 0x4a4038, 'vest', DEN, { outer: true, under: 0xd9cdb8 }),
  // --- Thầy giáo: bộ môn ---------------------------------------------------------------
  th_the_thao: tB('Bộ thể thao của thầy thể dục', 0x3e73ae, 'khoa', 0x334163, { outer: true, loose: 0.8, trims: ['soc_tay'], shoes: 'trang' }),
  th_polo_the_duc: tB('Áo cổ bẻ, quần thể thao', 0xe0703f, 'polo', 0x2f3a58, { short: true, shoes: 'trang' }),
  th_ao_blu: tB('Áo blu trắng phòng thí nghiệm', TRANG, 'vest', DEN, { outer: true, coat: 9, under: 0xa9cdee, trims: ['tui_duoi'] }),
  th_quan_phuc: tB('Trang phục dạy quốc phòng', OLIU, 'so_mi', OLIU, { trims: ['quan_ham', 'that_lung'], ink: 0x6d4a30 }),
  th_ao_doan: tB('Áo xanh Đoàn, quần đen', DOAN, 'so_mi', DEN, { trims: ['doan'] }),
  th_nhan_vien: tB('Áo nhân viên, quần sẫm', 0x4f8f86, 'polo', 0x3a3f4a, { short: true, trims: ['huy_hieu'] }),
  th_xuong: tB('Áo bảo hộ xưởng thực hành', 0x5a7391, 'khoa', 0x4a4e58, { outer: true, coat: 5, trims: ['tui_duoi'], loose: 0.6 }),
  // --- Học sinh: áo khoác ngoài đồng phục mùa đông --------------------------------------
  ak_gio_phoi: ao('Áo gió rộng phối màu', 0x3d74bd, 'khoa', undefined, { outer: true, loose: 1.4, trims: ['phoi_vai'], accent: 0xfcfcfb }),
  ak_gio_ni: ao('Áo gió lót nỉ mùa đông', 0x2f5fa3, 'khoa', undefined, { outer: true, loose: 1.2, trims: ['mu_long'], accent: 0xe9e2d2 }),
  ak_bong_chay: ao('Áo khoác bóng chày của trường', 0x8f3445, 'khoa', undefined, { outer: true, loose: 1, sleeve: KEM, trims: ['chu_ngang'], accent: 0xf2c95c }),
  ak_vest_truong: ao('Vét học đường đỏ đô', 0x7a2a37, 'vest', undefined, { outer: true, trims: ['huy_hieu'], accent: 0x33466f }),
  ak_len_cai: ao('Áo len cài cúc', 0xd8b88e, 'cai_giua', undefined, { outer: true, loose: 0.4 }),
  ak_gile_len: ao('Gi lê len cổ tim', 0x3f5688, 'tim', undefined, { outer: true, sleeve: TRANG, print: 'van_len', accent: 0xe8c98f }),
  ak_ni_co_tron: ao('Áo nỉ cổ tròn in chữ', 0x8d93a3, 'tron', undefined, { outer: true, loose: 0.8, trims: ['chu_ngang'], accent: 0xfcfcfb }),
  ak_phao_rong: ao('Áo phao rộng vải mờ', 0x55617d, 'mu', undefined, { outer: true, loose: 1.8, print: 'tran_ngang' }),
  ak_phao_lung: ao('Áo phao lửng vải bóng', 0xe58fa4, 'khoa', undefined, { outer: true, loose: 1.6, print: 'tran_ngang', ink: 0xfaf7f0 }),
  ak_ni_khoa: ao('Áo nỉ mũ khóa kéo rộng', 0x5f8f7a, 'mu', undefined, { outer: true, loose: 1.2, accent: 0xf4f1ea }),
  ak_ni_mu: ao('Áo nỉ mũ in hình', 0xe0a23c, 'mu', undefined, { outer: true, loose: 1.2, trims: ['in_hinh'] }),
  ak_long_cuu: ao('Áo lông cừu bông xù', 0xf0e4cc, 'khoa', undefined, { outer: true, loose: 1.4, print: 'long_cuu', accent: 0x9a7a58 }),
  ak_tran_mong: ao('Áo trần quả trám mỏng', 0x8a8f5a, 'cai_giua', undefined, { outer: true, loose: 0.6, print: 'tran_bong' }),
  ak_da_khuy_go: ao('Áo dạ khuy gỗ có mũ', 0xb98a55, 'mu', undefined, { outer: true, loose: 0.8, coat: 5, trims: ['khuy_go'] }),
  ak_nhung_tam: ao('Áo khoác nhung tăm', 0x8a5a3a, 'so_mi', undefined, { outer: true, loose: 0.8, print: 'gan', trims: ['tui_duoi'] }),
  ak_mu_long: ao('Áo khoác chống nước mũ viền lông', 0x5a6350, 'mu', undefined, { outer: true, loose: 1.4, coat: 4, trims: ['mu_long', 'tui_duoi'], accent: 0xe6d3b0 }),
  // --- Đồ chụp ảnh kỷ yếu ---------------------------------------------------------------
  ky_dai_trang: ky('Áo dài trắng nữ sinh', TRANG, 'ao_dai', TRANG, { ...dai, shoes: 'trang' }),
  ky_vet_den: ky('Vét đen, cà vạt đỏ', 0x2d2d33, 'vest', 0x2d2d33, { outer: true, accent: 0xc0392f, shoes: 'den' }),
  ky_cu_nhan: ky('Áo cử nhân', 0x24365e, 'vest', 0x24365e, { outer: true, loose: 1.4, coat: 13, trims: ['khan_lua'], accent: 0xf2c24a, shoes: 'den' }),
  ky_xua_hoa: ky('Sơ mi hoa, quần ống loe', 0xe8b04c, 'so_mi', 0x7a4a34, { flare: 3, print: 'hoa', ink: 0xc8463f, shoes: 'nau' }),
  ky_xua_caro: ky('Sơ mi ca rô, quần bò ống loe', 0xe9dcc0, 'so_mi', 0x4f6f94, { flare: 3, print: 'caro', ink: 0xa8522f, shoes: 'nau' }),
  ky_viet_do: ky('Áo gấm đỏ', 0xb8352f, 'ao_dai', TRANG, { ...dai, print: 'gam', ink: 0xf2c95c }),
  ky_viet_xanh: ky('Áo gấm xanh', 0x24507a, 'ao_dai', TRANG, { ...dai, print: 'gam', ink: 0x8fc0e6 }),
  ky_viet_tim: ky('Áo gấm tím Huế', 0x7a4f9a, 'ao_dai', TRANG, { ...dai, print: 'gam', ink: 0xd9b8ee }),
  ky_ba_ba_nau: ky('Áo bà ba nâu', 0x8a5f44, 'ba_ba', DEN, { outer: true, loose: 0.6, flare: 1.4, shoes: 'nau' }),
  ky_ba_ba_tim: ky('Áo bà ba tím', 0xa67ac0, 'ba_ba', DEN, { outer: true, loose: 0.6, flare: 1.4, shoes: 'nau' }),
  ky_ba_ba_hong: ky('Áo bà ba hồng', 0xe89ab0, 'ba_ba', DEN, { outer: true, loose: 0.6, flare: 1.4, shoes: 'nau' }),
  ky_phim_da: ky('Áo khoác da, áo thun trắng', 0x35282a, 'cai_giua', 0x42566e, { outer: true, loose: 0.8, shoes: 'nau' }),
  ky_phim_vet: ky('Vét rộng vai màu kem', 0xe6d2a8, 'vest', 0xe6d2a8, { outer: true, loose: 1.2, under: 0x8f2f3a, shoes: 'nau' }),
  ky_phim_do: ky('Đầm đỏ tay dài', 0xb52f3c, 'tron', 0xb52f3c, { legs: 'vay', hem: 6, shoes: 'den' }),
  ky_thun_trang: ky('Áo thun trắng, quần bò', TRANG, 'tron', 0x5b7189, { short: true, outer: true, loose: 0.8, shoes: 'trang' }),
  // --- Người bán hàng rong ----------------------------------------------------------------
  bh_ao_chong_nang: make('ban_hang', 'nu')('Cô bán hàng mặc áo chống nắng', 0xe9a7b8, 'mu', 0x4a4458, { outer: true, loose: 0.8, print: 'hoa', ink: 0xfaf7f0 }),
  bh_polo_tap_de: make('ban_hang', 'nam')('Chú bán hàng đeo tạp dề kẻ', 0x6f8fb0, 'polo', 0x4a4e58, { short: true, trims: ['soc_tap_de'], accent: 0xd9584a }),
  bh_do_bo: make('ban_hang', 'nu')('Bà bán hàng mặc đồ bộ hoa', 0x8a6fa8, 'ba_ba', 0x8a6fa8, { outer: true, loose: 0.8, print: 'hoa', ink: 0xf3d2e0 }),
  bh_tap_de_den: make('ban_hang', 'nam')('Anh bán trà tạp dề đen', 0xf3efe6, 'tron', 0x42566e, { short: true, trims: ['tap_de'], accent: 0x3a3a42 }),
  bh_ban_bong: make('ban_hang', 'nam')('Chú bán bóng bay', 0xc9a25a, 'so_mi', 0x6a5a48, { short: true, outer: true, loose: 0.8, print: 'caro', ink: 0x8a5a3a }),
  bh_ao_mua: make('ban_hang', 'ca_hai')('Người bán hàng khoác áo mưa', 0xf2cf4a, 'mu', 0x4a4e58, { outer: true, loose: 2.4 }),
  // --- Bảo vệ, trông xe ---------------------------------------------------------------------
  // --- Người làm ở Học viện Tinh Hoa -------------------------------------------
  hv_tai_xe: hV('Bộ vét đen của bác tài', 0x2d3040, 'vest', 0x2d3040, { outer: true, trims: ['khuy_go'], accent: 0x2d3040, shoes: 'den' }),
  hv_quan_gia: hV('Áo đuôi tôm của quản gia', 0x26272f, 'vest', 0x4a4d5c, { outer: true, coat: 6, accent: 0xe9c46a, shoes: 'den' }),
  hv_phuc_vu: hV('Gi lê nhung, nơ đen của người phục vụ', 0x7a2b3a, 'no', 0x2a2b35, { outer: true, sleeve: TRANG, accent: 0x26272f, shoes: 'den' }),
  hv_lam_vuon: hV('Áo lanh, tạp dề của người làm vườn', 0xe9dcc0, 'so_mi', 0x6a5a48, { trims: ['tap_de'], accent: 0x5f8a5a, shoes: 'nau' }),
  bv_xanh_nhat: vB('Áo xanh đậm, quần xanh than', 0x35527a, 'so_mi', 0x2f3f66, { short: true, trims: ['cau_vai', 'that_lung', 'huy_hieu'], ink: 0x27262c, shoes: 'den' }),
  bv_trang_ca_vat: vB('Áo trắng đeo cà vạt, quần xanh than', TRANG, 'ca_vat', 0x2f3f66, { trims: ['cau_vai', 'that_lung'], ink: 0x27262c, accent: 0x2f3f66, shoes: 'den' }),
  bv_khoac_dong: vB('Áo khoác xanh than mùa đông', 0x2c4468, 'khoa', 0x2a3350, { outer: true, loose: 1, trims: ['cau_vai', 'huy_hieu', 'tui_duoi'], shoes: 'den' }),
  bv_phan_quang: vB('Áo gi lê phản quang ngoài đồng phục', 0x35527a, 'so_mi', 0x2f3f66, { short: true, outer: true, loose: 0.6, trims: ['phan_quang'], shoes: 'den' }),
  bv_trong_xe: vB('Áo cổ bẻ của người trông xe', 0xe0913c, 'polo', 0x4a4e58, { short: true, outer: true, loose: 0.6, trims: ['huy_hieu'], shoes: 'trang' }),
  bv_ao_mua: vB('Áo mưa trùm ngoài đồng phục', 0x3f6f8f, 'mu', 0x2f3f66, { outer: true, loose: 2.4, shoes: 'den' }),
  // --- Căn tin, bếp nội trú ------------------------------------------------------------------
  ct_hoa_yem: vC('Áo hoa, tạp dề yếm nâu', 0xeae0ca, 'tron', 0x4a4458, { short: true, outer: true, print: 'hoa', ink: 0xe29189, trims: ['yem'], accent: 0xb38354, shoes: 'nau' }),
  ct_polo_tap_de: vC('Áo cổ bẻ, tạp dề xanh bơ', 0xeae0ca, 'polo', 0x42465a, { short: true, trims: ['yem'], accent: 0x82bda2, shoes: 'trang' }),
  ct_ao_bep: vC('Áo bếp trắng cài chéo', TRANG, 'cai_giua', 0x4a4e58, { outer: true, loose: 0.6, under: TRANG, trims: ['tap_de'], accent: 0xf4f1ea, shoes: 'den' }),
  ct_yem_cao_su: vC('Yếm cao su, đi ủng', 0x7fb0c8, 'tron', 0x2f5f6f, { outer: true, trims: ['cao_su'], accent: 0x2f6f86, shoes: 'den' }),
  ct_chia_com: vC('Áo trắng chia cơm nội trú, đeo khẩu trang', TRANG, 'tron', 0x4f628a, { short: true, outer: true, trims: ['yem'], accent: 0xeae0ca, shoes: 'trang' }),
  ct_ni_dong: vC('Áo nỉ mùa đông khoác tạp dề', 0x9a5560, 'khoa', 0x42465a, { outer: true, loose: 1.2, print: 'long_cuu', trims: ['tap_de'], accent: 0xe9c98f, shoes: 'nau' }),
  // --- Lao công, bảo trì, làm vườn -------------------------------------------------------------
  lc_bo_xanh: vL('Bộ bảo hộ xanh đá ngắn tay', 0x4e7382, 'cai_giua', 0x3f6272, { short: true, outer: true, loose: 0.6, under: 0x4e7382, trims: ['tui_duoi'], shoes: 'trang' }),
  lc_bo_xam: vL('Bộ bảo hộ xanh đá dài tay', 0x4e7382, 'cai_giua', 0x3f5a6a, { outer: true, loose: 0.6, coat: 4, under: 0xe4e7eb, trims: ['tui_duoi'], shoes: 'den' }),
  lc_bo_la: vL('Bộ xanh lá, tạp dề chống nước', 0x5f9f62, 'tron', 0x4a7f52, { short: true, outer: true, trims: ['cao_su'], accent: 0x3f7f8f, shoes: 'den' }),
  lc_ao_thuong: vL('Bộ bảo hộ, tạp dề và nón lá', 0x4e7382, 'ba_ba', 0x3f6272, { outer: true, loose: 0.6, trims: ['tap_de'], accent: 0x7a9eab, shoes: 'nau' }),
  lc_ka_ki: vL('Đồ liền thân ka ki xanh của thợ', 0x3f6090, 'khoa', 0x3f6090, { outer: true, loose: 0.8, trims: ['tui_duoi', 'that_lung'], ink: 0x6d4a30, shoes: 'nau' }),
  lc_lam_vuon: vL('Áo làm vườn, nón lá', 0x8a9a5a, 'so_mi', 0x6a5a48, { outer: true, loose: 0.8, print: 'caro', ink: 0x4f6a3a, shoes: 'nau' }),
  // --- Y tế ---------------------------------------------------------------------------------------
  yt_ngan_tay: vY('Áo trắng ngắn tay', TRANG, 'cai_giua', TRANG, { short: true, outer: true, under: TRANG, trims: ['chu_thap', 'tui_duoi'], shoes: 'trang' }),
  yt_blu_dai: vY('Áo blu dài tay ngoài đồ công sở', TRANG, 'vest', 0x4a5a7a, { outer: true, coat: 9, under: 0xa9cdee, trims: ['chu_thap', 'tui_duoi', 'ong_nghe'], shoes: 'den' }),
  yt_xanh: vY('Bộ đồ y tế xanh nhạt', 0x8fcfd8, 'tim', 0x86c4ce, { short: true, outer: true, loose: 0.6, under: 0xe9b48e, accent: 0x6fb0bc, trims: ['tui_duoi'], shoes: 'trang' }),
  yt_vay: vY('Váy y tá trắng viền xanh', TRANG, 'so_mi', TRANG, { legs: 'vay', hem: 5, short: true, outer: true, trims: ['chu_thap', 'vien_xanh'], accent: 0x4f8fc8, shoes: 'trang' }),
} as const satisfies Record<string, Tailored>;
export type TailoredId = keyof typeof TAILORED;
export const tailoredOf = (id: string): Tailored | null => (Object.hasOwn(TAILORED, id) ? TAILORED[id as TailoredId] : null);
