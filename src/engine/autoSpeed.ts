import type { SchoolState } from '../types';
import { bellsOf } from './bells';
import { GATHER, bigDay, tripToday } from './dayOff';
import { isFestivalDay, showSpan } from './festive';
import { labourShift } from './labour';
import { NIGHT_EARLY, NIGHT_END, hasNight, nightsToday } from './night';
import { parentsHour } from './occasions';
import { NATIONAL_FROM, NATIONAL_TO, sessionsOf } from './teamTable';
import { dayKindFor, nationalExamOn, type DayKind } from './timetable';

/** Trưa và chiều tối: mốc chia ba buổi trong ngày. */
const NOON = 12 * 60, EVENING = 18 * 60;
/** Tan học, xong việc thì chờ chừng này phút cho mọi người ra về rồi mới lướt đi. */
const HOMEWARD = 60, LEAVING = 15;

/** `key` nhận ra từng quãng, để người chơi tự chỉnh lại tốc độ thì giữ tới hết quãng đó. */
export interface AutoSpeed { key: string; speed: 1 | 100; label: string }
type Busy = readonly [from: number, to: number];

/** Những quãng hôm nay trường có tiết hoặc có việc, tính cả lúc tới và lúc về. Lớp học tối tính riêng. */
export function busySpans(state: SchoolState): Busy[] {
  const kind = dayKindFor(state, state.date), out: Busy[] = [], bells = bellsOf(state);
  // Hạn xây phòng, ngày mở và chốt tuyển sinh: để người chơi tự lo cho kịp.
  if ((kind === 'off' || kind === 'summer') && bigDay(state.date)) return [[0, 24 * 60]];
  if (kind === 'school' || kind === 'half' || kind === 'ceremony') out.push([0, (kind === 'school' ? bells.leave : bells.noon) + HOMEWARD]);
  const show = showSpan(state), labour = labourShift(state), hour = parentsHour(state), trip = tripToday(state);
  if (kind === 'school' && isFestivalDay(state.date)) out.push([0, bells.leave + 80 + LEAVING]);
  if (show) out.push([show[0], show[1] + LEAVING]);
  if (labour) out.push([labour.gather, labour.to + LEAVING]);
  if (hour) out.push([hour[0] - 25, hour[1] + 12]);
  if (trip) out.push([trip.from - GATHER, trip.to + LEAVING]);
  if (nationalExamOn(state, state.date)) out.push([NATIONAL_FROM - 45, NATIONAL_TO + LEAVING]);
  if (sessionsOf(state, 'chieu').length > 0) out.push([bells.team.chieu[0] - 25, bells.team.chieu[1] + LEAVING]);
  return out;
}

const spansOf = new WeakMap<SchoolState, Busy[]>();
const known = (state: SchoolState): Busy[] => { let spans = spansOf.get(state); if (!spans) spansOf.set(state, (spans = busySpans(state))); return spans; };
const partOf = (minute: number): 'sang' | 'chieu' | 'toi' => (minute < NOON ? 'sang' : minute < EVENING ? 'chieu' : 'toi');
const NAME: Readonly<Record<ReturnType<typeof partOf>, string>> = { sang: 'Buổi sáng trống', chieu: 'Buổi chiều trống', toi: 'Buổi tối trống' };
const isOff = (kind: DayKind): boolean => kind === 'off' || kind === 'summer';

/** Buổi nào không có tiết, không có hoạt động gì thì lướt qua x100, tối có lớp học thì tự về x1; `null` = theo tốc độ người chơi chọn. */
export function autoSpeed(state: SchoolState, minute: number): AutoSpeed | null {
  const night = bellsOf(state).night - NIGHT_EARLY;
  if (minute >= night && minute < NIGHT_END + NIGHT_EARLY && hasNight(state)) return { key: `${state.date}|hoc_toi`, speed: 1, label: nightsToday(state).every((n) => n.team) ? 'Đội tuyển học tối' : 'Học thêm buổi tối' };
  const spans = known(state);
  if (spans.some(([from, to]) => minute >= from && minute < to)) return null;
  const part = partOf(minute), whole = spans.length === 0 && isOff(dayKindFor(state, state.date));
  return { key: `${state.date}|${whole ? 'nghi' : part}`, speed: 100, label: `${whole ? 'Ngày nghỉ' : NAME[part]} — Tự động x100` };
}

/** Còn bao nhiêu phút thì tới việc kế tiếp trong ngày; để quãng x100 dừng đúng lúc, không lỡ mất đoạn đầu. */
export function untilBusy(state: SchoolState, minute: number): number {
  const starts = known(state).map(([from]) => from);
  if (hasNight(state)) starts.push(bellsOf(state).night - NIGHT_EARLY);
  return Math.min(Infinity, ...starts.filter((from) => from > minute).map((from) => from - minute));
}
