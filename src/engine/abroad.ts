import { GAME_CONFIG } from '../config/gameConfig';
import { academicStartYear } from '../data/calendarVN';
import { ABROAD_SCHOOLS, getPartner, type PartnerDef } from '../data/partners';
import { WORLD_AWARD } from '../data/olympiad';
import { scaled } from '../data/rooms';
import { SCORED_SUBJECTS, scoredIndex } from '../data/subjects';
import type { AbroadEntry, Alumni, FeedItem, SchoolState, ScoredSubjectId, Student } from '../types';
import { addDays, diffDays } from '../utils/date';
import { clamp, formatVND } from '../utils/format';
import { spend, type ActionResult } from './actions';
import { postNotice } from './eventsEngine';
import { spreadWord, withReputation } from './fame';
import { standingOf } from './grades';
import { hashId } from './hash';
import { ID, identityFactor } from './identity';
import { noticeStudy } from './insight';
import { bestBand } from './language';
import { bestRoom } from './learning';
import { newRng } from './rng';
import { foundedSocieties, leadsSociety } from './societyCore';
import { campers, gradeOf, inSprint, membersOf } from './teamCore';
import { calendarOf, dayKindFor } from './timetable';

type Out = { state: SchoolState; feed: FeedItem[] };
const P = GAME_CONFIG.summit.partner, X = P.exchange, C = P.camp, A = GAME_CONFIG.summit.abroad;
const fail = (state: SchoolState, message: string): ActionResult => ({ state, ok: false, message });
const nothing = (state: SchoolState): Out => ({ state, feed: [] });
const round = (n: number): number => Math.round(n / 1_000_000) * 1_000_000;

// ---------------------------------------------------------------------------
// Trường Kết nghĩa Quốc tế
// ---------------------------------------------------------------------------

/** Số em có chứng chỉ ngoại ngữ khá: khối đang học và hai khóa vừa ra trường. */
export const goodCerts = (state: Pick<SchoolState, 'students' | 'alumni' | 'date'>): number => {
  const year = Number(state.date.slice(0, 4));
  return state.students.filter((s) => bestBand(s) >= P.band).length + state.alumni.filter((a) => a.graduationYear >= year - 1 && bestBand(a) >= P.band).length;
};
export const partnerFee = (state: SchoolState, fee: number): number => round(fee * identityFactor(state, 'hoi_nhap', ID.partner));
const guestCut = (state: SchoolState): number => 1 - scaled(GAME_CONFIG.roomEffects.world.guest, bestRoom(state, 'nha_khach')) / 100;
export const hasPartner = (state: Pick<SchoolState, 'summit'>, id: string): boolean => state.summit.partners.some((p) => p.id === id);
/** Vì sao chưa ký được với trường này; `null` là được. */
export function partnerProblem(state: SchoolState, def: PartnerDef): string | null {
  if (state.level < P.level) return `Mở khóa ở Cấp ${P.level}.`;
  if (hasPartner(state, def.id)) return 'Đã là Trường Kết nghĩa.';
  if (state.summit.partners.length >= P.max) return `Tối đa ${P.max} Trường Kết nghĩa.`;
  if (state.reputation < def.fame) return `Cần Uy tín ${def.fame}.`;
  const certs = goodCerts(state);
  if (certs < def.certs) return `Cần ${def.certs} em có chứng chỉ Ngoại ngữ từ ${String(P.band).replace('.', ',')}, đang có ${certs}.`;
  return state.fund < partnerFee(state, def.fee) ? 'Quỹ trường không đủ.' : null;
}
export function signPartner(state: SchoolState, id: string): ActionResult {
  const def = getPartner(id);
  if (!def) return fail(state, 'Không tìm thấy trường này.');
  const problem = partnerProblem(state, def);
  if (problem) return fail(state, problem);
  const paid = spend(state, 'su_kien', `Ký kết với ${def.name}`, partnerFee(state, def.fee));
  return { state: { ...paid, reputation: withReputation(paid, 0.4), summit: { ...paid.summit, partners: [...paid.summit.partners, { id, since: state.date }] } }, ok: true, message: `${def.name}, ${def.country} đã là Trường Kết nghĩa.` };
}
export function leavePartner(state: SchoolState, id: string): ActionResult {
  const def = getPartner(id), { exchange } = state.summit;
  if (!def || !hasPartner(state, id)) return fail(state, 'Trường này chưa kết nghĩa.');
  if (exchange?.partnerId === id && exchange.until > state.date) return fail(state, 'Đoàn trao đổi còn đang ở trường bạn.');
  return { state: { ...state, summit: { ...state.summit, partners: state.summit.partners.filter((p) => p.id !== id) } }, ok: true, message: `Đã dừng kết nghĩa với ${def.name}.` };
}
/** Đầu năm học: phí giữ quan hệ; trường nào không đóng nổi thì thôi kết nghĩa. */
function partnerYear(state: SchoolState): Out {
  let next = state;
  const feed: FeedItem[] = [];
  for (const { id } of state.summit.partners) {
    const def = getPartner(id), fee = def ? partnerFee(state, def.yearly) : 0;
    if (def && next.fund >= fee) { next = spend(next, 'su_kien', `Hợp tác với ${def.name}`, fee); continue; }
    next = { ...next, summit: { ...next.summit, partners: next.summit.partners.filter((p) => p.id !== id) } };
    if (def) feed.push({ icon: 'tien', text: `Quỹ không đủ phí hợp tác, ${def.name} dừng kết nghĩa.`, tone: 'xau' });
  }
  return { state: next, feed };
}

// ---------------------------------------------------------------------------
// Trao đổi học sinh ngắn hạn
// ---------------------------------------------------------------------------

/** Em Khối 11 đủ điều kiện, em nào vững hơn đứng trước. Em đang ôn đội tuyển Quốc gia, Quốc tế thì ở lại. */
export function exchangeList(state: SchoolState): Student[] {
  const busy = new Set([...campers(state), ...state.teams.squads.filter((q) => inSprint(state, q)).flatMap(membersOf)]), anh = scoredIndex('anh');
  const force = (s: Student): number => standingOf(s).average + bestBand(s) * 0.3 + (s.traits.includes('uoc_mo_du_hoc') ? 0.4 : 0);
  return state.students.filter((s) => s.classId && gradeOf(s) === 11 && !busy.has(s.id) && s.conduct >= X.conduct && standingOf(s).average >= X.mark && (bestBand(s) >= 5 || (standingOf(s).subjects[anh] ?? 0) >= X.mark)).sort((a, b) => force(b) - force(a));
}
export const exchangeCost = (state: SchoolState, heads: number, weeks: number): number => round(partnerFee(state, X.weekly) * heads * weeks * guestCut(state));
const termOf = (date: string): string => `${academicStartYear(date)}-${date.slice(5) >= '09-01' ? 1 : 2}`;
export type Weeks = 2 | 3 | 4;
export function exchangeProblem(state: SchoolState, partnerId: string, ids: readonly string[], weeks: Weeks): string | null {
  const last = state.summit.exchange, until = addDays(state.date, weeks * 7);
  if (!hasPartner(state, partnerId)) return 'Chưa có Trường Kết nghĩa này.';
  if (last && termOf(last.from) === termOf(state.date)) return 'Mỗi học kỳ chỉ có một đoàn trao đổi.';
  if (dayKindFor(state, state.date) === 'summer') return 'Trao đổi diễn ra trong năm học.';
  const block = calendarOf(state.date).find((e) => (e.kind === 'thi' || e.id === 'tet_nguyen_dan' || e.kind === 'he' || e.id === 'be_giang') && e.start < until && e.end >= state.date);
  if (block) return `Vướng lịch ${block.name}.`;
  if (ids.length === 0) return 'Chưa chọn em nào.';
  if (ids.length > X.max) return `Mỗi đoàn tối đa ${X.max} em.`;
  return state.fund < exchangeCost(state, ids.length, weeks) ? 'Quỹ trường không đủ.' : null;
}
export function sendExchange(state: SchoolState, partnerId: string, picked: readonly string[], weeks: Weeks): ActionResult {
  const able = new Set(exchangeList(state).map((s) => s.id)), ids = picked.filter((id) => able.has(id)), problem = exchangeProblem(state, partnerId, ids, weeks), def = getPartner(partnerId);
  if (problem || !def) return fail(state, problem ?? 'Không tìm thấy trường này.');
  const paid = spend(state, 'su_kien', `Trao đổi học sinh với ${def.name}`, exchangeCost(state, ids.length, weeks));
  return { state: { ...paid, summit: { ...paid.summit, exchange: { partnerId, from: addDays(state.date, 1), until: addDays(state.date, weeks * 7), ids } } }, ok: true, message: `${ids.length} em sang ${def.country} ${weeks} tuần. Đoàn bạn cũng tới trường mình từ sáng mai.` };
}
/** Đoàn đang ở trường bạn, đồng thời học sinh bạn đang ở trường mình. */
export const exchangeNow = (state: Pick<SchoolState, 'summit' | 'date'>): boolean => { const e = state.summit.exchange; return e !== null && e.from <= state.date && state.date < e.until; };
function exchangeHome(state: SchoolState): Out {
  const e = state.summit.exchange, def = e ? getPartner(e.partnerId) : undefined;
  if (!e || !def || e.until !== state.date) return nothing(state);
  const weeks = Math.max(1, diffDays(e.from, e.until) / 7), went = new Set(e.ids), english = scoredIndex('anh'), field = def.subjects.map(scoredIndex), here = state.students.filter((s) => went.has(s.id));
  if (here.length === 0) return nothing(state);
  let next: SchoolState = {
    ...state, reputation: withReputation(state, here.length * X.fame), happiness: clamp(state.happiness + X.joy, 0, 100),
    students: state.students.map((s) => (went.has(s.id) ? {
      ...noticeStudy({ ...s, mastery: s.mastery.map((m, i) => Math.min(10, m + (i === english ? X.english * weeks : field.includes(i) ? X.field * weeks : 0))) }, english, weeks), fondness: clamp(s.fondness + X.fondness, 0, 100),
      notes: [{ date: state.date, text: `Trở về sau chuyến trao đổi ở ${def.name}, ${def.country}.`, tone: 'tot' as const }, ...s.notes].slice(0, 40),
    } : s)),
  };
  next = postNotice(next, 'v5l_trao_doi', newRng(next, 630), { studentId: here[0]?.id }, { truong_ban: def.name });
  return { state: next, feed: [{ icon: 'nguoi', text: `Đoàn trao đổi ${here.length} em về từ ${def.country}.`, tone: 'tot' }] };
}

// ---------------------------------------------------------------------------
// Trại hè Khoa học – Ngoại ngữ Quốc tế
// ---------------------------------------------------------------------------

/** Số em ngoài trường ghi danh Trại hè. */
export const campSize = (state: SchoolState): number => Math.round(C.base + state.reputation * C.fame + state.summit.partners.length * C.partner + bestRoom(state, 'nha_khach') * 2 + (hashId(`trai-he-${state.date.slice(0, 4)}`, 631) - 0.5) * 20);
export function campProblem(state: SchoolState): string | null {
  const day = state.date.slice(5), year = Number(state.date.slice(0, 4));
  if (state.level < P.level) return `Mở khóa ở Cấp ${P.level}.`;
  if (state.summit.partners.length === 0) return 'Cần ít nhất một Trường Kết nghĩa.';
  if (state.summit.camp === year) return day < C.open ? 'Trại hè khai mạc ngày 15/06.' : day <= C.close ? 'Trại hè đang diễn ra.' : 'Trại hè năm nay đã xong.';
  if (day < C.from || day > C.to) return 'Nhận đăng ký từ 01/03 tới 10/06.';
  return state.fund < C.setup ? 'Quỹ trường không đủ.' : null;
}
export function openCamp(state: SchoolState): ActionResult {
  const problem = campProblem(state);
  if (problem) return fail(state, problem);
  const paid = spend(state, 'su_kien', 'Chuẩn bị Trại hè Quốc tế', C.setup);
  return { state: { ...paid, summit: { ...paid.summit, camp: Number(state.date.slice(0, 4)) } }, ok: true, message: 'Trại hè Khoa học – Ngoại ngữ Quốc tế mở từ 15/06 tới 05/07.' };
}
function campDays(state: SchoolState): Out {
  const day = state.date.slice(5);
  if (state.summit.camp !== Number(state.date.slice(0, 4)) || (day !== C.open && day !== C.close)) return nothing(state);
  const heads = campSize(state);
  if (day === C.open) return { state, feed: [{ icon: 'le', text: `Trại hè Quốc tế khai mạc, ${heads} em từ nơi khác tới dự.`, tone: 'tot' }] };
  const lift = new Set<ScoredSubjectId>(['toan', 'ly', 'hoa', 'sinh', 'tin', 'anh']), at = SCORED_SUBJECTS.map((id) => lift.has(id));
  let next = spend(spend(state, 'su_kien', 'Ăn ở, học liệu Trại hè Quốc tế', round(heads * C.head)), 'su_kien', `Phí dự Trại hè Quốc tế, ${heads} em`, -round(heads * C.fee));
  next = { ...next, reputation: withReputation(next, 0.4), students: next.students.map((s) => ({ ...s, mastery: s.mastery.map((m, i) => (at[i] ? Math.min(10, m + C.lift) : m)) })) };
  if (next.students.length > 0) next = postNotice(next, 'v5l_trai_he', newRng(next, 632));
  return { state: next, feed: [{ icon: 'tien', text: `Trại hè Quốc tế bế mạc, còn lại ${formatVND(round(heads * C.fee) - round(heads * C.head))}.`, tone: 'tot' }] };
}

// ---------------------------------------------------------------------------
// Hồ sơ du học
// ---------------------------------------------------------------------------

/** Giải cao nhất của em, tính theo sức nặng trong hồ sơ. */
function topPrize(titles: readonly string[]): { points: number; label: string } {
  const has = (test: RegExp): boolean => titles.some((t) => test.test(t));
  if (has(WORLD_AWARD)) return { points: 40, label: 'Giải Quốc tế' };
  if (titles.some((t) => /^Giải (Nhất|Nhì)/.test(t) && /Quốc gia$/.test(t))) return { points: 27, label: 'Giải cao cấp Quốc gia' };
  if (has(/Quốc gia$/)) return { points: 19, label: 'Giải cấp Quốc gia' };
  return has(/(cấp Tỉnh|thành phố|tỉnh|Olympic|Hùng Vương|Duyên hải)/) ? { points: 9, label: 'Giải cấp Tỉnh, Cụm' } : { points: 0, label: '' };
}
export interface AbroadFile { student: Student; score: number; reasons: string[]; lacks: string | null }
/** Điểm hồ sơ của một em khối 12: chứng chỉ, giải thưởng, học bạ, câu lạc bộ và ước mơ của em. */
export function abroadFile(state: SchoolState, s: Student): AbroadFile {
  const band = bestBand(s), marks = [...s.records.map((r) => r.average), standingOf(s).average], average = marks.reduce((n, m) => n + m, 0) / marks.length, prize = topPrize([...s.records.flatMap((r) => r.awards), ...s.awards.map((a) => a.title)]);
  const leads = leadsSociety(state, s.id) !== null, joins = foundedSocieties(state).some(([, c]) => c.members.includes(s.id)), dream = s.traits.includes('uoc_mo_du_hoc');
  const score = clamp((band - 5) * 11, 0, 36) + prize.points + clamp((average - 7) * 8, 0, 22) + (leads ? 9 : joins ? 4 : 0) + (dream ? 8 : 0) + Math.min(9, state.summit.partners.length * 3) + (counselled(state) ? A.counselLift : 0);
  const reasons = [band >= A.band ? `Chứng chỉ Ngoại ngữ ${band.toFixed(1).replace('.', ',')}` : '', prize.label, average >= 8.5 ? `Học bạ ${average.toFixed(1).replace('.', ',')}` : '', leads ? 'Trưởng câu lạc bộ' : '', dream ? 'Ước mơ du học' : ''].filter(Boolean);
  const lacks = band < A.band ? `Cần chứng chỉ Ngoại ngữ từ ${String(A.band).replace('.', ',')}` : average < A.mark ? 'Cần học bạ từ 8,0' : null;
  return { student: s, score: Math.round(score), reasons, lacks };
}
export const counselled = (state: Pick<SchoolState, 'summit' | 'date'>): boolean => state.summit.counsel === academicStartYear(state.date) + 1;
/** Hồ sơ khối 12 đang chuẩn bị, bộ nào mạnh hơn đứng trước. */
export const abroadFiles = (state: SchoolState): AbroadFile[] => state.students.filter((s) => s.classId && gradeOf(s) === 12).map((s) => abroadFile(state, s)).filter((f) => f.reasons.length > 0 && (f.lacks === null || f.score >= A.from - 12)).sort((a, b) => Number(a.lacks !== null) - Number(b.lacks !== null) || b.score - a.score);
export function counselProblem(state: SchoolState): string | null {
  if (state.level < A.level) return `Mở khóa ở Cấp ${A.level}.`;
  if (counselled(state)) return 'Năm nay đã có chuyên viên.';
  if (state.date.slice(5) >= A.day && state.date.slice(5) < '09-01') return 'Hồ sơ năm nay đã nộp xong.';
  return state.fund < A.counsel ? 'Quỹ trường không đủ.' : null;
}
export function hireCounsel(state: SchoolState): ActionResult {
  const problem = counselProblem(state);
  if (problem) return fail(state, problem);
  const paid = spend(state, 'su_kien', 'Tư vấn hồ sơ du học', A.counsel);
  return { state: { ...paid, summit: { ...paid.summit, counsel: academicStartYear(state.date) + 1 } }, ok: true, message: 'Chuyên viên tư vấn sẽ theo từng bộ hồ sơ tới tháng 5.' };
}
/** Ngày các trường đại học nước ngoài trả lời. */
export function abroadDay(state: SchoolState): Out {
  if (state.date.slice(5) !== A.day) return nothing(state);
  const friends = new Set(state.summit.partners.map((p) => getPartner(p.id)?.country)), year = Number(state.date.slice(0, 4));
  const won = abroadFiles(state).flatMap((f): AbroadEntry[] => {
    const { student: s } = f, chance = clamp((f.score - A.from) / A.wide, 0, 1) * A.chance * identityFactor(state, 'hoi_nhap', ID.abroad);
    if (f.lacks || hashId(s.id, 633) >= chance) return [];
    const open = ABROAD_SCHOOLS.filter((u) => u.from <= f.score), liked = open.filter((u) => friends.has(u.country)), list = liked.length > 0 && hashId(s.id, 634) < 0.6 ? liked : open.slice(-6), pick = list[Math.floor(hashId(s.id, 635) * list.length)];
    if (!pick) return [];
    const subject = SCORED_SUBJECTS[s.mastery.indexOf(Math.max(...s.mastery))] ?? 'toan', share = f.score >= 95 ? 100 : f.score >= 85 ? 70 : f.score >= 72 ? 50 : 30;
    return [{ id: s.id, name: s.fullName, year, country: pick.country, school: pick.school, share, reasons: f.reasons, subject }];
  });
  if (won.length === 0) return nothing(state);
  const at = new Map(won.map((w) => [w.id, w])), first = won[0]!;
  let next: SchoolState = {
    ...state, reputation: withReputation(state, Math.min(A.fameMax, won.reduce((n, w) => n + A.fame[0] + (w.share / 100) * A.fame[1], 0))), wordOfMouth: spreadWord(state.wordOfMouth, Math.min(A.wordMax, won.length * A.word)),
    students: state.students.map((s) => { const w = at.get(s.id); return w ? { ...s, notes: [{ date: state.date, text: `Nhận học bổng ${w.share}% của ${w.school}, ${w.country}.`, tone: 'tot' as const }, ...s.notes].slice(0, 40) } : s; }),
    summit: { ...state.summit, abroad: [...won, ...state.summit.abroad].slice(0, 400) },
  };
  next = postNotice(next, 'v5h_du_hoc', newRng(next, 636), { studentId: first.id }, { nuoc: first.country });
  return { state: next, feed: [{ icon: 'thi', text: won.length === 1 ? `${first.name} nhận học bổng ${first.share}% của ${first.school}, ${first.country}!` : `${won.length} em nhận học bổng du học!`, tone: 'tot' }] };
}
/** Ngày có kết quả đại học: em đỗ tốt nghiệp thì lên đường, em trượt thì suất học bổng bị hủy. */
export function settleAbroad(state: SchoolState): SchoolState {
  const year = Number(state.date.slice(0, 4)), mine = new Map(state.summit.abroad.filter((e) => e.year === year).map((e) => [e.id, e]));
  if (mine.size === 0) return state;
  const passed = new Set(state.alumni.filter((a) => a.graduationYear === year && a.passed).map((a) => a.studentId));
  return {
    ...state, summit: { ...state.summit, abroad: state.summit.abroad.filter((e) => e.year !== year || passed.has(e.id)) },
    alumni: state.alumni.map((a): Alumni => { const e = a.graduationYear === year && a.passed ? mine.get(a.studentId) : undefined; return e ? { ...a, universityAdmitted: true, grant: 'du_hoc', successful: a.successful || hashId(a.studentId, 637) < A.star, career: `Du học sinh tại ${e.country}` } : a; }),
  };
}
/** Đầu năm học: người đi du học bốn, năm năm trước bắt đầu góp sức cho trường cũ. */
function comeBack(state: SchoolState): Out {
  const year = Number(state.date.slice(0, 4)), gifts = new Map<string, number>();
  for (const e of state.summit.abroad) if (!e.back && year - e.year >= A.returnFrom && year - e.year <= A.returnTo && hashId(e.id + year, 638) < A.returnChance) gifts.set(e.id, Math.round(A.gift[0] + hashId(e.id, 639) * (A.gift[1] - A.gift[0])) * 1_000_000);
  if (gifts.size === 0) return nothing(state);
  const total = [...gifts.values()].reduce((n, g) => n + g, 0);
  return {
    state: {
      ...state, summit: { ...state.summit, abroad: state.summit.abroad.map((e) => (gifts.has(e.id) ? { ...e, back: year } : e)) }, alumniFund: { balance: state.alumniFund.balance + total, log: [{ on: state.date, amount: total, text: `${gifts.size} cựu du học sinh góp quỹ` }, ...state.alumniFund.log].slice(0, 40) },
      alumni: state.alumni.map((a) => { const g = gifts.get(a.studentId); return g ? { ...a, successful: true, donatedTotal: a.donatedTotal + g } : a; }),
    },
    feed: [{ icon: 'nguoi', text: `${gifts.size} cựu du học sinh góp ${formatVND(total)} vào Quỹ Học bổng và sẵn lòng về dạy đội tuyển.`, tone: 'tot' }],
  };
}

/** Việc mỗi sáng của mảng hợp tác quốc tế. */
export function worldMorning(state: SchoolState): Out {
  if (state.level < P.level) return nothing(state);
  const feed: FeedItem[] = [];
  let next = state;
  const run = (out: Out): void => { next = out.state; feed.push(...out.feed); };
  if (state.date.slice(5) === P.yearly) { run(partnerYear(next)); run(comeBack(next)); }
  run(exchangeHome(next)); run(campDays(next)); run(abroadDay(next));
  return { state: next, feed };
}
export const worldJoy = (state: SchoolState): number => state.summit.partners.length * P.joy + (exchangeNow(state) ? P.exchangeJoy : 0);
