import { ROOM_DEFS } from '../data/rooms';
import type { Room, SchoolState, Student } from '../types';
import { hashId } from './hash';
import { averageAffinity } from './classLife';
import { clamp } from '../utils/format';

/** Bốn nhu cầu hằng ngày của một em, mỗi thứ từ 0 (thiếu hẳn) tới 100 (đủ đầy). */
export interface Needs { an: number; ve_sinh: number; nghi: number; ban: number }
export const NEED_NAMES: Readonly<Record<keyof Needs, string>> = { an: 'Ăn uống', ve_sinh: 'Vệ sinh', nghi: 'Nghỉ ngơi', ban: 'Bạn bè' };

type NeedState = Pick<SchoolState, 'rooms' | 'students' | 'workers' | 'date' | 'saturdayMorningClasses' | 'afternoonMode' | 'nightClasses'>;
/** Phần chung cho cả trường: chỗ ăn, chỗ đi vệ sinh đủ hay thiếu. */
function supplies(state: NeedState): { food: number; clean: number } {
  const total = Math.max(1, state.students.length), seats = (type: 'can_tin' | 'nha_ve_sinh') => state.rooms.reduce((sum, r) => (r.type === type ? sum + (ROOM_DEFS[type].levels[r.level - 1]?.capacity ?? 0) : sum), 0);
  const top = (type: Room['type']) => Math.max(0, ...state.rooms.filter((r) => r.type === type).map((r) => r.level));
  const hired = (role: string) => state.workers.some((w) => w.role === role);
  const canteen = top('can_tin'), toilet = top('nha_ve_sinh');
  return {
    // Chưa có căn tin thì ăn tạm hàng quà cổng trường.
    food: canteen === 0 ? 38 : clamp(52 + canteen * 3.6 + (hired('can_tin') ? 8 : -6), 0, 96),
    clean: toilet === 0 ? 5 : clamp((44 + toilet * 4 + (hired('lao_cong') ? 14 : 0)) * Math.min(1, 0.35 + (0.65 * seats('nha_ve_sinh')) / total), 0, 98),
  };
}
const minded = new WeakMap<NeedState, { food: number; clean: number }>();
const shared = (state: NeedState) => { let s = minded.get(state); if (!s) minded.set(state, (s = supplies(state))); return s; };

export function needsOf(state: NeedState, s: Student): Needs {
  const { food, clean } = shared(state), day = (salt: number) => (hashId(s.id + state.date, salt) - 0.5) * 18;
  const nights = state.nightClasses.filter((n) => n.students.includes(s.id)).length, fights = s.friends.filter((f) => f.affinity < 5).length;
  return {
    an: clamp(food + day(201), 0, 100),
    ve_sinh: clamp(clean + day(202), 0, 100),
    nghi: clamp(78 - (state.saturdayMorningClasses ? 7 : 0) - (state.afternoonMode === 'tu_do' ? 0 : state.afternoonMode === 'tang_cuong' ? 13 : 8) - nights * 11 + day(203), 0, 100),
    ban: clamp(44 + averageAffinity([s]) * 0.9 - fights * 13 + day(204), 0, 100),
  };
}

/** Nhu cầu của cả trường đủ hay thiếu, tính thành điểm Hạnh phúc. */
export function needsJoy(state: NeedState): number {
  if (state.students.length === 0) return 0;
  const total = state.students.reduce((sum, s) => { const n = needsOf(state, s); return sum + n.an * 0.3 + n.ve_sinh * 0.25 + n.nghi * 0.25 + n.ban * 0.2; }, 0);
  return (total / state.students.length - 52) * 0.16;
}
