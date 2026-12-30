import { campusLevel } from './campusCore';
import { GAME_CONFIG } from '../config/gameConfig';
import { ROOM_DEFS, ROOM_TYPE_IDS, countsAs } from '../data/rooms';
import { TOILET_SET } from '../data/toilets';
import { SCHOOL_LEVELS, getSchoolLevel } from '../data/schoolLevels';
import type { LevelCondition, SchoolFeatureId, SchoolState } from '../types';
import { diffDays } from '../utils/date';
import { formatVND } from '../utils/format';
import { spend, type ActionResult } from './actions';
import { clusterMedals, nationalAwards, provinceAwards } from './contests';
import { withReputation } from './fame';
import { conductOf } from './grades';
import { activeClasses, computeIndicators, fieldAverage } from './indicators';

/** Trần số lớp mỗi khối theo cấp trường: 1 ở Cấp 1, 15 ở Cấp 20. */
export const getMaxClassesPerGrade = (level: number): number => getSchoolLevel(level).caps.maxClassesPerGrade;

export const hasFeature = (state: Pick<SchoolState, 'level'>, feature: SchoolFeatureId): boolean =>
  SCHOOL_LEVELS.some((l) => l.level <= state.level && l.unlocks.some((u) => u.kind === 'feature' && u.feature === feature));

export const activeGrades = (state: Pick<SchoolState, 'students'>): number => new Set(activeClasses(state).map((c) => c.slice(0, 2))).size;

/** Tỉ lệ % học sinh có Hạnh kiểm Tốt. */
export const goodConductRate = (students: SchoolState['students']): number => (students.length ? (students.filter((s) => conductOf(s.conduct) === 'tot').length / students.length) * 100 : 0);

export interface ConditionStatus {
  label: string;
  current: number;
  target: number;
  ok: boolean;
  /** Cách hiện giá trị hiện tại. */
  display: string;
}

const pct = (n: number) => `${Math.round(n)}%`;
const mark = (n: number) => (Math.round(n * 10) / 10).toFixed(1).replace('.', ',');
const whole = (n: number) => String(Math.floor(n));

/** Đo một điều kiện bằng dữ liệu thật của trường. */
export function checkCondition(state: SchoolState, c: LevelCondition): ConditionStatus {
  const { counters } = state;
  const make = (label: string, current: number, target: number, show: (n: number) => string = whole): ConditionStatus => ({
    label, current, target, ok: current >= target, display: `${show(current)} / ${show(target)}`,
  });
  const flag = (label: string, ok: boolean): ConditionStatus => ({ label, current: ok ? 1 : 0, target: 1, ok, display: ok ? 'Đã có' : 'Chưa có' });
  const daysSince = (dates: readonly string[]) => diffDays(dates.reduce((a, b) => (a > b ? a : b), GAME_CONFIG.startDate), state.date);
  const latest = counters.cohorts[counters.cohorts.length - 1];
  const dorm = campusLevel(state);
  // Khu Ký túc xá trên đất mua thêm được tính như một phòng chức năng.
  const functional = [...state.rooms.filter((r) => ROOM_DEFS[r.type].functional && !(dorm > 0 && r.type === 'ky_tuc_xa')), ...(dorm > 0 ? [{ type: 'ky_tuc_xa' as const, level: dorm }] : [])];
  switch (c.metric) {
    case 'fund': return make('Ngân quỹ', state.fund, c.min, formatVND);
    case 'reputation': return make('Uy tín', state.reputation, c.min, (n) => (Number.isInteger(n) ? whole(n) : mark(Math.floor(n * 10) / 10)));
    case 'happiness': return make('Hạnh phúc', state.happiness, c.min);
    case 'achievement': {
      const now = computeIndicators(state).achievement;
      return { ...make('Thành tích, trung bình các môn', now ?? 0, c.min, mark), ...(now === null ? { display: `Chưa thi / ${mark(c.min)}` } : {}) };
    }
    case 'schoolDays': return make('Số ngày đã dạy học', counters.schoolDays, c.min);
    case 'semestersCompleted': return make('Học kỳ hoàn thành', counters.semestersCompleted, c.min);
    case 'academicYearsCompleted': return make('Năm học hoàn thành', counters.academicYearsCompleted, c.min);
    case 'promotionRate': return make('Tỉ lệ lên lớp', counters.latestPromotionRate ?? 0, c.min, pct);
    case 'roomBuilt': return flag(`Có ${ROOM_DEFS[c.room].name}`, state.rooms.some((r) => countsAs(r.type, c.room)));
    case 'roomsAtLevel': {
      const asks = c.rooms.map((t) => {
        const own = state.rooms.filter((r) => countsAs(r.type, t)), done = own.filter((r) => r.level >= c.level).length;
        // Bốn nhà vệ sinh chia riêng từng người dùng nên phải nâng đủ; trường cũ mới có ít phòng thì tính theo số phòng đang có.
        const need = t === 'nha_ve_sinh' ? Math.max(1, Math.min(TOILET_SET, own.length)) : 1, { name } = ROOM_DEFS[t];
        return { name: need > 1 ? `Cả ${['', '', 'hai', 'ba', 'bốn'][need]} ${name.charAt(0).toLocaleLowerCase('vi')}${name.slice(1)}` : name, need, done: Math.min(need, t === 'ky_tuc_xa' && dorm >= c.level ? 1 : done) };
      });
      return make(`${asks.map((a) => a.name).join(' và ')} đạt bậc ${c.level}`, asks.reduce((n, a) => n + a.done, 0), asks.reduce((n, a) => n + a.need, 0));
    }
    case 'functionalRoomsAtLevel': return make(`Phòng chức năng đạt bậc ${c.level}`, functional.filter((r) => r.level >= c.level).length, c.min);
    case 'distinctRoomTypes': return make('Số loại phòng khác nhau', new Set(state.rooms.flatMap((r) => (r.type === 'phong_hieu_truong' ? [] : [r.type]))).size, c.min);
    case 'allFunctionalRoomsBuilt': {
      const all = ROOM_TYPE_IDS.filter((t) => ROOM_DEFS[t].functional && t !== 'nha_the_chat' && (ROOM_DEFS[t].levels[0]?.requiredSchoolLevel ?? 1) < 17);
      return make('Đủ mọi phòng chức năng', all.filter((t) => state.rooms.some((r) => countsAs(r.type, t)) || (t === 'ky_tuc_xa' && dorm > 0)).length, all.length);
    }
    case 'activeGrades': return make('Số khối đang học', activeGrades(state), c.min);
    case 'studentCount': return make('Số học sinh', state.students.length, c.min);
    case 'teacherCount': return make('Số giáo viên', state.teachers.length, c.min);
    case 'expertTeachers': return make(`Giáo viên có Chuyên môn từ ${c.expertise}`, state.teachers.filter((t) => t.stats.chuyenMon >= c.expertise).length, c.min);
    case 'resolvedEvents': return make('Sự kiện đã giải quyết', counters.resolvedEvents, c.min);
    case 'graduatedCohorts': return make('Khóa đã tốt nghiệp', counters.cohorts.length, c.min);
    case 'cohortsWithPassRate': return make(`Khóa tốt nghiệp đỗ từ ${c.passRate}%`, counters.cohorts.filter((k) => k.passRate >= c.passRate).length, c.min);
    case 'latestPassRate': return make('Tỉ lệ đỗ khóa gần nhất', latest?.passRate ?? 0, c.min, pct);
    case 'latestGraduationScore': return make('Điểm tốt nghiệp khóa gần nhất', latest?.averageScore ?? 0, c.min, mark);
    case 'latestUniversityRate': return make('Tỉ lệ vào đại học khóa gần nhất', counters.cohorts.filter((k) => !k.pending).at(-1)?.universityRate ?? 0, c.min, pct);
    case 'perfectCohortStreak': return make('Khóa liên tiếp đỗ 100%', counters.perfectCohortStreak, c.min);
    case 'fieldAverage': return make(c.field === 'ngoai_ngu' ? 'Trung bình Tiếng Anh toàn trường' : 'Trung bình nhóm môn Sáng tạo', fieldAverage(state.students, c.field), c.min, mark);
    case 'goodConduct': return make('Học sinh có Hạnh kiểm Tốt', goodConductRate(state.students), c.min, pct);
    case 'wordOfMouth': return make('Truyền miệng khu phố', state.wordOfMouth, c.min);
    case 'noTeacherQuitDays': return make('Ngày liền không giáo viên nào nghỉ việc', daysSince(counters.teacherQuitDates), c.days);
    case 'noNegativeFundDays': return make('Ngày liền quỹ không âm', daysSince(counters.negativeFundDates), c.days);
    case 'provinceFlag': return flag('Cờ Thi đua Xuất sắc Cấp Tỉnh', state.inspection.status === 'dat');
    case 'nationalCrown': return flag('Kiểm định Đỉnh cao Cấp Quốc gia', state.summit.national.status === 'dat');
    case 'contestPrizes': return c.scope === 'tinh' ? make('Giải Học sinh Giỏi từ cấp Tỉnh', provinceAwards(state).length, c.min) : c.scope === 'cum' ? make('Huy chương kỳ thi Cụm Chuyên', clusterMedals(state).length, c.min) : make('Giải Học sinh Giỏi Quốc gia', nationalAwards(state).length, c.min);
    case 'alumniDonors': return make('Cựu học sinh đã tài trợ', state.alumni.filter((a) => a.donatedTotal > 0).length, c.min);
    case 'successfulAlumni': return make('Cựu học sinh thành đạt', state.alumni.filter((a) => a.successful).length, c.min);
    case 'excellentStudents': return make('Học sinh từng đạt Học lực Giỏi cả năm', counters.excellentStudentIds.length, c.min);
  }
}

export function levelUpStatus(state: SchoolState): { next: number | null; conditions: ConditionStatus[]; cost: number; ready: boolean } {
  if (state.level >= SCHOOL_LEVELS.length) return { next: null, conditions: [], cost: 0, ready: false };
  const def = getSchoolLevel(state.level + 1);
  const conditions = def.conditions.map((c) => checkCondition(state, c));
  return { next: def.level, conditions, cost: def.upgradeCost, ready: conditions.every((c) => c.ok) && state.fund >= def.upgradeCost };
}

export function upgradeSchool(state: SchoolState): ActionResult {
  const status = levelUpStatus(state);
  if (status.next === null) return { state, ok: false, message: 'Trường đã ở cấp cao nhất.' };
  const missing = status.conditions.find((c) => !c.ok);
  if (missing) return { state, ok: false, message: `Chưa đủ điều kiện: ${missing.label} (${missing.display}).` };
  if (state.fund < status.cost) return { state, ok: false, message: `Cần ${formatVND(status.cost)} để làm hồ sơ nâng cấp.` };
  const def = getSchoolLevel(status.next);
  const paid = spend(state, 'nang_cap', `Nâng lên Cấp ${def.level}`, status.cost);
  return {
    state: { ...paid, level: def.level, reputation: withReputation(paid, GAME_CONFIG.reputationShare.levelUp) },
    ok: true,
    message: `Trường lên Cấp ${def.level}: ${def.name}!`,
  };
}
