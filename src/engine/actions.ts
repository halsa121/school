import { GAME_CONFIG } from '../config/gameConfig';
import { scaled } from '../data/rooms';
import { sumTraitPercent } from '../data/traits';
import type {
  ClassId,
  EmoteKind,
  ISODate,
  LedgerCategory,
  ProfileNote,
  SchoolState,
  Student,
  Teacher,
} from '../types';
import { diffDays } from '../utils/date';
import { clamp, formatVND } from '../utils/format';
import { reputationChange, withReputation } from './fame';
import { addDrive } from './classLife';
import { bestRoom } from './learning';
import { easeSlump } from './slump';
import { repairTimetables } from './scheduler';

/** Kết quả một hành động: trạng thái mới + lời nhắn cho người chơi. */
export interface ActionResult {
  state: SchoolState;
  ok: boolean;
  message: string;
  reaction?: { personId: string; emote: EmoteKind };
}

const fail = (state: SchoolState, message: string): ActionResult => ({ state, ok: false, message });
export const givenName = (fullName: string) => fullName.split(' ').slice(-2).join(' ');

function updateStudent(state: SchoolState, id: string, patch: (s: Student) => Student): SchoolState {
  return { ...state, students: state.students.map((s) => (s.id === id ? patch(s) : s)) };
}

function updateTeacher(state: SchoolState, id: string, patch: (t: Teacher) => Teacher): SchoolState {
  return { ...state, teachers: state.teachers.map((t) => (t.id === id ? patch(t) : t)) };
}

const addNote = (notes: ProfileNote[], note: ProfileNote): ProfileNote[] => [note, ...notes].slice(0, 40);

export function spend(state: SchoolState, category: LedgerCategory, label: string, amount: number): SchoolState {
  const id = `gd-${Number(state.ledger[0]?.id.slice(3) ?? 0) + 1}`;
  return {
    ...state,
    fund: state.fund - amount,
    ledger: [{ id, date: state.date, category, label, amount: -amount }, ...state.ledger].slice(0, 400),
  };
}

/** Số ngày còn phải chờ; 0 = dùng được ngay. */
export function cooldownLeft(lastUsed: ISODate | null, today: ISODate, cooldownDays: number): number {
  return lastUsed === null ? 0 : Math.max(0, cooldownDays - diffDays(lastUsed, today));
}

/** Số ngày hăng hái nhận được khi được trò chuyện, động viên. */
export const encourageDays = (student: Student, office = 0): number => Math.round((GAME_CONFIG.encourage.driveDays + scaled(GAME_CONFIG.roomEffects.officeTalk, office)) * (1 + sumTraitPercent(student.traits, 'encouragePower') / 100));
/** Nhắc nhở: điểm rèn luyện tăng, em buồn mất mấy ngày. */
export const remindEffect = (student: Student): { conduct: number; sadDays: number } => ({
  conduct: GAME_CONFIG.remind.conduct,
  sadDays: Math.round(GAME_CONFIG.remind.sadDays * (1 + sumTraitPercent(student.traits, 'remindPenalty') / 100)),
});

export function togglePin(state: SchoolState, studentId: string): ActionResult {
  const student = state.students.find((s) => s.id === studentId);
  if (!student) return fail(state, 'Không tìm thấy học sinh.');
  const pinnedCount = state.students.filter((s) => s.pinned).length;
  if (!student.pinned && pinnedCount >= GAME_CONFIG.maxPinnedStudents)
    return fail(state, `Đã ghim đủ ${GAME_CONFIG.maxPinnedStudents} học sinh. Bỏ ghim một bạn trước nhé.`);
  return {
    state: updateStudent(state, studentId, (s) => ({ ...s, pinned: !s.pinned })),
    ok: true,
    message: student.pinned ? `Đã bỏ ghim ${student.fullName}.` : `Đã ghim ${student.fullName} để theo dõi.`,
  };
}

export function encourageStudent(state: SchoolState, studentId: string): ActionResult {
  const student = state.students.find((s) => s.id === studentId);
  if (!student) return fail(state, 'Không tìm thấy học sinh.');
  if (cooldownLeft(student.lastEncouragedOn, state.date, GAME_CONFIG.encourage.cooldownDays) > 0)
    return fail(state, `Hôm nay đã trò chuyện với ${givenName(student.fullName)} rồi.`);
  const days = encourageDays(student, bestRoom(state, 'phong_hieu_truong'));
  return {
    state: updateStudent(state, studentId, (s) => ({
      ...addDrive(easeSlump(s), days, state.date),
      lastEncouragedOn: state.date,
      fondness: clamp(s.fondness + 1, 0, 100),
      notes: addNote(s.notes, { date: state.date, text: 'Hiệu trưởng trò chuyện, động viên.', tone: 'tot' }),
    })),
    ok: true,
    message: `${givenName(student.fullName)} vui hẳn lên, hăng hái học thêm ${days} ngày.`,
    reaction: { personId: studentId, emote: 'tim' },
  };
}

export function remindStudent(state: SchoolState, studentId: string): ActionResult {
  const student = state.students.find((s) => s.id === studentId);
  if (!student) return fail(state, 'Không tìm thấy học sinh.');
  if (cooldownLeft(student.lastRemindedOn, state.date, GAME_CONFIG.remind.cooldownDays) > 0)
    return fail(state, `Hôm nay đã nhắc nhở ${givenName(student.fullName)} rồi.`);
  const effect = remindEffect(student);
  return {
    state: updateStudent(state, studentId, (s) => ({
      ...addDrive(s, -effect.sadDays, state.date),
      conduct: clamp(s.conduct + effect.conduct, 0, 100),
      lastRemindedOn: state.date,
      notes: addNote(s.notes, { date: state.date, text: 'Bị nhắc nhở nền nếp.', tone: 'xau' }),
    })),
    ok: true,
    message: `${givenName(student.fullName)} đứng nghiêm lắng nghe, sẽ giữ nền nếp hơn${effect.sadDays > 0 ? ` nhưng buồn ${effect.sadDays} ngày` : ''}.`,
    reaction: { personId: studentId, emote: 'cham_than' },
  };
}

export function raiseSalary(state: SchoolState, teacherId: string): ActionResult {
  const teacher = state.teachers.find((t) => t.id === teacherId);
  if (!teacher) return fail(state, 'Không tìm thấy giáo viên.');
  const { percent, haiLong, cooldownDays } = GAME_CONFIG.salaryRaise;
  const wait = cooldownLeft(teacher.lastRaiseOn, state.date, cooldownDays);
  if (wait > 0) return fail(state, `Vừa tăng lương gần đây, chờ thêm ${wait} ngày.`);
  const monthlySalary = Math.round((teacher.monthlySalary * (1 + percent / 100)) / 50_000) * 50_000;
  return {
    state: updateTeacher(state, teacherId, (t) => ({
      ...t,
      monthlySalary,
      stats: { ...t.stats, haiLong: clamp(t.stats.haiLong + haiLong, 0, 100) },
      lastRaiseOn: state.date,
      notes: addNote(t.notes, { date: state.date, text: `Tăng lương lên ${formatVND(monthlySalary)}/tháng.`, tone: 'tot' }),
    })),
    ok: true,
    message: `Lương mới của ${teacher.fullName}: ${formatVND(monthlySalary)}/tháng, Hài lòng +${haiLong}.`,
    reaction: { personId: teacherId, emote: 'not_nhac' },
  };
}

export function giveBonus(state: SchoolState, teacherId: string): ActionResult {
  const teacher = state.teachers.find((t) => t.id === teacherId);
  if (!teacher) return fail(state, 'Không tìm thấy giáo viên.');
  const { amount, haiLong, cooldownDays } = GAME_CONFIG.bonus;
  const wait = cooldownLeft(teacher.lastBonusOn, state.date, cooldownDays);
  if (wait > 0) return fail(state, `Vừa thưởng gần đây, chờ thêm ${wait} ngày.`);
  if (state.fund < amount) return fail(state, `Ngân quỹ không đủ ${formatVND(amount)} để thưởng.`);
  const paid = spend(state, 'thuong', `Thưởng nóng ${teacher.fullName}`, amount);
  return {
    state: updateTeacher(paid, teacherId, (t) => ({
      ...t,
      stats: { ...t.stats, haiLong: clamp(t.stats.haiLong + haiLong, 0, 100) },
      lastBonusOn: state.date,
      notes: addNote(t.notes, { date: state.date, text: `Nhận thưởng nóng ${formatVND(amount)}.`, tone: 'tot' }),
    })),
    ok: true,
    message: `${teacher.fullName} nhận thưởng ${formatVND(amount)}, Hài lòng +${haiLong}.`,
    reaction: { personId: teacherId, emote: 'tim' },
  };
}

/** Mỗi lớp luôn có đúng một GVCN; gán người mới sẽ thay người cũ. */
export function assignHomeroom(state: SchoolState, teacherId: string, classId: ClassId): ActionResult {
  const teacher = state.teachers.find((t) => t.id === teacherId);
  if (!teacher) return fail(state, 'Không tìm thấy giáo viên.');
  if (teacher.contract.kind !== 'co_huu') return fail(state, 'Chỉ giáo viên cơ hữu mới làm chủ nhiệm.');
  if (teacher.suspended) return fail(state, `${teacher.fullName} ${teacher.suspended.baby ? 'đang nghỉ thai sản' : teacher.suspended.ill ? 'đang nghỉ ốm' : 'đang bị tạm đình chỉ'}.`);
  if (teacher.homeroomClass === classId) return fail(state, `${teacher.fullName} đang là chủ nhiệm ${classId}.`);
  if (teacher.homeroomClass) return fail(state, `${teacher.fullName} đang chủ nhiệm ${teacher.homeroomClass}, cần bàn giao lớp đó trước.`);
  const previous = state.teachers.find((t) => t.homeroomClass === classId);
  let next = state;
  if (previous) {
    next = updateTeacher(next, previous.id, (t) => ({
      ...t,
      homeroomClass: null,
      notes: addNote(t.notes, { date: state.date, text: `Bàn giao chủ nhiệm ${classId}.`, tone: 'trung_tinh' }),
    }));
  }
  next = updateTeacher(next, teacherId, (t) => ({
    ...t,
    homeroomClass: classId,
    assignedClasses: t.assignedClasses.includes(classId) ? t.assignedClasses : [...t.assignedClasses, classId],
    notes: addNote(t.notes, { date: state.date, text: `Nhận chủ nhiệm lớp ${classId}.`, tone: 'tot' }),
  }));
  return {
    state: repairTimetables(next),
    ok: true,
    message: previous
      ? `${teacher.fullName} thay ${previous.fullName} làm chủ nhiệm ${classId}.`
      : `${teacher.fullName} làm chủ nhiệm ${classId}.`,
    reaction: { personId: teacherId, emote: 'cham_than' },
  };
}

/** Thêm / bớt một lớp khỏi danh sách phụ trách của giáo viên. */
export function toggleAssignedClass(state: SchoolState, teacherId: string, classId: ClassId): ActionResult {
  const teacher = state.teachers.find((t) => t.id === teacherId);
  if (!teacher) return fail(state, 'Không tìm thấy giáo viên.');
  if (teacher.suspended) return fail(state, `${teacher.fullName} ${teacher.suspended.baby ? 'đang nghỉ thai sản' : teacher.suspended.ill ? 'đang nghỉ ốm' : 'đang bị tạm đình chỉ'}.`);
  const assigned = teacher.assignedClasses.includes(classId);
  if (assigned && teacher.homeroomClass === classId)
    return fail(state, `${teacher.fullName} đang chủ nhiệm ${classId}, không thể rút khỏi lớp.`);
  if (assigned && state.teachers.filter((t) => t.assignedClasses.includes(classId)).length <= 1)
    return fail(state, `Lớp ${classId} cần ít nhất một giáo viên đứng lớp.`);
  return {
    state: repairTimetables(updateTeacher(state, teacherId, (t) => ({
      ...t,
      assignedClasses: assigned ? t.assignedClasses.filter((c) => c !== classId) : [...t.assignedClasses, classId],
      notes: addNote(t.notes, { date: state.date, text: assigned ? `Thôi phụ trách lớp ${classId}.` : `Phụ trách lớp ${classId}.`, tone: 'trung_tinh' }),
    }))),
    ok: true,
    message: assigned ? `${teacher.fullName} thôi dạy lớp ${classId}.` : `${teacher.fullName} dạy lớp ${classId}.`,
  };
}

/** Trao học bổng khuyến học, mở từ Cấp 4: em hăng hái học suốt một thời gian dài. */
export function giveScholarship(state: SchoolState, studentId: string): ActionResult {
  const student = state.students.find((s) => s.id === studentId);
  const rule = GAME_CONFIG.scholarship;
  if (!student) return fail(state, 'Không tìm thấy học sinh.');
  if (state.level < rule.minLevel) return fail(state, `Quỹ học bổng mở ở Cấp ${rule.minLevel}.`);
  const last = student.notes.find((n) => n.text.startsWith('Nhận học bổng'))?.date ?? null;
  const wait = cooldownLeft(last, state.date, rule.cooldownDays);
  if (wait > 0) return fail(state, `Em vừa nhận học bổng, chờ thêm ${wait} ngày.`);
  if (state.fund < rule.amount) return fail(state, `Ngân quỹ không đủ ${formatVND(rule.amount)}.`);
  const paid = spend(state, 'thuong', `Học bổng cho ${student.fullName}`, rule.amount);
  return {
    state: {
      ...updateStudent(paid, studentId, (s) => ({
        ...addDrive(s, rule.driveDays, state.date, rule.driveDays),
        notes: addNote(s.notes, { date: state.date, text: `Nhận học bổng ${formatVND(rule.amount)}.`, tone: 'tot' }),
      })),
      reputation: withReputation(paid, reputationChange(rule.reputation)),
    },
    ok: true,
    message: `${student.fullName} nhận học bổng ${formatVND(rule.amount)}.`,
    reaction: { personId: studentId, emote: 'tim' },
  };
}
