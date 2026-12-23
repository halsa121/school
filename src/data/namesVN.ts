/**
 * Họ, đệm và tên. Danh sách nhập từ hai tệp của người làm game, đã bỏ mục lặp.
 * Cách ghép thành họ tên đầy đủ nằm ở `engine/naming.ts`.
 */
const list = (text: string): readonly string[] => text.split(',').map((x) => x.trim()).filter(Boolean);

export const FEMALE_MIDDLE_NAMES = list(`Thị, Ngọc, Thanh, Minh, Phương, Hoàng, Hồng, Thu, Kim, Mỹ, Bảo, Bích, Thúy, Thảo, Mai, Lan, Hương, Ánh, Kiều, Diễm, Khánh, Gia, Quỳnh, Nhật, Diệu, Nhã, Tường, Khả, Cát,
  An, Nguyệt, Huyền, Thiên, Hoài, Tú, Uyên, Yến, Vân, Linh, Hạ, Tuệ, Lam, Hải, Châu, Vy, Trúc, Đan, Song, Kỳ, Mẫn, Quế, Tố, Băng, Tuyết, Nhược, Hân, Thư, Ngân, Trâm, Khuê,
  Xuân, Đông, Cẩm, Phượng, Quyên, Trang, Diệp, Liên, Đào, Trân, Huệ, Chi, Nhi, Ly, Trà, Hoa, Điệp, Phụng, Oanh, Sương, Mộc, Yên, Lệ, Nghi, Ái, Ý, Đoan, Thục, Bạch, Giáng,
  Thái, Hiền, Mộng, Tâm, Phi, Như, Hạnh, Việt, Bội, Tịnh`);

export const FEMALE_GIVEN_NAMES = list(`Ái, An, Ân, Anh, Ánh, Bạch, Băng, Bảo, Bích, Bình, Bội, Cầm, Cẩm, Cát, Châu, Chi, Chinh, Chúc, Cúc, Dạ, Di, Diễm, Diệp, Diệu, Dịu, Doanh, Du, Dung, Duyên, Dương, Đài,
  Đan, Đào, Điệp, Đoan, Đông, Gấm, Gia, Giang, Giao, Hà, Hạ, Hải, Hân, Hằng, Hạnh, Hảo, Hậu, Hiền, Hiếu, Hoa, Hòa, Hoài, Hoan, Hoàn, Hoàng, Hồng, Huệ, Hương, Hường, Huyên,
  Huyền, Kha, Khả, Khanh, Khánh, Khê, Khiết, Khuê, Khuyên, Kiều, Kim, Kỳ, Lài, Lam, Lâm, Lan, Lành, Lệ, Liên, Liễu, Linh, Loan, Lụa, Lương, Luyến, Ly, Lý, Mai, Mẫn, Mây,
  Mến, Mi, Miên, Minh, Mơ, Mộc, Mộng, My, Mỹ, Na, Nga, Ngà, Ngân, Nghi, Ngoan, Ngọc, Nguyên, Nguyệt, Nhã, Nhàn, Nhạn, Nhật, Nhi, Nhiên, Nhu, Nhung, Như, Nhược, Ninh, Nụ,
  Nương, Nữ, Oanh, Phấn, Phi, Phúc, Phụng, Phương, Phượng, Quân, Quế, Quý, Quyên, Quỳnh, Sa, San, Sen, Sim, Sương, Tâm, Thái, Thắm, Thanh, Thảo, Thêu, Thi, Thiên, Thoa,
  Thoại, Thơ, Thơm, Thu, Thư, Thuần, Thuận, Thục, Thụy, Thùy, Thủy, Thúy, Thuyên, Thương, Thường, Tiên, Tình, Tịnh, Tĩnh, Tố, Tơ, Trà, Trâm, Trân, Trang, Trinh, Trúc, Tú,
  Tuệ, Tươi, Tường, Tuyên, Tuyến, Tuyền, Tuyết, Út, Uyên, Uyển, Vân, Vi, Việt, Vinh, Vũ, Vui, Vy, Xinh, Xuân, Xuyến, Ý, Yên, Yến`);

export const MALE_MIDDLE_NAMES = list(`An, Anh, Bá, Bách, Bảo, Bình, Cảnh, Cao, Cát, Chánh, Chấn, Chí, Chính, Công, Danh, Doãn, Duy, Dương, Đại, Đan, Đắc, Đăng, Đình, Đông, Đức, Gia, Hải, Hào, Hiền, Hiếu,
  Hoài, Hoàn, Hoàng, Hồng, Hùng, Huy, Hữu, Khải, Khắc, Khang, Khánh, Khôi, Kiên, Kiến, Kim, Kỳ, Lâm, Long, Lương, Mạnh, Minh, Nam, Nghĩa, Ngọc, Nguyên, Nhân, Nhật, Phi,
  Phong, Phú, Phúc, Phước, Phương, Quang, Quốc, Quý, Sĩ, Sơn, Tài, Tâm, Tân, Tấn, Tất, Thái, Thanh, Thành, Thế, Thiên, Thiện, Thuận, Thụy, Tiến, Tín, Toàn, Trí, Triệu,
  Trọng, Trung, Trường, Tú, Tuấn, Tuệ, Tùng, Tường, Văn, Việt, Vinh, Vĩnh, Vũ, Xuân`);

export const MALE_GIVEN_NAMES = list(`An, Ân, Anh, Bá, Bách, Bảo, Bắc, Bằng, Biên, Bình, Cảnh, Cao, Cát, Chánh, Chấn, Châu, Chí, Chiến, Chính, Chương, Công, Cường, Danh, Dân, Diễn, Doanh, Doãn, Du, Dũng,
  Duy, Dương, Đại, Đan, Đạo, Đạt, Đắc, Đăng, Điền, Định, Đỉnh, Đoàn, Đông, Đồng, Đức, Gia, Giang, Giao, Hà, Hải, Hạnh, Hào, Hảo, Hậu, Hiền, Hiển, Hiệp, Hiếu, Hòa, Hoài,
  Hoan, Hoàn, Hoàng, Hồng, Huân, Hùng, Huy, Huỳnh, Hưng, Hướng, Hữu, Khả, Khải, Khắc, Khang, Khanh, Khánh, Khiêm, Khoa, Khôi, Khuê, Khương, Kiên, Kiến, Kiệt, Kim, Kỳ, Lam,
  Lâm, Lân, Lập, Lễ, Liêm, Linh, Lĩnh, Long, Lộc, Lợi, Luân, Luận, Lực, Lương, Lượng, Mạnh, Mẫn, Minh, Nam, Năng, Nghĩa, Nghiêm, Nghị, Ngọc, Nguyên, Nguyện, Nhân, Nhật,
  Nhiên, Ninh, Pháp, Phát, Phi, Phong, Phú, Phúc, Phụng, Phước, Phương, Quân, Quang, Quốc, Quý, Quyền, Quyết, Quỳnh, Sang, Sáng, Sĩ, Sinh, Sơn, Tài, Tâm, Tân, Tấn, Tất,
  Thạch, Thái, Thanh, Thành, Thảo, Thắng, Thân, Thế, Thi, Thiên, Thiện, Thịnh, Thọ, Thông, Thuần, Thuận, Thức, Thưởng, Thụy, Tiến, Tiệp, Tín, Toàn, Toản, Trí, Triết,
  Triều, Triệu, Trọng, Trung, Trực, Trường, Tú, Tuân, Tuấn, Tuệ, Tùng, Tường, Tuyên, Tuyến, Tuyền, Uy, Văn, Vân, Vĩ, Viên, Viễn, Việt, Vinh, Vĩnh, Vũ, Vương, Vượng, Vững,
  Xuân, Ý, Yên`);

/** Họ người Kinh. */
export const KINH_SURNAMES = list(`Nguyễn, Trần, Lê, Phạm, Hoàng, Huỳnh, Phan, Vũ, Võ, Đặng, Bùi, Đỗ, Hồ, Ngô, Dương, Lý, Đinh, Đào, Đoàn, Vương, Trịnh, Lâm, Phùng, Mai, Tô, Trương, Hà, Tạ, Châu, Lương,
  Lưu, Cao, Thái, Tống, Quách, Chu, La, Tôn, Tôn Thất, Nghiêm, Kiều, Bạch, Mạc, Từ, Văn, Triệu, Khúc, Lại, Lục, Nhan, Ninh, Ông, Phí, Quản, Sử, Tăng, Thân, Thiều, Tiêu,
  Trình, Vi, Doãn, Dư, Giang, Hứa, Khổng, Khuất, Kim, Lữ, Mã, Mẫn, Nhữ, Phó, Quảng, Sầm, Thang, Thịnh, Thực, Uông, Vạn, Ân, Âu, Bá, Biện, Cam, Cảnh, Cát, Chử, Công, Cù,
  Cự, Diệp, Đàm, Đan, Đậu, Đới, Đổng, Đồng, Gia, Giáp, Hạ, Hàn, Hầu, Hình, Hoa, Hoắc, Hồng, Hùng, Kha, Khâu, Khiếu, Khoa, Khương, Khưu, Lã, Lạc, Lăng, Lều, Liễu, Lôi, Lư,
  Mạnh, Mầu, Mộc, Ngọ, Ngụy, Nhâm, Nhiếp, Nông, Ôn, Phù, Phương, Quan, Quế, Quyền, Sái, Sơn, Tán, Tào, Tất, Thạch, Thành, Thảo, Thẩm, Thế, Thôi, Tiết, Trà, Trang, Trầm,
  Trọng, Tưởng, Ung, Ứng, Viên, Vưu, Xà, Yên`);

/** Họ của các dân tộc khác. Những dân tộc dùng chung một kho họ thì chung một mục. */
export const MINORITY_SURNAMES = {
  hoa: list(`Trần, Lý, Lâm, Trương, Huỳnh, Hoàng, Ngô, Vương, Lưu, Dương, Châu, Lương, Quách, Tạ, Hứa, Diệp, Trịnh, Thái, La, Chung, Tăng, Bành, Bào, Cổ, Cù, Đàm, Đặng, Đường, Giang,
  Hà, Hàn, Hồ, Hồng, Kha, Khâu, Khổng, Khưu, Khương, Lại, Lăng, Liễu, Lôi, Lư, Lục, Lữ, Mã, Mạch, Mạc, Mai, Mao, Nghiêm, Ngụy, Nhan, Ninh, Ôn, Phan, Phùng, Phương, Quan,
  Sầm, Tào, Thẩm, Thôi, Tiền, Tiết, Tiêu, Tô, Tôn, Tống, Trang, Trầm, Triệu, Trình, Từ, Tưởng, Uông, Vạn, Văn, Viên, Vưu, Âu, Âu Dương, Biện, Cam, Đổng, Hoa, Hoắc, Hùng`),
  san_diu: list(`Trương, Trần, Lý, Lâm, Ngô, Lưu, Hoàng, Diệp, Đỗ, Nịnh, Ninh, Tạ, Tăng, Lục, Lương, Vương, Từ, Trịnh, Triệu, Tống, Phùng, Hà, Đặng, Đào, Dương, Lê, Nguyễn, Phạm, Vũ,
  Bùi, Cao, Châu, Chu, Chung, Đàm, Đinh, Hồ, La, Mai, Phan, Quách, Thái, Tô, Văn, Vi`),
  ngai: list(`Hoàng, Lý, Trần, Lâm, Trương, Lưu, Diệp, Phùng, Vương, Ngô, Tạ, Chu, La, Lục, Dương, Lương, Tăng, Bành, Chung, Cổ, Đàm, Đặng, Hà, Hồ, Hứa, Khâu, Lại, Lăng, Lư, Mã, Mai,
  Ninh, Ôn, Phan, Quách, Thái, Thẩm, Tiêu, Tô, Tôn, Tống, Triệu, Trịnh, Từ, Viên`),
  tay_nung: list(`Nông, Bế, Ma, Vi, Lục, Hoàng, Triệu, Lý, Đàm, Chu, Sầm, Hứa, Lăng, Mông, Ngôn, Phàn, La, Lâm, Lương, Phùng, Mạc, Âu, Bàn`),
  thai: list(`Lò, Lường, Quàng, Cầm, Tòng, Vì, Ngân, Mè, Quán, Sa, Lô, Lang, Cà, Đèo, Bạc, Điêu, Vi, Lữ, Hà`),
  muong: list(`Quách, Bùi, Đinh, Bạch, Xa, Hà, Sa, Ngần, Cao, Trương`),
  san_chay: list(`Ninh, Lâm, Âu, Lục, Bàn, Chu, La, Lăng, Mông, Nông, Phùng, Sầm, Tạ, Tống, Triệu, Vi, Vương`),
  mong: list(`Vàng, Giàng, Thào, Sùng, Lầu, Hờ, Mùa, Cứ, Sồng, Hạng, Cháng, Chang, Chảo, Hàng, Lù, Lỳ, Phàng, Sìn, Tẩn, Thò, Tráng, Vừ, Xồng`),
  dao: list(`Bàn, Triệu, Đặng, Phùng, Tẩn, Chảo, Phàn, Lù, Lý, Dương`),
  kho_mu: list(`Cụt, Moong, Ven, Xeo, Lò, Quàng, Lữ, Lương, Vi`),
  ha_nhi: list(`Pờ, Chu, Khoàng, Sừng, Mạ, Phù, Phản, Hù, Chang, Lò, Lý, Vàng`),
  lo_lo: list(`Mùng, Lùng, Long, Nùng, Húng, Tải, Lồ, Mìn, Củng, Sần, Phù, Sìn, Tẩn, Lù, Vàng, Sùng, Cháng, Tráng`),
  khang: list(`Lò, Quàng, Lường, Vì, Cầm, Tòng, Mè, Lù`),
  khmer: list(`Thạch, Sơn, Kim, Danh, Kiên, Lâm, Lý, Châu, Diệp, Quách, Tăng, Tiền, Tô`),
  cham: list(`Bá, Chế, Đàng, Đổng, Hán, Hứa, Kiều, Lộ, Lưu, Mã, Ngụy, Ông, Phú, Quảng, Sử, Thành, Thiên, Thổ, Thông, Từ, Tưởng, Ưng, Vạn, Văn, Châu, Mạch, Sa`),
  tho: list(`Trương, Cao, Đinh, Hồ, Thổ, Đào, Ngân, Sầm, Vi, Quách`),
  e_de: list(`Niê, Mlô, Bean, Buôn Yă, Buôn Krông, Ayun, Byă, Ênuôl, Knul, Kpă, Kbuôr, Hwing, Adrơng, Hmok, Ktul, Niê Kdăm, Siu`),
  gia_rai: list(`Ksor, Siu, Rơ Châm, Rơ Mah, Rah Lan, Kpă, Puih, Nay, Rơ Lan, Rơ Ô, Kpuih, Hra`),
  co_ho: list(`Cil, Liêng, Pang, Kră Jăn, Lơ Mu, Ndu, Păng Ting, Rơ Ông, Bon, Ya `),
  mnong: list(`Điểu, Krông, Ndu, Pang, Rơ, Lâm`),
  co_tu: list(`Alăng, Bhling, Bhnước, Bling, Bríu, Clâu, Coor, Hốih, Ka Phu, Pơloong, Riah, Zơrâm, Ating, Arâl`),
  chu_ru: list(`Tou Prông, Ma, Ya, Ya Tu, Đơng Gur, Kơ Đơng, Nai`),
  bru: list(`Hồ, Cu, Kan, Kray, Pả, Viên`),
  ba_na: list(`Đinh, Hồ, Đăk, Blong, Brôl`),
} as const;
export type SurnamePool = keyof typeof MINORITY_SURNAMES;
