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
export type LuckId = 'ban_linh' | 'to_truong' | 'tham_van' | 'lop_truong' | 'tu_hoa' | 'phu_huynh' | 'o_lai' | 'xung_kich' | 'phat_thanh' | 'cam_lanh' | 'thoi_hoc' | 'giau_kin';
/** Việc riêng của kho chuyện đời thường, xem `engine/lifeActs.ts`. */
export type LifeAct = 'kiem_tra_15' | 'tang_tiem_nang' | 'ghi_an_vat' | 'ghi_noi_chuyen' | 'ghi_ngu_gat' | 'lech_tu' | 'sua_den' | 'mo_nguyen_vong' | 'sua_nguyen_vong' | 'khoe_som' | 'xin_hoc_bong' | 'vao_ktx' | 'chuyen_truong' | 'cho_hoa_dong' | 'huong_nghiep';
/** Lựa chọn chỉ hiện khi trường đã có thứ này. */
export type ChoiceNeed = 'ktx' | 'quy_hoc_bong';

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
/** Đời sống học đường: dư âm các chuyện đời thường, sổ theo dõi đồng phục. */
export interface SchoolLife {
  ripples: Ripple[];
  dress: DressBook;
}
