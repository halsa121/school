import type { Hex } from '../art/px';
import type { SocietyId } from '../types';

export type FestivalId = 'khai_giang' | 'trung_thu' | 'phu_nu_vn' | 'nha_giao' | 'quan_doi' | 'cho_xuan' | 'gio_to' | 'giang_sinh' | 'chuong_vang' | 'tet' | 'phu_nu' | 'hoi_trai' | 'thong_nhat' | 'be_giang';
/** Mức chuẩn bị: 0 là các lớp tự làm, 1 là tươm tất, 2 là làm lớn. */
export type Tier = 0 | 1 | 2;
export const TIERS: readonly { tier: Tier; name: string }[] = [{ tier: 0, name: 'Các lớp tự làm' }, { tier: 1, name: 'Trang trí thêm' }, { tier: 2, name: 'Làm thật lớn' }];

/** Một món trang trí. Tọa độ là tâm và chân của món trong khung cảnh. */
export interface Decor {
  art: string;
  x: number;
  base: number;
  tier: Tier;
  /**
   * Trên sân, trước mặt cổng, ở sảnh tầng 1, hoặc trên cửa sổ mọi tầng cầu thang.
   * Bốn chỗ còn lại lặp theo tòa nhà, tọa độ tính từ điểm neo: đầu cột hành lang mỗi tầng, dọc lan can
   * (`x` là khoảng cách giữa hai món), trong lớp học và trong phòng câu lạc bộ (`x` âm là đo từ vách phải).
   */
  at: 'san' | 'cong' | 'sanh' | 'cua_so' | 'cot' | 'lan_can' | 'lop' | 'clb';
  /** Đường xếp lớp khi khác chân món, để người đứng được lên bục. */
  sort?: number;
  /** Chỉ bày khi không có tiết mục, vì lúc đó món này đang được dùng. */
  idle?: true;
  /** Món lớn, chỉ dựng từ hôm trước ngày lễ và dọn ngay sau đó. */
  eve?: true;
  /** Chỉ hợp miền này: đào miền Bắc, mai miền Trung và miền Nam. */
  region?: 'bac' | 'mai';
  /** Chỉ bày ở phòng của câu lạc bộ này. */
  club?: SocietyId;
  glow?: true;
}
export type ShowKind = 'mua_lan' | 'van_nghe' | 'keo_co' | 'chuong_vang' | 'chup_anh';
export interface FestivalDef {
  id: FestivalId;
  name: string;
  /** Tên hoạt động của ngày chính. */
  main: string;
  /** Bày trước và giữ lại sau ngày chính bao nhiêu ngày. */
  before: number;
  after: number;
  banner: string | null;
  /** Chữ phấn trên bảng các lớp. */
  chalk: { text: string; color: Hex } | null;
  decor: readonly Decor[];
  show: ShowKind | null;
  /** Lời Hiệu trưởng đứng nói trên sân; trống thì không có phần phát biểu. */
  speech: readonly string[];
  /** Tiếng reo trong lúc diễn ra hoạt động. */
  shouts: readonly string[];
  /** Tin báo sáng ngày bắt đầu trang trí. */
  pitch: string;
}

/** Đường xếp lớp của phông và sân khấu; ai đứng dưới đường này là đứng trên bục. */
export const STAGE_SORT = 463;
const STRINGS: readonly Decor[] = [{ art: 'day_co_tam_giac', x: 373, base: 398, sort: 447, tier: 1, at: 'san' }, { art: 'day_co_tam_giac', x: 513, base: 398, sort: 447, tier: 1, at: 'san' }];
/** Dây cờ cắm dọc rào, từ cổng tới sát tòa nhà. */
const FLAGS: readonly Decor[] = [485, 621, 757].map((x) => ({ art: 'co_cong', x, base: 694, tier: 0, at: 'cong' }));
/** Món treo theo điểm neo lặp lại khắp tòa nhà. */
const trim = (at: 'cot' | 'lan_can' | 'lop' | 'clb', art: string, x: number, base: number, more: Partial<Decor> = {}): Decor => ({ art, x, base, tier: 0, at, ...more });
const LANTERNS = (art: string): Decor => trim('cot', art, 0, 33, { glow: true });
/** Hai cột sảnh chính, đồ treo sát trong lòng cột. */
const lobby = (art: string, inset: number, base: number, more: Partial<Decor> = {}): Decor[] => [1059 + inset, 1443 - inset].map((x) => ({ art, x, base, tier: 0, at: 'sanh', ...more }));
const HEARTS: Decor = { art: 'tuong_giay_nho', x: 950, base: 580, tier: 0, at: 'cua_so' };
const DESK_GIFTS = trim('lop', 'gio_hoa_qua', 73, 113, { eve: true });
const ARCH: Decor = { art: 'cong_hoa', x: 1251, base: 654, tier: 0, at: 'sanh' };
const STREAMERS: readonly Decor[] = [485, 621, 757].map((x) => ({ art: 'co_phuon', x, base: 694, tier: 0, at: 'cong' }));
const HELIUM: readonly Decor[] = [258, 420].map((x) => ({ art: 'bong_heli', x, base: 482, tier: 1, at: 'san', eve: true }));
const HONOURED: Decor = { art: 'ban_dai_bieu', x: 456, base: 512, tier: 0, at: 'san', eve: true }, PLEATS: Decor = { art: 'vai_xep_ly', x: 336, base: 480, sort: STAGE_SORT + 0.5, tier: 0, at: 'san', eve: true };
/** Dây cờ đuôi nheo giăng chéo từ lan can xuống thân cây đa; đường dây do phần vẽ tự tính theo số tầng. */
export const BUNTING = 'co_nheo';
const SLANT: Decor = { art: BUNTING, x: 640, base: 330, tier: 0, at: 'san' };
const stage = (art: string): Decor => ({ art, x: 336, base: 478, sort: STAGE_SORT, tier: 0, at: 'san', eve: true });

export const FESTIVALS_IN_YEAR: readonly FestivalDef[] = [
  { id: 'khai_giang', name: 'Lễ Khai giảng', main: 'Đánh trống khai trường', before: 4, after: 2, banner: 'CHÀO MỪNG NĂM HỌC MỚI', chalk: { text: 'CHÀO NĂM HỌC MỚI', color: 0xf2a3bd }, show: null,
    decor: [stage('phong_khai_giang'), PLEATS, HONOURED, ...HELIUM, SLANT, trim('lan_can', 'co_lan_can', 60, 0), ...STREAMERS, { art: 'trong_truong_hoa', x: 750, base: 496, tier: 0, at: 'san', eve: true }, ...STRINGS, { art: 'chum_bong', x: 686, base: 606, tier: 1, at: 'san' }, { art: 'ghe_do', x: 580, base: 490, tier: 2, at: 'san', eve: true }, { art: 'bat_che', x: 580, base: 494, tier: 2, at: 'san', eve: true }],
    speech: ['Chào mừng các em trở lại trường!', 'Năm học này, thầy trò mình cùng cố gắng nhé.', 'Các em lớp 10, từ hôm nay đây là nhà của các em.', 'Hôm nay cũng là sinh nhật của trường mình đấy các em.', 'Tôi xin đánh trống khai trường. Tùng! Tùng! Tùng!'], shouts: [],
    pitch: 'Trống trường đã căng lại mặt. Phông, cờ và bóng bay thì còn chờ Hiệu trưởng quyết.' },
  { id: 'trung_thu', name: 'Trung thu', main: 'Múa lân, rước đèn', before: 5, after: 0, banner: 'VUI HỘI TRĂNG RẰM', chalk: { text: 'VUI TRUNG THU', color: 0xf9cf4a }, show: 'mua_lan',
    decor: [LANTERNS('den_bong_kinh'), trim('lop', 'tua_rua_tran', 66, 22), trim('lop', 'tua_rua_tran', -66, 22), { art: 'phong_trung_thu', x: 336, base: 458, tier: 0, at: 'san' }, { art: 'ban_ngu_qua', x: 686, base: 606, tier: 0, at: 'san' }, { art: 'den_ong_sao', x: 514, base: 416, sort: 447, tier: 0, at: 'san', glow: true }, { art: 'dau_lan', x: 538, base: 604, tier: 0, at: 'san', idle: true, eve: true }, { art: 'trong_truong_hoa', x: 396, base: 572, tier: 0, at: 'san', eve: true }, { art: 'den_ong_sao', x: 376, base: 410, sort: 447, tier: 1, at: 'san', glow: true }, { art: 'gian_hang_tre', x: 580, base: 500, tier: 2, at: 'san', eve: true }],
    speech: [], shouts: ['Lân kìa, lân kìa!', 'Đánh trống to lên!', 'Đèn của lớp mình đẹp nhất!', 'Ai lấy bánh nướng thì ra đây!', 'Con lân nháy mắt với tớ!', 'Rước đèn một vòng sân nào!'],
    pitch: 'Đội lân của trường tập cả tuần nay. Các lớp xin ở lại rước đèn sau giờ học.' },
  { id: 'phu_nu_vn', name: 'Ngày Phụ nữ Việt Nam 20/10', main: 'Tặng hoa bà, mẹ, cô giáo và bạn nữ', before: 2, after: 0, banner: 'CHÚC MỪNG 20-10', chalk: { text: 'CHÚC MỪNG 20-10', color: 0xf2a3bd }, show: null,
    decor: [ARCH, HEARTS, DESK_GIFTS, trim('lop', 'tranh_bang_phu_nu_vn', 188, 92, { eve: true }), { art: 'hoa_ban_giao_vien', x: 538, base: 600, tier: 0, at: 'san' }, { art: 'hoa_ban_giao_vien', x: 1251, base: 630, tier: 1, at: 'sanh' }, ...STRINGS, { art: 'chum_bong', x: 686, base: 606, tier: 2, at: 'san' }],
    speech: [], shouts: [], pitch: 'Các bạn nam xin mượn phòng họp mười phút để bàn chuyện 20/10. Mười phút đã thành một tiếng.' },
  { id: 'nha_giao', name: 'Ngày Nhà giáo Việt Nam', main: 'Văn nghệ mừng 20/11', before: 7, after: 0, banner: 'TÔN SƯ TRỌNG ĐẠO', chalk: { text: 'MỪNG 20-11', color: 0xf2a3bd }, show: 'van_nghe',
    decor: [stage('san_khau_van_nghe'), ...[262, 422].map((x): Decor => ({ art: 'tru_bong', x, base: 484, tier: 0, at: 'san', eve: true })), ARCH, HEARTS, DESK_GIFTS, trim('lop', 'tranh_bang_nha_giao', 188, 92, { eve: true }), ...[634, 694, 754].map((x): Decor => ({ art: 'gia_bao_tuong', x, base: 474, tier: 0, at: 'san' })), { art: 'hoa_ban_giao_vien', x: 538, base: 600, tier: 0, at: 'san', idle: true }, ...FLAGS, ...STRINGS, { art: 'chum_bong', x: 686, base: 606, tier: 2, at: 'san' }, { art: 'hoa_ban_giao_vien', x: 1169, base: 632, tier: 2, at: 'sanh' }],
    speech: ['Hôm nay trường mình dành trọn cho thầy cô.', 'Cảm ơn thầy cô đã đứng lớp cả những hôm khản giọng.', 'Các em nhớ, một lời cảm ơn cũng là quà.', 'Xin mời các em gửi hoa tặng thầy cô!'], shouts: ['Hát nữa đi! Hát nữa đi!', 'Con chúc thầy cô nhiều sức khỏe ạ!', 'Tiết mục lớp mình tới rồi!', 'Cô khóc kìa, lớp mình hát hay quá!', 'Vỗ tay to lên các bạn ơi!'],
    pitch: 'Báo tường các lớp đã nộp gần đủ. Sân khấu văn nghệ dựng tới đâu tùy Hiệu trưởng.' },
  { id: 'quan_doi', name: 'Kỷ niệm 22/12', main: 'Nghe bác cựu chiến binh kể chuyện', before: 2, after: 0, banner: 'CHÀO MỪNG 22-12', chalk: { text: 'CHÀO MỪNG 22-12', color: 0x9ccf7a }, show: null,
    decor: [...FLAGS, { art: 'bao_tuong', x: 712, base: 466, tier: 0, at: 'san' }, ...STRINGS, { art: 'ghe_do', x: 580, base: 490, tier: 2, at: 'san', eve: true }],
    speech: ['Hôm nay trường mình mời các bác cựu chiến binh về thăm.', 'Các em ngồi gần lại, nghe các bác kể chuyện hành quân.', 'Lớp nào thuộc bài hát tặng các bác thì mời lên trước!'], shouts: [],
    pitch: 'Mấy bác cựu chiến binh trong phường nhận lời về trường kể chuyện ngày 22/12.' },
  { id: 'giang_sinh', name: 'Giáng sinh', main: 'Trang trí cây thông', before: 7, after: 1, banner: null, chalk: { text: 'MỪNG GIÁNG SINH', color: 0x9fd0ea }, show: null,
    decor: [{ art: 'cay_thong', x: 1102, base: 646, tier: 0, at: 'sanh', glow: true }, { art: 'hop_qua', x: 1146, base: 652, tier: 0, at: 'sanh' }, { art: 'tuyet_cua_so', x: 886, base: 560, tier: 0, at: 'cua_so' }, { art: 'hinh_dan_kinh', x: 906, base: 562, tier: 0, at: 'cua_so' }, trim('lan_can', 'kim_tuyen', 120, 0), trim('clb', 'rem_den_led', 128, 72, { glow: true }), { art: 'cay_thong', x: 538, base: 602, tier: 1, at: 'san', glow: true }, { art: 'cay_thong', x: 686, base: 608, tier: 2, at: 'san', glow: true }],
    speech: [], shouts: [], pitch: 'Đang mùa thi, các em xin dựng cây thông ở sảnh cho đỡ căng thẳng.' },
  { id: 'chuong_vang', name: 'Rung chuông vàng', main: 'Thi kiến thức toàn trường', before: 3, after: 0, banner: 'RUNG CHUÔNG VÀNG', chalk: null, show: 'chuong_vang',
    decor: [{ art: 'rung_chuong_vang', x: 340, base: 478, sort: STAGE_SORT, tier: 0, at: 'san', eve: true }, ...STRINGS, { art: 'chum_bong', x: 686, base: 606, tier: 2, at: 'san' }],
    speech: [], shouts: ['Câu này dễ mà, ghi nhanh lên!', 'Hết giờ! Mời các bạn giơ bảng!', 'Suýt nữa thì tớ xóa đáp án đúng!', 'Cố lên, còn ba câu nữa thôi!', 'Rung chuông đi!'],
    pitch: 'Mừng ngày Học sinh, Sinh viên 9/1, các lớp cử bạn giỏi nhất ra sân thi rung chuông vàng.' },
  { id: 'cho_xuan', name: 'Hội chợ Xuân, gói bánh chưng', main: 'Thi gói bánh chưng, bánh tét', before: 2, after: 0, banner: 'HỘI CHỢ XUÂN', chalk: { text: 'HỘI CHỢ XUÂN', color: 0xf9cf4a }, show: null,
    decor: [LANTERNS('day_den_long'), { art: 'cay_neu', x: 752, base: 430, tier: 0, at: 'san' }, { art: 'gian_hang_tre', x: 336, base: 478, sort: STAGE_SORT, tier: 0, at: 'san', eve: true }, { art: 'mam_ngu_qua', x: 686, base: 606, tier: 0, at: 'san' }, { art: 'cay_quat', x: 538, base: 603, tier: 1, at: 'san' }, ...STRINGS, { art: 'chum_bong', x: 204, base: 500, tier: 2, at: 'san' }],
    speech: [], shouts: [], pitch: 'Lá dong, lạt tre, nếp và đậu xanh đã chất ở góc sân. Bánh gói xong sẽ gửi tặng nhà các bạn khó khăn.' },
  { id: 'tet', name: 'Hội xuân, Tết Nguyên đán', main: 'Hội xuân cuối năm', before: 4, after: 0, banner: 'CHÚC MỪNG NĂM MỚI', chalk: { text: 'CHÚC MỪNG NĂM MỚI', color: 0xf28ba8 }, show: 'mua_lan',
    decor: [LANTERNS('day_den_long'), ...lobby('chau_dao_nho', 48, 656, { region: 'bac' }), ...lobby('chau_mai_nho', 48, 656, { region: 'mai' }), ...lobby('phao_giay', 16, 532), stage('phong_tet'), { art: 'cay_neu', x: 752, base: 430, tier: 0, at: 'san' }, { art: 'doi_trai', x: 139, base: 688, tier: 0, at: 'cong' }, { art: 'doi_phai', x: 351, base: 688, tier: 0, at: 'cong' }, { art: 'gian_hang_tre', x: 580, base: 500, tier: 0, at: 'san', eve: true },
      { art: 'trong_truong_hoa', x: 396, base: 572, tier: 0, at: 'san', eve: true }, { art: 'cay_quat', x: 538, base: 603, tier: 1, at: 'san', idle: true }, { art: 'cay_quat', x: 690, base: 610, tier: 1, at: 'san' }, ...STRINGS.map((d): Decor => ({ ...d, art: 'day_cau_doi', tier: 0 })), { art: 'dao', x: 502, base: 482, tier: 2, at: 'san', region: 'bac' }, { art: 'mai', x: 502, base: 482, tier: 2, at: 'san', region: 'mai' }],
    speech: [], shouts: ['Chúc mừng năm mới cả nhà ơi!', 'Bánh chưng lớp mình gói vuông nhất!', 'Lì xì! Lì xì!', 'Về quê nhớ gửi ảnh nhé!', 'Lân vào chúc Tết thầy cô kìa!'],
    pitch: 'Buổi học cuối trước Tết, các lớp xin dựng gian hàng hội xuân và mời đội lân về trường.' },
  { id: 'phu_nu', name: 'Quốc tế Phụ nữ', main: 'Tặng hoa cô giáo và bạn nữ', before: 2, after: 0, banner: 'CHÚC MỪNG NGÀY 8-3', chalk: { text: 'CHÚC MỪNG 8-3', color: 0xf2a3bd }, show: null,
    decor: [ARCH, HEARTS, DESK_GIFTS, trim('lop', 'tranh_bang_phu_nu', 188, 92, { eve: true }), { art: 'hoa_ban_giao_vien', x: 538, base: 600, tier: 0, at: 'san' }, { art: 'hoa_ban_giao_vien', x: 1251, base: 630, tier: 1, at: 'sanh' }, ...STRINGS, { art: 'chum_bong', x: 686, base: 606, tier: 2, at: 'san' }],
    speech: [], shouts: [], pitch: 'Các bạn nam đang bí mật góp tiền mua hoa. Bí mật đến mức cả trường đều biết.' },
  { id: 'hoi_trai', name: 'Hội trại 26/3', main: 'Kéo co, trò chơi dân gian', before: 2, after: 0, banner: 'HỘI TRẠI 26-3', chalk: null, show: 'keo_co',
    decor: [{ art: 'cong_trai_tre', x: 340, base: 478, sort: STAGE_SORT, tier: 0, at: 'san', eve: true }, { art: 'leu_trai', x: 560, base: 486, tier: 0, at: 'san', eve: true }, ...[664, 748].map((x): Decor => ({ art: 'cong_trai_vom', x, base: 492, tier: 0, at: 'san', eve: true })), SLANT, ...STREAMERS, ...STRINGS, { art: 'co_doan', x: 696, base: 606, tier: 1, at: 'san', eve: true }, { art: 'keo_co', x: 585, base: 652, tier: 0, at: 'san', idle: true, eve: true }, { art: 'chum_bong', x: 204, base: 500, tier: 2, at: 'san' }],
    speech: ['Hôm nay không có tiết nào hết, chỉ có trại thôi!', 'Trại đẹp quan trọng, dọn trại sạch còn quan trọng hơn.', 'Chúc các em một ngày thật vui!'], shouts: ['Hai, ba, kéo!', 'Chân trụ, chân trụ vào!', 'Lớp mình thắng rồi!', 'Ai giữ kẹp dây trại không?', 'Xúc xích cháy rồi kìa!', 'Cố lên, thêm tí nữa thôi!'],
    pitch: 'Tre, bạt, dây thừng đã về tới sân. Các lớp chỉ chờ hiệu lệnh dựng trại.' },
  { id: 'gio_to', name: 'Giỗ Tổ Hùng Vương', main: 'Dâng hương, kể chuyện vua Hùng', before: 1, after: 1, banner: 'UỐNG NƯỚC NHỚ NGUỒN', chalk: { text: 'NHỚ NGÀY GIỖ TỔ', color: 0xf9cf4a }, show: null,
    decor: [...FLAGS, { art: 'mam_ngu_qua', x: 538, base: 600, tier: 0, at: 'san' }, { art: 'trong_truong_hoa', x: 396, base: 572, tier: 1, at: 'san' }, ...STRINGS],
    speech: ['Dù ai đi ngược về xuôi, nhớ ngày Giỗ Tổ mùng mười tháng Ba.', 'Mai cả nước nghỉ lễ, các em về nhà nhớ hỏi ông bà chuyện ngày xưa.'], shouts: [],
    pitch: 'Mai là Giỗ Tổ. Các lớp bày mâm quả, tổ Sử thi kể chuyện bánh chưng bánh giầy.' },
  { id: 'thong_nhat', name: 'Mừng lễ 30/4 và 1/5', main: 'Treo cờ trước cổng trường', before: 4, after: 3, banner: 'MỪNG ĐẠI LỄ 30-4', chalk: { text: 'MỪNG 30-4', color: 0xf9cf4a }, show: null,
    decor: [...FLAGS, trim('lan_can', 'co_lan_can', 60, 0), { art: 'hoa_ngoi_sao', x: 770, base: 560, tier: 0, at: 'san' }, ...['pa_no_co', 'pa_no_chim', 'pa_no_sach'].map((art, i): Decor => ({ art, x: 440 + i * 66, base: 640, tier: 0, at: 'san' })), ...STRINGS, { art: 'chum_bong', x: 686, base: 606, tier: 2, at: 'san' }], speech: [], shouts: [], pitch: 'Bác bảo vệ đã giặt cờ, chỉ chờ leo thang cắm dọc tường rào.' },
  { id: 'be_giang', name: 'Lễ Bế giảng', main: 'Chụp ảnh kỷ yếu', before: 4, after: 1, banner: 'TẠM BIỆT MÁI TRƯỜNG', chalk: { text: 'HẸN GẶP LẠI', color: 0x9fd0ea }, show: 'chup_anh',
    decor: [{ art: 'phong_be_giang', x: 336, base: 476, sort: STAGE_SORT, tier: 0, at: 'san', eve: true }, HONOURED, ...HELIUM, { art: 'khung_phuong', x: 640, base: 500, sort: 470, tier: 0, at: 'san' }, SLANT, { art: 'giay_khen_vo', x: 734, base: 500, tier: 0, at: 'san', idle: true }, ...STREAMERS, ...STRINGS, { art: 'chum_bong', x: 686, base: 606, tier: 1, at: 'san' }, { art: 'ghe_do', x: 580, base: 490, tier: 2, at: 'san', eve: true }, { art: 'bat_che', x: 580, base: 494, tier: 2, at: 'san', eve: true }],
    speech: ['Một năm học nữa khép lại rồi.', 'Cảm ơn các em đã làm sân trường này ồn ào như thế.', 'Nghỉ hè nhớ ngủ đủ, đọc sách, và đừng quên trường mình.', 'Hẹn gặp lại các em tháng 9!'], shouts: ['Một, hai, ba, cười lên!', 'Ký vào lưng áo tớ này!', 'Phượng nở đúng hôm bế giảng luôn!', 'Hè này đừng ai quên ai nhé!', 'Chụp thêm kiểu nữa đi!'],
    pitch: 'Lớp nào cũng muốn có tấm ảnh kỷ yếu đẹp. Cổng hoa làm lớn hay nhỏ, mời Hiệu trưởng chọn.' },
];

/** Đêm hội cuối tháng Mười ở phòng câu lạc bộ Tiếng Anh, không phải ngày lễ của trường nên không tốn tiền. */
export const CLUB_NIGHT = { name: 'Halloween ở CLB Tiếng Anh', from: '10-25', to: '10-31', decor: [trim('clb', 'day_doi_giay', 128, 76, { club: 'ngoai_ngu' }), trim('clb', 'bi_ngo', 46, 176, { club: 'ngoai_ngu', glow: true })] } as const;

/** Sáu nhóm trang trí để xem thử. */
export const FEST_GROUPS: readonly { name: string; fests: readonly (FestivalId | 'halloween')[] }[] = [
  { name: 'Tết và Hội chợ Xuân', fests: ['tet', 'cho_xuan'] }, { name: '20/11, 8/3 và 20/10', fests: ['nha_giao', 'phu_nu', 'phu_nu_vn'] }, { name: 'Trung thu', fests: ['trung_thu'] },
  { name: 'Khai giảng, Hội trại, Bế giảng', fests: ['khai_giang', 'hoi_trai', 'be_giang'] }, { name: '30/4, 1/5 và 2/9', fests: ['thong_nhat'] }, { name: 'Giáng sinh và Halloween', fests: ['giang_sinh', 'halloween'] },
];
