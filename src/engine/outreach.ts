import { GAME_CONFIG } from '../config/gameConfig';
import type { FeedItem, SchoolState } from '../types';
import { addDays, diffDays, formatDate } from '../utils/date';
import { clamp } from '../utils/format';
import type { ActionResult } from './actions';
import { signingHabit } from './classBook';
import { activeSpeech } from './classLife';
import { postNotice } from './eventsEngine';
import { withReputation } from './fame';
import { postHolder } from './posts';
import { DEPARTMENTS } from '../data/posts';
import { dressHabit } from './dressRules';
import { newRng } from './rng';
import { activeClassIds, allClashes, slotActive } from './scheduler';

const V = GAME_CONFIG.accreditation;
export interface Criterion { name: string; ok: boolean; detail: string }
/** Bốn tiêu chí Đoàn Thẩm định chấm. */
export function criteria(state: SchoolState): Criterion[] {
  const strong = state.rooms.filter((r) => r.level >= V.roomLevel).length, share = strong / Math.max(1, state.rooms.length);
  const heads = DEPARTMENTS.filter((d) => postHolder(state, d.id)).length;
  const clashes = allClashes(state).length, idle = activeClassIds(state).reduce((sum, id) => sum + (state.timetables[id] ?? []).filter((c, i) => c.subject && !c.teacherId && slotActive(i, state.afternoonMode, state.saturdayMorningClasses)).length, 0), habit = signingHabit(state) + dressHabit(state);
  const flag = state.emulation.lastSummary !== null && diffDays(state.emulation.lastSummary.date, state.date) <= 21 && activeSpeech(state) !== null;
  const cohorts = state.counters.cohorts.filter((c) => c.passRate >= V.passRate).length;
  return [
    { name: 'Cơ sở vật chất', ok: share >= V.roomShare, detail: `${Math.round(share * 100)}% số phòng từ bậc ${V.roomLevel}, cần ${Math.round(V.roomShare * 100)}%` },
    { name: 'Tổ chuyên môn', ok: heads === DEPARTMENTS.length, detail: `${heads}/${DEPARTMENTS.length} tổ có tổ trưởng` },
    { name: 'Nền nếp', ok: clashes === 0 && idle === 0 && flag && habit >= V.signing, detail: [clashes > 0 ? `${clashes} chỗ trùng giờ` : '', idle > 0 ? `${idle} tiết chưa có người dạy` : '', flag ? '' : 'chưa chọn chủ đề chào cờ tháng này', habit >= V.signing ? '' : 'Sổ đầu bài ký chưa đều'].filter(Boolean).join(', ') || 'Thời khóa biểu, chào cờ, Sổ đầu bài đều tốt' },
    { name: 'Kết quả đầu ra', ok: cohorts >= V.cohorts, detail: `${cohorts}/${V.cohorts} khóa có từ ${V.passRate}% đỗ tốt nghiệp` },
  ];
}
export function visitProblem(state: SchoolState): string | null {
  const a = state.accreditation, month = Number(state.date.slice(5, 7));
  if (a.status === 'dat') return 'Trường đã đạt chuẩn.';
  if (state.level < V.minLevel) return `Mở khóa ở Cấp ${V.minLevel}.`;
  if (a.status === 'hen' && a.on) return `Đoàn đến ngày ${formatDate(a.on)}.`;
  if (a.status === 'truot' && a.on && diffDays(a.on, state.date) < V.retryDays) return `Đăng ký lại được từ ${formatDate(addDays(a.on, V.retryDays))}.`;
  return month >= 5 && month <= 9 ? 'Đoàn chỉ về trường từ tháng 10 đến tháng 4.' : null;
}
export function bookVisit(state: SchoolState): ActionResult {
  const problem = visitProblem(state);
  if (problem) return { state, ok: false, message: problem };
  const on = addDays(state.date, V.noticeDays);
  return { state: { ...state, accreditation: { status: 'hen', on } }, ok: true, message: `Đoàn Thẩm định sẽ về trường ngày ${formatDate(on)}.` };
}
/** Hôm đoàn tới: đủ bốn tiêu chí thì nhận Bằng Công nhận Trường Đạt Chuẩn. */
export function receiveVisit(state: SchoolState): { state: SchoolState; feed: FeedItem[] } {
  if (state.accreditation.status !== 'hen' || (state.accreditation.on ?? '') > state.date) return { state, feed: [] };
  const list = criteria(state), missed = list.filter((c) => !c.ok), on = state.date;
  if (missed.length > 0) return { state: { ...state, happiness: clamp(state.happiness - 1, 0, 100), accreditation: { status: 'truot', on } }, feed: [{ icon: 'le', text: `Đoàn Thẩm định: trường chưa đạt chuẩn, thiếu ${missed.map((c) => c.name.toLocaleLowerCase('vi')).join(', ')}.`, tone: 'xau' }] };
  const next: SchoolState = { ...state, happiness: clamp(state.happiness + V.joy, 0, 100), reputation: withReputation(state, V.fame), accreditation: { status: 'dat', on }, teachers: state.teachers.map((t) => ({ ...t, stats: { ...t.stats, haiLong: clamp(t.stats.haiLong + 5, 0, 100) } })) };
  return { state: postNotice(next, 'dat_chuan', newRng(state, 33)), feed: [{ icon: 'le', text: `${state.name} nhận Bằng Công nhận Trường Đạt Chuẩn! Từ nay có tài trợ thường niên mỗi tháng Một.`, tone: 'tot' }] };
}
