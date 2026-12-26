import { getSlot } from '../engine/worldLayout';
import { streamOf } from '../engine/elite';
import type { Room, SchoolState } from '../types';

/** Bốn loại nhà vệ sinh; trường mới có một, hai phòng thì phải dùng chung. */
const TOILETS: Readonly<Record<number, readonly string[]>> = { 1: ['hs_chung'], 2: ['hs_nam', 'hs_nu'], 3: ['hs_nam', 'hs_nu', 'gv_chung'] };
const FULL = ['hs_nam', 'hs_nu', 'gv_nam', 'gv_nu', 'hs_nam', 'hs_nu'];

/** Biến thể hình vẽ của từng phòng, suy từ tình trạng trường lúc này chứ không ghi vào bản lưu. */
export function roomLooks(state: Pick<SchoolState, 'rooms' | 'streams' | 'date'>): Map<string, string> {
  const looks = new Map<string, string>(), toilets = state.rooms.filter((r) => r.type === 'nha_ve_sinh'), kinds = TOILETS[toilets.length] ?? FULL;
  toilets.forEach((r, i) => looks.set(r.id, kinds[i % kinds.length] as string));
  const above = new Set(state.rooms.map((r) => r.slot));
  const covered = (room: Room): boolean => { const { floor, column } = getSlot(room.slot); return above.has(`t${floor + 1}-${column}` as Room['slot']); };
  const month = Number(state.date.slice(5, 7)), season = month >= 2 && month <= 4 ? 'xuan' : month >= 5 && month <= 8 ? 'he' : month >= 9 && month <= 11 ? 'thu' : 'dong';
  for (const room of state.rooms) {
    if (room.type === 'lan_xe' || room.type === 'lan_xe_gv') looks.set(room.id, covered(room) ? 'gam' : 'mai');
    else if (room.type === 'vuon_sinh_hoc') looks.set(room.id, season);
    else if (room.type === 'phong_hoc') { const stream = streamOf(state, room.classId); if (stream) looks.set(room.id, stream); }
  }
  return looks;
}
