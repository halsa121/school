/** Hoạt động nhà trường tổ chức vào ngày nghỉ. */
export type TripId = 'da_ngoai' | 'thien_nguyen' | 'lao_dong' | 'boi_duong' | 'the_thao' | 'chuc_tet' | 'vuot_kho' | 'phu_dao' | 'trai_he';
/** Cuối tuần, lễ ngắn, Tết, hè. */
export type OffKind = 'cuoi_tuan' | 'le' | 'tet' | 'he';
export interface TripDef {
  id: TripId; name: string;
  on: readonly OffKind[];
  /** Diễn ra trên sân, trong lớp, dọn dẹp hay lên xe đi xa. */
  place: 'di_xa' | 'san' | 'lop' | 'don_dep';
  from: number; to: number;
  cost: number; perStudent: number;
  /** Nghỉ bao nhiêu ngày mới tổ chức lại. */
  wait: number;
  joy: number; bond: number; conduct: number; fame: number;
  effect: string;
  done: readonly string[];
}
const at = (h: number, m = 0) => h * 60 + m;
export const TRIPS: readonly TripDef[] = [
  { id: 'da_ngoai', name: 'Dã ngoại', on: ['cuoi_tuan'], place: 'di_xa', from: at(7), to: at(16, 30), cost: 2_000_000, perStudent: 110_000, wait: 45, joy: 3, bond: 2.5, conduct: 0.3, fame: 0, effect: 'Cả trường thân nhau hơn hẳn, Hạnh phúc +3', done: ['Dã ngoại về, cả xe hát tới khản giọng.', 'Dã ngoại về, ai cũng cháy nắng mà cười suốt.'] },
  { id: 'thien_nguyen', name: 'Thiện nguyện', on: ['cuoi_tuan', 'le'], place: 'di_xa', from: at(7, 30), to: at(11, 30), cost: 3_500_000, perStudent: 15_000, wait: 28, joy: 1, bond: 1.2, conduct: 1.2, fame: 2, effect: 'Hạnh kiểm nhích lên, Uy tín tăng nhẹ', done: ['Các em tặng áo ấm và sách cũ cho mái ấm gần trường.', 'Các em nấu cháo, phát tận tay ở bệnh viện huyện.'] },
  { id: 'lao_dong', name: 'Lao động vệ sinh', on: ['cuoi_tuan', 'he'], place: 'don_dep', from: at(7, 30), to: at(10), cost: 600_000, perStudent: 0, wait: 14, joy: -0.3, bond: 0.8, conduct: 1, fame: 0, effect: 'Bớt tiền bảo trì tháng này, Hạnh kiểm nhích lên', done: ['Sân trường sạch bóng, gom được bảy bao lá khô.', 'Lau xong cửa kính mới biết trường mình sáng thế.'] },
  { id: 'boi_duong', name: 'Bồi dưỡng đội tuyển', on: ['cuoi_tuan', 'le', 'he'], place: 'lop', from: at(8), to: at(11), cost: 2_500_000, perStudent: 0, wait: 6, joy: -0.2, bond: 0.5, conduct: 0, fame: 0, effect: 'Em giỏi vững thêm môn mạnh nhất', done: ['Đội tuyển giải xong hai đề, còn cãi nhau câu cuối.', 'Đội tuyển học xong buổi sáng, bảng kín không còn chỗ viết.'] },
  { id: 'the_thao', name: 'Thể thao nội bộ', on: ['cuoi_tuan', 'he'], place: 'san', from: at(7, 30), to: at(11), cost: 2_000_000, perStudent: 8_000, wait: 21, joy: 1.8, bond: 1, conduct: 0.2, fame: 0, effect: 'Hạnh phúc +1,8, lớp thắng được cộng điểm thi đua', done: ['Giải thể thao nội bộ khép lại bằng loạt đá luân lưu.', 'Kéo co đứt dây, hai lớp đành chia đôi giải Nhất.'] },
  { id: 'chuc_tet', name: 'Chúc Tết', on: ['tet'], place: 'di_xa', from: at(8, 30), to: at(11), cost: 5_000_000, perStudent: 0, wait: 200, joy: 1, bond: 0.4, conduct: 0.3, fame: 1.5, effect: 'Thầy cô hài lòng hơn, học trò quý chủ nhiệm hơn', done: ['Các em kéo nhau đi chúc Tết thầy cô, nhà nào cũng được mời bánh chưng.'] },
  { id: 'vuot_kho', name: 'Thăm học sinh vượt khó', on: ['cuoi_tuan', 'le', 'tet'], place: 'di_xa', from: at(8), to: at(11), cost: 1_000_000, perStudent: 0, wait: 28, joy: 0.8, bond: 0.4, conduct: 0.4, fame: 1, effect: 'Mỗi em khó khăn nhận 400 nghìn đồng và hăng hái học', done: ['Đoàn tới thăm từng nhà, gửi quà và một chồng vở mới.'] },
  { id: 'phu_dao', name: 'Phụ đạo hè', on: ['he'], place: 'lop', from: at(8), to: at(10, 30), cost: 3_000_000, perStudent: 0, wait: 6, joy: -0.3, bond: 0.4, conduct: 0, fame: 0, effect: 'Em còn yếu lấy lại phần gốc các môn thấp nhất', done: ['Buổi phụ đạo hè xong sớm vì ai cũng làm đúng bài cuối.', 'Buổi phụ đạo hè có thêm ba em tự xin vào học ké.'] },
  { id: 'trai_he', name: 'Trại hè kỹ năng', on: ['he'], place: 'san', from: at(8), to: at(16), cost: 4_000_000, perStudent: 90_000, wait: 30, joy: 2.5, bond: 2, conduct: 1.2, fame: 0.5, effect: 'Hạnh phúc +2,5, thân nhau hơn, Hạnh kiểm nhích lên', done: ['Trại hè dạy buộc dây, sơ cứu và nấu cơm không khê.'] },
];
export const getTrip = (id: TripId): TripDef => TRIPS.find((t) => t.id === id) ?? (TRIPS[0] as TripDef);
