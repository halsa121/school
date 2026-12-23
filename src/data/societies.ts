import type { ClubId, Nature, ScoredSubjectId, SocietyBudget, SocietyId, SubjectGroup } from '../types';

/** Bốn bậc khó của câu lạc bộ chính thức. */
export type SocietyTier = 1 | 2 | 3 | 4;
export const SOCIETY_TIERS: Readonly<Record<SocietyTier, string>> = { 1: 'Dễ: nền tảng phong trào', 2: 'Vừa: nền nếp, phòng chức năng', 3: 'Khó: chuyên môn, tài chính', 4: 'Rất khó: mũi nhọn, di sản' };

export interface SocietyDef {
  id: SocietyId;
  name: string;
  /** Chữ trên biển phòng. */
  sign: string;
  tier: SocietyTier;
  /** Cấp trường mở câu lạc bộ. */
  level: number;
  /** Tiền sắm đồ lúc thành lập và quỹ sinh hoạt một tháng ở mức vừa đủ. */
  fee: number;
  monthly: number;
  /** Ngày sinh hoạt trong tuần: 0 là Thứ 2, 5 là Thứ 7. */
  weekday: 0 | 1 | 2 | 3 | 4 | 5;
  /** Không cần phòng riêng vẫn mở được. */
  roomless?: true;
  /** Giáo viên cố vấn phải thuộc tổ nào, chỉ số tối thiểu bao nhiêu. */
  advisor: { groups?: readonly SubjectGroup[]; chuyenMon?: number; truyenCamHung?: number; text: string };
  /** Môn được sinh hoạt câu lạc bộ kéo lên; cũng là nơi năng khiếu dễ lộ ra. */
  subjects: readonly ScoredSubjectId[];
  /** Các em hay tìm tới: cá tính, tính cách nền. */
  keen: readonly string[];
  open?: Nature['open'];
  order?: Nature['order'];
  /** Nhóm sinh hoạt tự phát được nâng lên thành câu lạc bộ này. */
  replaces?: ClubId;
  effects: readonly string[];
  note: string;
}
const TR = 1_000_000;
export const SOCIETIES: readonly SocietyDef[] = [
  { id: 'the_thao', name: 'CLB Thể thao', sign: 'CLB THỂ THAO', tier: 1, level: 11, fee: 12 * TR, monthly: 1.6 * TR, weekday: 0, replaces: 'the_thao', advisor: { groups: ['the_chat'], text: 'Giáo viên Thể dục' }, subjects: [], keen: ['the_thao', 'dau_tau_phong_trao'], open: 'ngoai',
    effects: ['Nòng cốt của giải Bóng rổ giao hữu', 'Hạnh phúc cao hơn, cả trường bớt nghỉ ốm'], note: 'Bóng rổ, cầu lông, bóng đá. Áo đấu giặt chung một chậu.' },
  { id: 'my_thuat', name: 'CLB Mỹ thuật & Thủ công', sign: 'CLB MỸ THUẬT', tier: 1, level: 11, fee: 10 * TR, monthly: 1.2 * TR, weekday: 1, advisor: { text: 'Một giáo viên bất kỳ' }, subjects: [], keen: ['chep_bai_dep', 'da_tai_nghe_thuat', 'sach_se'], open: 'noi', order: 'chin_chu',
    effects: ['Trang trí và tổ chức ngày lễ đỡ tốn 12%', 'Kỷ yếu khối 12 đỡ tốn 30%, báo tường 26/3 đẹp hơn'], note: 'Màu nước đổ ra bàn thì vẽ luôn thành con cá.' },
  { id: 'co', name: 'CLB Cờ & Trò chơi Trí tuệ', sign: 'CLB CỜ', tier: 1, level: 11, fee: 5 * TR, monthly: 0.8 * TR, weekday: 2, roomless: true, advisor: { text: 'Một giáo viên bất kỳ' }, subjects: ['toan', 'tin'], keen: ['hoc_gioi_huong_noi', 'vung_tam_ly', 'tram_lang'], open: 'noi',
    effects: ['Em hướng nội dễ kết bạn hơn', 'Toán, Tin nhích lên, thêm cơ hội ở Rung chuông vàng'], note: 'Im phăng phắc suốt một tiếng, rồi cả phòng ồ lên cùng lúc.' },
  { id: 'sach', name: 'CLB Sách & Sáng tác Văn học', sign: 'CLB SÁCH', tier: 1, level: 11, fee: 6 * TR, monthly: 1 * TR, weekday: 3, advisor: { text: 'Một giáo viên bất kỳ' }, subjects: ['van'], keen: ['mot_sach', 'trong_tinh_cam', 'hay_tui_than'], open: 'noi',
    effects: ['Ngữ văn nhích lên, mùa thi bớt căng thẳng', 'Thiện cảm trong nhóm lên chậm mà bền'], note: 'Tập thơ chép tay chuyền nhau tới lượt thứ mười bốn.' },
  { id: 'thien_nguyen', name: 'CLB Thiện nguyện & Môi trường', sign: 'CLB THIỆN NGUYỆN', tier: 2, level: 11, fee: 8 * TR, monthly: 1.8 * TR, weekday: 4, advisor: { text: 'Một giáo viên bất kỳ' }, subjects: ['sinh'], keen: ['giup_ban', 'lop_truong_guong_mau', 'trong_tinh_cam', 'truong_thanh_som'], open: 'ngoai', order: 'chin_chu',
    effects: ['Hạnh kiểm cả trường và Uy tín cao hơn', 'Vườn Sinh học được chăm thêm, đỡ tiền bảo trì'], note: 'Thùng giấy vụn đầy là đổi được ba cây bàng con.' },
  { id: 'phat_thanh', name: 'CLB Phát thanh & Dẫn chương trình', sign: 'CLB PHÁT THANH', tier: 2, level: 11, fee: 15 * TR, monthly: 1.6 * TR, weekday: 0, advisor: { text: 'Một giáo viên bất kỳ' }, subjects: ['van'], keen: ['kheo_ngoai_giao', 'cay_hai_cua_lop', 'thao_tin', 'hoa_dong'], open: 'ngoai',
    effects: ['Giờ ra chơi có chương trình riêng, Hạnh phúc cao hơn', 'Dẫn chào cờ và ngày lễ, Uy tín nhích lên mỗi tuần'], note: '"A lô, một hai ba" là câu được nói nhiều nhất trong phòng.' },
  { id: 'am_nhac', name: 'CLB Âm nhạc & Nghệ thuật', sign: 'CLB ÂM NHẠC', tier: 2, level: 12, fee: 28 * TR, monthly: 2.4 * TR, weekday: 1, replaces: 'van_nghe', advisor: { truyenCamHung: 70, text: 'Giáo viên có Truyền cảm hứng từ 70' }, subjects: [], keen: ['da_tai_nghe_thuat', 'dau_tau_phong_trao'], open: 'ngoai',
    effects: ['Nòng cốt của Hội diễn Văn nghệ, 20/11 và 26/3', 'Hạnh phúc cao hơn hẳn'], note: 'Tay trống tập ở nhà bị mắng, nên ở lại trường tập.' },
  { id: 'ky_nang', name: 'CLB Kỹ năng Sống & Chữ thập đỏ', sign: 'CLB CHỮ THẬP ĐỎ', tier: 2, level: 12, fee: 14 * TR, monthly: 1.6 * TR, weekday: 2, advisor: { text: 'Một giáo viên bất kỳ' }, subjects: ['sinh'], keen: ['giup_ban', 'lop_truong_guong_mau', 'dung_gio', 'truong_thanh_som'], order: 'chin_chu',
    effects: ['Cả trường bớt nghỉ ốm 15%, bớt chuyện xích mích', 'Hạnh kiểm cả trường nhích lên'], note: 'Băng cánh tay cho nhau tới lúc cả nhóm giống xác ướp.' },
  { id: 'nau_an', name: 'CLB Nấu ăn & Ẩm thực', sign: 'CLB ẨM THỰC', tier: 2, level: 12, fee: 24 * TR, monthly: 2.6 * TR, weekday: 3, advisor: { text: 'Một giáo viên bất kỳ' }, subjects: ['hoa'], keen: ['me_an_can_tin', 'truong_thanh_som', 'thuc_hanh', 'sach_se'],
    effects: ['Hội chợ trường có thêm doanh thu', 'Em ở trọ, em ở Ký túc xá bớt nhớ nhà'], note: 'Chảo cơm rang cháy cạnh lại là món hết nhanh nhất.' },
  { id: 'truyen_thong', name: 'CLB Truyền thông & Nhiếp ảnh', sign: 'CLB TRUYỀN THÔNG', tier: 3, level: 12, fee: 85 * TR, monthly: 4 * TR, weekday: 4, advisor: { text: 'Một giáo viên bất kỳ' }, subjects: ['tin'], keen: ['thao_tin', 'da_tai_nghe_thuat', 'hoa_dong', 'kheo_ngoai_giao'], open: 'ngoai',
    effects: ['Truyền miệng khu phố nhích lên đều mỗi tháng', 'Góc tâm sự bớt hẳn bài than phiền'], note: 'Chụp tám trăm tấm, chọn được đúng một tấm không ai nhắm mắt.' },
  { id: 'vu_dao', name: 'CLB Vũ đạo & Nhảy Học đường', sign: 'CLB VŨ ĐẠO', tier: 3, level: 13, fee: 40 * TR, monthly: 3.2 * TR, weekday: 0, advisor: { text: 'Một giáo viên bất kỳ' }, subjects: [], keen: ['dau_tau_phong_trao', 'da_tai_nghe_thuat', 'the_thao'], open: 'ngoai', order: 'phong_khoang',
    effects: ['Hạnh phúc cao hơn hẳn', 'Thiện cảm khác lớp, khác khối lên nhanh; thêm điểm Giao lưu Liên trường'], note: 'Gương dài hết một bức tường, soi ra cả bạn nhảy sai nhịp.' },
  { id: 'tranh_bien', name: 'CLB Tranh biện & Hùng biện', sign: 'CLB TRANH BIỆN', tier: 3, level: 13, fee: 20 * TR, monthly: 2.4 * TR, weekday: 1, replaces: 'tranh_bien', advisor: { groups: ['van', 'khxh'], chuyenMon: 75, truyenCamHung: 75, text: 'Giáo viên Tổ Ngữ văn – Xã hội, Chuyên môn và Truyền cảm hứng từ 75' }, subjects: ['van', 'su', 'anh'], keen: ['kheo_ngoai_giao', 'so_len_bang', 'hay_tui_than', 'ro_muc_tieu'],
    effects: ['Ngữ văn, Lịch sử, Tiếng Anh nhích lên', 'Em rụt rè dần dám nói trước đông người'], note: 'Đề hôm nay: "Có nên cho học sinh ngủ trưa bốn mươi lăm phút?"' },
  { id: 'ngoai_ngu', name: 'CLB Ngoại ngữ & Giao lưu Văn hóa', sign: 'CLB NGOẠI NGỮ', tier: 3, level: 13, fee: 26 * TR, monthly: 2.8 * TR, weekday: 2, replaces: 'ngoai_ngu', advisor: { groups: ['ngoai_ngu'], chuyenMon: 80, text: 'Giáo viên Ngoại ngữ có Chuyên môn từ 80' }, subjects: ['anh'], keen: ['uoc_mo_du_hoc', 'kheo_ngoai_giao', 'ro_muc_tieu'],
    effects: ['Tiếng Anh lên đều, năng khiếu Ngoại ngữ lộ sớm', 'Ôn Chứng chỉ Ngoại ngữ nhanh hơn, Uy tín nhích lên'], note: 'Bản đồ ghim đầy bưu thiếp của những người bạn chưa gặp mặt.' },
  { id: 'khkt', name: 'CLB Khoa học Kỹ thuật & Lập trình', sign: 'CLB KHKT', tier: 4, level: 13, fee: 180 * TR, monthly: 7 * TR, weekday: 3, replaces: 'khoa_hoc', advisor: { groups: ['toan', 'tin_cn', 'khtn'], chuyenMon: 85, text: 'Giáo viên Tổ Toán – Tin hoặc Khoa học tự nhiên, Chuyên môn từ 85' }, subjects: ['toan', 'ly', 'hoa', 'sinh', 'tin', 'cong_nghe'], keen: ['thuc_hanh', 'hoc_gioi_huong_noi', 'cau_toan_so_sai'],
    effects: ['Mở đường dự thi Nghiên cứu Khoa học Kỹ thuật', 'Năng khiếu Tự nhiên, Tin học, Công nghệ lộ sớm'], note: 'Mùi thiếc hàn, và một con rô bốt cứ rẽ trái.' },
  { id: 'lich_su', name: 'CLB Lịch sử & Văn hóa Dân gian', sign: 'CLB LỊCH SỬ', tier: 4, level: 14, fee: 60 * TR, monthly: 3.6 * TR, weekday: 4, advisor: { groups: ['van', 'khxh'], chuyenMon: 80, text: 'Giáo viên Tổ Ngữ văn – Xã hội có Chuyên môn từ 80' }, subjects: ['su', 'dia'], keen: ['mot_sach', 'can_cu', 'trong_tinh_cam'], order: 'chin_chu',
    effects: ['Lịch sử, Địa lý nhích lên', 'Giỗ Tổ, 22/12, trò chơi dân gian đậm đà hơn, Uy tín cao hơn'], note: 'Cái cối đá xin được ở quê bạn Chủ nhiệm, nặng bốn người khiêng.' },
  { id: 'thien_van', name: 'CLB Khám phá Thiên nhiên & Thiên văn', sign: 'CLB THIÊN VĂN', tier: 4, level: 15, fee: 260 * TR, monthly: 8 * TR, weekday: 5, advisor: { text: 'Một giáo viên bất kỳ' }, subjects: ['ly', 'hoa', 'sinh', 'dia'], keen: ['thuc_hanh', 'cu_dem', 'rieng_tu', 'mot_sach'],
    effects: ['Các môn Tự nhiên, Địa lý nhích lên, năng khiếu lộ sớm', 'Vườn Sinh học đỡ tiền chăm; cuối tuần em nội trú vui hẳn lên'], note: 'Đêm trời quang, cả nhóm xếp hàng ngó một chấm sáng nhỏ xíu là Sao Thổ.' },
];
const BY_ID = new Map(SOCIETIES.map((s) => [s.id, s]));
export const getSociety = (id: SocietyId): SocietyDef => BY_ID.get(id) as SocietyDef;
export const isSociety = (id: unknown): id is SocietyId => BY_ID.has(id as SocietyId);
export const societyIndex = (id: SocietyId): number => SOCIETIES.findIndex((s) => s.id === id);

export const BUDGETS: readonly { id: SocietyBudget; name: string; share: number; power: number }[] = [
  { id: 'gon', name: 'Tiết kiệm', share: 0.55, power: -0.14 }, { id: 'vua', name: 'Vừa đủ', share: 1, power: 0 }, { id: 'rong', name: 'Rộng rãi', share: 1.8, power: 0.14 },
];
