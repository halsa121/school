import { GAME_CONFIG } from '../config/gameConfig';
import { DAILY_EVENTS, DAILY_WAIT, isDaily } from '../data/dailyEvents';
import { QUICK_EVENTS } from '../data/dailyQuick';
import type { ActiveEvent, DayMoment, FeedItem, QuickEvent, QuickVariant, SchoolState } from '../types';
import { addDays } from '../utils/date';
import { castDaily, sceneOf, type Scene } from './dailyCast';
import { applyEffect, enqueueEvent, eventsThisWeek, fillEventText, isEligible } from './eventsEngine';
import { newRng } from './rng';

const D = GAME_CONFIG.events.daily;
const LOG_KEEP = 140;
/** Tháng này đã có mấy chuyện đời thường phải hỏi ý Hiệu trưởng, kể cả chuyện đang chờ. */
export const askedThisMonth = (state: Pick<SchoolState, 'eventLog' | 'eventQueue' | 'date'>): number =>
  state.eventLog.filter((e) => e.kind === 'ben_le' && isDaily(e.eventId) && e.date.slice(0, 7) === state.date.slice(0, 7) && !e.eventId.startsWith('n08_den_van')).length + state.eventQueue.filter((q) => isDaily(q.eventId)).length;
const resting = (state: SchoolState, id: string): boolean => (state.eventCooldowns[id] ?? '') > state.date;
const inSeason = (state: SchoolState, months?: readonly number[]): boolean => !months?.length || months.includes(Number(state.date.slice(5, 7)));

/** Một chuyện nhanh xảy ra: đổi chỉ số, báo bảng tin, ghi nhật ký, đăng Góc tâm sự; thời gian vẫn trôi. */
export function runQuick(state: SchoolState, event: QuickEvent, active: ActiveEvent, variant: QuickVariant): { state: SchoolState; feed: FeedItem[] } {
  const rng = newRng(state, 692), text = fillEventText(state, active, rng.pick(variant.texts)), title = fillEventText(state, active, event.title);
  let next = variant.effects.reduce((s, effect) => applyEffect(s, active, effect, rng), state);
  if (variant.post) next = applyEffect(next, active, { kind: 'post', template: variant.post }, rng);
  const good = variant.effects.reduce((sum, e) => sum + ('value' in e && typeof e.value === 'number' ? e.value : e.kind === 'drive' ? e.days / 5 : 0), 0);
  const note = { date: state.date, text, tone: good > 0 ? 'tot' as const : good < 0 ? 'xau' as const : 'trung_tinh' as const };
  return {
    state: {
      ...next, eventCooldowns: { ...next.eventCooldowns, [event.id]: addDays(state.date, DAILY_WAIT) },
      eventLog: [{ date: state.date, eventId: event.id, title, choice: '', outcome: text, kind: 'nhanh' as const }, ...next.eventLog].slice(0, LOG_KEEP),
      students: next.students.map((s) => (active.studentIds.includes(s.id) ? { ...s, notes: [note, ...s.notes].slice(0, 40) } : s)),
      teachers: next.teachers.map((t) => (active.teacherIds.includes(t.id) ? { ...t, notes: [note, ...t.notes].slice(0, 40) } : t)),
    },
    feed: [{ icon: 'nguoi', text: `${title}: ${text}`, tone: note.tone }],
  };
}
/** Bốc lần lượt theo trọng số tới khi gặp chuyện hợp cảnh. */
function draw<T extends { no?: number; id: string; weight: number }>(scene: Scene, pool: T[]): { item: T; active: ActiveEvent; way: string } | null {
  const left = [...pool];
  while (left.length > 0) {
    const item = scene.rng.weighted(left), cast = castDaily(scene, item.no ?? 0, item.id);
    if (cast) return { item, ...cast };
    left.splice(left.indexOf(item), 1);
  }
  return null;
}
export function rollQuick(state: SchoolState, moment: DayMoment, salt = 700): { state: SchoolState; feed: FeedItem[] } | null {
  const hit = draw(sceneOf(state, newRng(state, salt)), QUICK_EVENTS.filter((q) => q.moments.includes(moment) && !resting(state, q.id) && inSeason(state, q.months)));
  const variant = hit && (hit.item.variants[hit.way] ?? Object.values(hit.item.variants)[0]);
  return hit && variant ? runQuick(state, hit.item, hit.active, variant) : null;
}
export function rollAsked(state: SchoolState, moment: DayMoment, salt = 710): SchoolState | null {
  const pool = DAILY_EVENTS.filter((e) => e.moments?.includes(moment) && isEligible(state, e)).map((e) => ({ id: e.id, no: e.no ?? 0, weight: e.trigger.weight }));
  const hit = draw(sceneOf(state, newRng(state, salt)), pool);
  return hit && enqueueEvent(state, hit.active);
}
const ORDER: readonly DayMoment[] = ['cong', 'sang', 'choi', 'trua', 'chieu'];
/** Tới một lúc trong ngày học: có thể nảy ra một chuyện nhanh, hoặc một chuyện cần Hiệu trưởng quyết. */
export function dailyMoment(state: SchoolState, moment: DayMoment): { state: SchoolState; feed?: FeedItem[] } {
  if (state.students.length < D.minStudents) return { state };
  const at = ORDER.indexOf(moment), rng = newRng(state, 720 + at);
  const free = state.eventQueue.length === 0 && eventsThisWeek(state) < GAME_CONFIG.events.perWeek && askedThisMonth(state) < D.perMonth;
  if (free && rng.chance(D.askChance / ORDER.length)) { const next = rollAsked(state, moment, 730 + at); if (next) return { state: next }; }
  if (moment !== 'cong' && rng.chance(D.quickChance / (ORDER.length - 1))) { const done = rollQuick(state, moment, 740 + at); if (done) return done; }
  return { state };
}
/** Dựng ngay chuyện số `no`; `null` khi trường lúc này chưa hợp cảnh. Dùng cho bảng thử nghiệm và kiểm thử. */
export function stageDaily(state: SchoolState, no: number, salt = 750): SchoolState | null {
  const asked = DAILY_EVENTS.find((e) => e.no === no), told = QUICK_EVENTS.find((e) => e.no === no), scene = sceneOf(state, newRng(state, salt));
  if (asked) { const hit = castDaily(scene, no, asked.id); return hit && enqueueEvent({ ...state, eventQueue: [] }, hit.active); }
  const hit = told && castDaily(scene, no, told.id), variant = hit && (told.variants[hit.way] ?? Object.values(told.variants)[0]);
  return hit && variant ? runQuick(state, told, hit.active, variant).state : null;
}
