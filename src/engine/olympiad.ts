import { GAME_CONFIG } from '../config/gameConfig';
import { academicStartYear } from '../data/calendarVN';
import { OLYMPICS, WORLD_AWARD } from '../data/olympiad';
import { scaled } from '../data/rooms';
import { getSubject, scoredIndex } from '../data/subjects';
import { sumEffect } from '../data/traits';
import type { Alumni, Expert, FeedItem, OlympicSeat, OlympicTier, SchoolState, ScoredSubjectId, Student } from '../types';
import { addDays } from '../utils/date';
import { clamp } from '../utils/format';
import { spend, type ActionResult } from './actions';
import { directRight, directWish } from './advantage';
import { driveDays } from './classLife';
import { trophies } from './contests';
import { postNotice } from './eventsEngine';
import { spreadWord, withReputation } from './fame';
import { hashId } from './hash';
import { ID, identityFactor } from './identity';
import { noticeStudy, noticeTalent } from './insight';
import { bestRoom } from './learning';
import { createName } from './naming';
import { placeInfo } from './place';
import { Rng, newRng } from './rng';
import { campers, gradeOf, olympicDay, prizesOf } from './teamCore';
import { coachPower, coachesFor } from './teams';
import { campLift } from './campLift';
import { bookPower, heirPower } from './mentorCore';
import { weekdayIndex } from './timetable';

type Out = { state: SchoolState; feed: FeedItem[] };
const O = GAME_CONFIG.summit.olympic, nothing = (state: SchoolState): Out => ({ state, feed: [] });
const fail = (state: SchoolState, message: string): ActionResult => ({ state, ok: false, message });
const TIERS: readonly OlympicTier[] = ['khu_vuc', 'quoc_te'];
export const seasonNow = (state: Pick<SchoolState, 'summit' | 'date'>): SchoolState['summit']['olympic'] | null => (state.summit.olympic.year === academicStartYear(state.date) && state.summit.olympic.held ? state.summit.olympic : null);

// ---------------------------------------------------------------------------
// Chuyên gia, Giáo sư Thỉnh giảng Đầu ngành
// ---------------------------------------------------------------------------

export const expertOn = (state: Pick<SchoolState, 'summit' | 'date'>, subject: ScoredSubjectId): Expert | undefined => state.summit.experts.find((e) => e.subject === subject && e.from <= state.date && state.date <= e.until);
export const activeExperts = (state: Pick<SchoolState, 'summit' | 'date'>): Expert[] => state.summit.experts.filter((e) => e.until >= state.date);
const guestCut = (state: SchoolState): number => 1 - scaled(GAME_CONFIG.roomEffects.world.guest, bestRoom(state, 'nha_khach')) / 100;
const worldOf = (a: Alumni): string | undefined => a.records.flatMap((r) => r.awards).find((t) => WORLD_AWARD.test(t));
/** Cựu học sinh về giúp được môn này: từng có giải quốc tế thì miễn phí, đang làm nghiên cứu, giảng dạy thì giảm phí. */
function alumniExperts(state: SchoolState, subject: ScoredSubjectId, year: number): Omit<Expert, 'from' | 'until'>[] {
  const name = getSubject(subject).name;
  return state.alumni.flatMap((a): Omit<Expert, 'from' | 'until'>[] => {
    const world = worldOf(a), own = world?.includes(` môn ${name},`) ?? false, scholar = a.successful && year - a.graduationYear >= 4 && prizesOfAlumni(a).some((t) => t.includes(` môn ${name},`));
    const home = state.summit.abroad.find((e) => e.id === a.studentId && e.back !== undefined && e.subject === subject);
    if (!own && !scholar && !home) return [];
    const base = { id: `cg-${a.studentId}`, name: a.fullName, sex: a.gender, subject, alumniId: a.studentId };
    if (home && !own) return [{ ...base, title: `Cựu học sinh khóa ${a.graduationYear}, du học ${home.country}`, skill: 90, fee: Math.round((O.expertFee[0] * GAME_CONFIG.summit.abroad.expert) / 1_000_000) * 1_000_000 }];
    return own ? [{ ...base, title: `Cựu học sinh khóa ${a.graduationYear}, ${(world ?? '').split(' môn ')[0]?.toLocaleLowerCase('vi') ?? ''} quốc tế`, skill: 93, fee: 0 }] : [{ ...base, title: `Giảng viên đại học, cựu học sinh khóa ${a.graduationYear}`, skill: 87, fee: Math.round((O.expertFee[0] * 0.4) / 1_000_000) * 1_000_000 }];
  }).slice(0, 2);
}
const prizesOfAlumni = (a: Alumni): string[] => a.records.flatMap((r) => r.awards).filter((t) => /Quốc gia$|Quốc tế$|Châu Á$/.test(t));
/** Những người mời được cho một môn trong năm nay. */
export function expertOffers(state: SchoolState, subject: ScoredSubjectId): Omit<Expert, 'from' | 'until'>[] {
  const year = academicStartYear(state.date), used = new Set<string>(), rng = new Rng((state.seed ^ (year * 131 + scoredIndex(subject) * 977)) >>> 0);
  const hired = [0, 1].map((i): Omit<Expert, 'from' | 'until'> => {
    const sex = rng.chance(0.6) ? 'nam' as const : 'nu' as const, skill = Math.round(O.expertSkill[0] + rng.next() * (O.expertSkill[1] - O.expertSkill[0])), share = (skill - O.expertSkill[0]) / (O.expertSkill[1] - O.expertSkill[0]);
    const fee = Math.round(((O.expertFee[0] + share * (O.expertFee[1] - O.expertFee[0])) * guestCut(state)) / 1_000_000) * 1_000_000;
    return { id: `cg-${year}-${subject}-${i}`, name: createName(rng, sex, used, state.place, true, true).fullName, sex, title: `${skill >= 92 ? 'Giáo sư' : 'Phó Giáo sư'}, chuyên gia đầu ngành ${getSubject(subject).name}`, subject, skill, fee };
  });
  return [...alumniExperts(state, subject, Number(state.date.slice(0, 4))), ...hired];
}
export function hireExpert(state: SchoolState, subject: ScoredSubjectId, id: string): ActionResult {
  if (state.level < O.level) return fail(state, `Mở khóa ở Cấp ${O.level}.`);
  if (expertOn(state, subject)) return fail(state, `Môn ${getSubject(subject).name} đang có chuyên gia.`);
  const offer = expertOffers(state, subject).find((e) => e.id === id);
  if (!offer) return fail(state, 'Người này không còn nhận lời.');
  if (state.fund < offer.fee) return fail(state, 'Quỹ trường không đủ.');
  const expert: Expert = { ...offer, from: state.date, until: addDays(state.date, O.expertDays) }, paid = offer.fee > 0 ? spend(state, 'luong', `Mời ${offer.name} thỉnh giảng`, offer.fee) : state;
  const next: SchoolState = { ...paid, summit: { ...paid.summit, experts: [expert, ...paid.summit.experts.filter((e) => e.until >= state.date)].slice(0, 12) } };
  return { state: postNotice(next, 'v5t_chuyen_gia', newRng(next, 501), {}, { chuyen_gia: offer.name }), ok: true, message: `${offer.name} nhận lời dạy môn ${getSubject(subject).name} trong ${O.expertDays} ngày.` };
}

// ---------------------------------------------------------------------------
// Vòng 2: chọn Đội tuyển Quốc tế
// ---------------------------------------------------------------------------

export const olympicQuota = (subject: ScoredSubjectId, tier: OlympicTier): number => OLYMPICS.find((o) => o.subject === subject)?.[tier] ?? 0;
/** Em được triệu tập: Giải Nhất, Giải Nhì Quốc gia của mùa này, kể cả lớp 11 thi vượt cấp. */
export function calledUp(state: SchoolState): { student: Student; subject: ScoredSubjectId; place: number }[] {
  const year = academicStartYear(state.date);
  return state.students.flatMap((student) => prizesOf(student).flatMap((p) => (p.contest === 'quoc_gia' && p.place <= 1 && p.year === year && p.subject && OLYMPICS.some((o) => o.subject === p.subject) ? [{ student, subject: p.subject, place: p.place }] : [])));
}
/** Hai bài thi Vòng 2, mỗi bài 20 điểm, đề khó hơn hẳn đề Quốc gia. */
const papers = (level: number, key: string): number => { const one = (salt: number) => Math.round(clamp((level + (hashId(key, salt) - 0.5) * 0.5 - 6) * 4, 0, 20) * 4) / 4; return one(604) + one(605); };
const luckOf = (key: string, salt: number): number => (hashId(key, salt) + hashId(key, salt + 1) - 1) * O.luck;
/** Sức thi hiện có của em: chỉ đọc sức học, công ôn luyện và bản lĩnh phòng thi, không đọc tiềm năng ẩn. */
function form(state: SchoolState, s: Student, subject: ScoredSubjectId): number {
  const prep = state.teams.squads.filter((q) => q.kind === 'quoc_gia' && q.subject === subject).flatMap((q) => q.entries).find((e) => e.id === s.id)?.prep ?? 0;
  return (s.mastery[scoredIndex(subject)] ?? 0) + prep * O.prep + Math.min(0.2, sumEffect(s.traits, 'steady', (e) => e.value)) + Math.sign(driveDays(s, state.date)) * 0.1 + campLift(state, 'exam');
}
/** Thí sinh của các trường Chuyên đầu tàu cả nước. */
export const nationField = (subject: ScoredSubjectId, year: number, seed: number): number[] =>
  Array.from({ length: O.field.count }, (_, i) => { const key = `v2-${subject}-${year}-${seed}-${i}`; return papers(O.field.base + (hashId(key, 606) + hashId(key, 607) - 1) * O.field.spread, key); }).sort((a, b) => b - a);
export function holdRoundTwo(state: SchoolState): Out {
  const year = academicStartYear(state.date), called = calledUp(state), seats: OlympicSeat[] = [], missed: SchoolState['summit']['olympic']['missed'] = [];
  const summit = { ...state.summit, olympic: { year, held: true, missed, seats } };
  if (called.length === 0) return { state: { ...state, summit }, feed: [{ icon: 'thi', text: 'Vòng chọn Đội tuyển Quốc tế: năm nay trường chưa có em nào được triệu tập.', tone: 'trung_tinh' }] };
  for (const { subject } of OLYMPICS) {
    const mine = called.filter((c) => c.subject === subject).map((c) => { const key = `${c.student.id}${subject}${year}`; return { id: c.student.id, score: papers(form(state, c.student, subject) + luckOf(key, 608), key) }; });
    if (mine.length === 0) continue;
    const field = nationField(subject, year, state.seed);
    for (const m of mine) {
      const rank = 1 + field.filter((x) => x > m.score).length + mine.filter((x) => x.score > m.score).length, tiers = TIERS.filter((t) => rank <= olympicQuota(subject, t));
      if (tiers.length === 0) missed.push({ id: m.id, subject, score: m.score, rank });
      for (const tier of tiers) seats.push({ id: m.id, subject, tier, score: m.score, rank, prep: 0 });
    }
  }
  const chosen = new Map(seats.map((s) => [s.id, s])), first = seats[0];
  let next: SchoolState = { ...state, summit, students: state.students.map((s) => {
    const seat = chosen.get(s.id);
    return seat ? { ...noticeTalent(s, 30), notes: [{ date: state.date, text: `Trúng tuyển đội tuyển ${OLYMPIC_NAME[seat.tier]} môn ${getSubject(seat.subject).name}. Nghỉ tập huấn Đội tuyển Quốc gia (đặc cách) từ 05/04${gradeOf(s) === 12 ? ', trùng thi Tốt nghiệp thì được đặc cách' : ', điểm trên lớp được bảo lưu'}.`, tone: 'tot' as const }, ...s.notes].slice(0, 40) } : s;
  }) };
  if (first) next = postNotice({ ...next, reputation: withReputation(next, chosen.size * 0.3) }, 'v5h_vao_tuyen', newRng(next, 502), { studentId: first.id }, { ky_thi: OLYMPIC_NAME[first.tier] });
  return { state: next, feed: [{ icon: 'thi', text: chosen.size > 0 ? `Vòng 2: ${chosen.size} em vào Đội tuyển Quốc tế, tập trung từ 05/04!` : `Vòng 2: ${called.length} em dự thi, chưa em nào lọt vào đội tuyển.`, tone: chosen.size > 0 ? 'tot' : 'trung_tinh' }] };
}
export const OLYMPIC_NAME: Record<OlympicTier, string> = { khu_vuc: 'Olympic khu vực Châu Á', quoc_te: 'Olympic Quốc tế' };

// ---------------------------------------------------------------------------
// Tập huấn và ngày thi
// ---------------------------------------------------------------------------

/** Một ngày tập huấn làm em chắc thêm bao nhiêu phần. */
export function campPace(state: SchoolState, seat: Pick<OlympicSeat, 'subject' | 'tier'>): number {
  const expert = expertOn(state, seat.subject), coach = coachesFor(state, seat.subject).reduce((best, t) => Math.max(best, coachPower(t) * heirPower(state, t.id)), 0);
  return (Math.min(1.1, coach) * O.coach + (expert ? (expert.skill / 100) * O.expert : 0)) * identityFactor(state, 'han_lam', ID.team) * bookPower(state, seat.subject) / O.sessions[seat.tier];
}
/** Mỗi ngày trong đợt tập huấn, trừ Chủ nhật. */
export function campDay(state: SchoolState): SchoolState {
  const away = new Set(campers(state)), season = state.summit.olympic;
  if (away.size === 0 || weekdayIndex(state.date) < 0) return state;
  const seats = season.seats.map((s) => (away.has(s.id) && !s.medal && state.date < olympicDay(season.year, s.tier) ? { ...s, prep: Math.min(1, s.prep + campPace(state, s)) } : s));
  const study = new Map(seats.filter((s) => away.has(s.id)).map((s) => [s.id, scoredIndex(s.subject)]));
  return { ...state, summit: { ...state.summit, olympic: { ...season, seats } }, students: state.students.map((s) => { const i = study.get(s.id); return i === undefined ? s : noticeStudy({ ...s, mastery: s.mastery.map((m, k) => (k === i ? Math.min(10, m + O.study) : m)) }, i, 0.3); }) };
}
const MEDALS = ['Huy chương Vàng', 'Huy chương Bạc', 'Huy chương Đồng', 'Bằng khen'] as const;
/** Em lớp 12 đã ra trường thì huy chương ghi vào trang cuối Học bạ, kèm suất tuyển thẳng nếu còn chờ kết quả. */
function pinAlumni(state: SchoolState, a: Alumni, title: string): Alumni {
  const last = a.records.length - 1, records = a.records.map((r, i) => (i === last ? { ...r, awards: [...r.awards, title] } : r)), right = a.pending && !a.direct ? directRight({ awards: [{ date: state.date, title }] }) : null, first = a.wishes?.[0];
  if (!right || !first) return { ...a, records };
  const wish = directWish(right, first, placeInfo(state.place).region);
  return { ...a, records, direct: { on: state.date, reason: right.reason, wish }, wishes: [wish, ...(a.wishes ?? []).filter((w) => w.school !== wish.school || w.major !== wish.major)].slice(0, 3) };
}
export function olympicToday(state: SchoolState): Out {
  const season = state.summit.olympic, tier = TIERS.find((t) => state.date === olympicDay(season.year, t)), playing = tier ? season.seats.filter((s) => s.tier === tier && !s.medal) : [];
  if (!tier || playing.length === 0) return nothing(state);
  const students = new Map(state.students.map((s) => [s.id, s])), old = new Map(state.alumni.map((a) => [a.studentId, a])), titles = new Map<string, { title: string; place: number }>(), feed: FeedItem[] = [], medals = new Map<OlympicSeat, string>();
  for (const seat of playing) {
    const s = students.get(seat.id), name = s?.fullName ?? old.get(seat.id)?.fullName;
    if (!name) continue;
    // Em đã rời lớp thì tính từ bài Vòng 2, vì trường không còn giữ sổ điểm của em nữa.
    const level = s ? form(state, s, seat.subject) : 6 + seat.score / 8, score = level + seat.prep * O.lift + luckOf(`${seat.id}${tier}${season.year}`, 610), place = O.bars[tier].findIndex((from) => score >= from), medal = MEDALS[place];
    medals.set(seat, medal ?? 'Hoàn thành phần thi');
    if (!medal) { feed.push({ icon: 'thi', text: `${name} hoàn thành phần thi ${OLYMPIC_NAME[tier]} môn ${getSubject(seat.subject).name}.`, tone: 'trung_tinh' }); continue; }
    titles.set(seat.id, { title: `${medal} môn ${getSubject(seat.subject).name}, ${OLYMPIC_NAME[tier]}`, place });
    feed.push({ icon: 'thi', text: `${name} đoạt ${medal} môn ${getSubject(seat.subject).name}, ${OLYMPIC_NAME[tier]}!`, tone: 'tot' });
  }
  let next: SchoolState = { ...state, summit: { ...state.summit, olympic: { ...season, seats: season.seats.map((s) => { const medal = medals.get(s); return medal ? { ...s, medal } : s; }) } } };
  for (const { title, place } of titles.values()) {
    next = spend(next, 'tai_tro', `Thưởng ${title}`, -(O.reward[tier][place] ?? 0));
    next = { ...next, reputation: withReputation(next, O.fame[tier][place] ?? 0), wordOfMouth: spreadWord(next.wordOfMouth, O.word[tier] / (place + 1)), happiness: clamp(next.happiness + O.joy, 0, 100) };
  }
  next = {
    ...next,
    students: next.students.map((s) => { const won = titles.get(s.id); return won ? { ...noticeTalent(s, GAME_CONFIG.insight.prize * 3), awards: [...s.awards, { date: state.date, title: won.title }], notes: [{ date: state.date, text: `Đạt ${won.title}.`, tone: 'tot' as const }, ...s.notes].slice(0, 40) } : s; }),
    alumni: next.alumni.map((a) => { const won = titles.get(a.studentId); return won ? pinAlumni(state, a, won.title) : a; }),
  };
  const [star] = [...titles].sort((a, b) => a[1].place - b[1].place);
  return { state: star && students.has(star[0]) ? postNotice(next, 'v5h_huy_chuong', newRng(next, 504), { studentId: star[0] }, { giai: star[1].title }) : next, feed };
}
/** Đầu mỗi ngày của mùa Olympic: tới hẹn thì thi Vòng 2, còn lại là một ngày tập huấn. */
export function olympicMorning(state: SchoolState): Out {
  if (state.level < O.level || state.students.length === 0) return nothing(state);
  const camp = campDay(state);
  if (state.date.slice(5) !== O.round) return { state: camp, feed: [] };
  return holdRoundTwo(camp);
}
/** Giải cấp khu vực và quốc tế của trường, cả Olympic lẫn Khoa học Kỹ thuật. */
export const worldAwards = (state: Pick<SchoolState, 'students' | 'alumni'>): ReturnType<typeof trophies> => trophies(state).filter((t) => WORLD_AWARD.test(t.title));
/** Các em lớp 12 vắng kỳ thi Tốt nghiệp vì đang tập huấn, được xét đặc cách. */
export const examExempt = (state: SchoolState): ReadonlySet<string> => new Set(campers(state));
