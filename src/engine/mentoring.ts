import { GAME_CONFIG } from '../config/gameConfig';
import { academicStartYear } from '../data/calendarVN';
import { getSubject, getSubjectGroup } from '../data/subjects';
import type { FeedItem, Mentoring, SchoolBook, SchoolState, ScoredSubjectId, Teacher } from '../types';
import { addDays, diffDays } from '../utils/date';
import { clamp } from '../utils/format';
import { spend, type ActionResult } from './actions';
import { ageOf, isStaff, yearsHere } from './careers';
import { enqueueEvent, postNotice } from './eventsEngine';
import { withReputation } from './fame';
import { hashId } from './hash';
import { bestRoom } from './learning';
import { rivalOn } from './localSchools';
import { newRng } from './rng';

type Out = { state: SchoolState; feed: FeedItem[] };
const L = GAME_CONFIG.summit.legacy, M = L.mentor, B = L.book, H = L.honour, P = L.poach;
const fail = (state: SchoolState, message: string): ActionResult => ({ state, ok: false, message });
const nothing = (state: SchoolState): Out => ({ state, feed: [] });
const byId = (state: Pick<SchoolState, 'teachers'>, id: string): Teacher | undefined => state.teachers.find((t) => t.id === id);
const patch = (state: SchoolState, change: Partial<SchoolState['summit']>): SchoolState => ({ ...state, summit: { ...state.summit, ...change } });
const noted = (t: Teacher, date: string, text: string): Teacher['notes'] => [{ date, text, tone: 'tot' as const }, ...t.notes].slice(0, 40);

// ---------------------------------------------------------------------------
// Truyền nghề Kế cận
// ---------------------------------------------------------------------------

/** Còn mấy năm học nữa, tính cả năm nay, thì nghỉ hưu. */
export const yearsLeft = (t: Pick<Teacher, 'birthDate' | 'gender'>, date: string): number => GAME_CONFIG.career.retire[t.gender] - ageOf(t, date);
const ledNation = (state: SchoolState, id: string): boolean => state.teams.squads.some((q) => q.kind === 'quoc_gia' && q.coachId === id);
const paired = (state: SchoolState, id: string): boolean => state.summit.mentoring.some((m) => !m.done && (m.mentorId === id || m.heirId === id));
/** Thầy cô trụ cột sắp tới tuổi nghỉ, còn đủ thời gian truyền nghề. */
export const pillars = (state: SchoolState): Teacher[] => state.teachers.filter((t) => {
  const left = yearsLeft(t, state.date);
  return isStaff(t) && !t.leaving && left >= M.left[0] && left <= M.left[1] && (t.stats.chuyenMon >= M.star || (t.stats.chuyenMon >= M.skill && ledNation(state, t.id))) && !paired(state, t.id);
}).sort((a, b) => b.stats.chuyenMon - a.stats.chuyenMon);
export const heirsFor = (state: SchoolState, mentor: Teacher): Teacher[] => state.teachers.filter((t) => t.id !== mentor.id && isStaff(t) && !t.leaving && !t.suspended && t.subjectGroup === mentor.subjectGroup && ageOf(t, state.date) <= M.youngUntil && t.stats.chuyenMon < mentor.stats.chuyenMon && !paired(state, t.id)).sort((a, b) => b.stats.chuyenMon - a.stats.chuyenMon);
export function pairUp(state: SchoolState, mentorId: string, heirId: string): ActionResult {
  const mentor = pillars(state).find((t) => t.id === mentorId), heir = mentor && heirsFor(state, mentor).find((t) => t.id === heirId);
  if (state.level < L.level) return fail(state, `Mở khóa ở Cấp ${L.level}.`);
  if (!mentor || !heir) return fail(state, 'Hai thầy cô này chưa ghép cặp được.');
  if (state.summit.mentoring.filter((m) => !m.done).length >= M.max) return fail(state, `Mỗi lúc tối đa ${M.max} cặp.`);
  if (state.fund < M.fee) return fail(state, 'Quỹ trường không đủ.');
  const pair: Mentoring = { mentorId, mentorName: mentor.fullName, heirId, heirName: heir.fullName, group: mentor.subjectGroup, since: state.date, days: 0 }, paid = spend(state, 'thuong', `Phụ cấp truyền nghề ${mentor.fullName}`, M.fee), next = patch(paid, { mentoring: [pair, ...paid.summit.mentoring] });
  return { state: postNotice(next, 'v5t_truyen_nghe', newRng(next, 650), { teacherId: mentorId }), ok: true, message: `${mentor.fullName} nhận truyền nghề cho ${heir.fullName}.`, reaction: { personId: heirId, emote: 'tim' } };
}
/** Vì sao cặp này đang tạm dừng; `null` là đang tiến triển. Tiến độ luôn được giữ. */
export function pairPause(state: Pick<SchoolState, 'teachers'>, m: Mentoring): string | null {
  const mentor = byId(state, m.mentorId), heir = byId(state, m.heirId);
  if (mentor?.suspended) return `${m.mentorName} đang tạm nghỉ`;
  return heir?.suspended ? `${m.heirName} đang tạm nghỉ` : null;
}
export const pairShare = (m: Mentoring): number => clamp(m.days / M.days, 0, 1);
/** Một ngày dạy: người trẻ tiến gần tới người đi trước. */
function mentorDay(state: SchoolState): Out {
  const live = state.summit.mentoring.filter((m) => !m.done);
  if (live.length === 0) return nothing(state);
  const feed: FeedItem[] = [], gain = new Map<string, number>();
  let done: Mentoring | null = null;
  const mentoring = state.summit.mentoring.flatMap((m): Mentoring[] => {
    if (m.done) return [m];
    const mentor = byId(state, m.mentorId), heir = byId(state, m.heirId);
    if (!heir) { feed.push({ icon: 'nguoi', text: `${m.heirName} rời trường, việc truyền nghề dừng lại.`, tone: 'xau' }); return []; }
    if (!mentor) {
      // Người đi trước đã nghỉ: đi được quá nửa đường thì người kế cận tự đứng được.
      if (pairShare(m) >= 0.6) { done = { ...m, done: state.date }; return [done]; }
      feed.push({ icon: 'nguoi', text: `${m.mentorName} đã nghỉ khi ${m.heirName} còn chưa học hết nghề.`, tone: 'xau' });
      return [];
    }
    if (pairPause(state, m)) return [m];
    gain.set(heir.id, Math.max(0, mentor.stats.chuyenMon - M.close - heir.stats.chuyenMon) * M.lift);
    const days = m.days + 1;
    if (days < M.days) return [{ ...m, days }];
    done = { ...m, days, done: state.date };
    return [done];
  });
  let next = patch({ ...state, teachers: gain.size === 0 ? state.teachers : state.teachers.map((t) => { const g = gain.get(t.id); return g ? { ...t, stats: { ...t.stats, chuyenMon: Math.min(100, t.stats.chuyenMon + g) } } : t; }) }, { mentoring });
  const ready = done as Mentoring | null;
  if (ready) {
    next = { ...next, reputation: withReputation(next, M.fame), teachers: next.teachers.map((t) => (t.id === ready.heirId ? { ...t, notes: noted(t, state.date, `Học xong nghề từ ${ready.mentorName}.`) } : t)) };
    feed.push({ icon: 'nguoi', text: `${ready.heirName} đã tiếp quản được nghề của ${ready.mentorName}.`, tone: 'tot' });
  }
  return { state: next, feed };
}

// ---------------------------------------------------------------------------
// Tuyển tập Tài liệu & Đề thi Chuyên
// ---------------------------------------------------------------------------

export const authorsFor = (state: SchoolState, subject: ScoredSubjectId): Teacher[] => state.teachers.filter((t) => t.subjectGroup === getSubject(subject).group && isStaff(t) && !t.leaving && !t.suspended && t.stats.chuyenMon >= B.skill && !state.summit.books.some((b) => !b.done && b.authorId === t.id && b.subject !== subject)).sort((a, b) => b.stats.chuyenMon - a.stats.chuyenMon);
export function bookProblem(state: SchoolState, subject: ScoredSubjectId): string | null {
  const now = state.summit.books.find((b) => b.subject === subject);
  if (state.level < L.level) return `Mở khóa ở Cấp ${L.level}.`;
  if (now?.done) return 'Đã có bộ tài liệu môn này.';
  if (now && byId(state, now.authorId)) return 'Đang biên soạn.';
  if (bestRoom(state, 'thu_vien') === 0 && bestRoom(state, 'phong_doi_tuyen') === 0) return 'Cần Thư viện hoặc Phòng đội tuyển để lưu giữ.';
  if (authorsFor(state, subject).length === 0) return `Cần thầy cô cơ hữu đúng tổ có Chuyên môn từ ${B.skill}.`;
  if (!now && state.summit.books.filter((b) => !b.done).length >= B.max) return `Mỗi lúc biên soạn tối đa ${B.max} bộ.`;
  return !now && state.fund < B.fee ? 'Quỹ trường không đủ.' : null;
}
/** Mở bộ mới, hoặc giao người khác viết tiếp bộ đang dở khi tác giả đã rời trường. */
export function startBook(state: SchoolState, subject: ScoredSubjectId): ActionResult {
  const problem = bookProblem(state, subject), author = authorsFor(state, subject)[0], now = state.summit.books.find((b) => b.subject === subject);
  if (problem || !author) return fail(state, problem ?? 'Chưa có người biên soạn.');
  if (now) return { state: patch(state, { books: state.summit.books.map((b) => (b === now ? { ...b, authorId: author.id, author: author.fullName } : b)) }), ok: true, message: `${author.fullName} viết tiếp bộ tài liệu môn ${getSubject(subject).name}.` };
  const book: SchoolBook = { subject, authorId: author.id, author: author.fullName, startedOn: state.date, days: 0, quality: 0 }, paid = spend(state, 'thuong', `Biên soạn tài liệu Chuyên ${getSubject(subject).name}`, B.fee);
  return { state: patch(paid, { books: [...paid.summit.books, book] }), ok: true, message: `${author.fullName} cùng tổ bắt đầu biên soạn tài liệu Chuyên ${getSubject(subject).name}.` };
}
export const bookTitle = (subject: ScoredSubjectId): string => `Tuyển tập Tài liệu & Đề thi Chuyên ${getSubject(subject).name}`;
function bookDay(state: SchoolState): Out {
  if (!state.summit.books.some((b) => !b.done)) return nothing(state);
  const tired = new Set<string>(), finished: SchoolBook[] = [];
  const books = state.summit.books.map((b): SchoolBook => {
    const author = b.done ? undefined : byId(state, b.authorId);
    if (!author || author.suspended) return b;
    tired.add(author.id);
    const days = b.days + 1;
    if (days < B.days) return { ...b, days };
    const mates = state.teachers.filter((t) => t.subjectGroup === author.subjectGroup && t.id !== author.id), team = mates.length === 0 ? author.stats.chuyenMon - 12 : mates.reduce((n, t) => n + t.stats.chuyenMon, 0) / mates.length;
    const whole: SchoolBook = { ...b, days, quality: Math.round(author.stats.chuyenMon * 0.75 + team * 0.25), done: state.date };
    finished.push(whole);
    return whole;
  });
  let next = patch({ ...state, teachers: state.teachers.map((t) => (tired.has(t.id) ? { ...t, stats: { ...t.stats, doBen: clamp(t.stats.doBen - B.tired, 0, 100) } } : t)) }, { books });
  for (const b of finished) next = postNotice({ ...next, reputation: withReputation(next, B.fame) }, 'v5h_tai_lieu', newRng(next, 651), { teacherId: b.authorId }, { tai_lieu: bookTitle(b.subject) });
  return { state: next, feed: finished.map((b) => ({ icon: 'lop', text: `${bookTitle(b.subject)} hoàn thành, lưu ở Thư viện.`, tone: 'tot' })) };
}

// ---------------------------------------------------------------------------
// Nhà giáo Ưu tú của Trường và những lời mời từ trường khác
// ---------------------------------------------------------------------------

export const isHonoured = (state: Pick<SchoolState, 'summit'>, id: string): boolean => state.summit.honoured[id] !== undefined;
const honoursThisYear = (state: SchoolState): number => { const year = academicStartYear(state.date); return Object.values(state.summit.honoured).filter((on) => academicStartYear(on) === year).length; };
export const honourLeft = (state: SchoolState): number => Math.max(0, H.perYear - honoursThisYear(state));
export function honourProblem(state: SchoolState, t: Teacher): string | null {
  if (state.level < L.level) return `Mở khóa ở Cấp ${L.level}.`;
  if (isHonoured(state, t.id)) return 'Đã nhận danh hiệu.';
  if (!isStaff(t)) return 'Chỉ dành cho giáo viên cơ hữu.';
  if (t.stats.chuyenMon < H.skill) return `Cần Chuyên môn ${H.skill}.`;
  if (yearsHere(t, state.date) < H.years) return `Cần gắn bó ${H.years} năm.`;
  return honourLeft(state) === 0 ? 'Năm học này đã trao đủ.' : state.fund < H.gift ? 'Quỹ trường không đủ.' : null;
}
/** Trao danh hiệu; khi giữ người trước lời mời của trường khác thì không xét số năm gắn bó. */
export function giveHonour(state: SchoolState, id: string): SchoolState {
  const t = byId(state, id);
  if (!t || isHonoured(state, id)) return state;
  const paid = spend(state, 'thuong', `Thưởng Nhà giáo Ưu tú ${t.fullName}`, H.gift), next = patch({ ...paid, reputation: withReputation(paid, H.fame), teachers: paid.teachers.map((x) => (x.id === id ? { ...x, stats: { ...x.stats, haiLong: clamp(x.stats.haiLong + H.mood, 0, 100) }, notes: noted(x, state.date, 'Nhận danh hiệu Nhà giáo Ưu tú của Trường.') } : x)) }, { honoured: { ...paid.summit.honoured, [id]: state.date } });
  return postNotice(next, 'v5t_uu_tu', newRng(next, 652), { teacherId: id });
}
export function honourTeacher(state: SchoolState, id: string): ActionResult {
  const t = byId(state, id), problem = t ? honourProblem(state, t) : 'Không tìm thấy giáo viên.';
  return problem || !t ? fail(state, problem ?? '') : { state: giveHonour(state, id), ok: true, message: `${t.fullName} nhận danh hiệu Nhà giáo Ưu tú của Trường.`, reaction: { personId: id, emote: 'tim' } };
}
/** Mỗi sáng Thứ 2: trường khác có thể ngỏ lời với một trong những thầy cô giỏi nhất. */
function poachWeek(state: SchoolState): Out {
  if (state.level < P.level || (state.summit.poachedOn && diffDays(state.summit.poachedOn, state.date) < P.cooldown)) return nothing(state);
  const best = state.teachers.filter((t) => isStaff(t) && !t.leaving && !t.suspended && t.stats.chuyenMon >= P.skill).sort((a, b) => b.stats.chuyenMon - a.stats.chuyenMon).slice(0, P.top), key = `${state.date}-${state.seed}`;
  if (best.length === 0 || hashId(key, 653) >= P.chance * (1 + (state.level - P.level) * 0.15)) return nothing(state);
  const t = best[Math.floor(hashId(key, 654) * best.length)]!, rival = rivalOn(state.place, state.date), warned = patch(state, { poachedOn: state.date });
  if (isHonoured(state, t.id) || t.stats.haiLong >= P.calm) return { state: warned, feed: [{ icon: 'nguoi', text: `${t.fullName} từ chối lời mời của ${rival}.`, tone: 'tot' }] };
  const on = addDays(state.date, P.notice[0] + Math.floor(hashId(key, 655) * (P.notice[1] - P.notice[0] + 1))), room = honourLeft(state) > 0 && state.fund >= H.gift;
  const leaving: SchoolState = { ...warned, teachers: warned.teachers.map((x) => (x.id === t.id ? { ...x, leaving: { on, reason: 'truong_khac' as const } } : x)) };
  return { state: enqueueEvent(leaving, { eventId: room ? 'san_chat_xam' : 'san_chat_xam_2', studentIds: [], teacherIds: [t.id], vars: { doi_thu: rival, to: getSubjectGroup(t.subjectGroup).name, ngay: `${on.slice(8)}/${on.slice(5, 7)}` } }), feed: [] };
}
/** Trông vào môi trường của trường: càng hài lòng càng dễ ở lại. */
export function trustSchool(state: SchoolState, id: string): SchoolState {
  const t = byId(state, id);
  if (!t) return state;
  if (hashId(id + state.date, 656) >= (t.stats.haiLong / 100) * P.trust) return postNotice(state, 'v5t_ra_di', newRng(state, 657), { teacherId: id });
  return { ...state, teachers: state.teachers.map((x) => (x.id === id ? { ...x, leaving: null, unhappyDays: 0, stats: { ...x.stats, haiLong: clamp(x.stats.haiLong + 4, 0, 100) }, notes: noted(x, state.date, 'Từ chối lời mời của trường khác để ở lại.') } : x)) };
}
/** Người mang danh hiệu dần yên tâm với trường hơn. */
const honourWeek = (state: SchoolState): SchoolState => (Object.keys(state.summit.honoured).length === 0 ? state : { ...state, teachers: state.teachers.map((t) => (isHonoured(state, t.id) && t.stats.haiLong < 78 ? { ...t, stats: { ...t.stats, haiLong: t.stats.haiLong + H.weekly } } : t)) });

/** Mỗi sáng: `teaching` là hôm nay có dạy, `monday` là đầu tuần học. */
export function staffLegacyMorning(state: SchoolState, teaching: boolean, monday: boolean): Out {
  if (!teaching) return nothing(state);
  const taught = mentorDay(state), written = bookDay(taught.state), calm = monday ? honourWeek(written.state) : written.state, asked = monday ? poachWeek(calm) : nothing(calm);
  return { state: asked.state, feed: [...taught.feed, ...written.feed, ...asked.feed] };
}
