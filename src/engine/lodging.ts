import { GAME_CONFIG } from '../config/gameConfig';
import { getFamilyBackground } from '../data/families';
import { DORM_GRADES, LODGING, type DormGrade } from '../data/lodging';
import { scaleOf } from '../data/provinceScale';
import { ROOM_DEFS, scaled } from '../data/rooms';
import type { FeedItem, Place, SchoolState, Student, Teacher } from '../types';
import { formatVND } from '../utils/format';
import type { ActionResult } from './actions';
import { addDrive } from './classLife';
import { berthOf, keeperOf } from './campusCore';
import { postNotice } from './eventsEngine';
import { standingOf } from './grades';
import { hashId } from './hash';
import { livesFar } from './place';
import { newRng } from './rng';
import { weekdayIndex } from './timetable';

const pick = (list: readonly string[], id: string): string => list[Math.floor(hashId(id, 166) * list.length)] ?? '';

/** Nhà ở tỉnh khác hoặc xã quá xa thì phải thuê trọ gần trường; nhà gần thì ở với gia đình. Đang ở Ký túc xá thì giữ nguyên. */
export function settleHome<T extends Student>(student: T, place: Place, date: string): T {
  const far = livesFar(place, student.hometown), home = getFamilyBackground(student.family.backgroundId);
  // Gia cảnh kể đúng cảnh sống: em xa nhà không thể sáng nào cũng phụ mẹ dọn hàng.
  const now = student.family.detail, fits = far ? home.away.includes(now) : !home.away.includes(now), detail = fits ? now : pick(far ? home.away : home.details, student.id);
  const family = detail === now ? student.family : { ...student.family, detail };
  if (!far) {
    // Em được suất học bổng nội trú thì nhà gần vẫn ở khu Ký túc xá.
    if (!student.lodging || student.lodging.site) return family === student.family ? student : { ...student, family };
    const { lodging: _, ...rest } = student;
    return { ...rest, family } as T;
  }
  return { ...student, family, lodging: student.lodging ?? { kind: 'o_tro', since: date } };
}

/** Tiền trọ và sinh hoạt mỗi tháng gia đình phải gửi lên. */
export function lodgingCost(place: Place, student: Student): number {
  const share = LODGING.price[scaleOf(place.provinceId).group] * LODGING.spend[student.family.backgroundId] * (0.92 + hashId(student.id, 165) * 0.16);
  return Math.round(((LODGING.room + LODGING.living) * share) / 50_000) * 50_000;
}
export const rents = (s: Student): boolean => s.lodging?.kind === 'o_tro';
export const inDorm = (s: Student): boolean => s.lodging?.kind === 'ky_tuc';
/** Ở trọ mà nhà khó khăn: được ưu tiên học bổng, giảm học phí và giường Ký túc xá. */
export const strapped = (s: Student): boolean => rents(s) && (s.family.backgroundId === 'vuot_kho' || s.family.backgroundId === 'tu_lap');

const steady = (s: Student): boolean => s.conduct >= GAME_CONFIG.conduct.tot, shaky = (s: Student): boolean => s.conduct < GAME_CONFIG.conduct.kha;
/** Không ai gọi dậy, không ai nhắc ngủ. Có nền nếp thì đỡ hẳn; ở Ký túc xá có thầy cô Quản nhiệm điểm danh lúc 22:00. */
export function lodgerSlip(s: Student, what: keyof typeof LODGING.slip): number {
  if (!s.lodging) return 0;
  // Ở khu Ký túc xá ngoài trường thì còn tùy phòng tắm, nhà ăn và chỗ trên xe buýt, tính riêng ở campusCore.
  return s.lodging.kind === 'ky_tuc' ? -0.5 : LODGING.slip[what] * (steady(s) ? LODGING.steady : shaky(s) ? LODGING.shaky : 1);
}
/** Xa nhà thì em có ý thức tự lập hơn, em chưa vững dễ trượt dài. */
export function lodgerConduct(state: SchoolState, s: Student): number {
  if (!s.lodging) return 0;
  if (s.lodging.kind === 'ky_tuc') return LODGING.conduct.dorm * (0.5 + ((s.lodging.site ? keeperOf(state) : dormKeeper(state))?.stats.kyLuat ?? 0) / 100);
  return steady(s) ? LODGING.conduct.steady : shaky(s) ? LODGING.conduct.shaky : 0;
}
/** Nhiều em ở trọ Hạnh kiểm chưa vững thì chuyện trốn tiết dễ xảy ra hơn. */
export function lodgerTruancy(students: readonly Student[]): number {
  if (students.length === 0) return 1;
  return 1 + LODGING.truancy * Math.min(1, (students.filter((s) => rents(s) && !steady(s)).length / students.length) * 4);
}

// ---------------------------------------------------------------------------
// Ký túc xá
// ---------------------------------------------------------------------------

export const dormGrade = (level: number): DormGrade => DORM_GRADES[Math.min(DORM_GRADES.length, Math.ceil(level / 2)) - 1] ?? (DORM_GRADES[0] as DormGrade);
/** Giáo viên Quản nhiệm: người nghiêm và đều tay nhất trường. */
export const dormKeeper = (state: Pick<SchoolState, 'teachers'>): Teacher | null => [...state.teachers].filter((t) => !t.suspended).sort((a, b) => b.stats.kyLuat - a.stats.kyLuat || (a.id < b.id ? -1 : 1))[0] ?? null;

export interface Dorm {
  level: number;
  grade: DormGrade;
  beds: number;
  residents: Student[];
  free: number;
  /** Em ở trọ nộp đơn, xếp theo thứ tự ưu tiên; `ok` là đạt điều kiện của hạng. */
  applicants: { student: Student; ok: boolean; priority: boolean }[];
}
export function dormOf(state: Pick<SchoolState, 'rooms' | 'students'>): Dorm | null {
  const rooms = state.rooms.filter((r) => r.type === 'ky_tuc_xa');
  if (rooms.length === 0) return null;
  const level = Math.max(...rooms.map((r) => r.level)), grade = dormGrade(level), beds = rooms.reduce((sum, r) => sum + (ROOM_DEFS.ky_tuc_xa.levels[r.level - 1]?.capacity ?? 0), 0);
  const residents = state.students.filter((s) => inDorm(s) && !s.lodging?.site);
  const applicants = state.students.filter((s) => rents(s) && s.classId !== null && hashId(s.id, 167) >= LODGING.stayOut[s.family.backgroundId]).map((student) => {
    // Suất ưu tiên xét theo mức của hạng Phổ thông.
    const priority = strapped(student), need = priority ? (DORM_GRADES[0] as DormGrade) : grade;
    return { student, priority, ok: student.conduct >= need.conduct && standingOf(student).average >= need.average };
  }).sort((a, b) => Number(b.ok) - Number(a.ok) || Number(b.priority) - Number(a.priority) || b.student.conduct - a.student.conduct);
  return { level, grade, beds, residents, free: beds - residents.length, applicants };
}
/** Phí Ký túc xá thu mỗi tháng: em được suất ưu tiên đóng một nửa. */
export function dormIncome(state: Pick<SchoolState, 'rooms' | 'students'>): number {
  const dorm = dormOf(state);
  if (!dorm) return 0;
  const fee = scaled(GAME_CONFIG.dormIncomePerBed, dorm.level);
  return Math.round(dorm.residents.reduce((sum, s) => sum + (s.lodging?.priority ? 0.5 : 1), 0) * fee / 1000) * 1000;
}

const noted = (s: Student, date: string, text: string, tone: 'tot' | 'xau' | 'trung_tinh'): Student => ({ ...s, notes: [{ date, text, tone }, ...s.notes].slice(0, 40) });
/** Xếp giường cho các em đạt điều kiện, giữ một phần tư số giường cho suất ưu tiên. */
export function admitToDorm(state: SchoolState): ActionResult {
  const dorm = dormOf(state);
  if (!dorm) return { state, ok: false, message: 'Trường chưa có Ký túc xá.' };
  if (dorm.free <= 0) return { state, ok: false, message: 'Ký túc xá đã kín giường.' };
  const passed = dorm.applicants.filter((a) => a.ok);
  if (passed.length === 0) return { state, ok: false, message: dorm.applicants.length > 0 ? 'Chưa đơn nào đạt điều kiện.' : 'Chưa có đơn nào.' };
  const held = Math.round(dorm.beds * LODGING.priority) - dorm.residents.filter((s) => s.lodging?.priority).length;
  const cheap = new Set(passed.filter((a) => a.priority).slice(0, Math.max(0, held)).map((a) => a.student.id)), taken = new Set([...cheap, ...passed.filter((a) => !cheap.has(a.student.id)).map((a) => a.student.id)].slice(0, dorm.free));
  const students = state.students.map((s): Student => (taken.has(s.id)
    ? noted(addDrive({ ...s, lodging: { kind: 'ky_tuc', since: state.date, ...(cheap.has(s.id) ? { priority: true as const } : {}) } }, 3, state.date), state.date, cheap.has(s.id) ? 'Được suất ưu tiên, chuyển từ phòng trọ vào Ký túc xá.' : 'Chuyển từ phòng trọ vào Ký túc xá.', 'tot') : s));
  const next = { ...state, students };
  return { state: dorm.residents.length === 0 ? postNotice(next, 'vao_ky_tuc', newRng(state, 61), { studentId: [...taken][0] }) : next, ok: true, message: `${dorm.applicants.length} em ở trọ nộp đơn, ${taken.size} em được vào Ký túc xá.` };
}

/** Đầu ngày: ai mất chỗ hoặc sa sút nền nếp thì ra trọ; mỗi thứ Hai xét đơn một lượt. */
export function dormDay(state: SchoolState): { state: SchoolState; feed: FeedItem[] } {
  const feed: FeedItem[] = [], dorm = dormOf(state), living = dorm?.residents ?? state.students.filter((s) => inDorm(s) && !s.lodging?.site);
  let next = state;
  const over = [...living].sort((a, b) => b.conduct - a.conduct).slice(dorm?.beds ?? 0), out = new Set([...over, ...living.filter((s) => dorm && s.conduct < DORM_GRADES[0]!.conduct - 8)].map((s) => s.id));
  if (out.size > 0) {
    next = { ...next, students: next.students.map((s) => (out.has(s.id) ? noted({ ...s, lodging: { kind: 'o_tro', since: state.date } }, state.date, dorm && !over.includes(s) ? 'Vi phạm nội quy Ký túc xá nhiều lần, phải ra ở trọ.' : 'Ký túc xá hết chỗ, chuyển ra ở trọ.', 'xau') : s)) };
    feed.push({ icon: 'nguoi', text: `${out.size} em rời Ký túc xá ra ở trọ.`, tone: 'xau' });
  }
  if (dorm && dorm.free > 0 && (dorm.residents.length === 0 || weekdayIndex(state.date) === 0)) {
    const intake = admitToDorm(next);
    if (intake.ok) { next = intake.state; feed.push({ icon: 'nguoi', text: intake.message, tone: 'tot' }); }
  }
  return { state: next, feed };
}

/** Tới hạn tiền trọ: vài em nhà khó khăn lo lắng mất mấy ngày. Có Quỹ vượt khó thì đỡ nhiều. */
export function rentDay(state: SchoolState): SchoolState {
  const chance = state.rules.includes('quy_vuot_kho') ? LODGING.strainHelped : LODGING.strain, month = state.date.slice(0, 7);
  if (!state.students.some(strapped)) return state;
  return { ...state, students: state.students.map((s) => (strapped(s) && (s.aidUntil ?? '') <= state.date && hashId(s.id + month, 168) < chance ? noted(addDrive(s, -LODGING.strainDays, state.date), state.date, 'Tới hạn tiền trọ mà nhà gửi lên chậm, em lo ra mặt.', 'xau') : s)) };
}

/** Dòng "Chỗ ở" trong hồ sơ. */
export function homeText(state: Pick<SchoolState, 'place' | 'rooms' | 'campus'>, s: Student): string {
  if (!s.lodging) return 'Ở nhà với gia đình';
  const berth = s.lodging.site ? berthOf(state, s) : null;
  if (berth) return `Phòng ${berth.room.id}, ${berth.site.name}, hạng ${berth.rank.name}${s.lodging.aid === 'mien' ? ', miễn phí nội trú' : s.lodging.aid === 'giam' ? ', giảm nửa phí' : ''}`;
  if (s.lodging.kind === 'ky_tuc') return `Ký túc xá trường${s.lodging.priority ? ', suất ưu tiên' : ''}`;
  return `Ở trọ gần trường, khoảng ${formatVND(lodgingCost(state.place, s))}/tháng`;
}
