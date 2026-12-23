import type { SchoolState } from '../types';
import { bellsOf } from './bells';
import { GATHER, bigDay, tripToday } from './dayOff';
import { hasNight, NIGHT_EARLY } from './night';
import { dayKindOf } from './timetable';

/** Buổi tối tính từ lúc này; các nhóm và ngày hội đã về hết. */
const EVENING = 18 * 60 + 5;
export interface AutoSpeed { /** Đổi khi sang quãng khác, để biết người chơi đã tự chỉnh quãng nào. */ key: string; speed: 1 | 16 | 100; label: string }

/** Ngày nghỉ trống thì lướt qua x100, buổi tối trống x16, tối có lớp học thì tự về x1; `null` = theo tốc độ người chơi chọn. */
export function autoSpeed(state: SchoolState, minute: number): AutoSpeed | null {
  const kind = dayKindOf(state.date, state.saturdayMorningClasses), free = kind === 'off' || kind === 'summer', trip = tripToday(state);
  if (minute >= bellsOf(state).night - NIGHT_EARLY && hasNight(state)) return { key: `${state.date}|hoc_toi`, speed: 1, label: 'Học thêm buổi tối' };
  if (free) {
    if (bigDay(state.date) || (trip && minute >= trip.from - GATHER && minute < trip.to)) return null;
    return { key: `${state.date}|nghi`, speed: 100, label: 'Ngày nghỉ — Tự động x100' };
  }
  return minute >= EVENING ? { key: `${state.date}|toi`, speed: 16, label: 'Buổi tối — Tự động x16' } : null;
}
