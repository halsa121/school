import type { TaskId } from '../data/activities';
import type { Room, RoomTypeId, SlotSize } from '../types';

/**
 * Hình học thế giới, dùng chung cho mô phỏng nhân vật và phần vẽ. Đơn vị: pixel thế giới.
 * Tòa nhà cắt lớp cao tối đa 15 tầng, dài tối đa 20 ô; mỗi ô (slot) chứa đúng một phòng.
 * Mặt đất cố định ở `groundY`, xây cao thì thế giới mở lên phía số âm, xây dài thì mở sang phải.
 */
export const ROOM_H = 160;
/** Hành lang chạy dọc trước các phòng: mặt sàn sâu bao nhiêu và gờ sàn dày bao nhiêu. */
export const WALKWAY = 38;
export const EDGE = 11;
export const SLAB = WALKWAY + EDGE;
export const FLOOR_STRIDE = ROOM_H + SLAB;
/** Đường chân tường sau và độ thụt của hai tường bên trong phòng phối cảnh. */
export const FLOOR_LINE = 104;
export const INSET = 26;
export const SLOT_WIDTH: Record<SlotSize, number> = { L: 300, S: 200 };

export const WORLD = {
  height: 870,
  /** Mép dưới của các phòng tầng 1. */
  groundY: 700,
  /** Vỉa hè trước tòa nhà, nơi NPC đi lại. */
  walkY: 722,
  roadY: 742,
  /** Mép dưới của lòng đường. */
  roadBottom: 836,
  /** Mép trên của sân lát gạch. */
  yardTop: 384,
  corridorX: 600,
  corridorW: 155,
  roomsX: 764,
  gateX: 118,
  flagX: 300,
} as const;

export const MAX_FLOORS = 15;
export const MAX_COLUMNS = 20;
export const COLUMN_SIZES: readonly SlotSize[] = ['L', 'L', 'S', 'S', 'L', 'L', 'L', 'S', 'L', 'L', 'L', 'S', 'L', 'L', 'L', 'S', 'L', 'L', 'L', 'L'];
const GAP = 9;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Slot {
  id: string;
  floor: number;
  column: number;
  size: SlotSize;
  rect: Rect;
}

/** Cứ đủ chừng này ô ngang thì phải có thêm một cầu thang mới nối dài được nữa. */
export const COLUMNS_PER_STAIRS = 5;
/** Bề ngang một gian cầu thang phụ, kể cả khe tường. */
export const STAIR_BAY = WORLD.corridorW + GAP;
/** Mép trái của cột (đếm từ 0), đã chừa gian cầu thang sau mỗi năm cột. */
export const columnX = (column: number): number =>
  COLUMN_SIZES.slice(0, column).reduce<number>((x, size) => x + SLOT_WIDTH[size] + GAP, WORLD.roomsX) + Math.floor(column / COLUMNS_PER_STAIRS) * STAIR_BAY;
const columnEnd = (column: number): number => columnX(column) + SLOT_WIDTH[COLUMN_SIZES[column] as SlotSize] + GAP;

type Grounds = { floors: number; columns: number; stairs?: number };
/** Số cầu thang phụ; trường cũ chưa ghi thì tính theo số ô đang có. */
export const stairsOf = (g: Grounds): number => Math.max(g.stairs ?? 0, Math.floor((g.columns - 1) / COLUMNS_PER_STAIRS));
/** Mép trái từng gian cầu thang phụ. */
export const stairBays = (g: Grounds): number[] => Array.from({ length: stairsOf(g) }, (_, i) => columnEnd((i + 1) * COLUMNS_PER_STAIRS - 1));
export const frameRight = (g: Grounds): number => columnEnd(g.columns - 1) + (stairsOf(g) * COLUMNS_PER_STAIRS >= g.columns ? STAIR_BAY : 0);
/** Mép trên của phòng ở tầng cao nhất. */
export const frameTop = (g: Grounds): number => WORLD.groundY - ROOM_H - (g.floors - 1) * FLOOR_STRIDE;
/** Giữa lối đi của cổng chính. */
export const STREET_GATE_X = 245;
/** Khoảng trời chừa trên mái và đất trống chừa bên phải. */
export const worldTop = (g: Grounds): number => Math.min(0, frameTop(g) - 210);
export const worldWidth = (g: Grounds): number => frameRight(g) + 340;

export const SLOTS: readonly Slot[] = Array.from({ length: MAX_FLOORS }, (_, i) => i + 1).flatMap((floor) =>
  COLUMN_SIZES.map((size, column) => ({
    id: `t${floor}-${column + 1}`,
    floor,
    column,
    size,
    rect: { x: columnX(column), y: WORLD.groundY - ROOM_H - (floor - 1) * FLOOR_STRIDE, w: SLOT_WIDTH[size], h: ROOM_H },
  })),
);
const SLOT_INDEX = new Map(SLOTS.map((s) => [s.id, s]));
export const inFrame = (slot: Slot, g: Grounds): boolean => slot.floor <= g.floors && slot.column < g.columns;

/** Sân thể dục nằm ngoài trời, không chiếm ô trong tòa nhà. */
export const YARD_SLOT: Slot = { id: 'san', floor: 1, column: -1, size: 'L', rect: { x: 14, y: 508, w: 250, h: 84 } };

export function getSlot(id: string): Slot {
  const slot = id === YARD_SLOT.id ? YARD_SLOT : SLOT_INDEX.get(id);
  if (!slot) throw new Error(`Không có ô xây dựng ${id}`);
  return slot;
}

export const roomRect = (room: Pick<Room, 'slot'>): Rect => getSlot(room.slot).rect;
/** Dòng chân người đi trên hành lang, và bề rộng mà họ tản ra hai bên dòng ấy. */
export const hallLine = (floor: number): number => floorBaseline(floor) + (floor > 1 ? 21 : 8);
export const hallSpread = (floor: number): number => (floor > 1 ? 7 : 3);
export const floorBaseline = (floor: number): number => WORLD.groundY - (floor - 1) * FLOOR_STRIDE;

export type SpotPose = 'sit_back' | 'sit_side' | 'read' | 'idle' | 'racket' | 'run' | 'talk' | 'wave' | 'write' | 'sit_chat' | 'back' | 'sweep' | 'push';
export interface Spot {
  /** Tâm nhân vật và đường chân, tính từ góc trên trái của phòng. */
  x: number;
  y: number;
  pose: SpotPose;
  facing: 1 | -1;
  /** Việc riêng của chỗ này, nếu có. */
  task?: TaskId;
  /** Giữ nguyên một khung hình, dùng cho việc đứng yên một chỗ. */
  still?: number;
}

const DESK_ROWS = [
  { y: 113, x0: 40, x1: 260 },
  { y: 135, x0: 30, x1: 270 },
  { y: 158, x0: 20, x1: 280 },
] as const;
export const DESK_W = 53;
/** Phòng học luôn kê đủ 12 bàn đôi; vị trí ghế khớp với sơ đồ chỗ ngồi. */
export const CLASS_SEATS = 24;

/** Bàn đôi trong lớp học: mỗi hàng tối đa 4 bàn, hàng thiếu được dồn vào giữa. */
export function classroomDesks(capacity: number): { x: number; y: number }[] {
  let left = Math.ceil(capacity / 2);
  return DESK_ROWS.flatMap((row) => {
    const count = Math.min(4, left);
    left -= count;
    const step = (row.x1 - row.x0 - DESK_W) / 3;
    const start = row.x0 + ((4 - count) * step) / 2;
    return Array.from({ length: count }, (_, i) => ({ x: Math.round(start + i * step), y: row.y }));
  });
}

export function classroomSeats(capacity: number): Spot[] {
  return classroomDesks(capacity)
    .flatMap((d) => [d.x + 14, d.x + 39].map((x) => ({ x, y: d.y, pose: 'sit_back' as const, facing: 1 as const })))
    .slice(0, capacity);
}

export const TEACHING_SPOTS: readonly Spot[] = [
  { x: 112, y: 107, pose: 'idle', facing: 1 },
  { x: 212, y: 107, pose: 'idle', facing: -1 },
  { x: 160, y: 106, pose: 'idle', facing: 1 },
];

/** Chỗ sinh hoạt trong từng loại phòng khi học sinh, giáo viên ghé vào. */
export const ROOM_SPOTS: Record<RoomTypeId, readonly Spot[]> = {
  phong_hoc: [],
  phong_giao_vien: [
    { x: 58, y: 118, pose: 'sit_side', facing: 1 },
    { x: 172, y: 150, pose: 'sit_side', facing: 1 },
    { x: 262, y: 150, pose: 'sit_side', facing: -1 },
    { x: 146, y: 126, pose: 'read', facing: 1 },
    { x: 214, y: 122, pose: 'idle', facing: -1 },
    { x: 126, y: 120, pose: 'read', facing: 1 },
    { x: 112, y: 150, pose: 'idle', facing: 1 },
    { x: 142, y: 154, pose: 'read', facing: -1 },
  ],
  phong_hieu_truong: [
    { x: 184, y: 150, pose: 'sit_side', facing: 1 }, { x: 274, y: 150, pose: 'sit_side', facing: -1 }, { x: 150, y: 140, pose: 'idle', facing: -1 },
  ],
  lan_xe: [{ x: 60, y: 156, pose: 'idle', facing: 1 }, { x: 140, y: 156, pose: 'idle', facing: -1 }],
  nha_ve_sinh: [{ x: 132, y: 128, pose: 'idle', facing: 1 }, { x: 100, y: 144, pose: 'idle', facing: -1 }],
  can_tin: [
    { x: 46, y: 146, pose: 'sit_side', facing: 1 }, { x: 98, y: 146, pose: 'sit_side', facing: -1 },
    { x: 128, y: 150, pose: 'sit_side', facing: 1 }, { x: 180, y: 150, pose: 'sit_side', facing: -1 },
    { x: 200, y: 146, pose: 'sit_side', facing: 1 }, { x: 250, y: 146, pose: 'sit_side', facing: -1 },
    { x: 88, y: 126, pose: 'idle', facing: -1 },
  ],
  san_the_duc: [
    { x: 52, y: 58, pose: 'racket', facing: 1 }, { x: 206, y: 66, pose: 'racket', facing: -1 },
    { x: 76, y: 72, pose: 'racket', facing: 1 }, { x: 190, y: 44, pose: 'racket', facing: -1 },
  ],
  thu_vien: [
    { x: 74, y: 142, pose: 'sit_side', facing: 1 }, { x: 138, y: 142, pose: 'sit_side', facing: -1 },
    { x: 188, y: 142, pose: 'sit_side', facing: 1 }, { x: 252, y: 142, pose: 'sit_side', facing: -1 },
    { x: 110, y: 118, pose: 'read', facing: -1 }, { x: 214, y: 118, pose: 'read', facing: 1 },
  ],
  phong_y_te: [{ x: 128, y: 126, pose: 'sit_side', facing: -1 }, { x: 110, y: 148, pose: 'idle', facing: -1 }],
  lab_tin: [
    { x: 54, y: 128, pose: 'sit_back', facing: 1 }, { x: 98, y: 128, pose: 'sit_back', facing: 1 },
    { x: 200, y: 128, pose: 'sit_back', facing: 1 }, { x: 244, y: 128, pose: 'sit_back', facing: 1 },
    { x: 46, y: 157, pose: 'sit_back', facing: 1 }, { x: 94, y: 157, pose: 'sit_back', facing: 1 },
    { x: 206, y: 157, pose: 'sit_back', facing: 1 }, { x: 254, y: 157, pose: 'sit_back', facing: 1 },
  ],
  lab_ly_hoa_sinh: [{ x: 40, y: 152, pose: 'idle', facing: 1 }, { x: 166, y: 150, pose: 'idle', facing: -1 }, { x: 104, y: 154, pose: 'read', facing: 1 }],
  phong_nghe_thuat: [{ x: 136, y: 138, pose: 'sit_side', facing: 1 }, { x: 66, y: 134, pose: 'read', facing: 1 }, { x: 98, y: 148, pose: 'idle', facing: -1 }],
  phong_ngoai_ngu: [
    { x: 54, y: 130, pose: 'sit_back', facing: 1 }, { x: 118, y: 130, pose: 'sit_back', facing: 1 }, { x: 182, y: 130, pose: 'sit_back', facing: 1 }, { x: 246, y: 130, pose: 'sit_back', facing: 1 },
    { x: 46, y: 157, pose: 'sit_back', facing: 1 }, { x: 116, y: 157, pose: 'sit_back', facing: 1 }, { x: 186, y: 157, pose: 'sit_back', facing: 1 }, { x: 256, y: 157, pose: 'sit_back', facing: 1 },
  ],
  ky_tuc_xa: [{ x: 150, y: 148, pose: 'read', facing: 1 }, { x: 120, y: 150, pose: 'idle', facing: 1 }, { x: 182, y: 152, pose: 'idle', facing: -1 }],
  hoi_truong: [
    { x: 60, y: 157, pose: 'sit_back', facing: 1 }, { x: 96, y: 157, pose: 'sit_back', facing: 1 }, { x: 132, y: 157, pose: 'sit_back', facing: 1 },
    { x: 168, y: 157, pose: 'sit_back', facing: 1 }, { x: 204, y: 157, pose: 'sit_back', facing: 1 }, { x: 240, y: 157, pose: 'sit_back', facing: 1 },
  ],
  phong_doan: [{ x: 96, y: 146, pose: 'sit_side', facing: 1 }, { x: 204, y: 146, pose: 'sit_side', facing: -1 }, { x: 240, y: 126, pose: 'read', facing: -1 }, { x: 66, y: 126, pose: 'talk', facing: 1 }, { x: 262, y: 152, pose: 'talk', facing: -1 }],
  phong_giao_vu: [{ x: 74, y: 128, pose: 'read', facing: -1 }, { x: 150, y: 150, pose: 'idle', facing: -1 }],
  phong_quoc_phong: [{ x: 92, y: 150, pose: 'idle', facing: 1 }, { x: 208, y: 150, pose: 'idle', facing: -1 }, { x: 250, y: 124, pose: 'read', facing: -1 }, { x: 60, y: 126, pose: 'read', facing: 1 }],
  phong_phat_thanh: [{ x: 74, y: 140, pose: 'sit_side', facing: 1 }, { x: 158, y: 146, pose: 'read', facing: -1 }],
  phong_tam_ly: [{ x: 60, y: 146, pose: 'sit_side', facing: 1 }, { x: 140, y: 146, pose: 'sit_side', facing: -1 }],
  phong_doi_tuyen: [
    { x: 62, y: 146, pose: 'sit_side', facing: 1 }, { x: 128, y: 146, pose: 'sit_side', facing: -1 }, { x: 178, y: 146, pose: 'sit_side', facing: 1 }, { x: 244, y: 146, pose: 'sit_side', facing: -1 },
    { x: 150, y: 116, pose: 'write', facing: 1 },
  ],
  xuong_cong_nghe: [{ x: 60, y: 152, pose: 'idle', facing: 1 }, { x: 150, y: 156, pose: 'talk', facing: 1 }, { x: 176, y: 154, pose: 'idle', facing: -1 }, { x: 250, y: 152, pose: 'read', facing: -1 }],
  vuon_sinh_hoc: [{ x: 100, y: 150, pose: 'read', facing: 1 }, { x: 170, y: 154, pose: 'talk', facing: 1 }, { x: 196, y: 152, pose: 'idle', facing: -1 }, { x: 60, y: 126, pose: 'idle', facing: -1 }],
  phong_truyen_thong: [{ x: 74, y: 124, pose: 'idle', facing: 1 }, { x: 150, y: 150, pose: 'read', facing: 1 }, { x: 226, y: 124, pose: 'idle', facing: -1 }, { x: 180, y: 152, pose: 'talk', facing: -1 }],
  nha_the_chat: [{ x: 46, y: 140, pose: 'racket', facing: 1 }, { x: 128, y: 146, pose: 'racket', facing: -1 }, { x: 250, y: 126, pose: 'talk', facing: -1 }, { x: 226, y: 126, pose: 'talk', facing: 1 }],
  cong_phu: [],
};

/** Chỗ trò chuyện, đọc sách ngoài sân và trên hành lang; các trò chơi nhóm nằm trong `play.ts`. */
export const YARD_SPOTS: readonly Spot[] = [
  { x: 435, y: 446, pose: 'sit_side', facing: 1 }, { x: 525, y: 446, pose: 'sit_side', facing: -1 },
  { x: 480, y: 454, pose: 'sit_side', facing: 1 }, { x: 176, y: 456, pose: 'read', facing: -1 },
  { x: 550, y: 578, pose: 'talk', facing: 1 }, { x: 577, y: 580, pose: 'wave', facing: -1 },
  { x: 212, y: 474, pose: 'talk', facing: 1 }, { x: 238, y: 476, pose: 'talk', facing: -1 }, 
  { x: 470, y: 528, pose: 'talk', facing: 1 }, { x: 496, y: 530, pose: 'wave', facing: -1 },
];
export const CORRIDOR_SPOTS: readonly Spot[] = [
  { x: 648, y: 684, pose: 'read', facing: 1 }, { x: 690, y: 690, pose: 'talk', facing: 1 }, { x: 716, y: 688, pose: 'talk', facing: -1 },
];
/** Đứng chơi bên lan can trước lớp học, tính từ mép trái của phòng và mép hành lang. */
export const BALCONY_SPOTS: readonly Spot[] = [
  { x: 62, y: 30, pose: 'talk', facing: 1 }, { x: 86, y: 31, pose: 'idle', facing: -1 }, { x: 214, y: 29, pose: 'wave', facing: 1 }, { x: 240, y: 31, pose: 'talk', facing: -1 },
];
/** Bảng tin và bồn rửa tay dựng sát hàng cây, chừa trọn khoảng sân. */
export const NOTICE_BOARD = { x: 380, base: 450 } as const;
export const WASH_TROUGH = { x: 38, base: 472 } as const;
/** Xúm lại đọc bảng tin: hai bạn quay lưng đọc, một bạn quay sang nói chuyện. */
export const BOARD_READERS: readonly Spot[] = [
  { x: 366, y: 466, pose: 'back', facing: 1, task: 'bang_tin' }, { x: 387, y: 468, pose: 'back', facing: 1, task: 'bang_tin' }, { x: 410, y: 465, pose: 'talk', facing: -1, task: 'bang_tin' },
];
/** Đứng sau bồn, tay với xuống vòi. */
export const WASHERS: readonly Spot[] = [{ x: 12, y: 463, pose: 'push', facing: 1, task: 'rua_tay', still: 0 }, { x: 46, y: 463, pose: 'push', facing: 1, task: 'rua_tay', still: 0 }];
/** Hàng người chờ mua ở quầy căng tin, tính từ người đứng đầu. */
export const CANTEEN_QUEUE: readonly Spot[] = [168, 188, 207, 226].map((x, i) => ({ x, y: 126 + (i % 2), pose: 'talk', facing: -1, task: 'xep_hang' }));
/** Chỗ trực nhật trong lớp: quét lớp, kê bàn, mang sọt rác. */
export const DUTY_SPOTS: Readonly<Record<'quet_lop' | 'ke_ban' | 'do_rac', Spot>> = {
  quet_lop: { x: 264, y: 159.4, pose: 'sweep', facing: -1, task: 'quet_lop' }, ke_ban: { x: 286, y: 137, pose: 'push', facing: -1, task: 'ke_ban', still: 0 }, do_rac: { x: 22, y: 159.4, pose: 'push', facing: 1, task: 'do_rac', still: 0 },
};
/** Thầy cô trực đứng trong cổng, cạnh lối vào. */
export const GATE_WATCH = { x: 292, y: 713 } as const;
/** Chỗ thầy cô gọi riêng một em ra nói chuyện, ngay đầu cầu thang của tầng. */
export const REMIND_SPOTS = [{ x: 688, y: 690 }, { x: 716, y: 689 }] as const;
/** Chỗ đứng trước bảng của lớp học trong giờ ra chơi. */
export const BOARD_SPOTS: readonly Spot[] = [{ x: 122, y: 108, pose: 'write', facing: 1 }, { x: 178, y: 107, pose: 'write', facing: -1 }];

/** Cửa cuốn ở vách sau nhà gửi xe, tính từ góc phòng: `sill` là chân vách, `lane` là mặt ngõ phía sau. */
export const SHED_DOOR = { x: 100, w: 64, top: 36, sill: 112, lane: 109 } as const;
/** Chỗ dựng xe trong lán: ba hàng hai bên, chừa lối dắt ở giữa; càng đông xe càng dựng sít. */
export function parkingSpot(index: number, total: number): { x: number; y: number } {
  const half = Math.max(2, Math.ceil(total / 6)), row = 2 - (Math.floor(index / (half * 2)) % 3), i = index % (half * 2), left = i < half, step = 38 / (half - 1);
  return { x: Math.round((left ? 26 + (i % half) * step : 136 + (i % half) * step) + (2 - row) * 2), y: [124, 140, 156][row] ?? 156 };
}
