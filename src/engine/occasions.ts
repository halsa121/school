import { GAME_CONFIG } from '../config/gameConfig';
import { SCORED_SUBJECTS } from '../data/subjects';
import type { FeedItem, SchoolState } from '../types';
import { clamp } from '../utils/format';
import { bellsOf, type Span } from './bells';
import { ceremonyIndoors } from './flagCeremony';
import { TALK_PERIODS, dayKindFor, entriesOn, isTalkDay } from './timetable';

type Day = Pick<SchoolState, 'seed' | 'place' | 'date' | 'saturdayMorningClasses'> & Partial<Pick<SchoolState, 'teams'>>;

/** Buổi nghe cựu chiến binh nói chuyện dịp 22/12: cả trường xuống sân thay cho tiết 3 và 4. */
export function veteranTalk(state: Day): { span: Span; indoors: boolean } | null {
  if (!isTalkDay(state.date) || dayKindFor(state, state.date) !== 'school') return null;
  const { morning } = bellsOf(state), first = morning[TALK_PERIODS[0]], last = morning[TALK_PERIODS[1]];
  if (!first || !last) return null;
  const span: Span = [first[0], last[1]];
  return { span, indoors: ceremonyIndoors(state, span) };
}
/** Nghe xong: các em hiểu thêm môn Lịch sử và quý trường hơn. */
export function finishTalk(state: SchoolState): { state: SchoolState; feed: FeedItem[] } {
  const at = SCORED_SUBJECTS.indexOf('su'), { mastery, conduct, joy } = GAME_CONFIG.veteranTalk;
  return {
    state: { ...state, happiness: clamp(state.happiness + joy, 0, 100), students: state.students.map((s) => ({ ...s, conduct: clamp(s.conduct + conduct, 0, 100), mastery: s.mastery.map((m, i) => (i === at ? clamp(m + mastery, 0, 10) : m)) })) },
    feed: [{ icon: 'le', text: 'Các bác cựu chiến binh kể xong chuyện hành quân, cả trường đứng dậy vỗ tay rất lâu.', tone: 'tot' }],
  };
}

/** Giờ phụ huynh ngồi họp trong lớp; `null` là hôm nay không có họp. Phiên hỏi đáp với Hiệu trưởng mở giữa buổi. */
export function parentsHour(state: Day): Span | null {
  const day = state.date.slice(5);
  if (day !== '12-28' && day !== '05-30') return null;
  const entry = entriesOn(state.date).find((e) => e.id === 'hop_phu_huynh_1' || e.id === 'be_giang');
  if (!entry) return null;
  const bells = bellsOf(state), from = dayKindFor(state, state.date) === 'school' ? Math.max(1000, bells.leave + 25) : bells.noon + 32;
  return [from, from + 55];
}
/** Phiên hỏi đáp mở khi phụ huynh đã ngồi yên chỗ. */
export const parentsTalk = (hour: Span): number => hour[0] + 12;
