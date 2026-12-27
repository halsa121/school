import { appealOf } from './region';
import { GAME_CONFIG } from '../config/gameConfig';
import { getSchoolLevel } from '../data/schoolLevels';
import type { ClassId, FeedItem, Room, SchoolState } from '../types';
import { diffDays } from '../utils/date';
import { clamp } from '../utils/format';
import { activeClassIds } from './scheduler';
import { branchHalls } from './branchCore';
import { withdraw } from './leaving';
import { heldTens } from './verdict';

const S = GAME_CONFIG.summer;
export const classrooms = (state: Pick<SchoolState, 'rooms'>): Room[] => state.rooms.filter((r) => r.type === 'phong_hoc');
/** Các lớp sẽ học tiếp năm sau; khối 12 ra trường nên không tính. */
export const continuingClasses = (state: Pick<SchoolState, 'students'>): ClassId[] => activeClassIds(state).filter((c) => !c.startsWith('12'));

/** Phòng học cần có trước năm học mới: mỗi lớp cũ một phòng, thêm ít nhất một phòng cho khối 10 mới. */
export function roomNeed(state: Pick<SchoolState, 'students' | 'rooms' | 'summit'>): { need: number; have: number; missing: number } {
  const need = continuingClasses(state).length + 1, have = classrooms(state).length + branchHalls(state);
  return { need, have, missing: Math.max(0, need - have) };
}

/** Số lớp 10 mở được và số chỗ tuyển được trong mùa hè này. */
export function admissionCapacity(state: Pick<SchoolState, 'students' | 'rooms' | 'level' | 'summit'>): { classes: number; seats: number } {
  const { maxClassesPerGrade, maxStudentsPerClass } = getSchoolLevel(state.level).caps;
  const classes = clamp(classrooms(state).length + branchHalls(state) - continuingClasses(state).length, 0, maxClassesPerGrade);
  // Em ở lại lớp 10 cũng cần chỗ ngồi trong các lớp mới.
  return { classes, seats: Math.max(0, classes * maxStudentsPerClass - (classes > 0 ? heldTens(state) : 0)) };
}

const day = (date: string) => date.slice(5);
/** Từ 01/06 đến 04/08 mà còn thiếu phòng: số ngày còn lại tới hạn 05/08; ngoài khoảng đó là `null`. */
export function deadlineCountdown(state: Pick<SchoolState, 'students' | 'rooms' | 'date' | 'admission' | 'summit'>): { days: number; missing: number } | null {
  if (day(state.date) < S.warnFrom || day(state.date) >= S.deadline) return null;
  const { missing } = roomNeed(state);
  return missing > 0 ? { days: diffDays(state.date, `${state.date.slice(0, 4)}-${S.deadline}`), missing } : null;
}

/** Từ 01/07 tới hạn 05/08, đủ phòng là mở ngay đợt tuyển sinh khối 10. */
export function openAdmissionIfReady(state: SchoolState): SchoolState {
  const year = Number(state.date.slice(0, 4));
  if (day(state.date) < '07-01' || day(state.date) > S.deadline || state.admission?.year === year || roomNeed(state).missing > 0) return state;
  return { ...state, admission: { year, seed: (state.seed * 31 + year * 1009) % 900_000 + 100_000, status: 'open', cutoff: null, basis: { level: state.level, reputation: state.reputation, wordOfMouth: state.wordOfMouth, appeal: appealOf(state).total }, accepted: [] } };
}

/** 05/08 mà vẫn thiếu phòng: lớp sắp lên khối cao nhất không có chỗ phải chuyển trường, đóng tuyển sinh khối 10. */
export function enforceDeadline(state: SchoolState): { state: SchoolState; feed: FeedItem[] } {
  const { missing } = roomNeed(state);
  if (missing === 0 || day(state.date) !== S.deadline) return { state, feed: [] };
  // Phòng cũ dành cho khối dưới, khối mới chưa có phòng nên lớp lớn nhất phải đi.
  const leaving = [...continuingClasses(state)].reverse().slice(0, missing);
  const gone = new Set(state.students.filter((s) => s.classId && leaving.includes(s.classId)).map((s) => s.id));
  const year = Number(state.date.slice(0, 4));
  const drop = <T>(record: Partial<Record<ClassId, T>>): Partial<Record<ClassId, T>> => Object.fromEntries(Object.entries(record).filter(([c]) => !leaving.includes(c as ClassId)));
  const left = withdraw(state, [...gone]);
  return {
    state: {
      ...left,
      teachers: state.teachers.map((t) => ({ ...t, homeroomClass: t.homeroomClass && leaving.includes(t.homeroomClass) ? null : t.homeroomClass, assignedClasses: t.assignedClasses.filter((c) => !leaving.includes(c)), suspended: t.suspended && { ...t.suspended, homeroom: t.suspended.homeroom && leaving.includes(t.suspended.homeroom) ? null : t.suspended.homeroom, classes: t.suspended.classes.filter((c) => !leaving.includes(c)) } })),
      rooms: state.rooms.map((r) => (r.classId && leaving.includes(r.classId) ? { ...r, classId: null } : r)),
      timetables: drop(left.timetables), seating: drop(left.seating), officers: drop(left.officers), combos: drop(left.combos), streams: drop(left.streams),
      emulation: { ...state.emulation, points: drop(state.emulation.points), flagClass: state.emulation.flagClass && leaving.includes(state.emulation.flagClass) ? null : state.emulation.flagClass },
      reputation: clamp(state.reputation - S.lostReputation, 0, 100),
      wordOfMouth: clamp(state.wordOfMouth - S.lostWordOfMouth, 0, 100),
      admission: { year, seed: 0, status: 'closed', cutoff: null, accepted: [] },
      eventQueue: [...left.eventQueue.filter((e) => e.eventId !== 'sap_het_han_xay_phong'), { eventId: 'lo_han_xay_phong', studentIds: [], teacherIds: [], vars: { so: String(gone.size), lop: leaving.map((c) => `${c} lên ${Number(c.slice(0, 2)) + 1}${c.slice(2)}`).join(', ') || 'khối mới' } }],
    },
    feed: [{ icon: 'nguoi', text: gone.size > 0 ? `Quá hạn 05/08: ${gone.size} học sinh phải chuyển trường vì không có phòng.` : 'Quá hạn 05/08: không kịp tuyển khối 10 năm nay.', tone: 'xau' }],
  };
}
