import type { Academy } from './academy';
import type { ClassId, ISODate, RoomLevel, ScoredSubjectId, SubjectGroup, Gender } from './index';

// ---------------------------------------------------------------------------
// Giai đoạn IV (Cấp 16–20): mọi phần của Bản 5 nằm trong một ngăn riêng của trường
// ---------------------------------------------------------------------------

/** Chín lớp Chuyên theo môn, mở từ Cấp 16. */
export type ChuyenId = 'c_toan' | 'c_tin' | 'c_ly' | 'c_hoa' | 'c_sinh' | 'c_van' | 'c_su' | 'c_dia' | 'c_anh';

/** Một em Lớp Chuyên đang đuối, chờ Hiệu trưởng quyết định cuối học kỳ. */
export interface StrainCase { id: string; reasons: string[]; choice: 'kem' | 'chuyen' | null }
export interface ChuyenReport {
  on: ISODate;
  term: 1 | 2;
  /** Các em được đề nghị Học bổng Khuyến khích Học tập, xếp theo lớp. */
  scholars: string[];
  /** Đã duyệt chi hay chưa; `bo_qua` là học kỳ này không trao. */
  grant: 'cho' | 'da_trao' | 'bo_qua';
  cases: StrainCase[];
}
export interface ChuyenBoard {
  /** Áp lực 0–100 của từng em Lớp Chuyên. */
  strain: Record<string, number>;
  /** Em đang được kèm riêng và tư vấn, tới hết ngày nào. */
  coached: Record<string, ISODate>;
  report: ChuyenReport | null;
  /** Tổng tiền học bổng đã trao từ trước tới nay, và số suất. */
  granted: { amount: number; count: number };
}

/** Phân hiệu: giảm tải khối THPT, dồn các lớp Chuyên và lớp chọn, hay dành cho bậc THCS, Tiểu học. */
export type BranchAim = 'giam_tai' | 'mui_nhon' | 'lien_cap';
/** Năm hạng mục nâng được từ bậc 1 tới bậc 10. */
export type BranchWing = 'phong_hoc' | 'chuc_nang' | 'san_choi' | 'nha_an' | 'phong_gv';
export interface Branch {
  landId: string;
  openedOn: ISODate;
  aim: BranchAim;
  wings: Record<BranchWing, RoomLevel>;
  /** Số phòng học đã xây. */
  halls: number;
  /** Các lớp THPT đang học ở đây. */
  classes: ClassId[];
  /** Thầy cô chuyển sang dạy hẳn ở Phân hiệu. */
  teachers: string[];
  /** Số xe trung chuyển giữa hai cơ sở. */
  shuttles: number;
  /** Phong trào câu lạc bộ mang sang: 0 không, 1 mỗi tuần một buổi, 2 đủ như trường chính. */
  clubs: 0 | 1 | 2;
  /** Mức cân bằng với trường chính, 0–100, cập nhật mỗi tuần. */
  balance: number;
  /** Điểm chuẩn gần nhất: trường chính và Phân hiệu, thang 30. */
  cutoff: { year: number; main: number; own: number } | null;
  /** Lần gần nhất có chuyện so bì. */
  envy: ISODate | null;
}

export type OlympicTier = 'khu_vuc' | 'quoc_te';
/** Một suất trong đội tuyển của cả nước. */
export interface OlympicSeat {
  id: string;
  subject: ScoredSubjectId;
  tier: OlympicTier;
  /** Điểm Vòng 2, thang 40, và hạng trong cả nước. */
  score: number;
  rank: number;
  prep: number;
  medal?: string;
}
export interface OlympicSeason {
  /** Năm học của mùa thi. */
  year: number;
  held: boolean;
  /** Em dự Vòng 2 nhưng chưa lọt đội tuyển. */
  missed: { id: string; subject: ScoredSubjectId; score: number; rank: number }[];
  seats: OlympicSeat[];
}
/** Chuyên gia, Giáo sư Thỉnh giảng Đầu ngành mời theo đợt. */
export interface Expert {
  id: string;
  name: string;
  sex: Gender;
  title: string;
  subject: ScoredSubjectId;
  /** 0–100. */
  skill: number;
  from: ISODate;
  until: ISODate;
  fee: number;
  /** Cựu học sinh về giúp trường. */
  alumniId?: string;
}

export type IdentityId = 'han_lam' | 'hoi_nhap' | 'toan_dien';
export interface NameSpan { name: string; from: ISODate }

export type JuniorStage = 'thcs' | 'tieu_hoc';
export type JuniorGrade = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export interface JuniorStar { name: string; sex: Gender; subject: ScoredSubjectId | null; average: number }
/** Cả khối gom thành một dòng số liệu, không mô phỏng từng em. */
export interface JuniorBlock {
  grade: JuniorGrade;
  pupils: number;
  /** Nề nếp và chất lượng, 0–100. */
  order: number;
  quality: number;
  stars: JuniorStar[];
}
/** Giáo viên phụ trách khối. */
export interface JuniorTeacher { id: string; name: string; sex: Gender; skill: number; salary: number; grade: JuniorGrade; since: ISODate }
export interface JuniorRoute { id: string; name: string; seats: 16 | 29; /** Có phụ xe trông các em. */ minder: boolean }
export interface Juniors {
  opened: Partial<Record<JuniorStage, ISODate>>;
  site: 'chinh' | 'phan_hieu';
  blocks: JuniorBlock[];
  teachers: JuniorTeacher[];
  market: { month: string; list: JuniorTeacher[] };
  fee: 'thap' | 'vua' | 'cao';
  /** Bộ đồng phục riêng của từng bậc. */
  uniform: Record<JuniorStage, number>;
  lunch: { on: boolean; meal: 'tiet_kiem' | 'du_chat' | 'ngon'; checks: 0 | 1 | 2 };
  routes: JuniorRoute[];
  /** Tháng gần nhất mỗi khoản dịch vụ thu về, để xem trong bảng. */
  book: { month: string; fees: number; service: number; cost: number };
  /** Lần gần nhất có sự cố ăn trưa hoặc xe đưa đón. */
  incident: { on: ISODate; kind: 'an_trua' | 'xe'; count: number } | null;
  /** Lớp 9 tốt nghiệp hè này, chờ vào Lớp 10. */
  leavers: { year: number; pupils: number; quality: number; stars: JuniorStar[] } | null;
}

export interface Partner { id: string; since: ISODate }
export interface Exchange { partnerId: string; from: ISODate; until: ISODate; ids: string[] }
export interface AbroadEntry { id: string; name: string; year: number; country: string; school: string; share: number; reasons: string[]; /** Môn nổi trội nhất lúc ra trường. */ subject?: ScoredSubjectId; /** Năm trở về góp sức cho trường. */ back?: number }
export type HostId = 'cum_chuyen' | 'hoi_thao' | 'thi_thu';
export interface HostEvent { id: HostId; year: number; on: ISODate; done: boolean; score?: number }

/** Thầy cô trụ cột kèm người kế cận. */
export interface Mentoring { mentorId: string; mentorName: string; heirId: string; heirName: string; group: SubjectGroup; since: ISODate; days: number; done?: ISODate }
export interface SchoolBook { subject: ScoredSubjectId; authorId: string; author: string; startedOn: ISODate; days: number; quality: number; done?: ISODate }
export type StormId = 'chay_suat' | 'ep_hoc' | 'hoc_phi' | 'an_toan';
export interface StormEntry { id: StormId; on: ISODate; way: 'minh_bach' | 'che_giau'; /** Ngày chuyện giấu giếm vỡ lở. */ blown?: ISODate }
export interface JubileeEntry { age: number; year: number; venue: 'nha_hat' | 'san_truong'; guests: number; raised: number; relic: string }

export interface Summit {
  chuyen: ChuyenBoard;
  branch: Branch | null;
  /** Học viện Tinh Hoa, cơ sở riêng mở ở Cấp 20. */
  academy: Academy | null;
  olympic: OlympicSeason;
  experts: Expert[];
  /** Quỹ Tài trợ Nghiên cứu Học sinh. */
  labFund: number;
  names: NameSpan[];
  identity: { id: IdentityId; year: number } | null;
  juniors: Juniors;
  partners: Partner[];
  exchange: Exchange | null;
  /** Năm gần nhất đã mở Trại hè Khoa học – Ngoại ngữ. */
  camp: number;
  abroad: AbroadEntry[];
  /** Năm gần nhất mời chuyên viên tư vấn du học và năm học gần nhất mở Đêm nhạc Gây quỹ. */
  counsel: number;
  gala: number;
  hosts: HostEvent[];
  mentoring: Mentoring[];
  books: SchoolBook[];
  /** Nhà giáo Ưu tú của Trường: mã giáo viên → ngày trao. */
  honoured: Record<string, ISODate>;
  storms: StormEntry[];
  jubilees: JubileeEntry[];
  /** Cách làm Đại lễ đã chọn cho mốc sắp tới. */
  jubileePlan: 'lon' | 'nho' | null;
  /** Lần gần nhất có trường khác ngỏ lời với thầy cô. */
  poachedOn: ISODate | null;
  /** Ngày bắt đầu đợt Hạnh phúc cao liên tục, để xét Kiểm định cấp Quốc gia. */
  gladSince: ISODate | null;
  national: { status: 'chua' | 'hen' | 'dat' | 'truot'; on: ISODate | null };
}

/** Những việc một lựa chọn trong hộp thoại Giai đoạn IV làm thật. */
export type SummitAct =
  | 'kem_ca_nhom' | 'chuyen_ca_nhom'
  | 'minh_bach' | 'che_giau'
  | 'tin_moi_truong' | 'giu_danh_hieu' | 'dai_le_lon' | 'dai_le_nho';
