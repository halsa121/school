import { PARENT_CHATS, REMIND_CHATS, TASKS, type TaskId } from '../data/activities';
import { SCORED_SUBJECTS, getSubject } from '../data/subjects';
import type { Appearance, ClassId, SchoolState, Student, Teacher } from '../types';
import { addDays } from '../utils/date';
import { fillText, givenName, politeName } from '../utils/names';
import { slipOf } from './classLife';
import type { Line } from './dialogue';
import { standingOf } from './grades';
import { hashId } from './hash';
import { extremes } from './meeting';
import { lessonsAt, weekdayIndex } from './timetable';
import { adultLook } from './traffic';

/** Mã của phụ huynh ngồi trong phòng giáo viên. */
export const GUEST_ID = 'khach_phu_huynh';
/** Chừng này em là vừa sân cho một buổi thể dục giữa giờ. */
export const DRILL_MAX = 112;

type Today = Pick<SchoolState, 'date'> & Partial<Pick<SchoolState, 'duty'>>;
/**
 * Hai bạn trực nhật của lớp trong ngày: bạn đầu quét lớp, bạn sau lau bảng. Cả lớp lần lượt tới phiên;
 * ai nghỉ học thì bạn kế tiếp làm thay. Hiệu trưởng giao riêng cho ai thì người đó làm tới hết hạn.
 */
export function dutyPair(state: Today, mates: readonly Student[], here: (s: Student) => boolean = () => true): Student[] {
  const classId = mates[0]?.classId, order = state.duty?.[classId ?? '10A1'], given = order && order.until >= state.date ? mates.filter((s) => order.ids.includes(s.id)) : [];
  const turns = [...mates].sort((a, b) => hashId(a.id, 101) - hashId(b.id, 101)), monday = addDays(state.date, -((weekdayIndex(state.date) + 7) % 7));
  const day = Math.round(Date.parse(monday) / 604_800_000) * 6 + Math.max(0, weekdayIndex(state.date)), from = turns.length ? (day * 2) % turns.length : 0;
  return [...new Set([...given, ...turns.slice(from), ...turns.slice(0, from)])].filter(here).slice(0, 2);
}

/** Thứ 3 và Thứ 5 cả trường tập thể dục giữa giờ. */
export const isDrillDay = (date: string): boolean => weekdayIndex(date) === 1 || weekdayIndex(date) === 3;

/** Thầy cô trực cổng buổi sáng: ưu tiên người trống tiết đầu. */
export function gateTeacher(state: Pick<SchoolState, 'date' | 'teachers' | 'timetables' | 'afternoonMode' | 'saturdayMorningClasses'>): Teacher | null {
  const busy = new Set(lessonsAt(state, state.date, 0).map((l) => l.teacher?.id));
  const free = state.teachers.filter((t) => !busy.has(t.id)), pool = free.length > 0 ? free : state.teachers;
  return pool[Math.floor(hashId(state.date, 102) * pool.length)] ?? null;
}

/** Em vừa đi muộn hoặc ngủ gật hôm nay được chủ nhiệm gọi ra nói chuyện. */
export function remindPair(state: SchoolState, present: readonly Student[], busy: ReadonlySet<string>, turn: string): { teacher: Teacher; student: Student; slip: 'di_muon' | 'ngu_gat' } | null {
  const homeroom = new Map<ClassId, Teacher>(state.teachers.flatMap((t) => (t.homeroomClass && !busy.has(t.id) ? [[t.homeroomClass, t] as const] : [])));
  const found = present.flatMap((student) => {
    const teacher = student.classId ? homeroom.get(student.classId) : undefined, slip = teacher ? slipOf(state, student) : null;
    return teacher && slip ? [{ teacher, student, slip }] : [];
  });
  return found.sort((a, b) => hashId(a.student.id + state.date + turn, 103) - hashId(b.student.id + state.date + turn, 103))[0] ?? null;
}

export interface ParentVisit { teacher: Teacher; student: Student; look: Appearance; topic: keyof typeof PARENT_CHATS }
/** Vài ngày lại có một phụ huynh ghé gặp chủ nhiệm vào hai tiết cuối buổi sáng, khi chủ nhiệm trống tiết. */
export function parentVisit(state: SchoolState, period: number, present: readonly Student[], teaching: ReadonlySet<string>): ParentVisit | null {
  if (period !== (hashId(state.date, 104) < 0.5 ? 3 : 4) || hashId(state.date, 105) > 0.55) return null;
  const hosts = state.teachers.filter((t) => t.homeroomClass && !teaching.has(t.id)), teacher = hosts[Math.floor(hashId(state.date, 106) * hosts.length)];
  if (!teacher) return null;
  // Phụ huynh ở tỉnh xa không ghé ngày thường được.
  const mates = present.filter((s) => s.classId === teacher.homeroomClass && !s.lodging);
  const topicOf = (s: Student): ParentVisit['topic'] => (slipOf(state, s) ? 'muon' : extremes(s).lowMark < 5.5 || standingOf(s).average < 6 ? 'yeu' : 'kha');
  // Nhà nào có chuyện cần nói thì tới trước.
  const urgent = mates.filter((s) => topicOf(s) !== 'kha'), pool = urgent.length > 0 && hashId(state.date, 107) < 0.7 ? urgent : mates;
  const student = pool[Math.floor(hashId(state.date, 108) * pool.length)];
  return student ? { teacher, student, look: adultLook(`ph-${student.id}`), topic: topicOf(student) } : null;
}
export function parentScript(state: Today, visit: ParentVisit): Line[] {
  const { low, high } = extremes(visit.student), subject = (i: number) => getSubject(SCORED_SUBJECTS[i] ?? 'toan').name;
  const list = PARENT_CHATS[visit.topic], chat = list[Math.floor(hashId(visit.student.id + state.date, 109) * list.length)] ?? [];
  const values = { a: politeName(visit.teacher).toLowerCase().startsWith('cô') ? 'cô' : 'thầy', b: givenName(visit.student.fullName), mon: subject(low), gioi: subject(high), ph: visit.look.gender === 'nam' ? 'anh' : 'chị' };
  return chat.map((text, i) => ({ speakerId: i % 2 === 0 ? visit.teacher.id : GUEST_ID, text: sentence(fillText(text, values)) }));
}
export function remindScript(state: Today, teacher: Teacher, student: Student, slip: 'di_muon' | 'ngu_gat'): Line[] {
  const list = REMIND_CHATS[slip], chat = list[Math.floor(hashId(student.id + state.date, 110) * list.length)] ?? [];
  const values = { thay: teacher.gender === 'nam' ? 'thầy' : 'cô', b: givenName(student.fullName) };
  return chat.map((text, i) => ({ speakerId: i % 2 === 0 ? teacher.id : student.id, text: sentence(fillText(text, values)) }));
}
/** Lời nói khi đang làm một việc; `other` là người cùng làm ở ngay cạnh. */
export function taskScript(state: Today, task: TaskId, me: Student | Teacher, other: Student | Teacher | null, turn: number): Line[] {
  const pool = TASKS[task].lines.filter((l) => l.length === 1 || other !== null);
  const chat = pool[Math.floor(hashId(me.id + state.date + task, 111 + turn) * pool.length)] ?? [];
  // Trong lời thầy cô, "chị" đổi theo người đang nghe.
  const call = (listener: Student | Teacher | null) => (listener?.gender === 'nam' ? 'anh' : 'chị');
  return chat.map((text, i) => {
    const speaker = i % 2 === 0 || !other ? me : other;
    if (text.includes('{')) return { speakerId: speaker.id, text: fillText(text, { thay: me.gender === 'nam' ? 'thầy' : 'cô' }) };
    return { speakerId: speaker.id, text: me.kind === 'teacher' ? text.replace(/(?<![\p{L}])chị(?![\p{L}])/gu, call(speaker === me ? other : me)) : text };
  });
}
const sentence = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
