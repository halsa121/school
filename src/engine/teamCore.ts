import { academicStartYear } from '../data/calendarVN';
import { CONTESTS, type ContestDef } from '../data/contests';
import { CORE, HUNG_VUONG, SPRINT_DAYS, TEAM_DEFS } from '../data/teams';
import { SCORED_SUBJECTS, getSubject } from '../data/subjects';
import type { Award, ContestId, SchoolState, ScoredSubjectId, Squad, Student, SubjectId, TeamKind, Teams } from '../types';
import { addDays } from '../utils/date';
import { bellZone } from './bells';
import { placeInfo } from './place';
import { calendarOf, dayKindOf, entriesOn, papersOn, weekdayIndex } from './timetable';

export const freshTeams = (): Teams => ({ squads: [], held: {}, makeup: {}, tutor: false });
export const gradeOf = (s: Pick<Student, 'classId'>): number => Number(s.classId?.slice(0, 2) ?? 0);

/** Vùng thi cụm chuyên của trường: miền Nam và miền Trung, trung du miền núi, hay đồng bằng ven biển phía Bắc. */
export const contestZone = (state: Pick<SchoolState, 'place'>): 'nam' | 'nui' | 'duyen_hai' => (placeInfo(state.place).region !== 'bac' ? 'nam' : bellZone(state.place) === 'nui' ? 'nui' : 'duyen_hai');
/** Kỳ thi thật ứng với từng loại đội tuyển. */
export const contestOf = (state: Pick<SchoolState, 'place'>, kind: TeamKind): ContestDef => {
  const zone = contestZone(state), found = CONTESTS.find((c) => (kind === 'cum' ? c.zone === zone : c.id === kind));
  if (!found) throw new Error(`Không có kỳ thi cho đội tuyển ${kind}`);
  return found;
};
export const kindOf = (contest: Pick<ContestDef, 'id' | 'zone'>): TeamKind | null => (contest.zone ? 'cum' : contest.id === 'tinh' || contest.id === 'quoc_gia' ? contest.id : null);

/** Các mốc của một mùa đội tuyển trong năm học bắt đầu từ `year`. */
export function seasonOf(state: Pick<SchoolState, 'place'>, kind: TeamKind, year: number): { select: string; train: string; exam: string; sprint: string } {
  const def = TEAM_DEFS[kind], contest = contestOf(state, kind), summer = contest.id === 'cum_nui', at = (md: string) => `${Number(md.slice(0, 2)) >= 9 ? year : year + 1}-${md}`;
  const exam = at(contest.date);
  return { select: at(summer ? HUNG_VUONG.select : def.select), train: at(summer ? HUNG_VUONG.train : def.train), exam, sprint: addDays(exam, -SPRINT_DAYS) };
}

// ---------------------------------------------------------------------------
// Đọc giải thưởng cũ
// ---------------------------------------------------------------------------

export interface Prize { contest: ContestId; subject: ScoredSubjectId | null; place: number; year: number }
const PLACES: readonly (readonly [string, number])[] = [['Giải Nhất', 0], ['Giải Nhì', 1], ['Giải Ba', 2], ['Giải Khuyến khích', 3], ['Huy chương Vàng', 0], ['Huy chương Bạc', 1], ['Huy chương Đồng', 2], ['Nhất', 0], ['Nhì', 1], ['Ba', 2]];
const NAMES = new Map(SCORED_SUBJECTS.map((id) => [getSubject(id).name, id]));
/** Đọc tên giải trong Học bạ thành kỳ thi, môn và hạng; giải khác thì `null`. */
export function prizeOf(award: Pick<Award, 'date' | 'title'>): Prize | null {
  const { title } = award, place = PLACES.find(([p]) => title.startsWith(`${p} môn `))?.[1];
  if (place === undefined) return null;
  const contest = CONTESTS.find((c) => title.endsWith(c.name))?.id ?? (/Học sinh Giỏi (cấp |thành phố|tỉnh)/.test(title) ? 'tinh' : null);
  if (!contest) return null;
  return { contest, subject: NAMES.get(/ môn (.+?),/.exec(title)?.[1] ?? '') ?? null, place, year: academicStartYear(award.date) };
}
const read = new WeakMap<Student, Prize[]>();
export function prizesOf(s: Student): Prize[] {
  let found = read.get(s);
  if (!found) { found = s.awards.flatMap((a) => { const p = prizeOf(a); return p ? [p] : []; }); read.set(s, found); }
  return found;
}

// ---------------------------------------------------------------------------
// Ai đang ở đội nào, hôm nay ôn ở đâu
// ---------------------------------------------------------------------------

const PATTERN: Record<Squad['perWeek'], readonly number[]> = { 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4] };
export const membersOf = (squad: Squad): string[] => squad.entries.filter((e) => e.status === 'dau').map((e) => e.id);
/** Đội đã chốt danh sách và chưa thi xong. */
export const isActive = (squad: Squad): boolean => !squad.done && (squad.kind !== 'quoc_gia' || squad.round === 2);
export const inSprint = (state: Pick<SchoolState, 'place' | 'date'>, squad: Squad): boolean => { const s = seasonOf(state, squad.kind, squad.year); return squad.kind === 'quoc_gia' && isActive(squad) && state.date >= s.sprint && state.date < s.exam; };

type Dated = Pick<SchoolState, 'place' | 'date' | 'teams' | 'saturdayMorningClasses'>;
export function trainsOn(state: Dated, squad: Squad): boolean {
  if (!isActive(squad)) return false;
  const { train, exam } = seasonOf(state, squad.kind, squad.year), kind = dayKindOf(state.date, state.saturdayMorningClasses), day = weekdayIndex(state.date);
  if (state.date < train || state.date >= exam || state.date <= squad.on || papersOn(state.date)) return false;
  if (kind !== 'school' && !(kind === 'summer' && squad.kind === 'cum')) return false;
  if (entriesOn(state.date).some((e) => e.kind === 'nghi')) return false;
  // Đặc cách toàn phần thì ngày nào cũng luyện đề.
  return (inSprint(state, squad) && squad.leave === 3 ? PATTERN[5] : PATTERN[squad.perWeek]).includes(day);
}
export interface TeamDay { train: ReadonlySet<string>; squads: readonly Squad[]; part: ReadonlySet<string>; full: ReadonlySet<string>; named: ReadonlySet<string> }
let kept: { teams: Teams; date: string; place: SchoolState['place']; day: TeamDay } | null = null;
/** Danh sách hôm nay; tính một lần cho mỗi ngày. */
export function teamDay(state: Dated): TeamDay {
  if (kept && kept.teams === state.teams && kept.date === state.date && kept.place === state.place) return kept.day;
  const today = state.teams.squads.filter((q) => trainsOn(state, q)), sprint = state.teams.squads.filter((q) => inSprint(state, q));
  const day: TeamDay = {
    squads: today, train: new Set(today.flatMap(membersOf)), part: new Set(sprint.filter((q) => q.leave === 2).flatMap(membersOf)), full: new Set(sprint.filter((q) => q.leave === 3).flatMap(membersOf)),
    named: new Set(state.teams.squads.filter((q) => !q.done).flatMap(membersOf)),
  };
  kept = { teams: state.teams, date: state.date, place: state.place, day };
  return day;
}
/** Em vắng tiết này vì đi ôn: ôn chiều thường, hay nghỉ theo diện đặc cách. */
export function excused(state: Dated, id: string, period: number, subject: SubjectId): 'doi_tuyen' | 'dac_cach' | null {
  const day = teamDay(state);
  if (!day.named.has(id)) return null;
  if (day.full.has(id)) return 'dac_cach';
  if (day.part.has(id) && (period >= 5 ? day.train.has(id) : !CORE.includes(subject))) return 'dac_cach';
  return period >= 5 && day.train.has(id) ? 'doi_tuyen' : null;
}
/** Em đang nghỉ đặc cách, các đầu điểm được bảo lưu chờ kiểm tra bù. */
export const onLeave = (state: Dated, id: string): boolean => { const day = teamDay(state); return day.full.has(id) || day.part.has(id); };
/** Em có tên trong đội tuyển đang ôn hoặc sắp thi. */
export const inSquad = (state: Dated, id: string): boolean => teamDay(state).named.has(id);
/** Giờ tan ca ôn chiều, tính từ giờ tan học. */
export const TRAIN_OVER = 40;
export const semesterEnd = (date: string): string => calendarOf(date).find((e) => e.id === 'cuoi_ky_1')?.end ?? date;
