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
const COMMON_STEPS = ['', 'Trát lại tường, lát gạch', 'Sơn chân tường, thêm cây xanh', '', 'Quạt treo tường, rèm cửa', 'Trần mới, đèn âm trần', '', 'Màn hình lớn, đèn hắt', 'Trải thảm, dán giấy tường', 'Sàn đá hoa, đèn chùm'];
const WET_STEPS = COMMON_STEPS.map((step, i) => (i === 4 ? 'Quạt mới, chống nóng' : i === 8 ? 'Dán giấy tường chống ẩm' : step));
const SHED_STEPS = ['', 'Trát lại tường, kẻ vạch', 'Giá thép dựng xe', '', 'Đèn sáng, gương cầu', 'Mái mới, đánh số từng ô', '', 'Bảng điện báo chỗ trống', 'Sàn sơn chống trượt', 'Nhà xe thông minh'];
const TOILET_STEPS = ['', 'Trát tường, thay cửa và gương', 'Cửa mới, viền gạch màu', '', 'Máy sấy tay, quạt thông gió', 'Trần mới, đèn âm trần', '', 'Vòi cảm ứng', 'Bàn đá, hoa tươi', 'Sàn đá hoa, đèn chùm'];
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
const E = GAME_CONFIG.roomEffects;

/** Mỗi lần nâng tốn hơn lần trước; tổng chín lần bằng `upgrades`. */
const STEP_SHARE = [0, 0.03, 0.045, 0.06, 0.08, 0.1, 0.125, 0.155, 0.185, 0.22];

/** Mỗi bậc phòng chức năng mở sau khi có phòng bao nhiêu cấp trường. */
const STEP_LEVELS = [0, 1, 2, 3, 4, 5, 6, 8, 10, 12];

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
    name: 'Phòng học', sign: 'LỚP', size: 'L', functional: false, opens: 1, build: 60, upgrades: 420, upkeep: [1, 1.9, 4.2], capacity: [20, 22, 24], stages: ['', '', ''],
    description: 'Nơi diễn ra các tiết học chính khóa. Mỗi lớp cần một phòng riêng.',
    effect: (lv, seats) => lv === 1 ? `Đủ bàn cho ${seats} em, chưa có gì hơn` : `Tiến bộ nhanh hơn ${percent(E.classroom, lv)}, giáo viên đỡ mệt ${percent(E.classroomStamina, lv)}${lv >= 3 ? ', bớt nghỉ ốm' : ''}${lv >= 5 ? ', không sợ nóng' : ''}`,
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
    name: 'Nhà vệ sinh', sign: 'NHÀ VỆ SINH', size: 'S', functional: false, opens: 1, build: 20, upgrades: 130, upkeep: [0.5, 1, 2.2], capacity: [25, 70, 160], stages: ['Tạm ổn', 'Sạch sẽ', 'Thơm tho'],
    steps: TOILET_STEPS, description: 'Thiếu nhà vệ sinh so với sĩ số thì cả trường đều khó chịu. Được xây nhiều phòng.',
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
    name: 'Ký túc xá', sign: 'KÝ TÚC XÁ', size: 'L', functional: true, opens: 15, build: 200, upgrades: 820, upkeep: [3.5, 6, 11], capacity: [16, 30, 60], stages: ['Giường tầng', 'Phòng bốn người', 'Căn hộ học sinh'],
    description: 'Giường tầng cho học sinh ở xa.',
    effect: (lv, cap) => `Uy tín lên nhanh hơn, thu ${money(GAME_CONFIG.dormIncomePerBed, lv)} mỗi giường mỗi tháng, ${cap} giường`,
  }),
  hoi_truong: define('hoi_truong', {
    name: 'Hội trường lớn', sign: 'HỘI TRƯỜNG', size: 'L', functional: true, opens: 15, build: 240, upgrades: 940, upkeep: [3.8, 6.6, 12], capacity: [100, 400, 1200], stages: ['Hội trường', 'Nhà hát trường', 'Trung tâm hội nghị'],
    description: 'Sân khấu, phông nhung và những buổi bế giảng đẫm nước mắt.',
    effect: (lv) => `Trời mưa vẫn chào cờ, học thể dục trong nhà; ngày lễ thêm ${percent(E.hall, lv)} Uy tín`,
  }),
  lan_xe: define('lan_xe', {
    name: 'Lán xe', sign: 'NƠI GỬI XE', size: 'S', functional: false, groundFloorOnly: true, opens: 1, build: 25, upgrades: 170, upkeep: [0.4, 1, 2.4], capacity: [40, 220, 1100], stages: ['Mái tôn', 'Có chỗ xe máy', 'Trạm sạc xe điện'],
    steps: SHED_STEPS, description: 'Xe đạp xếp hàng ngay ngắn, chiếc nào cũng có một bí mật trong giỏ.',
    effect: (lv) => `Thu ${money(GAME_CONFIG.parkingIncomePerStudent, lv)} mỗi học sinh mỗi ngày tiền gửi xe`,
    requires: [1, 1, 2, 4, 5, 7, 9, 11, 14, 17],
  }),
};

export const ROOM_TYPE_IDS = Object.keys(ROOM_DEFS) as RoomTypeId[];
export const roomLevelDef = (type: RoomTypeId, level: number): RoomLevelDef => ROOM_DEFS[type].levels[Math.max(0, Math.min(MAX_ROOM_LEVEL, level) - 1)] as RoomLevelDef;

/** Năm phòng có sẵn khi mở trường. Tầng 1: phòng Hiệu trưởng, phòng giáo viên, lán xe, nhà vệ sinh. Tầng 2: lớp 10A1. */
export const STARTING_ROOMS: readonly Room[] = (
  [['phong_hieu_truong', 't1-1'], ['phong_giao_vien', 't1-2'], ['lan_xe', 't1-3'], ['nha_ve_sinh', 't1-4'], ['phong_hoc', 't2-1']] as const
).map(([type, slot], i): Room => ({ id: `phong-${i + 1}`, type, level: 1, slot, classId: type === 'phong_hoc' ? GAME_CONFIG.firstClassId : null, builtOn: GAME_CONFIG.startDate }));

/** Chữ trên biển phòng trong khuôn viên. */
export function getRoomSign(room: Room): string {
  return room.type === 'phong_hoc' ? (room.classId ? `LỚP ${room.classId}` : 'PHÒNG HỌC TRỐNG') : ROOM_DEFS[room.type].sign;
}

export function getRoomTitle(room: Room): string {
  const def = ROOM_DEFS[room.type];
  return room.classId ? `${def.name} ${room.classId}` : def.name;
}
