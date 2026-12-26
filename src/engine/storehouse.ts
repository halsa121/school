import type { SchoolState } from '../types';
import { LOBBY_SLOT, SLOTS, WORLD, getSlot, inFrame, type Rect, type Slot } from './worldLayout';

/** Nhà kho không phải phòng xây được: nó dùng một hiên trống của Tầng 1. */
export const STORE_SLOT = 't1-4';
export const STORE_ZONE = 'room:kho';
type Frame = Pick<SchoolState, 'rooms' | 'grounds'>;
/** Ô đang làm nhà kho; trường xây phòng vào đó thì kho dọn sang hiên trống kế bên. `null` khi Tầng 1 kín chỗ. */
export function storeSlot(state: Frame): Slot | null {
  const free = (s: Slot) => inFrame(s, state.grounds) && !state.rooms.some((r) => r.slot === s.id), usual = getSlot(STORE_SLOT);
  return free(usual) ? usual : SLOTS.find((s) => s.floor === 1 && s.id !== LOBBY_SLOT && free(s)) ?? null;
}

interface Spot { x: number; y: number }
export interface Store {
  zone: typeof STORE_ZONE | 'hall:1';
  rect: Rect | null;
  /** Bục phát biểu, chồng ghế thứ `n`, chân giá treo dụng cụ. */
  podium: Spot;
  pile: (n: number) => Spot;
  rack: Spot;
  /** Cửa sau của kho, mở ra ngõ vòng về sân. */
  door: Spot | null;
}
/** Tâm cửa sau và chân tường, tính từ góc ô kho. */
const DOOR = 123, SILL = 130;
/** Đồ dùng chung cất ở đâu. Tầng 1 không còn chỗ làm kho thì mới để tạm dưới gầm Cầu thang 1. */
export function storePlan(state: Frame): Store {
  const rect = storeSlot(state)?.rect ?? null;
  if (rect) return { zone: STORE_ZONE, rect, podium: { x: rect.x + 168, y: rect.y + 176 }, pile: (n) => ({ x: rect.x + 20 + n * 19, y: rect.y + 172 }), rack: { x: rect.x + rect.w - 42, y: rect.y + 128 }, door: { x: rect.x + DOOR, y: rect.y + SILL } };
  const y = WORLD.baseY - 52;
  return { zone: 'hall:1', rect: null, podium: { x: WORLD.corridorX + 28, y: y - 1 }, pile: (n) => ({ x: WORLD.corridorX + 58 + n * 19, y }), rack: { x: WORLD.corridorX + 92, y: WORLD.baseY - 72 }, door: null };
}
