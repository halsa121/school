import { academicStartYear } from '../data/calendarVN';
import { CONTESTS, type ContestDef } from '../data/contests';
import { CORE, HUNG_VUONG, SPRINT_DAYS, TEAM_DEFS } from '../data/teams';
import { SCORED_SUBJECTS, getSubject } from '../data/subjects';
import { GAME_CONFIG } from '../config/gameConfig';
import type { Award, ContestId, OlympicSeason, OlympicTier, SchoolState, ScoredSubjectId, Squad, Student, SubjectId, TeamKind, TeamSlot, Teams } from '../types';
import { addDays } from '../utils/date';
import { bellZone } from './bells';
import { placeInfo } from './place';
import { TUTOR_PERIODS, calendarOf, dayKindFor, entriesOn, papersOn, slotOf, weekdayIndex } from './timetable';
import { inSummer } from './review';

const O = GAME_CONFIG.summit.olympic;
export const freshTeams = (): Teams => ({ squads: [], held: {}, makeup: {}, tutor: false, home: null, picks: {} });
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
const PLACES: readonly (readonly [string, number])[] = [['Giải Nhất', 0], ['Giải Nhì', 1], ['Giải Ba', 2], ['Giải Khuyến khích', 3], ['Huy chương Vàng', 0], ['Huy chương Bạc', 1], ['Huy chương Đồng', 2], ['Bằng khen', 3], ['Nhất', 0], ['Nhì', 1], ['Ba', 2]];
const NAMES = new Map(SCORED_SUBJECTS.map((id) => [getSubject(id).name, id]));
/** Đọc tên giải trong Học bạ thành kỳ thi, môn và hạng; giải khác thì `null`. */
export function prizeOf(award: Pick<Award, 'date' | 'title'>): Prize | null {
  const { title } = award, place = PLACES.find(([p]) => title.startsWith(`${p} môn `))?.[1];
  if (place === undefined) return null;
  const contest = CONTESTS.find((c) => title.endsWith(c.name))?.id ?? (/Học sinh Giỏi (cấp |thành phố|tỉnh)/.test(title) ? 'tinh' : null);
  if (!contest) return null;
  return { contest, subject: NAMES.get(/ môn (.+?),/.exec(title)?.[1] ?? '') ?? null, place, year: academicStartYear(award.date) };
}
const read = new WeakMap<object, Prize[]>();
export function prizesOf(s: Pick<Student, 'awards'>): Prize[] {
  let found = read.get(s);
  if (!found) { found = s.awards.flatMap((a) => { const p = prizeOf(a); return p ? [p] : []; }); read.set(s, found); }
  return found;
}

// ---------------------------------------------------------------------------
// Ai đang ở đội nào, hôm nay ôn ở đâu
// ---------------------------------------------------------------------------

export const membersOf = (squad: Squad): string[] => squad.entries.filter((e) => e.status === 'dau').map((e) => e.id);
/** Đội đã chốt danh sách và chưa thi xong. */
export const isActive = (squad: Squad): boolean => !squad.done && (squad.kind !== 'quoc_gia' || squad.round === 2);
export const inSprint = (state: Pick<SchoolState, 'place' | 'date'>, squad: Squad): boolean => { const s = seasonOf(state, squad.kind, squad.year); return squad.kind === 'quoc_gia' && isActive(squad) && state.date >= s.sprint && state.date < s.exam; };

type Dated = Pick<SchoolState, 'place' | 'date' | 'teams' | 'saturdayMorningClasses' | 'summit'> & Partial<Pick<SchoolState, 'timetables'>>;
/** Ngày thi của từng đội tuyển Olympic trong mùa này. */
export const olympicDay = (year: number, tier: OlympicTier): string => `${year + 1}-${tier === 'khu_vuc' ? O.regional : O.world}`;
/** Các em đang nghỉ tập huấn cùng Đội tuyển Quốc gia: từ ngày tập trung tới hết ngày thi. */
export function campers(state: Pick<SchoolState, 'date' | 'summit'>): string[] {
  const { year, seats } = state.summit.olympic;
  if (seats.length === 0 || year !== academicStartYear(state.date) || state.date < `${year + 1}-${O.train}`) return [];
  return seats.filter((s) => state.date <= olympicDay(year, s.tier)).map((s) => s.id);
}
/** Các buổi học của đội trong ngày hôm nay theo thời khóa biểu riêng. */
export function slotsOn(state: Dated, squad: Squad): TeamSlot[] {
  if (!isActive(squad)) return [];
  const { train, exam } = seasonOf(state, squad.kind, squad.year), kind = dayKindFor(state, state.date), day = weekdayIndex(state.date), today = entriesOn(state.date);
  if (state.date < train || state.date >= exam || state.date <= squad.on || papersOn(state.date) || kind === 'ceremony' || day < 0) return [];
  if (today.some((e) => e.kind === 'nghi' || e.id === 'chuan_bi') || ((kind === 'summer' || inSummer(state.date)) && squad.kind !== 'cum') || (kind === 'off' && day !== 5)) return [];
  const mine = squad.slots.filter((s) => s.day === day);
  // Đặc cách toàn phần thì ngày nào cũng luyện đề.
  return mine.length === 0 && day < 5 && squad.leave === 3 && inSprint(state, squad) ? [{ day, half: 'chieu', room: null }] : mine;
}
const coached = new WeakMap<Teams, ReadonlySet<string>>();
/** Những tiết chiều thầy cô bận dạy đội tuyển, dạng `giáo viên|ô giờ`. */
export function coachSlots(state: Pick<SchoolState, 'teams'>): ReadonlySet<string> {
  let out = coached.get(state.teams);
  if (!out) coached.set(state.teams, (out = new Set(state.teams.squads.filter(isActive).flatMap((q) => (q.coachId ? q.slots.filter((s) => s.half === 'chieu' && s.day < 5).flatMap((s) => TUTOR_PERIODS.map((p) => `${q.coachId}|${slotOf(s.day, p)}`)) : [])))));
  return out;
}
/** `train` là các em học ca chiều, `evening` là các em học ca tối. */
export interface TeamDay { train: ReadonlySet<string>; evening: ReadonlySet<string>; squads: readonly Squad[]; part: ReadonlySet<string>; full: ReadonlySet<string>; named: ReadonlySet<string> }
let kept: { olympic: OlympicSeason; teams: Teams; date: string; place: SchoolState['place']; saturday: boolean; day: TeamDay } | null = null;
/** Danh sách hôm nay; tính một lần cho mỗi ngày. */
export function teamDay(state: Dated): TeamDay {
  if (kept && kept.olympic === state.summit.olympic && kept.teams === state.teams && kept.date === state.date && kept.place === state.place && kept.saturday === state.saturdayMorningClasses) return kept.day;
  const slots = state.teams.squads.map((q) => ({ q, on: slotsOn(state, q) })).filter((x) => x.on.length > 0), at = (half: TeamSlot['half']) => new Set(slots.filter((x) => x.on.some((s) => s.half === half)).flatMap((x) => membersOf(x.q)));
  const sprint = state.teams.squads.filter((q) => inSprint(state, q)), away = campers(state);
  const day: TeamDay = {
    squads: slots.map((x) => x.q), train: at('chieu'), evening: at('toi'), part: new Set(sprint.filter((q) => q.leave === 2).flatMap(membersOf)), full: new Set([...sprint.filter((q) => q.leave === 3).flatMap(membersOf), ...away]),
    named: new Set([...state.teams.squads.filter((q) => !q.done).flatMap(membersOf), ...away]),
  };
  kept = { olympic: state.summit.olympic, teams: state.teams, date: state.date, place: state.place, saturday: state.saturdayMorningClasses, day };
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
export const semesterEnd = (date: string): string => calendarOf(date).find((e) => e.id === 'cuoi_ky_1')?.end ?? date;
