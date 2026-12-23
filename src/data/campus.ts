import type { DormRank, HallId, LandKind } from '../types';

const TR = 1_000_000;
/** Cấp trường bắt đầu được mua đất và mở khu Ký túc xá. */
export const CAMPUS_LEVEL = 12;

export interface RankDef {
  id: DormRank;
  name: string;
  /** Số em một phòng. */
  beds: number;
  /** Cấp trường mở hạng này. */
  level: number;
  build: number;
  /** Tiền điện nước, bảo trì một phòng mỗi tháng. */
  upkeep: number;
  /** Phí nội trú một em mỗi tháng, gồm ba bữa ăn. */
  fee: number;
  /** Rèn luyện tối thiểu khi xét duyệt. */
  conduct: number;
  gear: readonly string[];
  /** Dùng Phòng tắm chung của tầng. */
  sharedBath: boolean;
  /** Dùng Khu phơi đồ và Khu Giặt ủi chung. */
  sharedLaundry: boolean;
  hotProof: boolean;
  /** Không phải tắm nước lạnh ngày rét. */
  warmBath: boolean;
  dampProof: boolean;
  /** Dễ chịu nền của phòng. */
  comfort: number;
  /** Hệ số tự học buổi tối. */
  study: number;
  /** Tình bạn cùng phòng lớn thêm mỗi đêm. */
  bond: number;
  /** Hệ số ốm. */
  sick: number;
  fame: number;
  effect: string;
}
export const DORM_RANKS: readonly RankDef[] = [
  { id: 'pho_thong', name: 'Phổ thông', beds: 8, level: 12, build: 170 * TR, upkeep: 2.4 * TR, fee: 1.3 * TR, conduct: 45, sharedBath: true, sharedLaundry: true, hotProof: false, warmBath: false, dampProof: false, comfort: 0, study: 0.85, bond: 0.5, sick: 1.05, fame: 0.05,
    gear: ['Giường tầng sắt', 'Bàn học dài dùng chung', 'Tủ đồ sắt', 'Quạt trần'], effect: 'Phí thấp nhất, đông bạn nên mau thân; ngày nắng nóng và rét đậm khá vất vả' },
  { id: 'kha', name: 'Khá', beds: 6, level: 13, build: 230 * TR, upkeep: 3.6 * TR, fee: 1.9 * TR, conduct: 48, sharedBath: true, sharedLaundry: true, hotProof: true, warmBath: false, dampProof: false, comfort: 0.7, study: 1, bond: 0.45, sick: 1, fame: 0.08,
    gear: ['Giường tầng có rèm che', 'Bàn học riêng, đèn học', 'Tủ cá nhân có khóa', 'Điều hòa 1 chiều, quạt thông gió'], effect: 'Hết lo nắng nóng, có góc riêng để ngủ và học; vẫn xếp hàng Phòng tắm chung giờ cao điểm' },
  { id: 'tieu_chuan', name: 'Tiêu chuẩn', beds: 4, level: 14, build: 340 * TR, upkeep: 6 * TR, fee: 3.2 * TR, conduct: 50, sharedBath: false, sharedLaundry: true, hotProof: true, warmBath: true, dampProof: false, comfort: 1.6, study: 1.1, bond: 0.42, sick: 0.92, fame: 0.12,
    gear: ['Giường tầng liền tủ và giá sách', 'Bàn học rộng, đèn chống cận', 'Máy lọc nước nóng lạnh', 'Điều hòa 1 chiều', 'Phòng tắm khép kín có bình nóng lạnh'], effect: 'Không phải xếp hàng phòng tắm, ít lỡ bữa sáng; chỉ còn lo quần áo lâu khô mùa ẩm' },
  { id: 'cao_cap', name: 'Cao cấp', beds: 2, level: 15, build: 380 * TR, upkeep: 7 * TR, fee: 5.4 * TR, conduct: 52, sharedBath: false, sharedLaundry: false, hotProof: true, warmBath: true, dampProof: true, comfort: 2.8, study: 1.2, bond: 0.75, sick: 0.85, fame: 0.3,
    gear: ['Hai giường đơn riêng biệt', 'Bàn học rộng, giá sách lớn', 'Tủ lạnh nhỏ dùng chung', 'Điều hòa, máy sưởi, máy hút ẩm', 'Phòng tắm tách khu khô và ướt', 'Máy giặt riêng, khu phơi riêng'], effect: 'Nóng, rét hay nồm ẩm đều dễ chịu; hai bạn cùng phòng thân nhau rất nhanh, Uy tín tăng' },
  { id: 'dac_biet', name: 'Đặc biệt', beds: 1, level: 16, build: 330 * TR, upkeep: 6.4 * TR, fee: 8.6 * TR, conduct: 55, sharedBath: false, sharedLaundry: false, hotProof: true, warmBath: true, dampProof: true, comfort: 3.2, study: 1.45, bond: 0, sick: 0.6, fame: 0.35,
    gear: ['Giường đơn lớn, phòng cách âm', 'Bàn ghế học tiêu chuẩn', 'Tủ lạnh riêng, góc pha nước ấm', 'Điều hòa, máy sưởi, máy lọc không khí', 'Phòng tắm có đèn sưởi', 'Máy giặt sấy, khu phơi riêng'], effect: 'Tự học buổi tối hiệu quả nhất, ít ốm nhất; ở một mình nên chậm thân bạn hơn' },
];
export const rankDef = (id: DormRank): RankDef => DORM_RANKS.find((r) => r.id === id) as RankDef;
export const isRank = (id: unknown): id is DormRank => DORM_RANKS.some((r) => r.id === id);

export interface HallDef {
  id: HallId;
  name: string;
  sign: string;
  /** Ô ở tầng trệt; khu ngoài trời thì nằm trong sân. */
  slot: number;
  outdoor?: true;
  build: number;
  upkeep: number;
  /** Số em phục vụ thoải mái ở bậc 1 và mỗi bậc cao hơn. */
  serves: readonly [number, number];
  effect: (level: number) => string;
}
export const HALLS: readonly HallDef[] = [
  { id: 'truc', name: 'Phòng Trực quản nhiệm và Y tế đêm', sign: 'PHÒNG TRỰC', slot: 1, build: 90 * TR, upkeep: 2 * TR, serves: [60, 30], effect: (lv) => `22:00 điểm danh, bớt ${30 + lv * 5}% chuyện vi phạm ban đêm; tủ thuốc xử lý kịp ca sốt, đau bụng nửa đêm` },
  { id: 'nha_an', name: 'Nhà ăn Ký túc xá', sign: 'NHÀ ĂN', slot: 2, build: 200 * TR, upkeep: 4 * TR, serves: [40, 22], effect: () => 'Phục vụ ba bữa Sáng, Trưa, Tối cho mọi hạng phòng' },
  { id: 'tu_hoc', name: 'Phòng Tự học chung', sign: 'TỰ HỌC', slot: 3, build: 130 * TR, upkeep: 2 * TR, serves: [24, 14], effect: (lv) => `19:30 đến 22:00 và cuối tuần: học nhóm hiệu quả thêm ${10 + lv * 4}%, dễ lộ tiềm năng, quen bạn khác phòng` },
  { id: 'sinh_hoat', name: 'Phòng Sinh hoạt chung', sign: 'SINH HOẠT CHUNG', slot: 4, build: 120 * TR, upkeep: 1.8 * TR, serves: [24, 14], effect: (lv) => `Vui hơn sau bữa tối; tân sinh lớp 10 hết nhớ nhà sau ${Math.max(8, 45 - lv * 4)} ngày` },
  { id: 'giat_ui', name: 'Khu Giặt ủi chung', sign: 'GIẶT ỦI', slot: 5, build: 100 * TR, upkeep: 2.6 * TR, serves: [36, 20], effect: (lv) => (lv >= 6 ? 'Có máy sấy: quần áo khô ráo cả mùa mưa, mùa nồm' : 'Đỡ giặt tay ngày rét; từ bậc 6 có máy sấy') },
  { id: 'tap_hoa', name: 'Quầy Tạp hóa Ký túc xá', sign: 'TẠP HÓA', slot: 6, build: 70 * TR, upkeep: 1 * TR, serves: [50, 30], effect: (lv) => `Bán sáng sớm, chiều tối và giữa giờ tự học; bớt ${30 + lv * 4}% chuyện trốn ra ngoài mua đồ` },
  { id: 'phoi_do', name: 'Khu phơi đồ chung', sign: 'PHƠI ĐỒ', slot: 0, outdoor: true, build: 30 * TR, upkeep: 0.4 * TR, serves: [40, 24], effect: () => 'Dây phơi cho ba hạng Phổ thông, Khá và Tiêu chuẩn' },
  { id: 'san', name: 'Sân chơi nội khu', sign: 'SÂN NỘI KHU', slot: 0, outdoor: true, build: 140 * TR, upkeep: 1.4 * TR, serves: [40, 25], effect: (lv) => `Thể dục sáng, chơi bóng chiều: bớt ${6 + lv * 2}% nghỉ ốm; có chỗ cho CLB Khám phá Thiên nhiên và Thiên văn` },
];
export const hallDef = (id: HallId): HallDef => HALLS.find((h) => h.id === id) as HallDef;
export const isHall = (id: unknown): id is HallId => HALLS.some((h) => h.id === id);

/** Phòng tắm và vệ sinh chung của một tầng, khu Nam và khu Nữ riêng. */
export const BATH = {
  build: 100 * TR, upkeep: 2.2 * TR,
  /** Số em dùng thoải mái ở từng bậc. */
  serves: [14, 18, 22, 32, 40, 46, 54, 62, 74, 88],
  /** Từ bậc này có bình nóng lạnh. */
  hot: 6, fresh: 9,
  stage: (level: number): string => (level >= 9 ? 'Hiện đại, sạch lâu' : level >= 6 ? 'Có bình nóng lạnh' : level >= 4 ? 'Thêm buồng tắm' : 'Ít buồng, chỉ có nước lạnh'),
} as const;
/** Nâng lên bậc n tốn bao nhiêu lần tiền xây ban đầu, và cần Cấp trường mấy. */
export const STEP_COST = [1, 0.35, 0.45, 0.6, 0.75, 1, 1.15, 1.3, 1.5, 1.8] as const;
export const STEP_LEVEL = [12, 12, 12, 12, 13, 13, 14, 15, 16, 17] as const;

export interface LandDef { id: LandKind; name: string; /** Số tầng phòng ở tối đa, chưa kể tầng trệt. */ floors: number; price: number; frame: number; note: string }
export const LANDS: readonly LandDef[] = [
  { id: 'gan', name: 'Đất gần trường', floors: 3, price: 2_400 * TR, frame: 260 * TR, note: 'Đi bộ sang trường, chưa cần xe buýt' },
  { id: 'xa', name: 'Đất xa trường', floors: 5, price: 1_150 * TR, frame: 340 * TR, note: 'Rộng rãi, phải có xe buýt đưa đón' },
];
export const landDef = (id: LandKind): LandDef => LANDS.find((l) => l.id === id) as LandDef;
/** Mỗi tầng phòng ở có chừng này phòng, cạnh ô Phòng tắm chung. */
export const ROOMS_PER_FLOOR = 5;
export const MAX_LANDS = 3;
export const PLOT_NAMES: Record<LandKind, readonly string[]> = {
  gan: ['Lô đất sau chợ', 'Bãi đất trống cuối phố', 'Khu vườn cũ cạnh trường', 'Nền xưởng gỗ cũ', 'Lô góc ngã ba'],
  xa: ['Khu đất ven sông', 'Đồi thông ngoại ô', 'Lô đất cạnh đường vành đai', 'Vườn cây ăn trái cũ', 'Khu đất gần bến xe', 'Bãi đất đầu làng'],
};

export interface BusDef { seats: 29 | 45; name: string; price: number; monthly: number }
export const BUSES: readonly BusDef[] = [
  { seats: 29, name: 'Xe buýt 29 chỗ', price: 780 * TR, monthly: 13 * TR },
  { seats: 45, name: 'Xe buýt 45 chỗ', price: 1_250 * TR, monthly: 18 * TR },
];
