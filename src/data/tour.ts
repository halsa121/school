import { GAME_CONFIG } from '../config/gameConfig';
import type { Appearance } from '../types';

/** Cô Thư, văn thư của trường: người dẫn Hiệu trưởng đi một vòng trong ngày đầu. */
export const TOUR_GUIDE: { readonly name: string; readonly role: string; readonly look: Appearance } = {
  name: 'Cô Thư', role: 'Văn thư',
  look: { gender: 'nu', hairStyle: 'gvn_nua_no', fringe: 'ngoi_lech', hairColor: 'den', skin: 'sang', outfit: 'gv_ao_dai', outfitColor: 'pink', accessories: [] },
};

export type TourId = 'chao' | 'nhin' | 'dong_ho' | 'chi_so' | 'chi_so_mo' | 'phong' | 'trong_phong' | 'ho_so' | 'truong' | 'truong_mo' | 'thanh' | 'toc_do' | 'chu_i';
/** Chỗ được khoanh trên màn hình; `room` nằm trong cảnh, còn lại là nút bấm. */
export type TourSpot = 'room' | 'zoom' | 'clock' | 'stats' | 'speeds' | 'info' | 'school' | 'tabs' | 'toolbar';
/** Việc người chơi làm thử thì cô Thư tự nói tiếp. */
export type TourDeed = 'looked' | 'stats' | 'person' | 'room' | 'school';
/** Đoạn này nói về một bảng đang mở; bảng đóng lại thì qua đoạn sau. */
export type TourAbout = 'person' | 'room' | 'school';

export interface TourContext {
  /** Hiệu trưởng là thầy hay cô, viết thường. */
  you: 'thầy' | 'cô';
  /** Lớp của phòng học được chỉ tới; rỗng khi trường đang chưa có lớp nào. */
  classId: string;
  /** Phòng đang mở có phải phòng học của một lớp không. */
  inClass: boolean;
}
export interface TourStep {
  id: TourId;
  say: (c: TourContext) => string;
  /** Chữ trên nút đi tiếp. */
  next: string;
  spot?: TourSpot;
  deed?: TourDeed;
  about?: TourAbout;
  /** Đồng hồ vẫn chạy, để người trong cảnh còn đi lại. */
  live?: boolean;
}

const cap = (text: string): string => text.charAt(0).toLocaleUpperCase('vi') + text.slice(1);

export const TOUR: readonly TourStep[] = [
  { id: 'chao', next: 'Đi thôi', say: (c) => `Chào ${c.you} Hiệu trưởng! Em là Thư, văn thư của trường. Để em đưa ${c.you} đi một vòng, chỉ chỗ nào xem được chuyện gì nhé.` },
  { id: 'nhin', next: 'Đi tiếp', spot: 'zoom', deed: 'looked', live: true, say: (c) => `Cả khuôn viên trường mình đây ạ. ${cap(c.you)} kéo cảnh sang trái, sang phải để đi dạo, bấm + và − để lại gần hay lùi ra xa.` },
  { id: 'dong_ho', next: 'Đi tiếp', spot: 'clock', say: () => 'Góc này cho biết hôm nay thứ mấy, mấy giờ, trường đang vào tiết hay ra chơi. Bên cạnh là trời nắng hay mưa.' },
  { id: 'chi_so', next: 'Mở giúp tôi', spot: 'stats', deed: 'stats', say: (c) => `Bốn số này là ngân quỹ, uy tín, hạnh phúc và sĩ số. ${cap(c.you)} bấm vào xem còn gì nữa ạ.` },
  { id: 'chi_so_mo', next: 'Tôi nhớ rồi', spot: 'stats', say: (c) => `Có thêm số giáo viên, thành tích thi cử và tiếng lành truyền miệng. Riêng ngân quỹ ${c.you} để mắt giúp em, âm ${GAME_CONFIG.bankruptcyDays} ngày liền là trường phải đóng cửa.` },
  { id: 'phong', next: 'Mở giúp tôi', spot: 'room', deed: 'room', say: (c) => `Phòng nào trong trường cũng bấm vào xem được. ${cap(c.you)} ghé thử ${c.classId ? `lớp ${c.classId}` : 'phòng này'} nhé.` },
  { id: 'trong_phong', next: 'Mở giúp tôi', about: 'room', deed: 'person', say: (c) => (c.inClass
    ? `Trong này có sĩ số, chủ nhiệm, em nào đang dẫn đầu; mấy thẻ phía trên là chỗ ngồi, cán sự, quan hệ. ${cap(c.you)} bấm vào mặt một em xem sao.`
    : `Trong này ghi phòng đang được dùng ra sao, có tác dụng gì, mỗi tháng tốn bao nhiêu tiền bảo trì. Giờ mời ${c.you} xem thử hồ sơ một em.`) },
  { id: 'ho_so', next: 'Đóng, đi tiếp', about: 'person', say: () => 'Hồ sơ từng người đây ạ. Kéo xuống là thấy nhu cầu và ghi chú, thẻ cá tính thì bấm vào có lời giải thích. Ngoài sân gặp ai, bấm vào cũng ra như vậy.' },
  { id: 'truong', next: 'Mở giúp tôi', spot: 'school', deed: 'school', say: (c) => `Còn chuyện chung của cả trường thì nằm trong nút này. ${cap(c.you)} mở ra xem nhé.` },
  { id: 'truong_mo', next: 'Đóng, đi tiếp', spot: 'tabs', about: 'school', say: (c) => `Thông tin trường, lớp học, nhân sự, tuyển sinh, nâng cấp, mỗi thứ một thẻ. Chỗ nào có dấu ! đỏ là đang có việc chờ ${c.you}.` },
  { id: 'thanh', next: 'Đi tiếp', spot: 'toolbar', say: () => 'Xây dựng là mở thêm phòng, Lịch dạy là thời khóa biểu, Học bạ là điểm từng em. Nút Thêm cất sổ tài chính, lịch cả năm, tủ cúp và bản lưu.' },
  { id: 'toc_do', next: 'Đi tiếp', spot: 'speeds', live: true, say: () => 'Dãy này chỉnh đồng hồ chạy nhanh hay chậm, nút II là dừng hẳn. Buổi nào trường vắng việc thì tự lướt nhanh, còn muốn sang hôm sau luôn thì bấm Ngày mới.' },
  { id: 'chu_i', next: 'Cảm ơn Thư, tôi vào việc đây', spot: 'info', say: (c) => `Chỗ nào chưa rõ ${c.you} cứ bấm chữ i, bảng nào cũng có. Muốn em dẫn lại một vòng thì gọi em ở ngay nút này.` },
];

/** Các hộp thoại mở trường có lời cô Thư đứng cạnh. */
export type TipId = 'name' | 'place' | 'uniform' | 'students' | 'teachers' | 'review';
export const OPENING_TIPS: Readonly<Record<TipId, (you: TourContext['you']) => string>> = {
  name: (you) => `Chào ${you}! Em là Thư, văn thư của trường. ${cap(you)} đặt tên với chọn huy hiệu, em treo lên cổng ngay.`,
  place: (you) => `${cap(you)} chọn tỉnh trước, rồi bấm lên bản đồ để chọn phường, xã. Kéo xuống là thấy quanh đó đã có những trường nào.`,
  uniform: (you) => `${cap(you)} bấm đổi kiểu, đổi màu từng món, các em mẫu mặc thử luôn cho ${you} xem.`,
  students: () => 'Bấm vào em nào là nhận em đó, bấm lần nữa là thôi. Trên hồ sơ mới có học lực, tính nết thì vào học rồi mới biết.',
  teachers: (you) => `Bấm vào ảnh để xem kỹ từng người. ${cap(you)} nhớ chọn một chủ nhiệm, và ngó dãy môn ở trên xem môn nào còn thiếu người.`,
  review: (you) => `Tiền nong năm đầu em tính sẵn ở dưới. Dòng Còn lại mà bị âm thì ${you} quay lại bớt người hoặc nhận thêm học sinh.`,
};
