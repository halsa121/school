import { GAME_CONFIG } from '../config/gameConfig';
import { academicStartYear } from '../data/calendarVN';
import { identityName } from '../data/juniors';
import type { IdentityId, SchoolState } from '../types';
import type { ActionResult } from './actions';

export const ID = GAME_CONFIG.summit.identity;
export const hasIdentity = (state: Pick<SchoolState, 'summit'>, id: IdentityId): boolean => state.summit.identity?.id === id;
/** Hệ số của bản sắc đang theo; không theo hướng ấy thì bằng 1. */
export const identityFactor = (state: Pick<SchoolState, 'summit'>, id: IdentityId, factor: number): number => (hasIdentity(state, id) ? factor : 1);
/** Vì sao chưa chọn hay đổi được bản sắc; `null` là được. */
export function identityProblem(state: SchoolState, id: IdentityId): string | null {
  if (state.level < ID.level) return `Mở khóa ở Cấp ${ID.level}.`;
  const now = state.summit.identity;
  if (now?.id === id) return 'Trường đang theo hướng này.';
  const next = now ? now.year + ID.every : 0;
  return now && academicStartYear(state.date) < next ? `Đổi lại được từ năm học ${next}–${next + 1}.` : null;
}
export function chooseIdentity(state: SchoolState, id: IdentityId): ActionResult {
  const problem = identityProblem(state, id);
  if (problem) return { state, ok: false, message: problem };
  return { state: { ...state, summit: { ...state.summit, identity: { id, year: academicStartYear(state.date) } } }, ok: true, message: `Từ nay trường theo hướng ${identityName(id)}.` };
}
