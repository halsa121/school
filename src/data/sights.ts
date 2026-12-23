import type { Pose } from '../art/character';
import type { TaskId } from './activities';

export type SightId =
  | 'bang_ron_mai' | 'bia_chuan' | 'giay_vom' | 'cau_canh' | 'bang_led' | 'dong_ho_lon'
  | 'tuong_danh_nhan' | 'thu_vien_xanh' | 'vuon_thuoc' | 'ho_ca' | 'gian_leo' | 'bon_lop_xe' | 'bien_co' | 'goc_quet_voi'
  | 'bang_vang' | 'so_do_truong' | 'tranh_tuong' | 'gio_hoa' | 'trong_dong' | 'gia_o' | 'anh_truyen_thong'
  | 'khau_hieu_the_thao' | 'luoi_chan_bong' | 'bang_lat_so' | 'voi_uong' | 'bien_khu_xe' | 'den_quan_nuoc';
export type SightGroup = 'cong' | 'san' | 'sanh' | 'tien_ich';
/** Lớp vẽ: ngoài sân, trước cổng, trong sảnh, trên mái, dọc lan can, trong nhà xe học sinh. */
export type SightAt = 'san' | 'cong' | 'sanh' | 'mai' | 'lan_can' | 'nha_xe';

export interface SightSpot { x: number; y: number; pose: Pose; facing: 1 | -1; task: TaskId; still?: number }
export interface SightDef {
  id: SightId;
  name: string;
  group: SightGroup;
  cost: number;
  /** Cấp trường tối thiểu. */
  level: number;
  /** Hạnh phúc cộng thêm. */
  joy: number;
  at: SightAt;
  /** Giữa chân món đồ; trong sảnh và nhà xe thì tính từ góc ô, trên mái thì tính từ mép trái tòa nhà và mặt mái. */
  x: number;
  base: number;
  /** Người ở trước hay ở sau; mặc định bằng `base`. */
  sort?: number;
  /** Đồ kê tạm: cất đi khi sân có lễ hoặc cả trường xếp hàng. */
  folds?: true;
  /** Hiệu trưởng đứng xem thì nghe được điều gì. */
  about: string;
  /** Chỗ các em tới dùng giờ ra chơi. */
  spots: readonly SightSpot[];
}

export const SIGHT_GROUPS: Readonly<Record<SightGroup, string>> = { cong: 'Cổng và mặt tiền', san: 'Sân trường', sanh: 'Sảnh và hành lang', tien_ich: 'Thể thao, nhà xe, góc nghỉ' };

const M = 1_000_000;
export const SIGHTS: readonly SightDef[] = [
  // --- Cổng và mặt tiền ---
  { id: 'bang_ron_mai', name: 'Khẩu hiệu trên mái', group: 'cong', cost: 18 * M, level: 2, joy: 0.1, at: 'mai', x: 470, base: 0, about: 'Đứng tận đầu phố đã đọc được dòng chữ vàng.', spots: [] },
  { id: 'bia_chuan', name: 'Bia đá Trường chuẩn quốc gia', group: 'cong', cost: 45 * M, level: 9, joy: 0.2, at: 'cong', x: 392, base: 699, about: 'Phụ huynh nào tới nộp hồ sơ cũng dừng lại chụp một tấm với bia.', spots: [] },
  { id: 'giay_vom', name: 'Vòm hoa giấy', group: 'cong', cost: 12 * M, level: 1, joy: 0.25, at: 'cong', x: 508, base: 700, about: 'Hoa giấy rụng đầy vỉa hè. Bác bảo vệ quét xong lại đứng ngắm.', spots: [] },
  { id: 'cau_canh', name: 'Đôi chậu cau cảnh', group: 'cong', cost: 7 * M, level: 1, joy: 0.1, at: 'sanh', x: 192, base: 183, about: 'Hai chậu cao bằng nhau, bác lao công xoay chậu mỗi tuần cho cây khỏi lệch.', spots: [] },
  { id: 'bang_led', name: 'Bảng điện tử chạy chữ', group: 'cong', cost: 28 * M, level: 5, joy: 0.15, at: 'cong', x: 614, base: 700, about: 'Chữ đỏ chạy suốt ngày. Tối đến cả đoạn phố sáng lây.', spots: [] },
  { id: 'dong_ho_lon', name: 'Đồng hồ lớn trên mái', group: 'cong', cost: 32 * M, level: 6, joy: 0.15, at: 'mai', x: 74, base: -114, about: 'Từ ngày có đồng hồ, hết em nào nói được là "em tưởng còn sớm".', spots: [] },
  // --- Sân trường ---
  { id: 'tuong_danh_nhan', name: 'Tượng danh nhân', group: 'san', cost: 60 * M, level: 7, joy: 0.2, at: 'san', x: 130, base: 462, about: 'Trước kỳ thi nào chân tượng cũng có mấy bông hoa không rõ ai đặt.', spots: [{ x: 158, y: 472, pose: 'idle', facing: -1, task: 'xem_tuong' }] },
  { id: 'thu_vien_xanh', name: 'Thư viện xanh', group: 'san', cost: 22 * M, level: 3, joy: 0.4, at: 'san', x: 690, base: 654, about: 'Sách để ngoài trời, ai đọc thì lấy, đọc xong tự cất.', spots: [{ x: 640, y: 658, pose: 'read', facing: 1, task: 'doc_sach' }, { x: 684, y: 662, pose: 'sit_floor', facing: 1, task: 'doc_sach', still: 0 }, { x: 736, y: 659, pose: 'read', facing: -1, task: 'doc_sach' }] },
  { id: 'vuon_thuoc', name: 'Vườn thuốc nam', group: 'san', cost: 10 * M, level: 2, joy: 0.25, at: 'san', x: 800, base: 654, about: 'Tía tô, sả, lá lốt, ngải cứu. Cô y tế xin mấy lá suốt.', spots: [{ x: 758, y: 659, pose: 'sweep', facing: 1, task: 'tuoi_cay' }] },
  { id: 'ho_ca', name: 'Hòn non bộ, hồ cá chép', group: 'san', cost: 35 * M, level: 4, joy: 0.45, at: 'san', x: 704, base: 470, about: 'Mấy con cá nghe tiếng chân là ngoi lên. Chúng quen giờ ra chơi rồi.', spots: [{ x: 660, y: 480, pose: 'hold_up', facing: 1, task: 'cho_ca' }, { x: 750, y: 480, pose: 'squat', facing: -1, task: 'cho_ca', still: 0 }] },
  { id: 'gian_leo', name: 'Giàn hoa leo', group: 'san', cost: 20 * M, level: 3, joy: 0.35, at: 'san', x: 804, base: 466, about: 'Chỗ mát nhất sân. Hết tiết là có người ngồi.', spots: [{ x: 788, y: 470, pose: 'sit_chat', facing: 1, task: 'gian_hoa' }, { x: 820, y: 470, pose: 'sit_chat', facing: -1, task: 'gian_hoa' }] },
  { id: 'bon_lop_xe', name: 'Bồn hoa lốp xe', group: 'san', cost: 3 * M, level: 1, joy: 0.15, at: 'cong', x: 792, base: 702, about: 'Lốp xin ở tiệm sửa xe đầu ngõ, mỗi lớp nhận sơn một cái.', spots: [] },
  { id: 'bien_co', name: 'Thảm cỏ và biển nhắc', group: 'san', cost: 4 * M, level: 1, joy: 0.1, at: 'san', x: 336, base: 448, sort: 440, about: 'Biển ghi "Đừng giẫm lên em". Từ hôm cắm biển, cỏ mọc kín hẳn.', spots: [] },
  { id: 'goc_quet_voi', name: 'Quét vôi gốc cây', group: 'san', cost: 1.5 * M, level: 1, joy: 0.05, at: 'san', x: 268, base: 446, about: 'Vôi trắng chống sâu, lại dễ thấy khi trời nhá nhem.', spots: [] },
  // --- Sảnh và hành lang ---
  { id: 'bang_vang', name: 'Bảng vàng danh dự', group: 'sanh', cost: 30 * M, level: 4, joy: 0.25, at: 'sanh', x: 74, base: 88, about: 'Khung kính lau mỗi sáng. Em nào có tên cũng giả vờ đi ngang qua.', spots: [{ x: 74, y: 148, pose: 'back', facing: 1, task: 'ngam_bang' }] },
  { id: 'so_do_truong', name: 'Sơ đồ trường', group: 'sanh', cost: 5 * M, level: 1, joy: 0.1, at: 'sanh', x: 246, base: 84, about: 'Khách tới lần đầu khỏi phải hỏi đường.', spots: [{ x: 246, y: 150, pose: 'back', facing: 1, task: 'xem_so_do' }] },
  { id: 'tranh_tuong', name: 'Tranh tường', group: 'sanh', cost: 14 * M, level: 3, joy: 0.3, at: 'sanh', x: 192, base: 121, about: 'Câu lạc bộ mỹ thuật vẽ ròng rã hai tuần, sơn dính cả lên tóc.', spots: [] },
  { id: 'gio_hoa', name: 'Giỏ hoa treo lan can', group: 'sanh', cost: 9 * M, level: 2, joy: 0.25, at: 'lan_can', x: 0, base: 0, about: 'Mỗi lớp nhận tưới mấy giỏ trước cửa lớp mình.', spots: [] },
  { id: 'trong_dong', name: 'Phù điêu trống đồng', group: 'sanh', cost: 40 * M, level: 8, joy: 0.2, at: 'sanh', x: 160, base: 84, about: 'Thầy cô dạy Sử hay dẫn cả lớp xuống đếm chim Lạc.', spots: [] },
  { id: 'gia_o', name: 'Giá để ô và thảm chùi chân', group: 'sanh', cost: 3 * M, level: 1, joy: 0.1, at: 'sanh', x: 316, base: 180, about: 'Ngày mưa giá này kín ô, có hôm lấy nhầm cả của nhau.', spots: [] },
  { id: 'anh_truyen_thong', name: 'Góc ảnh truyền thống', group: 'sanh', cost: 11 * M, level: 2, joy: 0.15, at: 'sanh', x: 318, base: 84, about: 'Ảnh ngày khởi công, ảnh khóa đầu tiên. Khách hay đứng xem lâu nhất ở đây.', spots: [{ x: 312, y: 149, pose: 'back', facing: 1, task: 'ngam_bang' }] },
  // --- Thể thao, nhà xe, góc nghỉ ---
  { id: 'khau_hieu_the_thao', name: 'Khẩu hiệu thể thao', group: 'tien_ich', cost: 5 * M, level: 1, joy: 0.05, at: 'san', x: 62, base: 440, sort: 436, about: '"Khỏe để học tốt". Đội bóng đòi thêm chữ "và để đá hay".', spots: [] },
  { id: 'luoi_chan_bong', name: 'Lưới chắn bóng', group: 'tien_ich', cost: 13 * M, level: 2, joy: 0.15, at: 'san', x: 139, base: 504, sort: 500, folds: true, about: 'Từ ngày có lưới, bóng thôi bay sang vườn nhà bên cạnh.', spots: [] },
  { id: 'bang_lat_so', name: 'Bàn lật tỉ số', group: 'tien_ich', cost: 2 * M, level: 1, joy: 0.1, at: 'san', x: 284, base: 512, folds: true, about: 'Người lật số bao giờ cũng bị hai đội xúm vào cãi.', spots: [{ x: 284, y: 506, pose: 'hold_up', facing: -1, task: 'lat_so' }] },
  { id: 'voi_uong', name: 'Vòi nước uống ốp gạch', group: 'tien_ich', cost: 16 * M, level: 3, joy: 0.35, at: 'san', x: 818, base: 510, about: 'Nước lọc sạch, uống thẳng được. Hè đến là phải xếp hàng.', spots: [{ x: 794, y: 513, pose: 'snack', facing: 1, task: 'uong_nuoc' }] },
  { id: 'bien_khu_xe', name: 'Biển chia khu để xe', group: 'tien_ich', cost: 2 * M, level: 1, joy: 0.05, at: 'nha_xe', x: 192, base: 78, about: 'Khối nào để xe khu ấy, tan học khỏi phải đi tìm.', spots: [] },
  { id: 'den_quan_nuoc', name: 'Bàn ngoài trời, đèn dây', group: 'tien_ich', cost: 19 * M, level: 4, joy: 0.35, at: 'san', x: 806, base: 592, folds: true, about: 'Chập tối bật dây đèn lên, học sinh đợi bố mẹ hay ngồi đây.', spots: [{ x: 780, y: 594, pose: 'eat', facing: 1, task: 'quan_ngoai' }, { x: 832, y: 594, pose: 'eat', facing: -1, task: 'quan_ngoai' }] },
];
const BY_ID = new Map(SIGHTS.map((s) => [s.id, s]));
export const getSight = (id: SightId): SightDef => BY_ID.get(id) as SightDef;
/** Phí giữ gìn mỗi tháng, tính theo giá mua. */
export const SIGHT_UPKEEP = 0.012;
