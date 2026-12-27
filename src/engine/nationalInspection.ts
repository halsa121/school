import { GAME_CONFIG } from '../config/gameConfig';
import { academicStartYear } from '../data/calendarVN';
import { NATION_FAIR } from '../data/elite';
import { scaleOf } from '../data/provinceScale';
import { ROOM_DEFS } from '../data/rooms';
import type { FeedItem, SchoolState } from '../types';
import { addDays, diffDays, formatDate } from '../utils/date';
import { clamp } from '../utils/format';
import type { ActionResult } from './actions';
import { branchHalls, branchOf } from './branchCore';
import { sitesOf } from './campusCore';
import { trophies } from './contests';
import { postNotice } from './eventsEngine';
import { spreadWord, withReputation } from './fame';
import { worldAwards } from './olympiad';
import type { Criterion } from './outreach';
import { levelUpStatus, upgradeSchool } from './progression';
import { myRank, rankTotal } from './region';
import { newRng } from './rng';
import { activeSocieties } from './societyCore';
import { hidePenalty } from './storm';

const N = GAME_CONFIG.summit.national;
type Out = { state: SchoolState; feed: FeedItem[] };
const NEW_ROOMS = ['phong_nghien_cuu', 'nha_hat', 'nha_khach'] as const;
const mark = (n: number): string => n.toFixed(1).replace('.', ',');

/** Giải Nhất, Nhì cấp Quốc gia trong ba năm học gần nhất; đề tài hai em chỉ tính một giải. */
export function nationalTop(state: SchoolState): number {
  const from = academicStartYear(state.date) - N.prizeYears + 1, recent = trophies(state).filter((t) => t.year >= from && /^Giải (Nhất|Nhì)/.test(t.title));
  return recent.filter((t) => t.title.endsWith('Học sinh Giỏi Quốc gia')).length + new Set(recent.filter((t) => t.title.endsWith(NATION_FAIR)).map((t) => t.title + t.year)).size;
}
/** Phần phòng học, phòng chức năng cả hai cơ sở đạt chuẩn; phòng đỉnh cao chưa xây tính là chưa đạt. */
export function strongRooms(state: SchoolState): { share: number; missing: string[] } {
  const own = state.rooms.filter((r) => r.type === 'phong_hoc' || ROOM_DEFS[r.type].functional).map((r) => r.level as number), b = branchOf(state), missing = NEW_ROOMS.filter((type) => !state.rooms.some((r) => r.type === type));
  const away = b ? [...Array.from({ length: branchHalls(state) }, () => b.wings.phong_hoc as number), b.wings.chuc_nang as number] : [], all = [...own, ...away, ...missing.map(() => 0)];
  return { share: all.filter((level) => level >= N.roomLevel).length / Math.max(1, all.length), missing: missing.map((type) => ROOM_DEFS[type].name) };
}
/** Sáu tiêu chí toàn diện. */
export function nationalCriteria(state: SchoolState): Criterion[] {
  const world = worldAwards(state).filter((t) => /^(Huy chương|Giải)/.test(t.title)).length, top = nationalTop(state), rooms = strongRooms(state);
  const steady = activeSocieties(state).filter(([, s]) => s.steadySince !== null && diffDays(s.steadySince, state.date) >= N.steadyDays).length;
  const b = branchOf(state), running = b !== null && (b.classes.length > 0 || (b.aim === 'lien_cap' && state.summit.juniors.blocks.length > 0)), halls = state.rooms.filter((r) => r.type === 'phong_hoc'), average = halls.reduce((n, r) => n + r.level, 0) / Math.max(1, halls.length), ranks = new Set(sitesOf(state).flatMap((s) => s.dorm.rooms.map((r) => r.rank))).size;
  const ranking = state.rankings.reduce<SchoolState['rankings'][number] | null>((last, r) => (last === null || r.year > last.year ? r : last), null), place = ranking ? myRank(ranking) : null;
  const cohort = state.counters.cohorts.filter((c) => !c.pending).at(-1), size = Math.max(1, cohort?.studentCount ?? 0), best = cohort ? ((cohort.topCount ?? 0) / size) * 100 : 0, abroad = cohort ? (state.summit.abroad.filter((e) => e.year === cohort.graduationYear).length / size) * 100 : 0, need = N.topRate[scaleOf(state.place.provinceId).group - 1] ?? 18;
  const glad = state.summit.gladSince && state.happiness >= N.happiness ? diffDays(state.summit.gladSince, state.date) : 0;
  return [
    { name: 'Thành tích mũi nhọn', ok: world > 0 || top >= N.prizes, detail: `${world} huy chương, giải quốc tế; ${top}/${N.prizes} giải Nhất, Nhì Quốc gia trong ${N.prizeYears} năm học` },
    { name: 'Cơ sở vật chất', ok: rooms.share >= N.roomShare, detail: `${Math.floor(rooms.share * 100)}% phòng đạt bậc ${N.roomLevel}, cần ${Math.round(N.roomShare * 100)}%${rooms.missing.length > 0 ? `; chưa có ${rooms.missing.join(', ')}` : ''}` },
    { name: 'Phong trào bền vững', ok: steady >= N.clubs, detail: `${steady}/${N.clubs} câu lạc bộ hoạt động ổn định từ ${N.steadyDays} ngày` },
    { name: 'Quy mô phát triển', ok: (running && b !== null && b.balance >= N.balance) || (average >= N.keyRooms && ranks >= N.ranks), detail: b ? `Phân hiệu ${running ? `cân bằng ${Math.floor(b.balance)}/${N.balance}` : 'chưa có lớp học'}` : `Phòng học trung bình bậc ${mark(average)}/${N.keyRooms}, Ký túc xá ${ranks}/${N.ranks} hạng phòng` },
    { name: 'Vị thế và đầu ra', ok: place !== null && place <= N.place && (best >= need || abroad >= N.abroadRate), detail: `${ranking && place !== null ? `Hạng ${place}/${rankTotal(ranking)} toàn tỉnh` : 'Chưa xếp hạng'}, cần Nhóm ${N.place}; đại học tốp đầu ${mark(best)}/${need}%, du học ${mark(abroad)}/${N.abroadRate}%` },
    { name: 'Môi trường hạnh phúc', ok: glad >= N.gladDays, detail: `${Math.floor(state.happiness)}/${N.happiness}, giữ được ${glad}/${N.gladDays} ngày` },
  ];
}
/** Thang 100: mỗi tiêu chí đạt góp phần bằng nhau, rồi trừ thẳng những chuyện dư luận từng giấu. */
export const nationalScore = (state: SchoolState, list = nationalCriteria(state)): number => Math.max(0, Math.round((list.filter((c) => c.ok).length / list.length) * 100) - hidePenalty(state));
/** Đang vướng án phạt vì giấu giếm: dù đủ cả sáu tiêu chí cũng không còn đủ điểm. */
export const underPenalty = (state: SchoolState): boolean => 100 - hidePenalty(state) < N.pass;
export function nationalProblem(state: SchoolState): string | null {
  const { status, on } = state.summit.national, month = Number(state.date.slice(5, 7));
  if (state.level < N.level) return `Mở khóa ở Cấp ${N.level}.`;
  if (status === 'dat') return 'Trường đã đạt Kiểm định cấp Quốc gia.';
  if (status === 'hen' && on) return `Đoàn đến ngày ${formatDate(on)}.`;
  if (underPenalty(state)) return `Đang vướng án phạt dư luận, bị trừ ${hidePenalty(state)} điểm.`;
  if (status === 'truot' && on && diffDays(on, state.date) < N.retryDays) return `Đăng ký lại được từ ${formatDate(addDays(on, N.retryDays))}.`;
  return month >= 6 && month <= 8 ? 'Đoàn chỉ về trường trong năm học.' : null;
}
export function bookNational(state: SchoolState): ActionResult {
  const problem = nationalProblem(state), on = addDays(state.date, N.noticeDays);
  return problem ? { state, ok: false, message: problem } : { state: { ...state, summit: { ...state.summit, national: { status: 'hen', on } } }, ok: true, message: `Đoàn Kiểm định cấp Quốc gia sẽ về trường ngày ${formatDate(on)}.` };
}
/** Trao Huân chương; đủ mọi điều kiện khác thì trường lên Cấp 20 ngay trong lễ công bố. */
export function crown(state: SchoolState): Out {
  const honoured: SchoolState = { ...state, happiness: clamp(state.happiness + N.joy, 0, 100), reputation: withReputation(state, N.fame), wordOfMouth: spreadWord(state.wordOfMouth, N.word), teachers: state.teachers.map((t) => ({ ...t, stats: { ...t.stats, haiLong: clamp(t.stats.haiLong + N.mood, 0, 100) } })), summit: { ...state.summit, national: { status: 'dat', on: state.date } } };
  const feed: FeedItem[] = [{ icon: 'le', text: `${state.name} đạt Kiểm định cấp Quốc gia, nhận Huân chương và Bảng Vàng Quốc gia!`, tone: 'tot' }];
  let next = postNotice(honoured, 'v5l_dinh_cao', newRng(honoured, 680));
  const status = levelUpStatus(next);
  if (status.next === 20 && status.ready) {
    const up = upgradeSchool(next);
    next = up.state;
    if (up.message) feed.push({ icon: 'le', text: up.message, tone: 'tot' });
  }
  return { state: next, feed };
}
/** Mỗi sáng: theo dõi đợt Hạnh phúc liên tục và đón đoàn khi tới hẹn. */
export function nationalMorning(state: SchoolState): Out {
  const glad = state.happiness >= N.happiness ? state.summit.gladSince ?? state.date : null, next = glad === state.summit.gladSince ? state : { ...state, summit: { ...state.summit, gladSince: glad } }, { status, on } = next.summit.national;
  if (status !== 'hen' || (on ?? '') > next.date) return { state: next, feed: [] };
  const list = nationalCriteria(next), missed = list.filter((c) => !c.ok), score = nationalScore(next, list);
  if (missed.length === 0 && score >= N.pass) return crown(next);
  const why = missed.length > 0 ? `còn thiếu ${missed.map((c) => c.name.toLocaleLowerCase('vi')).join(', ')}` : `bị trừ ${hidePenalty(next)} điểm vì từng giấu chuyện`;
  return { state: { ...next, happiness: clamp(next.happiness - 2, 0, 100), summit: { ...next.summit, national: { status: 'truot', on: next.date } } }, feed: [{ icon: 'le', text: `Kiểm định cấp Quốc gia: ${score}/100 điểm, ${why}.`, tone: 'xau' }] };
}
/** Vừa nhận danh hiệu trong một hai ngày nay. */
export const crownedNow = (state: Pick<SchoolState, 'summit' | 'date'>): boolean => state.summit.national.status === 'dat' && state.summit.national.on !== null && diffDays(state.summit.national.on, state.date) <= 1;
