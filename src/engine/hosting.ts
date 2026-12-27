import { GAME_CONFIG } from '../config/gameConfig';
import { academicStartYear } from '../data/calendarVN';
import { WORLD_AWARD } from '../data/olympiad';
import { getHost } from '../data/partners';
import type { FeedItem, HostEvent, HostId, SchoolState } from '../types';
import { diffDays } from '../utils/date';
import { clamp, formatVND } from '../utils/format';
import { spend, type ActionResult } from './actions';
import { postNotice } from './eventsEngine';
import { withReputation } from './fame';
import { hashId } from './hash';
import { bestRoom } from './learning';
import { newRng } from './rng';
import { contestOf, gradeOf } from './teamCore';
import { WORKER_DEFS } from '../data/workers';
import { service } from './workers';

type Out = { state: SchoolState; feed: FeedItem[] };
const H = GAME_CONFIG.summit.hosting, TR = 1_000_000;
const fail = (state: SchoolState, message: string): ActionResult => ({ state, ok: false, message });
const nothing = (state: SchoolState): Out => ({ state, feed: [] });

/** Ngày tổ chức trong một năm học. */
export function hostDate(state: Pick<SchoolState, 'place'>, id: HostId, year: number): string {
  const day = getHost(id).day ?? contestOf(state, 'cum').date;
  return `${day >= '09-01' ? year : year + 1}-${day}`;
}
/** Suất đăng cai của năm học đang diễn ra. */
export const hostNow = (state: Pick<SchoolState, 'summit' | 'date'>): HostEvent | null => state.summit.hosts.find((h) => h.year === academicStartYear(state.date)) ?? null;
/** Vì sao chưa nhận đăng cai được; `null` là được. */
export function hostProblem(state: SchoolState, id: HostId): string | null {
  const def = getHost(id), on = hostDate(state, id, academicStartYear(state.date));
  if (state.level < H.level) return `Mở khóa ở Cấp ${H.level}.`;
  if (bestRoom(state, 'nha_hat') === 0) return 'Cần Hội trường Lớn.';
  if (bestRoom(state, 'nha_khach') === 0) return 'Cần Khu Nhà khách.';
  if (hostNow(state)) return 'Mỗi năm học chỉ đăng cai một sự kiện.';
  if (diffDays(state.date, on) < def.ahead) return `Phải đăng ký trước ${def.ahead} ngày.`;
  return state.fund < def.fee ? 'Quỹ trường không đủ.' : null;
}
export function applyHost(state: SchoolState, id: HostId): ActionResult {
  const problem = hostProblem(state, id), def = getHost(id), year = academicStartYear(state.date);
  if (problem) return fail(state, problem);
  const paid = spend(state, 'su_kien', `Đăng cai ${def.name}`, def.fee);
  return { state: { ...paid, summit: { ...paid.summit, hosts: [{ id, year, on: hostDate(state, id, year), done: false }, ...paid.summit.hosts].slice(0, 40) } }, ok: true, message: `Trường được giao đăng cai ${def.name}.` };
}
/** Trường chuẩn bị tới đâu, thang 0–100: hai công trình chính, nhân viên phục vụ và không khí trong trường. */
export function readiness(state: SchoolState): number {
  const roles = WORKER_DEFS.map((r) => service(state, r.id)), serve = roles.reduce((n, x) => n + x, 0) / Math.max(1, roles.length);
  return clamp(22 + bestRoom(state, 'nha_hat') * 2.6 + bestRoom(state, 'nha_khach') * 2.2 + serve * 20 + state.happiness * 0.12, 0, 100);
}
function hostDay(state: SchoolState): Out {
  const event = state.summit.hosts.find((h) => !h.done && h.on === state.date);
  if (!event) return nothing(state);
  const def = getHost(event.id), score = Math.round(clamp(readiness(state) + (hashId(event.id + event.on, 640) - 0.5) * 10, 0, 100)), share = score >= 60 ? score / 80 : score / 160;
  let next: SchoolState = { ...state, reputation: withReputation(state, def.fame * share), happiness: clamp(state.happiness + def.joy * share, 0, 100), summit: { ...state.summit, hosts: state.summit.hosts.map((h) => (h === event ? { ...h, done: true, score } : h)) } };
  if (event.id === 'hoi_thao') next = { ...next, teachers: next.teachers.map((t) => ({ ...t, stats: { ...t.stats, chuyenMon: Math.min(100, t.stats.chuyenMon + (t.stats.chuyenMon >= 95 ? 0.2 : 0.6)) } })) };
  if (event.id === 'thi_thu') {
    next = spend(next, 'su_kien', 'Lệ phí thí sinh Kỳ thi Thử Quốc gia', -Math.round(def.fee * 0.4));
    next = { ...next, students: next.students.map((s) => (s.classId && gradeOf(s) === 12 ? { ...s, mastery: s.mastery.map((m) => Math.min(10, m + 0.04)) } : s)) };
  }
  if (next.students.length > 0) next = postNotice(next, 'v5l_dang_cai', newRng(next, 641), {}, { su_kien: def.name });
  const word = score >= 85 ? 'chu đáo tới từng chỗ ngồi, các đoàn đều khen' : score >= 60 ? 'diễn ra êm đẹp' : 'còn lúng túng, vài đoàn phàn nàn chỗ nghỉ';
  return { state: next, feed: [{ icon: 'le', text: `${def.name} tại trường mình ${word}.`, tone: score >= 60 ? 'tot' : 'xau' }] };
}

// ---------------------------------------------------------------------------
// Hội trường Lớn: Đêm nhạc Gây quỹ, Lễ Vinh danh và Tổng kết
// ---------------------------------------------------------------------------

const patrons = (state: SchoolState): string[] => state.alumni.filter((a) => a.successful && hashId(a.studentId + academicStartYear(state.date), 642) < 0.35).map((a) => a.studentId);
export function galaProblem(state: SchoolState): string | null {
  if (bestRoom(state, 'nha_hat') === 0) return 'Cần Hội trường Lớn.';
  if (state.summit.gala === academicStartYear(state.date)) return 'Năm học này đã tổ chức.';
  if (patrons(state).length === 0) return 'Chưa có cựu học sinh thành đạt nhận lời.';
  return state.fund < H.gala ? 'Quỹ trường không đủ.' : null;
}
export function holdGala(state: SchoolState): ActionResult {
  const problem = galaProblem(state);
  if (problem) return fail(state, problem);
  const stage = 1 + bestRoom(state, 'nha_hat') * 0.05, gifts = new Map(patrons(state).map((id) => [id, Math.round(((H.galaGift[0] + hashId(id + state.date, 643) * (H.galaGift[1] - H.galaGift[0])) * stage) / TR) * TR])), total = [...gifts.values()].reduce((n, g) => n + g, 0);
  const paid = spend(state, 'su_kien', 'Đêm nhạc Gây quỹ Cựu học sinh', H.gala);
  return {
    state: {
      ...paid, happiness: clamp(paid.happiness + 0.8, 0, 100), summit: { ...paid.summit, gala: academicStartYear(state.date) }, alumniFund: { balance: paid.alumniFund.balance + total, log: [{ on: state.date, amount: total, text: 'Đêm nhạc Gây quỹ' }, ...paid.alumniFund.log].slice(0, 40) },
      alumni: paid.alumni.map((a) => { const g = gifts.get(a.studentId); return g ? { ...a, donatedTotal: a.donatedTotal + g } : a; }),
    },
    ok: true, message: `Đêm nhạc có ${gifts.size} cựu học sinh góp ${formatVND(total)} cho Quỹ Học bổng.`,
  };
}
/** Cuối năm học: vinh danh giải Quốc gia, Quốc tế và tổng kết các khối trong Hội trường Lớn. */
function honourDay(state: SchoolState): Out {
  if (state.date.slice(5) !== H.honourDay || bestRoom(state, 'nha_hat') === 0 || state.students.length === 0) return nothing(state);
  const from = `${academicStartYear(state.date)}-09-01`, won = state.students.reduce((n, s) => n + s.awards.filter((a) => a.date >= from && (WORLD_AWARD.test(a.title) || a.title.endsWith('Quốc gia'))).length, 0), juniors = state.summit.juniors.blocks.length > 0;
  if (won === 0 && !juniors) return nothing(state);
  return {
    state: { ...state, happiness: clamp(state.happiness + H.honourJoy, 0, 100), reputation: withReputation(state, Math.min(0.6, won * H.honourFame)) },
    feed: [{ icon: 'le', text: won > 0 ? `Lễ Vinh danh gọi tên ${won} giải Quốc gia, Quốc tế${juniors ? ', cả ba bậc học cùng dự' : ''}.` : 'Lễ Tổng kết Liên cấp ấm cúng trong Hội trường Lớn.', tone: 'tot' }],
  };
}
export function hostingMorning(state: SchoolState): Out {
  if (state.level < H.level) return nothing(state);
  const hosted = hostDay(state), honoured = honourDay(hosted.state);
  return { state: honoured.state, feed: [...hosted.feed, ...honoured.feed] };
}
