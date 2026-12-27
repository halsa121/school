import { toiletSeats, roomLevelDef } from '../data/rooms';
import { forStaff, toiletKinds } from '../data/toilets';
import type { Room, SchoolState, Student, Teacher } from '../types';
import { weeklyPeriods } from './scheduler';
import { hashId } from './hash';
import { averageAffinity } from './classLife';
import { clamp } from '../utils/format';

/** Bốn nhu cầu hằng ngày của một em, mỗi thứ từ 0 (thiếu hẳn) tới 100 (đủ đầy). */
export interface Needs { an: number; ve_sinh: number; nghi: number; ban: number }
export const NEED_NAMES: Readonly<Record<keyof Needs, string>> = { an: 'Ăn uống', ve_sinh: 'Vệ sinh', nghi: 'Nghỉ ngơi', ban: 'Bạn bè' };

type NeedState = Pick<SchoolState, 'rooms' | 'students' | 'workers' | 'date' | 'saturdayMorningClasses' | 'afternoonMode' | 'nightClasses'>;
/** Phần chung cho cả trường: chỗ ăn, chỗ đi vệ sinh đủ hay thiếu. */
function supplies(state: NeedState): { food: number; clean: number } {
  const total = Math.max(1, state.students.length), kinds = toiletKinds(state.rooms);
  const top = (type: Room['type']) => Math.max(0, ...state.rooms.filter((r) => r.type === type).map((r) => r.level));
  const hired = (role: string) => state.workers.some((w) => w.role === role);
  const canteen = top('can_tin'), toilet = Math.max(0, ...state.rooms.filter((r) => r.type === 'nha_ve_sinh' && !forStaff(kinds.get(r.id))).map((r) => r.level));
  return {
    // Chưa có căn tin thì ăn tạm hàng quà cổng trường.
    food: canteen === 0 ? 38 : clamp(52 + canteen * 3.6 + (hired('can_tin') ? 8 : -6), 0, 96),
    clean: toilet === 0 ? 5 : clamp((44 + toilet * 4 + (hired('lao_cong') ? 14 : 0)) * Math.min(1, 0.35 + (0.65 * toiletSeats(state.rooms).students) / total), 0, 98),
  };
}
const minded = new WeakMap<NeedState, { food: number; clean: number }>();
const shared = (state: NeedState) => { let s = minded.get(state); if (!s) minded.set(state, (s = supplies(state))); return s; };

export function needsOf(state: NeedState, s: Student): Needs {
  const { food, clean } = shared(state), day = (salt: number) => (hashId(s.id + state.date, salt) - 0.5) * 18;
  const nights = state.nightClasses.filter((n) => n.students.includes(s.id)).length, fights = s.friends.filter((f) => f.affinity < 5).length;
  return {
    an: clamp(food + day(201), 0, 100),
    ve_sinh: clamp(clean + day(202), 0, 100),
    nghi: clamp(78 - (state.saturdayMorningClasses ? 7 : 0) - (state.afternoonMode === 'tu_do' ? 0 : state.afternoonMode === 'tang_cuong' ? 13 : 8) - nights * 11 + day(203), 0, 100),
    ban: clamp(44 + averageAffinity([s]) * 0.9 - fights * 13 + day(204), 0, 100),
  };
}

/** Nhu cầu của cả trường đủ hay thiếu, tính thành điểm Hạnh phúc. */
export function needsJoy(state: NeedState): number {
  if (state.students.length === 0) return 0;
  const total = state.students.reduce((sum, s) => { const n = needsOf(state, s); return sum + n.an * 0.3 + n.ve_sinh * 0.25 + n.nghi * 0.25 + n.ban * 0.2; }, 0);
  return (total / state.students.length - 52) * 0.16;
}

/** Ba nhu cầu của thầy cô. */
export type TeacherNeeds = Pick<Needs, 'an' | 've_sinh' | 'nghi'>;
type StaffState = NeedState & Pick<SchoolState, 'teachers' | 'timetables'>;
/** Dạy quá chừng này tiết một tuần thì bắt đầu thiếu giờ nghỉ. */
const EASY_PERIODS = 14;
/** Chỗ ăn, nhà vệ sinh riêng và phòng ngồi nghỉ của thầy cô đủ hay thiếu; `periods` là số tiết dạy mỗi tuần. */
function staffNeeds(state: StaffState, t: Teacher, periods: number): TeacherNeeds {
  const { food, clean } = shared(state), day = (salt: number) => (hashId(t.id + state.date, salt) - 0.5) * 14;
  const kinds = toiletKinds(state.rooms), mine = state.rooms.filter((r) => { const k = kinds.get(r.id); return k === `gv_${t.gender}` || k === 'gv_chung'; });
  const seats = toiletSeats(state.rooms)[t.gender], users = Math.max(1, state.teachers.filter((x) => x.gender === t.gender).length), level = Math.max(0, ...mine.map((r) => r.level));
  const lounge = state.rooms.find((r) => r.type === 'phong_giao_vien'), chairs = lounge ? roomLevelDef('phong_giao_vien', lounge.level).capacity : 0;
  const nights = state.nightClasses.filter((n) => n.teacherId === t.id).length;
  return {
    // Chưa có căn tin thì mang cơm hộp từ nhà.
    an: clamp(Math.max(food, 46) + day(783), 0, 100),
    // Chưa có phòng riêng thì phải dùng nhờ của học sinh.
    ve_sinh: clamp((mine.length === 0 ? clean * 0.8 : (50 + level * 4 + (state.workers.some((w) => w.role === 'lao_cong') ? 10 : 0)) * Math.min(1, 0.4 + (0.6 * seats) / users)) + day(784), 0, 100),
    nghi: clamp((lounge ? 52 + lounge.level * 4 : 20) * Math.min(1, 0.5 + (0.5 * chairs) / Math.max(1, state.teachers.length)) - Math.max(0, periods - EASY_PERIODS) * 1.6 - nights * 6 + day(785), 0, 100),
  };
}
export function teacherNeedsOf(state: StaffState, t: Teacher): TeacherNeeds {
  const load = weeklyPeriods(state).get(t.id);
  return staffNeeds(state, t, (load?.own ?? 0) + (load?.substitute ?? 0));
}
/** Mức vừa phải: hơn thì hồi sức nhanh và gắn bó hơn một chút, kém thì ngược lại. */
const FAIR = 52;
export function teacherComfort(state: StaffState, t: Teacher, periods: number): { recover: number; mood: number } {
  const n = staffNeeds(state, t, periods), over = n.an * 0.3 + n.ve_sinh * 0.3 + n.nghi * 0.4 - FAIR;
  return { recover: clamp(1 + over * 0.006, 0.75, 1.08), mood: clamp(over * 0.16, -7, 3) };
}
