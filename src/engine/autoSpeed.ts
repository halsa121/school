import type { SchoolState } from '../types';
import { bellsOf } from './bells';
import { GATHER, bigDay, tripToday } from './dayOff';
import { hasNight, nightsToday, NIGHT_EARLY } from './night';
import { isFestivalDay } from './festive';
import { parentsHour } from './occasions';
import { teamDay } from './teamCore';
import { NATIONAL_FROM, NATIONAL_TO } from './teamTable';
import { dayKindFor, nationalExamOn } from './timetable';

/** Buổi tối tính từ lúc này; các nhóm và ngày hội đã về hết. */
const EVENING = 18 * 60 + 5;
export interface AutoSpeed { /** Đổi khi sang quãng khác, để biết người chơi đã tự chỉnh quãng nào. */ key: string; speed: 1 | 16 | 100; label: string }

/** Ngày nghỉ trống thì lướt qua x100, buổi tối trống x16, tối có lớp học thì tự về x1; `null` = theo tốc độ người chơi chọn. */
export function autoSpeed(state: SchoolState, minute: number): AutoSpeed | null {
  const kind = dayKindFor(state, state.date), free = kind === 'off' || kind === 'summer', trip = tripToday(state);
  if (minute >= bellsOf(state).night - NIGHT_EARLY && hasNight(state)) return { key: `${state.date}|hoc_toi`, speed: 1, label: nightsToday(state).every((n) => n.team) ? 'Đội tuyển học tối' : 'Học thêm buổi tối' };
  // Phụ huynh đang tới họp thì để đồng hồ chạy bình thường.
  const hour = parentsHour(state);
  if (hour && minute >= hour[0] - 25 && minute < hour[1] + 12) return null;
  if (free) {
    // Ngày thi Quốc gia: đợi các em làm bài xong rồi mới lướt.
    if (minute >= NATIONAL_FROM - 45 && minute < NATIONAL_TO && nationalExamOn(state, state.date)) return null;
    if (bigDay(state.date) || (trip && minute >= trip.from - GATHER && minute < trip.to)) return null;
    return { key: `${state.date}|nghi`, speed: 100, label: 'Ngày nghỉ — Tự động x100' };
  }
  // Trường không có phụ đạo hay đội tuyển thì buổi chiều cũng vắng như buổi tối.
  const bells = bellsOf(state), home = kind === 'half' ? bells.noon : bells.leave, training = teamDay(state).train.size > 0, quiet = Math.max(home + 60, training ? bells.team.chieu[1] + 15 : 0);
  if ((kind === 'school' || kind === 'half') && minute >= quiet && minute < EVENING && !isFestivalDay(state.date)) return { key: `${state.date}|chieu`, speed: 16, label: 'Buổi chiều nghỉ — Tự động x16' };
  return minute >= EVENING ? { key: `${state.date}|toi`, speed: 16, label: 'Buổi tối — Tự động x16' } : null;
}
