import type { FamilyKind } from '../types';

/** Một ngành: chữ đứng trước tên riêng, cơ nghiệp với {n} là con số trong khoảng `n`, {noi} là một trong các nơi ở `seats`. */
export interface HouseLine {
  firm: string; text: string; n: readonly [number, number]; seats: readonly string[];
  /** Gốc gác chỉ hợp với ngành này, thêm vào gốc gác chung của loại nhà. */
  from?: readonly string[];
  /** Việc của bố mẹ khi việc chung của loại nhà không hợp. */
  roles?: readonly (readonly [string, string])[];
}
/**
 * Cách đặt tên công ty của từng loại nhà.
 * `trang_trong`: chữ Hán Việt; `hien_dai`: đủ kiểu; `nghe_nha`: lấy họ, lấy tên ông bà làm tên nghề.
 */
export type NameStyle = 'trang_trong' | 'hien_dai' | 'nghe_nha';
/** `calm` cộng vào hạnh kiểm lúc vào trường, `mark` cộng vào đầu vào. */
export interface HouseKind {
  calm: number; mark: number; weight: number; style: NameStyle;
  lines: readonly HouseLine[];
  /** Việc của bố và của mẹ. */
  roles: readonly (readonly [string, string])[];
  /** Nhà làm nên từ đâu. */
  origins: readonly string[];
}
const line = (firm: string, text: string, low: number, high: number, seats: string, own: Pick<HouseLine, 'from' | 'roles'> = {}): HouseLine => ({ firm, text, n: [low, high], seats: seats.split(', '), ...own });
const CITIES = 'Hà Nội, TP. Hồ Chí Minh';

/** Nhà của các em Học viện Tinh Hoa. Mọi công ty đều là đặt ra cho trò chơi, tên riêng ghép từ `academyNames.ts`. */
export const FAMILIES_ELITE: Readonly<Record<FamilyKind, HouseKind>> = {
  tap_doan: {
    calm: -4, mark: 0, weight: 4, style: 'trang_trong',
    roles: [['Chủ tịch tập đoàn', 'Phó tổng giám đốc'], ['Tổng giám đốc', 'Chủ tịch tập đoàn'], ['Chủ tịch tập đoàn', 'điều hành quỹ từ thiện của gia đình'], ['Phó chủ tịch thường trực', 'Giám đốc tài chính']],
    origins: ['Ông nội mở một cửa hàng sắt vụn cạnh ga tàu.', 'Bố mẹ bắt đầu với hai chiếc máy tiện cũ.', 'Bà nội bán vải ở chợ, dành dụm mua được mảnh đất đầu tiên.', 'Ba anh em ruột góp vốn, giờ mỗi người giữ một mảng.'],
    lines: [
      line('Tập đoàn', 'Điện gió, cảng cạn và {n} công ty con, trụ sở ở {noi}', 9, 24, 'Hà Nội, TP. Hồ Chí Minh, Hải Phòng'),
      line('Tập đoàn', 'Thép, xi măng, {n} nhà máy, trụ sở ở {noi}', 5, 14, 'Hà Nội, Hải Phòng, Quảng Ninh, Thanh Hóa'),
      line('Tập đoàn', '{n} khu công nghiệp, trụ sở ở {noi}', 4, 11, 'Bắc Ninh, Đồng Nai, TP. Hồ Chí Minh'),
      line('Tập đoàn', 'Phân bón, hóa chất và {n} kho hàng, trụ sở ở {noi}', 12, 45, 'Cà Mau, Phú Thọ, Đồng Nai'),
      line('Tổng công ty', 'Dây cáp điện bán sang {n} nước, nhà máy ở {noi}', 9, 30, 'Hải Phòng, Đồng Nai, Hưng Yên'),
      line('Tập đoàn', 'Kính xây dựng, gạch men, {n} dây chuyền chạy suốt ngày đêm ở {noi}', 6, 18, 'Quảng Ninh, Phú Thọ, Tây Ninh'),
      line('Tập đoàn gia đình', 'Từ tăm tre tới tàu biển, {n} ngành hàng, trụ sở ở {noi}', 11, 26, CITIES),
    ],
  },
  ngan_hang: {
    calm: 2, mark: 4, weight: 3, style: 'trang_trong',
    roles: [['Chủ tịch hội đồng quản trị', 'Giám đốc khối đầu tư'], ['Tổng giám đốc', 'kiểm toán trưởng'], ['Giám đốc quỹ', 'Chủ tịch hội đồng quản trị'], ['cổ đông lớn nhất', 'Giám đốc quản trị rủi ro']],
    origins: ['Ông ngoại từng là thủ quỹ một hợp tác xã tín dụng.', 'Bố đi lên từ quầy giao dịch số 3.', 'Mẹ bán căn nhà đang ở để mua những cổ phần đầu tiên.', 'Cụ cố có hiệu đổi bạc ở phố cổ.'],
    lines: [
      line('Ngân hàng', '{n} chi nhánh khắp ba miền, hội sở ở {noi}', 60, 240, CITIES),
      line('Quỹ đầu tư', 'Góp vốn vào {n} công ty, văn phòng ở {noi}', 12, 40, CITIES),
      line('Công ty Chứng khoán', '{n} phòng giao dịch, trụ sở ở {noi}', 9, 30, CITIES),
      line('Công ty Bảo hiểm', 'Bảo hiểm cho {n} đội tàu và mấy vạn gia đình, trụ sở ở {noi}', 14, 60, 'Hà Nội, TP. Hồ Chí Minh, Hải Phòng'),
      line('Ngân hàng', 'Cho nhà nông vay vốn, {n} điểm giao dịch, hội sở ở {noi}', 45, 180, 'Cần Thơ, Nghệ An, Đồng Tháp'),
      line('Ví điện tử', '{n} nghìn cửa hàng nhận quét mã, trụ sở ở {noi}', 70, 290, 'TP. Hồ Chí Minh, Hà Nội, Đà Nẵng'),
    ],
  },
  dia_oc: {
    calm: -8, mark: -5, weight: 4, style: 'hien_dai',
    roles: [['Chủ tịch công ty', 'Giám đốc kinh doanh'], ['người sáng lập', 'Giám đốc pháp lý'], ['kiến trúc sư trưởng', 'Chủ tịch công ty'], ['Tổng giám đốc', 'lo thiết kế nhà mẫu']],
    origins: ['Bố từng chạy xe ôm kiêm dẫn khách xem đất.', 'Ông nội có ba sào ruộng đúng chỗ đường lớn đi qua.', 'Mẹ mở sạp nước đầu ngõ, ai bán nhà cũng ghé kể.', 'Hai vợ chồng sửa một căn nhà nát rồi bán, cứ thế mười hai căn.'],
    lines: [
      line('Công ty Địa ốc', '{n} khu đô thị ven sông, văn phòng chính ở {noi}', 3, 9, 'Hà Nội, Hưng Yên, Đà Nẵng'),
      line('Công ty Nhà đất', '{n} tòa căn hộ cao tầng ở {noi}', 11, 46, 'TP. Hồ Chí Minh, Hà Nội'),
      line('Công ty Địa ốc', '{n} dãy nhà phố quay mặt ra biển ở {noi}', 8, 28, 'Đà Nẵng, Khánh Hòa, Quảng Ninh'),
      line('Công ty Văn phòng', '{n} tòa văn phòng cho thuê ở {noi}', 6, 21, CITIES),
      line('Công ty Nhà vườn', '{n} căn biệt thự nhà vườn ven hồ ở {noi}', 70, 280, 'Phú Thọ, Lâm Đồng, Đồng Nai'),
      line('Công ty Phát triển đô thị', 'Xây lại {n} khu tập thể cũ ở {noi}', 5, 16, 'Hà Nội, Hải Phòng, Nghệ An'),
      line('Công ty Nhà ở', '{n} nghìn căn hộ giá vừa túi tiền ở {noi}', 6, 32, 'Đồng Nai, Bắc Ninh, TP. Hồ Chí Minh, Cần Thơ'),
    ],
  },
  khach_san: {
    calm: -6, mark: 0, weight: 4, style: 'hien_dai',
    roles: [['Chủ tịch công ty', 'tổng quản lý'], ['bếp trưởng kiêm nhà sáng lập', 'Giám đốc điều hành'], ['Giám đốc phát triển', 'Chủ tịch công ty'], ['lo việc xây dựng', 'chuyên gia pha trà, Giám đốc dịch vụ']],
    origins: ['Bà ngoại có nhà trọ sáu phòng gần bến xe.', 'Bố làm bồi bàn rồi mua lại đúng chỗ mình từng bưng bê.', 'Cả nhà dọn ra ở nhờ, lấy nhà mình cho khách thuê.', 'Mẹ nấu cơm cho đoàn khách đầu tiên trên bếp dầu.'],
    lines: [
      line('Chuỗi khách sạn', '{n} khách sạn dọc bờ biển, cơ sở đầu tiên ở {noi}', 4, 17, 'Khánh Hòa, Đà Nẵng, Quảng Ninh'),
      line('Khu nghỉ dưỡng', '{n} biệt thự trên đồi ở {noi}', 40, 160, 'Lâm Đồng, Lào Cai, Phú Thọ'),
      line('Khu nghỉ dưỡng', '{n} căn nhìn ra biển ở {noi}', 60, 240, 'An Giang, Khánh Hòa, Gia Lai, Quảng Trị'),
      line('Khu suối khoáng', '{n} bể tắm nóng giữa rừng ở {noi}', 18, 65, 'Phú Thọ, Khánh Hòa, Quảng Ninh, Lâm Đồng'),
      line('Chuỗi nhà hàng', '{n} nhà hàng trong và ngoài nước, bếp đầu tiên ở {noi}', 12, 70, 'Huế, Hà Nội, TP. Hồ Chí Minh'),
      line('Đội du thuyền', '{n} du thuyền ngủ đêm trên vịnh ở {noi}', 7, 26, 'Quảng Ninh, Hải Phòng'),
      line('Khách sạn', 'Một khách sạn cổ {n} phòng giữa lòng {noi}', 90, 280, 'Hà Nội, Huế, TP. Hồ Chí Minh, Hải Phòng'),
      line('Khu cắm trại', '{n} lều sang trọng bên thác ở {noi}', 24, 85, 'Cao Bằng, Tuyên Quang, Đắk Lắk'),
    ],
  },
  kim_hoan: {
    calm: -3, mark: 1, weight: 3, style: 'hien_dai',
    roles: [['thợ kim hoàn, chủ xưởng', 'Giám đốc công ty'], ['Giám đốc công ty', 'nhà thiết kế trang sức'], ['chuyên gia giám định', 'chủ hãng'], ['Giám đốc công ty', 'lo các buổi trưng bày']],
    origins: ['Ông nội đánh nhẫn cưới cho nửa huyện.', 'Cụ cố là thợ bạc ở Huế, mang đồ nghề đi khắp nơi.', 'Mẹ bày một cái tủ kính nhỏ trước hiên nhà.'],
    lines: [
      line('Công ty Vàng bạc', '{n} tiệm vàng, xưởng chế tác ở {noi}', 14, 70, 'Hà Nội, TP. Hồ Chí Minh, Huế, Cần Thơ', { from: ['Bố học việc bảy năm mới được chạm vào vàng.'] }),
      line('Công ty Ngọc trai', 'Trại nuôi ngọc ở {noi}, {n} cửa hàng', 8, 32, 'Quảng Ninh, Khánh Hòa, An Giang', { from: ['Mẹ nhặt được vỏ trai đẹp rồi bày bán ngoài bãi tắm.'], roles: [['kỹ sư nuôi ngọc, chủ hãng', 'Giám đốc công ty'], ['Giám đốc công ty', 'nhà thiết kế trang sức']] }),
      line('Nhà đá quý', 'Ruby, spinel tự khai thác, {n} cửa hàng, xưởng mài ở {noi}', 5, 19, 'Lào Cai, Nghệ An, Hà Nội', { from: ['Ông nội đi đào đá, ba năm trắng tay, năm thứ tư gặp viên đỏ.'] }),
      line('Hãng đồng hồ', '{n} cửa hàng đồng hồ cao cấp, xưởng sửa ở {noi}', 9, 38, CITIES, { from: ['Ông ngoại sửa đồng hồ ở góc phố, kính lúp gắn một bên mắt.'], roles: [['thợ đồng hồ, chủ hãng', 'Giám đốc công ty'], ['Giám đốc công ty', 'lo các buổi trưng bày']] }),
      line('Nhà chạm bạc', '{n} thợ bạc làm tay, xưởng ở {noi}', 40, 190, 'Hưng Yên, Hà Nội, Cao Bằng'),
      line('Hãng trang sức cưới', 'Mỗi năm {n} nghìn cặp nhẫn, xưởng ở {noi}', 6, 40, 'TP. Hồ Chí Minh, Đà Nẵng, Hà Nội'),
    ],
  },
  van_tai: {
    calm: 3, mark: 1, weight: 2, style: 'hien_dai',
    roles: [['chủ hãng', 'Giám đốc tài chính'], ['Tổng giám đốc', 'Giám đốc khai thác bến bãi'], ['từng cầm lái, nay là chủ hãng', 'lo nhân sự'], ['Giám đốc điều hành', 'chủ hãng']],
    origins: ['Ông nội chở gạch bằng thuyền tam bản.', 'Bố lái xe đường dài mười năm rồi mua chiếc xe đầu tiên.', 'Bắt đầu từ một chiếc xe ba gác và một cuốn sổ nợ.', 'Mẹ nhận giao hàng bằng xe đạp quanh chợ.'],
    lines: [
      line('Hãng tàu biển', 'Đội {n} tàu chở hàng, bến riêng ở {noi}', 12, 48, 'Hải Phòng, TP. Hồ Chí Minh, Đà Nẵng'),
      line('Hãng xe tải', '{n} xe đầu kéo và một cảng cạn ở {noi}', 120, 600, 'Đồng Nai, Bắc Ninh, Hải Phòng'),
      line('Hãng xe khách', '{n} xe giường nằm chạy Bắc Nam, bến chính ở {noi}', 80, 450, 'TP. Hồ Chí Minh, Thanh Hóa, Lâm Đồng, Nghệ An'),
      line('Hãng chuyển phát', '{n} bưu cục, kho phân loại ở {noi}', 150, 900, 'Hưng Yên, Hà Nội, TP. Hồ Chí Minh'),
      line('Công ty Cảng', '{n} cầu cảng nước sâu ở {noi}', 3, 9, 'Hải Phòng, TP. Hồ Chí Minh, Hà Tĩnh, Gia Lai'),
      line('Hãng sà lan', '{n} sà lan chở lúa, chở cát trên sông ở {noi}', 35, 160, 'Cần Thơ, Vĩnh Long, Đồng Tháp'),
      line('Hãng tàu cao tốc', '{n} tàu chở khách ra đảo, bến ở {noi}', 8, 24, 'An Giang, Quảng Ngãi, Hải Phòng'),
      line('Hãng kho lạnh', '{n} kho lạnh, xe đông lạnh chạy suốt đêm từ {noi}', 7, 29, 'Tây Ninh, Bắc Ninh, Cần Thơ'),
    ],
  },
  duoc_pham: {
    calm: 4, mark: 5, weight: 2, style: 'trang_trong',
    roles: [['dược sĩ, Chủ tịch công ty', 'bác sĩ, Giám đốc chuyên môn'], ['bác sĩ phẫu thuật, nhà sáng lập', 'Tổng giám đốc'], ['Giám đốc nghiên cứu', 'dược sĩ, Chủ tịch công ty'], ['Giám đốc nhà máy', 'bác sĩ nhi, người sáng lập']],
    origins: ['Ông ngoại là bác sĩ làng, khám bệnh lấy gạo.', 'Bố mẹ gặp nhau trong phòng mổ, mở phòng khám trước khi cưới.', 'Mẹ trực đêm hai mươi năm, để dành từng ca trực.'],
    lines: [
      line('Hãng dược phẩm', '{n} nhà máy thuốc, nơi lớn nhất ở {noi}', 3, 8, 'Hà Nội, TP. Hồ Chí Minh, Đồng Tháp', { from: ['Ông bà mở hiệu thuốc nhỏ, thuốc nào cũng tự tay gói.'] }),
      line('Hệ thống bệnh viện', '{n} bệnh viện, nơi lớn nhất ở {noi}', 3, 12, 'Hà Nội, TP. Hồ Chí Minh, Đà Nẵng'),
      line('Chuỗi nhà thuốc', '{n} nhà thuốc mở cả đêm, kho tổng ở {noi}', 120, 900, 'TP. Hồ Chí Minh, Hà Nội, Cần Thơ'),
      line('Hệ thống nha khoa', '{n} phòng khám răng, cơ sở đầu tiên ở {noi}', 11, 54, 'Hà Nội, TP. Hồ Chí Minh, Hải Phòng', { from: ['Bố nhổ cái răng sữa đầu tiên của nửa số trẻ trong phố.'], roles: [['nha sĩ, người sáng lập', 'Giám đốc điều hành'], ['Giám đốc công ty', 'nha sĩ, Giám đốc chuyên môn']] }),
      line('Hãng đông dược', '{n} héc-ta cây thuốc, xưởng sao tẩm ở {noi}', 45, 290, 'Lào Cai, Hưng Yên, Tuyên Quang, Quảng Ngãi', { from: ['Cụ cố có hiệu thuốc nam ba gian.', 'Mẹ nấu cao ho cho con, hàng xóm xin mãi thành ra bán.'], roles: [['lương y, chủ hãng', 'Giám đốc công ty'], ['lo vùng trồng cây thuốc', 'dược sĩ, Chủ tịch công ty']] }),
      line('Viện xét nghiệm', '{n} phòng xét nghiệm, phòng lớn nhất ở {noi}', 14, 60, CITIES),
      line('Công ty Thiết bị y tế', 'Máy chụp, giường bệnh bán cho {n} bệnh viện, xưởng ở {noi}', 60, 280, 'TP. Hồ Chí Minh, Bắc Ninh, Hà Nội'),
    ],
  },
  thuc_pham: {
    calm: 0, mark: 0, weight: 3, style: 'nghe_nha',
    roles: [['Chủ tịch công ty', 'người giữ công thức, Phó chủ tịch'], ['Giám đốc nhà máy', 'Chủ tịch công ty'], ['đi tìm nguồn hàng', 'người sáng lập, vẫn nếm thử mỗi mẻ'], ['Giám đốc xuất khẩu', 'Giám đốc công ty']],
    origins: ['Bà nội gánh hàng rong bốn mươi năm.', 'Bắt đầu từ một cái chảo và một góc chợ.', 'Mẹ làm thử một mẻ cho lớp em ăn liên hoan, hôm sau có người đặt.', 'Ông ngoại đổi chiếc xe đạp lấy công thức.'],
    lines: [
      line('Công ty Thực phẩm', '{n} nhà máy đóng hộp, nơi đầu tiên ở {noi}', 3, 10, 'Đồng Nai, Cần Thơ, Hưng Yên'),
      line('Hãng cà phê', '{n} quán trong và ngoài nước, xưởng rang ở {noi}', 40, 320, 'Đắk Lắk, Lâm Đồng, Gia Lai'),
      line('Hãng bánh kẹo', 'Bánh bán ở {n} nước, nhà máy chính ở {noi}', 8, 35, 'Hà Nội, TP. Hồ Chí Minh, Hưng Yên'),
      line('Hãng mì gói', 'Mỗi phút {n} gói mì ra lò, nhà máy ở {noi}', 350, 1900, 'TP. Hồ Chí Minh, Bắc Ninh, Hải Phòng'),
      line('Hãng kẹo dừa', '{n} lò kẹo, vườn dừa riêng ở {noi}', 9, 42, 'Vĩnh Long'),
      line('Hãng bánh trung thu', 'Mỗi mùa trăng {n} nghìn hộp bánh, lò chính ở {noi}', 80, 290, 'Hà Nội, TP. Hồ Chí Minh, Cần Thơ'),
      line('Hãng sô-cô-la', '{n} vườn ca cao, xưởng làm tay ở {noi}', 8, 36, 'Vĩnh Long, Đồng Tháp, Đắk Lắk'),
      line('Hãng gia vị', 'Tương ớt, nước tương bán ở {n} nước, xưởng ở {noi}', 10, 40, 'Đồng Tháp, Hải Phòng, TP. Hồ Chí Minh'),
      line('Chuỗi bánh mì', '{n} tiệm bánh mì, lò nướng đầu tiên ở {noi}', 25, 180, 'Đà Nẵng, TP. Hồ Chí Minh, Hải Phòng'),
      line('Hãng kem', '{n} xe kem và một xưởng kem ở {noi}', 60, 280, 'Hà Nội, TP. Hồ Chí Minh, Huế'),
    ],
  },
  det_may: {
    calm: 1, mark: 1, weight: 2, style: 'hien_dai',
    roles: [['Giám đốc sản xuất', 'nhà thiết kế, chủ hãng'], ['Chủ tịch công ty', 'Giám đốc xuất khẩu'], ['lo máy móc', 'từng là thợ may, nay là Chủ tịch công ty'], ['nhà thiết kế', 'Giám đốc kinh doanh']],
    origins: ['Mẹ bắt đầu với một máy khâu đạp chân.', 'Ông nội bán vải cắt sẵn trên vỉa hè.', 'Hai dì cháu nhận sửa quần áo cho cả khu trọ.'],
    lines: [
      line('Công ty Dệt may', '{n} xưởng may, nhà máy sợi ở {noi}', 5, 22, 'Ninh Bình, Hưng Yên, TP. Hồ Chí Minh'),
      line('Hãng thời trang', '{n} cửa hàng trong và ngoài nước, xưởng ở {noi}', 20, 90, 'Hà Nội, TP. Hồ Chí Minh, Đà Nẵng'),
      line('Hãng giày', 'Mỗi ngày {n} nghìn đôi giày, xưởng ở {noi}', 4, 45, 'Hải Phòng, Đồng Nai, Thanh Hóa', { from: ['Ông nội đóng giày cho cả đoàn kịch tỉnh.'], roles: [['thợ đóng giày, chủ hãng', 'Giám đốc xuất khẩu'], ['Giám đốc sản xuất', 'Chủ tịch công ty']] }),
      line('Nhà may áo dài', '{n} thợ thêu tay, tiệm chính ở {noi}', 30, 140, 'Huế, TP. Hồ Chí Minh, Hà Nội', { from: ['Bà ngoại may áo dài cưới, khách xếp hàng từ sáng.'] }),
      line('Hãng túi xách', 'Túi da bán ở {n} nước, xưởng ở {noi}', 6, 28, 'TP. Hồ Chí Minh, Hưng Yên'),
      line('Hãng áo cưới', '{n} tiệm áo cưới, xưởng thêu ở {noi}', 7, 33, 'Hà Nội, TP. Hồ Chí Minh, Cần Thơ', { from: ['Mẹ tự may áo cưới cho mình, cô dâu nào thấy cũng hỏi.'] }),
      line('Hãng đồ trẻ em', '{n} cửa hàng quần áo trẻ em, xưởng ở {noi}', 35, 210, 'Ninh Bình, Nghệ An, TP. Hồ Chí Minh'),
    ],
  },
  nha_vuon: {
    calm: 6, mark: -2, weight: 2, style: 'hien_dai',
    roles: [['chủ nông trại', 'lo việc xuất khẩu'], ['kỹ sư nông nghiệp', 'chủ nông trại'], ['chủ vườn, sáng nào cũng ra đồng', 'Giám đốc hợp tác xã'], ['lai tạo giống mới', 'Giám đốc công ty']],
    origins: ['Ông bà lên vùng kinh tế mới với hai cái cuốc.', 'Bố bỏ việc văn phòng về trồng cây, cả họ can không được.', 'Vụ đầu mất trắng, vụ thứ tư mới có lãi.', 'Ông ngoại đổi đàn trâu lấy quả đồi đầu tiên.'],
    lines: [
      line('Nông trại cà phê', '{n} héc-ta đất đỏ ở {noi}, nhà giữa đồi', 600, 2600, 'Đắk Lắk, Gia Lai, Lâm Đồng'),
      line('Công ty Cao su', '{n} héc-ta rừng cao su ở {noi}', 1500, 4200, 'Đồng Nai, Tây Ninh, Gia Lai'),
      line('Nông trại hoa', '{n} héc-ta nhà kính ở {noi}, hoa bay đi Nhật mỗi sáng', 80, 290, 'Lâm Đồng', { from: ['Mẹ bán hoa cưới, chê hoa xấu nên tự trồng.'] }),
      line('Vườn hồ tiêu', '{n} héc-ta tiêu ở {noi}, mùa hái phải mượn cả ba xã', 120, 900, 'Gia Lai, Đồng Nai, TP. Hồ Chí Minh'),
      line('Vườn sầu riêng', '{n} héc-ta sầu riêng ở {noi}, trái chín đi máy bay', 90, 650, 'Đắk Lắk, Đồng Tháp, Lâm Đồng'),
      line('Vườn thanh long', '{n} héc-ta thắp đèn suốt đêm ở {noi}', 110, 700, 'Lâm Đồng, Tây Ninh, Đồng Tháp'),
      line('Vườn vải', '{n} héc-ta vải thiều ở {noi}, chỉ bán mỗi năm một tháng', 85, 480, 'Bắc Ninh, Hải Phòng'),
      line('Vườn sâm', '{n} héc-ta sâm dưới tán rừng ở {noi}, có chòi gác', 15, 90, 'Quảng Ngãi, Đà Nẵng, Lai Châu', { from: ['Bố ở trong rừng hai năm để giữ luống sâm đầu tiên.'] }),
      line('Nông trại dâu tây', '{n} héc-ta dâu ở {noi}, khách vào hái tận gốc', 22, 110, 'Sơn La, Lâm Đồng'),
      line('Vườn mắc ca', '{n} héc-ta mắc ca trên sườn núi ở {noi}', 250, 1400, 'Điện Biên, Lai Châu, Lâm Đồng'),
    ],
  },
  nghe_si: {
    calm: -3, mark: -3, weight: 2, style: 'hien_dai',
    roles: [['đạo diễn', 'diễn viên, chủ hãng'], ['nhạc sĩ, chủ hãng', 'ca sĩ'], ['nhà sản xuất', 'biên đạo múa'], ['quay phim', 'biên kịch, chủ hãng'], ['từng là diễn viên hài, nay là chủ hãng', 'lo hợp đồng']],
    origins: ['Bố mẹ quen nhau ở một đoàn cải lương.', 'Mẹ hát phòng trà, bố kéo đàn phía sau.', 'Ông nội kéo phông màn cho gánh hát.'],
    lines: [
      line('Hãng phim', '{n} bộ phim chiếu rạp, trường quay ở {noi}', 7, 30, 'TP. Hồ Chí Minh, Hà Nội', { from: ['Bố quay đám cưới mười năm trước khi có phim đầu tay.'], roles: [['đạo diễn', 'diễn viên, chủ hãng'], ['nhà sản xuất', 'biên kịch'], ['quay phim', 'biên kịch, chủ hãng']] }),
      line('Công ty Giải trí', '{n} nghệ sĩ đang ký hợp đồng, trụ sở ở {noi}', 15, 60, 'TP. Hồ Chí Minh, Hà Nội'),
      line('Hãng đĩa', '{n} đĩa nhạc, phòng thu cũ ở {noi}', 60, 280, CITIES, { from: ['Ông ngoại mở hiệu băng cát-xét, bật nhạc suốt ngày.'], roles: [['nhạc sĩ, chủ hãng', 'ca sĩ'], ['kỹ sư âm thanh', 'chủ hãng']] }),
      line('Xưởng hoạt hình', '{n} tập phim hoạt hình, xưởng vẽ ở {noi}', 52, 260, 'TP. Hồ Chí Minh, Hà Nội, Đà Nẵng', { from: ['Bố vẽ phim lật ở góc vở, lật hết cả cuốn Toán.'], roles: [['họa sĩ, chủ xưởng', 'biên kịch'], ['đạo diễn', 'họa sĩ, chủ xưởng']] }),
      line('Cụm rạp', '{n} phòng chiếu, rạp đầu tiên ở {noi}', 24, 180, 'TP. Hồ Chí Minh, Hải Phòng, Cần Thơ', { from: ['Ông nội chiếu phim bãi, đi hết xã này tới xã khác.'], roles: [['Chủ tịch công ty', 'Giám đốc phát hành phim'], ['Giám đốc công ty', 'lo các phòng chiếu']] }),
      line('Nhà hát', 'Nhà hát {n} ghế và một đoàn kịch ở {noi}', 350, 1400, CITIES),
      line('Đoàn xiếc', '{n} nghệ sĩ đi diễn khắp nơi, rạp bạt dựng ở {noi}', 32, 95, 'Hà Nội, TP. Hồ Chí Minh, Hải Phòng', { from: ['Bà nội đi dây, ông nội đứng dưới giữ thang.'], roles: [['ảo thuật gia, trưởng đoàn', 'nghệ sĩ nhào lộn'], ['lo sân bãi', 'từng là nghệ sĩ đi dây, nay là trưởng đoàn']] }),
      line('Công ty Sự kiện', 'Mỗi năm {n} sân khấu lớn, kho đạo cụ ở {noi}', 18, 90, 'Đà Nẵng, Hà Nội, TP. Hồ Chí Minh', { roles: [['đạo diễn sân khấu', 'Giám đốc công ty'], ['chủ công ty', 'lo đạo cụ và hoa']] }),
    ],
  },
  dong_ho: {
    calm: 5, mark: 1, weight: 2, style: 'nghe_nha',
    roles: [['trưởng họ, chủ xưởng', 'lo việc buôn bán'], ['nghệ nhân', 'Giám đốc công ty'], ['lo thợ thuyền', 'người giữ bí quyết của nhà'], ['nghệ nhân, dạy nghề cho cả làng', 'chủ xưởng']],
    origins: ['Cụ tổ từng làm đồ tiến vua, còn giữ tờ sắc phong.', 'Gia phả ghi rõ ai giữ nghề đời nào.', 'Có thời cả nhà phải giấu đồ nghề dưới giếng.', 'Nghề suýt mất, ông nội đi bộ về làng học lại.'],
    lines: [
      line('Gốm sứ', 'Nghề truyền {n} đời, lò nung cũ vẫn đỏ lửa ở {noi}', 6, 13, 'Hà Nội, Đồng Nai, Hải Phòng'),
      line('Tơ lụa', 'Nghề truyền {n} đời, khung cửi và nhà thờ họ ở {noi}', 6, 13, 'Hà Nội, Đà Nẵng, Lâm Đồng'),
      line('Trà', 'Nghề truyền {n} đời, đồi chè cổ ở {noi}', 4, 9, 'Thái Nguyên, Lâm Đồng, Tuyên Quang'),
      line('Đồ gỗ', 'Nghề truyền {n} đời, xưởng và nhà thờ họ ở {noi}', 5, 12, 'Bắc Ninh, Huế, Ninh Bình'),
      line('Nước mắm', 'Nghề truyền {n} đời, nhà thùng ở {noi}', 4, 9, 'An Giang, Lâm Đồng, Hải Phòng'),
      line('Đúc đồng', 'Nghề truyền {n} đời, chuông chùa khắp nơi đúc ở {noi}', 7, 14, 'Huế, Ninh Bình, Bắc Ninh'),
      line('Sơn mài', 'Nghề truyền {n} đời, xưởng vẽ ở {noi}', 4, 10, 'Hà Nội, TP. Hồ Chí Minh'),
      line('Trầm hương', 'Nghề truyền {n} đời, rừng dó ở {noi}', 3, 8, 'Khánh Hòa, Đà Nẵng, Hà Tĩnh'),
      line('Tranh khắc gỗ', 'Nghề truyền {n} đời, mấy nghìn bản khắc cất ở {noi}', 6, 14, 'Bắc Ninh, Hà Nội'),
      line('Tượng đá', 'Nghề truyền {n} đời, xưởng tạc dưới chân núi ở {noi}', 4, 11, 'Đà Nẵng, Ninh Bình'),
      line('Chiếu cói', 'Nghề truyền {n} đời, đồng cói ở {noi}', 5, 11, 'Hưng Yên, Thanh Hóa, Ninh Bình'),
      line('Đàn cổ', 'Nghề truyền {n} đời, xưởng đàn ở {noi}', 4, 9, 'Hà Nội, TP. Hồ Chí Minh, Huế'),
    ],
  },
  cong_nghe: {
    calm: 1, mark: 6, weight: 3, style: 'hien_dai',
    roles: [['người sáng lập, vẫn tự viết mã', 'Giám đốc vận hành'], ['Giám đốc kỹ thuật', 'người sáng lập, Tổng giám đốc'], ['Chủ tịch công ty', 'Trưởng phòng nghiên cứu'], ['kỹ sư trưởng', 'Giám đốc tài chính']],
    origins: ['Bố viết phần mềm đầu tiên trong tiệm nét.', 'Mẹ bỏ học tiến sĩ giữa chừng để mở công ty.', 'Ba người bạn cùng phòng ký túc xá, một chiếc máy tính chung.', 'Chú sửa điện thoại dạo, bố ngồi cạnh học lỏm.'],
    lines: [
      line('Công ty Phần mềm', '{n} kỹ sư, văn phòng chính ở {noi}', 250, 2400, 'Hà Nội, Đà Nẵng, TP. Hồ Chí Minh'),
      line('Hãng trò chơi', '{n} trò chơi trên điện thoại, xưởng làm game ở {noi}', 9, 48, CITIES, { from: ['Bố từng trốn học đi chơi điện tử, giờ cấm con chơi quá một tiếng.'] }),
      line('Công ty Vi mạch', 'Thiết kế {n} loại chip, phòng sạch ở {noi}', 6, 24, 'Bắc Ninh, TP. Hồ Chí Minh, Đà Nẵng'),
      line('Hãng máy bay không người lái', '{n} đội bay phun thuốc cho ruộng, xưởng ở {noi}', 25, 130, 'Cần Thơ, Hà Nội, TP. Hồ Chí Minh'),
      line('Hãng robot', '{n} mẫu robot bưng bê, lau nhà, xưởng ở {noi}', 7, 31, 'Bắc Ninh, Hà Nội, Hải Phòng', { from: ['Bố làm con robot quét nhà vì bị mẹ nhắc mãi.'] }),
      line('Trung tâm dữ liệu', '{n} nghìn máy chủ chạy không nghỉ ở {noi}', 4, 38, 'Hà Nội, TP. Hồ Chí Minh, Bắc Ninh', { from: ['Bố thuê tiệm nét cũ, chất đầy máy chủ trong đó.'] }),
      line('Chợ trực tuyến', '{n} nghìn gian hàng, kho tổng ở {noi}', 30, 280, CITIES, { from: ['Mẹ bán hàng trên mạng, gói hàng bằng báo cũ.'] }),
    ],
  },
  hang_khong: {
    calm: -5, mark: 2, weight: 2, style: 'trang_trong',
    roles: [['cơ trưởng, chủ hãng', 'Giám đốc dịch vụ'], ['Chủ tịch hãng', 'từng là tiếp viên trưởng, nay là Phó tổng giám đốc'], ['Giám đốc kỹ thuật', 'Chủ tịch hãng']],
    origins: ['Ông ngoại sửa động cơ máy bay cả đời.', 'Bố mê máy bay giấy, lớn lên mua máy bay thật.'],
    lines: [
      line('Hãng bay', '{n} máy bay, sân bay chính ở {noi}', 9, 45, 'Hà Nội, TP. Hồ Chí Minh, Đà Nẵng', { from: ['Bắt đầu bằng việc bán vé ở một quầy kính nhỏ.'] }),
      line('Hãng trực thăng', '{n} trực thăng đưa khách ngắm vịnh, bãi đáp ở {noi}', 5, 18, 'Quảng Ninh, TP. Hồ Chí Minh, Khánh Hòa'),
      line('Hãng thủy phi cơ', '{n} thủy phi cơ, bến đậu ở {noi}', 4, 12, 'Quảng Ninh, An Giang'),
      line('Hãng máy bay riêng', '{n} chuyên cơ cho thuê, nhà chứa ở {noi}', 4, 15, CITIES),
      line('Công ty Suất ăn hàng không', 'Mỗi ngày {n} nghìn suất ăn lên máy bay, bếp ở {noi}', 9, 60, 'Hà Nội, TP. Hồ Chí Minh, Đà Nẵng', { from: ['Mẹ nấu cơm hộp bán ngoài cổng sân bay.'], roles: [['bếp trưởng', 'Chủ tịch công ty'], ['Giám đốc công ty', 'lo thực đơn']] }),
    ],
  },
  nang_luong: {
    calm: 0, mark: 2, weight: 2, style: 'trang_trong',
    roles: [['kỹ sư điện, Chủ tịch công ty', 'Giám đốc dự án'], ['Tổng giám đốc', 'Giám đốc tài chính'], ['lo công trường', 'Chủ tịch công ty']],
    origins: ['Bố lớn lên ở nhà không có điện.', 'Ông nội trông trạm bơm, biết từng tiếng máy.', 'Mẹ bán đèn tích điện mùa cúp điện.'],
    lines: [
      line('Công ty Điện gió', '{n} trụ gió quay ngoài biển ở {noi}', 24, 140, 'Cà Mau, Vĩnh Long, Khánh Hòa, Quảng Trị'),
      line('Công ty Điện mặt trời', '{n} héc-ta tấm pin trên đất cát ở {noi}', 90, 750, 'Khánh Hòa, Tây Ninh, Đắk Lắk'),
      line('Công ty Thủy điện', '{n} nhà máy nhỏ trên suối ở {noi}', 4, 15, 'Lai Châu, Sơn La, Quảng Ngãi, Tuyên Quang'),
      line('Công ty Khí đốt', '{n} trạm chiết nạp, kho bồn ở {noi}', 18, 85, 'TP. Hồ Chí Minh, Hải Phòng, Quảng Ngãi'),
      line('Hãng pin', 'Mỗi tháng {n} nghìn bộ pin, nhà máy ở {noi}', 15, 180, 'Hà Tĩnh, Bắc Ninh, Hải Phòng'),
      line('Hãng bóng đèn', 'Bóng đèn thắp ở {n} nước, nhà máy ở {noi}', 11, 42, 'Bắc Ninh, Hà Nội, TP. Hồ Chí Minh'),
    ],
  },
  thuy_san: {
    calm: 4, mark: -2, weight: 2, style: 'nghe_nha',
    roles: [['thuyền trưởng, chủ đội tàu', 'Giám đốc nhà máy'], ['Chủ tịch công ty', 'lo bạn hàng nước ngoài'], ['kỹ sư thủy sản', 'chủ vựa, nay là Giám đốc công ty']],
    origins: ['Ông nội đi biển bằng thuyền thúng.', 'Bà ngoại bán cá ở chợ từ ba giờ sáng.', 'Bão cuốn mất cả cơ nghiệp, năm sau bố làm lại.'],
    lines: [
      line('Công ty Thủy sản', '{n} ao tôm, nhà máy đông lạnh ở {noi}', 180, 1600, 'Cà Mau, Cần Thơ, Vĩnh Long', { from: ['Mẹ học tiếng Nhật chỉ để mặc cả giá tôm.'] }),
      line('Công ty Cá tra', 'Cá phi lê bán ở {n} nước, bè nuôi ở {noi}', 20, 95, 'An Giang, Đồng Tháp, Cần Thơ', { roles: [['kỹ sư thủy sản', 'chủ vựa, nay là Giám đốc công ty'], ['Chủ tịch công ty', 'lo bạn hàng nước ngoài']] }),
      line('Đội tàu cá ngừ', '{n} tàu đánh bắt xa bờ, cảng nhà ở {noi}', 14, 70, 'Đắk Lắk, Gia Lai, Khánh Hòa'),
      line('Hãng yến sào', '{n} hang yến ngoài đảo ở {noi}', 8, 33, 'Khánh Hòa, Đà Nẵng, Gia Lai', { from: ['Ông cố là người đầu tiên trong làng dám leo vách hang.'], roles: [['chủ đảo yến', 'Giám đốc công ty'], ['Giám đốc công ty', 'lo cửa hàng']] }),
      line('Trại hàu', '{n} bè hàu trên vịnh ở {noi}', 60, 290, 'Quảng Ninh, Huế, Khánh Hòa', { roles: [['chủ trại', 'lo bạn hàng nước ngoài'], ['kỹ sư thủy sản', 'chủ vựa, nay là chủ trại']] }),
      line('Trại tôm hùm', '{n} lồng tôm hùm ở {noi}, có tàu tuần ban đêm', 200, 1500, 'Đắk Lắk, Khánh Hòa', { roles: [['chủ trại', 'lo bạn hàng nước ngoài'], ['kỹ sư thủy sản', 'chủ vựa, nay là chủ trại']] }),
      line('Trại cá tầm', '{n} bể nước lạnh trên núi ở {noi}', 40, 210, 'Lào Cai, Lâm Đồng, Lai Châu', { roles: [['chủ trại', 'lo bạn hàng nước ngoài'], ['kỹ sư thủy sản', 'chủ vựa, nay là chủ trại']] }),
    ],
  },
  ban_le: {
    calm: -2, mark: 0, weight: 3, style: 'hien_dai',
    roles: [['Chủ tịch công ty', 'Giám đốc thu mua'], ['Giám đốc chuỗi cửa hàng', 'người sáng lập'], ['lo kho bãi', 'Tổng giám đốc']],
    origins: ['Bà nội có tiệm tạp hóa, sổ ghi nợ dày ba tập.', 'Bố mẹ bán hàng ở chợ đêm, gửi con cho bác giữ xe.', 'Mẹ nhớ tên từng người khách trong mười năm đầu.'],
    lines: [
      line('Chuỗi siêu thị', '{n} siêu thị, kho tổng ở {noi}', 18, 160, 'TP. Hồ Chí Minh, Hà Nội, Cần Thơ'),
      line('Chuỗi điện máy', '{n} cửa hàng tivi, tủ lạnh, kho ở {noi}', 30, 270, 'TP. Hồ Chí Minh, Hà Nội, Nghệ An', { from: ['Bắt đầu từ một sạp đồ điện cũ.'] }),
      line('Trung tâm thương mại', '{n} tầng mua sắm giữa {noi}', 6, 14, 'Hà Nội, TP. Hồ Chí Minh, Hải Phòng, Đà Nẵng'),
      line('Chuỗi hiệu sách', '{n} hiệu sách, hiệu đầu tiên ở {noi}', 12, 75, 'TP. Hồ Chí Minh, Hà Nội, Huế', { from: ['Ông ngoại bày sách cũ trên vỉa hè, trời mưa là che sách trước, che mình sau.'] }),
      line('Chuỗi cửa hàng tiện lợi', '{n} cửa hàng mở suốt đêm, kho ở {noi}', 90, 700, 'TP. Hồ Chí Minh, Đồng Nai, Hà Nội'),
      line('Chuỗi cửa hàng mẹ và bé', '{n} cửa hàng, kho ở {noi}', 35, 280, 'Hà Nội, TP. Hồ Chí Minh, Thanh Hóa'),
      line('Hãng đồ chơi', '{n} cửa hàng đồ chơi, xưởng ở {noi}', 15, 85, 'Bắc Ninh, TP. Hồ Chí Minh', { from: ['Ông nội nặn tò he, đi hội nào cũng có mặt.'] }),
    ],
  },
  o_to: {
    calm: -6, mark: -1, weight: 2, style: 'hien_dai',
    roles: [['Chủ tịch công ty', 'Giám đốc bán hàng'], ['kỹ sư máy, người sáng lập', 'Giám đốc tài chính'], ['từng là tay đua, nay là chủ hãng', 'Tổng giám đốc']],
    origins: ['Ông nội vá xe đầu phố, vá cả đêm giao thừa.', 'Bố tháo tung chiếc xe máy của ông lúc mười hai tuổi.'],
    lines: [
      line('Công ty Ô tô', '{n} phòng trưng bày xe hạng sang, xưởng dịch vụ ở {noi}', 6, 28, CITIES, { from: ['Bắt đầu từ một bãi xe cũ và một vòi nước.'] }),
      line('Hãng xe buýt', 'Mỗi năm lắp {n} xe buýt, nhà máy ở {noi}', 400, 3200, 'Đà Nẵng, Bắc Ninh, TP. Hồ Chí Minh'),
      line('Hãng xe máy điện', '{n} nghìn xe mỗi năm, nhà máy ở {noi}', 20, 240, 'Hải Phòng, Hưng Yên, Bắc Ninh'),
      line('Hãng xe đạp', 'Xe đạp bán ở {n} nước, xưởng ở {noi}', 7, 30, 'Hà Nội, Đồng Nai, TP. Hồ Chí Minh'),
      line('Hãng lốp xe', '{n} triệu chiếc lốp mỗi năm, nhà máy ở {noi}', 3, 14, 'Đà Nẵng, Đồng Nai, Tây Ninh'),
      line('Hãng ca nô', '{n} mẫu ca nô, xưởng đóng ở {noi}', 5, 22, 'Hải Phòng, Khánh Hòa, TP. Hồ Chí Minh', { from: ['Ông nội đóng thuyền gỗ, mỗi chiếc một mùa nước.'], roles: [['thợ đóng tàu, chủ hãng', 'Giám đốc tài chính'], ['Chủ tịch công ty', 'Giám đốc bán hàng']] }),
    ],
  },
  khoang_san: {
    calm: -3, mark: -3, weight: 2, style: 'trang_trong',
    roles: [['chủ mỏ', 'Giám đốc tài chính'], ['Chủ tịch công ty', 'kỹ sư địa chất'], ['Tổng giám đốc', 'lo bồi hoàn và trồng lại rừng']],
    origins: ['Ba đời làm thuê ở mỏ, tới đời bố mới mua được mỏ.', 'Bố khoan giếng cho xóm, khoan đâu cũng gặp thứ bán được.'],
    lines: [
      line('Công ty Đá', '{n} mỏ đá hoa, xưởng xẻ ở {noi}', 4, 17, 'Nghệ An, Lào Cai, Thanh Hóa, Gia Lai', { from: ['Ông nội đập đá thuê dưới chân núi.'] }),
      line('Công ty Khoáng sản', '{n} mỏ, khu tuyển quặng ở {noi}', 3, 11, 'Thái Nguyên, Lào Cai, Cao Bằng, Lâm Đồng'),
      line('Công ty Cát trắng', '{n} héc-ta cát trắng làm thủy tinh ở {noi}', 60, 290, 'Khánh Hòa, Quảng Trị, Huế'),
      line('Công ty Muối', '{n} héc-ta ruộng muối ở {noi}', 120, 850, 'Khánh Hòa, Cà Mau, Nghệ An', { from: ['Bà nội cào muối từ ba giờ chiều tới tối mịt.'], roles: [['chủ đồng muối', 'Giám đốc nhà máy'], ['Chủ tịch công ty', 'lo bạn hàng']] }),
      line('Hãng xi măng', '{n} lò nung, mỏ đá vôi ở {noi}', 3, 9, 'Ninh Bình, Thanh Hóa, Hải Phòng', { roles: [['Chủ tịch công ty', 'Giám đốc tài chính'], ['kỹ sư lò nung, chủ hãng', 'Giám đốc bán hàng']] }),
    ],
  },
  the_thao: {
    calm: -4, mark: -4, weight: 2, style: 'hien_dai',
    roles: [['cựu cầu thủ, Chủ tịch công ty', 'Giám đốc điều hành'], ['Chủ tịch công ty', 'cựu vận động viên bơi'], ['huấn luyện viên', 'người sáng lập']],
    origins: ['Ông ngoại cho thuê vợt ở sân phường.', 'Mẹ về nhì giải quốc gia, quyết làm lại cho con đường dễ hơn.'],
    lines: [
      line('Sân gôn', '{n} sân gôn, sân đẹp nhất nhìn ra biển ở {noi}', 3, 11, 'Khánh Hòa, Quảng Ninh, Đà Nẵng, Lâm Đồng', { from: ['Bố từng đi nhặt bóng thuê trên sân.'], roles: [['Chủ tịch công ty', 'Giám đốc điều hành'], ['từng nhặt bóng thuê, nay là chủ sân', 'lo khách']] }),
      line('Câu lạc bộ bóng đá', 'Một đội bóng, {n} lớp dạy trẻ, sân nhà ở {noi}', 8, 35, 'Nghệ An, Ninh Bình, Gia Lai, Hải Phòng', { from: ['Bố đá bóng chân đất, lương đầu tiên mua đôi giày.'], roles: [['cựu cầu thủ, Chủ tịch câu lạc bộ', 'Giám đốc điều hành'], ['huấn luyện viên', 'Chủ tịch câu lạc bộ']] }),
      line('Chuỗi phòng tập', '{n} phòng tập có hồ bơi, cơ sở đầu tiên ở {noi}', 14, 90, CITIES),
      line('Câu lạc bộ thuyền buồm', '{n} thuyền buồm, bến đậu ở {noi}', 18, 75, 'Khánh Hòa, Đà Nẵng, Quảng Ninh', { roles: [['thuyền trưởng, người sáng lập', 'Giám đốc điều hành'], ['Chủ tịch câu lạc bộ', 'cựu vận động viên bơi']] }),
      line('Hãng đồ thể thao', 'Vợt, bóng, giày bán ở {n} cửa hàng, xưởng ở {noi}', 40, 290, 'TP. Hồ Chí Minh, Thái Nguyên, Hà Nội'),
      line('Trại ngựa đua', '{n} con ngựa, đường chạy riêng ở {noi}', 26, 130, 'Tây Ninh, Lâm Đồng, TP. Hồ Chí Minh', { from: ['Ông nội đánh xe ngựa chở hàng ra chợ.'], roles: [['từng là nài ngựa, nay là chủ trại', 'bác sĩ thú y'], ['huấn luyện ngựa', 'chủ trại']] }),
    ],
  },
  my_pham: {
    calm: -4, mark: -1, weight: 2, style: 'hien_dai',
    roles: [['lo nhà máy', 'người sáng lập, Chủ tịch công ty'], ['nhà hóa học', 'Giám đốc sáng tạo'], ['Giám đốc công ty', 'chuyên gia pha mùi hương']],
    origins: ['Dì mở tiệm gội đầu hai ghế, mẹ đứng thu tiền.', 'Mẹ tự pha từng mẻ trong bếp, cả nhà làm người thử.'],
    lines: [
      line('Hãng mỹ phẩm', '{n} cửa hàng son phấn, xưởng ở {noi}', 20, 140, 'TP. Hồ Chí Minh, Hà Nội', { from: ['Mẹ bị dị ứng son nên tự làm lấy một thỏi.'] }),
      line('Hãng nước hoa', '{n} mùi hương, vườn hoa riêng ở {noi}', 12, 56, 'Lâm Đồng, Lào Cai, Hà Nội'),
      line('Hãng tinh dầu', 'Sả, tràm, quế, {n} nồi chưng cất ở {noi}', 18, 95, 'Huế, Lào Cai, Quảng Ngãi, Đồng Tháp'),
      line('Chuỗi viện làm đẹp', '{n} cơ sở, nơi đầu tiên ở {noi}', 9, 60, CITIES),
      line('Hãng xà phòng', 'Xà phòng bán ở {n} nước, xưởng nấu ở {noi}', 6, 29, 'Vĩnh Long, TP. Hồ Chí Minh, Hải Phòng'),
      line('Hãng dầu gội', 'Bồ kết, vỏ bưởi, {n} triệu chai mỗi năm từ {noi}', 2, 19, 'Hưng Yên, TP. Hồ Chí Minh', { from: ['Bà ngoại nấu nước bồ kết bán theo chai.'] }),
    ],
  },
  do_uong: {
    calm: 0, mark: 0, weight: 2, style: 'hien_dai',
    roles: [['Chủ tịch công ty', 'Giám đốc tiếp thị'], ['Giám đốc nhà máy', 'người sáng lập'], ['kỹ sư thực phẩm', 'Chủ tịch công ty']],
    origins: ['Ông nội bán nước vối ở bến đò.', 'Mẹ đẩy xe nước mía, con ngủ trong thùng xốp bên cạnh.'],
    lines: [
      line('Hãng nước khoáng', '{n} mạch nước, nhà máy đóng chai ở {noi}', 3, 11, 'Khánh Hòa, Phú Thọ, Hưng Yên, Quảng Trị', { from: ['Bố đào ao, trúng ngay mạch nước khoáng.'] }),
      line('Hãng nước ngọt', '{n} loại nước, nhà máy ở {noi}', 14, 65, 'TP. Hồ Chí Minh, Hà Nội, Đồng Nai'),
      line('Chuỗi trà sữa', '{n} quán trong và ngoài nước, quán đầu tiên ở {noi}', 60, 290, 'TP. Hồ Chí Minh, Hà Nội, Cần Thơ', { from: ['Chị họ mở quán cho vui, hôm khai trương bán hết từ trưa.'] }),
      line('Hãng nước ép', '{n} nghìn tấn trái cây mỗi năm, nhà máy ở {noi}', 9, 75, 'Ninh Bình, Đồng Tháp, Tây Ninh'),
      line('Hãng nước dừa', 'Nước dừa bán ở {n} nước, nhà máy ở {noi}', 11, 48, 'Vĩnh Long'),
    ],
  },
  noi_that: {
    calm: 2, mark: 0, weight: 2, style: 'hien_dai',
    roles: [['Chủ tịch công ty', 'Giám đốc xuất khẩu'], ['Giám đốc công ty', 'nhà thiết kế nội thất'], ['Giám đốc nhà máy', 'chủ hãng']],
    origins: ['Ông bà mở cửa hàng đồ dùng gia đình ở phố huyện.', 'Hai vợ chồng cưới xong không có tiền sắm đồ, đành tự làm.'],
    lines: [
      line('Hãng nội thất', 'Bàn ghế bán ở {n} nước, xưởng ở {noi}', 9, 44, 'TP. Hồ Chí Minh, Gia Lai, Đồng Nai', { from: ['Ông nội đóng bàn học cho cả trường làng.', 'Bắt đầu bằng đống gỗ vụn xin ở xưởng cưa.'], roles: [['thợ mộc cả, chủ hãng', 'Giám đốc xuất khẩu'], ['Giám đốc nhà máy', 'nhà thiết kế nội thất']] }),
      line('Hãng nệm', '{n} cửa hàng chăn nệm, nhà máy ở {noi}', 45, 280, 'TP. Hồ Chí Minh, Hưng Yên'),
      line('Hãng mây tre', '{n} làng nghề đan giúp, xưởng chính ở {noi}', 7, 31, 'Hà Nội, Đà Nẵng, Nghệ An', { from: ['Bà nội đan rổ, cháu nào cũng biết chẻ lạt.'], roles: [['nghệ nhân đan, chủ hãng', 'Giám đốc xuất khẩu'], ['lo các làng nghề', 'chủ hãng']] }),
      line('Hãng đèn trang trí', '{n} mẫu đèn, xưởng thổi thủy tinh ở {noi}', 120, 900, 'TP. Hồ Chí Minh, Hà Nội, Đà Nẵng'),
      line('Hãng thiết bị bếp', '{n} phòng trưng bày, nhà máy ở {noi}', 16, 95, 'Hưng Yên, Hải Phòng, TP. Hồ Chí Minh'),
      line('Hãng thảm', '{n} khung dệt thảm ở {noi}', 60, 290, 'Hưng Yên, Hải Phòng, Lâm Đồng'),
    ],
  },
  in_an: {
    calm: 5, mark: 5, weight: 2, style: 'trang_trong',
    roles: [['Chủ tịch công ty', 'Giám đốc nhà máy'], ['Giám đốc công ty', 'lo việc bán hàng'], ['kỹ sư hóa giấy', 'Chủ tịch công ty']],
    origins: ['Ông bà gặp nhau ở thư viện tỉnh.', 'Mẹ bán văn phòng phẩm trước cổng trường, ế thì ngồi đọc sách.'],
    lines: [
      line('Nhà sách', '{n} đầu sách, tòa soạn ở {noi}', 400, 3600, CITIES, { from: ['Mẹ dịch thuê từng trang, rồi tự in sách mình dịch.'], roles: [['chủ hiệu, Tổng biên tập', 'Giám đốc phát hành'], ['Giám đốc nhà sách', 'nhà văn']] }),
      line('Nhà in', '{n} máy in chạy suốt đêm ở {noi}', 9, 46, 'Hà Nội, TP. Hồ Chí Minh, Hưng Yên', { from: ['Ông nội xếp chữ chì, ngón tay đen cả đời.'], roles: [['thợ in cả, chủ nhà in', 'lo sổ sách'], ['Giám đốc nhà in', 'nhà thơ']] }),
      line('Công ty Truyện tranh', '{n} bộ truyện, xưởng vẽ ở {noi}', 18, 120, 'TP. Hồ Chí Minh, Hà Nội', { from: ['Cụ ngoại cho thuê truyện, một hào một cuốn.'], roles: [['họa sĩ, người sáng lập', 'Giám đốc công ty'], ['Tổng biên tập', 'họa sĩ, người sáng lập']] }),
      line('Hãng giấy', '{n} nhà máy giấy, rừng keo ở {noi}', 3, 9, 'Phú Thọ, Bắc Ninh, Quảng Ngãi'),
      line('Hãng bút', '{n} triệu cây bút mỗi năm, nhà máy ở {noi}', 20, 190, 'Hà Nội, TP. Hồ Chí Minh'),
      line('Hãng bao bì', 'Hộp giấy cho {n} nhãn hàng, xưởng ở {noi}', 70, 290, 'Bắc Ninh, TP. Hồ Chí Minh, Đồng Nai'),
    ],
  },
  xay_dung: {
    calm: -2, mark: -1, weight: 3, style: 'trang_trong',
    roles: [['kỹ sư cầu đường, Chủ tịch công ty', 'kế toán trưởng'], ['Tổng giám đốc', 'kiến trúc sư'], ['chỉ huy công trường', 'Chủ tịch công ty']],
    origins: ['Bố là thợ nề, tay vẫn còn sẹo vôi.', 'Ông nội dựng cây cầu khỉ cho cả xóm đi học.', 'Cai thầu bỏ trốn, bố đứng ra trả lương thay rồi thành chủ.'],
    lines: [
      line('Công ty Cầu đường', '{n} cây cầu đã xây, trụ sở ở {noi}', 12, 78, 'Hà Nội, Nghệ An, TP. Hồ Chí Minh'),
      line('Công ty Đào hầm', '{n} đường hầm xuyên núi, trụ sở ở {noi}', 4, 16, 'Đà Nẵng, Hà Nội, Đắk Lắk'),
      line('Công ty Xây dựng', '{n} công trình đang dựng, trụ sở ở {noi}', 15, 85, 'TP. Hồ Chí Minh, Hà Nội, Ninh Bình'),
      line('Công ty Cần cẩu', '{n} cần cẩu cho thuê, bãi đỗ ở {noi}', 40, 220, 'Hải Phòng, TP. Hồ Chí Minh'),
      line('Công ty Thang máy', '{n} nghìn thang máy đang chạy, nhà máy ở {noi}', 3, 26, CITIES, { roles: [['kỹ sư cơ khí, Chủ tịch công ty', 'kế toán trưởng'], ['Tổng giám đốc', 'Giám đốc dịch vụ']] }),
      line('Công ty Trùng tu', 'Sửa lại {n} ngôi đình, ngôi chùa cổ, xưởng mộc ở {noi}', 20, 110, 'Huế, Bắc Ninh, Ninh Bình', { from: ['Ông nội là thợ mộc đình, nhớ từng con rồng mình chạm.'], roles: [['thợ cả, chủ công ty', 'nhà nghiên cứu mỹ thuật'], ['Giám đốc công ty', 'kiến trúc sư']] }),
    ],
  },
  tu_van: {
    calm: 6, mark: 6, weight: 2, style: 'trang_trong',
    roles: [['luật sư, người sáng lập', 'luật sư'], ['Giám đốc công ty', 'kiểm toán viên'], ['kiến trúc sư', 'Giám đốc điều hành'], ['dịch giả', 'người sáng lập']],
    origins: ['Văn phòng đầu tiên là cái bàn ăn ở nhà.', 'Hợp đồng đầu tiên được trả bằng một con lợn.', 'Bố mẹ học chung lớp, cãi nhau từ hồi đó.'],
    lines: [
      line('Hãng luật', '{n} luật sư, văn phòng ở {noi}', 35, 210, CITIES, { from: ['Ông ngoại viết đơn thuê ở cổng tòa.'], roles: [['luật sư, người sáng lập', 'luật sư'], ['Giám đốc hãng', 'luật sư, từng là giảng viên']] }),
      line('Công ty Kiểm toán', 'Xem sổ sách cho {n} công ty, trụ sở ở {noi}', 90, 800, CITIES, { roles: [['Giám đốc công ty', 'kiểm toán viên'], ['kiểm toán viên, người sáng lập', 'Giám đốc công ty']] }),
      line('Văn phòng kiến trúc', '{n} công trình đoạt giải, xưởng vẽ ở {noi}', 6, 32, 'TP. Hồ Chí Minh, Hà Nội, Đà Nẵng', { from: ['Bố vẽ nhà búp bê cho chị, chị chê cửa sổ nhỏ.'], roles: [['kiến trúc sư, người sáng lập', 'Giám đốc điều hành'], ['kỹ sư kết cấu', 'kiến trúc sư, người sáng lập']] }),
      line('Công ty Quảng cáo', '{n} nhãn hàng đang nhờ lo, trụ sở ở {noi}', 25, 130, CITIES, { from: ['Bố kẻ biển hiệu thuê, chữ nào cũng có hoa.'], roles: [['Giám đốc sáng tạo', 'người sáng lập'], ['Chủ tịch công ty', 'viết lời quảng cáo']] }),
      line('Công ty Phiên dịch', '{n} thứ tiếng, văn phòng ở {noi}', 14, 46, CITIES, { from: ['Mẹ dịch thư tình thuê cho cả khu tập thể.'], roles: [['dịch giả', 'người sáng lập'], ['người sáng lập', 'phiên dịch viên']] }),
    ],
  },
  suu_tam: {
    calm: 3, mark: 3, weight: 1, style: 'nghe_nha',
    roles: [['nhà sưu tập', 'Giám đốc bảo tàng'], ['chuyên gia đồ cổ', 'người điều khiển đấu giá'], ['họa sĩ', 'chủ phòng tranh']],
    origins: ['Ông nội đổi gạo lấy tranh, bà giận mấy năm.', 'Cụ cố chôn bộ ấm chén trước ngày chạy loạn, sau đào lên còn nguyên.', 'Bố nhặt được chiếc đĩa cổ trong chuồng gà.'],
    lines: [
      line('Nhà đấu giá', 'Mỗi năm {n} phiên đấu tranh và đồ cổ ở {noi}', 6, 24, CITIES),
      line('Bảo tàng tư nhân', '{n} hiện vật, mở cửa mỗi cuối tuần ở {noi}', 900, 7200, 'Hà Nội, Huế, Thanh Hóa, TP. Hồ Chí Minh'),
      line('Phòng tranh', '{n} bức tranh, nhà trưng bày ở {noi}', 300, 1800, 'Hà Nội, TP. Hồ Chí Minh, Đà Nẵng, Huế'),
      line('Nhà cổ', '{n} ngôi nhà gỗ cổ được dựng lại ở {noi}', 9, 42, 'Đà Nẵng, Huế, Đồng Tháp'),
    ],
  },
  kieu_bao: {
    calm: -1, mark: 3, weight: 2, style: 'nghe_nha',
    roles: [['Chủ tịch công ty', 'Giám đốc công ty'], ['bay đi bay về mỗi tháng', 'ở nhà lo sổ sách'], ['người sáng lập', 'Giám đốc công ty']],
    origins: ['Ông bà đi làm ăn xa rồi ở lại.', 'Bố rửa bát năm năm trước khi có cửa hàng riêng.', 'Cả nhà sang với hai chiếc va li, một chiếc toàn mì gói.'],
    lines: [
      line('Chuỗi quán phở', '{n} quán phở ở nước ngoài, quán đầu tiên ở {noi}', 9, 64, 'Berlin, Paris, Sydney, Tokyo', { from: ['Mẹ đem theo một nồi nước dùng và một cuốn từ điển.'], roles: [['Giám đốc công ty', 'bếp trưởng, người sáng lập'], ['bếp trưởng', 'ở nhà lo sổ sách']] }),
      line('Khu chợ Việt', '{n} gian hàng trong khu chợ ở {noi}', 180, 950, 'Warszawa, Praha, Berlin'),
      line('Chuỗi siêu thị châu Á', '{n} siêu thị ở nước ngoài, kho ở {noi}', 6, 38, 'Seoul, Sydney, Paris, New York'),
      line('Hãng đồ làm móng', 'Bán cho {n} tiệm móng ở nước ngoài, kho ở {noi}', 400, 5200, 'New York, London, Berlin'),
      line('Hãng lữ hành', '{n} đoàn khách mỗi năm, văn phòng ở {noi}', 150, 1900, 'Tokyo, Seoul, Paris, Hà Nội'),
    ],
  },
  chan_nuoi: {
    calm: 5, mark: -2, weight: 2, style: 'hien_dai',
    roles: [['bác sĩ thú y, chủ trại', 'Giám đốc nhà máy'], ['Giám đốc công ty', 'chủ trại'], ['lo đồng cỏ', 'Chủ tịch công ty']],
    origins: ['Mẹ nấu cám từ bốn giờ sáng suốt thời con gái.', 'Ông nội dậy sớm hơn gà, tới giờ vẫn vậy.', 'Có năm dịch mất sạch, bố đi vay gây lại từ đầu.'],
    lines: [
      line('Trại bò sữa', '{n} con bò trên thảo nguyên ở {noi}, nghe nhạc mỗi sáng', 1200, 9000, 'Sơn La, Nghệ An, Lâm Đồng', { from: ['Ông nội được chia một con bê, nuôi thành cả đàn.', 'Bố học chăn bò ở Hà Lan, về nhà vẫn nói chuyện với bò bằng tiếng Việt.'] }),
      line('Hãng trứng', 'Mỗi ngày {n} nghìn quả trứng, trại ở {noi}', 60, 290, 'Đồng Nai, Đồng Tháp, Phú Thọ'),
      line('Trại dê', '{n} con dê trên núi đá, lò phô mai ở {noi}', 400, 3500, 'Ninh Bình, Khánh Hòa, Tuyên Quang'),
      line('Hãng mật ong', '{n} nghìn tổ ong đi theo mùa hoa, xưởng ở {noi}', 4, 36, 'Đắk Lắk, Hưng Yên, Điện Biên', { from: ['Ông ngoại theo mùa hoa đi khắp nước, ngủ cạnh tổ ong.'], roles: [['người nuôi ong, chủ hãng', 'Giám đốc công ty'], ['Giám đốc công ty', 'lo cửa hàng']] }),
      line('Trại cá cảnh', '{n} hồ cá Koi, cá rồng ở {noi}', 80, 650, 'TP. Hồ Chí Minh, Đồng Tháp', { from: ['Bố nuôi cá trong chum, bị mắng vì chiếm hết chum tương.'], roles: [['chủ trại', 'lo bạn hàng nước ngoài'], ['kỹ sư lai giống', 'chủ trại']] }),
      line('Hãng thức ăn chăn nuôi', '{n} nhà máy cám, nơi lớn nhất ở {noi}', 4, 15, 'Đồng Nai, Hưng Yên, Tây Ninh'),
    ],
  },
  nong_san: {
    calm: 3, mark: 0, weight: 2, style: 'nghe_nha',
    roles: [['chủ hãng', 'lo xuất khẩu'], ['Giám đốc nhà máy', 'Giám đốc công ty'], ['Giám đốc thu mua', 'Chủ tịch công ty']],
    origins: ['Ông ngoại đi ghe mua nông sản khắp các con rạch.', 'Bà nội ngồi chợ huyện từ thuở mười ba.', 'Bố mua lại kho cũ, dột, nhưng đúng chỗ xe ghé.'],
    lines: [
      line('Hãng gạo', 'Gạo bán ở {n} nước, nhà máy xay ở {noi}', 14, 62, 'Cần Thơ, An Giang, Đồng Tháp, Hưng Yên', { from: ['Bà nội xay lúa thuê bằng cối đá.'], roles: [['chủ nhà máy xay', 'lo xuất khẩu'], ['Giám đốc thu mua', 'Chủ tịch công ty']] }),
      line('Hãng hạt điều', '{n} xưởng tách hạt, kho ở {noi}', 6, 27, 'Đồng Nai, Tây Ninh', { from: ['Mẹ nhặt từng hạt điều bằng tay để học phân loại.'] }),
      line('Hãng trái cây sấy', '{n} loại trái cây, lò sấy ở {noi}', 9, 34, 'Đồng Tháp, Lâm Đồng, Đồng Nai'),
      line('Hãng quế hồi', '{n} héc-ta rừng quế, rừng hồi ở {noi}', 300, 2600, 'Lào Cai, Lạng Sơn, Quảng Ngãi'),
      line('Hãng đường', '{n} héc-ta mía, nhà máy đường ở {noi}', 900, 7500, 'Tây Ninh, Gia Lai, Thanh Hóa'),
      line('Hãng giống cây', '{n} giống lúa, giống rau, ruộng thử ở {noi}', 24, 130, 'Cần Thơ, Hưng Yên, Lâm Đồng', { from: ['Ông nội để dành hạt giống trong ống tre, không cho ai biết.'], roles: [['kỹ sư lai giống', 'Giám đốc công ty'], ['Chủ tịch công ty', 'kỹ sư lai giống']] }),
      line('Hãng miến', '{n} lò tráng miến, sân phơi ở {noi}', 12, 70, 'Cao Bằng, Hưng Yên, Thái Nguyên'),
    ],
  },
};
/** Hai loại gia đình đã bỏ, chỉ còn gặp trong bản lưu cũ. */
export const OLD_FAMILIES: Readonly<Record<string, FamilyKind>> = { lanh_dao: 'khach_san', ngoai_giao: 'van_tai' };
