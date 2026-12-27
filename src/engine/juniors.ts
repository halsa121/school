import { GAME_CONFIG } from '../config/gameConfig';
import { academicStartYear } from '../data/calendarVN';
import { STAGES, stageOfGrade } from '../data/juniors';
import { SCORED_SUBJECTS, scoredIndex } from '../data/subjects';
import type { FeedItem, JuniorBlock, JuniorGrade, JuniorRoute, JuniorStage, JuniorStar, JuniorTeacher, Juniors, SchoolState, Student } from '../types';
import { diffDays } from '../utils/date';
import { clamp, formatVND } from '../utils/format';
import { spend, type ActionResult } from './actions';
import { postNotice } from './eventsEngine';
import { withReputation } from './fame';
import { hashId } from './hash';
import { hasIdentity } from './identity';
import { bestRoom } from './learning';
import { createName } from './naming';
import { wardsOf } from './place';
import { expectedSalary } from './recruitment';
import { Rng, newRng } from './rng';

/** Bậc THCS và Tiểu học: mỗi khối một dòng số liệu, không mô phỏng từng em. */
const J = GAME_CONFIG.summit.juniors;
type Out = { state: SchoolState; feed: FeedItem[] };
type With = Pick<SchoolState, 'summit'>;
const fail = (state: SchoolState, message: string): ActionResult => ({ state, ok: false, message });
const edit = (state: SchoolState, patch: Partial<Juniors>): SchoolState => ({ ...state, summit: { ...state.summit, juniors: { ...state.summit.juniors, ...patch } } });
const round = (n: number): number => Math.round(n / 1000) * 1000;

export const juniorsOf = (state: With): Juniors => state.summit.juniors;
export const stageOpen = (state: With, stage: JuniorStage): boolean => state.summit.juniors.opened[stage] !== undefined;
export const anyStage = (state: With): boolean => stageOpen(state, 'thcs') || stageOpen(state, 'tieu_hoc');
export const pupilCount = (state: With, stage?: JuniorStage): number => juniorsOf(state).blocks.reduce((n, b) => n + (stage && stageOfGrade(b.grade) !== stage ? 0 : b.pupils), 0);
export const leadOf = (state: With, grade: JuniorGrade): JuniorTeacher | undefined => juniorsOf(state).teachers.find((t) => t.grade === grade);
/** Chỗ học của mỗi khối: dãy riêng ở trường chính, hoặc chia đều phòng học ở Phân hiệu. */
export function seatsPerGrade(state: With): number {
  const { site, blocks } = juniorsOf(state), branch = state.summit.branch;
  return site === 'phan_hieu' && branch ? Math.round(clamp((branch.halls * J.seats.hall) / Math.max(1, blocks.length), J.seats.min, J.seats.max)) : J.seats.main;
}
/** Phần chỗ học được lấp đầy khi tuyển khối đầu bậc: danh tiếng, chất lượng, học phí và bản sắc trường. */
export function demandOf(state: SchoolState): number {
  const j = juniorsOf(state), quality = j.blocks.length > 0 ? j.blocks.reduce((n, b) => n + b.quality, 0) / j.blocks.length : 60;
  return clamp(J.demand.base + state.reputation / J.demand.fame + state.wordOfMouth / J.demand.word + (quality - 60) / J.demand.quality + J.fee[j.fee][1] + (hasIdentity(state, 'toan_dien') ? GAME_CONFIG.summit.identity.juniors : 0), 0.2, 1);
}

// ---------------------------------------------------------------------------
// Bán trú trưa và mở bậc học
// ---------------------------------------------------------------------------

/** Bếp có đủ chuẩn nấu bán trú không: căn tin ở trường chính, nhà ăn ở Phân hiệu. */
export function kitchenProblem(state: SchoolState): string | null {
  const { site } = juniorsOf(state);
  if (site === 'phan_hieu' && state.summit.branch) return state.summit.branch.wings.nha_an >= J.lunch.need.wing ? null : `Nhà ăn Phân hiệu cần từ bậc ${J.lunch.need.wing}.`;
  return bestRoom(state, 'can_tin') >= J.lunch.need.can_tin ? null : `Căn tin cần từ bậc ${J.lunch.need.can_tin}.`;
}
/** Bán trú đạt chuẩn: đang mở, có kiểm mẫu thức ăn và bếp đủ bậc. */
export const lunchFit = (state: SchoolState): boolean => juniorsOf(state).lunch.on && juniorsOf(state).lunch.checks > 0 && kitchenProblem(state) === null;
export function stageProblem(state: SchoolState, stage: JuniorStage): string | null {
  if (state.level < J.level[stage]) return `Mở khóa ở Cấp ${J.level[stage]}.`;
  if (stageOpen(state, stage)) return 'Bậc học này đã mở.';
  if (stage === 'tieu_hoc' && !stageOpen(state, 'thcs')) return 'Cần mở bậc THCS trước.';
  if (stage === 'tieu_hoc' && !lunchFit(state)) return 'Cần bán trú trưa đạt chuẩn trước.';
  return state.fund < J.cost[stage] ? 'Quỹ trường không đủ.' : null;
}
/** Học sinh tiêu biểu của một khóa; tên theo các em suốt những năm ở trường. */
function starsFor(state: SchoolState, grade: JuniorGrade, salt: number): JuniorStar[] {
  const rng = new Rng((state.seed ^ (academicStartYear(state.date) * 313 + grade * 7919 + salt)) >>> 0), used = new Set<string>();
  return Array.from({ length: J.stars }, (_, i): JuniorStar => {
    const sex = rng.chance(0.5) ? 'nam' as const : 'nu' as const;
    return { name: createName(rng, sex, used, state.place).fullName, sex, subject: i < 2 && grade >= 4 ? rng.pick(SCORED_SUBJECTS) : null, average: Math.round((8.6 + rng.next() * 1.1) * 10) / 10 };
  });
}
export function openStage(state: SchoolState, stage: JuniorStage): ActionResult {
  const problem = stageProblem(state, stage), def = STAGES.find((d) => d.id === stage);
  if (problem || !def) return fail(state, problem ?? 'Không có bậc học này.');
  const paid = spend(state, 'xay_dung', `Mở ${def.full}`, J.cost[stage]), pupils = Math.round(seatsPerGrade(state) * demandOf(state) * J.first);
  const fresh = def.grades.map((grade): JuniorBlock => ({ grade, pupils: Math.max(12, pupils - (grade % 3) * 2), order: 60, quality: 60, stars: starsFor(state, grade, 1) }));
  const next = refreshJuniorMarket(edit(paid, { opened: { ...juniorsOf(state).opened, [stage]: state.date }, blocks: [...juniorsOf(state).blocks, ...fresh].sort((a, b) => a.grade - b.grade) }), true);
  return { state: postNotice(next, 'v5l_lien_cap', newRng(next, 612), {}, { bac: def.name }), ok: true, message: `${def.full} khai giảng với ${fresh.reduce((n, b) => n + b.pupils, 0)} em. Mỗi khối cần một người phụ trách.` };
}
export function setSite(state: SchoolState, site: Juniors['site']): ActionResult {
  const branch = state.summit.branch;
  if (site === juniorsOf(state).site) return fail(state, 'Các em đang học ở đây.');
  if (site === 'chinh') return { state: edit(state, { site }), ok: true, message: 'Các em về dãy riêng ở trường chính, ra chơi và ăn trưa lệch giờ khối THPT.' };
  return branch?.aim === 'lien_cap' ? { state: edit(state, { site }), ok: true, message: 'Các em chuyển hẳn sang Phân hiệu.' } : fail(state, 'Cần đặt Phân hiệu thành cơ sở dành cho THCS, Tiểu học trước.');
}
export const setFee = (state: SchoolState, fee: Juniors['fee']): ActionResult => ({ state: edit(state, { fee }), ok: true, message: 'Mức học phí mới tính từ tháng sau.' });
export function setJuniorUniform(state: SchoolState, stage: JuniorStage, look: number): ActionResult {
  const month = state.date.slice(5, 7), fresh = juniorsOf(state).opened[stage] !== undefined && diffDays(juniorsOf(state).opened[stage] ?? state.date, state.date) <= 60;
  if (!fresh && !['06', '07', '08'].includes(month)) return fail(state, 'Đồng phục chỉ đổi vào dịp nghỉ hè.');
  return { state: edit(state, { uniform: { ...juniorsOf(state).uniform, [stage]: look } }), ok: true, message: 'Đã chọn đồng phục cho bậc học này.' };
}

// ---------------------------------------------------------------------------
// Giáo viên phụ trách khối
// ---------------------------------------------------------------------------

/** Hồ sơ xin phụ trách khối, mỗi tháng một đợt mới. */
export function refreshJuniorMarket(state: SchoolState, force = false): SchoolState {
  const month = state.date.slice(0, 7), j = juniorsOf(state);
  if (!anyStage(state) || (!force && j.market.month === month)) return state;
  const empty = j.blocks.map((b) => b.grade).filter((g) => !leadOf(state, g)), rng = new Rng((state.seed + Number(month.replace('-', '')) * 71 + j.blocks.length) >>> 0), used = new Set<string>();
  const list = empty.flatMap((grade) => Array.from({ length: J.offers }, (_, i): JuniorTeacher => {
    const sex = rng.chance(grade <= 5 ? 0.2 : 0.4) ? 'nam' as const : 'nu' as const, skill = Math.round(J.leadSkill[0] + rng.next() * (J.leadSkill[1] - J.leadSkill[0]) * Math.min(1, 0.55 + state.reputation / 200));
    return { id: `pk-${month}-${grade}-${i}`, name: createName(rng, sex, used, state.place, true).fullName, sex, skill, salary: Math.round((expectedSalary(skill) * J.leadPay) / 100_000) * 100_000, grade, since: '' };
  }));
  return edit(state, { market: { month, list } });
}
export function hireLead(state: SchoolState, id: string): ActionResult {
  const j = juniorsOf(state), person = j.market.list.find((t) => t.id === id);
  if (!person) return fail(state, 'Hồ sơ này không còn nữa.');
  if (leadOf(state, person.grade)) return fail(state, `Khối ${person.grade} đã có người phụ trách.`);
  return { state: edit(state, { teachers: [...j.teachers, { ...person, since: state.date }], market: { ...j.market, list: j.market.list.filter((t) => t.grade !== person.grade) } }), ok: true, message: `${person.name} phụ trách Khối ${person.grade}.` };
}
export function dismissLead(state: SchoolState, grade: JuniorGrade): ActionResult {
  const person = leadOf(state, grade);
  if (!person) return fail(state, 'Khối này chưa có người phụ trách.');
  return { state: refreshJuniorMarket(edit(state, { teachers: juniorsOf(state).teachers.filter((t) => t !== person) }), true), ok: true, message: `${person.name} thôi phụ trách Khối ${grade}.` };
}

// ---------------------------------------------------------------------------
// Bán trú trưa, xe đưa đón theo tuyến
// ---------------------------------------------------------------------------

export function setLunch(state: SchoolState, patch: Partial<Juniors['lunch']>): ActionResult {
  const now = juniorsOf(state).lunch, lunch = { ...now, ...patch }, problem = lunch.on && !now.on ? kitchenProblem(state) : null;
  if (!anyStage(state)) return fail(state, 'Cần mở bậc THCS trước.');
  if (problem) return fail(state, problem);
  if (stageOpen(state, 'tieu_hoc') && (!lunch.on || lunch.checks === 0)) return fail(state, 'Bậc Tiểu học bắt buộc có bán trú và kiểm mẫu thức ăn.');
  const next = edit(state, { lunch });
  return { state: lunch.on && !now.on ? postNotice(next, 'v5c_ban_tru', newRng(next, 613)) : next, ok: true, message: !lunch.on ? 'Đã dừng bán trú trưa.' : now.on ? 'Đã đổi nề nếp bếp ăn.' : 'Bán trú trưa mở từ hôm nay.' };
}
/** Những phường, xã gần trường chưa có tuyến xe. */
export function routeChoices(state: SchoolState): string[] {
  const taken = new Set(juniorsOf(state).routes.map((r) => r.name)), all = wardsOf(state.place.provinceId), at = Math.max(0, state.place.ward);
  return [...all.slice(at), ...all.slice(0, at)].map((w) => w.name).filter((n) => !taken.has(n)).slice(0, 5);
}
export function addRoute(state: SchoolState, name: string, seats: JuniorRoute['seats']): ActionResult {
  const { routes } = juniorsOf(state), cost = J.route.seats[seats][0];
  if (!anyStage(state)) return fail(state, 'Cần mở bậc THCS trước.');
  if (routes.length >= J.route.max) return fail(state, `Mỗi trường tối đa ${J.route.max} tuyến.`);
  if (routes.some((r) => r.name === name)) return fail(state, 'Đã có tuyến này.');
  if (state.fund < cost) return fail(state, 'Quỹ trường không đủ.');
  const id = `tuyen-${1 + routes.reduce((n, r) => Math.max(n, Number(r.id.slice(6)) || 0), 0)}`;
  return { state: edit(spend(state, 'nang_cap', `Mở tuyến xe ${name}`, cost), { routes: [...routes, { id, name, seats, minder: true }] }), ok: true, message: `Tuyến ${name} chạy từ hôm nay, có người trông xe.` };
}
export const dropRoute = (state: SchoolState, id: string): ActionResult => ({ state: edit(state, { routes: juniorsOf(state).routes.filter((r) => r.id !== id) }), ok: true, message: 'Đã dừng tuyến xe.' });
export const setMinder = (state: SchoolState, id: string, minder: boolean): ActionResult => ({ state: edit(state, { routes: juniorsOf(state).routes.map((r) => (r.id === id ? { ...r, minder } : r)) }), ok: true, message: minder ? 'Xe có người trông các em.' : 'Xe chỉ còn bác tài.' });
export const routeRiders = (state: With, r: JuniorRoute): number => Math.min(Math.round(r.seats * J.route.runs * J.route.fill), Math.floor(pupilCount(state) / Math.max(1, juniorsOf(state).routes.length)));

/** Thu và chi mỗi tháng học của cả hệ. */
export function juniorBudget(state: SchoolState): { fees: number; service: number; cost: number; salaries: number } {
  const j = juniorsOf(state), M = J.lunch.meal[j.lunch.meal], pupils = pupilCount(state);
  const fees = j.blocks.reduce((n, b) => n + b.pupils * J.fee[j.fee][0] * (b.grade <= 5 ? J.small : 1), 0), eaters = j.lunch.on ? pupils : 0;
  const riders = j.routes.reduce((n, r) => n + routeRiders(state, r), 0);
  return { fees: round(fees), service: round(eaters * J.lunch.fee + riders * J.route.fee), salaries: j.teachers.reduce((n, t) => n + t.salary, 0) + j.blocks.length * J.wing, cost: round(pupils * J.perPupil + eaters * M[0] + (j.lunch.on ? J.lunch.checks[j.lunch.checks] : 0) + j.routes.reduce((n, r) => n + J.route.seats[r.seats][1] + (r.minder ? J.route.minder : 0), 0)) };
}
/** Ngày đầu tháng: thu học phí, dịch vụ; trả lương, tiền ăn, tiền xe. Nghỉ hè chỉ còn lương và giữ dãy phòng. */
export function juniorMonth(state: SchoolState): Out {
  if (!anyStage(state)) return { state, feed: [] };
  const month = Number(state.date.slice(5, 7)), studying = (GAME_CONFIG.tuitionMonths as readonly number[]).includes(month), b = juniorBudget(state), cost = b.salaries + (studying ? b.cost : 0);
  let next = studying ? spend(state, 'hoc_phi', `Học phí THCS, Tiểu học tháng ${month}`, -b.fees) : state;
  if (studying && b.service > 0) next = spend(next, 'hoc_phi', `Bán trú trưa, xe đưa đón tháng ${month}`, -b.service);
  next = spend(next, 'bao_tri', `Chi phí THCS, Tiểu học tháng ${month}`, cost);
  const gain = (studying ? b.fees + b.service : 0) - cost;
  next = refreshJuniorMarket(edit(next, { book: { month: state.date.slice(0, 7), fees: studying ? b.fees : 0, service: studying ? b.service : 0, cost } }));
  return { state: next, feed: [{ icon: 'tien', text: `THCS, Tiểu học tháng ${month}: ${gain >= 0 ? '+' : '−'}${formatVND(Math.abs(gain))}`, tone: gain >= 0 ? 'tot' : 'xau' }] };
}

// ---------------------------------------------------------------------------
// Từng tuần, từng năm
// ---------------------------------------------------------------------------

/** Mức nề nếp và chất lượng mà một khối dần hướng tới. */
export function blockTarget(state: SchoolState, block: JuniorBlock): { order: number; quality: number } {
  const j = juniorsOf(state), lead = leadOf(state, block.grade), skill = lead?.skill ?? 40, full = Math.max(0, (block.pupils / seatsPerGrade(state) - 0.9) * 100) * J.crowded, branch = state.summit.branch;
  const place = j.site === 'phan_hieu' && branch ? ((branch.wings.phong_hoc + branch.wings.san_choi + branch.wings.chuc_nang) / 3) * J.site : bestRoom(state, 'phong_hoc') * J.site * 0.7, meal = j.lunch.on ? J.lunch.meal[j.lunch.meal][2] : 0;
  return { order: clamp(J.order[0] + skill * J.order[1] + place + meal + (lead ? J.uniform : -J.noLead) - full, 5, 99), quality: clamp(J.quality[0] + skill * J.quality[1] + place * 1.4 + (block.order - 60) * 0.25 - (lead ? 0 : J.noLead) - full, 5, 99) };
}
/** Bán trú và xe chạy lơ là thì mỗi tuần đều có rủi ro thật. */
export function safetyRisk(state: SchoolState): { lunch: number; bus: number } {
  const j = juniorsOf(state);
  return { lunch: j.lunch.on ? J.lunch.meal[j.lunch.meal][1] * J.lunch.safe[j.lunch.checks] * (kitchenProblem(state) ? 2 : 1) : 0, bus: 1 - j.routes.reduce((n, r) => n * (1 - J.route.risk[r.minder ? 1 : 0]), 1) };
}
export function juniorWeek(state: SchoolState): Out {
  const j = juniorsOf(state);
  if (j.blocks.length === 0) return { state, feed: [] };
  const next = edit(state, { blocks: j.blocks.map((b) => { const t = blockTarget(state, b); return { ...b, order: b.order + (t.order - b.order) * J.drift, quality: b.quality + (t.quality - b.quality) * J.drift }; }) });
  const risk = safetyRisk(next), rng = newRng(next, 614);
  if (rng.chance(risk.lunch)) return incident(next, 'an_trua');
  return rng.chance(risk.bus) ? incident(next, 'xe') : { state: next, feed: [] };
}
export function incident(state: SchoolState, kind: 'an_trua' | 'xe'): Out {
  const j = juniorsOf(state), again = j.incident && diffDays(j.incident.on, state.date) <= 150 ? j.incident.count + 1 : 1, sick = Math.max(3, Math.round(pupilCount(state) * 0.05));
  const paid = spend(state, 'su_kien', kind === 'an_trua' ? 'Khám và hoàn tiền ăn cho học sinh bán trú' : 'Hoàn tiền xe, đón các em về muộn', round(pupilCount(state) * J.incident.refund));
  const next = edit({ ...paid, reputation: clamp(state.reputation - J.incident.fame * again, 0, 100), happiness: clamp(state.happiness - J.incident.joy, 0, 100) }, { incident: { on: state.date, kind, count: again }, blocks: j.blocks.map((b) => ({ ...b, order: clamp(b.order - J.incident.order, 0, 100), quality: clamp(b.quality - J.incident.quality, 0, 100) })) });
  return { state: postNotice(next, 'v5d_an_toan', newRng(next, 615)), feed: [{ icon: 'tin', text: kind === 'an_trua' ? `${sick} em bán trú đau bụng sau bữa trưa, phụ huynh kéo tới hỏi.` : 'Xe đưa đón về trễ hơn một giờ, có em bị bỏ quên ở trạm.', tone: 'xau' }] };
}
/** Bế giảng: tổng kết bậc học, chốt khóa Lớp 9 ra trường. */
export function juniorClose(state: SchoolState): Out {
  const j = juniorsOf(state);
  if (j.blocks.length === 0) return { state, feed: [] };
  const blocks = j.blocks.map((b) => ({ ...b, stars: b.stars.map((s, i) => ({ ...s, average: clamp(Math.round((s.average + (b.quality - 62) / 60 + (hashId(s.name, 616 + i) - 0.5) * 0.3) * 10) / 10, 7.5, 9.9) })) })), nine = blocks.find((b) => b.grade === 9), mean = blocks.reduce((n, b) => n + b.quality, 0) / blocks.length;
  const next = edit(mean >= 75 ? { ...state, reputation: withReputation(state, J.proud) } : state, { blocks, leavers: nine ? { year: Number(state.date.slice(0, 4)), pupils: nine.pupils, quality: nine.quality, stars: nine.stars } : null });
  return { state: next, feed: [{ icon: 'lop', text: `THCS, Tiểu học bế giảng: chất lượng ${Math.round(mean)}/100${nine ? `, ${nine.pupils} em Lớp 9 ra trường` : ''}.`, tone: mean >= 70 ? 'tot' : 'trung_tinh' }] };
}
/** 01/09: các em lên lớp, khối đầu mỗi bậc đón khóa mới. */
export function juniorNewYear(state: SchoolState): Out {
  const j = juniorsOf(state);
  if (j.blocks.length === 0) return { state, feed: [] };
  const seats = seatsPerGrade(state), wish = Math.round(seats * demandOf(state)), first: JuniorGrade = stageOpen(state, 'tieu_hoc') ? 1 : 6;
  const blocks = j.blocks.map((b): JuniorBlock => {
    const below = j.blocks.find((x) => x.grade === b.grade - 1);
    if (b.grade === first || !below) return { grade: b.grade, pupils: Math.max(12, wish), order: 62, quality: clamp(58 + state.reputation / 20, 0, 100), stars: starsFor(state, b.grade, 2) };
    // Các em cũ lên lớp, có em chuyển trường; còn chỗ thì nhận thêm.
    const stay = Math.round(below.pupils * clamp(0.9 + (below.quality - 60) / 400, 0.75, 0.99));
    return { grade: b.grade, pupils: Math.min(seats, Math.max(stay, Math.round(stay + (wish - stay) * 0.5))), order: below.order, quality: below.quality, stars: below.stars.map((s) => (s.subject === null && b.grade >= 4 && hashId(s.name, 620) < 0.35 ? { ...s, subject: SCORED_SUBJECTS[Math.floor(hashId(s.name, 621) * SCORED_SUBJECTS.length)] ?? 'toan' } : s)) };
  });
  const next = edit(state, { blocks, leavers: null });
  return { state: next, feed: [{ icon: 'lop', text: `THCS, Tiểu học đón năm học mới với ${pupilCount(next)} em.`, tone: 'tot' }] };
}
/** Ở chung trường chính thì sân ồn hơn dù đã tách giờ; chuyển sang Phân hiệu thì không. */
export function juniorJoy(state: SchoolState): number {
  const j = juniorsOf(state);
  if (j.blocks.length === 0) return 0;
  const order = j.blocks.reduce((n, b) => n + b.order, 0) / j.blocks.length;
  return (j.site === 'chinh' ? J.joyMain : 0) + (order - 65) / 100 * J.noise * 0.2;
}

// ---------------------------------------------------------------------------
// Gieo mầm nội bộ
// ---------------------------------------------------------------------------

/** Học trò Lớp 9 của trường nộp hồ sơ vào Lớp 10; các em tiêu biểu giữ nguyên tên và môn đã sớm bộc lộ. */
export function feederCount(state: With, year: number): number {
  const l = juniorsOf(state).leavers;
  return l && l.year === year ? Math.min(J.feeder.max, Math.round(l.pupils * J.feeder.share * clamp(l.quality / 70, 0.5, 1.25))) : 0;
}
export function asFeeders(state: With, list: readonly Student[]): Student[] {
  const l = juniorsOf(state).leavers, taken = new Set<string>(), stars = new Map<string, JuniorStar>();
  for (const star of l?.stars ?? []) { const s = list.find((x) => x.gender === star.sex && !taken.has(x.id)); if (s) { taken.add(s.id); stars.set(s.id, star); } }
  return list.map((s): Student => {
    const star = stars.get(s.id);
    if (!star) return { ...s, feeder: 'thuong', insight: { ...s.insight, points: J.feeder.insight[0] } };
    const at = star.subject ? scoredIndex(star.subject) : -1;
    return { ...s, fullName: star.name, feeder: 'sao', entryAverage: Math.max(s.entryAverage, star.average), ...(star.subject ? { best: star.subject } : {}), mastery: s.mastery.map((m, i) => clamp(i === at ? Math.max(m, star.average - 0.1) : Math.max(m, star.average - 1.4), 0, 9.8)), insight: { ...s.insight, points: star.subject ? J.feeder.insight[1] : J.feeder.insight[0] } };
  });
}
