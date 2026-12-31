import { campusSlip } from './campusCore';
import { GAME_CONFIG } from '../config/gameConfig';
import { CLUBS, OFFICER_ROLES, RULES, SPEECH_TOPICS, type RuleDef } from '../data/classLife';
import { academicStartYear } from '../data/calendarVN';
import { SOCIETIES } from '../data/societies';
import { getTrait, sumEffect } from '../data/traits';
import { bellsOf } from './bells';
import { dayKindFor } from './timetable';
import type { ClassId, ClassOfficers, ClubId, ISODate, OfficerRole, RuleId, SchoolState, SpeechTopic, Student } from '../types';
import { addDays, diffDays } from '../utils/date';
import { clamp } from '../utils/format';
import type { ActionResult } from './actions';
import { mean, standingOf } from './grades';
import { lodgerSlip } from './lodging';
import { hashId } from './hash';
import { rippleOf } from './ripples';
import { CLASS_SEATS } from './worldLayout';
import { inSummer } from './review';

/** 12 bàn đôi, ba hàng bốn bàn; hàng đầu là ghế 0–7. */
export const SEATS_PER_CLASS = CLASS_SEATS;
export const FRONT_SEATS = 8;
/** Thiện cảm từ mức này trở xuống là đang xích mích. Bạn mới quen thấp nhất cũng hơn mức này. */
export const CONFLICT_AFFINITY = 4;

type Roster = Pick<SchoolState, 'students'>;
export const classmates = (state: Roster, classId: ClassId): Student[] => state.students.filter((s) => s.classId === classId);
export const affinityOf = (a: Student, bId: string): number | null => a.friends.find((f) => f.studentId === bId)?.affinity ?? null;
export const inConflict = (a: Student, b: Student): boolean => (affinityOf(a, b.id) ?? 100) <= CONFLICT_AFFINITY;

// ---------------------------------------------------------------------------
// Tinh thần học tập
// ---------------------------------------------------------------------------

/** Cộng số ngày hăng hái (dương) hoặc chán nản (âm); hai chiều triệt tiêu nhau. */
export function addDrive(student: Student, days: number, today: ISODate, cap = 30): Student {
  const left = driveDays(student, today);
  const total = Math.round(clamp(left + days, Math.min(-cap, left), Math.max(cap, left)));
  return { ...student, drive: total === 0 ? null : { value: total > 0 ? 1 : -1, until: addDays(today, Math.abs(total)) } };
}
/** Số ngày còn lại, âm = đang chán nản, 0 = bình thường. */
export function driveDays(student: Pick<Student, 'drive'>, today: ISODate): number {
  return student.drive && student.drive.until > today ? student.drive.value * diffDays(today, student.drive.until) : 0;
}

// ---------------------------------------------------------------------------
// Sơ đồ chỗ ngồi
// ---------------------------------------------------------------------------

type Seats = readonly (string | null)[];
/** Bỏ người đã rời lớp, xếp người mới vào ghế trống. */
function fitSeats(seats: Seats | undefined, mates: readonly Student[]): (string | null)[] {
  const ids = new Set(mates.map((s) => s.id));
  const out: (string | null)[] = Array.from({ length: SEATS_PER_CLASS }, (_, i) => { const id = seats?.[i] ?? null; return id && ids.delete(id) ? id : null; });
  for (const id of ids) {
    const free = out.indexOf(null);
    if (free >= 0) out[free] = id;
  }
  return out;
}
/** Mọi lớp đang học đều có sơ đồ khớp danh sách lớp. */
export function ensureSeating(state: SchoolState): SchoolState {
  const byClass = groupByClass(state.students);
  const seating: SchoolState['seating'] = {};
  for (const [classId, mates] of byClass) seating[classId] = fitSeats(state.seating[classId], mates);
  const officers: SchoolState['officers'] = {};
  for (const [classId, mates] of byClass) {
    const kept = Object.entries(state.officers[classId] ?? {}).filter(([role, id]) => OFFICER_ROLES.some((r) => r.id === role) && mates.some((s) => s.id === id));
    if (kept.length > 0) officers[classId] = Object.fromEntries(kept) as ClassOfficers;
  }
  return { ...state, seating, officers };
}
export function groupByClass(students: readonly Student[]): Map<ClassId, Student[]> {
  const map = new Map<ClassId, Student[]>();
  for (const s of students) if (s.classId) { const list = map.get(s.classId); if (list) list.push(s); else map.set(s.classId, [s]); }
  return map;
}

export interface SeatInfo { seat: number; mateId: string | null }
const seatMaps = new WeakMap<object, Map<string, SeatInfo>>();
/** Ghế và bạn cùng bàn của mọi học sinh. */
export function seatMap(seating: SchoolState['seating']): Map<string, SeatInfo> {
  let map = seatMaps.get(seating);
  if (!map) {
    map = new Map();
    for (const seats of Object.values(seating)) seats?.forEach((id, seat) => { if (id) map?.set(id, { seat, mateId: seats[seat ^ 1] ?? null }); });
    seatMaps.set(seating, map);
  }
  return map;
}

/** Đổi chỗ hai ghế, ghế trống cũng được. */
export function swapSeats(state: SchoolState, classId: ClassId, from: number, to: number): ActionResult {
  const seats = state.seating[classId];
  if (!seats || from === to || !(from in seats) || !(to in seats)) return { state, ok: false, message: 'Không đổi được chỗ này.' };
  const next = [...seats];
  [next[from], next[to]] = [next[to] ?? null, next[from] ?? null];
  return { state: { ...state, seating: { ...state.seating, [classId]: next } }, ok: true, message: '' };
}

/** Ghép bạn học tốt với bạn còn yếu, tách người xích mích, đưa em hay ngủ gật và em yếu lên bàn đầu. */
export function smartSeats(mates: readonly Student[]): (string | null)[] {
  const left = [...mates].sort((a, b) => standingOf(b).average - standingOf(a).average || (a.id < b.id ? -1 : 1));
  const pairs: Student[][] = [];
  while (left.length > 0) {
    const strong = left.shift() as Student;
    // Bạn yếu nhất mà không xích mích; bất đắc dĩ mới ngồi cùng người đang giận.
    let at = left.length - 1;
    while (at > 0 && inConflict(strong, left[at] as Student)) at--;
    if (left[at] && inConflict(strong, left[at] as Student)) at = left.length - 1;
    const weak = left.length > 0 ? left.splice(at, 1) : [];
    pairs.push([strong, ...weak]);
  }
  const sleepy = (s: Student) => sumEffect(s.traits, 'slip', (e) => (e.what === 'ngu_gat' ? e.percent : 0));
  const need = (pair: Student[]) => Math.max(...pair.map((s) => sleepy(s) * 0.12 + (10 - standingOf(s).average) * 0.5));
  pairs.sort((a, b) => need(b) - need(a));
  return Array.from({ length: SEATS_PER_CLASS }, (_, i) => pairs[i >> 1]?.[i & 1]?.id ?? null);
}
export function arrangeSeats(state: SchoolState, classIds: readonly ClassId[]): ActionResult {
  const seating = { ...state.seating };
  for (const id of classIds) seating[id] = smartSeats(classmates(state, id));
  return { state: { ...state, seating }, ok: true, message: classIds.length === 1 ? `Đã xếp lại chỗ ngồi lớp ${classIds[0]}.` : `Đã xếp lại chỗ ngồi cho ${classIds.length} lớp.` };
}

// ---------------------------------------------------------------------------
// Ban cán sự
// ---------------------------------------------------------------------------

/** Mức hợp vai của một em, 0,5 (chưa hợp) đến 1,2 (rất hợp). */
export function officerFit(student: Student, role: OfficerRole): number {
  const has = (...ids: string[]) => ids.some((id) => student.traits.includes(id));
  const average = standingOf(student).average;
  const raw = role === 'lop_truong' ? (student.conduct - 45) / 50 + (has('lop_truong_guong_mau') ? 0.35 : 0) + (has('truong_thanh_som', 'hoa_dong', 'dung_gio', 'kheo_ngoai_giao') ? 0.12 : 0) - (has('tram_lang') ? 0.2 : 0)
    : role === 'bi_thu' ? (student.conduct - 55) / 70 + (has('dau_tau_phong_trao') ? 0.35 : 0) + (has('hoa_dong', 'truong_thanh_som', 'lop_truong_guong_mau') ? 0.2 : 0) - (has('tram_lang') ? 0.2 : 0)
    : role === 'lop_pho_hoc_tap' ? (average - 5.5) / 3.5 + (has('hoa_dong') ? 0.2 : 0) + (has('can_cu', 'hoc_gioi_huong_noi') ? 0.15 : 0) - (has('thong_minh_luoi') ? 0.25 : 0)
    : 0.35 + Math.min(0.3, student.friends.filter((f) => f.affinity >= 30).length * 0.08) + (has('dau_tau_phong_trao', 'da_tai_nghe_thuat') ? 0.4 : 0) + (has('cay_hai_cua_lop', 'the_thao') ? 0.2 : 0) - (has('tram_lang') ? 0.25 : 0);
  return clamp(0.5 + raw * 0.7, 0.5, 1.2);
}
export const fitLabel = (fit: number): string => (fit >= 1 ? 'Rất hợp' : fit >= 0.75 ? 'Hợp' : 'Còn non');

/** Tác dụng của một chức vụ ở lớp này; 0 = chưa có người. */
export function officerPower(state: Pick<SchoolState, 'officers' | 'students'> & Partial<Pick<SchoolState, 'life' | 'date'>>, classId: ClassId, role: OfficerRole, mates: readonly Student[]): number {
  const id = state.officers[classId]?.[role];
  const student = id ? mates.find((s) => s.id === id) : undefined;
  return student ? clamp(officerFit(student, role) + (state.date ? rippleOf({ date: state.date, life: state.life }, 'can_su', classId) : 0), 0, 1.4) : 0;
}

export function appointOfficer(state: SchoolState, classId: ClassId, role: OfficerRole, studentId: string | null): ActionResult {
  const name = OFFICER_ROLES.find((r) => r.id === role)?.name ?? '';
  const current: ClassOfficers = { ...state.officers[classId] };
  if (studentId === null) {
    delete current[role];
    return { state: { ...state, officers: { ...state.officers, [classId]: current } }, ok: true, message: `Đã miễn nhiệm ${name} lớp ${classId}.` };
  }
  const student = classmates(state, classId).find((s) => s.id === studentId);
  if (!student) return { state, ok: false, message: 'Em này không học lớp đó.' };
  for (const key of Object.keys(current) as OfficerRole[]) if (current[key] === studentId) delete current[key];
  current[role] = studentId;
  return {
    state: { ...state, officers: { ...state.officers, [classId]: current }, students: state.students.map((s) => (s.id === studentId ? { ...s, notes: [{ date: state.date, text: `Nhận nhiệm vụ ${name} lớp ${classId}.`, tone: 'tot' as const }, ...s.notes].slice(0, 40) } : s)) },
    ok: true, message: `${student.fullName} làm ${name} lớp ${classId}.`, reaction: { personId: studentId, emote: 'cham_than' },
  };
}
/** Bầu nhanh: mỗi chức vụ chọn em hợp nhất còn lại. */
export function electOfficers(state: SchoolState, classIds: readonly ClassId[]): ActionResult {
  const officers = { ...state.officers };
  for (const classId of classIds) {
    const pool = classmates(state, classId), chosen: ClassOfficers = {};
    for (const { id: role } of OFFICER_ROLES) {
      const best = pool.filter((s) => !Object.values(chosen).includes(s.id)).sort((a, b) => officerFit(b, role) - officerFit(a, role))[0];
      if (best) chosen[role] = best.id;
    }
    officers[classId] = chosen;
  }
  return { state: { ...state, officers }, ok: true, message: classIds.length === 1 ? `Lớp ${classIds[0]} đã bầu xong ban cán sự.` : `Đã bầu ban cán sự cho ${classIds.length} lớp.` };
}

// ---------------------------------------------------------------------------
// Nội quy, chủ đề dưới cờ
// ---------------------------------------------------------------------------

const C = GAME_CONFIG.rules;
/** Học kỳ của một ngày; mùa hè tính cho học kỳ I sắp tới. */
export function termKey(date: ISODate): string {
  const month = Number(date.slice(5, 7)), year = academicStartYear(date);
  return month >= 6 && month <= 8 ? `${year + 1}-1` : `${year}-${month >= 9 ? 1 : 2}`;
}
/** Vì sao chưa đổi được nội quy lúc này; `null` = đổi được. */
export function rulesProblem(state: Pick<SchoolState, 'level' | 'rulesTerm' | 'date'>): string | null {
  if (state.level < C.minLevel) return `Mở khóa ở Cấp ${C.minLevel}.`;
  return state.rulesTerm === termKey(state.date) ? 'Nội quy đã chốt cho học kỳ này, đầu học kỳ sau mới đổi được.' : null;
}
/** Đầu học kỳ (tháng 9, tháng 1) mà chưa chốt nội quy. */
export const rulesPending = (state: Pick<SchoolState, 'level' | 'rulesTerm' | 'date'>): boolean => ['09', '01'].includes(state.date.slice(5, 7)) && rulesProblem(state) === null;
/** Chốt nội quy và chính sách cho cả học kỳ. */
export function setRules(state: SchoolState, rules: readonly RuleId[]): ActionResult {
  const problem = rulesProblem(state);
  if (problem) return { state, ok: false, message: problem };
  const locked = RULES.find((r) => rules.includes(r.id) && state.level < r.level);
  if (locked) return { state, ok: false, message: `${locked.name} mở ở Cấp ${locked.level}.` };
  const chosen = RULES.filter((r) => rules.includes(r.id)).map((r) => r.id);
  const next = { ...state, rules: chosen, rulesTerm: termKey(state.date) };
  return { state: next, ok: true, message: chosen.length > 0 ? `Đã chốt ${chosen.length} nội quy cho học kỳ này.` : 'Học kỳ này không áp dụng nội quy riêng nào.' };
}
export const ruleTotal = (state: Pick<SchoolState, 'rules'>, key: { [K in keyof RuleDef]: RuleDef[K] extends number ? K : never }[keyof RuleDef]): number => RULES.reduce((sum, r) => (state.rules.includes(r.id) ? sum + r[key] : sum), 0);

// ---------------------------------------------------------------------------
// Nhóm sinh hoạt buổi chiều
// ---------------------------------------------------------------------------

/** Số nhóm được mở cùng lúc ở cấp trường này. */
export const clubSlots = (level: number): number => GAME_CONFIG.clubs.max + GAME_CONFIG.clubs.more.filter((l) => level >= l).length;
export function toggleClub(state: SchoolState, club: ClubId): ActionResult {
  const { minLevel } = GAME_CONFIG.clubs, max = clubSlots(state.level), name = CLUBS.find((c) => c.id === club)?.name ?? '';
  if (state.clubs.includes(club)) return { state: { ...state, clubs: state.clubs.filter((c) => c !== club) }, ok: true, message: `Nhóm ${name} tạm nghỉ.` };
  if (state.level < minLevel) return { state, ok: false, message: `Mở khóa ở Cấp ${minLevel}.` };
  const official = SOCIETIES.find((s) => s.replaces === club && state.societies[s.id]);
  if (official) return { state, ok: false, message: `${official.name} đã thay cho nhóm này.` };
  if (state.clubs.length >= max) return { state, ok: false, message: `Trường chỉ đủ chỗ cho ${max} nhóm mỗi chiều.` };
  return { state: { ...state, clubs: [...state.clubs, club] }, ok: true, message: `Nhóm ${name} bắt đầu sinh hoạt từ chiều nay.` };
}
/** Các em trong nhóm; nhóm Đôi bạn cùng tiến trả về từng cặp: em khá trước, em yếu sau. */
/** Giờ sinh hoạt nhóm: 45 phút sau giờ tan học những ngày học cả ngày. */
/** 45 phút sau tan học, ai có việc thì còn nán lại trường. */
export const stayTime = (state: Pick<SchoolState, 'seed' | 'place' | 'date' | 'saturdayMorningClasses'>, minute: number): boolean => minute >= bellsOf(state).leave && minute < bellsOf(state).leave + 45 && !inSummer(state.date) && dayKindFor(state, state.date) === 'school';
export const clubTime = (state: Pick<SchoolState, 'seed' | 'place' | 'date' | 'saturdayMorningClasses' | 'clubs'>, minute: number): boolean => state.clubs.length > 0 && stayTime(state, minute);
const CLUB_KEEN: Readonly<Record<Exclude<ClubId, 'doi_ban'>, { traits: readonly string[]; salt: number; lean?: Student['potential']['lean'] }>> = {
  van_nghe: { traits: ['da_tai_nghe_thuat', 'dau_tau_phong_trao'], salt: 61 }, the_thao: { traits: ['the_thao'], salt: 62 },
  // Nhóm Tranh biện nhận cả em nói giỏi lẫn em muốn hết run.
  tranh_bien: { traits: ['so_len_bang', 'hay_tui_than', 'kheo_ngoai_giao'], salt: 179 }, ngoai_ngu: { traits: ['uoc_mo_du_hoc'], salt: 180, lean: 'xa_hoi' }, khoa_hoc: { traits: ['thuc_hanh'], salt: 181, lean: 'tu_nhien' },
};
export function clubMembers(state: Pick<SchoolState, 'students'>, club: ClubId): Student[] {
  const out: Student[] = [];
  for (const mates of groupByClass(state.students).values()) {
    if (club === 'doi_ban') {
      const ranked = [...mates].sort((a, b) => standingOf(b).average - standingOf(a).average || (a.id < b.id ? -1 : 1)), pairs = Math.floor(mates.length / 4);
      for (let i = 0; i < pairs; i++) out.push(ranked[i] as Student, ranked[ranked.length - 1 - i] as Student);
    } else {
      const { traits, salt, lean } = CLUB_KEEN[club], keen = (s: Student) => s.traits.some((t) => traits.includes(t));
      // Em mê thật được vào trước, còn chỗ mới tới em đi theo bạn.
      out.push(...[...mates.filter(keen), ...mates.filter((s) => !keen(s) && hashId(s.id, salt) < (lean && s.potential.lean === lean ? 0.35 : 0.2))].slice(0, 8));
    }
  }
  return out;
}

export const activeSpeech = (state: Pick<SchoolState, 'speech' | 'date'>): SpeechTopic | null => (state.speech?.month === state.date.slice(0, 7) ? state.speech.topic : null);
/** Tháng học này chưa chọn chủ đề phát biểu dưới cờ. */
export const speechPending = (state: Pick<SchoolState, 'speech' | 'date'>): boolean => {
  const month = Number(state.date.slice(5, 7));
  return (month >= 9 || month <= 5) && activeSpeech(state) === null;
};
export function chooseSpeech(state: SchoolState, topic: SpeechTopic): ActionResult {
  if (!speechPending(state)) return { state, ok: false, message: 'Tháng này đã chọn chủ đề rồi.' };
  const def = SPEECH_TOPICS.find((t) => t.id === topic);
  return { state: { ...state, speech: { month: state.date.slice(0, 7), topic } }, ok: true, message: `Chủ đề dưới cờ tháng ${Number(state.date.slice(5, 7))}: ${def?.name ?? ''}.` };
}

// ---------------------------------------------------------------------------
// Chuyện nhỏ hằng ngày
// ---------------------------------------------------------------------------

/** Hôm nay em có ngủ gật hay đi muộn không; cùng ngày luôn cho cùng kết quả. */
export function slipOf(state: Pick<SchoolState, 'date' | 'policies' | 'seating' | 'campus' | 'students'>, student: Student): 'ngu_gat' | 'di_muon' | null {
  const chance = (what: 'ngu_gat' | 'di_muon') => 1 + sumEffect(student.traits, 'slip', (e) => (e.what === what ? e.percent : 0)) + lodgerSlip(student, what) + (student.lodging?.site ? campusSlip(state, student, what) : 0);
  const front = (seatMap(state.seating).get(student.id)?.seat ?? 99) < FRONT_SEATS;
  if (hashId(student.id + state.date, 21) * 100 < chance('di_muon') ) return 'di_muon';
  if (hashId(student.id + state.date, 22) * 100 < chance('ngu_gat') * (front ? 0.5 : 1) * (state.policies.dien_thoai === 'thu' ? 0.7 : 1)) return 'ngu_gat';
  return null;
}

/** Thiện cảm trung bình giữa các bạn trong trường. */
export const averageAffinity = (students: readonly Student[]): number => mean(students.flatMap((s) => s.friends.map((f) => f.affinity)));
/** Hạnh phúc cộng thêm nhờ cá tính học sinh, tính trung bình mỗi lớp. */
export function classJoy(mates: readonly Student[], canteen = true): number {
  let total = 0;
  for (const s of mates) for (const id of s.traits) for (const e of getTrait(id).effects) if (e.kind === 'joy') total += e.value; else if (e.kind === 'canteen') total += canteen ? e.value : -e.value;
  return total;
}
