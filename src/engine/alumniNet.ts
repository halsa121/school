import { GAME_CONFIG } from '../config/gameConfig';
import { academicStartYear } from '../data/calendarVN';
import { getMajor, getUniversity } from '../data/universities';
import type { Alumni, FeedItem, SchoolState, Student, SubjectGroup, Teacher } from '../types';
import { addDays } from '../utils/date';
import { clamp, formatVND } from '../utils/format';
import type { ActionResult } from './actions';
import { addDrive } from './classLife';
import { postNotice } from './eventsEngine';
import { hashId } from './hash';
import { rents, strapped } from './lodging';
import { expectedSalary, generateTeacherCandidates } from './recruitment';
import { newRng } from './rng';

const N = GAME_CONFIG.alumniNet;

// ---------------------------------------------------------------------------
// Quỹ Học bổng Cựu học sinh: sổ riêng, không lẫn vào ngân quỹ trường
// ---------------------------------------------------------------------------

/** Đầu mỗi quý, người thành đạt góp vào quỹ. */
export function alumniGifts(state: SchoolState): { state: SchoolState; feed: FeedItem[] } {
  if (state.level < N.minLevel || !['01', '04', '07', '10'].includes(state.date.slice(5, 7))) return { state, feed: [] };
  const gifts = new Map<string, number>();
  for (const a of state.alumni) if (a.successful && hashId(a.studentId + state.date, 490) < N.share) gifts.set(a.studentId, Math.round(1 + hashId(a.studentId + state.date, 491) * N.gift) * 1_000_000);
  if (gifts.size === 0) return { state, feed: [] };
  const total = [...gifts.values()].reduce((sum, n) => sum + n, 0);
  return {
    state: { ...state, alumni: state.alumni.map((a) => { const n = gifts.get(a.studentId); return n ? { ...a, donatedTotal: a.donatedTotal + n } : a; }), alumniFund: { balance: state.alumniFund.balance + total, log: [{ on: state.date, amount: total, text: `${gifts.size} cựu học sinh góp quỹ` }, ...state.alumniFund.log].slice(0, 40) } },
    feed: [{ icon: 'nguoi', text: `Quỹ Học bổng Cựu học sinh nhận ${formatVND(total)} từ ${gifts.size} người.`, tone: 'tot' }],
  };
}

export type AidReason = 'thu_khoa' | 'vuot_kho';
/** Thủ khoa đầu vào của khối 10 năm nay; sổ cũ chưa ghi thì lấy em có điểm đầu vào cao nhất. */
export function topEntrant(state: Pick<SchoolState, 'students'>): Student | null {
  const fresh = state.students.filter((s) => s.classId?.startsWith('10'));
  return fresh.find((s) => s.topEntry) ?? fresh.reduce<Student | null>((best, s) => (!best || s.entryAverage > best.entryAverage ? s : best), null);
}
const reasonFor = (s: Student, top: Student | null): AidReason | null => (s.id === top?.id ? 'thu_khoa' : s.family.backgroundId === 'vuot_kho' || strapped(s) ? 'vuot_kho' : null);
export const aidReason = (state: Pick<SchoolState, 'students'>, s: Student): AidReason | null => reasonFor(s, topEntrant(state));
export const aidLabel = (s: Student, reason: AidReason): string => (reason === 'thu_khoa' ? 'Thủ khoa đầu vào' : rents(s) ? 'Vượt khó, đang ở trọ' : 'Vượt khó');
/** Các em xét được học bổng học kỳ này: Thủ khoa trước, rồi em vượt khó đang ở trọ, rồi em học khá hơn. */
export function aidList(state: SchoolState): { student: Student; reason: AidReason }[] {
  const top = topEntrant(state);
  return state.students.flatMap((student) => { const reason = student.classId && (student.aidUntil ?? '') <= state.date ? reasonFor(student, top) : null; return reason ? [{ student, reason }] : []; })
    .sort((a, b) => Number(b.reason === 'thu_khoa') - Number(a.reason === 'thu_khoa') || Number(rents(b.student)) - Number(rents(a.student)) || b.student.conduct - a.student.conduct || (a.student.id < b.student.id ? -1 : 1));
}
export const amountOf = (reason: AidReason): number => N.award[reason];
export function grantAid(state: SchoolState, ids: readonly string[]): ActionResult {
  if (state.level < N.minLevel) return { state, ok: false, message: `Mở khóa ở Cấp ${N.minLevel}.` };
  let left = state.alumniFund.balance;
  const chosen = aidList(state).filter(({ student, reason }) => { if (!ids.includes(student.id) || left < amountOf(reason)) return false; left -= amountOf(reason); return true; });
  if (chosen.length === 0) return { state, ok: false, message: ids.length > 0 && aidList(state).some((x) => ids.includes(x.student.id)) ? 'Quỹ chưa đủ một suất.' : 'Em chưa thuộc diện xét học bổng, hoặc đã nhận trong học kỳ này.' };
  const got = new Map(chosen.map((c) => [c.student.id, c.reason])), until = addDays(state.date, N.termDays);
  const students = state.students.map((s): Student => {
    const reason = got.get(s.id);
    return reason ? { ...addDrive(s, N.driveDays, state.date, N.driveDays), aidUntil: until, fondness: clamp(s.fondness + 5, 0, 100), notes: [{ date: state.date, text: `Nhận Học bổng Cựu học sinh ${formatVND(amountOf(reason))}.`, tone: 'tot' as const }, ...s.notes].slice(0, 40) } : s;
  });
  const [first] = chosen, amount = state.alumniFund.balance - left;
  return {
    state: { ...state, students, happiness: clamp(state.happiness + Math.min(1, chosen.length * 0.1), 0, 100), alumniFund: { balance: left, log: [{ on: state.date, amount: -amount, text: chosen.length === 1 ? `Học bổng cho ${first?.student.fullName}` : `${chosen.length} suất học bổng` }, ...state.alumniFund.log].slice(0, 40) } },
    ok: true, message: chosen.length === 1 ? `${first?.student.fullName} nhận ${formatVND(amount)} từ Quỹ Cựu học sinh.` : `Trao ${chosen.length} suất, tổng ${formatVND(amount)}.`,
  };
}

// ---------------------------------------------------------------------------
// Cựu học sinh trở về làm giáo viên
// ---------------------------------------------------------------------------

const BY_MAJOR: Readonly<Record<string, SubjectGroup>> = { su_pham_toan: 'toan', su_pham_van: 'van', tieu_hoc: 'van', mam_non: 'van', ngon_ngu_anh: 'ngoai_ngu', kinh_te: 'ngoai_ngu', cntt: 'tin_cn', web: 'tin_cn', lich_su: 'khxh', luat: 'khxh', bao_chi: 'van' };
const TEACHING = new Set(['su_pham_toan', 'su_pham_van', 'tieu_hoc', 'mam_non']);
/** Người học ngành sư phạm, trường sư phạm hoặc trường top đầu, đã ra trường cấp ba đủ bốn năm. */
export function canTeach(a: Alumni, year: number): boolean {
  const gone = year - a.graduationYear, major = a.admitted?.major ?? '', school = getUniversity(a.admitted?.school ?? '')?.name ?? a.topUniversity ?? '';
  return a.universityAdmitted && !a.teaching && gone >= N.returnFrom && gone <= N.returnTo && (TEACHING.has(major) || school.includes('Sư phạm') || Boolean(a.topUniversity));
}
const groupFor = (a: Alumni): SubjectGroup => BY_MAJOR[a.admitted?.major ?? ''] ?? ({ tu_nhien: 'khtn', xa_hoi: 'khxh', sang_tao: 'tin_cn', toan_dien: 'toan', the_chat: 'the_chat' } as const)[getMajor(a.admitted?.major ?? '')?.field ?? 'toan_dien'];
/** Hồ sơ xin việc của một cựu học sinh: tuổi trẻ, chuyên môn vừa vững, thương trường và có sức truyền lửa hơn hẳn. */
export function returningTeacher(state: SchoolState, a: Alumni): Teacher | null {
  const group = groupFor(a), base = generateTeacherCandidates(state.seed + Math.floor(hashId(a.studentId, 492) * 1e6), 0, state.place).find((t) => t.subjectGroup === group);
  if (!base) return null;
  const chuyenMon = Math.round(62 + (a.admitted?.total ?? 22) * 0.6 + hashId(a.studentId, 493) * 6);
  const { hairStyle, fringe, hairColor, skin } = a.appearance;
  return {
    ...base, id: `cuu-${a.studentId}`, code: `CHS-${a.graduationYear}`, fullName: a.fullName, gender: a.gender, ethnicity: a.ethnicity, birthDate: a.birthDate, hometown: a.hometown, alumniYear: a.graduationYear,
    stats: { ...base.stats, chuyenMon, truyenCamHung: Math.round(88 + hashId(a.studentId, 494) * 9), haiLong: Math.round(92 + hashId(a.studentId, 495) * 6) }, monthlySalary: expectedSalary(chuyenMon),
    motto: 'Ngày xưa em ngồi bàn thứ ba, dãy cửa sổ.', appearance: { gender: a.gender, hairStyle, fringe, hairColor, skin, outfit: a.gender === 'nu' ? 'gv_ao_dai' : 'gv_so_mi', outfitColor: a.gender === 'nu' ? 'pink' : 'skyTile', accessories: a.appearance.accessories.filter((x) => x === 'kinh') },
  };
}
/** Đầu tháng: một, hai cựu học sinh có thể nộp đơn cùng đợt ứng tuyển. */
export function withReturning(state: SchoolState): SchoolState {
  if (state.level < N.minLevel) return state;
  const year = Number(state.date.slice(0, 4)), month = state.date.slice(0, 7), have = new Set([...state.teachers, ...state.teacherMarket.candidates].map((t) => t.id));
  const keen = state.alumni.filter((a) => canTeach(a, year) && !have.has(`cuu-${a.studentId}`) && hashId(a.studentId + month, 496) < N.returnChance).sort((a, b) => hashId(a.studentId + month, 497) - hashId(b.studentId + month, 497)).slice(0, 2);
  const people = keen.flatMap((a) => returningTeacher(state, a) ?? []);
  return people.length === 0 ? state : { ...state, teacherMarket: { ...state.teacherMarket, candidates: [...people, ...state.teacherMarket.candidates] } };
}
/** Ký hợp đồng xong thì Sổ Cựu học sinh ghi nghề mới. */
export function settleReturning(state: SchoolState, teacher: Teacher): SchoolState {
  if (teacher.alumniYear === undefined) return state;
  const id = teacher.id.slice(4), next: SchoolState = { ...state, alumni: state.alumni.map((a) => (a.studentId === id ? { ...a, teaching: true as const, career: `Giáo viên ${state.name}` } : a)) };
  return postNotice(next, 'cuu_hs_day', newRng(next, 80), { teacherId: teacher.id });
}
/** Số người từng học ở trường và đang đứng lớp tại đây. */
export const returnedCount = (state: Pick<SchoolState, 'teachers'>): number => state.teachers.filter((t) => t.alumniYear !== undefined).length;
export const fundYear = (state: Pick<SchoolState, 'alumniFund' | 'date'>): number => state.alumniFund.log.filter((l) => l.amount > 0 && academicStartYear(l.on) === academicStartYear(state.date)).reduce((sum, l) => sum + l.amount, 0);
