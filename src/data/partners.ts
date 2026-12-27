import type { HostId, ScoredSubjectId } from '../types';

const TR = 1_000_000;
export interface PartnerDef {
  id: string; name: string; country: string;
  /** Uy tín và số em có chứng chỉ ngoại ngữ khá trong hai khóa gần nhất mà trường bạn mong đợi. */
  fame: number; certs: number;
  /** Phí ký kết và phí giữ quan hệ mỗi năm. */
  fee: number; yearly: number;
  /** Môn các em tiến nhanh khi sang học trao đổi. */
  subjects: readonly ScoredSubjectId[];
}
export const PARTNERS: readonly PartnerDef[] = [
  { id: 'vientiane', name: 'Trường Trung học Hữu nghị Viêng Chăn', country: 'Lào', fame: 60, certs: 3, fee: 120 * TR, yearly: 30 * TR, subjects: ['su', 'dia'] },
  { id: 'chiang_mai', name: 'Trường Trung học Chiềng Mai', country: 'Thái Lan', fame: 64, certs: 4, fee: 160 * TR, yearly: 45 * TR, subjects: ['sinh', 'dia'] },
  { id: 'incheon', name: 'Trường Trung học Khoa học Incheon', country: 'Hàn Quốc', fame: 70, certs: 6, fee: 240 * TR, yearly: 70 * TR, subjects: ['tin', 'hoa'] },
  { id: 'sendai', name: 'Trường Trung học Sendai', country: 'Nhật Bản', fame: 72, certs: 7, fee: 260 * TR, yearly: 75 * TR, subjects: ['ly', 'sinh'] },
  { id: 'merlion', name: 'Trường Trung học Vịnh Sư Tử Biển', country: 'Singapore', fame: 76, certs: 9, fee: 320 * TR, yearly: 95 * TR, subjects: ['toan', 'tin'] },
  { id: 'lyon', name: 'Trường Trung học Lyon', country: 'Pháp', fame: 76, certs: 9, fee: 330 * TR, yearly: 95 * TR, subjects: ['van', 'su'] },
  { id: 'melbourne', name: 'Trường Trung học Bắc Melbourne', country: 'Úc', fame: 80, certs: 11, fee: 380 * TR, yearly: 110 * TR, subjects: ['hoa', 'sinh'] },
  { id: 'helsinki', name: 'Trường Trung học Helsinki', country: 'Phần Lan', fame: 84, certs: 13, fee: 420 * TR, yearly: 120 * TR, subjects: ['toan', 'ly'] },
];
export const getPartner = (id: string): PartnerDef | undefined => PARTNERS.find((p) => p.id === id);

/** Trường đại học nhận học sinh theo hồ sơ; `from` là điểm hồ sơ tối thiểu. */
export const ABROAD_SCHOOLS: readonly { country: string; school: string; from: number }[] = [
  { country: 'Thái Lan', school: 'Đại học Chiềng Mai', from: 50 }, { country: 'Lào', school: 'Đại học Quốc gia Lào', from: 50 }, { country: 'Hàn Quốc', school: 'Đại học Hàn Quốc', from: 55 }, { country: 'Nhật Bản', school: 'Đại học Tohoku', from: 58 },
  { country: 'Phần Lan', school: 'Đại học Helsinki', from: 62 }, { country: 'Pháp', school: 'Đại học Lyon', from: 62 }, { country: 'Úc', school: 'Đại học Melbourne', from: 66 }, { country: 'Singapore', school: 'Đại học Quốc gia Singapore', from: 74 },
  { country: 'Nhật Bản', school: 'Đại học Tokyo', from: 78 }, { country: 'Đức', school: 'Đại học Munich', from: 74 }, { country: 'Canada', school: 'Đại học Toronto', from: 72 }, { country: 'Anh', school: 'Đại học Manchester', from: 72 }, { country: 'Hoa Kỳ', school: 'Đại học Michigan', from: 84 },
];

export interface HostDef {
  id: HostId; name: string; note: string;
  /** Ngày tổ chức; Giải Cụm Chuyên theo đúng ngày thi của vùng. */
  day: string | null;
  /** Phải đăng ký trước bấy nhiêu ngày. */
  ahead: number;
  fee: number; fame: number; joy: number;
}
export const HOSTS: readonly HostDef[] = [
  { id: 'hoi_thao', name: 'Hội thảo Khoa học Trường Chuyên Liên tỉnh', note: 'Thầy cô vững Chuyên môn hơn', day: '11-28', ahead: 30, fee: 380 * TR, fame: 0.9, joy: 0.8 },
  { id: 'thi_thu', name: 'Kỳ thi Thử Quốc gia', note: 'Khối 12 thêm vững, thu lại một phần lệ phí', day: '03-15', ahead: 30, fee: 460 * TR, fame: 0.8, joy: 0.4 },
  { id: 'cum_chuyen', name: 'Giải Cụm Chuyên', note: 'Thêm 1 suất dự thi mỗi môn', day: null, ahead: 45, fee: 680 * TR, fame: 1.4, joy: 1.2 },
];
export const getHost = (id: HostId): HostDef => HOSTS.find((h) => h.id === id) ?? HOSTS[0]!;
