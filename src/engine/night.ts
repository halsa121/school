import { warmTie } from './relations';
import { GAME_CONFIG } from '../config/gameConfig';
import { NIGHT_DAYS } from '../data/nightDays';
import { SCORED_SUBJECTS, getSubject, scoredIndex } from '../data/subjects';
import { getMajor } from '../data/universities';
import type { ClassId, FeedItem, Grade, NightClass, NightDays, SchoolState, ScoredSubjectId, Squad, Student, Teacher } from '../types';
import { clamp } from '../utils/format';
import { givenName, spend, type ActionResult } from './actions';
import { NIGHT_END, bellsOf } from './bells';
import { SEATS_PER_CLASS, driveDays } from './classLife';
import { hashId } from './hash';
import { nursing } from './maternityCore';
import { eyeOf, noticeStudy } from './insight';
import { isAbsent, lessonGain } from './learning';
import { sessionsOf } from './teamTable';
import { entriesOn, nationalExamOn, weekdayIndex, type Lesson } from './timetable';
import { BLOCKS, examYear, lightOf } from './wishes';

const N = GAME_CONFIG.night;
export { NIGHT_DAYS };
export const NIGHT_PATTERNS = Object.keys(NIGHT_DAYS) as NightDays[];
export { NIGHT_END };
/** Các em tới trường trước giờ học chừng này phút. */
export const NIGHT_EARLY = 25;

const gradeOf = (s: Pick<Student, 'classId'>): number => Number(s.classId?.slice(0, 2) ?? 0);
export const nightTitle = (n: Pick<NightClass, 'subject' | 'grade'>): string => `${getSubject(n.subject).name} khối ${n.grade}`;
const freeNight = (date: string): boolean => !entriesOn(date).some((e) => e.kind === 'nghi' || e.kind === 'he' || e.id === 'chuan_bi' || e.id === 'be_giang' || e.id === 'khai_giang');

/**
 * Em này có muốn học thêm lớp này không, 0–1. Nhà nghèo ngại học phí, em yếu môn thì cần, em lớp 12 nhìn đèn nguyện vọng,
 * còn lại tùy tính nết.
 */
export function nightInterest(s: Student, n: Pick<NightClass, 'subject' | 'paid'>, date: string): number {
  const index = scoredIndex(n.subject), mark = s.mastery[index] ?? 5, has = (id: string) => s.traits.includes(id), home = s.family.backgroundId;
  let want = 0.3 + clamp((6.4 - mark) * 0.11, 0, 0.34) + (mark >= 8 ? 0.06 : 0);
  if (n.paid) want += home === 'vuot_kho' ? -0.34 : home === 'tu_lap' ? -0.2 : home === 'tri_thuc' || home === 'kinh_doanh' ? 0.1 : 0;
  else want += home === 'vuot_kho' ? 0.12 : 0.03;
  if (has('can_cu') || has('cau_toan_so_sai') || has('ro_muc_tieu')) want += 0.15;
  if (has('hoc_gioi_huong_noi')) want += 0.12;
  if (has('ap_luc_gia_dinh')) want += 0.28;
  if (has('uoc_mo_du_hoc') && n.subject === 'anh') want += 0.4;
  if (has('hoc_lech')) want += mark >= 7.5 ? 0.18 : -0.15;
  if (has('thong_minh_luoi') || has('the_thao') || has('buong_binh')) want -= 0.12;
  if (s.insight.stage === 2 && s.best === n.subject) want += 0.12;
  if (has('hay_om_vat')) want -= 0.1;
  if (has('nuoc_den_chan')) want += date.slice(5) >= '03-01' && date.slice(5) < '06-01' ? 0.25 : -0.12;
  // Đèn vàng, đèn đỏ ở nguyện vọng có môn này thì sốt ruột hơn.
  for (const w of s.wishes?.picks ?? []) {
    const field = getMajor(w.major)?.field;
    if (!field || !BLOCKS[field].includes(n.subject)) continue;
    const light = lightOf(s, w, examYear(date));
    want += light === 'do' ? 0.16 : light === 'vang' ? 0.12 : 0.03;
  }
  return clamp(want, 0, 0.95);
}

const overlaps = (a: NightDays, b: NightDays): boolean => NIGHT_DAYS[a].days.some((d) => NIGHT_DAYS[b].days.includes(d));
/** Bao nhiêu em sẽ đăng ký nếu mở thêm lớp này. */
export function nightKeen(state: SchoolState, d: NightDraft): number {
  const id = 'toi-moi';
  return enroll({ ...state, nightClasses: [...state.nightClasses, { id: `toi-${Math.max(0, ...state.nightClasses.map((n) => Number(n.id.slice(4)))) + 1}`, ...d, teacherId: id, roomId: id, students: [], sessions: 0 }] }).nightClasses.find((n) => n.teacherId === id)?.students.length ?? 0;
}
/** Cho học sinh tự đăng ký: mỗi em nhiều nhất hai lớp, không trùng buổi. */
export function enroll(state: SchoolState): SchoolState {
  if (state.nightClasses.length === 0) return state;
  const taken = new Map<string, NightDays[]>(), month = state.date.slice(0, 7);
  const nightClasses = state.nightClasses.map((n) => {
    const keen = state.students.filter((s) => gradeOf(s) === n.grade).map((s) => ({ s, want: nightInterest(s, n, state.date) - hashId(`${s.id}|${n.id}|${month.slice(0, 4)}`, 140) }))
      .filter(({ s, want }) => want > 0 && (taken.get(s.id) ?? []).length < 2 && !(taken.get(s.id) ?? []).some((d) => overlaps(d, n.days))).sort((a, b) => b.want - a.want).slice(0, SEATS_PER_CLASS);
    for (const { s } of keen) taken.set(s.id, [...(taken.get(s.id) ?? []), n.days]);
    return { ...n, students: keen.map(({ s }) => s.id) };
  });
  return { ...state, nightClasses };
}

const clashes = (state: Pick<SchoolState, 'nightClasses'>, days: NightDays, test: (n: NightClass) => boolean, except?: string): boolean => state.nightClasses.some((n) => n.id !== except && overlaps(n.days, days) && test(n));
/** Thầy cô đúng môn còn rảnh các buổi đó, người vững chuyên môn đứng trước, người đang nuôi con nhỏ đứng sau cùng. */
export function nightTeachers(state: Pick<SchoolState, 'nightClasses' | 'teachers'> & Partial<Pick<SchoolState, 'teams'>>, subject: ScoredSubjectId, days: NightDays, except?: string): Teacher[] {
  const { group } = getSubject(subject);
  const coaching = new Set(state.teams?.squads.filter((q) => !q.done && q.slots.some((s) => s.half === 'toi' && NIGHT_DAYS[days].days.includes(s.day))).map((q) => q.coachId));
  return state.teachers.filter((t) => t.subjectGroup === group && !t.suspended && !coaching.has(t.id) && !clashes(state, days, (n) => n.teacherId === t.id, except)).sort((a, b) => Number(nursing(a)) - Number(nursing(b)) || b.stats.chuyenMon - a.stats.chuyenMon);
}
const freeRoom = (state: Pick<SchoolState, 'nightClasses' | 'rooms'>, grade: Grade, days: NightDays, except?: string) => state.rooms.filter((r) => r.classId !== null && !clashes(state, days, (n) => n.roomId === r.id, except)).sort((a, b) => Number(b.classId?.startsWith(String(grade))) - Number(a.classId?.startsWith(String(grade))) || b.level - a.level)[0];

export interface NightDraft { subject: ScoredSubjectId; grade: Grade; days: NightDays; paid: boolean }
export function nightProblem(state: SchoolState, d: NightDraft): string | null {
  if (!state.students.some((s) => gradeOf(s) === d.grade)) return `Trường chưa có khối ${d.grade}.`;
  if (state.nightClasses.some((n) => n.subject === d.subject && n.grade === d.grade && n.days === d.days)) return 'Lớp này đã mở rồi.';
  // Mỗi tối một khối chỉ học một môn; lớp mở từ trước ở bản lưu cũ vẫn học tiếp.
  if (state.nightClasses.some((n) => n.grade === d.grade && overlaps(n.days, d.days))) return `Khối ${d.grade} đã có lớp tối ${NIGHT_DAYS[d.days].name}.`;
  if (!state.teachers.some((t) => t.subjectGroup === getSubject(d.subject).group)) return `Chưa có thầy cô dạy ${getSubject(d.subject).name}.`;
  if (nightTeachers(state, d.subject, d.days).length === 0) return 'Thầy cô môn này đã bận các buổi đó.';
  return freeRoom(state, d.grade, d.days) ? null : 'Hết phòng trống các buổi đó.';
}
export function openNight(state: SchoolState, d: NightDraft): ActionResult {
  const problem = nightProblem(state, d), teacher = nightTeachers(state, d.subject, d.days)[0], room = freeRoom(state, d.grade, d.days);
  if (problem || !teacher || !room) return { state, ok: false, message: problem ?? 'Chưa mở được lớp.' };
  const id = `toi-${Math.max(0, ...state.nightClasses.map((n) => Number(n.id.slice(4)))) + 1}`;
  const next = enroll({ ...state, nightClasses: [...state.nightClasses, { id, ...d, teacherId: teacher.id, roomId: room.id, students: [], sessions: 0 }] }), count = next.nightClasses.find((n) => n.id === id)?.students.length ?? 0;
  if (count < N.minStudents) return { state, ok: false, message: `Mới có ${count} em đăng ký, cần ít nhất ${N.minStudents} em.` };
  return { state: next, ok: true, message: `Mở lớp ${nightTitle(d)}, ${count} em đăng ký.` };
}
export function closeNight(state: SchoolState, id: string): ActionResult {
  const gone = state.nightClasses.find((n) => n.id === id);
  if (!gone) return { state, ok: false, message: 'Lớp này đã đóng.' };
  return { state: { ...state, nightClasses: state.nightClasses.filter((n) => n !== gone) }, ok: true, message: `Đã đóng lớp ${nightTitle(gone)}.` };
}
/** Đổi người dạy một lớp tối. */
export function setNightTeacher(state: SchoolState, id: string, teacherId: string): ActionResult {
  const n = state.nightClasses.find((x) => x.id === id), t = n && nightTeachers(state, n.subject, n.days, id).find((x) => x.id === teacherId);
  return n && t ? { state: { ...state, nightClasses: state.nightClasses.map((x) => (x.id === id ? { ...x, teacherId } : x)) }, ok: true, message: `${t.fullName} dạy ${nightTitle(n)}.` } : { state, ok: false, message: 'Thầy cô này bận các buổi đó.' };
}
/** Thầy cô nghỉ dài ngày: lớp tối của người ấy giao ngay cho người cùng môn, không có ai thì đóng. */
export function replaceNight(state: SchoolState, gone: string): SchoolState {
  return state.nightClasses.filter((n) => n.teacherId === gone).reduce((next, n) => {
    const heir = nightTeachers(next, n.subject, n.days, n.id).find((t) => t.id !== gone);
    return { ...next, nightClasses: heir ? next.nightClasses.map((x) => (x.id === n.id ? { ...x, teacherId: heir.id } : x)) : next.nightClasses.filter((x) => x.id !== n.id) };
  }, state);
}
/** Đầu tháng đăng ký lại; thầy cô hoặc phòng không còn thì đổi, không đổi được hay quá vắng thì lớp nghỉ. */
export function refreshNight(state: SchoolState): SchoolState {
  if (state.nightClasses.length === 0) return state;
  let next = state;
  for (const n of state.nightClasses) {
    const teacher = state.teachers.some((t) => t.id === n.teacherId && !t.suspended) ? n.teacherId : nightTeachers(next, n.subject, n.days, n.id)[0]?.id;
    const room = state.rooms.some((r) => r.id === n.roomId && r.classId) ? n.roomId : freeRoom(next, n.grade, n.days, n.id)?.id;
    next = { ...next, nightClasses: next.nightClasses.flatMap((x) => (x.id !== n.id ? [x] : teacher && room ? [{ ...x, teacherId: teacher, roomId: room }] : [])) };
  }
  const full = enroll(next);
  // Tháng 9 mới nhập học, danh sách còn đang gom nên chưa đóng lớp vắng.
  return state.date.slice(5, 7) === '09' ? full : { ...full, nightClasses: full.nightClasses.filter((n) => n.students.length >= N.minStudents / 2) };
}

export interface NightSession { night: NightClass; teacher: Teacher; room: SchoolState['rooms'][number]; students: Student[]; /** Ca tối của đội tuyển. */ team?: Squad }
/** Các lớp học thêm và các đội tuyển học tối nay. */
export function nightsToday(state: SchoolState): NightSession[] {
  const day = weekdayIndex(state.date), teams = sessionsOf(state, 'toi');
  if ((state.nightClasses.length === 0 && teams.length === 0) || !freeNight(state.date) || nationalExamOn(state, state.date)) return [];
  const byId = new Map(state.students.map((s) => [s.id, s])), here = (id: string): Student[] => { const s = byId.get(id); return s && !isAbsent(state, s) ? [s] : []; };
  const training = teams.flatMap(({ squad, room, ids }): NightSession[] => {
    const teacher = state.teachers.find((t) => t.id === squad.coachId && !t.suspended), students = ids.flatMap(here), grade = (squad.grade ?? 11) as Grade;
    return teacher && room && students.length > 0 ? [{ night: { id: `dt-${squad.id}`, subject: squad.subject, grade, days: 't246', paid: false, teacherId: teacher.id, roomId: room.id, students: [...ids], sessions: squad.sessions }, teacher, room, students, team: squad }] : [];
  });
  // Tối nào học đội tuyển thì em không ngồi lớp học thêm.
  const away = new Set(teams.flatMap((t) => t.ids));
  return [...training, ...state.nightClasses.flatMap((night): NightSession[] => {
    const teacher = state.teachers.find((t) => t.id === night.teacherId && !t.suspended), room = state.rooms.find((r) => r.id === night.roomId);
    if (!NIGHT_DAYS[night.days].days.includes(day) || !teacher || !room) return [];
    const students = night.students.flatMap((id) => (away.has(id) ? [] : here(id).filter((s) => gradeOf(s) === night.grade)));
    return students.length > 0 ? [{ night, teacher, room, students }] : [];
  })];
}
export const hasNight = (state: SchoolState): boolean => nightsToday(state).length > 0;
export type NightStage = 'toi' | 'hoc' | 've';
export function nightStage(state: SchoolState, minute: number): NightStage | null {
  const { night } = bellsOf(state);
  if (minute < night - NIGHT_EARLY || !hasNight(state)) return null;
  return minute < night ? 'toi' : minute < NIGHT_END ? 'hoc' : 've';
}
/** Bài giảng trên cảnh: lớp học nhờ phòng của lớp nào thì dùng tên lớp ấy. */
export const nightLessons = (state: SchoolState): Lesson[] => nightsToday(state).flatMap(({ night, teacher, room }) => (room.classId ? [{ classId: room.classId as ClassId, subject: getSubject(night.subject), teacher, substitute: false }] : []));

/** 21:00 tan lớp tối: sức học, thiện cảm, học phí và thù lao. */
export function finishNight(input: SchoolState): { state: SchoolState; feed: FeedItem[] } {
  const sessions = nightsToday(input).filter((x) => !x.team);
  if (sessions.length === 0) return { state: input, feed: [] };
  const changed = new Map(input.students.map((s) => [s.id, s])), tired = new Map<string, number>();
  let income = 0, pay = 0;
  for (const { night, teacher, room, students } of sessions) {
    const subject = getSubject(night.subject), index = scoredIndex(night.subject), mates = new Set(students.map((s) => s.id));
    for (const { id } of students) {
      const s = changed.get(id) as Student, gain = lessonGain(s, subject, teacher, room.level, 0, Math.sign(driveDays(s, input.date))) * N.power;
      changed.set(id, noticeStudy({ ...s, mastery: s.mastery.map((m, i) => (i === index ? Math.min(10, m + gain) : m)), friends: s.friends.map((f) => (mates.has(f.studentId) ? warmTie(s.id, f, GAME_CONFIG.relations.night) : f)) }, index, GAME_CONFIG.insight.nightClass * eyeOf(teacher)));
    }
    if (night.paid) income += students.length * N.fee;
    pay += Math.round((N.pay * (0.6 + teacher.stats.chuyenMon / 125)) / 1000) * 1000;
    tired.set(teacher.id, (tired.get(teacher.id) ?? 0) + N.stamina);
  }
  const held = new Set(sessions.map((x) => x.night.id));
  let state: SchoolState = { ...input, students: input.students.map((s) => changed.get(s.id) ?? s), teachers: input.teachers.map((t) => (tired.has(t.id) ? { ...t, stats: { ...t.stats, doBen: clamp(t.stats.doBen - (tired.get(t.id) ?? 0), 0, 100) } } : t)), nightClasses: input.nightClasses.map((n) => (held.has(n.id) ? { ...n, sessions: n.sessions + 1 } : n)) };
  if (income > 0) state = spend(state, 'hoc_phi', 'Học phí lớp tối', -income);
  state = spend(state, 'luong', 'Thù lao dạy tối', pay);
  const first = sessions[0] as NightSession;
  return { state, feed: [{ icon: 'lop', text: sessions.length === 1 ? `Tan lớp tối ${nightTitle(first.night)}, ${first.students.length} em học với ${givenName(first.teacher.fullName)}.` : `Tan ${sessions.length} lớp học tối.`, tone: 'trung_tinh' }] };
}
export const NIGHT_SUBJECTS: readonly ScoredSubjectId[] = SCORED_SUBJECTS;
