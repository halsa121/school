import type { AbroadEntry, Appearance, Gender, ISODate } from './index';

/** Tám khu của Học viện Tinh Hoa nâng cấp được, mỗi khu năm bậc. */
export type AcademyWing = 'lop' | 'ngon_ngu' | 'thu_vien' | 'tu_van' | 'hoa_nhac' | 'phong_tiec' | 'ho_boi' | 'san_vuon';
export type AcademyTrack = 'anh' | 'my' | 'quoc_te';
/** Bốn việc chia nhau mười phần thời lượng trong tuần. */
export type AcademyFocus = 'ngoai_ngu' | 'hoc_thuat' | 'ho_so' | 'nep_song';
/** Nhà các em làm ăn nghề gì. */
export type FamilyKind = 'tap_doan' | 'ngan_hang' | 'dia_oc' | 'khach_san' | 'kim_hoan' | 'van_tai' | 'duoc_pham' | 'thuc_pham' | 'det_may' | 'nha_vuon' | 'nghe_si' | 'dong_ho'
  | 'cong_nghe' | 'hang_khong' | 'nang_luong' | 'thuy_san' | 'ban_le' | 'o_to' | 'khoang_san' | 'the_thao' | 'my_pham' | 'do_uong' | 'noi_that' | 'in_an' | 'xay_dung' | 'tu_van' | 'suu_tam' | 'kieu_bao' | 'chan_nuoi' | 'nong_san';
export type AcademyCut = 'hoang_gia' | 'hoc_gia' | 'hai_quan';
export type AcademyDye = 'do_ruou' | 'xanh_rung' | 'xanh_dem' | 'tim_than';
/** Đồng phục riêng của Học viện: kiểu may và màu chủ đạo. */
export interface AcademyUniform { cut: AcademyCut; dye: AcademyDye }
export type AcademyWear = 'chinh' | 'he' | 'dong' | 'the_thao';

export interface Heir {
  id: string; name: string; sex: Gender; family: FamilyKind; grade: 10 | 11 | 12; room: number; look: Appearance;
  /** Chứng chỉ ngoại ngữ thang 9; ba chỉ số còn lại thang 100. */
  english: number; academic: number; portfolio: number; conduct: number; mood: number;
  /** Nước em muốn tới học. */
  dream: string;
  /** Kiểu xe và màu xe nhà em. */
  car: number;
}
/** Hồ sơ xin vào Khối 10, đợi Hiệu trưởng xem. */
export interface HeirFile extends Omit<Heir, 'room'> { /** Khoản gia đình hứa tài trợ nếu con được nhận. */ gift: number; pick: 'cho' | 'nhan' | 'tu_choi' }
export type MentorField = 'ngon_ngu' | 'hoc_thuat' | 'ho_so';
export interface ForeignMentor { id: string; name: string; sex: Gender; country: string; field: MentorField; skill: number; salary: number; since: ISODate | '' }
export interface AcademyReport { year: number; total: number; top: number; good: number; home: number }
export interface Academy {
  openedOn: ISODate;
  track: AcademyTrack;
  wings: Record<AcademyWing, number>;
  /** Số lớp mỗi khối, mỗi lớp 12 em. */
  streams: 1 | 2 | 3;
  pupils: Heir[];
  files: HeirFile[];
  staff: ForeignMentor[];
  market: { month: string; list: ForeignMentor[] };
  fee: 'vua' | 'cao' | 'rat_cao';
  focus: Record<AcademyFocus, number>;
  /** Phần trăm học phí góp vào Quỹ Học bổng của trường chính. */
  share: 0 | 5 | 10;
  uniform: AcademyUniform;
  /** Kỷ cương, phụ huynh hài lòng và mức so bì của trường chính, thang 100. */
  order: number; favour: number; envy: number;
  book: { month: string; fees: number; cost: number };
  reports: AcademyReport[];
  /** Các em đã đi du học, mới nhất đứng đầu. */
  grads: AbroadEntry[];
  /** Ngày gần nhất có chuyện, và năm gần nhất đã đón khóa mới. */
  storyOn: ISODate | null; intake: number;
}
/** Những gì một lựa chọn làm thật ở Học viện; `em` là riêng em trong cuộc. */
export interface AcademyShift { order?: number; favour?: number; envy?: number; mood?: number; /** Người đứng đầu một ban xin nghỉ. */ mentorLeaves?: true; em?: { conduct?: number; mood?: number; academic?: number; portfolio?: number; english?: number } }
