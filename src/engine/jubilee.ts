import { GAME_CONFIG } from '../config/gameConfig';
import { trophies } from './contests';
import type { FeedItem, JubileeEntry, SchoolState } from '../types';
import { clamp, formatVND } from '../utils/format';
import { spend } from './actions';
import { enqueueEvent, postNotice } from './eventsEngine';
import { withReputation } from './fame';
import { hashId } from './hash';
import { bestRoom } from './learning';
import { newRng } from './rng';

type Out = { state: SchoolState; feed: FeedItem[] };
const J = GAME_CONFIG.summit.jubilee, TR = 1_000_000;
const nothing = (state: SchoolState): Out => ({ state, feed: [] });
/** Tuổi trường vào ngày 05/09 của năm lịch này. */
export const schoolAge = (date: string): number => Number(date.slice(0, 4)) - Number(GAME_CONFIG.startDate.slice(0, 4));
/** Hôm nay là ngày Đại lễ, thay cho buổi kỷ niệm nhỏ hằng năm. */
export const jubileeToday = (state: Pick<SchoolState, 'date' | 'level'>): boolean => state.level >= J.level && state.date.slice(5) === J.day && schoolAge(state.date) > 0 && schoolAge(state.date) % J.every === 0;
export const nextJubilee = (date: string): { age: number; year: number } => { const age = schoolAge(date) + (date.slice(5) > J.day ? 1 : 0), at = Math.max(J.every, Math.ceil(age / J.every) * J.every); return { age: at, year: Number(GAME_CONFIG.startDate.slice(0, 4)) + at }; };
/** Kỷ vật đưa vào Phòng Truyền thống: kể đúng những gì trường đã có tới mốc này. */
function relicOf(state: SchoolState, age: number): string {
  const names = state.summit.names, top = trophies(state).find((t) => /Quốc tế$|Châu Á$/.test(t.title)) ?? trophies(state).find((t) => t.title.endsWith('Quốc gia')), retired = state.retirees[0];
  if (names.length > 1 && !state.summit.jubilees.some((j) => j.relic.startsWith('Tấm biển'))) return `Tấm biển cũ mang tên ${names[0]?.name}`;
  if (top && !state.summit.jubilees.some((j) => j.relic.includes(top.name))) return `Tập giấy nháp của ${top.name}, ${top.title}`;
  if (retired && !state.summit.jubilees.some((j) => j.relic.includes(retired.fullName))) return `Viên phấn cuối cùng của ${retired.fullName}`;
  return `Chiếc dùi trống khai giảng năm thứ ${age}`;
}
export function jubileeMorning(state: SchoolState): Out {
  if (state.level < J.level) return nothing(state);
  if (state.date.slice(5) === J.ask && schoolAge(state.date) > 0 && schoolAge(state.date) % J.every === 0) return { state: enqueueEvent(state, { eventId: 'chuan_bi_dai_le', studentIds: [], teacherIds: [], vars: { nam: String(schoolAge(state.date)) } }), feed: [] };
  if (!jubileeToday(state) || state.summit.jubilees.some((j) => j.age === schoolAge(state.date))) return nothing(state);
  const age = schoolAge(state.date), plan = state.summit.jubileePlan ?? 'nho', indoor = bestRoom(state, 'nha_hat') > 0, home = state.alumni.filter((a) => hashId(a.studentId + age, 670) < J.share[plan] * (a.successful ? 1.3 : 1)), gifts = new Map<string, number>();
  for (const a of home) if (a.successful || hashId(a.studentId + age, 671) < 0.08) gifts.set(a.studentId, Math.round(((J.gift[0] + hashId(a.studentId + age, 672) * (J.gift[1] - J.gift[0])) * (indoor ? J.stage : 1) * (plan === 'lon' ? 1.25 : 1)) / TR) * TR);
  const total = [...gifts.values()].reduce((n, g) => n + g, 0), guests = home.length + state.retirees.length + Math.round(state.students.length * J.parents), entry: JubileeEntry = { age, year: Number(state.date.slice(0, 4)), venue: indoor ? 'nha_hat' : 'san_truong', guests, raised: total, relic: relicOf(state, age) };
  let next: SchoolState = {
    ...state, reputation: withReputation(state, J.fame[plan] * (indoor ? 1 : 0.7)), happiness: clamp(state.happiness + J.joy[plan], 0, 100), teachers: state.teachers.map((t) => ({ ...t, stats: { ...t.stats, haiLong: clamp(t.stats.haiLong + J.mood[plan], 0, 100) } })),
    summit: { ...state.summit, jubilees: [entry, ...state.summit.jubilees], jubileePlan: null }, alumniFund: total > 0 ? { balance: state.alumniFund.balance + total, log: [{ on: state.date, amount: total, text: `Đại lễ ${age} năm` }, ...state.alumniFund.log].slice(0, 40) } : state.alumniFund,
    alumni: state.alumni.map((a) => { const g = gifts.get(a.studentId); return g ? { ...a, donatedTotal: a.donatedTotal + g } : a; }),
  };
  if (state.summit.jubileePlan === null) next = spend(next, 'su_kien', `Đại lễ ${age} năm`, Math.min(J.cost.nho, Math.max(0, next.fund)));
  if (next.students.length > 0) for (const salt of [673, 674]) next = postNotice(next, 'v5l_dai_le', newRng(next, salt), {}, { nam: String(age) });
  return { state: next, feed: [{ icon: 'le', text: `Đại lễ ${age} năm ở ${indoor ? 'Hội trường Lớn' : 'Sân trường'}: ${guests} người về dự, Quỹ Học bổng nhận ${formatVND(total)}.`, tone: 'tot' }] };
}
