import { GAME_CONFIG } from '../config/gameConfig';
import { academicStartYear } from '../data/calendarVN';
import { ELITE_LEVEL, NATION_FAIR, WORLD_FAIR, PROVINCE_FAIR, RESEARCH, TOPICS, getTopic, type Topic } from '../data/elite';
import { getSubject, scoredIndex } from '../data/subjects';
import { sumEffect } from '../data/traits';
import type { FeedItem, Project, SchoolState, Student, Teacher } from '../types';
import { spend, type ActionResult } from './actions';
import { formatVND } from '../utils/format';
import { scaled } from '../data/rooms';
import { postNotice } from './eventsEngine';
import { spreadWord, withReputation } from './fame';
import { hashId } from './hash';
import { noticeStudy, noticeTalent } from './insight';
import { bestRoom, isAbsent } from './learning';
import { newRng } from './rng';
import { societyOn } from './societyCore';
import { campLift } from './campLift';
import { gradeOf } from './teamCore';

type Out = { state: SchoolState; feed: FeedItem[] };
const R = GAME_CONFIG.research;
const nothing = (state: SchoolState): Out => ({ state, feed: [] });
/** Đề tài của năm học này; sang năm mới thì sổ trống. */
export const projectsOf = (state: Pick<SchoolState, 'research' | 'date'>): Project[] => (state.research.year === academicStartYear(state.date) ? state.research.projects : []);
/** Sáu đề tài gợi ý của năm. */
export const topicsOf = (state: Pick<SchoolState, 'date' | 'seed'>): Topic[] => { const year = academicStartYear(state.date); return [...TOPICS].sort((a, b) => hashId(`${a.id}${year}`, state.seed) - hashId(`${b.id}${year}`, state.seed)).slice(0, 6); };

export function researchProblem(state: SchoolState): string | null {
  if (state.level < ELITE_LEVEL) return `Mở khóa ở Cấp ${ELITE_LEVEL}.`;
  if (!state.societies.khkt) return 'Cần thành lập CLB Khoa học Kỹ thuật & Lập trình.';
  if (!societyOn(state, 'khkt')) return 'CLB Khoa học Kỹ thuật đang tạm ngưng.';
  const md = state.date.slice(5), year = academicStartYear(state.date);
  if (state.date < `${year}-${RESEARCH.open}` || state.date > `${year}-${RESEARCH.close}` || md < '09-01') return 'Đăng ký đề tài từ 05/09 tới 20/12.';
  return projectsOf(state).length >= RESEARCH.max ? `Mỗi năm tối đa ${RESEARCH.max} đề tài.` : null;
}
const force = (s: Student, topic: Topic): number => topic.subjects.reduce((sum, id) => sum + (s.mastery[scoredIndex(id)] ?? 0), 0) / topic.subjects.length;
/** Học sinh khối 11, 12 làm được đề tài này; người của câu lạc bộ xếp trước. */
export function researchers(state: SchoolState, topic: Topic): Student[] {
  const club = new Set(state.societies.khkt?.members ?? []), busy = new Set(projectsOf(state).flatMap((p) => p.members));
  return state.students.filter((s) => gradeOf(s) >= 11 && !busy.has(s.id)).sort((a, b) => Number(club.has(b.id)) - Number(club.has(a.id)) || force(b, topic) - force(a, topic));
}
export function guidesFor(state: SchoolState, topic: Topic): Teacher[] {
  const groups = new Set(topic.subjects.map((id) => getSubject(id).group));
  return state.teachers.filter((t) => groups.has(t.subjectGroup) && !t.suspended).sort((a, b) => b.stats.chuyenMon - a.stats.chuyenMon);
}
/** Người hướng dẫn hiện tại; thầy cô nghỉ dài ngày thì có người tạm quyền làm thay để đề tài không dở dang. */
export function guideOf(state: SchoolState, project: Project): Teacher | null {
  const main = state.teachers.find((t) => t.id === project.guideId), topic = getTopic(project.topicId);
  if (main && !main.suspended) return main;
  return state.teachers.find((t) => t.contract?.coverFor === project.guideId && !t.suspended) ?? (topic ? guidesFor(state, topic)[0] ?? null : null);
}
export function startProject(state: SchoolState, topicId: string): ActionResult {
  const problem = researchProblem(state), topic = getTopic(topicId);
  if (problem || !topic) return { state, ok: false, message: problem ?? 'Không có đề tài này.' };
  if (projectsOf(state).some((p) => p.topicId === topicId)) return { state, ok: false, message: 'Đề tài này đang làm rồi.' };
  const members = researchers(state, topic).slice(0, RESEARCH.team), guide = guidesFor(state, topic)[0];
  if (members.length < RESEARCH.team) return { state, ok: false, message: 'Chưa đủ hai em khối 11, 12.' };
  if (!guide) return { state, ok: false, message: `Chưa có thầy cô môn ${topic.subjects.map((s) => getSubject(s).name).join(', ')} hướng dẫn.` };
  const project: Project = { topicId, members: members.map((s) => s.id), guideId: guide.id, progress: 0, stage: 'lam', results: [] };
  return { state: { ...state, research: { year: academicStartYear(state.date), projects: [...projectsOf(state), project] } }, ok: true, message: `${members.map((s) => s.fullName).join(' và ')} nhận đề tài, ${guide.fullName} hướng dẫn.` };
}
export function setGuide(state: SchoolState, topicId: string, teacherId: string): ActionResult {
  const topic = getTopic(topicId), t = topic && guidesFor(state, topic).find((x) => x.id === teacherId);
  if (!t || !projectsOf(state).some((p) => p.topicId === topicId && p.stage !== 'xong')) return { state, ok: false, message: 'Không đổi được người hướng dẫn.' };
  return { state: { ...state, research: { ...state.research, projects: state.research.projects.map((p) => (p.topicId === topicId ? { ...p, guideId: teacherId } : p)) } }, ok: true, message: `${t.fullName} hướng dẫn đề tài.` };
}

/** Mỗi ngày học làm thêm một chút. Câu lạc bộ tạm ngưng thì đề tài đứng yên. */
export function researchDay(state: SchoolState): SchoolState {
  const mine = projectsOf(state);
  if (!mine.some((p) => p.stage !== 'xong') || !societyOn(state, 'khkt')) return state;
  const shop = bestRoom(state, 'xuong_cong_nghe'), lift = new Map<string, number[]>(), people = new Map(state.students.map((s) => [s.id, s]));
  const projects = mine.map((p): Project => {
    const topic = getTopic(p.topicId), team = p.members.flatMap((id) => { const s = people.get(id); return s && !isAbsent(state, s) ? [s] : []; });
    if (p.stage === 'xong' || !topic || team.length === 0) return p;
    const guide = guideOf(state, p), skill = guide ? 0.45 + guide.stats.chuyenMon / 140 : 0.4, share = team.length / RESEARCH.team;
    for (const s of team) lift.set(s.id, topic.subjects.map(scoredIndex));
    return { ...p, progress: Math.min(1, p.progress + R.pace * skill * (0.7 + shop * 0.06) * (1 + scaled(GAME_CONFIG.roomEffects.world.lab, labLevel(state)) / 100) * share * (team.reduce((n, s) => n + force(s, topic), 0) / team.length / 8)) };
  });
  return { ...state, research: { ...state.research, projects }, students: state.students.map((s) => (lift.get(s.id) ?? []).reduce((x, i) => noticeStudy(x, i, R.insight), s)) };
}

const PRIZES = ['Giải Nhất', 'Giải Nhì', 'Giải Ba', 'Giải Khuyến khích'] as const;
// ---------------------------------------------------------------------------
// Hội thi Khoa học Kỹ thuật Quốc tế
// ---------------------------------------------------------------------------

const F = GAME_CONFIG.summit.fair;
export const labLevel = (state: Pick<SchoolState, 'rooms'>): number => bestRoom(state as SchoolState, 'phong_nghien_cuu');
/** Vì sao đề tài chưa lên đường dự Hội thi Quốc tế được; `null` là đủ điều kiện. */
export function worldFairProblem(state: SchoolState, p: Project): string | null {
  if (p.stage !== 'quoc_te') return 'Chỉ đề tài đạt Giải Nhất Quốc gia mới được dự.';
  if (labLevel(state) === 0) return 'Cần có Phòng Thí nghiệm & Nghiên cứu Chuẩn Quốc tế.';
  if (!guideOf(state, p)) return 'Chưa có thầy cô hướng dẫn.';
  return p.funded ? null : 'Chưa trích Quỹ Tài trợ Nghiên cứu để hoàn thiện sản phẩm.';
}
/** Gửi tiền từ ngân quỹ vào Quỹ Tài trợ Nghiên cứu Học sinh. */
export function giveLabFund(state: SchoolState, amount: number): ActionResult {
  if (state.level < F.level) return { state, ok: false, message: `Mở khóa ở Cấp ${F.level}.` };
  if (amount <= 0 || state.fund < amount) return { state, ok: false, message: 'Quỹ trường không đủ.' };
  const paid = spend(state, 'su_kien', 'Góp Quỹ Tài trợ Nghiên cứu Học sinh', amount);
  return { state: { ...paid, summit: { ...paid.summit, labFund: paid.summit.labFund + amount } }, ok: true, message: `Quỹ Tài trợ Nghiên cứu có ${formatVND(paid.summit.labFund + amount)}.` };
}
export function fundProject(state: SchoolState, topicId: string): ActionResult {
  const p = projectsOf(state).find((x) => x.topicId === topicId);
  if (!p || p.stage !== 'quoc_te' || p.funded) return { state, ok: false, message: 'Đề tài này không cần trích quỹ.' };
  if (state.summit.labFund < F.fund) return { state, ok: false, message: `Quỹ Tài trợ Nghiên cứu còn thiếu ${formatVND(F.fund - state.summit.labFund)}.` };
  return { state: { ...state, summit: { ...state.summit, labFund: state.summit.labFund - F.fund }, research: { ...state.research, projects: state.research.projects.map((x) => (x === p ? { ...x, funded: true as const } : x)) } }, ok: true, message: `Trích ${formatVND(F.fund)} hoàn thiện sản phẩm dự thi Quốc tế.` };
}
/** Ngày hội thi: đề tài đủ điều kiện thì lên đường, thiếu gì thì ở nhà. */
export function worldFairToday(state: SchoolState): Out {
  if (state.date.slice(5) !== F.day) return nothing(state);
  const mine = projectsOf(state).filter((p) => p.stage === 'quoc_te');
  if (mine.length === 0) return nothing(state);
  const feed: FeedItem[] = [], awards = new Map<string, string>();
  let next = state, star = '', best = '';
  const projects = state.research.projects.map((p): Project => {
    if (!mine.includes(p)) return p;
    const topic = getTopic(p.topicId)?.name ?? '', problem = worldFairProblem(state, p);
    if (problem) { feed.push({ icon: 'thi', text: `Đề tài "${topic}" lỡ Hội thi Quốc tế. ${problem}`, tone: 'xau' }); return { ...p, stage: 'xong' }; }
    const score = fairScore(state, p, 'quoc_te') + labLevel(state) * F.lab + F.funded + campLift(state, 'fair'), place = F.bars.findIndex((from) => score >= from), prize = WORLD_PRIZES[place];
    if (!prize) { feed.push({ icon: 'thi', text: `Đề tài "${topic}" chưa có giải ở ${WORLD_FAIR}.`, tone: 'trung_tinh' }); return { ...p, stage: 'xong' }; }
    const title = `${prize}, ${WORLD_FAIR}`;
    for (const id of p.members) awards.set(id, title);
    next = { ...spend(next, 'tai_tro', `Thưởng ${title}`, -(F.reward[place] ?? 0)), reputation: withReputation(next, F.fame[place] ?? 0), wordOfMouth: spreadWord(next.wordOfMouth, 5 - place) };
    if (!star) { star = p.members[0] ?? ''; best = title; }
    feed.push({ icon: 'thi', text: `Đề tài "${topic}" đạt ${title}!`, tone: 'tot' });
    return { ...p, stage: 'xong', results: [...p.results, title] };
  });
  next = { ...next, research: { ...next.research, projects }, students: next.students.map((s): Student => { const title = awards.get(s.id); return title ? { ...noticeTalent(s, R.prize * 3), awards: [...s.awards, { date: state.date, title }], notes: [{ date: state.date, text: `Đạt ${title}.`, tone: 'tot' as const }, ...s.notes].slice(0, 40) } : s; }) };
  return { state: star ? postNotice(next, 'v5h_khkt_quoc_te', newRng(next, 503), { studentId: star }, { giai: best }) : next, feed };
}
const WORLD_PRIZES = ['Giải Nhất', 'Giải Nhì', 'Giải Ba', 'Giải Tư'] as const;

/** Điểm hội đồng chấm: sản phẩm hoàn thiện, sức các em, xưởng thực hành và người hướng dẫn. */
export function fairScore(state: SchoolState, p: Project, round: 'tinh' | 'quoc_gia' | 'quoc_te'): number {
  const topic = getTopic(p.topicId), team = state.students.filter((s) => p.members.includes(s.id));
  if (!topic || team.length === 0) return 0;
  const guide = guideOf(state, p), luck = (hashId(`${p.topicId}${state.date}${round}`, 471 + (state.seed % 7)) - 0.5) * R.luck;
  return 4.9 + p.progress * 2.2 + (team.reduce((n, s) => n + force(s, topic), 0) / team.length - 7) * 0.5 + bestRoom(state, 'xuong_cong_nghe') * 0.07 + (guide ? guide.stats.chuyenMon / 100 + sumEffect(guide.traits, 'contest', (e) => e.value) * 0.5 : 0) + luck;
}
export function fairToday(state: SchoolState): Out {
  const md = state.date.slice(5), round = md === RESEARCH.province ? 'tinh' as const : md === RESEARCH.nation ? 'quoc_gia' as const : null;
  if (!round) return nothing(state);
  const mine = projectsOf(state).filter((p) => (round === 'tinh' ? p.stage === 'lam' : p.stage === 'quoc_gia'));
  if (mine.length === 0) return nothing(state);
  if (!societyOn(state, 'khkt')) return { state: { ...state, research: { ...state.research, projects: state.research.projects.map((p) => (mine.includes(p) ? { ...p, stage: 'xong' as const } : p)) } }, feed: [{ icon: 'thi', text: 'CLB Khoa học Kỹ thuật tạm ngưng nên đề tài không được dự thi.', tone: 'xau' }] };
  const bars = R.bars[round], name = round === 'tinh' ? PROVINCE_FAIR : NATION_FAIR, feed: FeedItem[] = [], awards = new Map<string, string>();
  let fame = 0, star = '';
  const projects = state.research.projects.map((p): Project => {
    if (!mine.includes(p)) return p;
    const score = fairScore(state, p, round), place = bars.findIndex((from) => score >= from), prize = PRIZES[place], topic = getTopic(p.topicId)?.name ?? '';
    if (!prize) { feed.push({ icon: 'thi', text: `Đề tài "${topic}" chưa có giải ở ${name}.`, tone: 'trung_tinh' }); return { ...p, stage: 'xong' }; }
    // Vòng Tỉnh có giải Nhất, Nhì thì được chọn dự vòng Quốc gia.
    const onward = round === 'tinh' && place <= 1, abroad = round === 'quoc_gia' && place === 0 && state.level >= F.level;
    for (const id of p.members) awards.set(id, `${prize}, ${name}`);
    fame += round === 'tinh' ? 0.15 : 0.5; star ||= p.members[0] ?? '';
    feed.push({ icon: 'thi', text: `Đề tài "${topic}" đạt ${prize}, ${name}${onward ? ', được chọn dự vòng Quốc gia' : abroad ? ', được chọn dự Hội thi Quốc tế' : ''}.`, tone: 'tot' });
    return { ...p, stage: onward ? 'quoc_gia' : abroad ? 'quoc_te' : 'xong', results: [...p.results, `${prize}, ${name}`] };
  });
  const students = state.students.map((s): Student => { const title = awards.get(s.id); return title ? { ...noticeTalent(s, round === 'tinh' ? R.prize : R.prize * 2), awards: [...s.awards, { date: state.date, title }], notes: [{ date: state.date, text: `Đạt ${title}.`, tone: 'tot' as const }, ...s.notes].slice(0, 40) } : s; });
  const next: SchoolState = { ...state, research: { ...state.research, projects }, students, ...(fame > 0 ? { reputation: withReputation(state, fame) } : {}) };
  return { state: star ? postNotice(next, 'khkt_giai', newRng(next, 78), { studentId: star }) : next, feed };
}
