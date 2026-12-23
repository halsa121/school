import { GAME_CONFIG } from '../config/gameConfig';
import { ROOM_DEFS, getRoomTitle } from '../data/rooms';
import { SCHOOL_LEVELS, getSchoolLevel } from '../data/schoolLevels';
import type { Room, RoomTypeId, SchoolState } from '../types';
import { formatVND } from '../utils/format';
import { spend, type ActionResult } from './actions';
import { openAdmissionIfReady } from './summer';
import { COLUMNS_PER_STAIRS, MAX_COLUMNS, MAX_FLOORS, SLOTS, YARD_SLOT, getSlot, inFrame, stairsOf, type Slot } from './worldLayout';

type BuildState = Pick<SchoolState, 'level' | 'rooms' | 'grounds'>;

export const roomInSlot = (state: Pick<SchoolState, 'rooms'>, slotId: string): Room | undefined => state.rooms.find((r) => r.slot === slotId);

/** Cấp trường đầu tiên cho phép quy mô này. */
export const floorUnlockLevel = (floor: number): number => SCHOOL_LEVELS.find((l) => l.caps.maxFloors >= floor)?.level ?? SCHOOL_LEVELS.length;
export const columnUnlockLevel = (column: number): number => SCHOOL_LEVELS.find((l) => l.caps.maxColumns >= column)?.level ?? SCHOOL_LEVELS.length;

export function classroomLimit(level: number): { max: number; reason: string } {
  const perGrade = getSchoolLevel(level).caps.maxClassesPerGrade;
  const next = SCHOOL_LEVELS.find((l) => l.caps.maxClassesPerGrade > perGrade);
  return { max: 3 * perGrade, reason: `Cấp ${level} được tối đa ${perGrade} lớp mỗi khối, tức ${3 * perGrade} phòng học.${next ? ` Lên Cấp ${next.level} để mở thêm.` : ''}` };
}
const MAX_TOILETS = 8;

/** Lý do loại phòng này chưa xây được ở bất cứ đâu; `null` = xây được. */
export function roomTypeProblem(state: BuildState, type: RoomTypeId): string | null {
  const def = ROOM_DEFS[type];
  const need = def.levels[0]?.requiredSchoolLevel ?? 1;
  if (state.level < need) return `Mở khóa ở Cấp ${need}.`;
  const count = state.rooms.filter((r) => r.type === type).length;
  if (type === 'phong_hoc') {
    const limit = classroomLimit(state.level);
    return count >= limit.max ? limit.reason : null;
  }
  if (type === 'nha_ve_sinh') return count >= MAX_TOILETS ? `Trường đã có đủ ${MAX_TOILETS} nhà vệ sinh.` : null;
  return count > 0 ? 'Trường đã có phòng này.' : null;
}

/** Lý do không đặt được phòng vào ô này; `null` = đặt được. */
export function placementProblem(state: BuildState, type: RoomTypeId, slot: Slot): string | null {
  const problem = roomTypeProblem(state, type);
  if (problem) return problem;
  const def = ROOM_DEFS[type];
  if ((def.size === null) !== (slot.id === YARD_SLOT.id)) return def.size === null ? `${def.name} nằm ngoài sân trường.` : 'Khoảng sân này chỉ dành cho Sân thể dục.';
  if (roomInSlot(state, slot.id)) return 'Ô này đã có phòng.';
  if (def.size !== null && def.size !== slot.size) return `${def.name} cần ô ${def.size === 'L' ? 'rộng' : 'hẹp'}.`;
  if (def.groundFloorOnly && slot.floor !== 1) return `${def.name} chỉ đặt được ở Tầng 1.`;
  return slotProblem(state, slot);
}

export function slotProblem(state: Pick<SchoolState, 'grounds'>, slot: Slot): string | null {
  if (slot.id === YARD_SLOT.id || inFrame(slot, state.grounds)) return null;
  return slot.floor > state.grounds.floors ? 'Cần xây thêm tầng trước.' : 'Cần mở rộng sang phải trước.';
}

/** Ô đang hiện trên cảnh và có thể chọn để xây. */
export function openSlots(state: Pick<SchoolState, 'rooms' | 'grounds'>): Slot[] {
  const taken = new Set(state.rooms.map((r) => r.slot));
  return SLOTS.filter((slot) => inFrame(slot, state.grounds) && !taken.has(slot.id));
}

// ---------------------------------------------------------------------------
// Xây thêm tầng, mở rộng sang phải
// ---------------------------------------------------------------------------

export type Expansion = 'floor' | 'column' | 'stairs';
/** Giá đổ khung: càng cao, càng dài càng tốn. */
export function expansionCost(grounds: SchoolState['grounds'], kind: Expansion): number {
  const { floorCost, columnCost, stairsCost } = GAME_CONFIG.grounds;
  const raw = kind === 'floor' ? floorCost * (1 + 0.25 * (grounds.floors - 2)) * (grounds.columns / 5) : kind === 'column' ? columnCost * (1 + 0.15 * (grounds.columns - 5)) * (grounds.floors / 2) : stairsCost * (grounds.floors / 2);
  return Math.round(raw / 500_000) * 500_000;
}
/** Dãy nhà đã đủ năm ô kể từ cầu thang gần nhất: phải xây cầu thang rồi mới nối dài tiếp được. */
export const needsStairs = (grounds: SchoolState['grounds']): boolean => stairsOf({ ...grounds, columns: grounds.columns + 1 }) > stairsOf(grounds);
export function expansionProblem(state: BuildState, kind: Expansion): string | null {
  const { maxFloors, maxColumns } = getSchoolLevel(state.level).caps, { grounds } = state;
  if (kind === 'floor') {
    if (grounds.floors < maxFloors) return null;
    return maxFloors >= MAX_FLOORS ? `Tòa nhà đã đạt ${MAX_FLOORS} tầng, cao nhất rồi.` : `Cấp ${state.level} chỉ được ${maxFloors} tầng. Lên Cấp ${floorUnlockLevel(maxFloors + 1)} để xây cao hơn.`;
  }
  if (grounds.columns >= maxColumns) return maxColumns >= MAX_COLUMNS ? `Khuôn viên đã đủ ${MAX_COLUMNS} ô, hết đất rồi.` : `Cấp ${state.level} chỉ được ${maxColumns} ô ngang. Lên Cấp ${columnUnlockLevel(maxColumns + 1)} để mở rộng tiếp.`;
  if (kind === 'column') return needsStairs(grounds) ? `Đã đủ ${grounds.columns} ô, cần xây thêm một cầu thang rồi mới mở rộng tiếp được.` : null;
  return needsStairs(grounds) ? null : `Cứ thêm đủ ${COLUMNS_PER_STAIRS} ô ngang mới cần một cầu thang nữa.`;
}
export function expandGrounds(state: SchoolState, kind: Expansion): ActionResult {
  const problem = expansionProblem(state, kind);
  if (problem) return { state, ok: false, message: problem };
  const cost = expansionCost(state.grounds, kind);
  if (state.fund < cost) return { state, ok: false, message: `Cần ${formatVND(cost)}, ngân quỹ còn ${formatVND(state.fund)}.` };
  const { floors, columns } = state.grounds, stairs = stairsOf(state.grounds);
  const [grounds, label, message] = kind === 'floor' ? [{ floors: floors + 1, columns, stairs }, `Xây Tầng ${floors + 1}`, `Tầng ${floors + 1} đã xong khung, chọn ô trống để xây phòng.`] as const
    : kind === 'column' ? [{ floors, columns: columns + 1, stairs }, `Mở rộng sang phải, ô thứ ${columns + 1}`, 'Trường dài thêm một ô ở mọi tầng.'] as const
    : [{ floors, columns, stairs: stairs + 1 }, `Xây cầu thang số ${stairs + 2}`, `Xong cầu thang số ${stairs + 2}, giờ có thể mở rộng sang phải thêm ${COLUMNS_PER_STAIRS} ô.`] as const;
  return { state: { ...spend(state, 'xay_dung', label, cost), grounds }, ok: true, message };
}

// ---------------------------------------------------------------------------
// Phòng
// ---------------------------------------------------------------------------

export function buildRoom(state: SchoolState, type: RoomTypeId, slotId: string): ActionResult {
  const def = ROOM_DEFS[type];
  const problem = placementProblem(state, type, getSlot(slotId));
  if (problem) return { state, ok: false, message: problem };
  const cost = def.levels[0]?.cost ?? 0;
  if (state.fund < cost) return { state, ok: false, message: `Cần ${formatVND(cost)}, ngân quỹ còn ${formatVND(state.fund)}.` };
  const number = Math.max(0, ...state.rooms.map((r) => Number(r.id.split('-')[1]) || 0)) + 1;
  const room: Room = { id: `phong-${number}`, type, level: 1, slot: slotId, classId: null, builtOn: state.date };
  const built = { ...spend(state, 'xay_dung', `Xây ${def.name}`, cost), rooms: [...state.rooms, room] };
  const next = type === 'phong_hoc' ? openAdmissionIfReady(built) : built;
  return { state: next, ok: true, message: next.admission && !state.admission ? `Khánh thành ${def.name}! Đủ phòng rồi, mùa tuyển sinh lớp 10 đã mở.` : `Khánh thành ${def.name}!` };
}

export function upgradeProblem(state: Pick<SchoolState, 'level' | 'fund'>, room: Room): string | null {
  const next = ROOM_DEFS[room.type].levels[room.level];
  if (!next) return 'Phòng đã ở bậc cao nhất.';
  if (state.level < next.requiredSchoolLevel) return `Cần trường Cấp ${next.requiredSchoolLevel}.`;
  if (state.fund < next.cost) return `Cần ${formatVND(next.cost)}.`;
  return null;
}

export function upgradeRoom(state: SchoolState, roomId: string): ActionResult {
  const room = state.rooms.find((r) => r.id === roomId);
  if (!room) return { state, ok: false, message: 'Không tìm thấy phòng.' };
  const problem = upgradeProblem(state, room);
  const next = ROOM_DEFS[room.type].levels[room.level];
  if (problem || !next) return { state, ok: false, message: problem ?? 'Không thể nâng.' };
  return {
    state: { ...spend(state, 'xay_dung', `Nâng ${getRoomTitle(room)} lên bậc ${next.level}`, next.cost), rooms: state.rooms.map((r) => (r.id === roomId ? { ...r, level: next.level } : r)) },
    ok: true,
    message: `${getRoomTitle(room)} lên bậc ${next.level}: ${next.name}.`,
  };
}
/** Nâng một bậc cho mọi phòng cùng loại đủ điều kiện, phòng thấp bậc trước, tới khi hết tiền. */
export function upgradeAll(state: SchoolState, type: RoomTypeId): ActionResult {
  let next = state, count = 0;
  for (const room of state.rooms.filter((r) => r.type === type).sort((a, b) => a.level - b.level)) {
    const result = upgradeRoom(next, room.id);
    if (result.ok) { next = result.state; count++; }
  }
  return count > 0 ? { state: next, ok: true, message: `Đã nâng một bậc cho ${count} phòng, chi ${formatVND(state.fund - next.fund)}.` } : { state, ok: false, message: 'Chưa có phòng nào đủ điều kiện nâng.' };
}

export function demolishProblem(state: SchoolState, room: Room): string | null {
  if (room.classId) return `Lớp ${room.classId} đang học ở đây.`;
  if (room.type === 'phong_hieu_truong') return 'Hiệu trưởng cần một chỗ làm việc.';
  if (room.type === 'phong_giao_vien') return 'Trường luôn cần phòng giáo viên.';
  if (room.type === 'phong_hoc' && state.admission && state.admission.accepted.length > 0) return 'Phòng này đang chờ đón khóa mới.';
  return null;
}

export const demolishRefund = (room: Room): number =>
  Math.round(ROOM_DEFS[room.type].levels.slice(0, room.level).reduce((sum, l) => sum + l.cost, 0) * GAME_CONFIG.demolishRefund);

export function demolishRoom(state: SchoolState, roomId: string): ActionResult {
  const room = state.rooms.find((r) => r.id === roomId);
  if (!room) return { state, ok: false, message: 'Không tìm thấy phòng.' };
  const problem = demolishProblem(state, room);
  if (problem) return { state, ok: false, message: problem };
  const refund = demolishRefund(room);
  return { state: { ...spend(state, 'xay_dung', `Thanh lý ${getRoomTitle(room)}`, -refund), rooms: state.rooms.filter((r) => r.id !== roomId) }, ok: true, message: `Đã thanh lý ${getRoomTitle(room)}, thu lại ${formatVND(refund)}.` };
}
