import type { ComboId, ScoredSubjectId, StreamId } from '../types';

/** Lớp mũi nhọn, KHKT và chứng chỉ cùng mở từ cấp này. */
export const ELITE_LEVEL = 13;

export interface StreamDef { id: StreamId; name: string; subjects: readonly ScoredSubjectId[]; combo: ComboId }
export const STREAMS: readonly StreamDef[] = [
  { id: 'toan_tin', name: 'Toán – Tin', subjects: ['toan', 'tin'], combo: 'sang_tao' },
  { id: 'ngoai_ngu', name: 'Ngoại ngữ', subjects: ['anh'], combo: 'xa_hoi' },
  { id: 'tu_nhien', name: 'Khoa học Tự nhiên', subjects: ['ly', 'hoa', 'sinh'], combo: 'tu_nhien' },
  { id: 'xa_hoi', name: 'Văn – Xã hội', subjects: ['van', 'su', 'dia'], combo: 'xa_hoi' },
];
export const isStream = (id: unknown): id is StreamId => STREAMS.some((s) => s.id === id);
export function getStream(id: StreamId): StreamDef {
  const found = STREAMS.find((s) => s.id === id);
  if (!found) throw new Error(`Không có lớp mũi nhọn ${id}`);
  return found;
}

export interface Topic { id: string; name: string; subjects: readonly ScoredSubjectId[] }
/** Đề tài học sinh hay làm; mỗi năm học hiện vài đề tài để chọn. */
export const TOPICS: readonly Topic[] = [
  { id: 'loc_nuoc', name: 'Bộ lọc nước lũ bằng than vỏ dừa cho hộ gia đình', subjects: ['hoa', 'sinh'] },
  { id: 'canh_bao_ngap', name: 'Thiết bị báo ngập đầu ngõ gửi tin về điện thoại', subjects: ['tin', 'ly'] },
  { id: 'gay_mat', name: 'Gậy dò đường rung nhẹ cho người khiếm thị', subjects: ['ly', 'tin'] },
  { id: 'ngon_ngu_ky_hieu', name: 'Phần mềm nhận diện ngôn ngữ ký hiệu tiếng Việt', subjects: ['tin', 'toan'] },
  { id: 'men_vi_sinh', name: 'Men vi sinh xử lý rơm rạ thay cho đốt đồng', subjects: ['sinh', 'hoa'] },
  { id: 'phan_loai_rac', name: 'Thùng rác tự phân loại trong sân trường', subjects: ['tin', 'cong_nghe'] },
  { id: 'dem_xe', name: 'Đèn giao thông tự đổi nhịp theo số xe chờ', subjects: ['tin', 'toan'] },
  { id: 'nhua_sinh_hoc', name: 'Màng bọc thực phẩm từ tinh bột sắn', subjects: ['hoa', 'cong_nghe'] },
  { id: 'nha_mang', name: 'Nhà màng trồng rau tự tưới bằng điện mặt trời', subjects: ['cong_nghe', 'sinh'] },
  { id: 'xe_lan', name: 'Xe lăn leo bậc thềm ghép từ phụ tùng xe đạp', subjects: ['ly', 'cong_nghe'] },
  { id: 'lang_nghe', name: 'Bản đồ số lưu giữ làng nghề quanh trường', subjects: ['dia', 'su'] },
  { id: 'ap_luc_hoc', name: 'Khảo sát áp lực thi cử và bộ thẻ trò chuyện cho lớp học', subjects: ['van', 'toan'] },
];
export const getTopic = (id: string): Topic | undefined => TOPICS.find((t) => t.id === id);
/** Mùa KHKT: chốt đề tài trước ngày này, thi vòng Tỉnh tháng 1, vòng Quốc gia tháng 3. */
export const RESEARCH = { open: '09-05', close: '12-20', province: '01-20', nation: '03-22', max: 2, team: 2 } as const;
export const PROVINCE_FAIR = 'Cuộc thi Khoa học Kỹ thuật cấp Tỉnh', NATION_FAIR = 'Cuộc thi Khoa học Kỹ thuật cấp Quốc gia';

/** Hai kỳ thi Chứng chỉ Ngoại ngữ mỗi năm học. */
export const CERT_DATES: readonly string[] = ['11-21', '04-24'];
/** Quy đổi bậc chứng chỉ sang điểm môn Ngoại ngữ khi xét tuyển. */
export const CERT_MARKS: readonly (readonly [number, number])[] = [[7, 10], [6.5, 9.5], [6, 9], [5.5, 8.5]];
export const certMark = (band: number | undefined): number => CERT_MARKS.find(([from]) => (band ?? 0) >= from)?.[1] ?? 0;
export const bandText = (band: number): string => band.toFixed(1).replace('.', ',');

/** Điểm khuyến khích xét tuyển kết hợp theo hạng giải, thang 30. */
export const PRIZE_POINTS = [1.5, 1, 0.75, 0.5] as const;
export const BONUS_MAX = 2.5;
