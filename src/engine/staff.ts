import { GAME_CONFIG } from '../config/gameConfig';
import { getSchoolLevel } from '../data/schoolLevels';
import type { ClassId, SchoolState, Teacher } from '../types';
import { formatVND } from '../utils/format';
import { spend, type ActionResult } from './actions';
import { activeClasses } from './indicators';
import { repairTimetables } from './scheduler';
import { generateTeacherCandidates, teacherTierBonus } from './recruitment';

/** Mỗi lớp luôn có GVCN và ít nhất một giáo viên đứng lớp, kể cả khi vừa có người nghỉ. */
export function ensureHomerooms(state: SchoolState): SchoolState {
  let teachers = state.teachers;
  for (const classId of activeClasses(state)) {
    if (teachers.some((t) => t.homeroomClass === classId)) continue;
    const score = (t: Teacher) => t.stats.truyenCamHung + t.stats.kyLuat + (t.assignedClasses.includes(classId) ? 30 : 0);
    const pick = teachers.filter((t) => t.homeroomClass === null).sort((a, b) => score(b) - score(a))[0];
    if (!pick) continue;
    teachers = teachers.map((t) => (t.id === pick.id ? { ...t, homeroomClass: classId, assignedClasses: [...new Set([...t.assignedClasses, classId])] } : t));
  }
  return teachers === state.teachers ? state : { ...state, teachers };
}

export function removeTeacher(state: SchoolState, teacherId: string, reason: 'nghi_viec' | 'cho_thoi_viec'): SchoolState {
  const teacher = state.teachers.find((t) => t.id === teacherId);
  if (!teacher || state.teachers.length <= 1) return state;
  let next: SchoolState = { ...state, teachers: state.teachers.filter((t) => t.id !== teacherId) };
  if (reason === 'nghi_viec') next = { ...next, counters: { ...next.counters, teacherQuitDates: [...next.counters.teacherQuitDates, state.date].slice(-30) } };
  // Lớp nào không còn ai dạy thì giao cho toàn bộ giáo viên còn lại.
  for (const classId of activeClasses(next)) {
    if (next.teachers.some((t) => t.assignedClasses.includes(classId))) continue;
    next = { ...next, teachers: next.teachers.map((t) => ({ ...t, assignedClasses: [...t.assignedClasses, classId] })) };
  }
  return repairTimetables(ensureHomerooms(next));
}

export function refreshTeacherMarket(state: SchoolState): SchoolState {
  const month = state.date.slice(0, 7);
  if (state.teacherMarket.month === month) return state;
  const seed = state.seed + Number(month.replace('-', '')) * 13;
  return { ...state, teacherMarket: { month, candidates: generateTeacherCandidates(seed, teacherTierBonus(state.level), state.place, Math.max(0, Math.floor((state.level - 4) * 0.8))) } };
}

export function hireTeacher(state: SchoolState, candidateId: string): ActionResult {
  const candidate = state.teacherMarket.candidates.find((t) => t.id === candidateId);
  if (!candidate) return { state, ok: false, message: 'Hồ sơ này không còn.' };
  const { maxTeachers } = getSchoolLevel(state.level).caps;
  if (state.teachers.length >= maxTeachers) return { state, ok: false, message: `Trường Cấp ${state.level} chỉ ký được tối đa ${maxTeachers} giáo viên.` };
  const classes: ClassId[] = activeClasses(state);
  const hired: Teacher = { ...candidate, assignedClasses: classes, notes: [{ date: state.date, text: 'Ký hợp đồng về trường.', tone: 'tot' }] };
  return {
    state: repairTimetables(ensureHomerooms({ ...state, teachers: [...state.teachers, hired], teacherMarket: { ...state.teacherMarket, candidates: state.teacherMarket.candidates.filter((t) => t.id !== candidateId) } })),
    ok: true,
    message: `${hired.fullName} về trường, lương ${formatVND(hired.monthlySalary)}/tháng.`,
  };
}

export function dismissTeacher(state: SchoolState, teacherId: string): ActionResult {
  const teacher = state.teachers.find((t) => t.id === teacherId);
  if (!teacher) return { state, ok: false, message: 'Không tìm thấy giáo viên.' };
  if (state.teachers.length <= 3) return { state, ok: false, message: 'Trường cần tối thiểu 3 giáo viên để đứng lớp.' };
  const severance = teacher.monthlySalary * GAME_CONFIG.teacher.severanceMonths;
  const paid = spend(state, 'luong', `Trợ cấp thôi việc ${teacher.fullName}`, severance);
  return { state: removeTeacher(paid, teacherId, 'cho_thoi_viec'), ok: true, message: `Đã chia tay ${teacher.fullName}, chi trợ cấp ${formatVND(severance)}.` };
}
