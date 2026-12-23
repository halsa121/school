import { GAME_CONFIG } from '../config/gameConfig';
import { ROOM_DEFS } from '../data/rooms';
import type { Room, RuleId, Student, Teacher } from '../types';

export function monthlyTuitionIncome(students: readonly Student[]): number {
  return students.reduce((sum, s) => sum + s.monthlyTuition, 0);
}

export function monthlySalaryCost(teachers: readonly Teacher[]): number {
  return teachers.reduce((sum, t) => sum + t.monthlySalary, 0);
}

export function monthlyMaintenanceCost(rooms: readonly Room[]): number {
  return rooms.reduce((sum, r) => sum + (ROOM_DEFS[r.type].levels[r.level - 1]?.monthlyMaintenance ?? 0), 0);
}

/** Chi phí vận hành tháng có thu học phí; trường nhỏ dưới Cấp 6 chưa phải gánh. */
export function monthlyOperatingCost(students: readonly Student[], level: number): number {
  const { fromLevel, percentPerLevel, maxPercent } = GAME_CONFIG.operating;
  const percent = Math.min(maxPercent, Math.max(0, level - fromLevel) * percentPerLevel);
  return Math.round((monthlyTuitionIncome(students) * percent) / 100);
}

/** Phần học phí trường miễn giảm mỗi tháng cho các em có hoàn cảnh khó khăn. */
export const hardshipAid = (students: readonly Student[]): number =>
  Math.round(students.reduce((sum, s) => (s.family.backgroundId === 'vuot_kho' ? sum + s.monthlyTuition : sum), 0) * GAME_CONFIG.rules.hardshipShare);

export interface YearProjection {
  operating: number;
  /** Quỹ vượt khó và phụ cấp giáo viên theo nội quy đang áp dụng. */
  policies: number;
  tuition: number;
  salaries: number;
  maintenance: number;
  net: number;
}

/** Dự toán một năm: học phí 9 tháng, lương và bảo trì đủ 12 tháng. */
export function projectYear(
  students: readonly Student[],
  teachers: readonly Teacher[],
  rooms: readonly Room[],
  level = 1,
  rules: readonly RuleId[] = [],
): YearProjection {
  const policies = (rules.includes('quy_vuot_kho') ? hardshipAid(students) * GAME_CONFIG.tuitionMonths.length : 0) + (rules.includes('phu_cap_gv') ? teachers.length * GAME_CONFIG.rules.teacherAllowance * 12 : 0);
  const operating = monthlyOperatingCost(students, level) * GAME_CONFIG.tuitionMonths.length;
  const tuition = monthlyTuitionIncome(students) * GAME_CONFIG.tuitionMonths.length;
  const salaries = monthlySalaryCost(teachers) * GAME_CONFIG.salaryMonthsPerYear;
  const maintenance = monthlyMaintenanceCost(rooms) * GAME_CONFIG.salaryMonthsPerYear;
  return { tuition, salaries, maintenance, operating, policies, net: tuition - salaries - maintenance - operating - policies };
}
