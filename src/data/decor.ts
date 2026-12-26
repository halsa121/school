import type { SightId } from './sights';

/**
 * Bồn hoa và đồ trang trí có sẵn theo cấp trường. Chỉ để ngắm: không giá tiền, không cộng điểm, không ghi vào bản lưu.
 * Món nào trường đã mua ở mục Cảnh trí thì món có sẵn tự nhường chỗ.
 */
export type DecorId =
  // Hai mươi kiểu bồn hoa
  | 'bon_gach_do' | 'bon_luc_giac' | 'bon_ghe_tron' | 'bon_giat_cap' | 'bon_ngoi_sao' | 'bon_doc_rao' | 'bon_doi_them' | 'bon_sat_hanh_lang' | 'bon_am_tuong' | 'luong_vuon'
  | 'bon_lop_xe' | 'chau_sanh' | 'chau_don' | 'gio_treo' | 'chau_cua_so' | 'rao_go_trang' | 'bon_bang_ghe' | 'bon_den_hat' | 'bon_khung_go' | 'non_bo'
  // Hai mươi bảy đồ trang trí
  | 'anh_bac' | 'bang_gia_tri' | 'bang_co_luan_luu' | 'bang_ni' | 'bac_danh_ngon' | 'ap_phich' | 'tu_cup'
  | 'hom_thu' | 'binh_gom' | 'huy_hieu_noi' | 'den_may' | 'day_hac_giay' | 'cot_chi_duong' | 'tranh_la_kho'
  | 'thung_rac_thu' | 'ghe_da_phuong' | 'chuong_gio' | 'chong_chong' | 'nha_chim' | 'den_da' | 'o_choi_phan' | 'vom_duong_xi'
  | 'soi_ve' | 'bang_phan_chu_a' | 'trong_gia_go' | 'bien_day_nha' | 'chau_sung'
  // Đồ có sẵn khác của sân
  | 'thung_phan_loai' | 'buc_phat_bieu' | 'ghe_da';
/** Trong sân, trong sảnh, hiên trống của Tầng 1, hành lang cầu thang, trên mái; `lien_khoi` là phần của khung nhà, sân, cổng nên vẽ cùng khối đó. */
export type DecorPlace = 'san' | 'sanh' | 'hien' | 'cau_thang' | 'mai' | 'lien_khoi';
export interface DecorDef {
  id: DecorId; name: string; kind: 'bon_hoa' | 'trang_tri' | 'san';
  /** Có từ cấp nào, tới hết cấp nào. */
  from: number; to?: number;
  at: DecorPlace;
  /** Các chỗ có thể đặt, lấy chỗ đầu tiên còn trống: giữa chân món đồ, tính từ góc ô hoặc theo tọa độ sân. */
  spots: readonly (readonly [number, number])[];
  /** Thứ tự trước sau nếu khác chân món đồ. */
  sort?: number;
  /** Cất đi khi sân có lễ hoặc cả trường xếp hàng. */
  folds?: true;
  /** Trường đã mua món tương tự thì thôi. */
  unless?: SightId;
}
const pot = (id: DecorId, name: string, from: number, at: DecorPlace, spots: DecorDef['spots'] = [], more: Partial<DecorDef> = {}): DecorDef => ({ id, name, kind: 'bon_hoa', from, at, spots, ...more });
const item = (id: DecorId, name: string, from: number, at: DecorPlace, spots: DecorDef['spots'] = [], more: Partial<DecorDef> = {}): DecorDef => ({ id, name, kind: 'trang_tri', from, at, spots, ...more });

export const DECOR: readonly DecorDef[] = [
  pot('bon_gach_do', 'Bồn gạch đỏ quanh gốc cây', 1, 'lien_khoi', [], { to: 6 }), pot('bon_luc_giac', 'Bồn lục giác quét vôi', 7, 'lien_khoi'), pot('bon_ghe_tron', 'Bồn tròn đá mài làm ghế ngồi', 1, 'lien_khoi'),
  pot('bon_giat_cap', 'Bồn giật cấp quanh cột cờ', 18, 'lien_khoi'), pot('bon_ngoi_sao', 'Bồn hoa ngôi sao', 9, 'san', [[300, 640], [420, 640]], { folds: true }),
  pot('bon_doc_rao', 'Bồn dài dọc hàng rào', 3, 'lien_khoi'), pot('bon_doi_them', 'Cặp bồn hai bên thềm sảnh', 8, 'lien_khoi'), pot('bon_sat_hanh_lang', 'Bồn gạch thẻ sát hành lang', 6, 'lien_khoi'), pot('bon_am_tuong', 'Bồn âm tường dây rủ', 16, 'lien_khoi'),
  pot('luong_vuon', 'Luống gạch cắm biển gỗ', 5, 'hien', [[120, 176], [192, 178]]),
  pot('bon_lop_xe', 'Bồn lốp xe sơn màu', 2, 'san', [[748, 458], [716, 466]], { to: 12, unless: 'bon_lop_xe' }), pot('chau_sanh', 'Chậu sành tráng men', 4, 'sanh', [[350, 134], [34, 134]]), pot('chau_don', 'Chậu xi măng trên đôn', 6, 'hien', [[36, 142]]),
  pot('gio_treo', 'Chậu hoa treo lan can', 10, 'lien_khoi', [], { to: 15, unless: 'gio_hoa' }), pot('chau_cua_so', 'Chậu đất nung trên bệ cửa sổ', 3, 'cau_thang', [[30, 114]]),
  pot('rao_go_trang', 'Khoảnh hoa rào gỗ trắng', 5, 'san', [[336, 452], [716, 466]], { to: 13, unless: 'bien_co' }), pot('bon_bang_ghe', 'Bồn đá kèm băng ghế lam gỗ', 14, 'san', [[336, 456], [716, 470]]),
  pot('bon_den_hat', 'Bồn bê tông có đèn hắt', 15, 'san', [[748, 458], [800, 462], [716, 466]]), pot('bon_khung_go', 'Bồn khung gỗ viền thép', 15, 'mai', [[330, 0], [560, 0], [430, 0]]), pot('non_bo', 'Tiểu cảnh hòn non bộ', 18, 'san', [[690, 474], [800, 474]], { unless: 'ho_ca' }),

  item('anh_bac', 'Ảnh Bác Hồ và cờ', 1, 'sanh', [[192, 74], [128, 74], [262, 74], [110, 84], [340, 60]]), item('bang_gia_tri', 'Bảng giá trị cốt lõi', 4, 'sanh', [[112, 82], [274, 82], [52, 82], [338, 82]]),
  item('bang_co_luan_luu', 'Bảng cờ luân lưu', 3, 'hien', [[300, 92], [192, 92], [128, 92]]), item('bang_ni', 'Bảng nỉ báo tường', 2, 'hien', [[108, 126], [128, 126]]), item('bac_danh_ngon', 'Bậc thang sơn danh ngôn', 6, 'lien_khoi'),
  item('ap_phich', 'Áp phích an toàn giao thông', 2, 'sanh', [[42, 80], [342, 80], [318, 80], [280, 80]]), item('tu_cup', 'Tủ kính cúp và bằng khen', 7, 'sanh', [[262, 124], [122, 124], [318, 124]]),
  item('hom_thu', 'Hòm thư "Điều em muốn nói"', 3, 'sanh', [[222, 116], [162, 116], [110, 116], [280, 116]]), item('binh_gom', 'Bình gốm cắm cành', 9, 'sanh', [[34, 134], [350, 134]]), item('huy_hieu_noi', 'Huy hiệu trường nổi', 13, 'sanh', [[192, 64], [262, 64], [122, 64]]),
  item('den_may', 'Đèn mây tre góc đọc sách', 8, 'hien', [[192, 50], [128, 50]]), item('day_hac_giay', 'Dây hạc giấy', 3, 'cau_thang', [[30, 66]]), item('cot_chi_duong', 'Cột biển gỗ chỉ hướng', 4, 'san', [[836, 640], [596, 650]]), item('tranh_la_kho', 'Tranh ép lá khô', 5, 'cau_thang', [[96, 96]]),
  item('thung_rac_thu', 'Thùng rác chim cánh cụt, chú ếch', 2, 'san', [[92, 470], [456, 470]]), item('ghe_da_phuong', 'Ghế đá họa tiết hoa phượng', 4, 'san', [[262, 470], [770, 478]], { folds: true }), item('chuong_gio', 'Chuông gió tre', 6, 'san', [[660, 372]], { sort: 402 }),
  item('chong_chong', 'Hàng chong chóng', 3, 'san', [[196, 402]], { sort: 410 }), item('nha_chim', 'Nhà chim gỗ', 4, 'san', [[226, 330]], { sort: 425 }), item('den_da', 'Đèn đá tiểu cảnh', 10, 'san', [[762, 470], [742, 470], [660, 476]]), item('o_choi_phan', 'Ô lò cò và bàn cờ trên sân', 1, 'lien_khoi'),
  item('vom_duong_xi', 'Vòm gỗ treo dương xỉ', 9, 'hien', [[192, 172], [128, 172]]), item('soi_ve', 'Sỏi vẽ mặt cười', 2, 'san', [[180, 450]], { sort: 424 }), item('bang_phan_chu_a', 'Bảng phấn chào buổi sáng', 2, 'sanh', [[120, 146], [262, 146], [90, 146]]),
  item('trong_gia_go', 'Trống đỏ trên giá chạm', 5, 'hien', [[232, 140], [70, 140]]), item('bien_day_nha', 'Biển tên dãy nhà', 5, 'lien_khoi'), item('chau_sung', 'Chậu hoa súng', 6, 'san', [[838, 470], [664, 480]]),

  { id: 'thung_phan_loai', name: 'Cặp thùng rác phân loại', kind: 'san', from: 1, at: 'san', spots: [[566, 456], [456, 470]] },
  { id: 'buc_phat_bieu', name: 'Bục phát biểu', kind: 'san', from: 1, at: 'san', spots: [[408, 456]], folds: true },
  { id: 'ghe_da', name: 'Ghế đá mài', kind: 'san', from: 1, at: 'san', spots: [[770, 478], [262, 470]], folds: true, to: 3 },
];
