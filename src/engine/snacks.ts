import { GAME_CONFIG } from '../config/gameConfig';
import type { SchoolState } from '../types';
import { clamp } from '../utils/format';
import { hashId } from './hash';
import { isAbsent } from './learning';
import { nightsToday } from './night';
import { weatherToday } from './weather';

/** Buổi hàng quà: sáng, nghỉ trưa, lúc tan trường, tối. */
export type SnackTime = 's' | 'r' | 'c' | 't';
const SHARES: Readonly<Record<SnackTime, number>> = { s: 0.55, r: 0.55, c: 0.68, t: 0.68 };
export const snackTimeAt = (minute: number): SnackTime => (minute < 600 ? 's' : minute < 1110 ? 'c' : 't');
/** Bao nhiêu phần các em ghé mua; nhắc hạn chế thì vắng hẳn. */
export const snackShare = (state: Pick<SchoolState, 'policies'>, time: SnackTime): number => SHARES[time] * (state.policies.hang_rong === 'han_che' ? 0.4 : 1);
export const wantsSnack = (state: Pick<SchoolState, 'policies' | 'date'>, studentId: string, time: SnackTime): boolean => hashId(`${studentId}|${state.date}|${time}`, 91) < snackShare(state, time);

/** Rủ nhau mua quà: vui thêm một chút, hai em cùng mua thì thân thêm một chút. */
export function snackRound(state: SchoolState, time: SnackTime): SchoolState {
  if (weatherToday(state).kind === 'bao') return state;
  const night = time === 't' ? new Set(nightsToday(state).flatMap((n) => n.students.map((s) => s.id))) : null;
  const buyers = new Set(state.students.filter((s) => s.classId && (!night || night.has(s.id)) && wantsSnack(state, s.id, time) && !isAbsent(state, s)).map((s) => s.id));
  if (buyers.size === 0) return state;
  const bond = GAME_CONFIG.relations.snack;
  return {
    ...state,
    happiness: clamp(state.happiness + (GAME_CONFIG.vendors.snackJoy * buyers.size) / Math.max(1, state.students.length), 0, 100),
    students: state.students.map((s) => (buyers.has(s.id) ? { ...s, friends: s.friends.map((f) => (f.affinity > 4 && buyers.has(f.studentId) ? { ...f, affinity: Math.min(100, f.affinity + bond) } : f)) } : s)),
  };
}
