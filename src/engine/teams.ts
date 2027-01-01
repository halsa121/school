import { ID, identityFactor } from './identity';
import { GAME_CONFIG } from '../config/gameConfig';
import { academicStartYear } from '../data/calendarVN';
import { scaleOf } from '../data/provinceScale';
import { SCORED_SUBJECTS, getSubject, scoredIndex } from '../data/subjects';
import { HALF_LABEL, MAX_SLOTS, PROVINCE_ROUND, QUOTAS, RANK_FROM, TEAM_DEFS, TEAM_KINDS, TEAM_SUBJECTS, teamLimit } from '../data/teams';
import { sumEffect } from '../data/traits';
import type { FeedItem, LeaveLevel, MarkKind, ScoredSubjectId, SchoolState, Squad, Student, SubjectMarks, Teacher, TeamEntry, TeamHalf, TeamKind } from '../types';
import { inStream } from './elite';
import { bookPower, heirOf, heirPower } from './mentorCore';
import { addDays } from '../utils/date';
import { clamp } from '../utils/format';
import { spend, type ActionResult } from './actions';
import { driveDays } from './classLife';
import { postNotice } from './eventsEngine';
import { provisionalAverage, subjectResults } from './grades';
import { hashId } from './hash';
import { noticeStudy, noticeTalent } from './insight';
import { completeBook, isAbsent, recordMark, rollMark } from './learning';
import { schoolsIn } from './localSchools';
import { nightsToday } from './night';
import { trophies } from './contests';
import { coachSlots } from './teamCore';
import { homeChoices, planSlots, roomChoices, roomLabel, sessionsOf, settleSquads, sharedAt, slotProblem } from './teamTable';
import { repairTimetables } from './scheduler';
import { newRng } from './rng';
import { contestOf, gradeOf, inSprint, isActive, membersOf, prizeOf, prizesOf, seasonOf, type Prize } from './teamCore';

type Out = { state: SchoolState; feed: FeedItem[] };
const T = GAME_CONFIG.teams;
/** Điểm thang 10 đổi ra thang 20 của bài thi học sinh giỏi, lẻ nửa điểm. */
const paper = (ten: number): number => Math.round(clamp(ten, 0, 10) * 4) / 2;
export const squadTitle = (q: Pick<Squad, 'subject' | 'grade'>): string => `${getSubject(q.subject).name}${q.grade ? ` khối ${q.grade}` : ''}`;

// ---------------------------------------------------------------------------
// Chỉ tiêu
// ---------------------------------------------------------------------------

/** 0 = trường thường, 1 = Chất lượng cao, 2 = Chuyên. */
export const teamRank = (level: number): 0 | 1 | 2 => (level >= RANK_FROM[2] ? 2 : level >= RANK_FROM[1] ? 1 : 0);
/** Giải của trường ở một kỳ thi năm trước, tính cả cựu học sinh vừa ra trường. */
function lastYear(state: SchoolState, kind: TeamKind, subject: ScoredSubjectId, year: number): Prize[] {
  const id = contestOf(state, kind).id;
  return trophies(state).flatMap((t) => { const p = t.year === year - 1 ? prizeOf({ date: `${t.year}-10-01`, title: t.title }) : null; return p && p.contest === id && p.subject === subject ? [p] : []; });
}
const between = ([low, high]: readonly [number, number], share: number): number => Math.round(low + (high - low) * clamp(share, 0, 1));
/** Năm nay trường có được chọn làm nơi đăng cai cụm chuyên không. */
export const hosts = (state: Pick<SchoolState, 'level' | 'place' | 'reputation' | 'summit'>, year: number): boolean => state.summit.hosts.some((h) => h.id === 'cum_chuyen' && h.year === year) || (state.level >= T.hostLevel && hashId(`${state.place.provinceId}-${state.place.ward}-${year}`, 460) < T.host * (state.reputation / 60));

export interface Quota { quota: number; province?: number }
/** Suất dự thi của một môn: khung của tỉnh, bậc của trường, uy tín, và suất cộng thêm nhờ giải năm trước. */
export function quotaOf(state: SchoolState, kind: TeamKind, subject: ScoredSubjectId, year: number): Quota {
  const row = QUOTAS[scaleOf(state.place.provinceId).group], wave = hashId(`${state.place.provinceId}-${subject}-${year}`, 461), before = lastYear(state, kind, subject, year);
  if (kind === 'tinh') {
    const range = row.tinh[teamRank(state.level)], base = between(range, state.reputation / 160 + wave * 0.4);
    return { quota: Math.min(range[1], base + Math.min(2, before.filter((p) => p.place <= 1).length)) };
  }
  if (kind === 'cum') return { quota: Math.min(row.cumMax, between(row.cum, wave) + (before.some((p) => p.place === 0) || hosts(state, year) ? 1 : 0)) };
  // Sở mở vòng chọn rộng gấp rưỡi tới gấp đôi số em trường mong có trong đội tuyển.
  const province = between(row.quoc_gia, wave), hope = Math.max(1, province * clamp(0.1 + state.reputation / 500 + lastYear(state, 'tinh', subject, year).filter((p) => p.place <= 2).length * 0.03, 0.1, 0.45));
  return { quota: Math.max(2, Math.round(hope * (1.5 + hashId(`${subject}-${year}`, 462) * 0.5))), province };
}

// ---------------------------------------------------------------------------
// Điều kiện dự vòng chọn
// ---------------------------------------------------------------------------

/** Trung bình môn đang có trong sổ điểm, thứ thầy cô nhìn thấy. */
function markIn(s: Student, index: number): number | null {
  const last = s.records[s.records.length - 1], empty: SubjectMarks = [null, null, null, null], [first, second] = [provisionalAverage(s.books[0].marks[index] ?? empty), provisionalAverage(s.books[1].marks[index] ?? empty)];
  return first !== null && second !== null ? (first + second * 2) / 3 : second ?? first ?? (last ? subjectResults(last.books)[index]?.year ?? null : null);
}
/** Vì sao em chưa được dự vòng chọn; `null` là đủ điều kiện. Chỉ xét giải đã có và điểm trong sổ. */
export function selectionProblem(s: Student, kind: TeamKind, subject: ScoredSubjectId, year: number, streams: SchoolState['streams'] = {}): string | null {
  const grade = gradeOf(s), mine = prizesOf(s).filter((p) => p.subject === subject), has = (contests: readonly string[], place: number, since: number) => mine.some((p) => contests.includes(p.contest) && p.place <= place && p.year >= since);
  if (s.classId === null) return 'Chưa xếp lớp.';
  if (kind === 'tinh') return has(['quan'], 2, year - 1) ? null : 'Cần Giải Ba cấp Quận, Huyện trở lên trong năm nay hoặc năm trước.';
  if (kind === 'quoc_gia') return grade < 11 ? 'Chỉ dành cho khối 11 và 12.' : has(['tinh'], 2, year - 1) ? null : 'Cần Giải Ba cấp Tỉnh trở lên ở kỳ thi gần nhất.';
  if (grade !== 10 && grade !== 11) return 'Chỉ dành cho khối 10 và 11.';
  const mark = markIn(s, scoredIndex(subject)) ?? 0;
  // Lớp chọn mũi nhọn đúng môn được dự thi chọn luôn.
  if (inStream({ streams }, s.classId, subject)) return null;
  if (grade === 10) return mark >= T.mark10 || has(['truong'], 2, year) ? null : 'Cần điểm trung bình môn từ 7,8 hoặc Giải Ba cấp Trường.';
  return mark >= T.mark11 || has(['truong'], 2, year - 1) || has(['quan', 'tinh', 'cum_nam', 'cum_nui', 'cum_duyen_hai'], 3, year - 1) ? null : 'Cần điểm trung bình môn từ 8,4 hoặc từng có giải.';
}
export const candidates = (state: SchoolState, kind: TeamKind, subject: ScoredSubjectId, grade: 10 | 11 | null, year = academicStartYear(state.date)): Student[] => state.students.filter((s) => (grade === null || gradeOf(s) === grade) && selectionProblem(s, kind, subject, year, state.streams) === null);

/** Điểm một bài thi chọn, thang 10: sức làm bài hôm đó và chút lợi thế của em đã quen phòng thi. Không dùng tới tiềm năng còn ẩn. */
function sitPaper(state: SchoolState, s: Student, subject: ScoredSubjectId, turn: number): number {
  const key = `${s.id}-${subject}-${state.date}-${turn}`, steady = sumEffect(s.traits, 'steady', (e) => e.value), luck = (hashId(key, 463) + hashId(key, 464) - 1) * T.luck;
  const best = Math.min(9, ...prizesOf(s).filter((p) => p.subject === subject).map((p) => p.place));
  return (s.mastery[scoredIndex(subject)] ?? 0) + (steady > 0 ? Math.max(0, luck) + steady : luck) + Math.sign(driveDays(s, state.date)) * 0.15 + (best <= 2 ? (3 - best) * 0.08 : 0);
}

// ---------------------------------------------------------------------------
// Vòng chọn
// ---------------------------------------------------------------------------

/** Thầy cô bồi dưỡng hợp nhất: đúng tổ, giỏi chuyên môn, chưa phải ôn đội khác. */
export function coachesFor(state: SchoolState, subject: ScoredSubjectId): Teacher[] {
  const group = getSubject(subject).group;
  return state.teachers.filter((t) => t.subjectGroup === group && !t.suspended).sort((a, b) => skill(b) - skill(a));
}
const skill = (t: Teacher): number => t.stats.chuyenMon + sumEffect(t.traits, 'contest', (e) => e.value) * 60;
const teams = (state: SchoolState, patch: Partial<SchoolState['teams']>): SchoolState => ({ ...state, teams: { ...state.teams, ...patch } });

function rank(list: readonly { id: string; score: number }[], quota: number, floor: number): TeamEntry[] {
  let taken = 0, spare = 0;
  return [...list].sort((a, b) => b.score - a.score).slice(0, Math.max(quota + 6, 10)).map((e): TeamEntry => {
    const status = e.score < floor ? 'truot' : taken < quota ? 'dau' : spare < T.spare ? 'du_bi' : 'truot';
    if (status === 'dau') taken++; else if (status === 'du_bi') spare++;
    return { ...e, status, prep: 0 };
  });
}
const gradesOf = (kind: TeamKind): readonly (10 | 11 | null)[] => (kind === 'cum' ? [10, 11] : [null]);
/** Các môn đang có đội của loại này trong năm học. */
export const foundedSubjects = (state: Pick<SchoolState, 'teams' | 'date'>, kind: TeamKind): ScoredSubjectId[] => { const year = academicStartYear(state.date); return TEAM_SUBJECTS.filter((id) => state.teams.squads.some((q) => q.kind === kind && q.year === year && q.subject === id)); };
/** Trường không đủ sức lập đội mọi môn: lấy môn Hiệu trưởng đã chọn, còn chỗ thì thêm môn có nhiều em khá nhất. */
export function teamPlanOf(state: SchoolState, kind: TeamKind): ScoredSubjectId[] {
  const year = academicStartYear(state.date), limit = teamLimit(kind, state.level), picks = state.teams.picks[kind];
  if (picks) return picks.slice(0, limit);
  const strength = (id: ScoredSubjectId): number => { const i = scoredIndex(id), list = gradesOf(kind).flatMap((g) => candidates(state, kind, id, g, year)).map((s) => s.mastery[i] ?? 0).sort((a, b) => b - a).slice(0, 6); return list.reduce((sum, m) => sum + Math.max(0.1, m - 6), 0); };
  return TEAM_SUBJECTS.map((id) => ({ id, n: strength(id) })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n).slice(0, limit).map((x) => x.id);
}
/** Thi chọn đội tuyển trong trường cho những môn được lập đội (`only` = lập thêm đúng một môn). */
export function holdSelection(state: SchoolState, kind: TeamKind, only?: ScoredSubjectId): Out {
  const year = academicStartYear(state.date), def = TEAM_DEFS[kind], floor = paper(def.floor), busy = new Map<string, number>();
  const chosenSubjects = only ? [only] : teamPlanOf(state, kind), squads: Squad[] = [];
  let next = only ? state : teams(state, { squads: state.teams.squads.filter((q) => q.kind !== kind), held: { ...state.teams.held, [kind]: year } });
  for (const q of next.teams.squads) if (q.coachId && !q.done) busy.set(q.coachId, (busy.get(q.coachId) ?? 0) + 1);
  for (const grade of gradesOf(kind)) for (const subject of chosenSubjects) {
    const list = candidates(state, kind, subject, grade, year).filter((s) => !isAbsent(state, s));
    if (list.length === 0) continue;
    const { quota, province } = quotaOf(state, kind, subject, year), entries = rank(list.map((s) => ({ id: s.id, score: paper(sitPaper(state, s, subject, 0)) })), quota, floor);
    // Mỗi thầy cô nhận tối đa hai đội cho khỏi quá sức.
    const coach = coachesFor(state, subject).sort((a, b) => (busy.get(a.id) ?? 0) * 25 - (busy.get(b.id) ?? 0) * 25 + skill(b) - skill(a))[0];
    if (coach) busy.set(coach.id, (busy.get(coach.id) ?? 0) + 1);
    const draft: Squad = { id: `${kind}-${year}-${grade ?? 'chung'}-${subject}`, kind, grade, subject, year, on: state.date, quota, ...(province ? { province } : {}), floor, round: 1, entries, coachId: coach?.id ?? null, slots: [], leave: 1, sessions: 0 };
    const squad = { ...draft, slots: planSlots(next, draft) };
    squads.push(squad);
    next = teams(next, { squads: [...next.teams.squads, squad] });
  }
  const chosen = new Set(squads.flatMap(membersOf)), name = contestOf(state, kind).name;
  if (squads.length === 0) return { state: next, feed: [{ icon: 'thi', text: `Chưa có em nào đủ điều kiện dự vòng chọn ${name}.`, tone: 'trung_tinh' }] };
  const seat = squads.flatMap((q) => q.entries.filter((e) => e.status === 'dau').map((e) => ({ q, e }))).sort((a, b) => b.e.score - a.e.score)[0];
  if (seat && kind !== 'quoc_gia') next = postNotice(next, 'dt_chon', newRng(next, 76), { studentId: seat.e.id }, { mon: getSubject(seat.q.subject).name });
  const names = [...new Set(squads.map((q) => getSubject(q.subject).name))].join(', ');
  return { state: next, feed: [{ icon: 'thi', text: kind === 'quoc_gia' ? `Vòng loại ${name}: trường cử ${chosen.size} em môn ${names} dự vòng chọn của Sở.` : `Thi chọn ${name}: ${chosen.size} em vào đội tuyển ${names}.`, tone: 'tot' }] };
}
/** Lập thêm đội muộn nhất 45 ngày trước hôm thi; đội Quốc gia phải kịp vòng chọn của Sở. */
const LATE = 45;
/** Vì sao chưa chọn hoặc lập thêm được môn này; `null` là được. */
export function foundProblem(state: SchoolState, kind: TeamKind, subject: ScoredSubjectId): string | null {
  const year = academicStartYear(state.date), limit = teamLimit(kind, state.level), founded = foundedSubjects(state, kind), season = seasonOf(state, kind, year);
  if (limit === 0) return `Mở khóa ở Cấp ${TEAM_DEFS[kind].level}.`;
  if (state.teams.held[kind] !== year) return (state.teams.picks[kind]?.length ?? 0) >= limit ? `Cấp trường này chỉ lập được ${limit} đội.` : null;
  if (founded.includes(subject)) return 'Môn này đã có đội.';
  if (founded.length >= limit) return `Cấp trường này chỉ lập được ${limit} đội.`;
  if (kind === 'quoc_gia' ? state.date >= `${year}-${PROVINCE_ROUND}` : state.date > addDays(season.exam, -LATE)) return 'Đã quá hạn lập đội cho mùa này.';
  return gradesOf(kind).some((g) => candidates(state, kind, subject, g, year).length > 0) ? null : 'Chưa có em nào đủ điều kiện.';
}
/** Trước vòng chọn thì ghi hoặc bỏ tên môn khỏi danh sách; sau vòng chọn thì thi chọn thêm ngay môn đó. */
export function pickTeam(state: SchoolState, kind: TeamKind, subject: ScoredSubjectId): ActionResult {
  const name = getSubject(subject).name, held = state.teams.held[kind] === academicStartYear(state.date), now = state.teams.picks[kind] ?? [];
  if (!held && now.includes(subject)) return ok(teams(state, { picks: { ...state.teams.picks, [kind]: now.filter((id) => id !== subject) } }), `Bỏ ${name} khỏi danh sách lập đội.`);
  const problem = foundProblem(state, kind, subject);
  if (problem) return no(state, problem);
  if (!held) return ok(teams(state, { picks: { ...state.teams.picks, [kind]: [...now, subject] } }), `Năm nay sẽ lập đội ${name}.`);
  const out = holdSelection(state, kind, subject);
  return ok(repairTimetables(out.state), out.feed[0]?.text ?? `Đã lập đội ${name}.`);
}
/** Để trường tự chọn các môn mạnh nhất. */
export const clearPicks = (state: SchoolState, kind: TeamKind): ActionResult => { const { [kind]: _old, ...picks } = state.teams.picks; return ok(teams(state, { picks }), 'Trường sẽ chọn những môn mạnh nhất.'); };

/** Bài thi của các trường bạn trong tỉnh ở vòng chọn Quốc gia. */
export function rivalScores(state: Pick<SchoolState, 'place'>, subject: ScoredSubjectId, year: number, province: number): number[] {
  const strong = schoolsIn(state.place.provinceId).filter((s) => s.kind === 'chuyen' || s.kind === 'top'), out: number[] = [];
  const count = Math.round(province * 1.9);
  for (let i = 0; i < count; i++) {
    const school = strong[i % Math.max(1, strong.length)], key = `${school?.name ?? 'tinh'}-${subject}-${year}-${i}`, base = school?.kind === 'chuyen' ? T.rival[0] : T.rival[1];
    out.push(paper(base + (hashId(key, 465) + hashId(key, 466) - 1) * T.rivalSpread));
  }
  return out.sort((a, b) => b - a);
}
/** Vòng chọn đội tuyển chính thức của Sở: hai lượt chấm, tranh suất với các trường Chuyên và tốp đầu trong tỉnh. */
export function provinceRound(state: SchoolState): Out {
  const mine = new Map(state.students.map((s) => [s.id, s])), young: { id: string; q: Squad }[] = [];
  const squads = state.teams.squads.map((q): Squad => {
    if (q.kind !== 'quoc_gia' || q.round === 2 || q.done) return q;
    const province = q.province ?? 8, sent = membersOf(q).flatMap((id) => { const s = mine.get(id); return s ? [{ id, score: Math.round((paper(sitPaper(state, s, q.subject, 1)) + paper(sitPaper(state, s, q.subject, 2))) * 2) / 4 }] : []; });
    const rivals = rivalScores(state, q.subject, q.year, province), place = (score: number) => rivals.filter((r) => r > score).length + sent.filter((e) => e.score > score).length;
    const entries = sent.sort((a, b) => b.score - a.score).map((e): TeamEntry => ({ ...e, prep: 0, status: e.score < q.floor ? 'truot' : place(e.score) < province ? 'dau' : place(e.score) < province + 4 ? 'du_bi' : 'truot' }));
    const all = [...rivals, ...sent.map((e) => e.score)].filter((s) => s >= q.floor).sort((a, b) => b - a), next: Squad = { ...q, round: 2, on: state.date, entries, cut: all[Math.min(province, all.length) - 1] ?? q.floor };
    for (const id of membersOf(next)) if (gradeOf(mine.get(id) ?? { classId: null }) === 11) young.push({ id, q: next });
    return next;
  });
  const early = new Set(young.map((y) => y.id)), chosen = new Set(squads.filter((q) => q.kind === 'quoc_gia').flatMap(membersOf));
  let next: SchoolState = { ...teams(state, { squads }), students: early.size === 0 ? state.students : state.students.map((s) => (early.has(s.id) ? { ...noticeTalent(s, T.early), notes: [{ date: state.date, text: 'Lớp 11 thi vượt cấp, vào đội tuyển Quốc gia của tỉnh.', tone: 'tot' as const }, ...s.notes].slice(0, 40) } : s)) };
  const star = young[0], first = squads.find((q) => q.kind === 'quoc_gia' && membersOf(q).length > 0);
  if (star) next = postNotice(next, 'dt_vuot_cap', newRng(next, 76), { studentId: star.id }, { mon: getSubject(star.q.subject).name });
  else if (first) next = postNotice(next, 'dt_chon', newRng(next, 76), { studentId: membersOf(first)[0] as string }, { mon: getSubject(first.subject).name });
  return { state: next, feed: [{ icon: 'thi', text: chosen.size > 0 ? `Vòng chọn của Sở: ${chosen.size} em vào đội tuyển Quốc gia của tỉnh${early.size > 0 ? `, có ${early.size} em lớp 11` : ''}.` : 'Vòng chọn của Sở: năm nay trường chưa có em nào vào đội tuyển Quốc gia.', tone: chosen.size > 0 ? 'tot' : 'xau' }] };
}

/** Đội vừa lập có thể trùng giờ phụ đạo của thầy cô bồi dưỡng: tìm người dạy thay hoặc dời buổi. */
const settle = (state: SchoolState): SchoolState => settleSquads(coachSlots(state).size > 0 ? repairTimetables(state) : state);
/** Thầy cô bồi dưỡng nghỉ việc hay tạm nghỉ thì người cùng tổ nhận đội; đội chưa có ai mà trường vừa đón người đúng tổ cũng vậy. */
function coverCoaches(state: SchoolState): Out {
  const fit = new Set(state.teachers.filter((t) => !t.suspended).map((t) => t.id)), feed: FeedItem[] = [];
  let next = state;
  for (const q of state.teams.squads) {
    if (q.done || (q.coachId && fit.has(q.coachId))) continue;
    const heir = heirOf(next, q.coachId);
    const load = (t: Teacher) => next.teams.squads.filter((x) => !x.done && x.coachId === t.id).length, coach = coachesFor(next, q.subject).sort((a, b) => Number(b.id === heir) - Number(a.id === heir) || load(a) * 25 - load(b) * 25 + skill(b) - skill(a))[0];
    if ((coach?.id ?? null) === q.coachId) continue;
    next = teams(next, { squads: next.teams.squads.map((x) => (x.id === q.id ? { ...x, coachId: coach?.id ?? null } : x)) });
    if (coach) feed.push({ icon: 'nguoi', text: `${coach.fullName} nhận bồi dưỡng đội tuyển ${squadTitle(q)}.`, tone: 'trung_tinh' });
  }
  return next === state ? { state, feed } : { state: settle(next), feed };
}
/** Đầu ngày: tới lịch thì thi chọn. Trường vừa lên cấp hay mở bản lưu giữa mùa thì tổ chức bù ngay. */
export function teamMorning(state: SchoolState): Out {
  if (state.students.length === 0 || state.level < TEAM_DEFS.tinh.level) return { state, feed: [] };
  const year = academicStartYear(state.date), feed: FeedItem[] = [];
  const covered = coverCoaches(state);
  let next = covered.state;
  feed.push(...covered.feed);
  for (const kind of TEAM_KINDS) {
    if (state.level < TEAM_DEFS[kind].level) continue;
    const { select, exam, sprint } = seasonOf(state, kind, year);
    if (state.date >= select && state.date < exam && next.teams.held[kind] !== year) { const out = holdSelection(next, kind); next = out.state; next = settle(next); feed.push(...out.feed); }
    if (kind !== 'quoc_gia' || state.date < `${year}-${PROVINCE_ROUND}` || state.date >= exam) continue;
    if (next.teams.squads.some((q) => q.kind === kind && q.round === 1 && !q.done)) { const out = provinceRound(next); next = settle(out.state); feed.push(...out.feed); }
    if (state.date === sprint && next.teams.squads.some((q) => q.kind === kind && membersOf(q).length > 0)) feed.push({ icon: 'thi', text: 'Đội tuyển Quốc gia bước vào nước rút. Chọn mức đặc cách ở Giải HSG & Tủ Cúp.', tone: 'trung_tinh' });
    // Nghỉ lớp chừng mươi hôm thì cả lớp bắt đầu nhớ.
    const gone = state.date === addDays(sprint, 10) ? next.teams.squads.find((q) => inSprint(next, q) && q.leave > 1 && membersOf(q).length > 0) : undefined;
    if (gone) next = postNotice(next, 'dt_dac_cach', newRng(next, 76), { studentId: membersOf(gone)[0] as string });
  }
  return { state: next, feed };
}

// ---------------------------------------------------------------------------
// Các buổi học của đội tuyển
// ---------------------------------------------------------------------------

/** Sức dạy của thầy cô bồi dưỡng, khoảng 0,5 tới 1,4. */
export const coachPower = (t: Teacher | undefined): number => (t && !t.suspended ? (0.42 + t.stats.chuyenMon / 130) * (1 + sumEffect(t.traits, 'contest', (e) => e.value)) * (t.stats.doBen < 25 ? 0.75 : 1) : 0.4);

/** Một ca học của mọi đội có lịch hôm nay: ba tiết chiều, hoặc buổi tối. */
export function trainTeams(state: SchoolState, half: TeamHalf = 'chieu'): Out {
  const held = sessionsOf(state, half);
  if (held.length === 0) return { state, feed: [] };
  const people = new Map(state.students.map((s) => [s.id, s])), staff = new Map(state.teachers.map((t) => [t.id, t])), night = half === 'toi' ? new Set<string>() : new Set(nightsToday(state).flatMap((n) => n.students.map((s) => s.id)));
  // Em ở hai đội khác môn thì sức học phải chia đôi, dù hai đội học lệch giờ nhau.
  const subjects = new Map<string, Set<string>>();
  for (const q of state.teams.squads) if (isActive(q)) for (const id of membersOf(q)) subjects.set(id, (subjects.get(id) ?? new Set()).add(q.subject));
  const guest = (subject: ScoredSubjectId): number => (state.summit.experts.some((e) => e.subject === subject && e.from <= state.date && state.date <= e.until) ? 1 + GAME_CONFIG.summit.olympic.expertTeam : 1) * identityFactor(state, 'han_lam', ID.team) * bookPower(state, subject);
  const gains = new Map<string, Map<number, number>>(), tired = new Map<string, number>(), taught = new Map<string, number>();
  const squads = state.teams.squads.map((q): Squad => {
    const session = held.find((h) => h.squad === q);
    if (!session) return q;
    const coach = q.coachId ? staff.get(q.coachId) : undefined, def = TEAM_DEFS[q.kind], sprint = inSprint(state, q), index = scoredIndex(q.subject);
    const power = coachPower(coach) * heirPower(state, coach?.id) * guest(q.subject) * session.power * (sprint ? T.leave[q.leave - 1] ?? 1 : 1);
    if (coach) taught.set(coach.id, (taught.get(coach.id) ?? 0) + 1);
    const entries = q.entries.map((e): TeamEntry => {
      const s = people.get(e.id);
      if (e.status !== 'dau' || !s || !session.ids.includes(e.id) || isAbsent(state, s)) return e;
      const many = subjects.get(e.id)?.size ?? 1, load = (many - 1) * 0.8 + (night.has(e.id) ? 0.6 : 0) + (q.slots.length > 3 ? (q.slots.length - 3) * 0.25 : 0) + (sprint && q.leave === 1 ? 0.6 : 0) + (state.happiness < 45 ? 0.4 : 0), focus = 1 / (1 + (many - 1) * 0.7 + (load > 1 ? (load - 1) * 0.3 : 0));
      tired.set(e.id, Math.max(tired.get(e.id) ?? 0, load));
      const mine = gains.get(e.id) ?? new Map<number, number>();
      mine.set(index, Math.max(mine.get(index) ?? 0, T.lift * power * focus));
      gains.set(e.id, mine);
      return { ...e, prep: Math.min(1, e.prep + (power * focus) / def.sessions) };
    });
    return { ...q, entries, sessions: q.sessions + 1 };
  });
  const ill: string[] = [], late = half === 'toi' ? 1.25 : 1;
  const students = state.students.map((s): Student => {
    const mine = gains.get(s.id);
    if (!mine) return s;
    let next: Student = { ...s, mastery: s.mastery.map((m, i) => (mine.has(i) ? Math.min(10, m + (mine.get(i) ?? 0) * (m < 9 ? 1 : 0.4)) : m)) };
    for (const [index, gain] of mine) next = noticeStudy(next, index, T.insight * (gain / T.lift));
    const load = tired.get(s.id) ?? 0, frail = s.traits.includes('hay_om_vat') ? 3 : 1;
    if (load >= 1 && hashId(s.id + state.date, 467) < T.ill * load * frail * late) { ill.push(s.fullName); next = { ...next, restUntil: addDays(state.date, 3), notes: [{ date: state.date, text: 'Ôn đội tuyển quá sức, xin nghỉ hai ngày.', tone: 'xau' as const }, ...next.notes].slice(0, 40) }; }
    return next;
  });
  const strain = [...tired.values()].filter((l) => l >= 1).length;
  return {
    state: { ...teams(state, { squads }), students, happiness: clamp(state.happiness - Math.min(T.strainMax, strain * T.strain), 0, 100), teachers: state.teachers.map((t) => (taught.has(t.id) ? { ...t, stats: { ...t.stats, doBen: clamp(t.stats.doBen - T.stamina * (taught.get(t.id) ?? 0), 0, 100) } } : t)) },
    feed: ill.length > 0 ? [{ icon: 'nguoi', text: `${ill[0]}${ill.length > 1 ? ` và ${ill.length - 1} em` : ''} ôn đội tuyển quá sức, phải nghỉ hai ngày.`, tone: 'xau' }] : [],
  };
}

// ---------------------------------------------------------------------------
// Sau kỳ thi Quốc gia: kiểm tra bù, học bù
// ---------------------------------------------------------------------------

/** Khép đội tuyển sau ngày thi; em nào nghỉ đặc cách thì ghi vào danh sách kiểm tra bù. */
export function closeSquads(state: SchoolState, kind: TeamKind): SchoolState {
  const makeup = { ...state.teams.makeup };
  const squads = state.teams.squads.map((q): Squad => {
    if (q.kind !== kind || q.done) return q;
    if (kind === 'quoc_gia' && q.leave > 1) for (const id of membersOf(q)) makeup[id] = Math.max(makeup[id] ?? 0, T.gap[q.leave - 1] ?? 0);
    return { ...q, done: true };
  });
  return teams(state, { squads, makeup });
}
const KINDS: readonly MarkKind[] = ['mieng', 'p15', 'p45', 'cuoi_ky'];
/** Mỗi ngày học bù một hai bài cho tới khi đủ đầu điểm Học kỳ I; hết tháng 2 thì chốt sổ. */
export function makeUpDay(state: SchoolState): Out {
  const owed = Object.entries(state.teams.makeup);
  if (owed.length === 0) return { state, feed: [] };
  const rng = newRng(state, 77), left = { ...state.teams.makeup }, late = state.date.slice(5) >= '02-26' && state.date.slice(5) < '09-01', gaps = new Map(owed), tutor = state.teams.tutor, done: string[] = [];
  const students = state.students.map((s): Student => {
    const gap = gaps.get(s.id);
    if (gap === undefined) return s;
    const ctx = { rng, hot: false, driving: Math.sign(driveDays(s, state.date)), front: false, conflict: false, extra: -gap * (tutor ? 0.3 : 1) };
    let next = s, sat = 0;
    if (tutor) { const weak = [...s.mastery.keys()].sort((a, b) => (s.mastery[a] ?? 0) - (s.mastery[b] ?? 0)).slice(0, 4); next = { ...next, mastery: next.mastery.map((m, i) => (weak.includes(i) ? Math.min(10, m + T.catchUp) : m)) }; }
    for (let i = 0; i < SCORED_SUBJECTS.length && sat < 2; i++) for (const [k, kind] of KINDS.entries()) if (sat < 2 && next.books[0].marks[i]?.[k] === null) { next = recordMark(next, 0, i, kind, rollMark(next, i, kind, ctx)); sat++; }
    if (sat < 2 || late) { next = completeBook(next, 0, ctx); delete left[s.id]; done.push(s.fullName); }
    return next;
  });
  for (const id of Object.keys(left)) if (!state.students.some((s) => s.id === id)) delete left[id];
  let next: SchoolState = { ...teams(state, { makeup: left, ...(Object.keys(left).length === 0 ? { tutor: false } : {}) }), students };
  if (done.length > 0) { const back = state.students.find((s) => s.fullName === done[0] && gaps.has(s.id)); if (back && hashId(state.date, 468) < 0.5) next = postNotice(next, 'dt_bu', newRng(next, 76), { studentId: back.id }); }
  if (tutor) next = spend(next, 'luong', 'Phụ đạo bù cho đội tuyển Quốc gia', owed.length * T.tutorFee);
  return { state: next, feed: done.length > 0 ? [{ icon: 'thi', text: `${done.length === 1 ? done[0] : `${done.length} em`} đã kiểm tra bù đủ điểm Học kỳ I.`, tone: 'tot' }] : [] };
}

// ---------------------------------------------------------------------------
// Việc của Hiệu trưởng
// ---------------------------------------------------------------------------

const ok = (state: SchoolState, message: string): ActionResult => ({ state, ok: true, message });
const no = (state: SchoolState, message: string): ActionResult => ({ state, ok: false, message });
const patch = (state: SchoolState, id: string, change: Partial<Squad>, message: string): ActionResult => {
  const squad = state.teams.squads.find((q) => q.id === id);
  if (!squad || squad.done) return no(state, 'Đội tuyển này đã thi xong.');
  return ok(teams(state, { squads: state.teams.squads.map((q) => (q.id === id ? { ...q, ...change } : q)) }), message);
};
export function setCoach(state: SchoolState, id: string, teacherId: string): ActionResult {
  const t = state.teachers.find((x) => x.id === teacherId), squad = state.teams.squads.find((q) => q.id === id);
  if (!t || !squad || !coachesFor(state, squad.subject).includes(t)) return no(state, 'Cần thầy cô cùng tổ bộ môn.');
  const free = squad.slots.map((x) => slotProblem(state, { ...squad, coachId: teacherId }, x.day, x.half)).find((p) => p !== null);
  if (free) return no(state, `${free} Đổi buổi học của đội trước đã.`);
  const out = patch(state, id, { coachId: teacherId }, `${t.fullName} bồi dưỡng đội tuyển ${squadTitle(squad)}.`);
  return out.ok ? { ...out, state: repairTimetables(out.state) } : out;
}
const DAYS = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
export const slotName = (day: number, half: TeamHalf): string => `${HALF_LABEL[half].toLowerCase()} ${DAYS[day] ?? ''}`;
/** Thêm hoặc bỏ một buổi trong thời khóa biểu của đội. */
export function toggleSlot(state: SchoolState, id: string, day: number, half: TeamHalf): ActionResult {
  const squad = state.teams.squads.find((q) => q.id === id);
  if (!squad) return no(state, 'Đội tuyển này không còn.');
  if (squad.slots.some((s) => s.day === day && s.half === half)) return patch(state, id, { slots: squad.slots.filter((s) => s.day !== day || s.half !== half) }, `Đội ${squadTitle(squad)} nghỉ ${slotName(day, half)}.`);
  if (squad.slots.length >= MAX_SLOTS) return no(state, `Mỗi đội học nhiều nhất ${MAX_SLOTS} buổi một tuần.`);
  const problem = slotProblem(state, squad, day, half);
  if (problem) return no(state, problem);
  const shared = sharedAt(state, squad, day, half);
  return patch(state, id, { slots: [...squad.slots, { day, half, room: null }].sort((a, b) => a.day - b.day || (a.half === 'chieu' ? -1 : 1)) }, `Đội ${squadTitle(squad)} học thêm ${slotName(day, half)}.${shared > 0 ? ` ${shared} em bận đội khác ca này.` : ''}`);
}
/** Chọn phòng cho một buổi; `null` là để trường tự xếp. */
export function setSlotRoom(state: SchoolState, id: string, day: number, half: TeamHalf, roomId: string | null): ActionResult {
  const squad = state.teams.squads.find((q) => q.id === id), room = squad && roomId ? roomChoices(state, squad, day, half).find((r) => r.id === roomId) ?? null : null;
  if (!squad) return no(state, 'Đội tuyển này không còn.');
  if (roomId && !room) return no(state, 'Phòng này đã có lớp hoặc đội khác dùng vào ca đó.');
  return patch(state, id, { slots: squad.slots.map((s) => (s.day === day && s.half === half ? { ...s, room: roomId } : s)) }, room ? `${squadTitle(squad)} học ở ${roomLabel(room)} ${slotName(day, half)}.` : 'Trường sẽ tự xếp phòng cho buổi này.');
}
/** Giao Phòng Đội tuyển cho một đội. */
export function setHome(state: SchoolState, id: string): ActionResult {
  const squad = homeChoices(state).find((q) => q.id === id);
  return squad ? ok(teams(state, { home: id }), `Giao Phòng Đội tuyển cho đội ${squadTitle(squad)}.`) : no(state, 'Phòng Đội tuyển ưu tiên đội Quốc gia và Cụm Chuyên.');
}
export function setLeave(state: SchoolState, id: string, leave: LeaveLevel): ActionResult {
  const squad = state.teams.squads.find((q) => q.id === id);
  if (!squad || squad.kind !== 'quoc_gia') return no(state, 'Chỉ đội tuyển Quốc gia mới được đặc cách.');
  if (!isActive(squad)) return no(state, 'Chờ Sở chốt đội tuyển.');
  // Giữa nước rút mà rút bớt đặc cách thì những bài đã bảo lưu vẫn phải làm bù.
  const less = inSprint(state, squad) && leave < squad.leave, makeup = { ...state.teams.makeup };
  if (less) for (const m of membersOf(squad)) makeup[m] = Math.max(makeup[m] ?? 0, T.gap[squad.leave - 1] ?? 0);
  return patch(teams(state, { makeup }), id, { leave }, ['Không đặc cách.', 'Đặc cách một phần.', 'Đặc cách toàn phần.'][leave - 1] ?? '');
}
export const setTutor = (state: SchoolState, tutor: boolean): ActionResult => (tutor && Object.keys(state.teams.makeup).length === 0 ? no(state, 'Không có em nào cần học bù.') : ok(teams(state, { tutor }), tutor ? 'Mở lớp phụ đạo bù.' : 'Dừng phụ đạo bù.'));
