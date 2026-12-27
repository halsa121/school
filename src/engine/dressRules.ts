import { GAME_CONFIG } from '../config/gameConfig';
import type { Policies, SchoolState } from '../types';
import { bellsOf } from './bells';
import { weekdayIndex } from './timetable';
import { isCold, isHot, isRaining, weatherToday } from './weather';

const D = GAME_CONFIG.policies.dress;
type With = { policies: Policies };
type Day = Pick<SchoolState, 'policies' | 'seed' | 'place' | 'date' | 'saturdayMorningClasses'>;

const winterMonth = (date: string): boolean => (D.winter as readonly number[]).includes(Number(date.slice(5, 7)));
/** Hôm nay cả trường mặc bộ mùa đông: theo nhiệt độ thật, hoặc theo lịch tháng đã định. */
export const wintry = (state: Day): boolean => (state.policies.mua_dong === 'lich_thang' ? winterMonth(state.date) : isCold(weatherToday(state)));
/** Mặc theo lịch tháng mà trời trái lịch: đang mặc đồ đông thì nóng, hoặc chưa tới lịch thì lạnh. */
export function outOfSeason(state: With & Pick<SchoolState, 'date'>, temp: number): 'nong' | 'lanh' | null {
  if (state.policies.mua_dong !== 'lich_thang') return null;
  return winterMonth(state.date) ? (temp >= D.warm ? 'nong' : null) : temp < D.chilly ? 'lanh' : null;
}
/** Buổi học cuối cùng trong tuần, ngày được mặc tự do khi trường cho phép. */
export const lastSchoolDay = (state: Pick<SchoolState, 'date' | 'saturdayMorningClasses'>): boolean => weekdayIndex(state.date) === (state.saturdayMorningClasses ? 5 : 4);
export const isFreeDay = (state: Day): boolean => state.policies.tu_do === 'bat' && lastSchoolDay(state);
/** Mưa to đúng lúc các em tới trường. */
export function floodedGate(state: Pick<SchoolState, 'seed' | 'place' | 'date'>): boolean {
  const w = weatherToday(state), { review } = bellsOf(state);
  return w.heavy && [review - 40, review - 20, review].some((m) => isRaining(w, m));
}
/** Hạnh phúc cộng trừ của riêng hôm nay do quy định đồng phục. */
export function dressMood(state: Day): number {
  const w = weatherToday(state), { policies } = state;
  let total = 0;
  if (policies.thu_hai === 'nghiem_trang' && weekdayIndex(state.date) === 0 && isHot(w)) total += D.joy.hotMonday;
  if (isFreeDay(state)) total += D.joy.freeDay;
  if (floodedGate(state)) total += policies.giay_dep === 'linh_hoat' ? D.joy.sandals : D.joy.wetShoes;
  if (outOfSeason(state, w.temp)) total += D.joy.wrongSeason;
  return total;
}
/** Nền nếp trang phục góp vào phần Nền nếp khi đón Đoàn Thẩm định. */
export const dressHabit = ({ policies }: With): number => (policies.thu_hai === 'nghiem_trang' ? D.visit.monday : 0) + (policies.phu_hieu === 'cong' && policies.giay_dep === 'bat_buoc' && policies.xu_phat !== 'nhe' ? D.visit.gate : 0);
