import type { FamilyKind } from '../types';

/**
 * Nhà của các em Học viện Tinh Hoa. Tên công ty ghép từ hai chữ trong `FIRM_FIRST`, `FIRM_LAST` và đều là tên đặt ra cho trò chơi.
 * `calm` cộng vào hạnh kiểm lúc vào trường, `mark` cộng vào đầu vào.
 */
export interface HouseKind {
  calm: number; mark: number; weight: number;
  /** Mỗi dòng là một ngành: chữ đứng trước tên riêng, cơ nghiệp với {n} là con số, {noi} là nơi chốn. */
  lines: readonly { firm: string; text: string; n: readonly [number, number]; seats: readonly string[] }[];
  /** Việc của bố và của mẹ. */
  roles: readonly (readonly [string, string])[];
}
export const FAMILIES_ELITE: Readonly<Record<FamilyKind, HouseKind>> = {
  tap_doan: {
    calm: -4, mark: 0, weight: 4, roles: [['Chủ tịch tập đoàn', 'Phó tổng giám đốc'], ['Tổng giám đốc', 'Chủ tịch tập đoàn'], ['Chủ tịch tập đoàn', 'điều hành quỹ từ thiện của gia đình']],
    lines: [
      { firm: 'Tập đoàn', text: 'Điện gió, cảng cạn và {n} công ty con, trụ sở ở {noi}', n: [9, 24], seats: ['Hà Nội', 'TP. Hồ Chí Minh', 'Hải Phòng'] },
      { firm: 'Tập đoàn', text: 'Thép, xi măng, {n} nhà máy, trụ sở ở {noi}', n: [5, 14], seats: ['Hà Nội', 'Hải Phòng', 'Quảng Ninh'] },
      { firm: 'Tập đoàn', text: '{n} khu công nghiệp, trụ sở ở {noi}', n: [4, 11], seats: ['Bắc Ninh', 'Đồng Nai', 'TP. Hồ Chí Minh'] },
    ],
  },
  ngan_hang: {
    calm: 2, mark: 4, weight: 3, roles: [['Chủ tịch hội đồng quản trị', 'Giám đốc khối đầu tư'], ['Tổng giám đốc', 'kiểm toán trưởng']],
    lines: [
      { firm: 'Ngân hàng', text: '{n} chi nhánh khắp ba miền, hội sở ở {noi}', n: [60, 240], seats: ['Hà Nội', 'TP. Hồ Chí Minh'] },
      { firm: 'Quỹ đầu tư', text: 'Góp vốn vào {n} công ty, văn phòng ở {noi}', n: [12, 40], seats: ['Hà Nội', 'TP. Hồ Chí Minh'] },
      { firm: 'Công ty Chứng khoán', text: '{n} phòng giao dịch, trụ sở ở {noi}', n: [9, 30], seats: ['Hà Nội', 'TP. Hồ Chí Minh'] },
    ],
  },
  dia_oc: {
    calm: -8, mark: -5, weight: 4, roles: [['Chủ tịch công ty', 'Giám đốc kinh doanh'], ['người sáng lập', 'Giám đốc pháp lý']],
    lines: [
      { firm: 'Công ty Địa ốc', text: '{n} khu đô thị ven sông, văn phòng chính ở {noi}', n: [3, 9], seats: ['Hà Nội', 'Hưng Yên', 'Đà Nẵng'] },
      { firm: 'Công ty Nhà đất', text: '{n} tòa căn hộ cao tầng ở {noi}', n: [11, 46], seats: ['TP. Hồ Chí Minh', 'Hà Nội'] },
    ],
  },
  khach_san: {
    calm: -6, mark: 0, weight: 4, roles: [['Chủ tịch công ty', 'tổng quản lý'], ['bếp trưởng kiêm nhà sáng lập', 'Giám đốc điều hành']],
    lines: [
      { firm: 'Chuỗi khách sạn', text: '{n} khách sạn dọc bờ biển, cơ sở đầu tiên ở {noi}', n: [4, 17], seats: ['Khánh Hòa', 'Đà Nẵng', 'Quảng Ninh'] },
      { firm: 'Khu nghỉ dưỡng', text: '{n} biệt thự trên đồi ở {noi}', n: [40, 160], seats: ['Lâm Đồng', 'Lào Cai'] },
      { firm: 'Khu nghỉ dưỡng', text: '{n} căn nhìn ra biển ở {noi}', n: [60, 240], seats: ['An Giang', 'Khánh Hòa'] },
    ],
  },
  kim_hoan: {
    calm: -3, mark: 1, weight: 3, roles: [['thợ kim hoàn, chủ xưởng', 'Giám đốc công ty'], ['Giám đốc công ty', 'nhà thiết kế trang sức']],
    lines: [
      { firm: 'Công ty Vàng bạc', text: '{n} tiệm vàng, xưởng chế tác ở {noi}', n: [14, 70], seats: ['Hà Nội', 'TP. Hồ Chí Minh', 'Huế', 'Cần Thơ'] },
      { firm: 'Công ty Ngọc trai', text: 'Trại nuôi ngọc ở {noi}, {n} cửa hàng', n: [8, 32], seats: ['Quảng Ninh', 'Khánh Hòa', 'An Giang'] },
    ],
  },
  van_tai: {
    calm: 3, mark: 1, weight: 2, roles: [['chủ hãng', 'Giám đốc tài chính'], ['Tổng giám đốc', 'Giám đốc khai thác bến bãi']],
    lines: [
      { firm: 'Hãng tàu biển', text: 'Đội {n} tàu chở hàng, bến riêng ở {noi}', n: [12, 48], seats: ['Hải Phòng', 'TP. Hồ Chí Minh', 'Đà Nẵng'] },
      { firm: 'Hãng xe tải', text: '{n} xe đầu kéo và một cảng cạn ở {noi}', n: [120, 600], seats: ['Đồng Nai', 'Bắc Ninh', 'Hải Phòng'] },
    ],
  },
  duoc_pham: {
    calm: 4, mark: 5, weight: 2, roles: [['dược sĩ, Chủ tịch công ty', 'bác sĩ, Giám đốc chuyên môn'], ['bác sĩ phẫu thuật, nhà sáng lập', 'Tổng giám đốc']],
    lines: [
      { firm: 'Hãng dược phẩm', text: '{n} nhà máy thuốc, nơi lớn nhất ở {noi}', n: [3, 8], seats: ['Hà Nội', 'TP. Hồ Chí Minh', 'Đồng Tháp'] },
      { firm: 'Hệ thống bệnh viện', text: '{n} bệnh viện, nơi lớn nhất ở {noi}', n: [3, 12], seats: ['Hà Nội', 'TP. Hồ Chí Minh', 'Đà Nẵng'] },
    ],
  },
  thuc_pham: {
    calm: 0, mark: 0, weight: 3, roles: [['Chủ tịch công ty', 'người giữ công thức, Phó chủ tịch'], ['Giám đốc nhà máy', 'Chủ tịch công ty']],
    lines: [
      { firm: 'Công ty Thực phẩm', text: '{n} nhà máy đóng hộp, nơi đầu tiên ở {noi}', n: [3, 10], seats: ['Đồng Nai', 'Cần Thơ', 'Hưng Yên'] },
      { firm: 'Hãng cà phê', text: '{n} quán trong và ngoài nước, xưởng rang ở {noi}', n: [40, 320], seats: ['Đắk Lắk', 'Lâm Đồng'] },
      { firm: 'Hãng bánh kẹo', text: 'Bánh bán ở {n} nước, nhà máy chính ở {noi}', n: [8, 35], seats: ['Hà Nội', 'TP. Hồ Chí Minh', 'Hưng Yên'] },
    ],
  },
  det_may: {
    calm: 1, mark: 1, weight: 2, roles: [['Giám đốc sản xuất', 'nhà thiết kế, chủ hãng'], ['Chủ tịch công ty', 'Giám đốc xuất khẩu']],
    lines: [
      { firm: 'Công ty Dệt may', text: '{n} xưởng may, nhà máy sợi ở {noi}', n: [5, 22], seats: ['Ninh Bình', 'Hưng Yên', 'TP. Hồ Chí Minh'] },
      { firm: 'Hãng thời trang', text: '{n} cửa hàng trong và ngoài nước, xưởng ở {noi}', n: [20, 90], seats: ['Hà Nội', 'TP. Hồ Chí Minh', 'Đà Nẵng'] },
    ],
  },
  nha_vuon: {
    calm: 6, mark: -2, weight: 2, roles: [['chủ nông trại', 'lo việc xuất khẩu'], ['kỹ sư nông nghiệp', 'chủ nông trại']],
    lines: [
      { firm: 'Nông trại cà phê', text: '{n} héc-ta đất đỏ ở {noi}, nhà giữa đồi', n: [600, 2600], seats: ['Đắk Lắk', 'Gia Lai', 'Lâm Đồng'] },
      { firm: 'Công ty Cao su', text: '{n} héc-ta rừng cao su ở {noi}', n: [1500, 4200], seats: ['Đồng Nai', 'Tây Ninh', 'Gia Lai'] },
      { firm: 'Nông trại hoa', text: '{n} héc-ta nhà kính ở {noi}, hoa bay đi Nhật mỗi sáng', n: [80, 290], seats: ['Lâm Đồng'] },
    ],
  },
  nghe_si: {
    calm: -3, mark: -3, weight: 2, roles: [['đạo diễn', 'diễn viên, chủ hãng'], ['nhạc sĩ, chủ hãng', 'ca sĩ'], ['nhà sản xuất', 'biên đạo múa']],
    lines: [
      { firm: 'Hãng phim', text: '{n} bộ phim chiếu rạp, trường quay ở {noi}', n: [7, 30], seats: ['TP. Hồ Chí Minh', 'Hà Nội'] },
      { firm: 'Công ty Giải trí', text: '{n} nghệ sĩ đang ký hợp đồng, trụ sở ở {noi}', n: [15, 60], seats: ['TP. Hồ Chí Minh', 'Hà Nội'] },
    ],
  },
  dong_ho: {
    calm: 5, mark: 1, weight: 2, roles: [['trưởng họ, chủ xưởng', 'lo việc buôn bán'], ['nghệ nhân', 'Giám đốc công ty']],
    lines: [
      { firm: 'Gốm sứ', text: 'Nghề truyền {n} đời, lò nung cũ vẫn đỏ lửa ở {noi}', n: [6, 13], seats: ['Hà Nội', 'Đồng Nai'] },
      { firm: 'Tơ lụa', text: 'Nghề truyền {n} đời, khung cửi và nhà thờ họ ở {noi}', n: [6, 13], seats: ['Hà Nội', 'Đà Nẵng', 'Lâm Đồng'] },
      { firm: 'Trà', text: 'Nghề truyền {n} đời, đồi chè cổ ở {noi}', n: [4, 9], seats: ['Thái Nguyên', 'Lâm Đồng'] },
      { firm: 'Đồ gỗ', text: 'Nghề truyền {n} đời, xưởng và nhà thờ họ ở {noi}', n: [5, 12], seats: ['Bắc Ninh', 'Huế', 'Ninh Bình'] },
      { firm: 'Nước mắm', text: 'Nghề truyền {n} đời, nhà thùng ở {noi}', n: [4, 9], seats: ['An Giang', 'Lâm Đồng', 'Hải Phòng'] },
    ],
  },
};
/** Hai loại gia đình đã bỏ, chỉ còn gặp trong bản lưu cũ. */
export const OLD_FAMILIES: Readonly<Record<string, FamilyKind>> = { lanh_dao: 'khach_san', ngoai_giao: 'van_tai' };
export const FIRM_FIRST = ['Khải', 'Tường', 'Thụy', 'Bách', 'Lạc', 'Diên', 'Hoằng', 'Quân', 'Tấn', 'Vạn', 'Kha', 'Triều', 'Tịnh', 'Hạo'] as const;
export const FIRM_LAST = ['Nguyên', 'Viễn', 'Vân', 'Lam', 'Phong', 'Khuê', 'Trạch', 'Ân', 'Du', 'Thành', 'Khê', 'Hòa'] as const;
export const ELDER_NAMES = {
  nam: { middle: ['Quốc', 'Hữu', 'Thế', 'Trọng', 'Vĩnh', 'Công'], given: ['Khải', 'Thịnh', 'Toàn', 'Lâm', 'Tường', 'Nghiêm', 'Bách', 'Khoát', 'Tín', 'Duy'] },
  nu: { middle: ['Thu', 'Bích', 'Kim', 'Ngọc', 'Tuyết', 'Minh'], given: ['Uyên', 'Quyên', 'Trâm', 'Nhiên', 'Diệp', 'Liên', 'Yến', 'Hòa', 'Nhung', 'Hoài'] },
  surnames: ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Vũ', 'Đặng', 'Bùi', 'Đỗ', 'Ngô', 'Trịnh', 'Lương', 'Đinh', 'Tạ', 'Mai'],
} as const;
