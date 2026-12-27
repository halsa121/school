import { ROOM_DEFS, artType } from '../data/rooms';
import type { TaskId } from '../data/activities';
import type { Room, RoomTypeId, SlotSize, SocietyId } from '../types';

/**
 * Hình học thế giới, dùng chung cho mô phỏng nhân vật và phần vẽ. Đơn vị: pixel thế giới.
 * Tòa nhà cắt lớp cao tối đa 16 tầng, dài tối đa 20 ô; mỗi ô (slot) chứa đúng một phòng.
 * Tầng 1 để trống làm sảnh, hành lang và nhà xe; phòng làm việc, lớp học bắt đầu từ Tầng 2.
 * Tầng nào cũng có hành lang phía trước; mép ngoài hành lang Tầng 1 nằm đúng đường rào cổng, nên nền nhà `baseY` lùi vào trong so với mặt đường `groundY`.
 * Mặt đất cố định ở `groundY`, xây cao thì thế giới mở lên phía số âm, xây dài thì mở sang phải.
 */
export const ROOM_H = 196;
/** Hành lang chạy dọc trước các phòng: mặt sàn sâu bao nhiêu và gờ sàn dày bao nhiêu. */
export const WALKWAY = 38;
export const EDGE = 11;
export const SLAB = WALKWAY + EDGE;
export const FLOOR_STRIDE = ROOM_H + SLAB;
/** Đường chân tường sau và độ thụt của hai tường bên trong phòng phối cảnh. */
export const FLOOR_LINE = 122;
export const INSET = 26;
export const SLOT_WIDTH: Record<SlotSize, number> = { L: 384, S: 256 };

export const WORLD = {
  height: 870,
  /** Mép dưới của sân, chân hàng rào cổng. */
  groundY: 700,
  /** Mép dưới của các phòng tầng 1; từ đây ra tới hàng rào là hành lang. */
  baseY: 660,
  /** Vỉa hè trước tòa nhà, nơi NPC đi lại. */
  walkY: 722,
  roadY: 742,
  /** Mép dưới của lòng đường. */
  roadBottom: 836,
  /** Mép trên của sân lát gạch. */
  yardTop: 384,
  corridorX: 860,
  corridorW: 190,
  roomsX: 1059,
  gateX: 118,
  flagX: 446,
} as const;

export const MAX_FLOORS = 16;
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
export const frameTop = (g: Grounds): number => WORLD.baseY - ROOM_H - (g.floors - 1) * FLOOR_STRIDE;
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
    rect: { x: columnX(column), y: WORLD.baseY - ROOM_H - (floor - 1) * FLOOR_STRIDE, w: SLOT_WIDTH[size], h: ROOM_H },
  })),
);
const SLOT_INDEX = new Map(SLOTS.map((s) => [s.id, s]));
export const inFrame = (slot: Slot, g: Grounds): boolean => slot.floor <= g.floors && slot.column < g.columns;

/** Sân thể dục nằm ngoài trời, không chiếm ô trong tòa nhà. */
export const YARD_SLOT: Slot = { id: 'san', floor: 1, column: -1, size: 'L', rect: { x: 4, y: 464, w: 162, h: 146 } };

export function getSlot(id: string): Slot {
  const slot = id === YARD_SLOT.id ? YARD_SLOT : SLOT_INDEX.get(id);
  if (!slot) throw new Error(`Không có ô xây dựng ${id}`);
  return slot;
}

/** Ô đầu tiên của Tầng 1 luôn là sảnh chính, không xây gì lên được. */
export const LOBBY_SLOT = 't1-1';
/** Chỗ đứng chơi trong sảnh, tính từ góc ô. */
export const LOBBY_SPOTS: readonly Spot[] = [
  { x: 132, y: 172, pose: 'talk', facing: 1 }, { x: 158, y: 174, pose: 'talk', facing: -1 }, { x: 192, y: 138, pose: 'read', facing: 1 },
  { x: 238, y: 178, pose: 'wave', facing: 1 }, { x: 266, y: 176, pose: 'talk', facing: -1 }, { x: 214, y: 148, pose: 'idle', facing: -1 },
];
/** Ngồi chờ trên hai ghế dài ở sảnh. */
export const LOBBY_SEATS: readonly Spot[] = [42, 76, 318, 350].map((x, i) => ({ x, y: 139, pose: 'sit_chat', facing: i % 2 ? -1 : 1 }));
export const roomRect = (room: Pick<Room, 'slot'>): Rect => getSlot(room.slot).rect;
/** Mặt mái: chân của những thứ dựng trên mái, sau lưng các em lên sân thượng. */
export const roofBase = (g: Grounds): number => frameTop(g) - 46;
/** Dòng chân người đi trên hành lang, và bề rộng mà họ tản ra hai bên dòng ấy. */
export const hallLine = (floor: number): number => floorBaseline(floor) + 21;
export const HALL_SPREAD = 7;
/** Vế thang nhìn thấy ở mỗi tầng: chân thang cách nền tầng bao xa, cao bao nhiêu, mấy bậc. Hình vẽ và bước chân cùng theo số này. */
export const STAIR_FLIGHT = { foot: 46, rise: 122, steps: 19 } as const;
export const floorBaseline = (floor: number): number => WORLD.baseY - (floor - 1) * FLOOR_STRIDE;

export type SpotPose = 'mark' | 'sit_back' | 'sit_side' | 'read' | 'idle' | 'racket' | 'run' | 'talk' | 'wave' | 'write' | 'sit_chat' | 'back' | 'sweep' | 'push';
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

/**
 * Tọa độ đồ đạc và chỗ đứng của các phòng chức năng ghi theo khung cũ 300 × 160 (ô hẹp 200 × 160). Phòng thật rộng hơn
 * `SPREAD` lần, tường cao thêm `WALL_LIFT`, sàn sâu hơn; mỗi cụm bàn ghế dời nguyên khối để người vẫn ngồi khít vào bàn.
 */
export const SPREAD = 0.28;
export const WALL_LIFT = 18;
const DEEPER = 0.32;
/** Từng cụm: mép trái, mép phải, đường chân xa người xem nhất; thêm hai mốc trên dưới nếu phòng có nhiều dãy. */
type Cluster = readonly [x0: number, x1: number, base: number, from?: number, to?: number];
const CLUSTERS: Partial<Record<RoomTypeId, readonly Cluster[]>> = {
  phong_giao_vien: [[12, 100, 146], [150, 276, 146]], phong_hieu_truong: [[30, 135, 146], [160, 278, 146]],
  can_tin: [[36, 113, 148], [113, 190.5, 151], [190.5, 262, 148], [263, 296, 150]], thu_vien: [[60, 152, 146], [174, 266, 146], [267, 300, 152]],
  phong_y_te: [[18, 80, 146], [112, 198, 134]], lab_tin: [[18, 122, 130, 0, 140], [178, 284, 130, 0, 140], [18, 122, 158, 140, 200], [178, 284, 158, 140, 200]],
  lab_ly_hoa_sinh: [[38, 168, 150]], phong_nghe_thuat: [[12, 59, 148], [60, 126, 128], [126, 198, 136]],
  phong_ngoai_ngu: ([[0, 140, 132], [140, 200, 158]] as const).flatMap(([from, to, base]) => ([[16, 82], [82, 150], [150, 217], [217, 288]] as const).map(([a, b]): Cluster => [a, b, base, from, to])),
  ky_tuc_xa: [[46, 108, 144], [206, 240, 146]], hoi_truong: [[0, 300, 126, 0, 130], [0, 300, 142, 130, 148], [0, 300, 158, 148, 200]],
  phong_doan: [[60, 230, 148]], phong_giao_vu: [[14, 66, 150], [66, 129, 140], [129, 180, 140]], phong_quoc_phong: [[86, 214, 148]], phong_phat_thanh: [[54, 164, 146]], phong_tam_ly: [[50, 168, 147]],
  phong_doi_tuyen: ([[0, 131, 122], [131, 150, 141], [150, 220, 160]] as const).flatMap(([from, to, base]) => ([[0, 150], [150, 300]] as const).map(([a, b]): Cluster => [a, b, base, from, to])), xuong_cong_nghe: [[54, 143, 148], [144, 164, 152], [172, 256, 148]], phong_truyen_thong: [[84, 218, 150]], cong_phu: [[64, 136, 150]],
};
/** Dời một điểm từ khung cũ sang phòng thật: phần cộng thêm theo chiều ngang và chiều dọc. */
export function shiftOf(type: RoomTypeId, x: number, y: number): readonly [number, number] {
  const group = y > 112 ? CLUSTERS[artType(type)]?.find(([a, b, , from = 0, to = 999]) => x >= a && x <= b && y >= from && y < to) : undefined;
  const [middle, base] = group ? [(group[0] + group[1]) / 2, group[2]] : [x, y];
  return [Math.round(middle * SPREAD), Math.round(y <= 24 ? 0 : WALL_LIFT + Math.max(0, base - 112) * DEEPER)];
}
export const moved = <T extends { x: number; y: number }>(type: RoomTypeId, spot: T): T => { const [dx, dy] = shiftOf(type, spot.x, spot.y); return { ...spot, x: spot.x + dx, y: spot.y + dy }; };

const DESK_ROWS = [
  { y: 146, x0: 56, x1: 330 },
  { y: 170, x0: 44, x1: 342 },
  { y: 194, x0: 32, x1: 354 },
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

/** Chỗ cất ba lô của từng ghế: treo ở móc bên hông bàn, đáy cách sàn một đoạn. Tọa độ là tâm ba lô và chỗ bóng đổ trên sàn. */
export function bagSpot(seat: number): { x: number; y: number; baseline: number } | null {
  const desk = CLASS_DESKS[seat >> 1];
  return desk ? { x: desk.x + (seat % 2 ? DESK_W : 0), y: desk.y - 1, baseline: desk.y - (seat % 2 ? 5 : 4) } : null;
}
const CLASS_DESKS = classroomDesks(CLASS_SEATS);

/** Bảng lớp: góc trên trái và kích thước, tính từ góc phòng. */
export const BOARD = { x: 104, y: 50, w: 168, h: 42 } as const;
/** Trên bục giảng, trước bảng. */
export const TEACHING_SPOTS: readonly Spot[] = [
  { x: 134, y: 129, pose: 'idle', facing: 1 },
  { x: 250, y: 129, pose: 'idle', facing: -1 },
  { x: 190, y: 128, pose: 'idle', facing: 1 },
];

/** Chỗ sinh hoạt trong từng loại phòng khi học sinh, giáo viên ghé vào. */
const OLD_SPOTS: Record<Exclude<RoomTypeId, 'phong_nghien_cuu' | 'nha_hat' | 'nha_khach'>, readonly Spot[]> = {
  phong_hoc: [],
  phong_giao_vien: [
    { x: 58, y: 118, pose: 'sit_side', facing: 1 },
    { x: 178, y: 150, pose: 'sit_side', facing: 1 },
    { x: 250, y: 150, pose: 'sit_side', facing: -1 },
    { x: 146, y: 126, pose: 'read', facing: 1 },
    { x: 214, y: 122, pose: 'idle', facing: -1 },
    { x: 126, y: 120, pose: 'read', facing: 1 },
    { x: 112, y: 150, pose: 'idle', facing: 1 },
    { x: 142, y: 154, pose: 'read', facing: -1 },
  ],
  phong_hieu_truong: [
    { x: 184, y: 150, pose: 'sit_side', facing: 1 }, { x: 274, y: 150, pose: 'sit_side', facing: -1 }, { x: 150, y: 140, pose: 'idle', facing: -1 },
  ],
  lan_xe: [],
  lan_xe_gv: [],
  nha_ve_sinh: [{ x: 132, y: 128, pose: 'idle', facing: 1 }, { x: 100, y: 144, pose: 'idle', facing: -1 }],
  can_tin: [
    { x: 46, y: 146, pose: 'sit_side', facing: 1 }, { x: 98, y: 146, pose: 'sit_side', facing: -1 },
    { x: 128, y: 150, pose: 'sit_side', facing: 1 }, { x: 180, y: 150, pose: 'sit_side', facing: -1 },
    { x: 200, y: 146, pose: 'sit_side', facing: 1 }, { x: 250, y: 146, pose: 'sit_side', facing: -1 },
    { x: 88, y: 126, pose: 'idle', facing: -1 },
  ],
  san_the_duc: [
    { x: 40, y: 118, pose: 'racket', facing: 1 }, { x: 88, y: 28, pose: 'racket', facing: -1 },
    { x: 82, y: 126, pose: 'racket', facing: 1 }, { x: 120, y: 36, pose: 'racket', facing: -1 },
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
  // Ba dãy bàn dài, 24 chỗ, hàng đầu ngồi trước; chỗ cuối là của thầy cô đứng bảng.
  phong_doi_tuyen: [
    ...([[121, 36, 156, 108], [140, 27, 159, 114], [159, 18, 162, 120]] as const).flatMap(([y, left, right, long]) => [left, right].flatMap((x) => [0, 1, 2, 3].map((i): Spot => ({ x: x + long / 8 + (i * long) / 4, y, pose: 'sit_back', facing: 1 })))),
    { x: 150, y: 114, pose: 'write', facing: 1 },
  ],
  xuong_cong_nghe: [{ x: 60, y: 152, pose: 'idle', facing: 1 }, { x: 150, y: 156, pose: 'talk', facing: 1 }, { x: 176, y: 154, pose: 'idle', facing: -1 }, { x: 250, y: 152, pose: 'read', facing: -1 }],
  vuon_sinh_hoc: [{ x: 100, y: 150, pose: 'read', facing: 1 }, { x: 170, y: 154, pose: 'talk', facing: 1 }, { x: 196, y: 152, pose: 'idle', facing: -1 }, { x: 60, y: 126, pose: 'idle', facing: -1 }],
  phong_truyen_thong: [{ x: 74, y: 124, pose: 'idle', facing: 1 }, { x: 150, y: 150, pose: 'read', facing: 1 }, { x: 226, y: 124, pose: 'idle', facing: -1 }, { x: 180, y: 152, pose: 'talk', facing: -1 }],
  nha_the_chat: [{ x: 46, y: 140, pose: 'racket', facing: 1 }, { x: 128, y: 146, pose: 'racket', facing: -1 }, { x: 250, y: 126, pose: 'talk', facing: -1 }, { x: 226, y: 126, pose: 'talk', facing: 1 }],
  cong_phu: [],
  phong_clb: [],
};
export const ROOM_SPOTS = Object.fromEntries((Object.keys(ROOM_DEFS) as RoomTypeId[]).map((type) => { const spots = OLD_SPOTS[artType(type) as keyof typeof OLD_SPOTS]; return [type, type === 'san_the_duc' ? spots : spots.map((s) => moved(type, s))]; })) as unknown as Record<RoomTypeId, readonly Spot[]>;

const at = (x: number, y: number, pose: SpotPose, facing: 1 | -1 = 1): Spot => ({ x, y, pose, facing });
/** Chỗ của từng người trong phòng câu lạc bộ, theo kích thước thật của phòng; chỗ đầu là của giáo viên cố vấn. */
export const SOCIETY_SPOTS: Readonly<Record<SocietyId, readonly Spot[]>> = {
  the_thao: [at(134, 142, 'talk', -1), at(66, 160, 'sit_side'), at(96, 160, 'sit_side', -1), at(128, 180, 'racket'), at(174, 184, 'racket', -1), at(34, 184, 'talk'), at(222, 154, 'idle', -1)],
  my_thuat: [at(146, 142, 'talk', -1), at(98, 174, 'write', -1), at(120, 144, 'idle'), at(176, 180, 'read', -1), at(34, 178, 'idle'), at(134, 188, 'talk'), at(222, 184, 'talk', -1)],
  co: [at(132, 144, 'talk'), at(48, 172, 'sit_side'), at(112, 172, 'sit_side', -1), at(140, 176, 'sit_side'), at(204, 176, 'sit_side', -1), at(84, 144, 'idle'), at(176, 146, 'idle', -1), at(224, 158, 'talk', -1)],
  sach: [at(130, 144, 'talk', -1), at(60, 174, 'sit_side'), at(198, 174, 'sit_side', -1), at(104, 146, 'read'), at(166, 146, 'read', -1), at(152, 188, 'read'), at(104, 188, 'talk')],
  thien_nguyen: [at(144, 144, 'talk', -1), at(96, 172, 'idle'), at(118, 144, 'talk'), at(170, 146, 'idle', -1), at(196, 178, 'talk', -1), at(130, 188, 'talk'), at(222, 166, 'read', -1)],
  phat_thanh: [at(128, 142, 'talk'), at(78, 172, 'sit_side'), at(182, 172, 'sit_side', -1), at(100, 144, 'read'), at(160, 144, 'read', -1), at(222, 182, 'talk', -1), at(36, 184, 'read')],
  am_nhac: [at(120, 144, 'talk'), at(106, 174, 'wave', -1), at(94, 146, 'idle'), at(186, 144, 'wave', -1), at(128, 184, 'wave'), at(72, 180, 'wave'), at(224, 186, 'talk', -1)],
  ky_nang: [at(80, 160, 'talk'), at(112, 154, 'push'), at(150, 152, 'talk', -1), at(52, 180, 'read'), at(182, 182, 'talk', -1), at(126, 188, 'idle'), at(226, 178, 'idle', -1)],
  nau_an: [at(130, 146, 'talk', -1), at(94, 146, 'push'), at(160, 146, 'push', -1), at(66, 142, 'back'), at(60, 180, 'idle'), at(196, 178, 'talk', -1), at(112, 188, 'talk')],
  truyen_thong: [at(142, 146, 'talk'), at(66, 142, 'wave'), at(128, 180, 'idle', -1), at(176, 178, 'back'), at(222, 184, 'talk', -1), at(48, 146, 'idle'), at(78, 184, 'talk', -1)],
  vu_dao: [at(222, 178, 'talk', -1), at(80, 152, 'wave'), at(114, 152, 'wave'), at(148, 152, 'wave'), at(182, 152, 'wave'), at(96, 180, 'wave'), at(130, 180, 'wave'), at(164, 180, 'wave')],
  tranh_bien: [at(128, 144, 'talk'), at(50, 168, 'talk'), at(206, 168, 'talk', -1), at(98, 146, 'idle'), at(158, 146, 'idle', -1), at(66, 188, 'read'), at(184, 188, 'read', -1)],
  ngoai_ngu: [at(126, 144, 'talk'), at(84, 176, 'sit_side'), at(168, 176, 'sit_side', -1), at(152, 146, 'talk', -1), at(98, 146, 'read'), at(210, 184, 'talk', -1), at(44, 184, 'talk')],
  khkt: [at(146, 146, 'talk', -1), at(86, 182, 'sit_side'), at(124, 182, 'sit_side', -1), at(210, 184, 'push', -1), at(108, 144, 'idle'), at(48, 176, 'read'), at(158, 186, 'talk')],
  lich_su: [at(128, 144, 'talk'), at(92, 172, 'sit_side'), at(170, 176, 'sit_side', -1), at(222, 182, 'wave', -1), at(78, 184, 'push', -1), at(160, 146, 'idle', -1), at(98, 144, 'read')],
  thien_van: [at(144, 146, 'talk'), at(60, 176, 'sit_side'), at(158, 184, 'idle'), at(104, 146, 'read'), at(146, 180, 'read', -1), at(222, 186, 'talk', -1), at(46, 150, 'read')],
};

/** Chỗ trò chuyện, đọc sách ngoài sân và trên hành lang; các trò chơi nhóm nằm trong `play.ts`. */
export const YARD_SPOTS: readonly Spot[] = [
  { x: 575, y: 446, pose: 'sit_side', facing: 1 }, { x: 665, y: 446, pose: 'sit_side', facing: -1 },
  { x: 620, y: 454, pose: 'sit_side', facing: 1 }, { x: 300, y: 458, pose: 'read', facing: -1 },
  { x: 606, y: 540, pose: 'talk', facing: 1 }, { x: 633, y: 542, pose: 'wave', facing: -1 },
  { x: 222, y: 474, pose: 'talk', facing: 1 }, { x: 248, y: 476, pose: 'talk', facing: -1 }, 
  { x: 470, y: 528, pose: 'talk', facing: 1 }, { x: 496, y: 530, pose: 'wave', facing: -1 },
  { x: 690, y: 548, pose: 'talk', facing: 1 }, { x: 716, y: 550, pose: 'talk', facing: -1 }, { x: 762, y: 610, pose: 'wave', facing: 1 }, { x: 788, y: 612, pose: 'talk', facing: -1 },
];
export const CORRIDOR_SPOTS: readonly Spot[] = [
  { x: WORLD.corridorX + 52, y: WORLD.baseY - 18, pose: 'read', facing: 1 }, { x: WORLD.corridorX + 96, y: WORLD.baseY - 10, pose: 'talk', facing: 1 }, { x: WORLD.corridorX + 124, y: WORLD.baseY - 12, pose: 'talk', facing: -1 },
];
/** Đứng chơi bên lan can trước lớp học, tính từ mép trái của phòng và mép hành lang. */
export const BALCONY_SPOTS: readonly Spot[] = [
  { x: 62, y: 30, pose: 'talk', facing: 1 }, { x: 86, y: 31, pose: 'idle', facing: -1 }, { x: 276, y: 29, pose: 'wave', facing: 1 }, { x: 302, y: 31, pose: 'talk', facing: -1 },
];
/** Bảng tin đứng giữa cột cờ và cây đa, bồn rửa tay ở cuối sân tập, sát rào bên trái cổng. */
export const NOTICE_BOARD = { x: 520, base: 450 } as const;
export const WASH_TROUGH = { x: 58, base: 640 } as const;
/** Cây trên vỉa hè, cạnh trạm xe buýt. */
export const STREET_TREE = { x: 612, base: 712 } as const;
/** Xúm lại đọc bảng tin: hai bạn quay lưng đọc, một bạn quay sang nói chuyện. */
export const BOARD_READERS: readonly Spot[] = [
  { x: 506, y: 466, pose: 'back', facing: 1, task: 'bang_tin' }, { x: 527, y: 468, pose: 'back', facing: 1, task: 'bang_tin' }, { x: 550, y: 465, pose: 'talk', facing: -1, task: 'bang_tin' },
];
/** Đứng sau bồn, tay với xuống vòi. */
export const WASHERS: readonly Spot[] = [{ x: 32, y: 631, pose: 'push', facing: 1, task: 'rua_tay', still: 0 }, { x: 66, y: 631, pose: 'push', facing: 1, task: 'rua_tay', still: 0 }];
/** Chỗ trực nhật trong lớp: quét lớp, kê bàn, mang sọt rác. */
export const DUTY_SPOTS: Readonly<Record<'quet_lop' | 'ke_ban' | 'do_rac', Spot>> = {
  quet_lop: { x: 340, y: 195.4, pose: 'sweep', facing: -1, task: 'quet_lop' }, ke_ban: { x: 366, y: 176, pose: 'push', facing: -1, task: 'ke_ban', still: 0 }, do_rac: { x: 24, y: 195.4, pose: 'push', facing: 1, task: 'do_rac', still: 0 },
};
/** Thầy cô trực đứng trong cổng, cạnh lối vào. */
export const GATE_WATCH = { x: 292, y: 713 } as const;
/** Chỗ thầy cô gọi riêng một em ra nói chuyện, ngay đầu cầu thang của tầng. */
export const REMIND_SPOTS = [{ x: WORLD.corridorX + 100, y: WORLD.baseY - 10 }, { x: WORLD.corridorX + 128, y: WORLD.baseY - 11 }] as const;
/** Chỗ đứng trước bảng của lớp học trong giờ ra chơi. */
export const BOARD_SPOTS: readonly Spot[] = [{ x: 146, y: 130, pose: 'write', facing: 1 }, { x: 228, y: 129, pose: 'write', facing: -1 }];

/** Cửa cuốn ở giữa vách sau nhà xe, tính từ góc phòng: `sill` là chân vách, `lane` là mặt ngõ phía sau. */
export const SHED_DOOR = { w: 72, top: 44, sill: 130, lane: 127 } as const;
export const shedDoorX = (width: number): number => width / 2;
const SHED_ROWS = [144, 166, 189] as const;
/** Chỗ dựng xe: ba hàng hai bên, chừa lối dắt ở giữa; càng đông xe càng dựng sít. `row` là hàng, đếm từ trong ra. */
export function parkingSpot(index: number, total: number, width: number, row = 2 - (Math.floor(index / Math.max(2, Math.ceil(total / 3))) % 3)): { x: number; y: number } {
  const line = Math.max(2, Math.ceil(total / 3)), half = Math.ceil(line / 2), i = index % line, left = i < half, far = 26 + (2 - row) * 3, long = width / 2 - 50 - far;
  const step = long / Math.max(1, half - 1), at = far + (i % half) * step;
  return { x: Math.round(left ? at : width - at), y: SHED_ROWS[row] ?? SHED_ROWS[2] };
}
