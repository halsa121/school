import type { ToolId } from '../data/activities';
import type { Room } from '../types';
import { WORLD, roomRect } from './worldLayout';

/** Món đang cầm trên tay khi đi lại; `bat_khong` là khay bát ăn xong mang trả quầy. */
export type KeptId = ToolId | 'bat_khong';
/** Chỗ cất của một món đồ: nơi đứng để lấy ra và cất lại. */
export interface ToolHome { x: number; y: number; zone: `room:${string}` | `hall:${number}` }

/** Đồ dùng chung để ở góc treo dưới gầm Cầu thang 1; giá treo vẽ ở `x`, chân tường ở `y`. */
export const RACK = { x: WORLD.corridorX + 92, y: WORLD.baseY - 72 } as const;
/** Những món treo trên giá: có người cầm đi thì móc để trống. */
export const RACK_TOOLS = ['choi_tre', 'cay_lau', 'choi', 'binh_tuoi', 'hop_do_nghe'] as const satisfies readonly ToolId[];
export type RackTool = (typeof RACK_TOOLS)[number];
const SHARED: ReadonlySet<string> = new Set([...RACK_TOOLS, 'sot_rac']);

/** Chỗ cất của `tool` khi dùng ở `zone`; `null` là đồ có sẵn tại chỗ hoặc mang trong túi. */
export function toolHome(tool: ToolId | string, zone: string, rooms: readonly Room[]): ToolHome | null {
  const room = zone.startsWith('room:') ? rooms.find((r) => `room:${r.id}` === zone) : undefined;
  // Trong lớp thì dùng góc vệ sinh của lớp, cạnh tủ cuối bảng.
  if (room?.classId && (tool === 'choi' || tool === 'sot_rac')) { const rect = roomRect(room); return { x: rect.x + (tool === 'choi' ? 268 : 250), y: rect.y + 138, zone: `room:${room.id}` }; }
  if (room?.type === 'can_tin' && tool === 'khay_com') { const rect = roomRect(room); return { x: rect.x + 62, y: rect.y + 152, zone: `room:${room.id}` }; }
  if (tool === 'hop_cuu_thuong') { const nurse = rooms.find((r) => r.type === 'phong_y_te'); if (!nurse) return null; const rect = roomRect(nurse); return { x: rect.x + 84, y: rect.y + 150, zone: `room:${nurse.id}` }; }
  if (!SHARED.has(tool)) return null;
  return { x: RACK.x, y: RACK.y + 34, zone: 'hall:1' };
}
