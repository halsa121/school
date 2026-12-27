import { GAME_CONFIG } from '../config/gameConfig';
import { STORMS_LIST, STORM_NAME } from '../data/summit';
import type { FeedItem, SchoolState, StormEntry, StormId } from '../types';
import { diffDays } from '../utils/date';
import { clamp } from '../utils/format';
import { chuyenMood } from './chuyen';
import { chuyenClasses } from './elite';
import { enqueueEvent, postNotice } from './eventsEngine';
import { withReputation } from './fame';
import { hashId } from './hash';
import { newRng } from './rng';

type Out = { state: SchoolState; feed: FeedItem[] };
const W = GAME_CONFIG.summit.storm;
const nothing = (state: SchoolState): Out => ({ state, feed: [] });
/** Khả năng từng chuyện nổ ra trong tuần này; 0 là chưa có cớ. */
export function stormChance(state: SchoolState, id: StormId): number {
  const { juniors } = state.summit, month = Number(state.date.slice(5, 7));
  switch (id) {
    case 'chay_suat': return chuyenClasses(state).length > 0 && month >= 4 && month <= 7 ? W.chance.chay_suat : 0;
    case 'ep_hoc': { const mood = chuyenMood(state); return mood !== null && mood < W.tired ? W.chance.ep_hoc * Math.min(1.6, 0.6 + (W.tired - mood) / 20) : 0; }
    case 'hoc_phi': return juniors.blocks.length === 0 || juniors.fee === 'thap' ? 0 : juniors.fee === 'cao' ? W.chance.hoc_phi_cao : juniors.lunch.on ? W.chance.hoc_phi : 0;
    case 'an_toan': return juniors.incident && diffDays(juniors.incident.on, state.date) <= W.near ? W.chance.an_toan : 0;
  }
}
/** Hết thời gian chờ chung, và chuyện này đủ lâu chưa lặp lại. */
const rested = (state: SchoolState, id: StormId): boolean => {
  const { storms } = state.summit, last = storms[0], same = storms.find((s) => s.id === id);
  return (!last || diffDays(last.on, state.date) >= (id === 'an_toan' ? W.cooldown / 2 : W.cooldown)) && (!same || diffDays(same.on, state.date) >= (id === 'an_toan' ? W.cooldown : W.same));
};
export const stormEvent = (id: StormId): string => `bao_${id}`;
/** Mỗi sáng Thứ 2 xét nhiều nhất một chuyện mới; chuyện từng giấu có thể vỡ lở. */
export function stormWeek(state: SchoolState): Out {
  if (state.level < W.level) return nothing(state);
  const leaked = leakWeek(state);
  if (leaked) return leaked;
  if (state.eventQueue.some((e) => e.eventId.startsWith('bao_'))) return nothing(state);
  const id = [...STORMS_LIST].reverse().find((x) => rested(state, x) && hashId(`${x}-${state.date}-${state.seed}`, 660) < stormChance(state, x));
  return id ? { state: enqueueEvent(state, { eventId: stormEvent(id), studentIds: [], teacherIds: [] }), feed: [{ icon: 'tin', text: `${STORM_NAME[id]}.`, tone: 'xau' }] } : nothing(state);
}
const hidden = (s: StormEntry): boolean => s.way === 'che_giau' && !s.blown;
function leakWeek(state: SchoolState): Out | null {
  const at = state.summit.storms.findIndex((s) => hidden(s) && diffDays(s.on, state.date) <= W.hide.weeks * 7 && hashId(`${s.id}${s.on}${state.date}`, 661) < W.hide.weekly), entry = state.summit.storms[at];
  if (!entry) return null;
  const next: SchoolState = { ...state, reputation: withReputation(state, -W.hide.fame), happiness: clamp(state.happiness - W.hide.joy, 0, 100), wordOfMouth: clamp(state.wordOfMouth - W.hide.word, 0, 100), summit: { ...state.summit, storms: state.summit.storms.map((s, i) => (i === at ? { ...s, blown: state.date } : s)) } };
  return { state: postNotice(next, 'v5d_vo_lo', newRng(next, 662)), feed: [{ icon: 'tin', text: `Chuyện từng giấu đã vỡ lở: ${STORM_NAME[entry.id]}. Uy tín tụt mạnh.`, tone: 'xau' }] };
}
/** Hiệu trưởng chọn cách xử lý. Nói thật thì sửa luôn cái gốc của chuyện đó. */
export function answerStorm(state: SchoolState, eventId: string, way: StormEntry['way']): SchoolState {
  const id = STORMS_LIST.find((x) => stormEvent(x) === eventId);
  if (!id) return state;
  const logged: SchoolState = { ...state, summit: { ...state.summit, storms: [{ id, on: state.date, way }, ...state.summit.storms].slice(0, 40) } };
  if (way === 'che_giau') return logged;
  const open: SchoolState = { ...logged, reputation: withReputation(logged, W.open.fame) }, { juniors, chuyen } = open.summit;
  switch (id) {
    case 'chay_suat': return open;
    case 'ep_hoc': return { ...open, happiness: clamp(open.happiness + 1, 0, 100), summit: { ...open.summit, chuyen: { ...chuyen, strain: Object.fromEntries(Object.entries(chuyen.strain).map(([k, v]) => [k, Math.max(0, v - W.open.strain)])) } } };
    case 'hoc_phi': return { ...open, summit: { ...open.summit, juniors: { ...juniors, fee: juniors.fee === 'cao' ? 'vua' : juniors.fee } } };
    case 'an_toan': return { ...open, summit: { ...open.summit, juniors: { ...juniors, lunch: { ...juniors.lunch, checks: 2 }, routes: juniors.routes.map((r) => ({ ...r, minder: true })) } } };
  }
}
/** Điểm trừ ở Kỳ Kiểm định cấp Quốc gia vì những chuyện đã giấu trong ba năm gần đây. */
export const hidePenalty = (state: Pick<SchoolState, 'summit' | 'date'>): number => state.summit.storms.filter((s) => s.way === 'che_giau' && diffDays(s.blown ?? s.on, state.date) <= W.hide.years * 365).reduce((n, s) => n + (s.blown ? W.hide.blown : W.hide.mark), 0);
