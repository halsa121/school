import { GAME_CONFIG } from '../config/gameConfig';
import { scaled } from '../data/rooms';
import { academicStartYear } from '../data/calendarVN';
import { CONTESTS, type ContestDef } from '../data/contests';
import { SCORED_SUBJECTS, getSubject } from '../data/subjects';
import { sumEffect } from '../data/traits';
import { noticeTalent } from './insight';
import type { FeedItem, SchoolState, ScoredSubjectId, Student } from '../types';
import { driveDays } from './classLife';
import { contestWord, spreadWord, withReputation } from './fame';
import { placeInfo } from './place';
import { hashId } from './hash';
import type { Rng } from './rng';
import { activeClassIds } from './scheduler';
import { contestZone, gradeOf, kindOf, membersOf, prizesOf } from './teamCore';
import { TEAM_DEFS } from '../data/teams';

export { contestZone };

/** Những kỳ thi trường này có thể dự, theo thứ tự mở khóa. */
export const contestsFor = (state: Pick<SchoolState, 'place'>): ContestDef[] => CONTESTS.filter((c) => !c.zone || c.zone === contestZone(state));
export const contestToday = (state: Pick<SchoolState, 'place' | 'date' | 'level'>): ContestDef | undefined => contestsFor(state).find((c) => c.date === state.date.slice(5) && state.level >= c.level);
const placeName = (state: Pick<SchoolState, 'place'>, c: ContestDef): string => (c.id === 'tinh' ? placeInfo(state.place).contest.replace('kỳ thi ', '') : c.name);

/** Em nào được dự: đúng khối, và Olympic Quốc tế chỉ dành cho em có giải Nhất, Nhì Quốc gia năm đó. */
const eligible = (state: SchoolState, c: ContestDef, s: Student): boolean => s.classId !== null && c.grades.includes(gradeOf(s))
  && (c.id !== 'olympic' || prizesOf(s).some((p) => p.contest === 'quoc_gia' && p.place <= 1 && p.year === academicStartYear(state.date)));

/** Kỳ thi trong trường và dưới cấp Tỉnh thì cử thẳng mỗi môn một đến ba em; ba kỳ thi lớn thì đội tuyển đã qua vòng chọn đi thi. giải ghi vào học bạ. Giải càng lớn tiếng vang càng xa. */
export function runContest(state: SchoolState, contest: ContestDef, rng: Rng): { state: SchoolState; feed: FeedItem[] } {
  const { minimum, prizes, eliteFrom, eliteBar } = GAME_CONFIG.contest, name = placeName(state, contest);
  // Trường đã ngang tầm trường Chuyên thì thi tỉnh ở bảng Chuyên, mốc giải cao hơn.
  const bar = contest.bar + (contest.id === 'tinh' && state.level >= eliteFrom ? eliteBar : 0);
  const team = Math.min(3, 1 + Math.floor(activeClassIds(state).length / 3)), roster = state.students.filter((s) => eligible(state, contest, s));
  const kind = kindOf(contest), year = academicStartYear(state.date), squads = kind && state.teams.held[kind] === year ? state.teams.squads.filter((q) => q.kind === kind && !q.done) : null;
  const rivalsIn = (id: ScoredSubjectId): number[] => Array.from({ length: contest.field.count }, (_, i) => { const key = `${contest.id}-${id}-${year}-${state.seed}-${i}`; return contest.field.base + (bar - contest.bar) + (hashId(key, 471) + hashId(key, 472) - 1) * contest.field.spread; });
  const won: { student: Student; title: string; place: number }[] = [];
  const room = scaled(GAME_CONFIG.roomEffects.coach, state.rooms.find((r) => r.type === 'phong_doi_tuyen')?.level ?? 0);
  SCORED_SUBJECTS.forEach((id, index) => {
    const coach = room + Math.min(0.5, state.teachers.reduce((sum, t) => (t.subjectGroup === getSubject(id).group ? sum + sumEffect(t.traits, 'contest', (e) => e.value) : sum), 0));
    const people = squads ? new Map(roster.map((s) => [s.id, s])) : null, prep = new Map(squads?.filter((q) => q.subject === id).flatMap((q) => q.entries.map((e) => [e.id, e.prep] as const)) ?? []);
    const best = squads && people ? squads.filter((q) => q.subject === id).flatMap(membersOf).flatMap((who) => { const s = people.get(who); return s && !(s.restUntil && s.restUntil > state.date) ? [s] : []; }) : roster.filter((s) => (s.mastery[index] ?? 0) >= minimum + contest.bar).sort((a, b) => (b.mastery[index] ?? 0) - (a.mastery[index] ?? 0)).slice(0, team);
    const sat: { student: Student; score: number }[] = [];
    for (const student of best) {
      const steady = sumEffect(student.traits, 'steady', (e) => e.value), luck = (rng.next() + rng.next() - 1) * 0.9;
      const score = (student.mastery[index] ?? 0) + (steady > 0 ? Math.max(0, luck) + steady : luck) + Math.sign(driveDays(student, state.date)) * 0.15 + student.potential.tier * 0.05 + (kind && squads ? (prep.get(student.id) ?? 0) * TEAM_DEFS[kind].lift : coach) + (student.insight.stage === 2 && student.best === id ? GAME_CONFIG.insight.coach : 0);
      sat.push({ student, score });
    }
    // Có giải khi vừa đủ mốc điểm, vừa còn suất: đứng dưới thí sinh trường bạn hay bạn cùng trường thì nhường giải.
    const rivals = sat.length > 0 ? rivalsIn(id) : [];
    for (const { student, score } of sat) {
      const ahead = rivals.filter((r) => r > score).length + sat.filter((o) => o.score > score).length;
      const place = Math.max(prizes.findIndex((from) => score >= from + bar), prizes.some((from) => score >= from + bar) ? contest.field.places.findIndex((n) => ahead < n) : -1), prize = contest.prizes[place];
      if (prize && ahead < (contest.field.places.at(-1) ?? 0)) won.push({ student, title: `${prize} môn ${getSubject(id).name}, ${name}`, place });
    }
  });
  if (won.length === 0) return { state, feed: squads && squads.every((q) => membersOf(q).length === 0) ? [{ icon: 'thi', text: `Kỳ thi ${name}: trường không có đội tuyển dự thi.`, tone: 'trung_tinh' }] : roster.length > 0 && contest.weight > 0 ? [{ icon: 'thi', text: `Kỳ thi ${name}: năm nay chưa có giải.`, tone: 'trung_tinh' }] : [] };
  won.sort((a, b) => a.place - b.place);
  const points = { ...state.emulation.points }, share = GAME_CONFIG.reputationShare;
  for (const w of won) if (w.student.classId) points[w.student.classId] = (points[w.student.classId] ?? 0) + (contest.weight > 0 ? 10 : 3);
  const first = won[0] as { student: Student; title: string }, mine = new Map<string, string[]>();
  for (const w of won) mine.set(w.student.id, [...(mine.get(w.student.id) ?? []), w.title]);
  return {
    state: {
      ...state,
      emulation: { ...state.emulation, points },
      students: state.students.map((s) => {
        const list = mine.get(s.id);
        return list ? { ...noticeTalent(s, GAME_CONFIG.insight.prize * (contest.id === 'quoc_gia' && gradeOf(s) === 11 ? 2 : 1)), awards: [...s.awards, ...list.map((title) => ({ date: state.date, title }))], notes: [{ date: state.date, text: `Đạt ${list.join('; ')}.`, tone: 'tot' as const }, ...s.notes].slice(0, 40) } : s;
      }),
      reputation: withReputation(state, Math.min(share.contestMax * Math.max(1, contest.weight), won.length * share.contestPrize * contest.weight)),
      wordOfMouth: contest.weight > 0 ? spreadWord(state.wordOfMouth, contestWord(won.map((w) => w.title)) * contest.weight) : state.wordOfMouth,
    },
    feed: [{ icon: 'thi', text: won.length === 1 ? `${first.student.fullName} đạt ${first.title}!` : `${name}: ${won.length} giải, dẫn đầu là ${first.student.fullName} với ${first.title.split(',')[0]}.`, tone: 'tot' }],
  };
}

/** Mọi giải của trường, cả em đang học lẫn cựu học sinh, mới nhất trước. */
export function trophies(state: Pick<SchoolState, 'students' | 'alumni'>): { id: string; name: string; title: string; year: number }[] {
  const now = state.students.flatMap((s) => s.awards.map((a) => ({ id: s.id, name: s.fullName, title: a.title, year: academicStartYear(a.date) })));
  const old = state.alumni.flatMap((a) => a.records.flatMap((r) => r.awards.map((title) => ({ id: a.studentId, name: a.fullName, title, year: r.year }))));
  return [...now, ...old].sort((a, b) => b.year - a.year);
}
/** Các giải từ cấp Tỉnh trở lên của trường. */
export function provinceAwards(state: Pick<SchoolState, 'students' | 'alumni' | 'place'>): ReturnType<typeof trophies> {
  const names = CONTESTS.filter((c) => c.weight >= 1).map((c) => placeName(state, c));
  return trophies(state).filter((t) => /^(Giải|Huy)/.test(t.title) && (names.some((n) => t.title.includes(n)) || t.title.includes('kỳ thi Học sinh Giỏi')));
}
/** Trường từng có giải cấp Tỉnh trở lên chưa. */
export const hasProvinceAward = (state: Pick<SchoolState, 'students' | 'alumni' | 'place'>): boolean => provinceAwards(state).length > 0;
/** Huy chương các kỳ thi cụm chuyên. */
export const clusterMedals = (state: Pick<SchoolState, 'students' | 'alumni'>): ReturnType<typeof trophies> => { const names = CONTESTS.filter((c) => c.zone).map((c) => c.name); return trophies(state).filter((t) => t.title.startsWith('Huy chương') && names.some((n) => t.title.includes(n))); };
/** Giải cấp Quốc gia và huy chương Olympic Quốc tế. */
export const nationalAwards = (state: Pick<SchoolState, 'students' | 'alumni'>): ReturnType<typeof trophies> => { const names = CONTESTS.filter((c) => c.weight >= 2).map((c) => c.name); return trophies(state).filter((t) => /^(Giải|Huy)/.test(t.title) && names.some((n) => t.title.endsWith(n))); };
