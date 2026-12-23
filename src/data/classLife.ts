import type { ClubId, OfficerRole, OpenDayScale, RuleId, SpeechTopic } from '../types';

/** Ban cán sự lớp. */
export const OFFICER_ROLES: readonly { id: OfficerRole; name: string; duty: string; wants: string }[] = [
  { id: 'lop_truong', name: 'Lớp trưởng', duty: 'Giữ Hạnh kiểm, lớp ổn định, ít mất điểm thi đua', wants: 'Hạnh kiểm cao, gương mẫu' },
  { id: 'bi_thu', name: 'Bí thư lớp', duty: 'Lo việc chi đoàn, lớp mau thân nhau, làm việc chung hăng hơn', wants: 'Hạnh kiểm tốt, mê phong trào' },
  { id: 'lop_pho_hoc_tap', name: 'Lớp phó học tập', duty: 'Mở buổi ôn, cả lớp thêm điểm bài 45 phút và cuối kỳ', wants: 'Điểm trung bình cao, chịu khó giảng cho bạn' },
  { id: 'lop_pho_van_the', name: 'Lớp phó Văn – Thể – Mỹ', duty: 'Cộng điểm cho lớp ở lễ hội 20/11, 8/3 và 26/3', wants: 'Nhiều bạn, có năng khiếu hoặc mê phong trào' },
];

export interface RuleDef {
  id: RuleId; name: string; note: string;
  /** Cấp trường mở nội quy này. */
  level: number;
  conduct: number; happiness: number; teacher: number;
  /** Cộng vào điểm mọi bài kiểm tra. */
  test: number;
  reputation: number;
  /** Điều phải trả giá, viết bằng lời. */
  cost: string;
}
/** Ba chính sách chốt một lần cho mỗi học kỳ. */
export const RULES: readonly RuleDef[] = [
  { id: 'bo_tro_t7', name: 'Học bổ trợ sáng Thứ 7', note: 'Cả trường học thêm sáng Thứ 7, làm bài kiểm tra chắc tay hơn.', level: 2, conduct: 0, happiness: -2, teacher: -2, test: 0.12, reputation: 0, cost: 'Giáo viên tốn thêm Độ bền' },
  { id: 'quy_vuot_kho', name: 'Quỹ miễn giảm học phí vượt khó', note: 'Giảm 40% học phí cho em có hoàn cảnh khó khăn và em tự lập phải ở trọ. Em ở trọ cũng đỡ lo tiền phòng.', level: 4, conduct: 0, happiness: 1, teacher: 0, test: 0, reputation: 5, cost: 'Trích quỹ mỗi tháng' },
  { id: 'phu_cap_gv', name: 'Phụ cấp chấm bài và trà nước', note: 'Mỗi thầy cô 400.000 đồng một tháng, ấm trà lúc nào cũng nóng.', level: 2, conduct: 0, happiness: 0, teacher: 7, test: 0, reputation: 0, cost: '400.000 đ mỗi giáo viên mỗi tháng' },
];

/** Nhóm sinh hoạt tự phát buổi chiều. */
export const CLUBS: readonly { id: ClubId; name: string; note: string; effect: string }[] = [
  { id: 'van_nghe', name: 'Văn nghệ', note: 'Mấy cây đàn, một cái loa kéo và góc sân dưới gốc bàng.', effect: 'Hạnh phúc +1,5, nhóm môn Sáng tạo nhích lên, thêm điểm ngày hội' },
  { id: 'the_thao', name: 'Đá cầu, bóng rổ', note: 'Hết tiết là ra sân, mồ hôi nhễ nhại rồi về nhà ngủ ngon.', effect: 'Hạnh phúc +1, bớt nghỉ ốm 20%, Hạnh kiểm nhích lên' },
  { id: 'doi_ban', name: 'Đôi bạn cùng tiến', note: 'Một bạn học khá kèm một bạn đang yếu, ngồi lại thêm một giờ.', effect: 'Mỗi ngày kéo điểm môn yếu nhất của các em học yếu trong Học bạ' },
  { id: 'tranh_bien', name: 'Tranh biện', note: 'Hai phe, một cái đồng hồ bấm giờ và quy định không ai được ngắt lời ai.', effect: 'Em nhút nhát quen dần, vài tháng là hết run khi lên bảng; Ngữ văn, Kinh tế và Pháp luật nhích lên' },
  { id: 'ngoai_ngu', name: 'Ngoại ngữ', note: 'Cả buổi chỉ nói tiếng Anh, ai lỡ miệng nói tiếng Việt thì góp một cái kẹo.', effect: 'Tiếng Anh nhích lên, năng khiếu Ngoại ngữ lộ ra sớm hơn' },
  { id: 'khoa_hoc', name: 'Khoa học Kỹ thuật', note: 'Mạch điện, chậu cây, mấy cái chai nhựa và một cuốn sổ ghi kết quả.', effect: 'Các môn Lý, Hóa, Sinh, Tin, Công nghệ nhích lên, năng khiếu nhóm Tự nhiên lộ ra sớm hơn' },
];

/** Quy mô Ngày hội Mở cửa Tuyển sinh, giá và hiệu quả nằm trong `GAME_CONFIG.openDay`. */
export const OPEN_DAY_SCALES: readonly { id: OpenDayScale; name: string; note: string; outcome: string }[] = [
  { id: 'nho', name: 'Bàn tư vấn trước cổng', note: 'Hai cái bàn, một chồng tờ rơi và ấm trà đá', outcome: 'Phụ huynh đi chợ ngang qua ghé lại hỏi, tờ rơi hết sạch lúc mười giờ.' },
  { id: 'vua', name: 'Ngày hội trong sân trường', note: 'Học sinh dẫn khách đi thăm lớp, có trò chơi và quà nhỏ', outcome: 'Đội văn nghệ diễn hai lượt, mấy em lớp 9 đứng xem không chịu về.' },
  { id: 'lon', name: 'Ngày hội cả khu phố', note: 'Sân khấu, gian hàng thử nghiệm, học thử một tiết', outcome: 'Cả khu phố kéo tới, bác tổ trưởng dân phố cũng xin học thử một tiết Hóa.' },
];

/** Chủ đề phát biểu dưới cờ, chọn đầu mỗi tháng, có tác dụng cả tháng. */
export const SPEECH_TOPICS: readonly { id: SpeechTopic; name: string; note: string }[] = [
  { id: 'on_thi', name: 'Khích lệ ôn thi', note: 'Tiến bộ nhanh hơn 6% cả tháng' },
  { id: 'ne_nep', name: 'Nhấn mạnh nề nếp', note: 'Điểm rèn luyện hướng cao thêm 5' },
  { id: 'phong_trao', name: 'Khen ngợi phong trào', note: 'Hạnh phúc hướng cao thêm 3' },
];
