import { GAME_CONFIG } from '../config/gameConfig';
import { ACADEMY_FOCUS, ACADEMY_NAME, ACADEMY_TRACKS, ACADEMY_WINGS, DREAM_LANDS, MENTOR_FIELDS, MENTOR_LANDS, MENTOR_NAMES } from '../data/academy';
import { FAMILIES_ELITE } from '../data/academyHouses';
import { ACADEMY_EVENTS } from '../data/eventsAcademy';
import { ABROAD_SCHOOLS } from '../data/partners';
import type { HairStyle } from '../data/looks';
import { houseOf } from './academyHouse';
import type { AbroadEntry, Academy, AcademyFocus, AcademyShift, AcademyWing, ActiveEvent, FamilyKind, FeedItem, ForeignMentor, Heir, HeirFile, MentorField, SchoolState } from '../types';
import { diffDays } from '../utils/date';
import { clamp, formatVND } from '../utils/format';
import { spend, type ActionResult } from './actions';
import { studentAppearance } from './appearance';
import { eventsThisWeek, enqueueEvent, postNotice } from './eventsEngine';
import { withReputation } from './fame';
import { hashId } from './hash';
import { createName } from './naming';
import { Rng, newRng } from './rng';

/** Học viện Tinh Hoa: từng em có hồ sơ riêng, tính lại vào sáng Thứ 2, đầu tháng và vài ngày cố định trong năm. */
const A = GAME_CONFIG.summit.academy;
type Out = { state: SchoolState; feed: FeedItem[] };
type With = Pick<SchoolState, 'summit'>;
const fail = (state: SchoolState, message: string): ActionResult => ({ state, ok: false, message });
const nothing = (state: SchoolState): Out => ({ state, feed: [] });
const million = (n: number): number => Math.round(n / 1_000_000) * 1_000_000;
const tenth = (n: number): number => Math.round(n * 10) / 10;
const edit = (state: SchoolState, patch: Partial<Academy>): SchoolState => (state.summit.academy ? { ...state, summit: { ...state.summit, academy: { ...state.summit.academy, ...patch } } } : state);

export const academyOf = (state: With): Academy | null => state.summit.academy;
export const gradeSeats = (a: Pick<Academy, 'streams'>): number => a.streams * A.klass;
/** Tên lớp trong Học viện: khối rồi thứ tự lớp. */
export const roomName = (grade: number, room: number): string => `${grade}TH${room + 1}`;
export const mentorFor = (a: Academy, field: MentorField): ForeignMentor | undefined => a.staff.find((m) => m.field === field);
const skillOf = (a: Academy, field: MentorField): number => (mentorFor(a, field)?.skill ?? A.mentor.unled) / 100;
export const mentorTitle = (m: Pick<ForeignMentor, 'sex' | 'name'>): string => `${m.sex === 'nam' ? 'Thầy' : 'Cô'} ${m.name}`;
const average = (list: readonly number[]): number => (list.length === 0 ? 0 : list.reduce((n, v) => n + v, 0) / list.length);
export const meanOf = (a: Academy, key: 'english' | 'academic' | 'portfolio' | 'conduct' | 'mood'): number => average(a.pupils.map((p) => p[key]));

// ---------------------------------------------------------------------------
// Mở cơ sở, xây thêm
// ---------------------------------------------------------------------------

export function academyProblem(state: SchoolState): string | null {
  if (state.summit.academy) return `${ACADEMY_NAME} đã mở cửa.`;
  if (state.level < A.level) return `Mở khóa ở Cấp ${A.level}.`;
  if (state.summit.partners.length < A.partners) return 'Cần ít nhất một Trường Kết nghĩa Quốc tế.';
  return state.fund < A.cost ? 'Quỹ trường không đủ.' : null;
}
/** Một em con nhà giàu; `ahead` là số năm đã học theo hướng du học. */
function makeHeir(state: SchoolState, rng: Rng, id: string, grade: Heir['grade'], used: Set<string>, hair: Map<HairStyle, number>, lift: number): Omit<Heir, 'room'> {
  const sex = rng.chance(0.5) ? 'nam' as const : 'nu' as const, kinds = (Object.keys(FAMILIES_ELITE) as FamilyKind[]).map((kind) => ({ kind, weight: FAMILIES_ELITE[kind].weight })), family = rng.weighted(kinds).kind, home = FAMILIES_ELITE[family], years = grade - 10;
  return {
    id, name: createName(rng, sex, used, state.place).fullName, sex, family, grade, look: studentAppearance(rng, sex, [], 'navy', hair),
    english: tenth(clamp(rng.range(...A.english.enter) + home.mark * 0.05 + lift * 0.5 + years * 0.5, 3.5, 8)), academic: Math.round(clamp(rng.range(...A.academic.enter) + home.mark + lift * 6 + years * 3, 30, 92)),
    portfolio: Math.round(rng.range(...A.portfolio.enter) + lift * 5 + years * 9), conduct: Math.round(clamp(rng.range(48, 82) + home.calm, 30, 95)), mood: Math.round(rng.range(55, 75)), dream: rng.pick(DREAM_LANDS), car: rng.int(0, 999),
  };
}
const seedFor = (state: SchoolState, salt: number): Rng => new Rng((state.seed ^ Number(state.date.replaceAll('-', '')) ^ (salt * 7_919)) >>> 0);
/** Lứa học sinh chuyển từ trường khác tới cho đủ `each` em mỗi khối ở lớp thứ `room`. */
function transfers(state: SchoolState, room: number, each: number): Heir[] {
  const rng = seedFor(state, 801 + room), used = new Set((state.summit.academy?.pupils ?? []).map((p) => p.name)), hair = new Map<HairStyle, number>();
  return ([10, 11, 12] as const).flatMap((grade) => Array.from({ length: each }, (_, i): Heir => ({ ...makeHeir(state, rng, `hv-${state.date}-${room}-${grade}-${i}`, grade, used, hair, 0), room })));
}
export function openAcademy(state: SchoolState): ActionResult {
  const problem = academyProblem(state);
  if (problem) return fail(state, problem);
  const paid = spend(state, 'xay_dung', `Xây ${ACADEMY_NAME}`, A.cost), year = Number(state.date.slice(0, 4));
  const academy: Academy = {
    openedOn: state.date, track: 'quoc_te', wings: Object.fromEntries(ACADEMY_WINGS.map((w) => [w.id, 1])) as Academy['wings'], streams: 1, pupils: [], files: [], staff: [], market: { month: '', list: [] }, fee: 'cao',
    focus: Object.fromEntries(ACADEMY_FOCUS.map((f) => [f.id, f.start])) as Academy['focus'], share: 0, uniform: { cut: 'hoang_gia', dye: 'do_ruou' }, order: 58, favour: 55, envy: 46, book: { month: '', fees: 0, cost: 0 }, reports: [], grads: [], storyOn: null, intake: state.date.slice(5) >= '06-01' ? year : year - 1,
  };
  const built = { ...paid, reputation: withReputation(paid, 0.6), summit: { ...paid.summit, academy } };
  const next = refreshMentors(edit(built, { pupils: transfers(built, 0, A.klass) }), true);
  return { state: postNotice(next, 'v5c_hoc_vien', newRng(next, 800)), ok: true, message: `${ACADEMY_NAME} mở cửa với ${A.klass * 3} em. Ba ban đang đợi người đứng đầu.` };
}
export function wingProblem(state: SchoolState, wing: AcademyWing): string | null {
  const a = academyOf(state), level = a?.wings[wing] ?? 1, cost = A.wing[level];
  if (!a) return 'Học viện chưa mở.';
  if (cost === undefined) return 'Đã ở bậc cao nhất.';
  return state.fund < cost ? 'Quỹ trường không đủ.' : null;
}
export const wingCost = (a: Academy, wing: AcademyWing): number | undefined => A.wing[a.wings[wing]];
export function upgradeWing(state: SchoolState, wing: AcademyWing): ActionResult {
  const a = academyOf(state), def = ACADEMY_WINGS.find((w) => w.id === wing), problem = wingProblem(state, wing);
  if (problem || !a || !def) return fail(state, problem ?? 'Không có khu này.');
  const level = a.wings[wing] + 1;
  return { state: edit(spend(state, 'nang_cap', `${def.name}, ${ACADEMY_NAME}`, A.wing[level - 1] ?? 0), { wings: { ...a.wings, [wing]: level } }), ok: true, message: `${def.name} lên bậc ${level}.` };
}
export function streamProblem(state: SchoolState): string | null {
  const a = academyOf(state);
  if (!a) return 'Học viện chưa mở.';
  if (a.streams >= 3) return 'Đã có ba lớp mỗi khối.';
  if (a.favour < 50) return 'Phụ huynh hài lòng cần từ 50.';
  return state.fund < A.stream ? 'Quỹ trường không đủ.' : null;
}
/** Xây thêm một tầng, mỗi khối thêm một lớp. */
export function addStream(state: SchoolState): ActionResult {
  const a = academyOf(state), problem = streamProblem(state);
  if (problem || !a) return fail(state, problem ?? '');
  const paid = spend(state, 'xay_dung', `Thêm một tầng, ${ACADEMY_NAME}`, A.stream), pupils = [...a.pupils, ...transfers(paid, a.streams, A.transfer)];
  return { state: edit(paid, { streams: (a.streams + 1) as Academy['streams'], pupils }), ok: true, message: `Tầng mới mở cửa, thêm ${A.transfer * 3} em chuyển tới.` };
}

// ---------------------------------------------------------------------------
// Chương trình, học phí, đồng phục
// ---------------------------------------------------------------------------

const summer = (date: string): boolean => ['06', '07', '08'].includes(date.slice(5, 7));
export function setTrack(state: SchoolState, track: Academy['track']): ActionResult {
  const a = academyOf(state), fresh = a !== null && diffDays(a.openedOn, state.date) <= 60;
  if (!a) return fail(state, 'Học viện chưa mở.');
  if (!fresh && !summer(state.date)) return fail(state, 'Chương trình chỉ đổi vào dịp nghỉ hè.');
  return { state: edit(state, { track }), ok: true, message: `Học viện dạy theo ${ACADEMY_TRACKS.find((t) => t.id === track)?.name ?? ''}.` };
}
/** Chuyển một phần thời lượng từ việc này sang việc khác; tổng luôn là mười. */
export function moveFocus(state: SchoolState, to: AcademyFocus, from: AcademyFocus): ActionResult {
  const a = academyOf(state);
  if (!a || to === from || a.focus[from] <= 0) return fail(state, 'Không còn thời lượng để chuyển.');
  return { state: edit(state, { focus: { ...a.focus, [to]: a.focus[to] + 1, [from]: a.focus[from] - 1 } }), ok: true, message: 'Thời lượng mới tính từ tuần sau.' };
}
export const setAcademyFee = (state: SchoolState, fee: Academy['fee']): ActionResult => ({ state: edit(state, { fee }), ok: true, message: 'Học phí mới tính từ tháng sau.' });
export const setShare = (state: SchoolState, share: Academy['share']): ActionResult => ({ state: edit(state, { share }), ok: true, message: share === 0 ? 'Học viện thôi góp vào Quỹ Học bổng.' : `Mỗi tháng góp ${share}% học phí vào Quỹ Học bổng của trường chính.` });
export const setAcademyUniform = (state: SchoolState, uniform: Academy['uniform']): ActionResult => ({ state: edit(state, { uniform }), ok: true, message: 'Đã đổi đồng phục Học viện.' });

// ---------------------------------------------------------------------------
// Thầy cô nước ngoài
// ---------------------------------------------------------------------------

/** Mỗi tháng có một đợt hồ sơ mới cho những ban còn trống. */
export function refreshMentors(state: SchoolState, force = false): SchoolState {
  const a = academyOf(state), month = state.date.slice(0, 7);
  if (!a || (!force && a.market.month === month)) return state;
  const rng = seedFor(state, 811 + a.staff.length), taken = new Set(a.staff.map((m) => m.name));
  const list = MENTOR_FIELDS.filter((f) => !mentorFor(a, f.id)).flatMap((f) => Array.from({ length: A.mentor.offers }, (_, i): ForeignMentor => {
    const sex = rng.chance(0.5) ? 'nam' as const : 'nu' as const, free = MENTOR_NAMES[sex].filter((n) => !taken.has(n)), name = rng.pick(free.length > 0 ? free : MENTOR_NAMES[sex]);
    taken.add(name);
    const skill = Math.round(A.mentor.skill[0] + rng.next() * (A.mentor.skill[1] - A.mentor.skill[0]) * clamp(0.6 + state.reputation / 250, 0.6, 1));
    return { id: `gn-${state.date}-${f.id}-${i}`, name, sex, country: rng.pick(MENTOR_LANDS), field: f.id, skill, salary: million(A.mentor.pay[0] + (skill - A.mentor.skill[0]) * A.mentor.pay[1] * rng.range(1, 1.7)), since: '' };
  }));
  return edit(state, { market: { month, list } });
}
export function hireMentor(state: SchoolState, id: string): ActionResult {
  const a = academyOf(state), m = a?.market.list.find((x) => x.id === id);
  if (!a || !m) return fail(state, 'Hồ sơ này không còn nữa.');
  if (mentorFor(a, m.field)) return fail(state, 'Ban này đã có người đứng đầu.');
  return { state: edit(state, { staff: [...a.staff, { ...m, since: state.date }], market: { ...a.market, list: a.market.list.filter((x) => x.field !== m.field) } }), ok: true, message: `${mentorTitle(m)} nhận việc từ hôm nay.` };
}
export function dismissMentor(state: SchoolState, id: string): ActionResult {
  const a = academyOf(state), m = a?.staff.find((x) => x.id === id);
  if (!a || !m) return fail(state, 'Người này không còn ở Học viện.');
  return { state: refreshMentors(edit(state, { staff: a.staff.filter((x) => x.id !== id) }), true), ok: true, message: `${mentorTitle(m)} thôi việc ở Học viện.` };
}

// ---------------------------------------------------------------------------
// Tuyển sinh
// ---------------------------------------------------------------------------

/** Điểm đầu vào để xếp hồ sơ, thang 100. */
export const fileScore = (f: Pick<Heir, 'english' | 'academic' | 'conduct'>): number => Math.round(clamp((f.english / 9) * 40 + f.academic * 0.4 + f.conduct * 0.2, 0, 100));
export const pickedFiles = (a: Academy): number => a.files.filter((f) => f.pick === 'nhan').length;
export function pickFile(state: SchoolState, id: string, pick: HeirFile['pick']): ActionResult {
  const a = academyOf(state), file = a?.files.find((f) => f.id === id);
  if (!a || !file) return fail(state, 'Hồ sơ này không còn nữa.');
  if (pick === 'nhan' && file.pick !== 'nhan' && pickedFiles(a) >= gradeSeats(a)) return fail(state, `Khối 10 chỉ có ${gradeSeats(a)} chỗ.`);
  return { state: edit(state, { files: a.files.map((f) => (f.id === id ? { ...f, pick } : f)) }), ok: true, message: pick === 'nhan' ? `Nhận ${file.name}.` : pick === 'tu_choi' ? `Đã trả hồ sơ của ${file.name}.` : 'Để lại xem sau.' };
}
function openFiles(state: SchoolState): Out {
  const a = academyOf(state);
  if (!a) return nothing(state);
  const rng = seedFor(state, 821), used = new Set(a.pupils.map((p) => p.name)), hair = new Map<HairStyle, number>(), lift = clamp((a.favour - 50) / 50 + (state.reputation - 70) / 60, -0.6, 1);
  const count = Math.round(clamp((A.files.base + a.favour / A.files.favour + state.reputation / A.files.fame + a.streams * A.files.stream - A.klass * 0.5) * A.fee[a.fee][1], 6, 48));
  const files = Array.from({ length: count }, (_, i): HeirFile => {
    const h = makeHeir(state, rng, `hv-${state.date}-${i}`, 10, used, hair, lift), weak = fileScore(h) < 58;
    return { ...h, gift: weak && rng.chance(A.gift.chance * 1.6) ? million(rng.range(...A.gift.size) / 10) * 10 : 0, pick: 'cho' };
  }).sort((x, y) => fileScore(y) - fileScore(x));
  return { state: edit(state, { files }), feed: [{ icon: 'nguoi', text: `${ACADEMY_NAME} nhận ${files.length} hồ sơ vào Khối 10, chờ bạn xem tới 31/08.`, tone: 'tot' }] };
}
/** 01/09: Khối 12 cũ đã ra trường, các em lên lớp, khóa mới vào. Hồ sơ chưa xem thì lấy theo điểm đầu vào. */
function enrol(state: SchoolState): Out {
  const a = academyOf(state), year = Number(state.date.slice(0, 4));
  if (!a || a.intake === year) return nothing(state);
  const seats = gradeSeats(a), yes = a.files.filter((f) => f.pick === 'nhan'), rest = a.files.filter((f) => f.pick === 'cho' && f.gift === 0), taken = [...yes, ...rest].slice(0, seats);
  const up = a.pupils.filter((p) => p.grade < 12).map((p): Heir => ({ ...p, grade: (p.grade + 1) as Heir['grade'] }));
  const fresh = taken.map(({ gift: _g, pick: _p, ...h }, i): Heir => ({ ...h, grade: 10, room: i % a.streams })), gifts = taken.reduce((n, f) => n + f.gift, 0), paidIn = taken.filter((f) => f.gift > 0).length;
  const next = edit(gifts > 0 ? spend(state, 'tai_tro', `Phụ huynh ${ACADEMY_NAME} tài trợ`, -gifts) : state, { pupils: [...up, ...fresh], files: [], intake: year, order: clamp(a.order - paidIn * A.gift.order, 0, 100), envy: clamp(a.envy + paidIn * A.gift.envy, 0, 100) });
  return { state: next, feed: [{ icon: 'lop', text: `${ACADEMY_NAME} khai giảng với ${up.length + fresh.length} em${gifts > 0 ? `, nhận ${formatVND(gifts)} tài trợ` : ''}.`, tone: 'tot' }] };
}

// ---------------------------------------------------------------------------
// Từng tuần, từng tháng
// ---------------------------------------------------------------------------

export function academyBudget(state: SchoolState): { fees: number; cost: number; give: number } {
  const a = academyOf(state);
  if (!a) return { fees: 0, cost: 0, give: 0 };
  const fees = a.pupils.length * A.fee[a.fee][0], wings = ACADEMY_WINGS.reduce((n, w) => n + a.wings[w.id], 0) * A.keep;
  return { fees, cost: million(A.base + a.streams * A.room + wings + a.pupils.length * A.head + a.staff.reduce((n, m) => n + m.salary, 0)), give: million((fees * a.share) / 100) };
}
function academyMonth(state: SchoolState): Out {
  const a = academyOf(state);
  if (!a) return nothing(state);
  const month = Number(state.date.slice(5, 7)), on = (GAME_CONFIG.tuitionMonths as readonly number[]).includes(month), b = academyBudget(state), fees = on ? b.fees : 0, give = on ? b.give : 0, cost = on ? b.cost : million((b.cost - a.pupils.length * A.head) * A.summer);
  let next = on ? spend(state, 'hoc_phi', `Học phí ${ACADEMY_NAME} tháng ${month}`, -fees) : state;
  next = spend(next, 'bao_tri', `Chi phí ${ACADEMY_NAME} tháng ${month}`, cost);
  if (give > 0) { next = spend(next, 'su_kien', `${ACADEMY_NAME} góp Quỹ Học bổng`, give); next = { ...next, alumniFund: { balance: next.alumniFund.balance + give, log: [{ on: state.date, amount: give, text: `${ACADEMY_NAME} góp ${a.share}% học phí` }, ...next.alumniFund.log].slice(0, 40) } }; }
  next = refreshMentors(edit(next, { book: { month: state.date.slice(0, 7), fees, cost: cost + give } }));
  const gain = fees - cost - give;
  return { state: next, feed: [{ icon: 'tien', text: `${ACADEMY_NAME} tháng ${month}: ${gain >= 0 ? '+' : '−'}${formatVND(Math.abs(gain))}`, tone: gain >= 0 ? 'tot' : 'xau' }] };
}
/** Phụ huynh không hài lòng thì rút dần hồ sơ; em nào quá chán cũng xin chuyển trường. */
function quitters(state: SchoolState): Out {
  const a = academyOf(state), month = Number(state.date.slice(5, 7));
  if (!a || month === 7 || month === 8) return nothing(state);
  const rate = Math.max(0, A.quit.below - a.favour) * A.quit.rate, gone = a.pupils.filter((p) => p.mood < A.quit.sad || hashId(p.id + state.date, 826) < rate);
  if (gone.length === 0) return nothing(state);
  const ids = new Set(gone.map((p) => p.id));
  return { state: edit(state, { pupils: a.pupils.filter((p) => !ids.has(p.id)) }), feed: [{ icon: 'nguoi', text: gone.length === 1 ? `Nhà ${gone[0]!.name}, chủ ${houseOf(gone[0]!).firm}, rút hồ sơ khỏi ${ACADEMY_NAME}.` : `${gone.length} gia đình rút hồ sơ khỏi ${ACADEMY_NAME}.`, tone: 'xau' }] };
}
/** Những mức mà Kỷ cương, Phụ huynh và So bì dần hướng tới. */
export function academyTargets(a: Academy): { order: number; favour: number; envy: number; mood: number } {
  const wings = average(ACADEMY_WINGS.map((w) => a.wings[w.id])), strain = Math.max(0, a.focus.ngoai_ngu + a.focus.hoc_thuat - 6) * 4;
  return {
    order: clamp(A.order.base + a.focus.nep_song * A.order.focus + (meanOf(a, 'conduct') - 60) * A.order.conduct + a.staff.length * 2, 5, 98),
    favour: clamp(A.favour.base + wings * A.favour.wing + (meanOf(a, 'english') - 5) * A.favour.english + (a.fee === 'rat_cao' ? -6 : a.fee === 'vua' ? 4 : 0) + a.staff.length * 2, 5, 98),
    envy: clamp(A.envy.base + a.pupils.length * A.envy.head + A.envy.fee[a.fee] - a.share * A.envy.share - (a.order - 55) * A.envy.order, 0, 100),
    mood: clamp(44 + a.wings.phong_tiec * 3 + a.wings.san_vuon * 2.4 + a.wings.ho_boi * 2 + a.wings.hoa_nhac * 1.6 - strain, 15, 96),
  };
}
/** Mỗi em nhích lên sau một tuần học. */
export function weekGain(a: Academy, p: Heir): { english: number; academic: number; portfolio: number } {
  const time = (f: AcademyFocus): number => 0.4 + a.focus[f] * 0.22, zeal = 0.55 + (p.mood / 100) * 0.5 + (p.conduct - 60) / 400, w = a.wings;
  return {
    english: (A.english.base + skillOf(a, 'ngon_ngu') * A.english.skill + (w.ngon_ngu + w.thu_vien * 0.3) * A.english.wing) * time('ngoai_ngu') * zeal * clamp((A.english.top - p.english) / 3.4, 0, 1.2),
    academic: (skillOf(a, 'hoc_thuat') * A.academic.skill + w.lop * A.academic.lop + w.thu_vien * A.academic.lib) * time('hoc_thuat') * zeal * clamp((100 - p.academic) / 45, 0, 1.2) - 0.16,
    portfolio: (skillOf(a, 'ho_so') * A.portfolio.skill + w.tu_van * A.portfolio.counsel + w.hoa_nhac * A.portfolio.music + w.ho_boi * A.portfolio.pool) * time('ho_so') * zeal * clamp((100 - p.portfolio) / 60, 0, 1.2),
  };
}
function academyWeek(state: SchoolState): SchoolState {
  const a = academyOf(state);
  if (!a || a.pupils.length === 0) return state;
  const t = academyTargets(a), near = (v: number, to: number): number => v + (to - v) * A.drift;
  const pupils = a.pupils.map((p): Heir => { const g = weekGain(a, p), jitter = (hashId(p.id + state.date, 822) - 0.5) * 2; return { ...p, english: clamp(p.english + g.english, 0, 9), academic: clamp(p.academic + g.academic, 0, 100), portfolio: clamp(p.portfolio + g.portfolio, 0, 100), conduct: clamp(p.conduct + (a.order - 56) * 0.02 + a.focus.nep_song * 0.06 - 0.1 + jitter * 0.4, 5, 100), mood: clamp(near(p.mood, t.mood) + jitter * 2, 0, 100) }; });
  return edit(state, { pupils, order: near(a.order, t.order), favour: near(a.favour, t.favour), envy: near(a.envy, t.envy) });
}
/** Học sinh trường chính nhìn sang: so bì nhiều thì kém vui, góp nhiều cho trường chính thì được quý. */
export const academyJoy = (state: With): number => { const a = academyOf(state); return a ? clamp((A.joy.from - a.envy) / A.joy.wide, -A.joy.max, A.joy.max * 0.4) : 0; };

/** Sáng Thứ 2 trong năm học, thỉnh thoảng có một chuyện cần Hiệu trưởng. */
export function academyStory(state: SchoolState): SchoolState {
  const a = academyOf(state), rng = newRng(state, 823);
  if (!a || a.pupils.length === 0 || state.eventQueue.length > 0 || eventsThisWeek(state) >= GAME_CONFIG.events.perWeek || (a.storyOn && diffDays(a.storyOn, state.date) < A.story.gap) || !rng.chance(A.story.chance)) return state;
  const open = ACADEMY_EVENTS.filter((e) => (state.eventCooldowns[e.id] ?? '') <= state.date && (e.id !== 'hv_mentor_doi_di' || a.staff.length > 0));
  return open.length === 0 ? state : tellStory(state, rng.pick(open).id, rng);
}
/** Chọn em hợp vai rồi đưa chuyện vào hàng chờ. */
export function tellStory(state: SchoolState, eventId: string, rng: Rng): SchoolState {
  const a = academyOf(state);
  if (!a || a.pupils.length === 0) return state;
  const by = (key: 'conduct' | 'academic' | 'mood' | 'portfolio', high = false): Heir[] => [...a.pupils].sort((x, y) => (high ? y[key] - x[key] : x[key] - y[key])).slice(0, 6), senior = a.pupils.filter((p) => p.grade === 12);
  const cast: Record<string, readonly Heir[]> = { hv_doi_nang_diem: by('academic'), hv_bat_nat: by('conduct'), hv_tu_lai_xe: by('conduct'), hv_ap_luc: by('mood'), hv_da_tiec: by('portfolio', true), hv_so_bi: by('conduct', true), hv_thue_viet_luan: senior.length > 0 ? senior : a.pupils };
  const em = rng.pick(cast[eventId] ?? a.pupils), mentor = a.staff.length > 0 ? rng.pick(a.staff) : null;
  const active: ActiveEvent = { eventId, studentIds: [], teacherIds: [], vars: { em: em.name, em_id: em.id, lop_hv: roomName(em.grade, em.room), nuoc: em.dream, nha: houseOf(em).firm, ...(mentor ? { co_van: mentorTitle(mentor), co_van_id: mentor.id } : {}) } };
  return edit(enqueueEvent(state, active), { storyOn: state.date });
}
/** Hệ quả của một lựa chọn lên Học viện và lên em trong cuộc. */
export function shiftAcademy(state: SchoolState, s: AcademyShift, active: ActiveEvent): SchoolState {
  const a = academyOf(state), who = active.vars?.em_id, gone = active.vars?.co_van_id;
  if (!a) return state;
  const add = (v: number, by = 0, top = 100): number => clamp(v + by, 0, top);
  const pupils = a.pupils.map((p): Heir => { const own = p.id === who ? s.em ?? {} : {}; return { ...p, mood: add(p.mood, (s.mood ?? 0) + (own.mood ?? 0)), conduct: add(p.conduct, own.conduct), academic: add(p.academic, own.academic), portfolio: add(p.portfolio, own.portfolio), english: add(p.english, own.english, 9) }; });
  const next = edit(state, { pupils, order: add(a.order, s.order), favour: add(a.favour, s.favour), envy: add(a.envy, s.envy), staff: s.mentorLeaves ? a.staff.filter((m) => m.id !== gone) : a.staff });
  return s.mentorLeaves ? refreshMentors(next, true) : next;
}

// ---------------------------------------------------------------------------
// Thư trả lời từ các trường đại học nước ngoài
// ---------------------------------------------------------------------------

/** Sức mạnh hồ sơ du học của một em, thang 100. */
export function dreamScore(a: Academy, p: Heir): number {
  const R = A.result, likes = ACADEMY_TRACKS.find((t) => t.id === a.track)?.likes ?? [];
  return Math.round(clamp(clamp((p.english - 4.5) / 4, 0, 1) * R.english + p.academic * R.academic + p.portfolio * R.portfolio + p.conduct * R.conduct + (likes.includes(p.dream) ? R.track : 0), 0, 100));
}
export type DreamLevel = 'top' | 'kha' | 'vua' | 'chua';
export const dreamLevel = (score: number, english: number): DreamLevel => (english < A.english.need || score < ABROAD_SCHOOLS[0]!.from ? 'chua' : score >= 74 ? 'top' : score >= 62 ? 'kha' : 'vua');
export const DREAM_TEXT: Readonly<Record<DreamLevel, string>> = { top: 'Trường hàng đầu', kha: 'Trường tốt', vua: 'Trường vừa sức', chua: 'Chưa đủ hồ sơ' };
function results(state: SchoolState): Out {
  const a = academyOf(state), year = Number(state.date.slice(0, 4)), R = A.result;
  const senior = a?.pupils.filter((p) => p.grade === 12) ?? [];
  if (!a || senior.length === 0 || a.reports.some((r) => r.year === year)) return nothing(state);
  let top = 0, good = 0, home = 0;
  const went = senior.flatMap((p): AbroadEntry[] => {
    const score = dreamScore(a, p) + (hashId(p.id + year, 824) - 0.5) * R.noise * 2, open = p.english < A.english.need ? [] : ABROAD_SCHOOLS.filter((s) => s.from <= score);
    if (open.length === 0) { home += 1; return []; }
    const wish = open.filter((s) => s.country === p.dream), best = [...(wish.length > 0 ? wish : open)].sort((x, y) => y.from - x.from)[0]!;
    if (best.from >= 74) top += 1; else if (best.from >= 62) good += 1;
    const grant = score >= 86 ? 50 : score >= 79 ? 25 : 0;
    return [{ id: p.id, name: p.name, year, country: best.country, school: best.school, share: grant, reasons: [`Ngoại ngữ ${p.english.toFixed(1).replace('.', ',')}`, `Hồ sơ ${Math.round(p.portfolio)}`] }];
  }).sort((x, y) => y.share - x.share);
  const rate = went.length / senior.length, best = (top + good * 0.5) / senior.length, thanks = best >= 0.45 ? million(R.thanks[0] + (best - 0.45) * (R.thanks[1] - R.thanks[0]) * 1.8) : 0;
  const fame = best * R.fame - Math.max(0, home / senior.length - 0.35) * R.shame * 2, paid = thanks > 0 ? spend(state, 'tai_tro', `Phụ huynh Khối 12 ${ACADEMY_NAME} cảm ơn`, -thanks) : state;
  const next = edit({ ...paid, reputation: fame >= 0 ? withReputation(paid, fame) : clamp(paid.reputation + fame, 0, 100) }, { reports: [{ year, total: senior.length, top, good, home }, ...a.reports].slice(0, 20), grads: [...went, ...a.grads].slice(0, 240), favour: clamp(a.favour + (best - 0.35) * 26 - (home / senior.length) * 12, 0, 100) });
  const first = went[0];
  return { state: first ? postNotice(next, 'v5h_hoc_vien', newRng(next, 825), {}, { so: String(went.length), nuoc: first.country }) : next, feed: [{ icon: 'thi', text: `${ACADEMY_NAME}: ${went.length}/${senior.length} em Khối 12 nhận được thư mời du học${top > 0 ? `, ${top} em vào trường hàng đầu` : ''}${home > 0 ? `, ${home} em ở lại học trong nước` : ''}.`, tone: rate >= 0.6 ? 'tot' : rate >= 0.35 ? 'trung_tinh' : 'xau' }] };
}
/** Bế giảng: Khối 12 rời Học viện. */
function farewell(state: SchoolState): SchoolState { const a = academyOf(state); return a ? edit(state, { pupils: a.pupils.filter((p) => p.grade < 12) }) : state; }

/** Việc mỗi sáng của Học viện; `studying` là hôm nay trong năm học và không phải ngày nghỉ. */
export function academyMorning(state: SchoolState, studying: boolean, monday: boolean): Out {
  if (!academyOf(state)) return nothing(state);
  const feed: FeedItem[] = [], day = state.date.slice(5);
  let next = state;
  const run = (out: Out): void => { next = out.state; feed.push(...out.feed); };
  if (day === A.files.enrol) run(enrol(next));
  if (day === A.files.open) run(openFiles(next));
  if (day === A.result.day) run(results(next));
  if (day === '05-31') next = farewell(next);
  if (day.endsWith('-01')) { run(academyMonth(next)); run(quitters(next)); }
  if (monday && studying) next = academyStory(academyWeek(next));
  return { state: next, feed };
}
