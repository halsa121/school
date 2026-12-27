import { GAME_CONFIG } from '../config/gameConfig';
import type { Branch, ClassId, Land, SchoolState, Student } from '../types';
import { clamp } from '../utils/format';
import { inChuyen, streamOf } from './elite';
import { postPower } from './posts';
import { groupByClass } from './classLife';

/** Phần nhẹ của Phân hiệu: lớp nào học ở đâu, được gì và thiệt gì. */
export const B = GAME_CONFIG.summit.branch;
type With = Pick<SchoolState, 'summit'>;
export const branchOf = (state: With): Branch | null => state.summit.branch;
export const branchLand = (state: Pick<SchoolState, 'summit' | 'campus'>): Land | null => state.campus.lands.find((l) => l.id === state.summit.branch?.landId) ?? null;
/** Các lớp THPT đang học ở Phân hiệu và còn học sinh. */
export function branchClasses(state: Pick<SchoolState, 'summit' | 'students'>): ClassId[] {
  const b = branchOf(state);
  if (!b || b.classes.length === 0) return [];
  const alive = groupByClass(state.students);
  return b.classes.filter((c) => alive.has(c));
}
export const atBranch = (state: With, classId: ClassId | null): boolean => classId !== null && (state.summit.branch?.classes.includes(classId) ?? false);
export const branchStudents = (state: Pick<SchoolState, 'summit' | 'students'>): Student[] => (branchOf(state) ? state.students.filter((s) => atBranch(state, s.classId)) : []);
/** Phòng học THPT dùng được ở Phân hiệu; cơ sở dành riêng cho THCS, Tiểu học thì không tính. */
export const branchHalls = (state: With): number => { const b = branchOf(state); return b && b.aim !== 'lien_cap' ? b.halls : 0; };
/** Bậc phòng học của một lớp, ở trường chính hay ở Phân hiệu. */
export function classroomLevel(state: Pick<SchoolState, 'rooms' | 'summit'>, classId: ClassId | null): number | null {
  if (classId === null) return null;
  return atBranch(state, classId) ? branchOf(state)?.wings.phong_hoc ?? null : state.rooms.find((r) => r.classId === classId)?.level ?? null;
}

/** Xe trung chuyển: thầy cô dạy hai nơi và học sinh nội trú học ở Phân hiệu; đất gần thì đi bộ. */
export function shuttleNeed(state: Pick<SchoolState, 'summit' | 'campus' | 'students' | 'timetables'>): { riders: number; seats: number; short: number } {
  const b = branchOf(state), land = branchLand(state);
  if (!b || !land || land.kind === 'gan') return { riders: 0, seats: 0, short: 0 };
  const own = new Set(b.teachers), away = new Set<string>();
  for (const c of branchClasses(state)) for (const cell of state.timetables[c] ?? []) if (cell.teacherId && !own.has(cell.teacherId)) away.add(cell.teacherId);
  const boarders = branchStudents(state).filter((s) => s.lodging?.site !== undefined && s.lodging.site !== b.landId).length;
  const riders = away.size + boarders, seats = b.shuttles * B.shuttle.seats * B.shuttle.runs;
  return { riders, seats, short: riders === 0 ? 0 : clamp(1 - seats / riders, 0, 1) };
}

/** Phần trăm học vào thêm hay bớt của một lớp vì nơi học. */
export function branchLesson(state: SchoolState, classId: ClassId): number {
  const b = branchOf(state);
  if (!b || !atBranch(state, classId)) return 0;
  const lead = postPower(state, 'hieu_pho_ph');
  return -Math.max(0, B.fair - b.balance) * B.lesson - (lead > 0 ? 0 : B.noHeadLesson) - shuttleNeed(state).short * B.shuttle.late + (b.aim === 'mui_nhon' && streamOf(state, classId) ? B.quiet : 0);
}
/** Khuôn viên chuyên sâu yên tĩnh nên Lớp Chuyên bớt áp lực. */
export const branchCalm = (state: SchoolState, classId: ClassId | null): number => (atBranch(state, classId) && branchOf(state)?.aim === 'mui_nhon' && inChuyen(state, classId) ? B.quietStrain : 0);
/** Rèn luyện hụt đi khi không ai trông coi Phân hiệu. */
export const branchConduct = (state: SchoolState, classId: ClassId | null): number => (atBranch(state, classId) ? (postPower(state, 'hieu_pho_ph') > 0 ? postPower(state, 'hieu_pho_ph') * 2 : -B.noHeadConduct) : 0);
/** Cả trường kém vui khi các em ở Phân hiệu thấy mình bị bỏ quên. */
export function branchJoy(state: SchoolState): number {
  const b = branchOf(state);
  if (!b || state.students.length === 0) return 0;
  const share = Math.min(1, (branchStudents(state).length / state.students.length) * 2.5);
  return -Math.max(0, B.fair - b.balance) / B.fair * B.joy * share;
}
/** Tiền giữ cơ sở mỗi tháng. */
export function branchUpkeep(state: With): number {
  const b = branchOf(state);
  return b ? B.upkeep.base + b.halls * B.upkeep.hall + Object.values(b.wings).reduce<number>((n, lv) => n + lv * B.upkeep.wing, 0) + B.clubFee[b.clubs] + b.shuttles * B.shuttle.monthly : 0;
}
