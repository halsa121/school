import type { ActiveEvent, FeedItem, SchoolState, SummitAct } from '../types';
import { scaled } from '../data/rooms';
import { GAME_CONFIG } from '../config/gameConfig';
import { academyJoy, academyMorning } from './academy';
import { branchJoy, branchWeek } from './branch';
import { worldJoy, worldMorning } from './abroad';
import { hostingMorning } from './hosting';
import { jubileeMorning } from './jubilee';
import { giveHonour, staffLegacyMorning, trustSchool } from './mentoring';
import { nationalMorning } from './nationalInspection';
import { answerStorm, stormWeek } from './storm';
import { chuyenJoy, chuyenReport, chuyenWeek, settleAll } from './chuyen';
import { hasIdentity } from './identity';
import { juniorClose, juniorJoy, juniorMonth, juniorNewYear, juniorWeek } from './juniors';
import { bestRoom } from './learning';
import { olympicMorning } from './olympiad';
import { calendarOf, dayKindFor, weekdayIndex } from './timetable';

type Out = { state: SchoolState; feed: FeedItem[] };
const resting = (state: SchoolState): boolean => dayKindFor(state, state.date) === 'summer' || calendarOf(state.date).some((e) => ['nghi', 'he'].includes(e.kind) && state.date >= e.start && state.date <= e.end);
/** Cấp mở Giai đoạn IV; trước đó mọi việc dưới đây đều bỏ qua. */
export const SUMMIT_LEVEL = 16;

/** Mỗi sáng: gọi đúng những việc đến hẹn hôm nay của Giai đoạn IV. Phần nặng chỉ chạy sáng Thứ 2, đầu tháng hoặc ngày cố định. */
export function summitMorning(state: SchoolState): Out {
  if (state.level < SUMMIT_LEVEL) return { state, feed: [] };
  const feed: FeedItem[] = [], day = state.date.slice(5);
  let next = state;
  const run = (out: Out): void => { next = out.state; feed.push(...out.feed); };
  if (weekdayIndex(state.date) === 0) next = chuyenWeek(next, resting(state));
  if (weekdayIndex(state.date) === 0 && !resting(state)) run(branchWeek(next));
  if (weekdayIndex(state.date) === 0 && !resting(state)) run(juniorWeek(next));
  if (state.date.endsWith('-01')) run(juniorMonth(next));
  if (day === '09-01') run(juniorNewYear(next));
  if (day === '05-31') run(juniorClose(next));
  const kind = dayKindFor(state, state.date);
  run(staffLegacyMorning(next, kind === 'school' && !resting(state), weekdayIndex(state.date) === 0));
  if (weekdayIndex(state.date) === 0) run(stormWeek(next));
  run(jubileeMorning(next));
  run(olympicMorning(next));
  run(worldMorning(next));
  run(hostingMorning(next));
  run(nationalMorning(next));
  run(academyMorning(next, kind === 'school' && !resting(state), weekdayIndex(state.date) === 0));
  if (day === '12-29') run(chuyenReport(next, 1));
  if (day === '05-31') run(chuyenReport(next, 2));
  return { state: next, feed };
}
/** Cộng, trừ vào mức Hạnh phúc trường hướng tới. */
export const summitJoy = (state: SchoolState): number => (state.level < SUMMIT_LEVEL ? 0 : chuyenJoy(state) + branchJoy(state) + juniorJoy(state) + worldJoy(state) + academyJoy(state) + (hasIdentity(state, 'toan_dien') ? GAME_CONFIG.summit.identity.joy : 0) + scaled(GAME_CONFIG.roomEffects.world.stage, bestRoom(state, 'nha_hat')));

/** Những lựa chọn trong hộp thoại Giai đoạn IV. */
export function summitAct(state: SchoolState, act: SummitAct, active: ActiveEvent): SchoolState {
  const [teacher] = active.teacherIds;
  switch (act) {
    case 'kem_ca_nhom': return settleAll(state, 'kem');
    case 'chuyen_ca_nhom': return settleAll(state, 'chuyen');
    case 'minh_bach': case 'che_giau': return answerStorm(state, active.eventId, act);
    case 'giu_danh_hieu': return teacher ? giveHonour(state, teacher) : state;
    case 'tin_moi_truong': return teacher ? trustSchool(state, teacher) : state;
    case 'dai_le_lon': return { ...state, summit: { ...state.summit, jubileePlan: 'lon' } };
    case 'dai_le_nho': return { ...state, summit: { ...state.summit, jubileePlan: 'nho' } };
  }
}
