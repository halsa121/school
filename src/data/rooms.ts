import { dormGradeName } from './lodging';
import { getSociety } from './societies';
import { forStaff, toiletKinds, toiletName } from './toilets';
import type { Room, RoomDef, RoomLevel, RoomLevelDef, RoomTypeId, SlotSize } from '../types';
import { GAME_CONFIG } from '../config/gameConfig';

const TR = 1_000_000;
export const MAX_ROOM_LEVEL = 10;
export const ROOM_LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const satisfies readonly RoomLevel[];

/** Nội suy một chỉ số qua ba mốc bậc 1, 5 và 10; chưa xây = 0. */
export function scaled(values: readonly number[], level: number): number {
  const [a = 0, b = a, c = b] = values;
  if (level <= 0) return 0;
  return level <= 5 ? a + ((b - a) * (level - 1)) / 4 : b + ((c - b) * (level - 5)) / 5;
}

/** Trang bị thêm ở mỗi bậc của phòng chức năng; phòng học có danh sách riêng. */
const COMMON_STEPS = ['', 'Trát lại tường, lát gạch', 'Sơn chân tường, thêm cây xanh', '', 'Quạt treo tường, rèm cửa', 'Điều hòa, trần mới', '', 'Màn hình lớn, đèn hắt', 'Trải thảm, dán giấy tường', 'Sàn đá hoa, đèn chùm'];
const WET_STEPS = COMMON_STEPS.map((step, i) => (i === 4 ? 'Quạt mới, chống nóng' : i === 8 ? 'Dán giấy tường chống ẩm' : step));
const SHED_STEPS = ['', 'Trát lại tường, kẻ vạch', 'Giá thép dựng xe', '', 'Đèn sáng, gương cầu', 'Mái mới, quạt lạnh, đánh số từng ô', '', 'Bảng điện báo chỗ trống', 'Sàn sơn chống trượt', 'Nhà xe thông minh'];
const TOILET_STEPS = ['', 'Trát tường, thay cửa và gương', 'Cửa mới, viền gạch màu', '', 'Máy sấy tay, quạt thông gió', 'Điều hòa, trần mới', '', 'Vòi cảm ứng', 'Bàn đá, hoa tươi', 'Sàn đá hoa, đèn chùm'];
const GYM_STEPS = ['', 'Đèn sân mới, kẻ lại vạch', 'Ghế xếp hai tầng', '', 'Quạt trần công nghiệp', 'Điều hòa cả nhà', '', 'Bảng điểm điện tử', 'Sàn gỗ thi đấu', 'Đạt chuẩn thi đấu cấp tỉnh'];
const GARDEN_STEPS = ['', 'Lát lối đi, xếp lại chậu', 'Giàn leo, bể nước mưa', '', 'Tưới phun sương', 'Nhà lưới có điều hòa', '', 'Màn hình đo nắng, đo ẩm', 'Góc sen đá, bướm nuôi', 'Vườn mẫu của cả tỉnh'];
const GATE_STEPS = ['', 'Trát tường, sơn cánh cổng', 'Kẻ vạch lối vào, lối ra', '', 'Đèn sáng, gương cầu', 'Mái mới, quạt lạnh', '', 'Bảng điện báo giờ', 'Sàn sơn chống trượt', 'Cổng quẹt thẻ'];
const COURT_STEPS = ['', 'Kẻ lại vạch biên', 'Ghế khán giả', '', 'Giá để bóng', 'Đèn chiếu sân', '', 'Bảng điểm điện tử', 'Viền sân mới', 'Sân chuẩn thi đấu'];
const CLASSROOM_STEPS = ['Bàn gỗ cũ, tường nứt, bảng đen', 'Trát lại tường, bảng chống lóa', 'Sơn chân tường, bình nước, tủ thuốc', 'Ốp gạch, tủ sách tự quản, rèm cửa', 'Quạt treo tường, cây xanh, giấy khen', 'Điều hòa, trần mới, đèn âm trần', 'Máy chiếu', 'Bàn ghế hiện đại, tủ cá nhân', 'Bảng tương tác thông minh', 'Phòng học chuẩn quốc tế'];

interface Plan {
  name: string;
  sign: string;
  size: SlotSize | null;
  description: string;
  functional: boolean;
  groundFloorOnly?: boolean;
  /** Tên bậc 1, 4 và 7: ba lần nội thất thay mới hẳn. */
  stages: readonly [string, string, string];
  /** Cấp trường mở bậc 1. */
  opens: number;
  /** Triệu đồng: giá xây và tổng tiền nâng từ bậc 1 lên bậc 10. */
  build: number;
  upgrades: number;
  /** Bảo trì mỗi tháng ở bậc 1, 5, 10 (triệu đồng). */
  upkeep: readonly [number, number, number];
  capacity: readonly [number, number, number];
  effect: (level: number, capacity: number) => string;
  /** Tên các bậc lẻ giữa ba đời nội thất; bỏ trống thì theo `COMMON_STEPS`. */
  steps?: readonly string[];
  /** Cấp trường tối thiểu cho từng bậc; bỏ trống thì theo `STEP_LEVELS`. */
  requires?: readonly number[];
}

const percent = (values: readonly number[], level: number) => `${Math.round(scaled(values, level))}%`;
const money = (values: readonly number[], level: number) => `${(Math.round(scaled(values, level) / 100) * 100).toLocaleString('vi-VN')} đ`;
const plus = (values: readonly number[], level: number) => (Math.round(scaled(values, level) * 10) / 10).toString().replace('.', ',');
const plus2 = (values: readonly number[], level: number) => (Math.round(scaled(values, level) * 100) / 100).toString().replace('.', ',');
const E = GAME_CONFIG.roomEffects;

/** Mỗi lần nâng tốn hơn lần trước; tổng chín lần bằng `upgrades`. */
const STEP_SHARE = [0, 0.03, 0.045, 0.06, 0.08, 0.1, 0.125, 0.155, 0.185, 0.22];

/** Mỗi bậc phòng chức năng mở sau khi có phòng bao nhiêu cấp trường. */
const STEP_LEVELS = [0, 1, 2, 3, 4, 5, 6, 8, 10, 12];

/** Ba phòng của Giai đoạn IV: lên bậc 8 được khi trường tới Cấp 19, bậc 9 và 10 ở Cấp 20. */
const SUMMIT_STEPS = { 17: [17, 17, 17, 18, 18, 18, 19, 19, 20, 20], 18: [18, 18, 18, 18, 19, 19, 19, 19, 20, 20], 19: [19, 19, 19, 19, 19, 19, 19, 19, 20, 20] } as const;
function define(id: RoomTypeId, plan: Plan): RoomDef {
  const levels = ROOM_LEVELS.map((level, i): RoomLevelDef => {
    const capacity = Math.round(scaled(plan.capacity, level));
    return {
      level,
      name: id === 'phong_hoc' ? (CLASSROOM_STEPS[i] as string) : level === 1 ? plan.stages[0] : level === 4 ? plan.stages[1] : level === 7 ? plan.stages[2] : ((plan.steps ?? COMMON_STEPS)[i] as string),
      cost: i === 0 ? plan.build * TR : Math.max(1, Math.round(plan.upgrades * (STEP_SHARE[i] ?? 0))) * TR,
      monthlyMaintenance: Math.round(scaled(plan.upkeep, level) * 20) * 50_000,
      requiredSchoolLevel: plan.requires?.[i] ?? Math.min(i <= 6 ? 19 : 20, plan.opens + (STEP_LEVELS[i] ?? 0)),
      capacity,
      effect: plan.effect(level, capacity),
    };
  });
  return { id, name: plan.name, sign: plan.sign, size: plan.size, description: plan.description, functional: plan.functional, groundFloorOnly: plan.groundFloorOnly ?? false, levels };
}

export const ROOM_DEFS: Record<RoomTypeId, RoomDef> = {
  phong_hoc: define('phong_hoc', {
    name: 'Phòng học', sign: 'LỚP', size: 'L', functional: false, opens: 1, build: 60, upgrades: 420, upkeep: [1, 1.9, 4.2], capacity: [24, 24, 24], stages: ['', '', ''],
    description: 'Nơi diễn ra các tiết học chính khóa. Mỗi lớp cần một phòng riêng.',
    effect: (lv, seats) => lv === 1 ? `Đủ bàn cho ${seats} em, chưa có gì hơn` : `Tiến bộ nhanh hơn ${percent(E.classroom, lv)}, giáo viên đỡ mệt ${percent(E.classroomStamina, lv)}${lv >= 3 ? ', bớt nghỉ ốm' : ''}${lv >= GAME_CONFIG.cooling.from ? ', có điều hòa' : ''}`,
    requires: [1, 1, 2, 3, 4, 6, 8, 11, 14, 17],
  }),
  phong_giao_vien: define('phong_giao_vien', {
    name: 'Phòng Giáo viên', sign: 'PHÒNG GIÁO VIÊN', size: 'L', functional: false, opens: 1, build: 30, upgrades: 220, upkeep: [0.6, 1.4, 3], capacity: [8, 26, 75], stages: ['Đơn sơ', 'Tiện nghi', 'Cao cấp'],
    description: 'Chỗ chấm bài, uống trà và hồi sức giữa các tiết.',
    effect: (lv) => `Hồi thêm ${plus(E.staffRecover, lv)} Độ bền mỗi ngày${lv > 1 ? `, Hài lòng giảm chậm hơn ${percent(E.staffCalm, lv)}` : ''}`,
    requires: [1, 1, 2, 4, 5, 7, 9, 11, 14, 17],
  }),
  phong_hieu_truong: define('phong_hieu_truong', {
    name: 'Phòng Hiệu trưởng', sign: 'PHÒNG HIỆU TRƯỞNG', size: 'L', functional: false, opens: 1, build: 35, upgrades: 260, upkeep: [0.4, 1.1, 2.6], capacity: [2, 4, 8], stages: ['Bàn cũ, ấm trà', 'Bộ bàn ghế tiếp khách', 'Phòng họp danh dự'],
    description: 'Nơi học sinh gõ cửa kể chuyện, phụ huynh ngồi uống trà và mọi quyết định ra đời.',
    effect: (lv) => `Trò chuyện với học sinh hiệu quả thêm ${plus(E.officeTalk, lv)} ngày${lv > 1 ? `, họp phụ huynh được lòng hơn ${percent(E.officeMeeting, lv)}` : ''}`,
    requires: [1, 1, 2, 4, 5, 7, 9, 11, 14, 17],
  }),
  nha_ve_sinh: define('nha_ve_sinh', {
    name: 'Nhà vệ sinh', sign: 'NHÀ VỆ SINH', size: 'S', functional: false, opens: 1, build: 20, upgrades: 130, upkeep: [0.5, 1, 2.2], capacity: [25, 70, 200], stages: ['Tạm ổn', 'Sạch sẽ', 'Thơm tho'],
    steps: TOILET_STEPS, description: 'Đủ bốn phòng thì chia riêng cho học sinh nam, học sinh nữ, thầy và cô; từ phòng thứ năm trở đi dành cho học sinh. Thiếu chỗ so với sĩ số thì cả trường đều khó chịu.',
    effect: (_, cap) => `Đủ cho ${cap} học sinh`,
    requires: [1, 1, 2, 4, 5, 7, 9, 11, 14, 17],
  }),
  can_tin: define('can_tin', {
    name: 'Căn tin', sign: 'CĂN TIN', size: 'L', functional: true, opens: 2, build: 35, upgrades: 320, upkeep: [1, 2.6, 6], capacity: [30, 220, 1100], stages: ['Quầy nhỏ', 'Bếp nóng', 'Nhà ăn'],
    steps: WET_STEPS, description: 'Bánh mì, trà tắc, mì trộn. Vừa no bụng vừa có thêm nguồn thu.',
    effect: (lv) => `Hạnh phúc +${plus(E.canteenJoy, lv)}, thu ${money(GAME_CONFIG.canteenIncomePerStudent, lv)} mỗi học sinh mỗi ngày`,
  }),
  san_the_duc: define('san_the_duc', {
    name: 'Sân thể dục', sign: 'SÂN THỂ DỤC', size: null, functional: true, groundFloorOnly: true, opens: 3, build: 45, upgrades: 330, upkeep: [0.7, 1.8, 4.2], capacity: [40, 200, 900], stages: ['Sân xi măng', 'Sân sơn chuẩn', 'Sân đa năng lớn'],
    steps: COURT_STEPS, description: 'Học thể dục, chơi bóng và là nơi tổ chức các ngày lễ lớn.',
    effect: (lv) => `Hạnh phúc +${plus(E.courtJoy, lv)}, học sinh bớt nghỉ ốm ${percent(E.courtHealth, lv)}`,
  }),
  thu_vien: define('thu_vien', {
    name: 'Thư viện', sign: 'THƯ VIỆN', size: 'L', functional: true, opens: 5, build: 55, upgrades: 380, upkeep: [0.9, 2.2, 5], capacity: [20, 120, 500], stages: ['Tủ sách', 'Thư viện mở', 'Thư viện số'],
    description: 'Góc yên tĩnh cho buổi chiều tự học.',
    effect: (lv) => `Tiết chiều hiệu quả hơn ${percent(E.library, lv)}, Hạnh phúc +${plus(E.libraryJoy, lv)}`,
  }),
  phong_y_te: define('phong_y_te', {
    name: 'Phòng Y tế', sign: 'PHÒNG Y TẾ', size: 'S', functional: true, opens: 6, build: 40, upgrades: 260, upkeep: [1, 2.2, 4.6], capacity: [2, 6, 16], stages: ['Tủ thuốc và giường nghỉ', 'Đủ thiết bị khám', 'Có tư vấn tâm lý'],
    steps: WET_STEPS, description: 'Một chiếc giường, một tủ thuốc và cô y tá biết hết mọi chuyện trong trường.',
    effect: (lv) => `Học sinh bớt nghỉ ốm ${percent(E.clinic, lv)}`,
  }),
  lab_tin: define('lab_tin', {
    name: 'Phòng Tin học', sign: 'PHÒNG TIN HỌC', size: 'L', functional: true, opens: 8, build: 90, upgrades: 560, upkeep: [1.8, 3.6, 7.2], capacity: [22, 48, 120], stages: ['Máy cũ', 'Máy mới', 'Xưởng lập trình'],
    description: 'Dàn máy tính cho tiết Tin và những dự án thâu trưa.',
    effect: (lv) => `Tin học, Công nghệ tiến bộ nhanh hơn ${percent(E.lab, lv)}`,
  }),
  lab_ly_hoa_sinh: define('lab_ly_hoa_sinh', {
    name: 'Phòng Thí nghiệm', sign: 'PHÒNG THÍ NGHIỆM', size: 'S', functional: true, opens: 9, build: 100, upgrades: 600, upkeep: [2, 3.8, 7.6], capacity: [22, 48, 120], stages: ['Thực hành', 'Đạt chuẩn', 'Nghiên cứu'],
    steps: WET_STEPS, description: 'Ống nghiệm, con lắc và một bộ xương tên là Tèo.',
    effect: (lv) => `Nhóm môn Tự nhiên tiến bộ nhanh hơn ${percent(E.science, lv)}`,
  }),
  phong_nghe_thuat: define('phong_nghe_thuat', {
    name: 'Phòng Âm nhạc – Mỹ thuật', sign: 'NGHỆ THUẬT', size: 'S', functional: true, opens: 12, build: 110, upgrades: 620, upkeep: [1.9, 3.8, 7.4], capacity: [22, 48, 120], stages: ['Góc sáng tạo', 'Xưởng nghệ thuật', 'Phòng thu'],
    description: 'Đàn, giá vẽ và những bản nhạc chưa đặt tên.',
    effect: (lv) => `Nhóm môn Sáng tạo tiến bộ nhanh hơn ${percent(E.lab, lv)}, Hạnh phúc +${plus(E.artJoy, lv)}`,
  }),
  phong_ngoai_ngu: define('phong_ngoai_ngu', {
    name: 'Phòng Ngoại ngữ', sign: 'NGOẠI NGỮ', size: 'L', functional: true, opens: 14, build: 130, upgrades: 680, upkeep: [2.2, 4.2, 8.2], capacity: [22, 48, 120], stages: ['Buồng nghe', 'Phòng luyện nói', 'Trung tâm khảo thí'],
    description: 'Buồng nghe nói chuẩn quốc tế.',
    effect: (lv) => `Tiếng Anh tiến bộ nhanh hơn ${percent(E.lab, lv)}`,
  }),
  ky_tuc_xa: define('ky_tuc_xa', {
    name: 'Ký túc xá', sign: 'KÝ TÚC XÁ', size: 'L', functional: true, opens: 12, build: 200, upgrades: 820, upkeep: [3.5, 6, 11], capacity: [16, 30, 60], stages: ['Giường tầng', 'Phòng bốn người', 'Căn hộ học sinh'],
    description: 'Giường tầng cho học sinh ở xa, 22:00 thầy cô Quản nhiệm đi điểm danh.',
    effect: (lv, cap) => `Uy tín lên nhanh hơn, ${cap} giường hạng ${dormGradeName(lv)}, thu ${money(GAME_CONFIG.dormIncomePerBed, lv)} mỗi giường mỗi tháng`,
  }),
  hoi_truong: define('hoi_truong', {
    name: 'Hội trường lớn', sign: 'HỘI TRƯỜNG', size: 'L', functional: true, opens: 15, build: 240, upgrades: 940, upkeep: [3.8, 6.6, 12], capacity: [100, 400, 1200], stages: ['Hội trường', 'Nhà hát trường', 'Trung tâm hội nghị'],
    description: 'Sân khấu, phông nhung và những buổi bế giảng đẫm nước mắt.',
    effect: (lv) => `Trời mưa vẫn chào cờ, học thể dục trong nhà; ngày lễ thêm ${percent(E.hall, lv)} Uy tín`,
  }),
  lan_xe: define('lan_xe', {
    name: 'Nhà xe học sinh', sign: 'NHÀ XE HỌC SINH', size: 'L', functional: false, groundFloorOnly: true, opens: 1, build: 25, upgrades: 170, upkeep: [0.4, 1, 2.4], capacity: [40, 220, 1100], stages: ['Mái tôn', 'Có chỗ xe máy', 'Trạm sạc xe điện'],
    steps: SHED_STEPS, description: 'Xe đạp xếp hàng ngay ngắn, chiếc nào cũng có một bí mật trong giỏ.',
    effect: (lv) => `Thu ${money(GAME_CONFIG.parkingIncomePerStudent, lv)} mỗi học sinh mỗi ngày tiền gửi xe`,
    requires: [1, 1, 2, 4, 5, 7, 9, 11, 14, 17],
  }),
  lan_xe_gv: define('lan_xe_gv', {
    name: 'Nhà xe giáo viên', sign: 'NHÀ XE GIÁO VIÊN', size: 'S', functional: false, groundFloorOnly: true, opens: 1, build: 18, upgrades: 110, upkeep: [0.2, 0.6, 1.4], capacity: [16, 40, 90], stages: ['Mái tôn', 'Có tủ mũ bảo hiểm', 'Trạm sạc xe điện'],
    steps: SHED_STEPS, description: 'Xe của thầy cô để riêng một chỗ, có bóng mát và không ai đụng xước.',
    effect: (lv, cap) => `Đủ chỗ cho ${cap} xe${lv > 1 ? `, thầy cô giảm Hài lòng chậm hơn ${percent(E.shadeCalm, lv)}` : ''}`,
    requires: [1, 1, 2, 4, 5, 7, 9, 11, 14, 17],
  }),
  phong_doan: define('phong_doan', {
    name: 'Phòng Sinh hoạt Đoàn – Hội & Phong trào', sign: 'ĐOÀN – HỘI', size: 'L', functional: true, opens: 6, build: 50, upgrades: 340, upkeep: [0.8, 2, 4.4], capacity: [20, 60, 160], stages: ['Bàn họp, cờ Đoàn', 'Góc phong trào', 'Nhà Đoàn'],
    description: 'Băng rôn cuộn trong góc, trống lân trên nóc tủ và cuộc họp nào cũng kéo dài thêm mười phút.',
    effect: (lv) => `Sinh hoạt chi đoàn, lao động, Tháng Thanh niên gắn bó hơn ${percent(E.unionLift, lv)}, Hạnh phúc +${plus(E.unionJoy, lv)}`,
  }),
  phong_giao_vu: define('phong_giao_vu', {
    name: 'Phòng Giáo vụ & In ấn Đề thi', sign: 'GIÁO VỤ', size: 'S', functional: true, opens: 7, build: 60, upgrades: 380, upkeep: [1, 2.2, 4.8], capacity: [2, 5, 12], stages: ['Máy in cũ', 'Hai máy photocopy', 'Trung tâm khảo thí'],
    description: 'Tiếng máy in chạy suốt mùa thi. Tủ đề khóa hai lớp, chìa nằm ở hai người.',
    effect: (lv) => `Giáo viên đỡ mệt ${percent(E.paperEase, lv)}, bài thi chung cộng ${plus2(E.examMarks, lv)} điểm nhờ đề rõ, coi thi nghiêm`,
  }),
  phong_quoc_phong: define('phong_quoc_phong', {
    name: 'Phòng Giáo dục Quốc phòng & An ninh', sign: 'QUỐC PHÒNG', size: 'L', functional: true, opens: 8, build: 80, upgrades: 460, upkeep: [1.2, 2.6, 5.4], capacity: [22, 48, 120], stages: ['Tủ mô hình', 'Sa bàn và mũ cối', 'Phòng mô phỏng'],
    description: 'Bản đồ biển đảo treo kín tường, ba lô xếp thẳng như kẻ chỉ.',
    effect: (lv) => `Quốc phòng & An ninh tiến bộ nhanh hơn ${percent(E.defence, lv)}, Hạnh kiểm nhích lên mức +${plus(E.defenceConduct, lv)}`,
  }),
  phong_phat_thanh: define('phong_phat_thanh', {
    name: 'Phòng Phát thanh Học đường', sign: 'PHÁT THANH', size: 'S', functional: true, opens: 9, build: 70, upgrades: 420, upkeep: [1, 2.4, 5], capacity: [2, 5, 10], stages: ['Micrô và loa thùng', 'Phòng thu nhỏ', 'Đài của trường'],
    description: 'Giờ ra chơi có nhạc, có lời nhắn, và luôn có một bạn đọc nhầm tên lớp.',
    effect: (lv) => `Hạnh phúc +${plus(E.radioJoy, lv)}`,
  }),
  phong_tam_ly: define('phong_tam_ly', {
    name: 'Phòng Tham vấn Tâm lý Học đường', sign: 'THAM VẤN', size: 'S', functional: true, opens: 10, build: 90, upgrades: 520, upkeep: [1.4, 3, 6], capacity: [2, 6, 14], stages: ['Hai ghế và hộp khăn giấy', 'Góc riêng yên tĩnh', 'Trung tâm tham vấn'],
    description: 'Cửa lúc nào cũng khép hờ. Chuyện nói ở đây thì ở lại đây.',
    effect: (lv) => `Chuyện xích mích, vi phạm ít đi ${percent(E.counsel, lv)}, Hạnh phúc +${plus(E.counselJoy, lv)}`,
  }),
  phong_doi_tuyen: define('phong_doi_tuyen', {
    name: 'Phòng Ôn luyện Đội tuyển', sign: 'ĐỘI TUYỂN', size: 'L', functional: true, opens: 11, build: 120, upgrades: 640, upkeep: [1.8, 3.8, 7.6], capacity: [24, 40, 80], stages: ['Bàn dài, đề photo', 'Tủ sách chuyên', 'Lò luyện huy chương'],
    description: 'Bảng chưa bao giờ sạch phấn. Sáu giờ tối đèn vẫn sáng.',
    effect: (lv) => `Mỗi bài thi Học sinh Giỏi cộng ${plus2(E.coach, lv)} điểm`,
  }),
  xuong_cong_nghe: define('xuong_cong_nghe', {
    name: 'Xưởng Thực hành Công nghệ & Sáng tạo', sign: 'XƯỞNG SÁNG TẠO', size: 'L', functional: true, opens: 12, build: 150, upgrades: 760, upkeep: [2.4, 4.6, 8.8], capacity: [22, 48, 120], stages: ['Bàn mộc, mỏ hàn', 'Máy in 3D', 'Xưởng chế tạo'],
    description: 'Con rô bốt đi được ba bước rồi ngã. Hôm qua nó mới đi được hai bước.',
    effect: (lv) => `Tin học, Công nghệ và nhóm môn Sáng tạo tiến bộ nhanh hơn ${percent(E.workshop, lv)}`,
  }),
  vuon_sinh_hoc: define('vuon_sinh_hoc', {
    name: 'Vườn Sinh học Sân thượng', sign: 'VƯỜN SINH HỌC', size: 'L', functional: true, opens: 13, build: 130, upgrades: 660, upkeep: [1.6, 3.4, 6.8], capacity: [22, 48, 120], stages: ['Chậu cây các lớp', 'Nhà lưới', 'Vườn thí nghiệm'],
    steps: GARDEN_STEPS, description: 'Cà chua lớp nào lớp nấy tưới, quả chín thì không ai nhận là mình hái.',
    effect: (lv) => `Sinh học và nhóm môn Tự nhiên tiến bộ nhanh hơn ${percent(E.garden, lv)}, Hạnh phúc +${plus(E.gardenJoy, lv)}`,
  }),
  phong_truyen_thong: define('phong_truyen_thong', {
    name: 'Phòng Truyền thống & Trưng bày Thành tích', sign: 'TRUYỀN THỐNG', size: 'L', functional: true, opens: 14, build: 150, upgrades: 700, upkeep: [1.4, 3, 6], capacity: [20, 60, 160], stages: ['Tủ kính và ảnh cũ', 'Tường danh dự', 'Bảo tàng nhỏ của trường'],
    description: 'Ảnh khóa đầu tiên treo giữa tường. Ai về thăm cũng đứng tìm mặt mình.',
    effect: (lv) => `Uy tín hướng tới mức cao hơn ${plus(E.heritage, lv)}, cựu học sinh về tặng trường nhiều hơn ${percent(E.heritageGift, lv)}`,
  }),
  phong_nghien_cuu: define('phong_nghien_cuu', {
    name: 'Phòng Thí nghiệm & Nghiên cứu Chuẩn Quốc tế', sign: 'NGHIÊN CỨU', size: 'L', functional: true, opens: 17, build: 1200, upgrades: 4200, upkeep: [9, 17, 30], capacity: [12, 24, 40], stages: ['Bàn đá, tủ hút khí', 'Thiết bị đo chuẩn', 'Phòng nghiên cứu liên trường'],
    description: 'Nơi các em nhận ra làm lại lần thứ hai mươi cũng là làm khoa học.', requires: SUMMIT_STEPS[17],
    effect: (lv) => `Đủ điều kiện dự Hội thi Khoa học Kỹ thuật Quốc tế, đề tài hoàn thiện nhanh hơn ${percent(E.world.lab, lv)}`,
  }),
  nha_hat: define('nha_hat', {
    name: 'Hội trường Lớn, Nhà hát Học đường', sign: 'NHÀ HÁT', size: 'L', functional: true, opens: 18, build: 1500, upgrades: 4800, upkeep: [11, 20, 36], capacity: [300, 800, 1500], stages: ['Sân khấu gỗ', 'Âm thanh, ánh sáng', 'Nhà hát nghìn chỗ'],
    description: 'Rèm nhung kéo ra, cả nghìn cặp mắt chờ câu đầu tiên.', requires: SUMMIT_STEPS[18],
    effect: (lv) => `Đủ chỗ đăng cai sự kiện lớn và Đại lễ, Hạnh phúc +${plus(E.world.stage, lv)}`,
  }),
  nha_khach: define('nha_khach', {
    name: 'Khu Nhà khách Chuyên gia & Đoàn Giao lưu', sign: 'NHÀ KHÁCH', size: 'L', functional: true, opens: 19, build: 1300, upgrades: 4500, upkeep: [10, 18, 32], capacity: [8, 20, 48], stages: ['Phòng nghỉ gọn gàng', 'Khu nghỉ có bếp chung', 'Nhà khách quốc tế'],
    description: 'Khách ở xa tới, sáng mở cửa sổ là nghe tiếng trống vào học.', requires: SUMMIT_STEPS[19],
    effect: (lv) => `Đón đoàn trường kết nghĩa và chuyên gia, mời chuyên gia rẻ hơn ${percent(E.world.guest, lv)}`,
  }),
  nha_the_chat: define('nha_the_chat', {
    name: 'Nhà Thể chất Đa năng', sign: 'NHÀ THỂ CHẤT', size: 'L', functional: true, opens: 16, build: 850, upgrades: 1600, upkeep: [6, 10, 18], capacity: [200, 500, 1200], stages: ['Nhà tập mái cao', 'Sân trong nhà', 'Nhà thi đấu'],
    steps: GYM_STEPS, description: 'Mưa bão hay nắng cháy, bóng vẫn nảy đều trong nhà.', requires: [16, 16, 16, 16, 16, 16, 16, 17, 18, 19],
    effect: (lv) => `Thể dục, Quốc phòng và mọi buổi tập không còn sợ mưa nắng; Hạnh phúc +${plus(E.gymJoy, lv)}, học sinh bớt nghỉ ốm ${percent(E.courtHealth, lv)}`,
  }),
  cong_phu: define('cong_phu', {
    name: 'Cổng phụ', sign: 'CỔNG PHỤ', size: 'S', functional: false, groundFloorOnly: true, opens: 6, build: 60, upgrades: 520, upkeep: [0.6, 1.6, 3.6], capacity: [110, 260, 480], stages: ['Cánh cổng sắt', 'Hai lối vào ra', 'Cổng tự động'],
    steps: GATE_STEPS, description: 'Thêm một lối vào ở phía bên kia dãy nhà. Cổng nào cũng cần một bác bảo vệ.',
    effect: (_, cap) => `Mỗi sáng đón thêm được ${cap} em`,
  }),
  phong_clb: define('phong_clb', {
    name: 'Phòng câu lạc bộ', sign: 'PHÒNG CÂU LẠC BỘ', size: 'S', functional: false, opens: 11, build: 120, upgrades: 900, upkeep: [1.2, 2.6, 5.4], capacity: [14, 20, 30], stages: ['Đồ góp, đồ cũ', 'Đủ đồ nghề', 'Như phòng chuyên nghiệp'],
    description: 'Phòng trống chờ một câu lạc bộ dọn vào. Mỗi câu lạc bộ một phòng, được xây nhiều phòng.',
    effect: (lv, seats) => `Câu lạc bộ có ${seats} chỗ${lv >= GAME_CONFIG.cooling.from ? ', có điều hòa' : ''}`,
    requires: [11, 11, 12, 12, 13, 14, 15, 16, 17, 18],
  }),
};

/** Nhà Thể chất là đời sau của Sân thể dục nên chỗ nào cần Sân thể dục thì nó cũng tính. */
export const countsAs = (type: RoomTypeId, wanted: RoomTypeId): boolean => type === wanted || (type === 'nha_the_chat' && wanted === 'san_the_duc');
/** Phòng trong nhà đã có điều hòa chưa. */
export const cooled = (room: { type: RoomTypeId; level: number }): boolean => ROOM_DEFS[room.type].size !== null && !room.type.startsWith('lan_xe') && room.type !== 'cong_phu' && room.level >= GAME_CONFIG.cooling.from;

export const ROOM_TYPE_IDS = Object.keys(ROOM_DEFS) as RoomTypeId[];
export const roomLevelDef = (type: RoomTypeId, level: number): RoomLevelDef => ROOM_DEFS[type].levels[Math.max(0, Math.min(MAX_ROOM_LEVEL, level) - 1)] as RoomLevelDef;

/** Chín phòng có sẵn khi mở trường. Tầng 1 là sảnh và hai nhà xe; Tầng 2: phòng Hiệu trưởng, phòng giáo viên, hai nhà vệ sinh của thầy cô; Tầng 3: lớp 10A1, hai nhà vệ sinh của học sinh. Thứ tự bốn nhà vệ sinh quyết định phòng nào dành cho ai. */
export const STARTING_ROOMS: readonly Room[] = (
  [['phong_hieu_truong', 't2-1'], ['phong_giao_vien', 't2-2'], ['lan_xe', 't1-2'], ['nha_ve_sinh', 't3-3'], ['phong_hoc', 't3-1'], ['lan_xe_gv', 't1-3'], ['nha_ve_sinh', 't3-4'], ['nha_ve_sinh', 't2-3'], ['nha_ve_sinh', 't2-4']] as const
).map(([type, slot], i): Room => ({ id: `phong-${i + 1}`, type, level: 1, slot, classId: type === 'phong_hoc' ? GAME_CONFIG.firstClassId : null, builtOn: GAME_CONFIG.startDate }));

/** Phòng mượn hình vẽ và chỗ đứng của phòng khác, chờ có hình riêng. */
const BORROWED: Partial<Record<RoomTypeId, RoomTypeId>> = { phong_nghien_cuu: 'xuong_cong_nghe', nha_hat: 'hoi_truong', nha_khach: 'ky_tuc_xa' };
export const artType = (type: RoomTypeId): RoomTypeId => BORROWED[type] ?? type;
/** Chữ trên biển phòng trong khuôn viên; `look` là biến thể hình của phòng. */
export function getRoomSign(room: Room, look?: string): string {
  if (room.type === 'nha_ve_sinh') return toiletName(look).sign;
  return room.type === 'phong_hoc' ? (room.classId ? `LỚP ${room.classId}` : 'PHÒNG HỌC TRỐNG') : room.club ? getSociety(room.club).sign : ROOM_DEFS[room.type].sign;
}

/** Tên phòng; đưa cả danh sách phòng thì nhà vệ sinh ghi rõ dành cho ai. */
export function getRoomTitle(room: Room, rooms?: readonly Room[]): string {
  const def = ROOM_DEFS[room.type];
  if (rooms && room.type === 'nha_ve_sinh') return toiletName(toiletKinds(rooms).get(room.id)).title;
  if (room.club) return `Phòng ${getSociety(room.club).name}`;
  return room.classId ? `${def.name} ${room.classId}` : def.name;
}

/** Một phòng của thầy cô rộng rãi hơn nên đủ chỗ cho ít người hơn. */
const STAFF_SHARE = 4;
const seatsIn = (kind: string | undefined, level: number): number => { const { capacity } = roomLevelDef('nha_ve_sinh', level); return forStaff(kind) ? Math.round(capacity / STAFF_SHARE) : capacity; };
/** Nhà vệ sinh của trường đủ chỗ cho bao nhiêu học sinh, bao nhiêu thầy, bao nhiêu cô. Phòng thầy cô dùng chung thì chia đôi. */
export function toiletSeats(rooms: readonly Room[]): { students: number; nam: number; nu: number } {
  const seats = { students: 0, nam: 0, nu: 0 }, kinds = toiletKinds(rooms);
  for (const room of rooms) {
    const kind = kinds.get(room.id), n = kind ? seatsIn(kind, room.level) : 0;
    if (!kind) continue;
    if (!forStaff(kind)) seats.students += n;
    else if (kind === 'gv_chung') { seats.nam += n / 2; seats.nu += n / 2; } else seats[kind === 'gv_nam' ? 'nam' : 'nu'] += n;
  }
  return seats;
}
/** Tác dụng của phòng này ở một bậc bất kỳ. */
export function roomEffect(room: Room, rooms: readonly Room[], level: number): string {
  const kind = room.type === 'nha_ve_sinh' ? toiletKinds(rooms).get(room.id) : undefined;
  return forStaff(kind) ? `Đủ cho ${seatsIn(kind, level)} thầy cô, đỡ mệt sau giờ dạy` : roomLevelDef(room.type, level).effect;
}
