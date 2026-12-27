import { POSTS } from '../data/posts';
import type { ActingRole, ActiveEvent, ClassId, FeedItem, Maternity, MaternityAct, MaternityEnd, SchoolState, Teacher } from '../types';
import { addDays, diffDays, formatDate } from '../utils/date';
import { clamp, formatVND } from '../utils/format';
import { spend, type ActionResult } from './actions';
import { ageOf, contractEnd, contractName, isStaff, isTeaching, staminaCap } from './careers';
import { postNotice } from './eventsEngine';
import { enqueueEvent as pushEvent } from './eventQueue';
import { getSociety } from '../data/societies';
import { foundedSocieties } from './societyCore';
import { activeClasses } from './indicators';
import { M, actingFor, clubRole, coverOf, nursing, onLeave, postRole } from './maternityCore';
import { replaceNight } from './night';
import { postFit } from './posts';
import { generateTeacherCandidates, teacherTierBonus } from './recruitment';
import { newRng, type Rng } from './rng';
import { repairTimetables, weeklyPeriods } from './scheduler';
import { getSchoolLevel } from '../data/schoolLevels';

const enqueueEvent = (state: SchoolState, active: ActiveEvent): SchoolState => pushEvent(state, active, 0);
const clubsOf = (state: SchoolState) => foundedSocieties(state).map(([id, s]) => [id, s, getSociety(id).name] as const);
type Outcome = { state: SchoolState; feed: FeedItem[] };
const edit = (state: SchoolState, id: string, change: (t: Teacher) => Teacher): SchoolState => ({ ...state, teachers: state.teachers.map((t) => (t.id === id ? change(t) : t)) });
const noted = (t: Teacher, date: string, text: string, tone: 'tot' | 'xau' | 'trung_tinh' = 'trung_tinh'): Teacher => ({ ...t, notes: [{ date, text, tone }, ...t.notes].slice(0, 40) });
const pleased = (t: Teacher, by: number): Teacher => ({ ...t, stats: { ...t.stats, haiLong: clamp(t.stats.haiLong + by, 0, 100) } });
const plan = (t: Teacher, change: Partial<Maternity>): Teacher => (t.maternity ? { ...t, maternity: { ...t.maternity, ...change } } : t);
const find = (state: SchoolState, id: string | undefined): Teacher | undefined => state.teachers.find((t) => t.id === id);
/** Còn ở trường, đang đứng lớp và không sắp nghỉ. */
const steady = (t: Teacher): boolean => isTeaching(t) && !t.leaving && !t.contract.coverFor && t.maternity?.stage !== 'bao_truoc';

// ---------------------------------------------------------------------------
// Việc kiêm nhiệm và người tạm quyền
// ---------------------------------------------------------------------------

/** Lớp chủ nhiệm đang giữ chỗ. */
const roomOf = (t: Teacher): ClassId | null => t.homeroomClass ?? t.suspended?.homeroom ?? null;
/** Mọi việc kiêm nhiệm của một thầy cô, kèm tên để hiện lên bảng chọn. */
export function dutiesOf(state: SchoolState, t: Teacher): { role: ActingRole; name: string }[] {
  const home = roomOf(t);
  return [
    ...(home ? [{ role: 'gvcn' as const, name: `Chủ nhiệm ${home}` }] : []),
    ...POSTS.flatMap((p) => (state.posts[p.id] === t.id ? [{ role: postRole(p.id), name: p.groups ? `Tổ trưởng ${p.name}` : p.name }] : [])),
    ...clubsOf(state).flatMap(([id, s, name]) => (s.advisorId === t.id ? [{ role: clubRole(id), name: `Cố vấn ${name}` }] : [])),
  ];
}
/** Ai tạm quyền được việc này, người hợp nhất đứng đầu. */
export function actingChoices(state: SchoolState, owner: Teacher, role: ActingRole): Teacher[] {
  const post = POSTS.find((p) => role === postRole(p.id)), others = state.teachers.filter((t) => t.id !== owner.id && steady(t));
  const busy = new Set(Object.entries(owner.maternity?.acting ?? {}).flatMap(([r, id]) => (r === role ? [] : [id])));
  // Mỗi người gánh thêm một việc thôi, nếu còn người khác.
  const rank = (t: Teacher, fit: number) => fit - (busy.has(t.id) ? 60 : 0) - (nursing(t) ? 40 : 0);
  if (role === 'gvcn') return others.filter((t) => isStaff(t) && (t.homeroomClass === null || t.id === owner.maternity?.acting.gvcn)).sort((a, b) => rank(b, b.stats.truyenCamHung + b.stats.kyLuat) - rank(a, a.stats.truyenCamHung + a.stats.kyLuat));
  if (post) return others.filter((t) => isStaff(t) && (!post.groups || post.groups.includes(t.subjectGroup))).sort((a, b) => rank(b, postFit(post, b) - (held(state, b.id) ? 30 : 0)) - rank(a, postFit(post, a) - (held(state, a.id) ? 30 : 0)));
  return others.filter((t) => t.contract.kind !== 'thinh_giang').sort((a, b) => rank(b, b.stats.truyenCamHung) - rank(a, a.stats.truyenCamHung));
}
const held = (state: SchoolState, id: string): boolean => Object.values(state.posts).includes(id);
/** Giao tạm quyền; lớp chủ nhiệm thì đổi luôn tên trên sổ. */
export function setActing(state: SchoolState, ownerId: string, role: ActingRole, id: string): ActionResult {
  const owner = find(state, ownerId), next = find(state, id);
  if (!owner?.maternity || !next || !actingChoices(state, owner, role).some((t) => t.id === id)) return { state, ok: false, message: 'Thầy cô này không nhận được việc ấy.' };
  let out = edit(state, ownerId, (t) => plan(t, { acting: { ...t.maternity?.acting, [role]: id } }));
  if (role === 'gvcn' && onLeave(owner)) {
    const home = owner.suspended?.homeroom ?? null;
    out = { ...out, teachers: out.teachers.map((t) => (t.id === id ? { ...t, homeroomClass: home, assignedClasses: home ? [...new Set([...t.assignedClasses, home])] : t.assignedClasses } : home && t.homeroomClass === home ? { ...t, homeroomClass: null } : t)) };
  }
  return { state: repairTimetables(out), ok: true, message: `${next.fullName} tạm quyền.` };
}
/** Việc nào chưa có người tạm quyền thì cử người hợp nhất, để lớp và câu lạc bộ không gián đoạn. */
function fillActing(state: SchoolState, ownerId: string): SchoolState {
  const owner = find(state, ownerId);
  if (!owner?.maternity) return state;
  return dutiesOf(state, owner).reduce((next, { role }) => {
    const now = find(next, ownerId), at = now?.maternity?.acting[role], there = at ? find(next, at) : undefined;
    if (!now || (there && steady(there))) return next;
    const best = actingChoices(next, now, role)[0];
    return best ? setActing(next, ownerId, role, best.id).state : next;
  }, state);
}

// ---------------------------------------------------------------------------
// Dạy thay
// ---------------------------------------------------------------------------

/** Người cùng tổ gánh được thêm tiết, ít tiết đứng trước. */
export function helpersFor(state: SchoolState, t: Teacher): Teacher[] {
  const load = weeklyPeriods(state), periods = (x: Teacher) => (load.get(x.id)?.own ?? 0) + (load.get(x.id)?.substitute ?? 0);
  return state.teachers.filter((x) => x.id !== t.id && x.subjectGroup === t.subjectGroup && steady(x) && !nursing(x)).sort((a, b) => periods(a) - periods(b)).slice(0, M.overtime.people);
}
const dropHelpers = (state: SchoolState, t: Teacher): SchoolState => {
  const extra = t.maternity?.helpers ?? {};
  return Object.keys(extra).length === 0 ? state : { ...edit(state, t.id, (x) => plan(x, { helpers: {} })), teachers: state.teachers.map((x) => (x.id === t.id ? plan(x, { helpers: {} }) : extra[x.id] ? { ...x, assignedClasses: x.assignedClasses.filter((c) => !extra[x.id]?.includes(c)) } : x)) };
};
const findCover = (state: SchoolState, t: Teacher): Teacher | undefined => generateTeacherCandidates(state.seed + Number((t.maternity?.from ?? state.date).replaceAll('-', '')), teacherTierBonus(state.level) * 0.6, state.place).find((c) => c.subjectGroup === t.subjectGroup && !state.teachers.some((x) => x.id.startsWith(c.id)));
/** Chọn cách lo tiết dạy trong sáu tháng: thuê người hợp đồng, hoặc nhờ người cùng tổ. */
export function chooseCover(state: SchoolState, id: string, cover: 'thue' | 'to'): ActionResult {
  const t = find(state, id);
  if (!t?.maternity || !onLeave(t)) return { state, ok: false, message: 'Thầy cô này chưa nghỉ.' };
  if (t.maternity.cover === cover && (cover === 'thue' ? coverOf(state, id) : Object.keys(t.maternity.helpers).length > 0)) return { state, ok: false, message: 'Đang làm theo cách này rồi.' };
  const now = activeClasses(state), classes = (t.suspended?.classes ?? []).filter((c) => now.includes(c)), taught = classes.length > 0 ? classes : now, old = coverOf(state, id);
  const clean = dropHelpers(old ? { ...state, teachers: state.teachers.filter((x) => x.id !== old.id) } : state, t);
  if (cover === 'thue') {
    const found = findCover(state, t);
    if (!found) return { state, ok: false, message: 'Chưa có ai cùng môn nộp đơn.' };
    const until = t.maternity.until, temp: Teacher = { ...found, id: `${found.id}-ts${id.slice(-4)}`, assignedClasses: taught, homeroomClass: null, joinedOn: state.date, contract: { kind: 'hoc_ky', until, coverFor: id }, notes: [{ date: state.date, text: `Ký hợp đồng ngắn hạn, dạy thay ${t.fullName} tới ${formatDate(until)}.`, tone: 'tot' }] };
    return { state: repairTimetables({ ...edit(clean, id, (x) => plan(x, { cover })), teachers: [...edit(clean, id, (x) => plan(x, { cover })).teachers, temp] }), ok: true, message: `${temp.fullName} dạy thay tới ${formatDate(until)}, ${formatVND(temp.monthlySalary)}/tháng.` };
  }
  const people = helpersFor(clean, t);
  if (people.length === 0) return { state, ok: false, message: 'Tổ này không còn ai gánh thêm được.' };
  const share = Object.fromEntries(people.map((p, i) => [p.id, taught.filter((c, k) => k % people.length === i && !p.assignedClasses.includes(c))]));
  const next = edit(clean, id, (x) => plan(x, { cover, helpers: share }));
  return { state: repairTimetables({ ...next, teachers: next.teachers.map((x) => (share[x.id] ? noted({ ...x, assignedClasses: [...x.assignedClasses, ...(share[x.id] ?? [])] }, state.date, `Dạy tăng tiết thay ${t.fullName}.`) : x)) }), ok: true, message: `${people.map((p) => p.fullName).join(', ')} dạy tăng tiết.` };
}

// ---------------------------------------------------------------------------
// Báo trước, bắt đầu nghỉ, trở lại
// ---------------------------------------------------------------------------

const ask = (state: SchoolState, eventId: string, t: Teacher, vars: Record<string, string> = {}): SchoolState => enqueueEvent(state, { eventId, studentIds: [], teacherIds: [t.id], vars: { ngay: formatDate(t.maternity?.from ?? state.date), ngay_ve: formatDate(t.maternity?.until ?? state.date), qua: `${M.gift.cost / 1_000_000} triệu`, ...vars } });
/** Có tin vui: báo trước một đến hai tháng. */
export function announce(state: SchoolState, id: string, days: number): SchoolState {
  const from = addDays(state.date, days), next = edit(state, id, (t) => noted({ ...t, maternity: { stage: 'bao_truoc', from, until: addDays(from, M.days), gift: false, cover: null, helpers: {}, acting: {}, end: null, light: false } }, state.date, `Báo sẽ nghỉ thai sản từ ${formatDate(from)}.`, 'tot')), t = find(next, id);
  return t ? ask(next, 'ts_bao_truoc', t) : state;
}
/** Mỗi tối ngày học: thỉnh thoảng một cô báo tin vui. Mỗi tổ một người, cả trường không quá vài người cùng lúc. */
export function watchMaternity(state: SchoolState, rng: Rng): SchoolState {
  if (state.counters.schoolDays < M.after || state.teachers.length < M.minStaff) return state;
  const away = state.teachers.filter((t) => t.maternity && t.maternity.stage !== 'con_nho'), groups = new Set(away.map((t) => t.subjectGroup));
  if (away.length >= Math.max(1, Math.floor(state.teachers.length / M.perStaff))) return state;
  for (const t of state.teachers) {
    const age = ageOf(t, state.date), long = t.contract.kind === 'co_huu' ? 1 : t.contract.kind === 'nam_hoc' && !t.contract.coverFor ? 0.5 : 0;
    if (t.gender !== 'nu' || age < M.age[0] || age > M.age[1] || long === 0 || t.maternity || t.suspended || t.leaving || groups.has(t.subjectGroup)) continue;
    if (t.lastBaby && diffDays(t.lastBaby, state.date) < M.gapYears * 365) continue;
    if (rng.chance((M.yearly / 365) * long)) return announce(state, t.id, rng.int(M.notice[0], M.notice[1]));
  }
  return state;
}
export function sendGift(state: SchoolState, id: string): ActionResult {
  const t = find(state, id);
  if (!t?.maternity || t.maternity.gift || t.maternity.stage === 'con_nho') return { state, ok: false, message: 'Đã thăm hỏi rồi.' };
  if (state.fund < M.gift.cost) return { state, ok: false, message: 'Ngân quỹ không đủ.' };
  const paid = spend(state, 'su_kien', `Quà thăm hỏi thai sản ${t.fullName}`, M.gift.cost);
  const warm: SchoolState = { ...paid, happiness: clamp(paid.happiness + M.gift.joy, 0, 100), teachers: paid.teachers.map((x) => (x.id === id ? noted(plan(pleased(x, M.gift.own), { gift: true }), state.date, 'Nhận quà thăm hỏi thai sản của trường.', 'tot') : pleased(x, M.gift.all))) };
  return { state: postNotice(warm, 'ts_chuc', newRng(state, 778), { teacherId: id }), ok: true, message: `Đã gửi quà cho ${t.fullName}.`, reaction: { personId: id, emote: 'tim' } };
}
function beginLeave(input: SchoolState, id: string): SchoolState {
  const ready = find(input, id);
  if (!ready?.maternity) return input;
  // Đang nghỉ ốm hay tạm nghỉ thì nối luôn sang nghỉ thai sản, người dạy thay cũ bàn giao.
  const rest = ready.suspended ? { ...input, teachers: input.teachers.filter((t) => t.contract.coverFor !== id) } : input;
  const classes = ready.suspended?.classes ?? ready.assignedClasses, homeroom = ready.suspended?.homeroom ?? ready.homeroomClass, until = addDays(input.date, M.days);
  const next = edit(rest, id, (t) => noted({ ...plan(t, { stage: 'dang_nghi', from: input.date, until }), lastBaby: input.date, suspended: { until, classes, homeroom, baby: true }, assignedClasses: [], homeroomClass: null, unhappyDays: 0 }, input.date, `Nghỉ thai sản tới ${formatDate(until)}, vẫn giữ chỗ trong biên chế.`));
  const filled = repairTimetables(replaceNight(fillActing(next, id), id)), t = find(filled, id);
  return t ? ask(filled, 'ts_ban_giao', t) : filled;
}
/** Kết cục của đợt nghỉ, biết trước ba tuần. */
export function rollEnd(t: Teacher, rng: Rng): MaternityEnd {
  const sad = t.stats.haiLong < M.sadBelow && !t.maternity?.gift, quit = sad ? M.end.quitSad : M.end.quit, roll = rng.next();
  return roll < quit ? 'thoi_viec' : roll < quit + M.end.more ? 'xin_them' : 'dung_han';
}
function comeBack(input: SchoolState, id: string): SchoolState {
  const t = find(input, id);
  if (!t?.maternity) return input;
  const cover = coverOf(input, id), now = activeClasses(input), acting = find(input, t.maternity.acting.gvcn), free = dropHelpers(input, t);
  const kept = t.suspended?.homeroom ?? null, home = kept && now.includes(kept) && !input.teachers.some((x) => x.homeroomClass === kept && x.id !== acting?.id) ? kept : null, back = (t.suspended?.classes ?? []).filter((c) => now.includes(c));
  const classes = [...new Set([...(back.length > 0 ? back : now), ...(home ? [home] : [])])], met = new Set(back);
  let next: SchoolState = { ...free, happiness: clamp(free.happiness + M.back.joy, 0, 100), students: free.students.map((s) => (s.classId && met.has(s.classId) ? { ...s, fondness: clamp(s.fondness + M.back.fondness, 0, 100) } : s)),
    teachers: free.teachers.map((x) => (x.id === id ? noted({ ...plan(x, { stage: 'con_nho', from: input.date, until: addDays(input.date, M.nursing.days), acting: {}, helpers: {}, cover: null }), suspended: null, assignedClasses: classes, homeroomClass: home, stats: { ...x.stats, doBen: Math.min(staminaCap(x, input.date) * M.nursing.cap, 100) } }, input.date, 'Hết thời gian nghỉ thai sản, đi dạy lại.', 'tot') : home && x.homeroomClass === home ? { ...x, homeroomClass: null } : x)) };
  // Người dạy thay ở lại chờ Hiệu trưởng quyết định, không đứng lớp chính nữa.
  if (cover) next = edit(next, cover.id, (x) => ({ ...x, assignedClasses: [] }));
  next = postNotice(repairTimetables(next), 'ts_tro_lai', newRng(next, 779), { teacherId: id });
  return cover ? enqueueEvent(next, { eventId: 'ts_don_ve', studentIds: [], teacherIds: [cover.id], vars: { co_ve: `cô ${t.fullName.split(' ').at(-1) ?? t.fullName}` } }) : next;
}
/** Mỗi sáng: tới ngày nghỉ, tới hạn nhắc, tới ngày trở lại, hết sáu tháng nuôi con nhỏ. */
export function settleMaternity(input: SchoolState): Outcome {
  if (!input.teachers.some((t) => t.maternity)) return { state: input, feed: [] };
  const { date } = input, feed: FeedItem[] = [], say = (text: string, tone: FeedItem['tone']) => { feed.push({ icon: 'nguoi', text, tone }); };
  let next = input;
  for (const { id, fullName } of input.teachers) {
    const t = find(next, id), m = t?.maternity;
    if (!t || !m) continue;
    if (m.stage === 'bao_truoc') { if (date >= m.from) { next = beginLeave(next, id); say(`${fullName} bắt đầu nghỉ thai sản.`, 'trung_tinh'); } continue; }
    if (m.stage === 'con_nho') {
      if (date >= m.until) next = edit(next, id, (x) => { const { maternity: _done, ...rest } = x; return noted({ ...rest, stats: { ...x.stats, doBen: m.light ? staminaCap(rest, date) : x.stats.doBen } }, date, 'Con đã cứng cáp, công việc trở lại như thường.', 'tot'); });
      else if (date.slice(8) === '01') next = monthlyCare(next, id, newRng(next, 781));
      continue;
    }
    if (date >= m.until) { next = m.end === 'thoi_viec' ? endCareer(next, id, false) : comeBack(next, id); say(m.end === 'thoi_viec' ? `${fullName} thôi việc để chăm sóc gia đình.` : `${fullName} nghỉ thai sản xong, đi dạy lại hôm nay.`, m.end === 'thoi_viec' ? 'xau' : 'tot'); continue; }
    next = fillActing(next, id);
    const gone = m.cover === 'thue' ? !coverOf(next, id) : m.cover === 'to' && !Object.keys(m.helpers).some((h) => { const x = find(next, h); return x && steady(x); });
    if (gone) next = edit(dropHelpers(next, t), id, (x) => plan(x, { cover: null }));
    if (m.end === null && diffDays(date, m.until) <= M.remind) {
      const rng = newRng(next, 780), end = rollEnd(t, rng);
      next = edit(next, id, (x) => plan(x, { end }));
      if (end === 'dung_han') say(`${fullName} sẽ trở lại dạy từ ${formatDate(m.until)}. Nhớ chuẩn bị đón cô.`, 'tot');
      else next = ask(next, end === 'xin_them' ? 'ts_xin_them' : 'ts_xin_thoi', { ...t, maternity: { ...m, end } }, { thang: String(rng.int(1, 2)) });
    }
  }
  return { state: next, feed };
}
/** Thôi việc sau khi sinh: chức vụ chuyển hẳn cho người tạm quyền, người dạy thay ở lại nếu trường muốn. */
function endCareer(state: SchoolState, id: string, keep: boolean): SchoolState {
  const t = find(state, id), cover = coverOf(state, id);
  if (!t) return state;
  const posts = { ...state.posts }, societies = { ...state.societies };
  for (const p of POSTS) if (posts[p.id] === id) { const heir = actingFor(state, t, postRole(p.id)); if (heir) posts[p.id] = heir.id; else delete posts[p.id]; }
  for (const [club, s] of clubsOf(state)) if (s.advisorId === id) societies[club] = { ...s, advisorId: actingFor(state, t, clubRole(club))?.id ?? null };
  const kept = keep ? cover : undefined, teachers = state.teachers.filter((x) => x.id !== id && (x.id !== cover?.id || kept));
  const left: SchoolState = { ...state, posts, societies, counters: { ...state.counters, teacherQuitDates: [...state.counters.teacherQuitDates, state.date].slice(-30) }, teachers: teachers.map((x) => (x.id === kept?.id ? noted({ ...x, contract: { kind: 'co_huu', until: null } }, state.date, 'Vào biên chế sau thời gian dạy thay.', 'tot') : x)) };
  return repairTimetables(cover && !kept ? replaceNight(left, cover.id) : left);
}

// ---------------------------------------------------------------------------
// Sáu tháng đầu nuôi con nhỏ
// ---------------------------------------------------------------------------

/** Đang bị xếp lịch nặng: có lớp tối, hoặc quá nhiều tiết mà chưa được giảm. */
export function strainOf(state: SchoolState, t: Teacher): { night: boolean; full: boolean } {
  const load = weeklyPeriods(state).get(t.id);
  return { night: state.nightClasses.some((n) => n.teacherId === t.id) || (state.teams?.squads ?? []).some((q) => !q.done && q.coachId === t.id && q.slots.some((s) => s.half === 'toi')), full: !t.maternity?.light && (load?.own ?? 0) + (load?.substitute ?? 0) > M.nursing.periods };
}
export function setLight(state: SchoolState, id: string, light: boolean): ActionResult {
  const t = find(state, id);
  if (!t || !nursing(t)) return { state, ok: false, message: 'Chỉ dùng khi thầy cô đang nuôi con nhỏ.' };
  return { state: repairTimetables(edit(state, id, (x) => plan(x, { light }))), ok: true, message: light ? `${t.fullName} dạy không quá ${M.nursing.periods} tiết mỗi tuần.` : `${t.fullName} dạy kín lịch như trước.` };
}
function monthlyCare(state: SchoolState, id: string, rng: Rng): SchoolState {
  const t = find(state, id);
  if (!t) return state;
  const { night, full } = strainOf(state, t), N = M.nursing;
  if (!night && !full) return edit(state, id, (x) => noted(pleased(x, N.thanks), state.date, 'Được xếp lịch vừa phải để chăm con nhỏ.', 'tot'));
  const hard = night && full, worn = edit(state, id, (x) => ({ ...pleased(x, hard ? -N.strain * 1.6 : -N.strain) }));
  return rng.chance(hard ? N.askHard : N.ask) ? ask(worn, 'ts_con_om', t) : worn;
}
/** Mỗi tối ngày học: người gánh tiết thay và người vừa nuôi con vừa dạy tối hao sức. */
export function tireMaternity(state: SchoolState): SchoolState {
  const helpers = new Set(state.teachers.flatMap((t) => (onLeave(t) ? Object.keys(t.maternity?.helpers ?? {}) : []))), moms = state.teachers.filter(nursing);
  if (helpers.size === 0 && moms.length === 0) return state;
  const heavy = new Map(moms.map((t) => { const s = strainOf(state, t); return [t.id, (s.night ? 1 : 0) + (s.full ? 1 : 0)] as const; }));
  return { ...state, teachers: state.teachers.map((t) => {
    const help = helpers.has(t.id), load = heavy.get(t.id) ?? 0;
    if (!help && load === 0) return t;
    const doBen = clamp(t.stats.doBen - (help ? M.overtime.tire : 0) - load * M.nursing.tire, 0, 100), worn = doBen < M.overtime.wornBelow;
    return { ...t, stats: { ...t.stats, doBen, haiLong: clamp(t.stats.haiLong - (help && worn ? M.overtime.sour : 0) - load * M.nursing.sour, 0, 100) } };
  }) };
}

// ---------------------------------------------------------------------------
// Lựa chọn trong các hộp thoại
// ---------------------------------------------------------------------------

export const roomForStaff = (state: SchoolState): boolean => state.teachers.filter((t) => !t.contract.coverFor).length < getSchoolLevel(state.level).caps.maxTeachers;
const newContract = (state: SchoolState, id: string, kind: 'co_huu' | 'nam_hoc' | 'thinh_giang', classes: ClassId[]): SchoolState => {
  const contract = { kind, until: contractEnd(kind, state.date) };
  return repairTimetables(edit(state, id, (t) => noted(pleased({ ...t, contract, assignedClasses: classes }, 10), state.date, kind === 'co_huu' ? 'Vào biên chế sau thời gian dạy thay.' : kind === 'nam_hoc' ? `Ký tiếp ${contractName(contract).toLocaleLowerCase('vi')}.` : 'Ở lại dạy bổ sung và lớp tối.', 'tot')));
};
export function maternityAct(state: SchoolState, act: MaternityAct, active: ActiveEvent): SchoolState {
  const id = active.teacherIds[0], t = find(state, id);
  if (!id || !t) return state;
  switch (act) {
    case 'ts_qua': return sendGift(state, id).state;
    case 'ts_thue': return chooseCover(state, id, 'thue').state;
    case 'ts_to': return chooseCover(state, id, 'to').state;
    case 'ts_gia_han': {
      const until = addDays(t.maternity?.until ?? state.date, 30 * Number(active.vars?.thang ?? 1));
      return { ...state, teachers: state.teachers.map((x) => (x.id === id ? noted({ ...plan(pleased(x, M.end.moreJoy), { until, end: 'dung_han' }), loyal: true, ...(x.suspended ? { suspended: { ...x.suspended, until } } : {}) }, state.date, `Được nghỉ thêm không lương tới ${formatDate(until)}.`, 'tot') : x.contract.coverFor === id ? { ...x, contract: { ...x.contract, until } } : x)) };
    }
    case 'ts_giu_han': return edit(state, id, (x) => plan(pleased(x, -M.end.noMore), { end: 'dung_han' }));
    case 'ts_giu_thay': return endCareer(state, id, true);
    case 'ts_tuyen_moi': return edit(state, id, (x) => plan(x, { end: 'thoi_viec' }));
    case 'ts_ket_thuc': return repairTimetables(replaceNight({ ...state, teachers: state.teachers.filter((x) => x.id !== id) }, id));
    case 'ts_day_them': return newContract(state, id, 'thinh_giang', []);
    case 'ts_hop_dong': return newContract(state, id, 'nam_hoc', activeClasses(state));
    case 'ts_co_huu': return newContract(state, id, 'co_huu', activeClasses(state));
  }
}
