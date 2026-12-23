import { SIGHTS, SIGHT_UPKEEP, getSight, type SightDef, type SightId } from '../data/sights';
import type { SchoolState } from '../types';
import { formatVND } from '../utils/format';
import { spend, type ActionResult } from './actions';

export const ownsSight = (state: Pick<SchoolState, 'sights'>, id: SightId): boolean => state.sights.includes(id);
export const sightsOf = (state: Pick<SchoolState, 'sights'>): SightDef[] => SIGHTS.filter((s) => state.sights.includes(s.id));
/** Hạnh phúc cộng thêm từ mọi món cảnh trí đang có. */
export const sightJoy = (state: Pick<SchoolState, 'sights'>): number => sightsOf(state).reduce((sum, s) => sum + s.joy, 0);
export const sightUpkeep = (state: Pick<SchoolState, 'sights'>): number => Math.round((sightsOf(state).reduce((sum, s) => sum + s.cost, 0) * SIGHT_UPKEEP) / 1000) * 1000;

export function sightProblem(state: SchoolState, id: SightId): string | null {
  const def = getSight(id);
  if (ownsSight(state, id)) return 'Đã có';
  if (state.level < def.level) return `Mở từ Cấp trường ${def.level}`;
  if (state.fund < def.cost) return `Cần ${formatVND(def.cost)}`;
  return null;
}
export function buySight(state: SchoolState, id: SightId): ActionResult {
  const problem = sightProblem(state, id), def = getSight(id);
  if (problem) return { state, ok: false, message: `${problem}.` };
  return { state: spend({ ...state, sights: [...state.sights, id] }, 'xay_dung', def.name, def.cost), ok: true, message: `Đã đặt ${def.name.toLocaleLowerCase('vi')}.` };
}
/** Dỡ đi thì không lấy lại được tiền. */
export function removeSight(state: SchoolState, id: SightId): ActionResult {
  if (!ownsSight(state, id)) return { state, ok: false, message: 'Trường chưa có món này.' };
  return { state: { ...state, sights: state.sights.filter((s) => s !== id) }, ok: true, message: `Đã dỡ ${getSight(id).name.toLocaleLowerCase('vi')}.` };
}
