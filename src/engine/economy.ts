import { strapped } from './lodging';
import { GAME_CONFIG } from '../config/gameConfig';
import { ROOM_DEFS, cooled } from '../data/rooms';
import type { Room, SchoolState, Student, Teacher } from '../types';
import { monthlyPay } from './careers';
import { overtimePay } from './maternityCore';
import { weeklyPeriods } from './scheduler';
import { workersPay } from './workers';
import { postsPay } from './posts';
import { sightUpkeep } from './sights';

export function monthlyTuitionIncome(students: readonly Student[]): number {
  return students.reduce((sum, s) => sum + s.monthlyTuition, 0);
}

/** Quỹ lương cứng của giáo viên cơ hữu, dùng tính thưởng Tết. */
export function monthlySalaryCost(teachers: readonly Teacher[]): number {
  return teachers.reduce((sum, t) => (t.contract.kind === 'co_huu' ? sum + t.monthlySalary : sum), 0);
}
type PayState = Pick<SchoolState, 'teachers' | 'timetables' | 'afternoonMode' | 'saturdayMorningClasses'>;
/** Tiền lương giáo viên phải trả trong một tháng, gồm cả hợp đồng và thỉnh giảng. */
export function teachersPay(state: PayState, month: number): number {
  const load = weeklyPeriods(state);
  return state.teachers.reduce((sum, t) => { const l = load.get(t.id); return sum + monthlyPay(t, month, l ? l.own + l.substitute : 0); }, overtimePay(state));
}

export function monthlyMaintenanceCost(rooms: readonly Room[]): number {
  return rooms.reduce((sum, r) => sum + (ROOM_DEFS[r.type].levels[r.level - 1]?.monthlyMaintenance ?? 0), 0);
}

/** Tiền điện chạy điều hòa trong một tháng nóng: phòng trong nhà từ bậc 6 trở lên. */
export const coolingCost = (rooms: readonly Room[], month: number): number =>
  ((GAME_CONFIG.cooling.months as readonly number[]).includes(month) ? Math.round((monthlyMaintenanceCost(rooms.filter(cooled)) * GAME_CONFIG.cooling.share) / 1000) * 1000 : 0);

/** Chi phí vận hành tháng có thu học phí; trường nhỏ dưới Cấp 6 chưa phải gánh. */
export function monthlyOperatingCost(students: readonly Student[], level: number): number {
  const { fromLevel, percentPerLevel, maxPercent } = GAME_CONFIG.operating;
  const percent = Math.min(maxPercent, Math.max(0, level - fromLevel) * percentPerLevel);
  return Math.round((monthlyTuitionIncome(students) * percent) / 100);
}

/** Phần học phí trường miễn giảm mỗi tháng cho các em có hoàn cảnh khó khăn. */
export const hardshipAid = (students: readonly Student[]): number =>
  Math.round(students.reduce((sum, s) => (s.family.backgroundId === 'vuot_kho' || strapped(s) ? sum + s.monthlyTuition : sum), 0) * GAME_CONFIG.rules.hardshipShare);

export interface YearProjection {
  operating: number;
  /** Quỹ vượt khó và phụ cấp giáo viên theo nội quy đang áp dụng. */
  policies: number;
  tuition: number;
  salaries: number;
  workers: number;
  maintenance: number;
  net: number;
}

/** Dự toán một năm: học phí 9 tháng, lương và bảo trì đủ 12 tháng. */
export function projectYear(school: PayState & Pick<SchoolState, 'students' | 'rooms' | 'level' | 'rules' | 'workers' | 'posts'> & Partial<Pick<SchoolState, 'sights'>>): YearProjection {
  const { students, teachers, rooms, level, rules } = school;
  const policies = (rules.includes('quy_vuot_kho') ? hardshipAid(students) * GAME_CONFIG.tuitionMonths.length : 0) + (rules.includes('phu_cap_gv') ? teachers.length * GAME_CONFIG.rules.teacherAllowance * 12 : 0);
  const operating = monthlyOperatingCost(students, level) * GAME_CONFIG.tuitionMonths.length;
  const tuition = monthlyTuitionIncome(students) * GAME_CONFIG.tuitionMonths.length;
  const salaries = teachersPay(school, 10) * 9 + teachersPay(school, 7) * 3;
  const workers = (workersPay(school.workers) + postsPay(school)) * GAME_CONFIG.salaryMonthsPerYear;
  const maintenance = (monthlyMaintenanceCost(rooms) + sightUpkeep({ sights: school.sights ?? [] })) * GAME_CONFIG.salaryMonthsPerYear + GAME_CONFIG.cooling.months.reduce((sum, m) => sum + coolingCost(rooms, m), 0);
  return { tuition, salaries, workers, maintenance, operating, policies, net: tuition - salaries - workers - maintenance - operating - policies };
}
