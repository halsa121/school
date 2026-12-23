import { GAME_CONFIG } from '../config/gameConfig';
import { NATION_FAIR } from '../data/elite';
import { scaleOf } from '../data/provinceScale';
import { ROOM_DEFS } from '../data/rooms';
import type { FeedItem, SchoolState } from '../types';
import { addDays, diffDays, formatDate } from '../utils/date';
import { clamp } from '../utils/format';
import type { ActionResult } from './actions';
import { clusterMedals, trophies } from './contests';
import { postNotice } from './eventsEngine';
import { withReputation } from './fame';
import type { Criterion } from './outreach';
import { newRng } from './rng';
import { activeSocieties } from './societyCore';

const I = GAME_CONFIG.inspection;
/** Tỉ lệ lớp 12 vào nhóm đại học top đầu cần có, theo quy mô giáo dục của tỉnh. */
export const topRateNeeded = (state: Pick<SchoolState, 'place'>): number => I.topRate[scaleOf(state.place.provinceId).group - 1] ?? 10;

/** Năm tiêu chí của Kỳ Kiểm định Chất lượng Toàn diện cấp Tỉnh. */
export function inspectionCriteria(state: SchoolState): Criterion[] {
  const steady = activeSocieties(state).filter(([, s]) => s.steadySince !== null && diffDays(s.steadySince, state.date) >= I.steadyDays).length;
  const rooms = state.rooms.filter((r) => r.type === 'phong_hoc' || ROOM_DEFS[r.type].functional), strong = rooms.filter((r) => r.level >= I.roomLevel).length, share = strong / Math.max(1, rooms.length);
  const medals = clusterMedals(state).length, fair = trophies(state).filter((t) => t.title.startsWith('Giải ') && t.title.endsWith(NATION_FAIR)).length;
  const cohort = state.counters.cohorts.filter((c) => !c.pending).at(-1), rate = cohort ? ((cohort.topCount ?? 0) / Math.max(1, cohort.studentCount)) * 100 : 0, need = topRateNeeded(state);
  return [
    { name: 'Câu lạc bộ', ok: steady >= I.clubs, detail: `${steady}/${I.clubs} câu lạc bộ hoạt động ổn định từ ${I.steadyDays} ngày` },
    { name: 'Phòng học, phòng chức năng', ok: share >= I.roomShare, detail: `${Math.round(share * 100)}% đạt bậc ${I.roomLevel}, cần ${Math.round(I.roomShare * 100)}%` },
    { name: 'Mũi nhọn', ok: medals >= I.medals || fair > 0, detail: `${medals}/${I.medals} Huy chương Cụm Chuyên${fair > 0 ? ', đã có giải Khoa học Kỹ thuật Quốc gia' : ', hoặc một giải Khoa học Kỹ thuật Quốc gia'}` },
    { name: 'Đại học top đầu', ok: rate >= need, detail: `${rate.toFixed(1).replace('.', ',')}% khóa gần nhất, tỉnh mình cần ${need}%` },
    { name: 'Hạnh phúc', ok: state.happiness >= I.happiness, detail: `${Math.floor(state.happiness)}/${I.happiness}` },
  ];
}
export function inspectionProblem(state: SchoolState): string | null {
  const { status, on } = state.inspection, month = Number(state.date.slice(5, 7));
  if (state.level < I.minLevel) return `Mở khóa ở Cấp ${I.minLevel}.`;
  if (status === 'dat') return 'Trường đã nhận Cờ Thi đua.';
  if (status === 'hen' && on) return `Đoàn đến ngày ${formatDate(on)}.`;
  if (status === 'truot' && on && diffDays(on, state.date) < I.retryDays) return `Đăng ký lại được từ ${formatDate(addDays(on, I.retryDays))}.`;
  return month >= 6 && month <= 8 ? 'Đoàn chỉ về trường trong năm học.' : null;
}
export function bookInspection(state: SchoolState): ActionResult {
  const problem = inspectionProblem(state);
  if (problem) return { state, ok: false, message: problem };
  const on = addDays(state.date, I.noticeDays);
  return { state: { ...state, inspection: { status: 'hen', on } }, ok: true, message: `Đoàn Kiểm định cấp Tỉnh sẽ về trường ngày ${formatDate(on)}.` };
}
/** Hôm đoàn tới: đủ cả năm tiêu chí thì nhận Cờ Thi đua Xuất sắc Cấp Tỉnh, đủ điều kiện lên Cấp 15. */
export function receiveInspection(state: SchoolState): { state: SchoolState; feed: FeedItem[] } {
  if (state.inspection.status !== 'hen' || (state.inspection.on ?? '') > state.date) return { state, feed: [] };
  const missed = inspectionCriteria(state).filter((c) => !c.ok), on = state.date;
  if (missed.length > 0) return { state: { ...state, happiness: clamp(state.happiness - 1.5, 0, 100), inspection: { status: 'truot', on } }, feed: [{ icon: 'le', text: `Kiểm định cấp Tỉnh: chưa đạt, còn thiếu ${missed.map((c) => c.name.toLocaleLowerCase('vi')).join(', ')}.`, tone: 'xau' }] };
  const next: SchoolState = { ...state, happiness: clamp(state.happiness + I.joy, 0, 100), reputation: withReputation(state, I.fame), inspection: { status: 'dat', on }, teachers: state.teachers.map((t) => ({ ...t, stats: { ...t.stats, haiLong: clamp(t.stats.haiLong + 4, 0, 100) } })) };
  return { state: postNotice(next, 'co_thi_dua', newRng(next, 81)), feed: [{ icon: 'le', text: `${state.name} nhận Cờ Thi đua Xuất sắc Cấp Tỉnh! Cờ đã treo trong Phòng Truyền thống.`, tone: 'tot' }] };
}
