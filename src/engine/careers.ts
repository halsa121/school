import { rivalOn } from './localSchools';
import { GAME_CONFIG } from '../config/gameConfig';
import { academicStartYear } from '../data/calendarVN';
import type { Contract, ContractKind, FeedItem, ISODate, SchoolState, Teacher } from '../types';
import { addDays, diffDays } from '../utils/date';
import { clamp } from '../utils/format';
import { enqueueEvent } from './eventQueue';
import { newRng } from './rng';

const C = GAME_CONFIG.career;

// ---------------------------------------------------------------------------
// Tuổi nghề
// ---------------------------------------------------------------------------

/** Tuổi tính theo năm học: cả năm học giữ một tuổi, tới năm học mới mới thêm một. */
export const ageOf = (t: Pick<Teacher, 'birthDate'>, date: ISODate): number => academicStartYear(date) - Number(t.birthDate.slice(0, 4));
export type CareerStage = 'tre' | 'chin' | 'lon';
export const careerStage = (t: Pick<Teacher, 'birthDate'>, date: ISODate): CareerStage => { const age = ageOf(t, date); return age <= C.youngUntil ? 'tre' : age < C.seniorFrom ? 'chin' : 'lon'; };
export const STAGE_LABEL: Record<CareerStage, string> = { tre: 'Trẻ', chin: 'Chín muồi', lon: 'Lớn tuổi' };
/** Năm học này là năm cuối cùng trước khi nghỉ hưu. */
export const retiringSoon = (t: Pick<Teacher, 'birthDate' | 'gender' | 'contract'>, date: ISODate): boolean => t.contract.kind === 'co_huu' && ageOf(t, date) + 1 >= C.retire[t.gender];
/** Trần Độ bền theo tuổi. */
export const staminaCap = (t: Pick<Teacher, 'birthDate' | 'maternity'>, date: ISODate): number => clamp(100 - Math.max(0, ageOf(t, date) - C.seniorFrom + 1) * C.staminaPerYear, 55, 100) * (t.maternity?.stage === 'con_nho' ? GAME_CONFIG.maternity.nursing.cap : 1);
export const growthOf = (t: Pick<Teacher, 'birthDate'>, date: ISODate): number => C.growth[careerStage(t, date)];
/** Thầy cô lớn tuổi, chuyên môn vững làm trường được nể hơn. */
export const seniorFame = (state: Pick<SchoolState, 'teachers' | 'date'>): number => Math.min(C.seniorFameMax, state.teachers.filter((t) => careerStage(t, state.date) === 'lon' && t.stats.chuyenMon >= 70).length * C.seniorFame);
export const yearsHere = (t: Pick<Teacher, 'joinedOn'>, date: ISODate): number => Math.max(0, Math.floor(diffDays(t.joinedOn, date) / 365));

// ---------------------------------------------------------------------------
// Hợp đồng, lương
// ---------------------------------------------------------------------------

export const CONTRACTS: readonly { id: ContractKind; name: string; short: string }[] = [
  { id: 'co_huu', name: 'Cơ hữu', short: 'Cơ hữu' },
  { id: 'hoc_ky', name: 'Hợp đồng một học kỳ', short: 'Một học kỳ' },
  { id: 'nam_hoc', name: 'Hợp đồng một năm học', short: 'Một năm học' },
  { id: 'thinh_giang', name: 'Thỉnh giảng', short: 'Thỉnh giảng' },
];
export const contractName = (c: Contract): string => CONTRACTS.find((x) => x.id === c.kind)?.name ?? '';
export const isStaff = (t: Pick<Teacher, 'contract'>): boolean => t.contract.kind === 'co_huu';
export const isTeaching = (t: Pick<Teacher, 'suspended'>): boolean => t.suspended === null;

/** Ngày hết hạn của một hợp đồng ký hôm nay. */
export function contractEnd(kind: ContractKind, date: ISODate): ISODate | null {
  if (kind === 'co_huu') return null;
  const year = Number(date.slice(0, 4)), day = date.slice(5), summer = day >= '05-20' && day < '09-01';
  if (kind === 'hoc_ky') return day >= '05-20' && day < '12-20' ? `${year}-12-31` : `${day >= '12-20' ? year + 1 : year}-05-31`;
  return `${summer || day >= '09-01' ? year + 1 : year}-05-31`;
}
/** Tiền trả một tháng cho một giáo viên. Hợp đồng chỉ trả tháng dạy, thỉnh giảng trả theo số tiết thật. */
export function monthlyPay(t: Teacher, month: number, periods: number): number {
  if (t.suspended) return 0;
  if (t.contract.kind === 'co_huu') return t.monthlySalary;
  if (month >= 6 && month <= 8) return 0;
  const raw = t.contract.kind === 'thinh_giang' ? t.monthlySalary * C.perPeriod * Math.min(periods, C.guestPeriods + 6) * C.weeksPerMonth : t.monthlySalary * C.packageShare;
  return Math.round(raw / 50_000) * 50_000;
}

// ---------------------------------------------------------------------------
// Xin nghỉ, hết hạn, nghỉ hưu
// ---------------------------------------------------------------------------

const LEAVE_EVENT = { bat_man: 'xin_nghi_viec', ca_nhan: 'xin_nghi_viec_rieng', truong_khac: 'truong_khac_moi' } as const;

/** Mỗi tối: ai bất mãn quá lâu, có việc riêng hoặc được trường khác mời thì nộp đơn, báo trước một đến hai tuần. */
export function watchTeachers(state: SchoolState, working: boolean): SchoolState {
  if (!working || state.teachers.length <= 2) return state;
  const rng = newRng(state, 71), { quitBelow } = GAME_CONFIG.teacher;
  let next = state;
  const teachers = state.teachers.map((t): Teacher => {
    const unhappyDays = t.stats.haiLong < quitBelow ? t.unhappyDays + 1 : t.stats.haiLong >= quitBelow + 5 ? 0 : t.unhappyDays;
    const calm = unhappyDays === t.unhappyDays ? t : { ...t, unhappyDays };
    if (t.leaving || t.suspended || t.maternity?.stage === 'bao_truoc' || !isStaff(t)) return calm;
    // Người từng được trường thông cảm lúc sinh con thì gắn bó; người vừa nuôi con vừa bị xếp kín lịch thì dễ xin nghỉ.
    if (t.loyal && rng.chance(0.9)) return calm;
    const worn = t.maternity?.stage === 'con_nho' && t.stats.doBen < GAME_CONFIG.maternity.overtime.wornBelow ? GAME_CONFIG.maternity.nursing.quit : 1;
    const reason = unhappyDays >= C.unhappyDays && rng.chance(C.quitChance) ? 'bat_man' : t.stats.chuyenMon >= 72 && t.stats.haiLong < 48 && rng.chance(C.poachChance) ? 'truong_khac' : rng.chance(C.personalChance * worn) ? 'ca_nhan' : null;
    if (!reason) return calm;
    return { ...calm, leaving: { on: addDays(state.date, rng.int(C.notice[0], C.notice[1])), reason } };
  });
  next = { ...next, teachers };
  for (const t of teachers) if (t.leaving && !state.teachers.find((x) => x.id === t.id)?.leaving) next = enqueueEvent(next, { eventId: LEAVE_EVENT[t.leaving.reason], studentIds: [], teacherIds: [t.id], vars: { ngay: `${t.leaving.on.slice(8)}/${t.leaving.on.slice(5, 7)}`, doi_thu: rivalOn(state.place, state.date) } }, 0);
  return next;
}

/** Đầu ngày: ai tới hạn hợp đồng, ai về hưu, ai hết đình chỉ. Việc rời trường trả về cho `staff.ts` lo phần bàn giao lớp. */
export interface CareerDue { leave: Teacher[]; cover: Teacher[]; back: Teacher[]; expired: Teacher[]; retire: Teacher[] }
export function careerDue(state: Pick<SchoolState, 'teachers' | 'date'>): CareerDue {
  const { date, teachers } = state, due = (day: ISODate | null | undefined) => day != null && day <= date;
  // Nghỉ thai sản có lịch riêng trong `maternity.ts`.
  const babies = new Set(teachers.flatMap((t) => (t.suspended?.baby ? [t.id] : [])));
  const cover = teachers.filter((t) => t.contract.coverFor && !babies.has(t.contract.coverFor) && due(t.contract.until));
  return {
    leave: teachers.filter((t) => due(t.leaving?.on)),
    cover,
    back: teachers.filter((t) => !babies.has(t.id) && due(t.suspended?.until)),
    expired: teachers.filter((t) => !t.contract.coverFor && due(t.contract.until) && !t.leaving && !babies.has(t.id)),
    retire: date.slice(5) === '05-31' ? teachers.filter((t) => retiringSoon(t, date) && !t.leaving) : [],
  };
}
/** Hỏi Hiệu trưởng về những người hết hạn hợp đồng và những người về hưu. */
export function askAboutCareers(state: SchoolState, due: CareerDue): SchoolState {
  let next = state;
  for (const t of due.expired) next = enqueueEvent(next, { eventId: 'het_han_hop_dong', studentIds: [], teacherIds: [t.id], vars: { loai: contractName(t.contract).toLocaleLowerCase('vi') } }, 0);
  for (const t of due.retire) next = enqueueEvent(next, { eventId: t.stats.chuyenMon >= C.guestSkill ? 'nghi_huu_moi_lai' : 'nghi_huu', studentIds: [], teacherIds: [t.id], vars: { nam_gan_bo: String(Math.max(1, yearsHere(t, state.date))) } }, 0);
  return next;
}
export const careerFeed = (names: readonly string[], text: string, tone: FeedItem['tone']): FeedItem[] => (names.length === 0 ? [] : [{ icon: 'nguoi', text: `${names.length > 2 ? `${names[0]} và ${names.length - 1} thầy cô khác` : names.join(', ')} ${text}`, tone }]);
