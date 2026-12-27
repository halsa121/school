import type { ClassId, EventEffect, ISODate, PotentialLean, SubjectGroup } from './index';

/** Buổi nào trong ngày thì một chuyện đời thường có thể xảy ra: hết tiết 1, ra chơi, đầu giờ trưa, lúc tan học chiều; `cong` là trước lúc Đội Xung kích chấm sổ. */
export type DayMoment = 'cong' | 'sang' | 'choi' | 'trua' | 'chieu';

/**
 * Dư âm còn kéo dài sau một chuyện:
 * `hoc_vao` % học vào mỗi tiết; `bai_45`, `bai_15` điểm cộng cho bài sắp tới; `phan_luong` % cổng thông thoáng hơn;
 * `can_su` Ban Cán sự mạnh lên hay yếu đi; `quay` % doanh thu Căn tin; `so_dep` tỉ lệ tiết A trong Sổ đầu bài;
 * `mien_muon` Đội Xung kích không tính đi muộn.
 */
export type RippleId = 'hoc_vao' | 'bai_45' | 'bai_15' | 'phan_luong' | 'can_su' | 'quay' | 'so_dep' | 'mien_muon';
export interface Ripple {
  id: RippleId; until: ISODate; power: number;
  classId?: ClassId; studentId?: string; field?: PotentialLean; group?: SubjectGroup;
  /** Chuyện nào để lại dư âm này. */
  from: string;
}

/** Chuyện thành hay không tùy vào ai: bản lĩnh thầy cô trẻ, năng lực Tổ trưởng, người tư vấn... */
export type LuckId = 'ban_linh' | 'to_truong' | 'tham_van' | 'lop_truong' | 'tu_hoa' | 'phu_huynh' | 'o_lai' | 'xung_kich' | 'phat_thanh' | 'cam_lanh' | 'thoi_hoc' | 'giau_kin' | 'nhan_loi';
/** Việc riêng của kho chuyện đời thường, xem `engine/lifeActs.ts`. */
export type LifeAct = RetakeAct | 'kiem_tra_15' | 'tang_tiem_nang' | 'ghi_an_vat' | 'ghi_noi_chuyen' | 'ghi_ngu_gat' | 'lech_tu' | 'sua_den' | 'mo_nguyen_vong' | 'sua_nguyen_vong' | 'khoe_som' | 'xin_hoc_bong' | 'vao_ktx' | 'chuyen_truong' | 'cho_hoa_dong' | 'huong_nghiep' | MaternityAct;
/** Lựa chọn chỉ hiện khi trường đã có thứ này. */
export type ChoiceNeed = 'ktx' | 'quy_hoc_bong' | 'phong_tam_ly' | 'cung_to' | 'con_suat' | 'co_nguoi_thay';

export type LifeEffect =
  | { kind: 'ripple'; id: RippleId; /** `mon`: chỉ môn của thầy cô trong cuộc. */ scope: 'truong' | 'lop' | 'em' | 'mon'; power: number; days: number; field?: PotentialLean }
  /** Cả lớp thân nhau hơn hoặc xa nhau hơn. */
  | { kind: 'classBond'; value: number }
  /** Độ quý mến chủ nhiệm của em, của lớp. */
  | { kind: 'fondness'; target: 'involved' | 'class' | 'all'; value: number }
  | { kind: 'luck'; odds: LuckId; good: EventEffect[]; bad: EventEffect[]; goodText: string; badText: string }
  | { kind: 'life'; act: LifeAct }
  /** Chuyện này bao lâu nữa mới có thể lặp lại. */
  | { kind: 'again'; days: number };

export interface QuickVariant { texts: readonly string[]; effects: readonly EventEffect[]; post?: string }
/** Chuyện nhanh: tự diễn ra, báo trên bảng tin, không dừng thời gian. */
export interface QuickEvent {
  no: number; id: string; title: string; moments: readonly DayMoment[]; weight: number; months?: readonly number[];
  variants: Readonly<Record<string, QuickVariant>>;
}

/** Lỗi trang phục Đội Xung kích hay gặp ở cổng. */
export type DressFaultId = 'ao_dai' | 'do_the_duc' | 'ao_quan' | 'dep_le' | 'phu_hieu' | 'ao_mua_dong';
/** Sổ theo dõi đồng phục của tuần này. */
export interface DressBook {
  /** Thứ Hai đầu tuần; sang tuần mới thì tính lại từ đầu. */
  monday: ISODate;
  /** Mỗi em phạm mấy lần trong tuần. */
  marks: Record<string, number>;
  /** Sáng gần nhất đã kiểm tra và các lỗi gặp phải. */
  day: ISODate | null;
  faults: [studentId: string, fault: DressFaultId][];
  /** Em bị ghi tên vào Sổ đầu bài hôm đó, và em phải về thay đồ nên lỡ tiết đầu. */
  named: string[];
  home: string[];
}

/** Kết luận cuối năm: hai mức đầu dành cho khối 12. */
export type Verdict = 'du_thi' | 'khong_du' | 'len_lop' | 'thi_lai' | 'ren_luyen' | 'o_lai';
/** Cách các em qua mùa hè: ba cách cho em thi lại, hai cách cho em rèn luyện hạnh kiểm. */
export type SummerHelp = 'phu_dao' | 'kem' | 'tu_on' | 'cung_doan' | 'o_nha';
/** Một em phải thi lại hoặc rèn luyện trong hè. */
export interface RetakeEntry {
  id: string; kind: 'thi_lai' | 'ren_luyen';
  /** Các môn phải thi lại, theo thứ tự `SCORED_SUBJECTS`. */
  subjects: number[];
  average: number;
  /** `null` = chưa ai quyết định cách kèm. */
  help: SummerHelp | null;
  /** Kết quả chốt cuối tháng 7. */
  passed: boolean | null;
}
export interface RetakeBook { /** Năm bắt đầu năm học vừa khép lại. */ year: number; entries: RetakeEntry[] }
/** Em khối 12 chưa tốt nghiệp, đang chờ quyết định học lại hay về ôn thi tự do. */
export interface StayEntry { id: string; why: 'khong_du' | 'truot'; score: number; marks: number[]; /** Đã nhận lại vào lớp 12 năm sau. */ kept: boolean }
/** Quãng sa sút của một em: bỏ bê học hành, quậy phá hoặc bỏ buổi. */
export type SlumpKind = 'bo_be' | 'quay_pha' | 'bo_buoi';
export interface Slump { kind: SlumpKind; from: ISODate; /** Còn chừng này ngày học mới qua; được quan tâm thì ngắn lại. */ left: number; /** Điểm bài làm bị hụt. */ depth: number }
/** Việc riêng của chuyện thi lại, ở lại lớp; xem `engine/retakeActs.ts`. */
export type RetakeAct = 'he_phu_dao' | 'he_kem' | 'he_tu_on' | 'he_cung_doan' | 'he_o_nha' | 'cham_that' | 'nang_vot' | 'nhan_hoc_lai' | 'gia_dinh_chon' | 've_tu_on' | 'giai_toa' | 'de_em_tu_xoay' | 'cham_lai_bai';

/** Đời sống học đường: dư âm các chuyện đời thường, sổ theo dõi đồng phục, chuyện thi lại và ở lại lớp. */
export interface SchoolLife {
  ripples: Ripple[];
  dress: DressBook;
  /** Danh sách thi lại, rèn luyện hè của năm học vừa khép lại. */
  retake: RetakeBook | null;
  /** Khối 12 chưa tốt nghiệp, chờ quyết định. */
  staying: StayEntry[];
  /** Những năm đã nâng điểm vớt và số em được nâng. */
  lifts: { year: number; count: number }[];
}

export type MaternityAct = 'ts_qua' | 'ts_thue' | 'ts_to' | 'ts_gia_han' | 'ts_giu_han' | 'ts_giu_thay' | 'ts_tuyen_moi' | 'ts_ket_thuc' | 'ts_day_them' | 'ts_hop_dong' | 'ts_co_huu';
/** Đã báo trước, đang nghỉ sáu tháng, hoặc đang trong sáu tháng đầu nuôi con nhỏ. */
export type MaternityStage = 'bao_truoc' | 'dang_nghi' | 'con_nho';
export type MaternityEnd = 'dung_han' | 'xin_them' | 'thoi_viec';
/** Việc cần người tạm quyền: chủ nhiệm, một chức vụ, hoặc cố vấn một câu lạc bộ. */
export type ActingRole = 'gvcn' | `cv:${string}` | `clb:${string}`;
export interface Maternity {
  stage: MaternityStage;
  /** Ngày bắt đầu nghỉ; ở chặng nuôi con nhỏ là ngày trở lại. */
  from: string;
  /** Ngày trở lại; ở chặng nuôi con nhỏ là ngày hết chặng. */
  until: string;
  /** Trường đã gửi quà thăm hỏi. */
  gift: boolean;
  /** Tiết dạy do người hợp đồng (`thue`) hay người cùng tổ (`to`) lo; `null` là chưa ai nhận. */
  cover: 'thue' | 'to' | null;
  /** Người cùng tổ gánh thêm và những lớp họ nhận tạm. */
  helpers: Record<string, string[]>;
  acting: Partial<Record<ActingRole, string>>;
  /** Kết cục đợt nghỉ, biết trước ba tuần. */
  end: MaternityEnd | null;
  /** Được xếp ít tiết trong thời gian nuôi con nhỏ. */
  light: boolean;
}
