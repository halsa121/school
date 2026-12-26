import { warmTie } from './relations';
import { bestHall } from './campusCore';
import { getSociety, type SocietyDef } from '../data/societies';
import { SCORED_SUBJECTS, getSubject } from '../data/subjects';
import type { FeedItem, ISODate, SchoolState, ScoredSubjectId, Society, SocietyBudget, SocietyId, Student, Teacher } from '../types';
import { addDays, diffDays, formatDate } from '../utils/date';
import { clamp, formatVND } from '../utils/format';
import { spend, type ActionResult } from './actions';
import { clusterMedals, provinceAwards } from './contests';
import { teamDay } from './teamCore';
import { postNotice } from './eventsEngine';
import { conductOf, standingOf } from './grades';
import { hashId } from './hash';
import { bestOf, noticeStudy } from './insight';
import { bestRoom, isAbsent } from './learning';
import { postHolder } from './posts';
import { newRng } from './rng';
import { S, activeSocieties, advisorOf, foundedSocieties, societiesOfStudent, societyBudget, societyOn, societyPower, societySalt, subjectIndexes } from './societyCore';
import { weekdayIndex } from './timetable';
import { roleStatus } from './workers';
import { ROOM_DEFS } from '../data/rooms';
import { withReputation, spreadWord } from './fame';

type Out = { state: SchoolState; feed: FeedItem[] };
const gradeOf = (s: Pick<Student, 'classId'>): number => Number(s.classId?.slice(0, 2) ?? 0);

// ---------------------------------------------------------------------------
// Ngày hội và mùa sinh hoạt
// ---------------------------------------------------------------------------

/** Ngày hội Câu lạc bộ: Thứ 6 của tuần thứ hai tháng 9. */
export function fairDay(year: number): ISODate { let day = `${year}-09-08`; while (weekdayIndex(day) !== 4) day = addDays(day, 1); return day; }
/** Từ sau ngày hội tới hết tháng 5 thì các câu lạc bộ họp đều. */
export const inSeason = (date: ISODate): boolean => { const month = Number(date.slice(5, 7)); return month <= 5 || month >= 10 || (month === 9 && date >= fairDay(Number(date.slice(0, 4)))); };

// ---------------------------------------------------------------------------
// Ai hợp với câu lạc bộ nào
// ---------------------------------------------------------------------------

/** Năng khiếu của em đã có dấu hiệu ở nhóm môn này chưa. Chưa bộc lộ thì không ai biết, câu lạc bộ cũng không biết. */
const shownTalent = (s: Student, subjects: readonly ScoredSubjectId[]): boolean => s.insight.stage >= 1 && subjects.includes(bestOf(s));
/** Mức muốn vào: tính cách nền, cá tính, điểm số, năng khiếu đã lộ và chút duyên riêng. Từ `S.first` trở lên thì em tự đăng ký. */
export function interest(s: Student, def: SocietyDef): number {
  const luck = hashId(s.id, societySalt(def.id)), keen = s.traits.filter((t) => def.keen.includes(t)).length;
  const mind = (def.open ? (s.nature.open === def.open ? 0.14 : s.nature.open === 'can_bang' ? 0 : -0.12) : 0.05) + (def.order && s.nature.order === def.order ? 0.08 : 0);
  let marks = 0;
  if (def.subjects.length > 0) {
    const now = standingOf(s), own = def.subjects.map((id) => now.subjects[SCORED_SUBJECTS.indexOf(id)] ?? now.average), top = Math.max(...own);
    marks = clamp((own.reduce((a, b) => a + b, 0) / own.length - now.average) * 0.18, -0.15, 0.25) + (top >= 8 ? 0.12 : 0);
  }
  return luck * 0.85 + keen * 0.55 + mind + marks + (shownTalent(s, def.subjects) ? 0.4 : 0);
}
const signsUp = (s: Student, def: SocietyDef, already: number): boolean => s.classId !== null && already < S.perStudent && interest(s, def) >= (already === 0 ? S.first : S.second);
/** Những em sẽ xin vào nếu câu lạc bộ mở hôm nay, hợp nhất đứng đầu. */
export function volunteers(state: SchoolState, id: SocietyId): Student[] {
  const def = getSociety(id), taken = memberships(state, id);
  return state.students.filter((s) => signsUp(s, def, taken.get(s.id) ?? 0)).map((s) => ({ s, score: interest(s, def) })).sort((a, b) => b.score - a.score).map((x) => x.s);
}
/** Mỗi em đang ở mấy câu lạc bộ, không kể `except`. */
function memberships(state: SchoolState, except?: SocietyId): Map<string, number> {
  const out = new Map<string, number>();
  for (const [id, s] of foundedSocieties(state)) if (id !== except) for (const m of s.members) out.set(m, (out.get(m) ?? 0) + 1);
  return out;
}
export const societyRoom = (state: Pick<SchoolState, 'rooms'>, id: SocietyId) => state.rooms.find((r) => r.type === 'phong_clb' && r.club === id) ?? null;
export const emptyClubRooms = (state: Pick<SchoolState, 'rooms'>) => state.rooms.filter((r) => r.type === 'phong_clb' && !r.club);
/** Số chỗ: theo bậc phòng câu lạc bộ; chưa có phòng thì ngồi nhờ được ít hơn. */
export const societySeats = (state: Pick<SchoolState, 'rooms'>, id: SocietyId): number => { const room = societyRoom(state, id); return room ? ROOM_DEFS.phong_clb.levels[room.level - 1]?.capacity ?? S.base : S.base; };

/** Hợp làm Chủ nhiệm: khối 11, 12, nền nếp, cởi mở và học vững. */
const leadFit = (s: Student): number => s.conduct + standingOf(s).average * 3 + (s.nature.open === 'ngoai' ? 8 : 0) + (s.unionSince ? 5 : 0) + s.traits.filter((t) => ['dau_tau_phong_trao', 'lop_truong_guong_mau', 'ro_muc_tieu', 'kheo_ngoai_giao'].includes(t)).length * 8;
export function leaderChoices(state: SchoolState, id: SocietyId): Student[] {
  const mine = new Set(state.societies[id]?.members ?? []), busy = new Set(foundedSocieties(state).flatMap(([k, s]) => (k !== id && s.leaderId ? [s.leaderId] : [])));
  return state.students.filter((s) => mine.has(s.id) && gradeOf(s) >= 11 && !busy.has(s.id) && !s.suspendedUntil).sort((a, b) => leadFit(b) - leadFit(a));
}
const advising = (state: SchoolState, teacherId: string, except?: SocietyId): number => foundedSocieties(state).filter(([id, s]) => id !== except && s.advisorId === teacherId).length;
/** Thầy cô đủ điều kiện cố vấn, hợp nhất đứng đầu. */
export function advisorChoices(state: SchoolState, id: SocietyId): Teacher[] {
  const { advisor } = getSociety(id);
  return state.teachers.filter((t) => !t.suspended && !t.leaving && t.contract.kind !== 'thinh_giang' && !t.contract.coverFor && advising(state, t.id, id) < S.perAdvisor
    && (!advisor.groups || advisor.groups.includes(t.subjectGroup)) && t.stats.chuyenMon >= (advisor.chuyenMon ?? 0) && t.stats.truyenCamHung >= (advisor.truyenCamHung ?? 0))
    .sort((a, b) => advising(state, a.id) - advising(state, b.id) || b.stats.truyenCamHung - a.stats.truyenCamHung);
}

// ---------------------------------------------------------------------------
// Điều kiện thành lập
// ---------------------------------------------------------------------------

export interface Need { text: string; ok: boolean; now: string }
const room = (state: SchoolState, type: Parameters<typeof bestRoom>[1], name: string, from: number): Need => { const at = bestRoom(state, type); return { text: `${name} từ bậc ${from}`, ok: at >= from, now: at > 0 ? `bậc ${at}` : 'chưa xây' }; };
const mark = (name: string, value: number, from: number): Need => ({ text: `${name} từ ${from}`, ok: value >= from, now: String(Math.floor(value)) });
const deed = (state: SchoolState, id: keyof SchoolState['deeds'], text: string, from = 1): Need => { const n = state.deeds[id] ?? 0; return { text, ok: n >= from, now: from > 1 ? `${n}/${from}` : n > 0 ? 'đã có' : 'chưa có' }; };
const people = (text: string, n: number, from: number): Need => ({ text, ok: n >= from, now: `${n}/${from} em` });
/** Có giải từ cấp Tỉnh ở những môn này. */
const wonIn = (state: SchoolState, ids: readonly ScoredSubjectId[], text: string): Need => { const names = ids.map((id) => ` môn ${getSubject(id).name},`), n = provinceAwards(state).filter((t) => names.some((m) => t.title.includes(m))).length; return { text, ok: n > 0, now: n > 0 ? `${n} giải` : 'chưa có' }; };
/** Điểm từ Khá ở một trong các môn, hoặc năng khiếu đã lộ, hoặc có cá tính hợp. */
const promising = (state: SchoolState, ids: readonly ScoredSubjectId[], traits: readonly string[]): number => state.students.filter((s) => s.classId !== null && (ids.some((id) => (standingOf(s).subjects[SCORED_SUBJECTS.indexOf(id)] ?? 0) >= 6.5) || shownTalent(s, ids) || s.traits.some((t) => traits.includes(t)))).length;
const steadyOthers = (state: SchoolState, id: SocietyId): number => activeSocieties(state).filter(([k, s]) => k !== id && s.steadySince !== null && diffDays(s.steadySince, state.date) >= S.steadyDays).length;

function ownNeeds(state: SchoolState, id: SocietyId): Need[] {
  switch (id) {
    case 'the_thao': return [room(state, 'san_the_duc', 'Sân thể dục', 3)];
    case 'my_thuat': return [room(state, 'phong_doan', 'Phòng Sinh hoạt Đoàn – Hội', 2), people('Có 5 em Hạnh kiểm Tốt tự nguyện đăng ký', volunteers(state, id).filter((s) => conductOf(s.conduct) === 'tot').length, 5)];
    case 'co': return [mark('Hạnh phúc', state.happiness, 75)];
    case 'sach': return [room(state, 'thu_vien', 'Thư viện', 4), hired(state, 'thu_thu', 'Đã tuyển Thủ thư')];
    case 'thien_nguyen': return [{ text: 'Đã bổ nhiệm Giáo viên phụ trách Đoàn', ok: postHolder(state, 'doan') !== null, now: postHolder(state, 'doan')?.fullName ?? 'chưa có ai' }, deed(state, 'lao_dong', 'Đã qua 2 đợt lao động, quyên góp', 2), mark('Uy tín', state.reputation, 60)];
    case 'phat_thanh': return [room(state, 'phong_phat_thanh', 'Phòng Phát thanh Học đường', 4), deed(state, 'tuan_sach', 'Từng có lớp đạt Tuần học Tốt — Sổ đầu bài Sạch')];
    case 'am_nhac': return [deed(state, 'van_nghe', 'Từng dự Hội diễn Văn nghệ liên trường 26/3')];
    case 'ky_nang': return [{ ...room(state, 'phong_y_te', 'Phòng Y tế', 1), text: 'Có Phòng Y tế' }, hired(state, 'y_te', 'Đã tuyển Nhân viên Y tế'), room(state, 'phong_tam_ly', 'Phòng Tham vấn Tâm lý', 3), deed(state, 'suc_khoe', 'Đã tổ chức Diễn tập chữa cháy hoặc Khám sức khỏe')];
    case 'nau_an': {
      const clean = state.foodFault === null || diffDays(state.foodFault, state.date) >= 365, canteen = bestRoom(state, 'can_tin');
      return [{ text: 'Căn tin từ bậc 5, hoặc có Nhà ăn Ký túc xá', ok: canteen >= 5 || hasDormHall(state), now: canteen > 0 ? `bậc ${canteen}` : 'chưa xây' }, deed(state, 'hoi_cho', 'Từng mở Hội chợ Ẩm thực hoặc gói bánh chưng'), { text: 'Một năm qua không bị lập biên bản vệ sinh thực phẩm', ok: clean, now: clean ? 'sạch' : `bị ngày ${formatDate(state.foodFault ?? state.date)}` }];
    }
    case 'truyen_thong': return [room(state, 'lab_tin', 'Phòng Tin học', 5), mark('Truyền miệng khu phố', state.wordOfMouth, 70)];
    case 'vu_dao': { const yard = bestRoom(state, 'san_the_duc'), union = bestRoom(state, 'phong_doan'); return [{ text: 'Sân thể dục hoặc Phòng Đoàn – Hội từ bậc 6', ok: yard >= 6 || union >= 6, now: `bậc ${yard} và ${union}` }, mark('Hạnh phúc', state.happiness, 80), people2('Có 2 câu lạc bộ khác hoạt động đều trọn một học kỳ', steadyOthers(state, id), 2)]; }
    case 'tranh_bien': { const bell = (state.deeds.chuong_vang ?? 0) > 0, prize = wonIn(state, ['van', 'su', 'anh'], ''); return [{ text: 'Đã có lớp Tổ hợp Xã hội', ok: Object.values(state.combos).includes('xa_hoi'), now: Object.values(state.combos).includes('xa_hoi') ? 'đã có' : 'chưa có' }, { text: 'Từng thắng Rung chuông vàng, hoặc có giải cấp Tỉnh môn Văn, Sử, Anh', ok: bell || prize.ok, now: bell ? 'đã thắng' : prize.now }]; }
    case 'ngoai_ngu': return [deed(state, 'truc_tuyen', 'Đã giao lưu trực tuyến với trường kết nghĩa'), people('Có 8 em khá Tiếng Anh, đã lộ năng khiếu hoặc mê ngoại ngữ', promising(state, ['anh'], getSociety(id).keen), 8)];
    case 'khkt': return [room(state, 'xuong_cong_nghe', 'Xưởng Thực hành Công nghệ', 4), room(state, 'lab_tin', 'Phòng Tin học', 6), wonIn(state, ['toan', 'ly', 'hoa', 'sinh', 'tin'], 'Có giải cấp Tỉnh môn Tự nhiên hoặc Tin học')];
    case 'lich_su': { const medals = clusterMedals(state).length; return [room(state, 'phong_truyen_thong', 'Phòng Truyền thống', 3), people2('Có 2 khóa cựu học sinh', state.counters.cohorts.length, 2), people2('Có 1 huy chương Giải Cụm Chuyên', medals, 1), mark('Uy tín', state.reputation, 80)]; }
    case 'thien_van': { const court = hasDormCourt(state); return [room(state, 'vuon_sinh_hoc', 'Vườn Sinh học Sân thượng', 5), { text: 'Khu Ký túc xá có Sân chơi nội khu', ok: court, now: court ? 'đã có' : 'chưa có' }, mark('Hạnh phúc', state.happiness, 82), people('Có 10 em khá Tự nhiên, Địa lý hoặc đã lộ năng khiếu', promising(state, ['ly', 'hoa', 'sinh', 'dia'], []), 10)]; }
  }
}
const people2 = (text: string, n: number, from: number): Need => ({ text, ok: n >= from, now: `${n}/${from}` });
const hired = (state: SchoolState, role: 'thu_thu' | 'y_te', text: string): Need => { const n = roleStatus(state, role).staff.length; return { text, ok: n > 0, now: n > 0 ? 'đã có' : 'chưa có' }; };
/** Khu Ký túc xá trên đất riêng đã có nhà ăn, sân chơi chưa. */
export const hasDormHall = (state: SchoolState): boolean => bestHall(state, 'nha_an') > 0;
export const hasDormCourt = (state: SchoolState): boolean => bestHall(state, 'san') > 0;

/** Toàn bộ điều kiện mở một câu lạc bộ, kèm tình trạng hiện tại. */
export function needsOf(state: SchoolState, id: SocietyId): Need[] {
  const def = getSociety(id), choices = advisorChoices(state, id), fans = volunteers(state, id).length, free = emptyClubRooms(state).length;
  return [
    { text: `Trường Cấp ${def.level}`, ok: state.level >= def.level, now: `Cấp ${state.level}` },
    ...ownNeeds(state, id),
    { text: `Cố vấn: ${def.advisor.text.charAt(0).toLocaleLowerCase('vi')}${def.advisor.text.slice(1)}`, ok: choices.length > 0, now: choices.length > 0 ? `${choices.length} người phù hợp` : 'chưa có ai' },
    people(`Từ ${S.least} em muốn tham gia`, fans, S.least),
    ...(def.roomless ? [] : [{ text: 'Còn Phòng câu lạc bộ trống', ok: free > 0, now: free > 0 ? `${free} phòng` : 'chưa có' }]),
    { text: `Tiền sắm đồ ${formatVND(def.fee)}`, ok: state.fund >= def.fee, now: state.fund >= def.fee ? 'đủ' : 'chưa đủ' },
  ];
}
export const canFound = (state: SchoolState, id: SocietyId): boolean => !state.societies[id] && state.level >= getSociety(id).level && needsOf(state, id).every((n) => n.ok);

// ---------------------------------------------------------------------------
// Thành lập, điều hành
// ---------------------------------------------------------------------------

const fail = (state: SchoolState, message: string): ActionResult => ({ state, ok: false, message });
const edit = (state: SchoolState, id: SocietyId, change: Partial<Society>): SchoolState => { const s = state.societies[id]; return s ? { ...state, societies: { ...state.societies, [id]: { ...s, ...change } } } : state; };

/** Mở câu lạc bộ. Phòng câu lạc bộ đang trống được giao cho câu lạc bộ này, từ đó thành phòng riêng. */
export function foundSociety(state: SchoolState, id: SocietyId, options: { roomId?: string | null; advisorId?: string } = {}): ActionResult {
  const def = getSociety(id);
  if (state.societies[id]) return fail(state, `${def.name} đã thành lập rồi.`);
  const missing = needsOf(state, id).find((n) => !n.ok);
  if (missing) return fail(state, `Chưa đủ điều kiện: ${missing.text.charAt(0).toLocaleLowerCase('vi')}${missing.text.slice(1)}.`);
  const free = emptyClubRooms(state), home = options.roomId ? free.find((r) => r.id === options.roomId) : free[0];
  if (options.roomId && !home) return fail(state, 'Phòng này đã có câu lạc bộ khác.');
  const choices = advisorChoices(state, id), advisor = choices.find((t) => t.id === options.advisorId) ?? choices[0];
  if (!advisor) return fail(state, 'Chưa có thầy cô nào nhận cố vấn.');
  const rooms = home ? state.rooms.map((r) => (r === home ? { ...r, club: id } : r)) : state.rooms;
  const members = volunteers(state, id).slice(0, societySeats({ rooms }, id)).map((s) => s.id);
  const base: SchoolState = {
    ...spend(state, 'su_kien', `Thành lập ${def.name}`, def.fee), rooms, clubs: state.clubs.filter((c) => c !== def.replaces),
    societies: { ...state.societies, [id]: { since: state.date, advisorId: advisor.id, leaderId: null, members, budget: 'vua', paused: [], steadySince: state.date, sessions: 0 } },
  };
  const next = checked(edit(base, id, { leaderId: leaderChoices(base, id)[0]?.id ?? null }), id);
  return { state: postNotice(next, 'clb_thanh_lap', newRng(state, 71), { studentId: next.societies[id]?.leaderId ?? members[0], teacherId: advisor.id }, { clb: def.name }), ok: true, message: `${def.name} ra mắt với ${members.length} thành viên.` };
}
export function setAdvisor(state: SchoolState, id: SocietyId, teacherId: string): ActionResult {
  const teacher = advisorChoices(state, id).find((t) => t.id === teacherId);
  return teacher && state.societies[id] ? { state: checked(edit(state, id, { advisorId: teacherId }), id), ok: true, message: `${teacher.fullName} nhận cố vấn ${getSociety(id).name}.` } : fail(state, 'Người này chưa nhận cố vấn được.');
}
export function setLeader(state: SchoolState, id: SocietyId, studentId: string): ActionResult {
  const student = leaderChoices(state, id).find((s) => s.id === studentId);
  if (!student) return fail(state, 'Chủ nhiệm phải là thành viên khối 11 hoặc 12.');
  const next = checked(edit(state, id, { leaderId: studentId }), id), name = getSociety(id).name;
  return { state: { ...next, students: next.students.map((s) => (s.id === studentId ? { ...s, notes: [{ date: state.date, text: `Làm Chủ nhiệm ${name}.`, tone: 'tot' as const }, ...s.notes].slice(0, 40) } : s)) }, ok: true, message: `${student.fullName} làm Chủ nhiệm ${name}.` };
}
export const setSocietyBudget = (state: SchoolState, id: SocietyId, budget: SocietyBudget): ActionResult => (state.societies[id] ? { state: edit(state, id, { budget }), ok: true, message: `Đã đổi quỹ sinh hoạt của ${getSociety(id).name}.` } : fail(state, 'Câu lạc bộ chưa thành lập.'));
/** Giao phòng trống cho câu lạc bộ chưa có phòng. */
export function giveRoom(state: SchoolState, id: SocietyId, roomId: string): ActionResult {
  if (!state.societies[id] || societyRoom(state, id)) return fail(state, 'Câu lạc bộ này không cần thêm phòng.');
  if (!emptyClubRooms(state).some((r) => r.id === roomId)) return fail(state, 'Phòng này đã có câu lạc bộ khác.');
  const next = { ...state, rooms: state.rooms.map((r) => (r.id === roomId ? { ...r, club: id } : r)) };
  return { state: checked(next, id), ok: true, message: `${getSociety(id).name} dọn vào phòng mới.` };
}
export function closeSociety(state: SchoolState, id: SocietyId): ActionResult {
  if (!state.societies[id]) return fail(state, 'Câu lạc bộ chưa thành lập.');
  const { [id]: _, ...societies } = state.societies;
  return { state: { ...state, societies, rooms: state.rooms.map((r) => { if (r.club !== id) return r; const { club: __, ...rest } = r; return rest; }), happiness: clamp(state.happiness - 0.5, 0, 100) }, ok: true, message: `${getSociety(id).name} đã giải thể, phòng trả lại cho trường.` };
}

// ---------------------------------------------------------------------------
// Tạm ngưng, hoạt động lại
// ---------------------------------------------------------------------------

/** Câu lạc bộ đang thiếu gì. Cố vấn nghỉ tạm mà có người dạy thay thì không tính là thiếu. */
export function lacks(state: SchoolState, id: SocietyId): string[] {
  const s = state.societies[id];
  if (!s) return [];
  const here = new Map(state.students.map((x) => [x.id, x])), leader = s.leaderId ? here.get(s.leaderId) : undefined, count = s.members.filter((m) => here.has(m)).length;
  return [
    ...(advisorOf(state, s) ? [] : ['Chưa có giáo viên cố vấn']),
    ...(leader && gradeOf(leader) >= 11 ? [] : ['Chưa có Chủ nhiệm câu lạc bộ']),
    ...(count >= S.least ? [] : [`Chỉ còn ${count} thành viên, cần từ ${S.least}`]),
    ...(getSociety(id).roomless || societyRoom(state, id) ? [] : ['Chưa có phòng sinh hoạt']),
  ];
}
function checked(state: SchoolState, id: SocietyId): SchoolState {
  const s = state.societies[id], paused = lacks(state, id);
  if (!s || (paused.length === s.paused.length && paused.every((p, i) => p === s.paused[i]))) return state;
  return edit(state, id, { paused, steadySince: paused.length > 0 ? null : s.steadySince ?? state.date });
}
/** Mỗi sáng trong mùa sinh hoạt: ai thiếu cố vấn, Chủ nhiệm hay thành viên thì tạm ngưng, đủ lại thì chạy tiếp. */
export function reviewSocieties(state: SchoolState): Out {
  const list = foundedSocieties(state), feed: FeedItem[] = [];
  if (list.length === 0 || !inSeason(state.date)) return { state, feed };
  let next = state;
  for (const [id, before] of list) {
    next = checked(next, id);
    const now = next.societies[id];
    if (!now || now === before) continue;
    if (now.paused.length > 0 && before.paused.length === 0) { feed.push({ icon: 'le', text: `${getSociety(id).name} tạm ngưng: ${now.paused[0]?.toLocaleLowerCase('vi')}.`, tone: 'xau' }); next = postNotice(next, 'clb_tam_ngung', newRng(next, 72), {}, { clb: getSociety(id).name }); }
    else if (now.paused.length === 0 && before.paused.length > 0) feed.push({ icon: 'le', text: `${getSociety(id).name} hoạt động trở lại.`, tone: 'tot' });
  }
  return { state: next, feed };
}

/** Ngày hội Câu lạc bộ: cả trường đăng ký lại từ đầu, mỗi em nhiều nhất hai nơi; nơi nào thiếu Chủ nhiệm thì các em bầu luôn. */
export function societyFair(state: SchoolState): Out {
  const list = foundedSocieties(state);
  if (list.length === 0) return { state, feed: [] };
  const wanted = new Map<SocietyId, { id: string; score: number }[]>(list.map(([id]) => [id, []]));
  for (const s of state.students) {
    if (s.classId === null) continue;
    const ranked = list.map(([id, society]) => ({ id, score: interest(s, getSociety(id)) + (society.members.includes(s.id) ? 0.25 : 0) })).sort((a, b) => b.score - a.score);
    ranked.slice(0, S.perStudent).forEach((r, i) => { if (r.score >= (i === 0 ? S.first : S.second)) wanted.get(r.id)?.push({ id: s.id, score: r.score }); });
  }
  let next = state, joined = 0;
  for (const [id] of list) {
    // Chủ nhiệm cũ còn học thì vẫn ở lại dẫn dắt.
    const kept = next.students.some((s) => s.id === next.societies[id]?.leaderId) ? next.societies[id]?.leaderId ?? null : null;
    const picked = (wanted.get(id) ?? []).sort((a, b) => b.score - a.score).map((x) => x.id).filter((x) => x !== kept).slice(0, societySeats(state, id) - (kept ? 1 : 0)), members = kept ? [kept, ...picked] : picked;
    joined += members.length;
    next = edit(next, id, { members, leaderId: kept });
    if (!kept) next = edit(next, id, { leaderId: leaderChoices(next, id)[0]?.id ?? null });
  }
  const people = new Set(foundedSocieties(next).flatMap(([, s]) => s.members)).size, lead = foundedSocieties(next).find(([, s]) => s.leaderId);
  next = { ...next, happiness: clamp(next.happiness + 0.6, 0, 100) };
  return { state: postNotice(next, 'clb_ngay_hoi', newRng(state, 73), { studentId: lead?.[1].leaderId ?? undefined }, { so: String(people), clb: lead ? getSociety(lead[0]).name : '' }), feed: [{ icon: 'le', text: `Ngày hội Câu lạc bộ: ${people} em đăng ký ${joined} chỗ ở ${list.length} câu lạc bộ.`, tone: 'tot' }] };
}

// ---------------------------------------------------------------------------
// Buổi sinh hoạt hằng tuần
// ---------------------------------------------------------------------------

/** Những câu lạc bộ họp hôm nay. */
export const meetingToday = (state: Pick<SchoolState, 'societies' | 'date'>): SocietyId[] => (inSeason(state.date) ? activeSocieties(state).map(([id]) => id).filter((id) => getSociety(id).weekday === weekdayIndex(state.date)) : []);
/** Em nào vắng buổi này: nghỉ học, hoặc trùng ca ôn đội tuyển. */
export const attendees = (state: SchoolState, id: SocietyId): Student[] => { const mine = new Set(state.societies[id]?.members ?? []); return state.students.filter((s) => mine.has(s.id) && !isAbsent(state, s) && !coaching(state, s)); };
/** Đang ôn đội tuyển chiều nay thì được miễn buổi sinh hoạt trùng giờ. */
const coaching = (state: SchoolState, s: Student): boolean => teamDay(state).train.has(s.id);

export function meetSocieties(state: SchoolState): Out {
  const today = meetingToday(state);
  return today.length === 0 ? { state, feed: [] } : { state: today.reduce(holdSession, state), feed: [] };
}
function holdSession(state: SchoolState, id: SocietyId): SchoolState {
  const def = getSociety(id), here = attendees(state, id), society = state.societies[id];
  if (!society || here.length === 0) return state;
  const power = societyPower(state, id), count = here.length, index = new Map(here.map((s, i) => [s.id, i] as const));
  const warm = S.bond * power * ((S.warm as Partial<Record<SocietyId, number>>)[id] ?? 1), subjects = subjectIndexes(id), points = S.insight * power * ((S.sharp as Partial<Record<SocietyId, number>>)[id] ?? 1);
  // Mỗi buổi chia nhóm lại, nên bạn mới thường là bạn khác lớp, khác khối.
  const step = 1 + (society.sessions % Math.max(1, count - 1));
  const partners = (i: number): string[] => [...new Set(Array.from({ length: Math.min(S.partners, count - 1) }, (_, k) => { const by = ((step + k * 2) % Math.max(1, count - 1)) + 1; return [here[(i + by) % count]?.id, here[(i - by + count) % count]?.id]; }).flat())].filter((x): x is string => x !== undefined && x !== here[i]?.id).slice(0, S.partners);
  const students = state.students.map((s): Student => {
    const at = index.get(s.id);
    if (at === undefined) return s;
    const bond = warm * (s.nature.open === 'noi' && id === 'co' ? S.shyBond : 1) * (id === 'thien_van' && s.lodging ? 1.5 : 1), met = new Set(partners(at)), known = new Set(s.friends.map((f) => f.studentId));
    const friends = s.friends.map((f) => (met.has(f.studentId) ? warmTie(s.id, f, bond) : f));
    for (const m of met) if (!known.has(m) && friends.length < S.friendsMax) friends.push({ studentId: m, affinity: 5 + bond });
    const mastery = subjects.length === 0 ? s.mastery : s.mastery.map((m, i) => (subjects.includes(i) && m < S.ceiling ? m + S.lift * power : m));
    // Dấu hiệu năng khiếu: chỉ môn nào em thật sự có khiếu mới cộng, và chỉ cộng một lần mỗi buổi.
    const talent = subjects.reduce((best, i) => { const t = noticeStudy(s, i, points); return t.insight.points > best.insight.points ? t : best; }, s);
    return { ...s, friends, mastery, insight: talent.insight };
  });
  return { ...edit(state, id, { sessions: society.sessions + 1 }), students, happiness: clamp(state.happiness + S.sessionJoy * power + (def.weekday === 5 ? S.weekendJoy * power * Math.min(1, here.filter((s) => s.lodging).length / 6) : 0), 0, 100) };
}

// ---------------------------------------------------------------------------
// Định kỳ hằng tháng, hằng tuần
// ---------------------------------------------------------------------------

/** Ngày trả lương: chi quỹ sinh hoạt. Ngày này cũng là lúc Truyền thông đăng bản tin tháng. */
export function societyMonth(state: SchoolState): SchoolState {
  if (!inSeason(state.date)) return state;
  const cost = societyBudget(state), paid = cost > 0 ? spend(state, 'su_kien', `Quỹ câu lạc bộ tháng ${Number(state.date.slice(5, 7))}`, cost) : state;
  return societyOn(paid, 'truyen_thong') ? { ...paid, wordOfMouth: spreadWord(paid.wordOfMouth, S.word * societyPower(paid, 'truyen_thong')) } : paid;
}
/** Câu lạc bộ Phát thanh dẫn chào cờ. */
export const flagVoice = (state: SchoolState): SchoolState => (societyOn(state, 'phat_thanh') ? { ...state, reputation: withReputation(state, 0.01 * societyPower(state, 'phat_thanh')) } : state);
/** Thành tích câu lạc bộ ghi vào hồ sơ xét tuyển kết hợp. */
export const societyLines = (state: SchoolState, s: Student): string[] => societiesOfStudent(state, s.id).map((id) => (state.societies[id]?.leaderId === s.id ? `Chủ nhiệm ${getSociety(id).name}` : getSociety(id).name));
