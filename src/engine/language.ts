import { GAME_CONFIG } from '../config/gameConfig';
import { CERT_DATES, ELITE_LEVEL, bandText } from '../data/elite';
import { SCORED_SUBJECTS, scoredIndex } from '../data/subjects';
import type { FeedItem, SchoolState, Student } from '../types';
import { spend, type ActionResult } from './actions';
import { standingOf } from './grades';
import { hashId } from './hash';
import { bestOf, noticeStudy } from './insight';
import { bestRoom } from './learning';
import { societyOn } from './societyCore';
import { gradeOf } from './teamCore';

const L = GAME_CONFIG.language, ANH = scoredIndex('anh');
export const bestBand = (s: Pick<Student, 'certs'>): number => s.certs?.reduce((m, c) => Math.max(m, c.band), 0) ?? 0;

/** Vì sao em chưa ôn thi chứng chỉ được; `null` là đủ điều kiện. */
export function certProblem(s: Student): string | null {
  if (gradeOf(s) < 11) return 'Chỉ dành cho khối 11 và 12.';
  const mark = standingOf(s).subjects[ANH] ?? standingOf(s).average, keen = s.traits.includes('uoc_mo_du_hoc'), shown = s.insight.stage > 0 && bestOf(s) === SCORED_SUBJECTS[ANH];
  return mark >= L.mark || ((keen || shown) && mark >= L.mark - 1) ? null : 'Cần điểm Tiếng Anh từ 6,5.';
}
/** Các em sẽ đăng ký, em nào khá Tiếng Anh hơn được nhận trước. */
export const learners = (state: SchoolState): Student[] => state.students.filter((s) => certProblem(s) === null && bestBand(s) < 8).sort((a, b) => (standingOf(b).subjects[ANH] ?? 0) - (standingOf(a).subjects[ANH] ?? 0)).slice(0, L.seats);
export function toggleCourse(state: SchoolState): ActionResult {
  if (state.level < ELITE_LEVEL) return { state, ok: false, message: `Mở khóa ở Cấp ${ELITE_LEVEL}.` };
  if (state.language.open) return { state: { ...state, language: { ...state.language, open: false } }, ok: true, message: 'Đã đóng lớp ôn chứng chỉ.' };
  if (!state.teachers.some((t) => t.subjectGroup === 'ngoai_ngu' && !t.suspended)) return { state, ok: false, message: 'Cần ít nhất một thầy cô Ngoại ngữ.' };
  const list = learners(state);
  return list.length === 0 ? { state, ok: false, message: 'Chưa có em nào đủ điều kiện.' } : { state: { ...state, language: { open: true, prep: Object.fromEntries(list.map((s) => [s.id, state.language.prep[s.id] ?? 0])) } }, ok: true, message: `${list.length} em đăng ký ôn chứng chỉ.` };
}
/** Buổi ôn cuối giờ mỗi ngày học; CLB Ngoại ngữ và phòng học tiếng giúp nhanh hơn. */
export function courseDay(state: SchoolState): SchoolState {
  if (!state.language.open) return state;
  const teacher = Math.max(40, ...state.teachers.filter((t) => t.subjectGroup === 'ngoai_ngu' && !t.suspended).map((t) => t.stats.chuyenMon)), club = new Set(societyOn(state, 'ngoai_ngu') ? state.societies.ngoai_ngu?.members ?? [] : []);
  const step = L.pace * (0.5 + teacher / 150) * (0.85 + bestRoom(state, 'phong_ngoai_ngu') * 0.04), alive = new Set(state.students.map((s) => s.id));
  const prep = Object.fromEntries(Object.entries(state.language.prep).filter(([id]) => alive.has(id)).map(([id, p]) => [id, Math.min(1, p + step * (club.has(id) ? L.club : 1))]));
  return { ...state, language: { ...state.language, prep }, students: state.students.map((s) => (s.id in prep ? noticeStudy({ ...s, mastery: s.mastery.map((m, i) => (i === ANH ? Math.min(10, m + L.lift) : m)) }, ANH, 0.12) : s)) };
}
/** Đầu tháng: trả phí tài liệu, nhận thêm em đủ điều kiện. */
export function courseMonth(state: SchoolState): SchoolState {
  if (!state.language.open) return state;
  const list = learners(state);
  if (list.length === 0) return { ...state, language: { ...state.language, open: false } };
  return { ...spend(state, 'luong', 'Lớp ôn Chứng chỉ Ngoại ngữ', L.fee + list.length * L.perStudent), language: { open: true, prep: Object.fromEntries(list.map((s) => [s.id, state.language.prep[s.id] ?? 0])) } };
}
/** Bậc điểm từ 3,0 tới 9,0, lẻ nửa bậc. */
export function bandOf(state: Pick<SchoolState, 'date'>, s: Student, prep: number): number {
  return Math.max(3, Math.min(9, Math.round((2.3 + (s.mastery[ANH] ?? 5) * 0.52 + prep * 1.05 + (hashId(s.id + state.date, 480) - 0.5) * 0.9) * 2) / 2));
}
export function certDay(state: SchoolState): { state: SchoolState; feed: FeedItem[] } {
  if (!CERT_DATES.includes(state.date.slice(5)) || Object.keys(state.language.prep).length === 0) return { state, feed: [] };
  const bands: number[] = [], students = state.students.map((s): Student => {
    const prep = state.language.prep[s.id];
    if (prep === undefined || prep < L.ready) return s;
    const band = bandOf(state, s, prep), before = bestBand(s);
    bands.push(band);
    return { ...noticeStudy(s, ANH, band >= 6.5 ? L.insight : L.insight / 2), certs: [...(s.certs ?? []), { on: state.date, band }].slice(-4), notes: [{ date: state.date, text: `Thi Chứng chỉ Ngoại ngữ đạt ${bandText(band)}${band > before && before > 0 ? `, hơn lần trước (${bandText(before)})` : ''}.`, tone: band >= 5.5 ? 'tot' as const : 'trung_tinh' as const }, ...s.notes].slice(0, 40) };
  });
  if (bands.length === 0) return { state, feed: [] };
  const top = Math.max(...bands), good = bands.filter((b) => b >= 6.5).length;
  return { state: { ...state, students }, feed: [{ icon: 'thi', text: `${bands.length} em thi Chứng chỉ Ngoại ngữ, cao nhất ${bandText(top)}${good > 0 ? `, ${good} em từ 6,5 trở lên` : ''}.`, tone: 'tot' }] };
}
