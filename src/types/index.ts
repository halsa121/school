import type { ChoiceNeed, DayMoment, LifeEffect, Maternity, SchoolLife, Slump, SummerHelp, Verdict } from './schoolLife';
export type * from './schoolLife';
import type { ChuyenId, Summit, SummitAct } from './summit';
import type { SightId } from '../data/sights';
import type { AdultHairColor } from '../data/looksAdult';
import type { TripId } from '../data/dayOff';
import type { LogoId } from '../data/logos';
import type { PaletteName } from '../config/gameConfig';

// ---------------------------------------------------------------------------
// Kiểu cơ bản
// ---------------------------------------------------------------------------

/** Ngày dạng `YYYY-MM-DD`. */
export type ISODate = string;
export type Gender = 'nam' | 'nu';
export type Grade = 10 | 11 | 12;
/** `10A1` … `12A15`. */
export type ClassId = `${Grade}A${number}`;

export type TeacherStatKey = 'chuyenMon' | 'truyenCamHung' | 'kyLuat' | 'doBen' | 'haiLong';
export type TeacherStats = Record<TeacherStatKey, number>;
/** Nhóm chuyên môn của giáo viên; một người dạy được mọi môn trong nhóm. */
export type SubjectGroup = 'toan' | 'khtn' | 'van' | 'khxh' | 'ngoai_ngu' | 'tin_cn' | 'the_chat';
/** Môn tính điểm 0,0–10,0. */
export type ScoredSubjectId = 'toan' | 'van' | 'anh' | 'ly' | 'hoa' | 'sinh' | 'su' | 'dia' | 'ktpl' | 'tin' | 'cong_nghe';
/** Môn đánh giá Đạt / Chưa đạt. */
export type PassSubjectId = 'the_chat' | 'quoc_phong' | 'trai_nghiem';
/** `sinh_hoat`: tiết Sinh hoạt lớp cuối tuần với chủ nhiệm, không xếp trong thời khóa biểu. */
export type LessonId = SubjectId | 'sinh_hoat';
export type SubjectId = ScoredSubjectId | PassSubjectId;

// ---------------------------------------------------------------------------
// Điểm số, học bạ, tiềm năng
// ---------------------------------------------------------------------------

export type MarkKind = 'mieng' | 'p15' | 'p45' | 'cuoi_ky';
/** Bốn đầu điểm của một môn trong học kỳ: miệng, 15 phút, 45 phút, cuối kỳ. */
export type SubjectMarks = [number | null, number | null, number | null, number | null];
export interface SemesterBook {
  /** Theo thứ tự `SCORED_SUBJECTS`. */
  marks: SubjectMarks[];
  /** Theo thứ tự `PASS_SUBJECTS`; `null` = chưa đánh giá. */
  passed: (boolean | null)[];
}
export type AcademicRank = 'gioi' | 'kha' | 'trung_binh' | 'yeu';
export type Conduct = 'tot' | 'kha' | 'trung_binh' | 'yeu';
export type PotentialTier = 1 | 2 | 3 | 4 | 5;
export type PotentialLean = 'tu_nhien' | 'xa_hoi' | 'sang_tao' | 'toan_dien';
export interface Potential {
  tier: PotentialTier;
  lean: PotentialLean;
}
export interface Award {
  date: ISODate;
  /** Ví dụ: "Giải Nhì môn Toán, kỳ thi Học sinh Giỏi thành phố Huế". */
  title: string;
}
/** Trang học bạ của một năm, chốt cứng khi bế giảng. */
export interface YearRecord {
  grade: Grade;
  classId: ClassId;
  /** Năm bắt đầu năm học. */
  year: number;
  homeroom: string;
  books: [SemesterBook, SemesterBook];
  average: number;
  rank: AcademicRank;
  conduct: Conduct;
  /** Danh hiệu, rỗng nếu không có. */
  title: string;
  awards: string[];
  absences: number;
  comment: string;
  /** Kết luận cuối năm; học bạ chốt từ bản cũ không có. */
  verdict?: Verdict;
  /** Đã qua kỳ thi lại hoặc rèn luyện hè thế nào. */
  summer?: { help: SummerHelp; passed: boolean };
  /** Khối 12 xin học lại thêm một năm. */
  again?: true;
}

// ---------------------------------------------------------------------------
// Ngoại hình & sprite
// ---------------------------------------------------------------------------

import type { Accessory, DailyOutfit, Fringe, HairStyle, AnyHair } from '../data/looks';
export type { Accessory, Fringe, HairStyle };
export type HairColor = 'den' | 'nau_dam' | 'nau_sang' | 'xanh_than' | 'do_ruou' | 'xanh_reu' | AdultHairColor;
export type SkinTone = 'sang' | 'vang' | 'ngam';
/** Đồng phục học sinh hoặc trang phục giáo viên. */
export type Outfit = DailyOutfit | 'gv_so_mi' | 'gv_ao_dai' | 'gv_vest' | 'gv_the_thao';
export type FaceExpression = 'binh_thuong' | 'vui' | 'met' | 'buon' | 'gian';
export type AnimationName = 'idle' | 'walk' | 'sit_study' | 'slouch_tired' | 'celebrate';
export type SpriteLayer =
  | 'body_base'
  | 'outfit'
  | 'face_expr'
  | 'hair_back'
  | 'hair_front'
  | 'accessory';

export interface Appearance {
  gender: Gender;
  hairStyle: AnyHair;
  fringe: Fringe;
  hairColor: HairColor;
  skin: SkinTone;
  outfit: Outfit;
  /** Màu chủ đạo của áo giáo viên; đồng phục học sinh dùng cho quần / váy. */
  outfitColor: PaletteName;
  accessories: Accessory[];
  /** Bộ đồng phục trường đang khoác lên người. Chỉ gắn vào lúc vẽ, không nằm trong bản lưu. */
  uniform?: UniformConfig;
  /** Đồng phục riêng của Học viện Tinh Hoa. Chỉ gắn vào lúc vẽ. */
  academy?: import('./academy').AcademyUniform;
  /** Cặp sách cố định của em học sinh và đang đeo hay đã cất. Chỉ gắn vào lúc vẽ. */
  bag?: { code: number; worn: boolean };
  /** Mũ nón, thẻ, khẩu trang của nhân viên. Chỉ gắn vào lúc vẽ. */
  gear?: readonly StaffGear[];
  /** Cao thêm (hoặc thấp đi) mấy điểm ảnh so với học sinh lớp 12. Chỉ gắn vào lúc vẽ. */
  rise?: number;
}
export type StaffGear = 'mu_ke_pi' | 'mu_luoi_trai' | 'luoi_trum_toc' | 'mu_y_ta' | 'non_la' | 'khau_trang' | 'the_ten' | 'gang_vang' | 'gang_trong' | 'ung' | 'kinh_lao' | 'coi' | 'mu_cu_nhan' | 'khan_dong' | 'kinh_ram' | 'kinh_tron' | 'bang_xung_kich' | 'mu_vai';

export type EmoteKind = 'cham_than' | 'not_nhac' | 'ngu' | 'buc' | 'tim' | 'hoi';

// ---------------------------------------------------------------------------
// Cá tính
// ---------------------------------------------------------------------------

export type TraitTone = 'tot' | 'xau' | 'trung_tinh';

/** Tác động định lượng; tooltip được sinh từ chính dữ liệu này nên không thể lệch logic. */
export type LearnField = PotentialLean | 'the_chat';
export type TraitEffect =
  /** Nhân tốc độ tiến bộ ở một nhóm môn. */
  | { kind: 'learn'; field: LearnField; percent: number }
  /** Cộng / trừ điểm một loại bài kiểm tra. */
  | { kind: 'test'; when: MarkKind | 'tat_ca'; value: number }
  /** Cộng / trừ điểm rèn luyện của chính em mỗi ngày học. */
  | { kind: 'conductDaily'; value: number }
  /** Tác động mỗi ngày lên điểm rèn luyện của bạn cùng lớp. */
  | { kind: 'mateConduct'; value: number }
  /** Nhân tốc độ tiến bộ của bạn cùng lớp. */
  | { kind: 'mateLearn'; percent: number }
  /** Góp vào Hạnh phúc của trường. */
  | { kind: 'joy'; value: number }
  /** Nhân khả năng nghỉ ốm hoặc vắng mặt. */
  | { kind: 'absence'; percent: number }
  /** Khả năng ngủ gật, đi muộn mỗi ngày. */
  | { kind: 'slip'; what: 'ngu_gat' | 'di_muon'; percent: number }
  /** Nhân tốc độ tiến bộ những ngày nóng gắt hoặc rét đậm. */
  | { kind: 'weather'; percent: number }
  /** Nhân hiệu quả của nút Trò chuyện, động viên. */
  | { kind: 'encouragePower'; percent: number }
  /** Nhân số ngày xuống tinh thần khi bị nhắc nhở. */
  | { kind: 'remindPenalty'; percent: number }
  /** Thiện cảm khởi điểm với bạn cùng lớp. */
  | { kind: 'friendship'; value: number }
  /** Giáo viên: nhân hiệu quả giảng dạy. */
  | { kind: 'teachingPower'; percent: number }
  /** Giáo viên: cộng điểm rèn luyện mỗi ngày cho các lớp phụ trách. */
  | { kind: 'classConduct'; value: number }
  /** Giáo viên: góp vào Hạnh phúc của trường. */
  | { kind: 'classJoy'; value: number }
  /** Giáo viên: chỉ số của chính giáo viên đổi mỗi ngày học. */
  | { kind: 'teacherDaily'; stat: TeacherStatKey; value: number }
  /** Giáo viên: nhân mức hao Độ bền mỗi tiết. */
  | { kind: 'staminaCost'; percent: number }
  /** Nhân tốc độ tiến bộ ở đúng một môn. */
  | { kind: 'learnSubject'; subject: ScoredSubjectId; percent: number }
  /** Học lệch: cộng trần sức học hai môn sở trường, trừ các môn còn lại. */
  | { kind: 'lopsided'; strong: number; weak: number }
  /** Vững tâm lý ở bài 45 phút, cuối kỳ và Học sinh Giỏi. */
  | { kind: 'steady'; value: number }
  /** Góp Hạnh phúc khi trường có căn tin, trừ khi chưa có. */
  | { kind: 'canteen'; value: number }
  /** Nhân thành quả lớp ở các ngày hội. */
  | { kind: 'festival'; percent: number }
  /** Giáo viên: chấm điểm miệng, 15 phút chặt hay rộng tay. */
  | { kind: 'marks'; value: number }
  /** Giáo viên: ôn đội tuyển Học sinh Giỏi. */
  | { kind: 'contest'; value: number }
  /** Giáo viên: coi trọng lương hơn người khác. */
  | { kind: 'pay'; percent: number };

export interface Trait {
  id: string;
  name: string;
  tone: TraitTone;
  description: string;
  /** Lệch điểm rèn luyện hoặc chỉ số giáo viên khi sinh hồ sơ. */
  initial: Partial<Record<'renLuyen' | TeacherStatKey, number>>;
  effects: TraitEffect[];
  /** Có năng khiếu nổi bật, dễ thành đạt về sau. */
  talent?: boolean;
  /** Các cá tính không thể xuất hiện cùng nhau. */
  excludes?: string[];
  mottos: string[];
}

// ---------------------------------------------------------------------------
// Học sinh & Giáo viên
// ---------------------------------------------------------------------------

export type FamilyBackgroundId = 'tri_thuc' | 'kinh_doanh' | 'binh_di' | 'vuot_kho' | 'tu_lap';

export interface FamilyBackground {
  id: FamilyBackgroundId;
  label: string;
  details: string[];
  /** Hoàn cảnh của em xa nhà, đang ở trọ hoặc Ký túc xá. */
  away: string[];
  tuitionRange: { min: number; max: number };
  weight: number;
}

export interface ProfileNote {
  date: ISODate;
  text: string;
  tone: TraitTone;
}

export interface Friendship {
  studentId: string;
  /** Thiện cảm 0–100. */
  affinity: number;
}

/** Chỗ ở của học sinh xa nhà. `priority`: giường Ký túc xá suất ưu tiên, đóng nửa phí. */
export interface Lodging {
  kind: 'o_tro' | 'ky_tuc'; since: ISODate; priority?: true;
  /** Ở khu Ký túc xá ngoài trường: khu nào, phòng nào, được giảm hay miễn phí nội trú. */
  site?: string; room?: string; aid?: DormAid;
}
export type DormAid = 'giam' | 'mien';
export type LandKind = 'gan' | 'xa';
export type DormRank = 'pho_thong' | 'kha' | 'tieu_chuan' | 'cao_cap' | 'dac_biet';
export type HallId = 'nha_an' | 'phoi_do' | 'tu_hoc' | 'sinh_hoat' | 'giat_ui' | 'tap_hoa' | 'truc' | 'san';
export interface DormRoom { id: string; /** Tầng 2 trở lên. */ floor: number; slot: number; rank: DormRank }
/** Khu Ký túc xá dựng trên một mảnh đất đã mua. */
export interface DormSite {
  openedOn: ISODate;
  rooms: DormRoom[];
  /** Bậc Phòng tắm chung của từng tầng. */
  baths: Record<number, number>;
  halls: Partial<Record<HallId, number>>;
}
export interface Land { id: string; kind: LandKind; ward: number; name: string; price: number; boughtOn: ISODate; dorm?: DormSite }
export interface SchoolBus { id: string; seats: 29 | 45; boughtOn: ISODate }
/** Quỹ đất, các khu Ký túc xá và đội xe buýt. */
export interface Campus {
  lands: Land[];
  buses: SchoolBus[];
  /** Mức hỗ trợ phí cho em có hoàn cảnh khó khăn. */
  aid: 'du' | DormAid;
  /** Điểm Truyền miệng đã nhận nhờ hỗ trợ phí trong năm học này. */
  thanks: number;
  /** Đêm gần nhất có chuyện đáng kể trong khu. */
  log: { date: ISODate; site: string; text: string; tone: 'tot' | 'xau' | 'trung_tinh' }[];
}

/** Dấu hiệu năng khiếu gom được và mức đã lộ: 0 chưa bộc lộ, 1 có dấu hiệu, 2 lộ rõ. */
export interface Insight {
  points: number;
  stage: 0 | 1 | 2;
  on?: ISODate;
  /** Môn phụ trợ, chốt lúc lộ rõ. */
  side?: ScoredSubjectId;
}

/** Tính cách nền của học sinh: gần như không đổi, làm gốc để chọn cá tính. */
export interface Nature {
  open: 'noi' | 'can_bang' | 'ngoai';
  order: 'chin_chu' | 'binh_thuong' | 'phong_khoang';
}

export interface Student {
  kind: 'student';
  id: string;
  code: string;
  fullName: string;
  gender: Gender;
  /** Mã dân tộc trong `data/ethnicities.ts`. */
  ethnicity: string;
  birthDate: ISODate;
  hometown: string;
  classId: ClassId | null;
  /** Năm nhập học, dùng để tính khóa. */
  cohort: number;
  /** Sức học thật từng môn (0–10) theo thứ tự `SCORED_SUBJECTS`. Không hiện lên giao diện; điểm kiểm tra dao động quanh số này. */
  mastery: number[];
  potential: Potential;
  /** Tiềm năng đã lộ tới đâu qua bài làm, thầy cô và môi trường học. */
  insight: Insight;
  /** Điểm rèn luyện 0–100, chỉ dùng để xếp loại Hạnh kiểm. */
  conduct: number;
  /** Sổ điểm năm học hiện tại: [Học kỳ I, Học kỳ II]. */
  books: [SemesterBook, SemesterBook];
  absences: number;
  /** Điểm trung bình lớp 9 trong hồ sơ nộp vào. */
  entryAverage: number;
  /** Các trang học bạ đã chốt. */
  records: YearRecord[];
  awards: Award[];
  /** Tinh thần học tập tạm thời: 1 = hăng hái, -1 = chán nản, tới hết ngày `until`. */
  drive: { value: 1 | -1; until: ISODate } | null;
  nature: Nature;
  traits: string[];
  /** Lần gần nhất cá tính của em thay đổi. */
  traitsOn?: ISODate;
  family: { backgroundId: FamilyBackgroundId; detail: string };
  monthlyTuition: number;
  motto: string;
  appearance: Appearance;
  friends: Friendship[];
  /** Độ quý mến thầy cô chủ nhiệm, 0–100. */
  fondness: number;
  notes: ProfileNote[];
  pinned: boolean;
  lastEncouragedOn: ISODate | null;
  lastRemindedOn: ISODate | null;
  /** Thủ khoa đầu vào của khóa. */
  topEntry?: true;
  /** Học hết Lớp 9 ở bậc THCS của trường; `sao` là học sinh tiêu biểu của khóa. */
  feeder?: 'thuong' | 'sao';
  /** Học bổng Cựu học sinh còn hiệu lực tới ngày này. */
  aidUntil?: ISODate;
  /** Các lần thi Chứng chỉ Ngoại ngữ. */
  certs?: { on: ISODate; band: number }[];
  direct?: DirectLetter;
  /** Các đợt thi thử lớp 12: điểm từng môn. */
  mocks?: { on: ISODate; marks: number[] }[];
  /** Ba nguyện vọng đại học, chỉ có ở lớp 12. */
  wishes?: Wishes;
  /** Ngày vào Đoàn. */
  unionSince?: ISODate;
  /** Các lần bị kỷ luật ghi vào Học bạ. */
  discipline?: { on: ISODate; text: string }[];
  /** Đang bị đình chỉ, đi học lại từ ngày này. */
  suspendedUntil?: ISODate;
  /** Xin nghỉ ở nhà, đi học lại từ ngày này. */
  restUntil?: ISODate;
  /** Đang nhuộm tóc. */
  dyed?: boolean;
  /** Nhà xa: ở trọ quanh trường hoặc Ký túc xá. Nhà gần thì không có mục này. */
  lodging?: Lodging;
  /** Môn giỏi nhất: học vào nhanh hơn, điểm tối đa cũng cao hơn. */
  best?: SubjectId;
  /** Đang trong quãng sa sút. */
  slump?: Slump;
  /** Số lần được nâng điểm vớt qua môn: lên lớp nhưng hổng kiến thức. */
  lifted?: number;
}

/** Một nguyện vọng: mã trường và mã ngành trong `data/universities.ts`. */
export interface Wish { school: string; major: string }
export interface Wishes {
  picks: [Wish, Wish, Wish];
  /** Lời khuyên của Hiệu trưởng, mỗi em một lần. */
  advised: 'giu_mo' | 'vua_suc' | null;
}

export interface Teacher {
  kind: 'teacher';
  id: string;
  code: string;
  fullName: string;
  gender: Gender;
  /** Mã dân tộc trong `data/ethnicities.ts`. */
  ethnicity: string;
  birthDate: ISODate;
  hometown: string;
  subjectGroup: SubjectGroup;
  stats: TeacherStats;
  traits: string[];
  monthlySalary: number;
  motto: string;
  appearance: Appearance;
  assignedClasses: ClassId[];
  homeroomClass: ClassId | null;
  notes: ProfileNote[];
  lastRaiseOn: ISODate | null;
  lastBonusOn: ISODate | null;
  contract: Contract;
  /** Ngày về trường. */
  joinedOn: ISODate;
  /** Đã báo xin nghỉ: ngày rời trường và lý do. */
  leaving: { on: ISODate; reason: LeaveReason } | null;
  /** Số ngày học liền Hài lòng dưới mức chịu đựng. */
  unhappyDays: number;
  /** Đang tạm đình chỉ: hết hạn ngày nào, nhận lại những lớp nào. */
  suspended: { until: ISODate; classes: ClassId[]; homeroom: ClassId | null; ill?: true; baby?: true } | null;
  /** Nghỉ thai sản, từ lúc báo trước tới hết sáu tháng đầu nuôi con nhỏ. */
  maternity?: Maternity;
  /** Lần nghỉ thai sản gần nhất bắt đầu ngày nào. */
  lastBaby?: ISODate;
  /** Được trường thông cảm lúc khó khăn nên gần như không nghĩ tới chuyện rời đi. */
  loyal?: true;
  /** Mùa hè gần nhất đi tập huấn. */
  trainedIn?: number;
  /** Cựu học sinh của trường: khóa tốt nghiệp năm nào. */
  alumniYear?: number;
}

/** Cơ hữu; hợp đồng một học kỳ, một năm học; thỉnh giảng trả theo tiết. */
export type ContractKind = 'co_huu' | 'hoc_ky' | 'nam_hoc' | 'thinh_giang';
export interface Contract {
  kind: ContractKind;
  /** Ngày hết hạn; cơ hữu thì không có. */
  until: ISODate | null;
  /** Dạy thay cho ai; người ấy trở lại thì hợp đồng tự kết thúc. */
  coverFor?: string;
}
export type LeaveReason = 'bat_man' | 'ca_nhan' | 'truong_khac';

export type WorkerRole = 'bao_ve' | 'lao_cong' | 'can_tin' | 'thu_thu' | 'y_te' | 'bep_ktx' | 'tap_hoa_ktx';
export type WorkerAttitude = 'nhiet_tinh' | 'tan_tuy' | 'can_than' | 'vui_ve' | 'kho_tinh' | 'lo_la';
/** Nhân viên trường học. */
export interface Worker {
  id: string;
  fullName: string;
  gender: Gender;
  birthDate: ISODate;
  ethnicity: string;
  hometown: string;
  role: WorkerRole;
  /** Tay nghề, 0–100. */
  skill: number;
  attitude: WorkerAttitude;
  monthlySalary: number;
  joinedOn: ISODate;
}
/** Người thầy, người cô đã nghỉ hưu, để trường ghi nhớ. */
export interface Retiree { teacherId: string; fullName: string; gender: Gender; subjectGroup: SubjectGroup; date: ISODate; years: number }

export type Person = Student | Teacher;

// ---------------------------------------------------------------------------
// Phòng
// ---------------------------------------------------------------------------

export type RoomTypeId =
  | 'phong_hoc'
  | 'phong_giao_vien'
  | 'nha_ve_sinh'
  | 'can_tin'
  | 'san_the_duc'
  | 'thu_vien'
  | 'phong_y_te'
  | 'lab_tin'
  | 'lab_ly_hoa_sinh'
  | 'phong_nghe_thuat'
  | 'phong_ngoai_ngu'
  | 'ky_tuc_xa'
  | 'hoi_truong'
  | 'phong_nghien_cuu'
  | 'nha_hat'
  | 'nha_khach'
  | 'lan_xe'
  | 'lan_xe_gv'
  | 'phong_hieu_truong'
  | 'phong_doan'
  | 'phong_giao_vu'
  | 'phong_quoc_phong'
  | 'phong_phat_thanh'
  | 'phong_tam_ly'
  | 'phong_doi_tuyen'
  | 'xuong_cong_nghe'
  | 'vuon_sinh_hoc'
  | 'phong_truyen_thong'
  | 'nha_the_chat'
  | 'cong_phu'
  | 'phong_clb';
/** Cổng phụ chỉ mở lúc đông người qua lại, hoặc mở suốt ngày học. */
export type GateMode = 'cao_diem' | 'suot_ngay';
/** L: ô rộng, S: ô hẹp, SAN: khoảng sân ngoài trời. */
export type SlotSize = 'L' | 'S';
export type RoomLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export interface RoomLevelDef {
  level: RoomLevel;
  name: string;
  /** Bậc 1 là giá xây, các bậc sau là giá nâng cấp. */
  cost: number;
  monthlyMaintenance: number;
  /** Cấp trường tối thiểu để có được bậc này. */
  requiredSchoolLevel: number;
  capacity: number;
  effect: string;
}

export interface RoomDef {
  id: RoomTypeId;
  name: string;
  /** Chữ ngắn trên biển phòng (vẽ bằng font pixel). */
  sign: string;
  /** Cỡ ô cần để xây; `null` = nằm ngoài sân. */
  size: SlotSize | null;
  description: string;
  /** Phòng chức năng được tính vào điều kiện nâng cấp trường. */
  functional: boolean;
  /** Chỉ được đặt ở Tầng 1. */
  groundFloorOnly: boolean;
  levels: readonly RoomLevelDef[];
}

export interface Room {
  id: string;
  type: RoomTypeId;
  level: RoomLevel;
  /** Mã ô trong tòa nhà (xem SLOTS), `san` = khoảng sân ngoài trời. */
  slot: string;
  classId: ClassId | null;
  builtOn: ISODate;
  /** Câu lạc bộ đang dùng phòng này; chỉ có ở Phòng câu lạc bộ. */
  club?: SocietyId;
}

// ---------------------------------------------------------------------------
// 20 cấp bậc trường
// ---------------------------------------------------------------------------

export type LevelCondition =
  | { metric: 'fund'; min: number }
  | { metric: 'reputation'; min: number }
  | { metric: 'happiness'; min: number }
  | { metric: 'achievement'; min: number }
  | { metric: 'schoolDays'; min: number }
  | { metric: 'semestersCompleted'; min: number }
  | { metric: 'academicYearsCompleted'; min: number }
  | { metric: 'promotionRate'; min: number }
  | { metric: 'roomBuilt'; room: RoomTypeId }
  | { metric: 'roomsAtLevel'; rooms: RoomTypeId[]; level: RoomLevel }
  | { metric: 'functionalRoomsAtLevel'; min: number; level: RoomLevel }
  | { metric: 'distinctRoomTypes'; min: number }
  | { metric: 'allFunctionalRoomsBuilt' }
  | { metric: 'activeGrades'; min: number }
  | { metric: 'studentCount'; min: number }
  | { metric: 'teacherCount'; min: number }
  | { metric: 'expertTeachers'; min: number; expertise: number }
  | { metric: 'resolvedEvents'; min: number }
  | { metric: 'graduatedCohorts'; min: number }
  | { metric: 'cohortsWithPassRate'; min: number; passRate: number }
  | { metric: 'latestPassRate'; min: number }
  | { metric: 'latestGraduationScore'; min: number }
  | { metric: 'latestUniversityRate'; min: number }
  | { metric: 'perfectCohortStreak'; min: number }
  /** Điểm trung bình toàn trường của một nhóm môn, thang 10. */
  | { metric: 'fieldAverage'; field: 'sang_tao' | 'ngoai_ngu'; min: number }
  /** Tỉ lệ % học sinh có Hạnh kiểm Tốt. */
  | { metric: 'goodConduct'; min: number }
  | { metric: 'wordOfMouth'; min: number }
  | { metric: 'noTeacherQuitDays'; days: number }
  | { metric: 'noNegativeFundDays'; days: number }
  | { metric: 'provinceFlag' }
  /** Đạt Kiểm định Đỉnh cao Cấp Quốc gia. */
  | { metric: 'nationalCrown' }
  | { metric: 'alumniDonors'; min: number }
  | { metric: 'successfulAlumni'; min: number }
  | { metric: 'excellentStudents'; min: number }
  /** Số giải Học sinh Giỏi từ trước tới nay: cấp Tỉnh trở lên, huy chương cụm chuyên, hoặc cấp Quốc gia trở lên. */
  | { metric: 'contestPrizes'; scope: 'tinh' | 'cum' | 'quoc_gia'; min: number };

export type SchoolFeatureId =
  | 'hoc_bong'
  | 'goc_tam_su'
  | 'gv_bac_kha'
  | 'so_cuu_hoc_sinh'
  | 'tai_tro_thuong_nien'
  | 'lop_thu_hai'
  | 'san_da_nang'
  | 'quy_cau_lac_bo'
  | 'hoc_phi_cao'
  | 'gv_gioi'
  | 'tai_tro_doanh_nghiep'
  | 'bo_loc_uu_tu'
  | 'tai_tro_tang_manh'
  | 'cong_vom_hoang_kim'
  | 'hoc_phi_toi_da'
  | 'truong_trong_mo'
  | 'cup_danh_du'
  | 'man_hinh_vinh_danh'
  | 'choi_tiep'
  | 'thi_tuyen'
  | 'doi_ten';

export type LevelUnlock =
  | { kind: 'room'; room: RoomTypeId; label: string }
  | { kind: 'roomLevel'; room: RoomTypeId; level: RoomLevel; label: string }
  | { kind: 'ground'; label: string }
  | { kind: 'grade'; grade: Grade; label: string }
  | { kind: 'feature'; feature: SchoolFeatureId; label: string }
  | { kind: 'cap'; label: string };

export interface SchoolLevelDef {
  level: number;
  name: string;
  stage: 1 | 2 | 3 | 4;
  stageName: string;
  description: string;
  conditions: LevelCondition[];
  upgradeCost: number;
  unlocks: LevelUnlock[];
  caps: {
    maxFloors: number;
    maxColumns: number;
    maxTeachers: number;
    maxStudentsPerClass: number;
    maxClassesPerGrade: number;
  };
  tuition: { min: number; max: number };
}

// ---------------------------------------------------------------------------
// Sự kiện, Góc tâm sự học đường, Cựu học sinh
// ---------------------------------------------------------------------------

export type EventTarget = 'all' | 'involved' | 'class';

export type EventEffect =
  | { kind: 'fund'; amount: number }
  | { kind: 'reputation'; value: number }
  | { kind: 'happiness'; value: number }
  /** Điểm rèn luyện. */
  | { kind: 'conduct'; target: EventTarget; value: number }
  /** Sức học một nhóm môn, thang 10. */
  | { kind: 'mastery'; target: EventTarget; field: PotentialLean; value: number }
  /** Dấu hiệu năng khiếu của em trong cuộc. */
  | { kind: 'insight'; value: number }
  /** Số ngày hăng hái (dương) hoặc chán nản (âm). */
  | { kind: 'drive'; target: EventTarget; days: number }
  | { kind: 'teacherStat'; target: 'all' | 'involved'; stat: TeacherStatKey; value: number }
  | { kind: 'friendship'; value: number }
  | { kind: 'tuitionDiscount'; percent: number }
  | { kind: 'salaryRaise'; percent: number }
  | { kind: 'teacherLeaves' }
  /** Chi thêm theo % quỹ lương tháng (thưởng Tết). */
  | { kind: 'payrollBonus'; percent: number }
  /** Tình cảm học đường giữa hai em tiến hoặc lùi một bậc. */
  | { kind: 'romance'; step: 1 | -1 }
  /** Phòng học của lớp liên quan lên thêm một bậc. */
  | { kind: 'classroomUp' }
  | { kind: 'delayedEvent'; eventId: string; afterDays: number; chance: number }
  /** Tạm đình chỉ giáo viên liên quan, trường thuê người dạy thay. */
  | { kind: 'suspendTeacher'; days: number }
  /** Buộc thôi việc ngay, không trợ cấp. */
  | { kind: 'fireTeacher' }
  /** Hết hạn hợp đồng: ký tiếp, chấm dứt hoặc nhận vào cơ hữu. */
  | { kind: 'contract'; act: 'gia_han' | 'cham_dut' | 'co_huu' }
  /** Lễ chia tay nghỉ hưu; có thể mời ở lại thỉnh giảng. */
  | { kind: 'retire'; invite: boolean }
  /** Thầy cô rút đơn xin nghỉ. */
  | { kind: 'stay' }
  /** Truyền miệng khu phố. */
  | { kind: 'word'; value: number }
  /** Đăng ngay một bài lên Góc tâm sự. */
  | { kind: 'post'; template: string }
  /** Lưu kỷ yếu khối 12 vào Sổ Cựu học sinh. */
  | { kind: 'yearbook'; tier: 1 | 2 }
  /** Hạ một bậc Hạnh kiểm của em liên quan. */
  | { kind: 'lowerConduct' }
  /** Điểm thi đua tuần này của lớp. */
  | { kind: 'emulation'; value: number }
  /** Ghi một dòng kỷ luật vào Học bạ. */
  | { kind: 'record'; text: string }
  | { kind: 'suspendStudent'; days: number }
  /** Thi đấu giao hữu với trường đối thủ. */
  | { kind: 'match'; game: MatchKind }
  | MarkEffect
  | StudentEffect
  /** Thầy cô nghỉ ốm, có người dạy thay. */
  | { kind: 'restTeacher'; days: number }
  /** Việc riêng của Giai đoạn IV, xem `summitActs`. */
  /** Kỷ cương, phụ huynh và chuyện của một em ở Học viện Tinh Hoa. */
  | { kind: 'academy'; shift: import('./academy').AcademyShift }
  | { kind: 'summit'; act: SummitAct }
  | LifeEffect;

/** Sửa điểm thật trong sổ điểm. */
export interface MarkEffect {
  kind: 'mark';
  /** `thi`: bài vừa thu hôm nay; `khong`: bài đang bị điểm 0; còn lại là cột 15 phút hoặc miệng. */
  which: 'thi' | 'p15' | 'mieng' | 'khong';
  /** `cham_lai`: ba em bất kỳ học người dạy liên quan. Để trống là em trong cuộc. */
  who?: 'all' | 'cham_lai';
  /** Ghi đúng số này. */
  to?: number;
  /** Cộng thêm vào điểm cũ. */
  add?: number;
  /** Làm lại bài theo sức học, cộng thêm bấy nhiêu. */
  redo?: number;
  cap?: number;
}
/** Quyết định còn hiệu lực nhiều ngày của Hiệu trưởng. */
export type LastingId = 'cam_bong' | 'may_phat' | 'dong_can_tin' | 've_som' | 'ngoai_san';
/** Hệ quả thấy ngay trên cảnh và trong sổ sách: mái tóc, chỗ ngồi, phiên trực, chỗ trống trong lớp. */
export type StudentEffect =
  | { kind: 'hair'; color: HairColor; who?: 'ca_lop' | 'lan_ra' }
  | { kind: 'fringe' }
  | { kind: 'seat'; to: 'xa_nhau' | 'cuoi_lop' }
  | { kind: 'duty'; days: number }
  | { kind: 'restStudent'; days: number }
  | { kind: 'lasting'; id: LastingId; days: number };

export interface EventChoice {
  id: string;
  label: string;
  outcome: string;
  effects: EventEffect[];
  /** Chỉ hiện khi trường đã có thứ này. */
  needs?: ChoiceNeed;
}

/** Điều kiện chọn học sinh cho một sự kiện. */
export type StudentTest =
  | { by: 'conduct'; max: number }
  /** Có năng khiếu thật mà chưa ai nhận ra. */
  | { by: 'hidden_talent' }
  | { by: 'average'; min?: number; max?: number }
  | { by: 'trait'; ids: string[] }
  | { by: 'family'; ids: FamilyBackgroundId[] };

export interface EventTrigger {
  /** Tháng có thể xảy ra (1–12). Rỗng = mọi tháng trong năm học. */
  months: number[];
  /** Trọng số khi bốc ngẫu nhiên. 0 = chỉ kích hoạt bởi lịch hoặc delayedEvent. */
  weight: number;
  cooldownDays: number;
  minLevel?: number;
  /** Ngày cố định trong năm dạng `MM-DD`. */
  fixedDate?: string;
  requiresRoom?: RoomTypeId;
  requiresAlumni?: boolean;
  /** Chỉ xảy ra khi có học sinh thỏa điều kiện. */
  requiresStudent?: StudentTest;
  requiresTeacher?: { stat: TeacherStatKey; op: '>=' | '<='; value: number };
  /** Giáo viên liên quan phải đang dạy lớp học thêm buổi tối. */
  nightTeacher?: true;
  duringExam?: boolean;
  /** Chỉ xảy ra trong giờ học buổi chiều. */
  afternoon?: true;
  /** Chỉ xảy ra hôm mưa lớn. */
  rainy?: true;
  /** Chỉ xảy ra khi trường đang áp dụng mức nội quy này. */
  policy?: PolicyTest;
  /** Còn chừng này ngày nữa tới kỳ kiểm tra chung. */
  beforeExamDays?: number;
  /** Hai em liên quan phải đang xích mích hoặc đang để ý nhau. */
  pair?: 'xich_mich' | 'cam_nang';
  /** Phòng yêu cầu phải đang ở bậc thấp hơn mức này. */
  roomBelow?: number;
  /** Phòng học của lớp liên quan phải thấp hơn bậc này. */
  classroomBelow?: number;
  /** Tình hình khiến chuyện này dễ xảy ra hơn hẳn. */
  likelyWhen?: 'mua' | 'nong' | 'xich_mich' | 'hanh_phuc_thap' | 'hanh_kiem_thap' | 'giao_vien_met';
}

export interface GameEvent {
  id: string;
  title: string;
  /** Chuyện bên lề, không thuộc 15 sự kiện chính. */
  side?: true;
  /** Số thứ tự trong kho 66 chuyện đời thường, và những lúc nó có thể xảy ra. */
  no?: number;
  moments?: readonly DayMoment[];
  /** Biến hỗ trợ: {hs1} {hs2} {gv} {gv2} {gvcn} {lop} {truong} {ky_thi} {doi_thu}. */
  description: string;
  involves: { students: 0 | 1 | 2; teachers: 0 | 1 | 2 };
  trigger: EventTrigger;
  /** Chuyện đã xảy ra rồi mới tới tai Hiệu trưởng. */
  start?: EventEffect[];
  choices: EventChoice[];
}

/** Sự kiện đang chờ Hiệu trưởng quyết định. */
export interface ActiveEvent {
  eventId: string;
  studentIds: string[];
  teacherIds: string[];
  /** Lớp trong cuộc, khi chuyện là của cả lớp. */
  classId?: ClassId;
  /** Biến chữ riêng của tình huống này. */
  vars?: Record<string, string>;
}

export interface ScheduledEvent {
  id: string;
  eventId: string;
  dueDate: ISODate;
  studentIds: string[];
  teacherIds: string[];
  classId?: ClassId;
  sourceEventId: string | null;
}

export type ConfessionCondition =
  | { kind: 'always' }
  | { kind: 'happiness'; op: '>=' | '<='; value: number }
  | { kind: 'weather'; when: 'nong' | 'ret' | 'mua' }
  | { kind: 'conflict' }
  | { kind: 'missingRoom'; room: RoomTypeId }
  | { kind: 'hasRoom'; room: RoomTypeId }
  | { kind: 'studentsPerToilet'; min: number }
  | { kind: 'closeFriends'; affinity: number }
  | { kind: 'teacherTrait'; trait: string }
  | { kind: 'teacherLowStamina'; value: number }
  | { kind: 'daysUntil'; calendarId: string; days: number }
  | { kind: 'fundNegative' }
  /** Có em vừa bị điểm dưới 5 hoặc trung bình dưới 5. */
  | { kind: 'lowMarks' }
  | { kind: 'highMarks' }
  /** Có em đang ở trọ hoặc ở Ký túc xá. */
  | { kind: 'lodging'; where: 'o_tro' | 'ky_tuc'; noDorm?: true; hot?: true }
  /** Lớp có từ hai môn kiểm tra trong tuần này trở lên. */
  | { kind: 'examNow' }
  | { kind: 'romance'; stage: number }
  | { kind: 'fondness'; value: number }
  | { kind: 'rule'; rule: RuleId }
  | { kind: 'policy'; is: PolicyTest; cold?: true }
  | { kind: 'club' }
  /** Câu lạc bộ này đang hoạt động. */
  | { kind: 'society'; id: SocietyId }
  /** Sáng nay cổng trường đang ùn. */
  | { kind: 'gateJam' }
  /** Nhân viên của một nhóm việc: thiếu người, làm ẩu, hay làm tốt. */
  | { kind: 'worker'; role: WorkerRole; mood: 'thieu' | 'kem' | 'tot' }
  /** Chỉ đăng khi có việc gọi đúng tên, không tự hiện. */
  | { kind: 'called' };

export interface ConfessionTemplate {
  id: string;
  condition: ConfessionCondition;
  /** Biến hỗ trợ: {hs1} {hs2} {gv} {lop} {truong} {ngay}. */
  texts: string[];
}

export interface Confession {
  id: string;
  number: number;
  date: ISODate;
  text: string;
  likes: number;
  templateId: string;
  /** Hồ sơ hoặc phòng mà bài viết nhắc tới. */
  link?: { type: 'person' | 'room'; id: string } | { type: 'build' };
  pinned?: boolean;
  hidden?: boolean;
  comments?: PostComment[];
}
/** Bình luận dưới bài đăng; `by` là mã học sinh, `null` khi giấu tên. */
export interface PostComment { by: string | null; name: string; text: string; reply?: { by: string | null; name: string; text: string } }

/** Một dòng trong Nhật ký sự kiện. */
export interface EventLogEntry {
  date: ISODate;
  eventId: string;
  title: string;
  choice: string;
  outcome: string;
  /** `hoi_sau`: hệ quả của một quyết định trước; `nhanh`: chuyện tự diễn ra, không cần quyết định. */
  kind: 'chinh' | 'ben_le' | 'hoi_sau' | 'nhanh';
}

export interface Alumni {
  studentId: string;
  fullName: string;
  gender: Gender;
  appearance: Appearance;
  graduationYear: number;
  /** Điểm trung bình thi tốt nghiệp, thang 10. */
  graduationScore: number;
  passed: boolean;
  universityAdmitted: boolean;
  /** Trường đại học top mà em trúng tuyển. */
  topUniversity?: string;
  career: string;
  successful: boolean;
  donatedTotal: number;
  lastVisitOn: ISODate | null;
  /** Học bạ ba năm; bản lưu trước V2+ không có. */
  records: YearRecord[];
  code: string;
  birthDate: ISODate;
  ethnicity: string;
  hometown: string;
  family: Student['family'] | null;
  potential: Potential | null;
  /** Ra trường mà tiềm năng vẫn chưa lộ rõ. */
  unseen?: true;
  /** Điểm thi tốt nghiệp từng môn. */
  examMarks?: number[];
  wishes?: Wish[];
  mocks?: Student['mocks'];
  /** Đã thi, còn chờ kết quả đại học tháng 7. */
  pending?: true;
  /** Nguyện vọng trúng tuyển và tổng điểm ba môn. */
  admitted?: { wish: 1 | 2 | 3; school: string; major: string; total: number; via?: 'tuyen_thang' | 'ket_hop' };
  direct?: DirectLetter;
  certs?: Student['certs'];
  bonus?: AdmissionBonus;
  /** Học bổng đầu vào của trường đại học hoặc suất du học. */
  grant?: 'hoc_bong' | 'du_hoc';
  /** Đã về trường cũ dạy học. */
  teaching?: true;
}

/** Kỷ yếu tập thể của một khóa. */
export interface Yearbook { year: number; tier: 1 | 2; classes: { classId: ClassId; homeroom: string; count: number }[]; line: string }

export interface CohortResult {
  graduationYear: number;
  studentCount: number;
  passRate: number;
  universityRate: number;
  /** Số em đỗ đại học top; bản lưu cũ không có. */
  topCount?: number;
  /** Chưa có kết quả đại học. */
  pending?: true;
  /** % đỗ nguyện vọng 1. */
  firstWishRate?: number;
  averageScore: number;
}

// ---------------------------------------------------------------------------
// Lịch
// ---------------------------------------------------------------------------

/** Chia phòng thi của một khối: giữ nguyên lớp, đánh số báo danh theo tên, hay ngồi xen kẽ các lớp. */
export type ExamMode = 'theo_lop' | 'theo_ten' | 'xen_lop';
export interface ExamPlan {
  /** Đợt thi, ví dụ `cuoi_ky_1|2026-12-18`. */
  key: string;
  modes: Partial<Record<Grade, ExamMode>>;
  /** Phòng → người coi thi do Hiệu trưởng chọn; phòng không có tên thì trường tự xếp. */
  proctors: Readonly<Record<string, string>>;
  /** `false`: đang chờ Hiệu trưởng chốt phòng thi. */
  done: boolean;
}
export type CalendarKind = 'le' | 'thi' | 'nghi' | 'su_kien' | 'hoc_ky' | 'he';

export interface CalendarEntry {
  id: string;
  name: string;
  kind: CalendarKind;
  start: ISODate;
  end: ISODate;
  /** Học sinh có đến lớp trong khoảng này không. */
  schoolOpen: boolean;
  /** Mốc bắt buộc xử lý kể cả khi trùng cuối tuần. */
  mandatory: boolean;
  description: string;
}

// ---------------------------------------------------------------------------
// Trạng thái trường & file lưu
// ---------------------------------------------------------------------------

export type LedgerCategory =
  | 'hoc_phi'
  | 'luong'
  | 'thuong'
  | 'bao_tri'
  | 'xay_dung'
  | 'can_tin'
  | 'tai_tro'
  | 'su_kien'
  | 'nang_cap'
  /** Chỉ còn trong bản lưu cũ. */
  | 'nhiem_vu';

export interface LedgerEntry {
  id: string;
  date: ISODate;
  category: LedgerCategory;
  label: string;
  amount: number;
}

/** Biến đếm phục vụ kiểm tra điều kiện nâng cấp 20 cấp. */
export interface SchoolCounters {
  schoolDays: number;
  resolvedEvents: number;
  semestersCompleted: number;
  academicYearsCompleted: number;
  /** Tỉ lệ % học sinh đủ điều kiện lên lớp ở kỳ tổng kết gần nhất. */
  latestPromotionRate: number | null;
  cohorts: CohortResult[];
  perfectCohortStreak: number;
  teacherQuitDates: ISODate[];
  negativeFundDates: ISODate[];
  consecutiveNegativeDays: number;
  excellentStudentIds: string[];
}

/** Tổ hợp môn của một lớp, từ Cấp 7. */
export type ComboId = 'tu_nhien' | 'xa_hoi' | 'sang_tao';
/** Chức vụ do Hiệu trưởng bổ nhiệm. */
export type PostId = 'quan_nhiem' | 'hieu_pho_ph' | 'hieu_pho_cm' | 'hieu_pho_pt' | 'doan' | 'to_toan_tin' | 'to_van_xh' | 'to_khtn' | 'to_nn_tc';
/** Một dòng trong Bảng xếp hạng Giáo dục khu vực. */
/** Loại hình trường THPT: Chuyên, công lập tốp đầu, công lập đại trà, tư thục. */
export type SchoolKind = 'chuyen' | 'top' | 'cong_lap' | 'tu_thuc';
export interface RankingRow {
  name: string;
  mine: boolean;
  kind?: SchoolKind;
  /** Hạng trên toàn tỉnh. */
  place?: number;
  average: number;
  prizes: number;
  /** Tỉ lệ đỗ tốt nghiệp; `null` = năm đó chưa có khối 12. */
  graduation: number | null;
  /** Phần trăm học sinh ở lại lớp. */
  held?: number;
  score: number;
}
export interface Ranking { year: number; rows: RankingRow[]; /** Tổng số trường của cả tỉnh. */ total?: number }
/** Chiến dịch hút học sinh giỏi trong mùa hè. */
export type CampaignId = 'hoc_bong' | 'tu_van';

/** Đợt tuyển sinh mùa hè cho năm học bắt đầu từ `year`. */
export interface Admission {
  year: number;
  seed: number;
  /** `closed`: quá hạn 05/08 mà chưa đủ phòng nên không được tuyển. */
  status: 'open' | 'done' | 'skipped' | 'closed';
  /** Điểm sàn kỳ thi tuyển sinh (từ Cấp 6), tính trên tổng ba bài thi 30 điểm; `null` = chưa thi. */
  cutoff: number | null;
  /** Danh tiếng lúc mở đợt, giữ cố định để danh sách hồ sơ không đổi giữa chừng. */
  basis?: { level: number; reputation: number; wordOfMouth: number; appeal?: number };
  /** Quy mô Ngày hội Mở cửa Tuyển sinh đã tổ chức hè này. */
  openDay?: OpenDayScale;
  /** Số em định tuyển, không quá số chỗ; bỏ trống = tuyển hết chỗ. */
  quota?: number;
  /** Điểm sàn công bố lần đầu, trước khi xét bổ sung. */
  announced?: number;
  /** Thang của điểm sàn; bản lưu cũ không ghi thì còn ở thang 10. */
  outOf?: 30;
  campaigns?: CampaignId[];
  /** Các lớp chọn mũi nhọn định mở. */
  streams?: StreamId[];
  /** Em nào đỗ lớp mũi nhọn nào. */
  placed?: Record<string, StreamId>;
  accepted: Student[];
}

export interface DailyReport {
  date: ISODate;
  income: number;
  expense: number;
  happinessDelta: number;
  knowledgeDelta: number;
  conductDelta: number;
  reputationDelta: number;
  wordOfMouthDelta: number;
}

export interface TimetableCell {
  subject: SubjectId | null;
  teacherId: string | null;
}

export type OfficerRole = 'lop_truong' | 'bi_thu' | 'lop_pho_hoc_tap' | 'lop_pho_van_the';
export type ClassOfficers = Partial<Record<OfficerRole, string>>;
export type RuleId = 'quy_vuot_kho' | 'phu_cap_gv';
/** Quy định mặc đồng phục: ngày nào mặc gì, giày dép, phù hiệu, mùa đông và cách xử phạt. */
export interface DressPolicies {
  thu_hai: 'nghiem_trang' | 'thuong';
  the_duc: 'ca_buoi' | 'dung_tiet';
  tu_do: 'bat' | 'tat';
  giay_dep: 'linh_hoat' | 'bat_buoc';
  phu_hieu: 'cong' | 'trong_lop';
  mua_dong: 'nhiet_do' | 'lich_thang';
  xu_phat: 'nhe' | 'tieu_chuan' | 'nghiem';
}
/** Nội quy nhà trường, mỗi điều đang chọn một mức. */
export interface Policies extends DressPolicies {
  ao_khoac: 'cho_phep' | 'cam';
  hang_rong: 'thoai_mai' | 'han_che';
  toc: 'coi_mo' | 'nghiem';
  dien_thoai: 'tat_chuong' | 'thu' | 'tra_cuu';
  an_vat: 'cho_phep' | 'cam';
  cong_truong: 'bat_buoc' | 'long';
  nghi_trua: 'tu_do' | 'o_lai';
}
export type PolicyId = keyof Policies;
export type PolicyTest = { [K in PolicyId]: [K, Policies[K]] }[PolicyId];

/** Xếp loại một tiết học trong Sổ đầu bài. */
export type LessonGrade = 'A' | 'B' | 'C' | 'D';
export type OffenceId = 'ngu_gat' | 'noi_chuyen' | 'dien_thoai' | 'an_vat' | 'quen_vo' | 'vao_muon' | 'dong_phuc';
/** Một dòng Sổ đầu bài; tên trường viết tắt để bản lưu gọn. */
export interface BookLine {
  /** Ô thời khóa biểu: thứ × 8 + tiết. */
  o: number;
  mon: SubjectId;
  gv: string | null;
  xl: LessonGrade;
  /** Vắng có phép, vắng không phép. */
  cp: number; kp: number;
  /** Nghỉ ôn Đội tuyển: số em, và số em trong đó được đặc cách. */
  dt?: [number, number];
  /** Số thứ tự lời nhận xét. */
  nx: number;
  /** Học sinh bị ghi tên. */
  ten?: [string, OffenceId][];
  /** Điểm kiểm tra miệng trong tiết. */
  mieng?: [string, number][];
  /** Cả lớp làm bài 15 phút. */
  p15?: true;
  /** Tiết này cả lớp làm bài kiểm tra 45 phút. */
  p45?: true;
}
export interface BookWeek { monday: ISODate; lines: BookLine[] }
/** Nhóm sinh hoạt tự phát buổi chiều. */
export type ClubId = 'van_nghe' | 'the_thao' | 'doi_ban' | 'tranh_bien' | 'ngoai_ngu' | 'khoa_hoc';
/** Mười sáu câu lạc bộ chính thức, từ Cấp 11. */
export type SocietyId = 'the_thao' | 'my_thuat' | 'co' | 'sach' | 'thien_nguyen' | 'phat_thanh' | 'am_nhac' | 'ky_nang' | 'nau_an' | 'truyen_thong' | 'vu_dao' | 'tranh_bien' | 'ngoai_ngu' | 'khkt' | 'lich_su' | 'thien_van';
export type SocietyBudget = 'gon' | 'vua' | 'rong';
export interface Society {
  /** Ngày thành lập. */
  since: ISODate;
  advisorId: string | null;
  /** Chủ nhiệm câu lạc bộ: học sinh khối 11 hoặc 12. */
  leaderId: string | null;
  members: string[];
  budget: SocietyBudget;
  /** Vì sao đang tạm ngưng; rỗng là đang hoạt động. */
  paused: string[];
  /** Hoạt động liền mạch từ ngày nào; `null` khi đang tạm ngưng. */
  steadySince: ISODate | null;
  /** Số buổi đã sinh hoạt. */
  sessions: number;
}
/** Những việc trường đã từng làm, đếm số lần. */
export type DeedId = 'lao_dong' | 'tuan_sach' | 'suc_khoe' | 'hoi_cho' | 'truc_tuyen' | 'van_nghe' | 'chuong_vang';
export type OpenDayScale = 'nho' | 'vua' | 'lon';

export type ConcernId = 'diem_tut' | 'mon_yeu' | 'hoc_tot' | 'hanh_kiem' | 'ap_luc' | 'hoc_phi' | 'ban_ron' | 'nghi_nhieu' | 'tien_bo' | 'xa_nha';
export interface MeetingSpeaker { studentId: string; concern: ConcernId; /** Câu trả lời đã chọn, `null` khi chưa tới lượt. */ replyId: string | null }
/** Phiên họp phụ huynh cuối học kỳ; đang mở thì đồng hồ dừng. */
export interface ParentMeeting {
  date: ISODate;
  term: 1 | 2;
  /** Phụ huynh gặp riêng ở phòng Hiệu trưởng, không phải họp cuối kỳ. */
  office?: true;
  speakers: MeetingSpeaker[];
  reputation: number;
  closed: boolean;
}

/** Tình cảm học đường trong sáng: 1 Để ý, 2 Cảm nắng thầm, 3 Cùng quý mến, 4 Cặp đôi học đường. */
export interface Romance { a: string; b: string; stage: 1 | 2 | 3 | 4; since: ISODate }
export type SpeechTopic = 'on_thi' | 'ne_nep' | 'phong_trao';

/** Thi đua giữa các lớp, chốt vào giờ chào cờ sáng Thứ 2. */
export interface Emulation {
  points: Partial<Record<ClassId, number>>;
  /** Điểm Đội Xung kích chấm ở cổng và trong lớp. */
  patrol?: Partial<Record<ClassId, number>>;
  /** Lớp đang giữ Cờ thi đua. */
  flagClass: ClassId | null;
  lastSummary: { date: ISODate; leader: ClassId | null; praise: string[]; remind: string[]; indoors: boolean; /** Bảng điểm tuần và những lớp đạt Tuần học Tốt. */ table?: { classId: ClassId; book: number; patrol: number; other: number; total: number }[]; clean?: ClassId[] } | null;
}

// ---------------------------------------------------------------------------
// Đội tuyển học sinh giỏi ba cấp
// ---------------------------------------------------------------------------

/** Ba kỳ thi phải lập đội tuyển: cấp Tỉnh, cụm chuyên, Quốc gia. */
export type TeamKind = 'tinh' | 'cum' | 'quoc_gia';
/** Đậu chính thức, dự bị, chưa đạt ngưỡng. */
export type TeamStatus = 'dau' | 'du_bi' | 'truot';
/** Đặc cách nước rút: 1 không, 2 một phần, 3 toàn phần. */
export type LeaveLevel = 1 | 2 | 3;
export interface TeamEntry {
  id: string;
  /** Điểm bài thi vòng chọn, thang 20. */
  score: number;
  status: TeamStatus;
  /** Tiến độ ôn luyện 0–1. */
  prep: number;
}
export type TeamHalf = 'chieu' | 'toi';
/** Một buổi học của đội tuyển: `day` 0 = Thứ 2 … 5 = Thứ 7; `room` là phòng người chơi chọn, `null` thì trường tự xếp. */
export interface TeamSlot { day: number; half: TeamHalf; room: string | null }
export interface Squad {
  id: string;
  kind: TeamKind;
  /** Cụm chuyên tách riêng khối 10 và khối 11; hai kỳ kia để `null`. */
  grade: 10 | 11 | null;
  subject: ScoredSubjectId;
  /** Năm học của kỳ thi. */
  year: number;
  on: ISODate;
  quota: number;
  /** Chỉ tiêu cả tỉnh, chỉ có ở đội tuyển Quốc gia. */
  province?: number;
  /** Điểm sàn, thang 20. */
  floor: number;
  /** Điểm của người cuối cùng lọt vào đội tuyển tỉnh. */
  cut?: number;
  /** Quốc gia: 1 = vòng loại trong trường, 2 = vòng chọn của Sở. */
  round: 1 | 2;
  entries: TeamEntry[];
  coachId: string | null;
  /** Thời khóa biểu riêng của đội. */
  slots: TeamSlot[];
  leave: LeaveLevel;
  sessions: number;
  done?: true;
}
export interface Teams {
  squads: Squad[];
  /** Năm học gần nhất đã tổ chức vòng chọn của từng kỳ. */
  held: Partial<Record<TeamKind, number>>;
  /** Các em còn nợ bài kiểm tra vì nghỉ ôn đặc cách; số là phần kiến thức bị hổng. */
  makeup: Record<string, number>;
  /** Bật phụ đạo bù cho các em vừa thi Quốc gia về. */
  tutor: boolean;
  /** Đội được giao Phòng Ôn luyện Đội tuyển; `null` thì đội Quốc gia, rồi đội Cụm Chuyên được trước. */
  home: string | null;
  /** Các môn Hiệu trưởng muốn lập đội; chưa chọn thì trường tự chọn môn mạnh nhất. */
  picks: Partial<Record<TeamKind, ScoredSubjectId[]>>;
}

/** Bốn hướng lớp chọn mũi nhọn, rồi chín lớp Chuyên từ Cấp 16. */
export type StreamId = 'toan_tin' | 'ngoai_ngu' | 'tu_nhien' | 'xa_hoi' | ChuyenId;
/** Đề tài dự Cuộc thi Khoa học Kỹ thuật. */
export interface Project {
  topicId: string;
  members: string[];
  guideId: string | null;
  /** Hoàn thiện tới đâu, 0–1. */
  progress: number;
  /** Đang làm, đã qua vòng Tỉnh, hay đã xong hẳn. */
  stage: 'lam' | 'quoc_gia' | 'quoc_te' | 'xong';
  /** Đã trích Quỹ Tài trợ Nghiên cứu để hoàn thiện sản phẩm dự thi Quốc tế. */
  funded?: true;
  results: string[];
}
export interface Research { year: number; projects: Project[] }
/** Lớp ôn Chứng chỉ Ngoại ngữ và tiến độ của từng em. */
export interface LanguageCourse { open: boolean; prep: Record<string, number> }
/** Quỹ Học bổng Cựu học sinh, tách khỏi ngân quỹ trường. */
export interface AlumniFund { balance: number; log: { on: ISODate; amount: number; text: string }[] }
export interface Inspection { status: 'chua' | 'hen' | 'dat' | 'truot'; on: ISODate | null }
/** Giấy báo Tuyển thẳng, chờ đỗ tốt nghiệp mới có hiệu lực. */
export interface DirectLetter { on: ISODate; reason: string; wish: Wish }
/** Điểm cộng khi xét tuyển kết hợp. */
export interface AdmissionBonus { points: number; parts: string[]; band?: number }

export type ContestId = 'truong' | 'quan' | 'tinh' | 'cum_nam' | 'cum_nui' | 'cum_duyen_hai' | 'quoc_gia' | 'olympic_kv' | 'olympic';
export type MatchKind = 'bong_ro' | 'van_nghe' | 'chuong_vang';
export interface Match { date: ISODate; kind: MatchKind; rival: string; won: boolean }

/** Các buổi tối trong tuần của một lớp học thêm. */
export type NightDays = 't246' | 't35' | 't7';
export interface NightClass {
  id: string; subject: ScoredSubjectId; grade: Grade; days: NightDays;
  /** Có thu học phí từng buổi hay dạy miễn phí. */
  paid: boolean;
  teacherId: string; roomId: string;
  students: string[]; sessions: number;
}

export type Region = 'bac' | 'trung' | 'nam';
/** Địa bàn của trường. */
export interface Place {
  provinceId: string;
  /** Vị trí phường, xã trong danh sách của tỉnh. */
  ward: number;
}

export type UniformColor = 'xanh_than' | 'den' | 'xam_ghi' | 'xanh_bien' | 'xanh_la' | 'do_do' | 'do_co' | 'vang' | 'tim' | 'trang' | 'xanh_ngoc' | 'cam' | 'nau' | 'hong' | 'xanh_nhat' | 'kem';
export type MainTop = 'so_mi' | 'vien_co' | 'thuy_thu' | 'polo' | 'gile' | 'ke_soc' | 'co_tau' | 'phoi_caro' | 'phoi_vai' | 'vet_coc';
export type SportTop = 'polo' | 'co_tron' | 'phoi_vai' | 'khoa_keo' | 'vat_cheo';
export type WinterTop = 'ao_gio' | 'gile_len' | 'vest_mong' | 'ao_phao' | 'ao_len' | 'phi_cong' | 'len_khoac' | 'mang_to';
export type BoyBottom = 'quan_tay' | 'quan_suong' | 'quan_ke' | 'quan_lung';
export type GirlBottom = 'vay_yem' | 'vay_vien' | 'vay_xep_ly' | 'vay_caro' | 'vay_dai' | 'quan_tay' | 'quan_suong' | 'quan_ke';
export type SportBottom = 'quan_soc' | 'quan_tron' | 'quan_lung';
/** Mỗi bộ chọn riêng áo, quần nam và quần hoặc váy nữ. */
export interface UniformConfig {
  /** Đồng phục chính khóa. */
  main: { top: MainTop; color: UniformColor; tie: UniformColor; boy: BoyBottom; girl: GirlBottom; bottom: UniformColor; badge: UniformColor; aoDaiMonday: boolean; /** Màu áo dài nữ sinh mặc sáng Thứ 2. */ aoDai: UniformColor };
  /** Đồng phục thể dục. */
  sport: { top: SportTop; color: UniformColor; boy: SportBottom; girl: SportBottom; bottom: UniformColor };
  /** Đồng phục mùa đông. */
  winter: { top: WinterTop; color: UniformColor; second: UniformColor; boy: BoyBottom; girl: GirlBottom; bottom: UniformColor };
}

export type AfternoonMode = 'chinh_khoa' | 'tang_cuong' | 'tu_do';

export interface SchoolState {
  seed: number;
  name: string;
  /** Huy hiệu trên cổng, chọn ở màn hình mở đầu. */
  logo: LogoId;
  level: number;
  date: ISODate;
  minuteOfDay: number;
  fund: number;
  reputation: number;
  /** Hạnh phúc của trường, 0–100. */
  happiness: number;
  /** Truyền miệng khu phố, 0–100: chỉ tăng khi có em đỗ đại học top hoặc đoạt giải Nhất, Nhì. */
  wordOfMouth: number;
  /** Điểm trung bình các môn của toàn trường ở kỳ thi cuối kỳ gần nhất, thang 10; `null` = chưa thi kỳ nào. */
  termAverage: number | null;
  place: Place;
  uniforms: UniformConfig;
  /** Trường từ bản lưu cũ chưa tự chọn đồng phục lần nào. */
  uniformsUnset?: true;
  /** Cách bố trí tòa nhà: 2 là Tầng 1 để trống làm sảnh và nhà xe. Bản lưu cũ chưa có thì được dời tầng một lần. */
  layout: 2;
  /** Khung nhà đã dựng: số tầng và số ô ngang. */
  grounds: { floors: number; columns: number; /** Số cầu thang phụ đã xây; bản lưu cũ chưa có thì tính theo số ô. */ stairs?: number };
  /** 48 ô mỗi lớp: thứ (0 = Thứ 2 … 5 = Thứ 7) × 8 + tiết (0–4 sáng, 5–7 chiều). */
  timetables: Partial<Record<ClassId, TimetableCell[]>>;
  /** Mã học sinh theo số ghế; bàn đôi là hai ghế liền nhau. */
  seating: Partial<Record<ClassId, (string | null)[]>>;
  officers: Partial<Record<ClassId, ClassOfficers>>;
  rules: RuleId[];
  emulation: Emulation;
  speech: { month: string; topic: SpeechTopic } | null;
  /** Lần gần nhất Hiệu trưởng mời từng lớp ăn quà trước cổng. */
  treats: Partial<Record<ClassId, ISODate>>;
  /** Dịp lễ gần nhất đã chọn mức chuẩn bị, khóa dạng `tet-2027-01-29`. */
  festivity: { key: string; tier: 0 | 1 | 2 } | null;
  /** Học kỳ gần nhất đã chốt nội quy, dạng `2026-1`. */
  rulesTerm: string | null;
  clubs: ClubId[];
  meeting: ParentMeeting | null;
  romances: Romance[];
  eventLog: EventLogEntry[];
  /** Đời sống học đường: chuyện đời thường và dư âm của chúng. */
  life: SchoolLife;
  /** Hiệu trưởng là thầy hay cô. */
  principal: Gender;
  saturdayMorningClasses: boolean;
  /** Những tiết đổi riêng cho một tuần: lớp → ngày Thứ 2 → ô giờ. */
  weekCells: Partial<Record<ClassId, Record<ISODate, Record<number, TimetableCell>>>>;
  /** Nếp buổi chiều và Thứ 7 đã chọn, chờ tới Thứ 2 `from` mới áp dụng. */
  rhythm?: { from: ISODate; afternoonMode: AfternoonMode; saturdayMorningClasses: boolean };
  /** Chốt lúc mở cổng: hôm nay cả trường có nghỉ chiều không, để đổi lịch giữa ngày không làm xáo giờ giấc. */
  dayFree?: { date: ISODate; free: boolean };
  /** 2 = khung lịch có Sinh hoạt lớp sáng Thứ 7, buổi chiều chỉ phụ đạo. */
  schedule: 2;
  afternoonMode: AfternoonMode;
  rooms: Room[];
  students: Student[];
  teachers: Teacher[];
  alumni: Alumni[];
  counters: SchoolCounters;
  ledger: LedgerEntry[];
  scheduledEvents: ScheduledEvent[];
  eventCooldowns: Record<string, ISODate>;
  confessions: Confession[];
  /** Hàng đợi sự kiện; phần tử đầu đang hiện trên màn hình và dừng đồng hồ. */
  eventQueue: ActiveEvent[];
  /** Việc mở đầu ngày (thu chi định kỳ, lên lớp...) của `date` đã chạy chưa. */
  dayOpened: boolean;
  admission: Admission | null;
  teacherMarket: { month: string; candidates: Teacher[] };
  workers: Worker[];
  workerMarket: { month: string; candidates: Worker[] };
  retirees: Retiree[];
  /** Mã giáo viên đang giữ từng chức vụ. */
  posts: Partial<Record<PostId, string>>;
  combos: Partial<Record<ClassId, ComboId>>;
  /** Khối 10 mới chia đều học lực hay dồn em giỏi vào lớp đầu. */
  classSplit: 'deu' | 'lop_chon';
  /** Bảng xếp hạng các năm, mới nhất đứng đầu. */
  rankings: Ranking[];
  lastCutoff: { year: number; value: number; outOf?: 30 } | null;
  yearbooks: Yearbook[];
  policies: Policies;
  /** Ngày đổi gần nhất của từng nội quy. */
  policyDates: Partial<Record<PolicyId, ISODate>>;
  /** Sổ đầu bài từng lớp: tuần này và bốn tuần trước, mới nhất đứng đầu. */
  classBooks: Partial<Record<ClassId, BookWeek[]>>;
  /** Những tuần Hiệu trưởng đã ký duyệt, ghi bằng ngày Thứ 2. */
  bookSigned: ISODate[];
  /** Lao động: lần trực gần nhất của từng lớp, lớp được chỉ định tuần này, số buổi trong tháng. */
  labour: { turns: Partial<Record<ClassId, ISODate>>; next: ClassId | null; sessions: number };
  /** Các trận giao hữu, mới nhất đứng đầu. */
  matches: Match[];
  /** Chế độ mở của từng cổng phụ, theo mã phòng. */
  gateModes: Readonly<Record<string, GateMode>>;
  /** Buổi sáng gần nhất cổng trường bị ùn; `null` = đang thông thoáng. */
  gateJam: { date: ISODate; late: number; jam: number } | null;
  /** Cách chia phòng của đợt thi cuối kỳ gần nhất. */
  examPlan: ExamPlan | null;
  /** Quyết định còn hiệu lực: ngày cuối, kèm ghi chú sau dấu gạch đứng. */
  lasting: Partial<Record<LastingId, string>>;
  /** Phiên trực nhật riêng do Hiệu trưởng giao. */
  duty: Partial<Record<ClassId, { ids: string[]; until: ISODate }>>;
  /** Đoàn Thẩm định: chưa mời, đã hẹn ngày, đạt chuẩn hoặc chưa đạt. */
  accreditation: { status: 'chua' | 'hen' | 'dat' | 'truot'; on: ISODate | null };
  /** Hoạt động ngày nghỉ đã xếp hoặc đã qua. */
  trips: { id: TripId; date: ISODate }[];
  /** Các lớp học thêm buổi tối. */
  nightClasses: NightClass[];
  /** Cảnh trí đã mua: tượng, hồ cá, bảng vàng, giỏ hoa… */
  sights: SightId[];
  societies: Partial<Record<SocietyId, Society>>;
  deeds: Partial<Record<DeedId, number>>;
  /** Lần gần nhất căn tin bị lập biên bản vệ sinh an toàn thực phẩm. */
  foodFault: ISODate | null;
  campus: Campus;
  teams: Teams;
  /** Lớp nào là lớp chọn mũi nhọn. */
  streams: Partial<Record<ClassId, StreamId>>;
  research: Research;
  language: LanguageCourse;
  alumniFund: AlumniFund;
  /** Kỳ Kiểm định Chất lượng Toàn diện cấp Tỉnh. */
  inspection: Inspection;
  /** Giai đoạn IV: lớp Chuyên, Phân hiệu, Olympic, Liên cấp, di sản… */
  summit: Summit;
  lastReport: DailyReport | null;
  /** Mốc đầu ngày để tính chênh lệch cho báo cáo. */
  dayStart: { happiness: number; knowledge: number; conduct: number; reputation: number; wordOfMouth: number };
  gameOver: boolean;
}

export interface SchoolIndicators {
  /** Thành tích, thang 10; `null` khi chưa qua kỳ thi cuối kỳ nào. */
  achievement: number | null;
  happiness: number;
  studentCount: number;
}

/** Một dòng tin chạy ở góc màn hình. */
export interface FeedItem {
  icon: 'lop' | 'tien' | 'nguoi' | 'thi' | 'tin' | 'xay' | 'le';
  text: string;
  tone: TraitTone;
}

export interface SaveData {
  version: 1;
  savedAt: string;
  school: SchoolState;
}

export * from './summit';
export * from './academy';
