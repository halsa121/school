import type { NameStyle } from './academyHouses';

const words = (text: string): readonly string[] => text.trim().split(/\s*,\s*/);

/** Họ của các em và của bố mẹ các em: họ quen lẫn họ ít gặp, họ nào cũng có phần gần như nhau. */
export const HOUSE_CLANS = words(`Nguyễn, Trần, Lê, Phạm, Hoàng, Huỳnh, Phan, Vũ, Võ, Đặng, Bùi, Đỗ, Hồ, Ngô, Dương, Lý, Đinh, Đào, Đoàn, Vương, Trịnh, Lâm, Phùng, Mai, Tô, Trương, Hà, Tạ, Châu, Lương,
  Lưu, Cao, Thái, Tống, Quách, Chu, La, Tôn, Nghiêm, Kiều, Bạch, Mạc, Từ, Triệu, Khúc, Lại, Lục, Nhan, Ninh, Tăng, Thân, Thiều, Tiêu, Trình, Vi, Doãn, Dư, Giang, Hứa, Khổng, Khuất, Lữ, Mã, Mẫn, Nhữ, Sầm, Uông,
  Âu, Diệp, Đàm, Đậu, Đồng, Giáp, Hàn, Hầu, Khương, Lã, Liễu, Viên, Ưng, Cù, Chử, Đới`);

/** Hai chữ Hán Việt ghép thành tên công ty. */
export const FIRM_FIRST = words('Khải, Tường, Thụy, Bách, Lạc, Diên, Hoằng, Tấn, Vạn, Kha, Triều, Tịnh, Hạo, Diệu, Hoài, Huyền, Lục, Mặc, Nhã, Quế, Sùng, Trúc, Tùng, Dực, Đằng, Hạc, Kỳ, Lăng, Phỉ, Đan, Trầm, Khiêm, Nhuận, Thuận, Hiển, Phương, Đoan, Nghiêm, Lan, Liên');
export const FIRM_LAST = words('Nguyên, Viễn, Vân, Lam, Phong, Khuê, Trạch, Ân, Du, Thành, Khê, Hòa, Châu, Quang, Giang, Lĩnh, Hải, Tín, Lộc, Uyển, Đình, Tuyền, Huy, Sơn, Hà, Đạt, Nghi, Khang, Dao, Bình');
/** Tên thuần Việt, gọi theo cảnh vật. */
export const FIRM_NATURE = words(`Mây Ngàn, Sao Khuya, Buồm Nâu, Đồi Gió, Bến Trăng, Hạc Trắng, Sóng Bạc, Ngựa Đá, Nắng Hanh, Lá Bạc, Én Đồng, Mưa Nguồn, Tre Ngà, Sếu Xám, Cau Vàng, Trăng Non, Sương Mai, Đá Nổi, Chim Ngói, Suối Khuya,
  Cỏ Lau, Hoa Gạo, Mây Tím, Cánh Diều, Bồ Nông, Gió Chướng, Sông Lặng, Đèn Lồng, Cọ Xanh, Nấm Rơm, Thuyền Giấy, Ngõ Gạch, Mái Ngói, Trâu Vàng, Chuồn Ớt, Hải Đăng Cũ, Ong Ruồi, Sen Cạn, Bảy Ngọn, Chín Khúc`);
/** Tên công ty không dùng: trùng địa danh, trùng thương hiệu quen tai hoặc ghép vào nghe ra nghĩa khác. */
export const FIRM_AVOID: ReadonlySet<string> = new Set(words(`Hoài Ân, Hoài Nghi, Hoài Sơn, Quế Sơn, Kỳ Sơn, Kỳ Hà, Kỳ Nghi, Triều Dương, Lạc Dương, Lạc Sơn, Lạc Hà, Lục Sơn, Lục Bình, Lục Quang, Thuận Hải, Thuận Thành, Thuận Hòa, Thuận Bình, Thuận Châu, Hòa Bình, Liên Hà, Liên Châu, Lan Khuê, Thụy Khuê, Tịnh Khê,
  Tịnh Hà, Tịnh Biên, Vạn Bình, Vạn Tín, Vạn Lộc, Trầm Huy, Viên Thành, Lăng Bình, Lăng Thành, Lăng Nghi, Đan Lộc, Phương Nam, Phương Trang, Phương Đình, Phương Châu, Phương Khê, Hiển Lộc, Bách Khang, Bách Sơn, Tùng Lộc, Diên Khánh, Diên Bình, Tường Nghi, Tường Sơn, Tường Đình, Trúc Uyển, Khiêm Nghi, Nghiêm Huy,
  Nghiêm Trạch, Kha Khê, Huyền Ân, Mặc Dao, Mặc Châu, Mặc Nghi, Hạc Châu, Hạc Thành, Sùng Hà, Trúc Lâm, Nhuận Trạch, Nhuận Tín, Tấn Bình, Tấn Hải, Hoài Dao, Lan Hải, Lan Đình, Phỉ Thành, Phỉ Lộc, Đoan Khê,
  Bảo Ngọc, Bảo Minh, Bảo Tín, Bảo Việt, Hoàng Anh, Hoàng Quân, Hoàng Hà, Hoàng Long, Hoàng Yến, Hồng Hà, Kim Oanh, Kim Liên, Kim Long, Mai Linh, Mai Anh, Minh Long, Minh Phú, Minh Phương, Thiên Long, Thiên Hòa, Thiên Ngọc, Hải Hà, Hải Long, Hải Phong, Hải Dương, Đức Long, Đức Giang, Nam Long, Tân Long,
  Việt Anh, Việt Hương, Việt Tiến, Hùng Vương, Ngọc Linh, Ngọc Hà, Quang Trung, Quang Hải, Thái Dương, Thái Bình, Thái Tuấn, Trung Nguyên, Trung Sơn, Trường Sinh, Trường Hải, Trường Sơn, Phúc Long, Phú Quý, Phú Long, Phú Thái, Gia Bảo, Gia Định, Gia Khánh, Đông Đô, Đông Á, Đại Phát, Vĩnh Tường, Vĩnh Hảo, Thành Công, Thành Long, Thu Hương,
  Thu Cúc, Thanh Hà, Thanh Bình, Tuấn Minh, Tiến Phước, Hương Giang, Hương Sen, Nhật Linh, Nhật Nam, Xuân Mai, Lâm Hà, Lâm Thao, Hòa Khánh, Hoa Sen, Bình Minh, Bình Dương, An Giang, An Bình, Khánh Hòa, Yến Nhi, Sơn Hà, Sơn Kim, Khang Điền`));

/** Tên của bố, của mẹ. */
export const ELDER_NAMES = {
  nam: {
    middle: words('Quốc, Hữu, Thế, Trọng, Vĩnh, Công, Đăng, Khắc, Bá, Đình, Quang, Xuân, Viết, Đức, Văn, Tiến, Duy, Huy'),
    given: words('Khải, Thịnh, Toàn, Lâm, Tường, Nghiêm, Bách, Khoát, Tín, Duy, Thuần, Hoạch, Cẩn, Lượng, Trác, Vượng, Nhuận, Khôi, Tuyển, Đạt, Thắng, Hiển, Chương, Quyết, Vinh, Kỳ, Luân, Bằng, Triết, Sáng, Hoan, Tùng, Cương, Thiệu'),
  },
  nu: {
    middle: words('Thu, Bích, Kim, Ngọc, Tuyết, Minh, Thị, Thanh, Mỹ, Diệu, Hồng, Phương, Lệ, Ánh, Như, Vân, Cẩm, Xuân'),
    given: words('Uyên, Quyên, Trâm, Nhiên, Diệp, Liên, Yến, Hòa, Nhung, Hoài, Thoa, Huệ, Loan, Hạnh, Thục, Trinh, Cúc, Lụa, Vy, Hường, Sương, Đào, Khuyên, Tâm, Thủy, Hảo, Nguyệt, Thêu, Dung, Nga, Bình, Chuyên, Lài, Mận'),
  },
} as const;
/** Tên gọi trong nhà, dùng làm tên nghề: Bà Tư Hòa, Cụ Nghiêm. */
export const FOLK_ORDER = words('Hai, Ba, Tư, Năm, Sáu, Bảy, Tám, Chín, Mười, Út');

/** Kiểu đặt tên công ty và phần của từng kiểu. */
export type NameForm = 'han' | 'ho_gia' | 'bo_me' | 'ten_em' | 'canh_vat' | 'ong_ba';
export const NAME_FORMS: Readonly<Record<NameStyle, readonly (readonly [NameForm, number])[]>> = {
  trang_trong: [['han', 0.62], ['ho_gia', 0.12], ['canh_vat', 0.14], ['bo_me', 0.12]],
  hien_dai: [['han', 0.34], ['ho_gia', 0.1], ['canh_vat', 0.26], ['bo_me', 0.15], ['ten_em', 0.15]],
  nghe_nha: [['han', 0.12], ['ho_gia', 0.3], ['canh_vat', 0.14], ['bo_me', 0.1], ['ten_em', 0.06], ['ong_ba', 0.28]],
};

/** Gốc gác nhà nào cũng có thể gặp, trừ nhà nghề truyền đời. */
export const COMMON_ORIGINS = [
  'Bố mẹ vay mỗi người họ hàng một chỉ vàng để bắt đầu.', 'Phá sản hai lần, lần thứ ba mới đứng vững.', 'Bà nội giữ tiền, tới giờ vẫn ký duyệt từng khoản.', 'Nhà có ba đời làm nghề, đời nào cũng cãi nhau về cách làm.', 'Bà nội không biết chữ, nên rất kỹ chuyện học của cháu.',
  'Mẹ tính nhẩm nhanh hơn máy, cả nhà không ai dám khai gian.', 'Hai bên nội ngoại từng là đối thủ, cưới nhau rồi nhập làm một.', 'Ông nội để lại một cuốn sổ tay, trang cuối ghi: đừng tin người khen mình.', 'Năm đầu chỉ có ba người làm, cả ba giờ vẫn còn làm.',
  'Bữa cơm nào cũng bàn chuyện làm ăn, trừ mùng Một Tết.', 'Bố trúng mối hàng đầu tiên nhờ cho người lạ đi nhờ xe.', 'Mẹ bán chiếc xe máy cưới để trả lương người làm.', 'Chuyển chỗ làm năm lần, lần nào cũng vì chật.', 'Ông ngoại không đồng ý cho cưới, sau lại là người góp vốn.',
] as const;

/** Gia sản riêng, ngoài công ty. {n} là con số trong khoảng đứng sau. */
export const ESTATES: readonly (readonly [string, number, number])[] = [
  ['Du thuyền {n} mét đậu ở Khánh Hòa, sơn tên em bên mạn', 18, 42], ['Biệt thự trong phố cổ Hà Nội, có giếng trời và {n} chậu lan', 40, 260], ['Ngôi nhà vườn ở Huế, {n} cây thanh trà, một ông làm vườn khó tính', 20, 90],
  ['{n} chiếc xe cổ, chiếc nào cũng còn nổ máy', 7, 46], ['Căn hộ ở London, mỗi năm về ở đúng {n} ngày', 9, 25], ['Hầm sách {n} nghìn cuốn, có người trông riêng', 6, 38], ['Hồ cá Koi {n} con, con nào cũng có tên', 24, 130],
  ['Biệt thự ba mặt biển ở Đà Nẵng, {n} phòng mà chỉ ở hai', 9, 22], ['Trang trại ngựa ở Lâm Đồng, {n} con, em cưỡi từ năm lên sáu', 6, 28], ['{n} cây đàn dương cầm, chỉ một cây được phép đánh', 3, 11],
  ['Nhà thờ họ {n} cột lim, giỗ tổ bày trăm mâm', 24, 64], ['Ngôi nhà gỗ bên hồ ở Thụy Sĩ, {n} đôi ván trượt tuyết', 5, 18], ['Bộ sưu tập {n} chiếc ấm đất, cấm trẻ con lại gần', 60, 280], ['Vườn cây cảnh {n} gốc, có gốc già hơn cả ông cố', 30, 220],
  ['Hòn đảo nhỏ ở Quảng Ninh, {n} cây dừa và một con dê', 12, 80], ['Nhà kính trồng hồng ở Lâm Đồng, {n} giống', 35, 180], ['Khu nhà ba thế hệ ở TP. Hồ Chí Minh, {n} người ăn cơm chung mỗi tối', 14, 31], ['Rạp chiếu phim {n} ghế dưới tầng hầm', 12, 40],
  ['{n} bức tranh sơn mài, bức quý nhất treo ở nhà bếp', 20, 140], ['Căn nhà lá ngày xưa dựng lại giữa sân, cạnh {n} gian nhà mới', 8, 24], ['{n} con chó cứu hộ, nằm hết ghế phòng khách', 5, 19], ['Đội lân của nhà, {n} người, Tết nào cũng đi diễn', 16, 48],
  ['Vườn nho ở Pháp, {n} héc-ta, mùa hái cả nhà cùng bay sang', 4, 26], ['Căn bếp dài {n} mét, bà nội không cho ai đụng vào', 9, 21], ['{n} chiếc đồng hồ quả lắc, điểm chuông lệch nhau vài giây', 11, 52], ['Trạm ngắm sao trên nóc nhà, kính dài {n} gang', 8, 20],
  ['Chiếc ghe bầu của cụ cố, trùng tu {n} lần, vẫn đi được', 3, 9], ['Sân quần vợt và {n} phòng khách, khách nào cũng lạc', 6, 17], ['{n} sào ruộng ở quê, năm nào cũng về gặt một buổi', 5, 30], ['Căn phòng riêng cho {n} con mèo, có điều hòa', 4, 16],
  ['Nhà sàn cổ ở Lai Châu, {n} cột, mua về mà chưa dám ở', 20, 48], ['Tủ giày {n} đôi của mẹ, bố không được hỏi tới', 90, 290], ['{n} cuốn sổ tiết kiệm đứng tên bà nội', 7, 29], ['Bể bơi trong nhà, {n} mét, từng có người thả vịt vào', 15, 30],
];
