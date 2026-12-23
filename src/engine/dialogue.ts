import { FESTIVAL_CHATS, FESTIVAL_STAFF_CHATS } from '../data/festivalChats';
import { festivalOn } from './festive';
import { AFTER_EXAMS, AFTER_PAPER, BETWEEN_PAPERS, PAPER_CHATS, PROCTOR_CHATS } from '../data/examChats';
import { bellsOf } from './bells';
import { ENCOURAGE_CHATS, LESSON_INTRO, OFFICE_CHATS, STAFF_CHATS, STUDENT_ASIDE, STUDENT_CHATS, TEACHER_CALL, TEACHER_CORRECT, TEACHER_OPEN, TEACHER_PASS, TEACHER_PRAISE, TEACHER_WAKE, type ChatWhen } from '../data/dialogues';
import { LECTURES, type Lecture } from '../data/lectures';
import { SCORED_SUBJECTS, getSubject } from '../data/subjects';
import type { SchoolState, Student, Teacher } from '../types';
import { diffDays } from '../utils/date';
import { fillText, givenName as given, politeName } from '../utils/names';
import { driveDays, inConflict, slipOf } from './classLife';
import { formatMark, standingOf } from './grades';
import { hashId } from './hash';
import { extremes } from './meeting';
import { PRINCIPAL_ID, principalTitle } from './principal';
import { affinityBetween, romanceOf } from './relations';
import { calendarOf, finalExamNear, isExamDay, papersOn, type Lesson } from './timetable';
import { phenomenaAt } from './phenomena';
import { isCold, isHot, weatherToday } from './weather';

/** Một câu trong đoạn thoại; `whisper` là lời nói thầm, chỉ bạn cùng bàn nghe. */
export interface Line { speakerId: string; text: string; whisper?: true }

/** "Thầy Tuấn", "Cô Hoa". */
export const teacherCall = (t: Teacher): string => fillText('{t}', { t: politeName(t) });
const pick = <T>(list: readonly T[], id: string, salt: number): T => list[Math.floor(hashId(id, salt) * list.length)] as T;
const byTrait = (table: Readonly<Record<string, readonly string[]>>, traits: readonly string[], id: string, salt: number): string => {
  const own = traits.flatMap((t) => table[t] ?? []);
  return own.length > 0 ? pick(own, id, salt) : pick(Object.values(table).flat(), id, salt);
};

/** Bài giảng của tiết này: cùng lớp, cùng ngày, cùng tiết thì luôn là một bài. */
export function lectureOf(state: Pick<SchoolState, 'date'>, lesson: Lesson, period: number): Lecture {
  const all = LECTURES[lesson.subject.id], grade = Number(lesson.classId.slice(0, 2));
  const own = all.filter((l) => l.grade === grade), pool = own.length > 0 ? own : all;
  return pick(pool, `${state.date}${lesson.classId}`, period);
}

/** Toàn bộ đoạn giảng bài: vào lớp, giảng, gọi hai em trả lời, khép bài, chen vài câu nói thầm. */
export function lessonScript(state: SchoolState, lesson: Lesson, period: number, mates: readonly Student[]): { lecture: Lecture; lines: Line[] } {
  const lecture = lectureOf(state, lesson, period), { teacher } = lesson;
  const awake = mates.filter((s) => slipOf(state, s) !== 'ngu_gat');
  if (!teacher || awake.length === 0) return { lecture, lines: [] };
  const key = `${state.date}${lesson.classId}${period}`, index = SCORED_SUBJECTS.findIndex((s) => s === lesson.subject.id);
  const skill = (s: Student) => (index < 0 ? standingOf(s).average : s.mastery[index] ?? 5);
  const order = [...awake].sort((a, b) => hashId(a.id + key, 1) - hashId(b.id + key, 1));
  const half = [...order].sort((a, b) => skill(b) - skill(a));
  // Gọi một em đang yếu trước, rồi một em khá; lớp toàn em khá thì ai cũng trả lời đúng.
  const weak = order.find((s) => half.indexOf(s) >= half.length / 2 && skill(s) < 8), strong = order.find((s) => s !== weak && half.indexOf(s) < Math.ceil(half.length / 2)) ?? (order[0] as Student);
  const aside = order.find((s) => s !== weak && s !== strong), gv = politeName(teacher), self = teacher.gender === 'nam' ? 'thầy' : 'cô';
  const say = (text: string, em?: Student): Line => ({ speakerId: teacher.id, text: fillText(text, { gv, lop: lesson.classId, thay: self, bai: `“${lecture.title}”`, em: em ? given(em.fullName) : 'em' }) });
  const sleeper = mates.find((s) => slipOf(state, s) === 'ngu_gat');
  const [first = '', ...rest] = lecture.explain;
  return {
    lecture,
    lines: [
      say(byTrait(TEACHER_OPEN, teacher.traits, key, 2)),
      say(pick(LESSON_INTRO, key, 6)),
      say(first),
      ...(aside ? [{ speakerId: aside.id, text: fillText(byTrait(STUDENT_ASIDE, aside.traits, key, 3), { gv }), whisper: true as const }] : []),
      ...rest.map((text) => say(text)),
      ...(sleeper ? [say(pick(TEACHER_WAKE, key, 7), sleeper)] : []),
      say(`${lecture.ask} ${pick(TEACHER_CALL, key, 8)}`, weak ?? strong),
      ...(weak ? [{ speakerId: weak.id, text: lecture.wrong }, say(byTrait(TEACHER_CORRECT, teacher.traits, key, 4)), say(pick(TEACHER_PASS, key, 9), strong)] : []),
      { speakerId: strong.id, text: lecture.right },
      say(byTrait(TEACHER_PRAISE, teacher.traits, key, 5)),
      say(lecture.close),
    ],
  };
}

const FESTIVE = ['nha_giao', 'hoi_trai', 'phu_nu', 'tet_nguyen_dan'];
/** Những hoàn cảnh đang đúng với hai em này. */
function chatContexts(state: SchoolState, a: Student, b: Student): { list: ChatWhen[]; days: number } {
  const list: ChatWhen[] = ['luon_co'];
  const weather = weatherToday(state), affinity = affinityBetween(a, b), romance = romanceOf(state, a.id);
  if (inConflict(a, b)) return { list: ['xich_mich'], days: 0 };
  if (affinity >= 80) list.push('tri_ky');
  if (romance && (romance.a === b.id || romance.b === b.id)) list.push(romance.stage >= 3 ? 'cap_doi' : 'cam_nang');
  if (isHot(weather)) list.push('nong');
  if (isCold(weather)) list.push('ret');
  if (weather.heavy) list.push('mua');
  list.push(...phenomenaAt(state, state.minuteOfDay).keys());
  list.push(state.rooms.some((r) => r.type === 'can_tin') ? 'co_can_tin' : 'thieu_can_tin');
  const { average, fromMarks } = standingOf(a);
  if (fromMarks && average >= 8) list.push('diem_cao');
  if (fromMarks && average < 6) list.push('diem_thap');
  const ahead = calendarOf(state.date).map((e) => ({ e, days: diffDays(state.date, e.start) })).filter((x) => x.days > 0 && x.days <= 12);
  const exam = ahead.find((x) => x.e.kind === 'thi');
  if (isExamDay(state.date)) list.push('dang_thi');
  else if (exam) list.push('sap_thi');
  if (ahead.some((x) => FESTIVE.includes(x.e.id))) list.push('sap_le');
  if (state.clubs.length > 0) list.push('co_nhom');
  if (state.policies.dien_thoai === 'thu') list.push('co_noi_quy');
  if (a.fondness >= 60) list.push('chu_nhiem');
  return { list, days: exam?.days ?? 0 };
}

/** Chuyện thi cử: vừa nộp bài thì hỏi nhau môn đó, mấy ngày sau thì nói về điểm. Phần lớn chuyện lúc này xoay quanh kỳ thi. */
function examTalk(state: SchoolState, key: string, turn: number): { lines: readonly string[]; mon: string; sau: string } | null {
  const papers = papersOn(state.date);
  if (papers) {
    const done = bellsOf(state).morning.filter(([, to]) => state.minuteOfDay >= to).length, last = papers[done - 1], next = papers[done];
    if (!last || hashId(key, turn * 3 + 11) > 0.88) return null;
    const roll = hashId(key, turn * 3 + 12), lines = next && roll < 0.25 ? pick(BETWEEN_PAPERS, key, turn * 3 + 13) : roll < 0.72 ? pick(PAPER_CHATS[last], key, turn * 3 + 13) : pick(AFTER_PAPER, key, turn * 3 + 13);
    return { lines, mon: getSubject(last).name, sau: next ? getSubject(next).name : '' };
  }
  const past = calendarOf(state.date).find((e) => e.id.startsWith('cuoi_ky') && e.end < state.date && diffDays(e.end, state.date) <= 5);
  return past && hashId(key, turn * 3 + 11) < 0.55 ? { lines: pick(AFTER_EXAMS, key, turn * 3 + 13), mon: '', sau: '' } : null;
}

/** Hai em nói chuyện, nội dung theo quan hệ, điểm số, thời tiết và lịch thi thật. */
export function chatScript(state: SchoolState, a: Student, b: Student, turn = 0): Line[] {
  const { list, days } = chatContexts(state, a, b);
  const pool = STUDENT_CHATS.filter((c) => list.includes(c.when) && (!c.trait || a.traits.includes(c.trait)));
  // Chuyện riêng của hai em và chuyện đang nóng được ưu tiên hơn chuyện phiếm.
  const special = pool.filter((c) => c.when !== 'luon_co' || c.trait), key = `${a.id}${b.id}${state.date}`;
  // Dịp lễ thì gần nửa số chuyện xoay quanh ngày hội; bạn đang giận nhau thì không có hứng.
  const fest = inConflict(a, b) ? null : festivalOn(state.date), festive = fest && hashId(key, turn * 3) < (fest.day === state.date ? 0.65 : 0.4) ? pick(FESTIVAL_CHATS[fest.def.id], key, turn * 3 + 2) : null;
  const chat = pick(special.length > 0 && hashId(key, turn * 3 + 1) < 0.7 ? special : pool, key, turn * 3 + 2);
  const homeroom = state.teachers.find((t) => t.homeroomClass === a.classId), exam = inConflict(a, b) ? null : examTalk(state, key, turn);
  const values = { mon: exam?.mon ?? '', sau: exam?.sau ?? '', a: given(a.fullName), b: given(b.fullName), lop: a.classId ?? '', diem: formatMark(standingOf(a).average), ngay: String(days), gv: homeroom ? politeName(homeroom) : 'cô chủ nhiệm' };
  return (exam?.lines ?? festive ?? chat.lines).map((text, i) => ({ speakerId: i % 2 === 0 ? a.id : b.id, text: fillText(text, values) }));
}

const someClass = (state: SchoolState, t: Teacher): string => t.homeroomClass ?? t.assignedClasses[0] ?? state.students[0]?.classId ?? '10A1';
export function staffScript(state: SchoolState, a: Teacher, b: Teacher, turn = 0): Line[] {
  const key = `${a.id}${b.id}${state.date}`, fest = festivalOn(state.date);
  const chat = pick(finalExamNear(state.date) && hashId(key, turn + 8) < 0.7 ? PROCTOR_CHATS : fest && hashId(key, turn + 9) < (fest.day === state.date ? 0.7 : 0.35) ? FESTIVAL_STAFF_CHATS[fest.def.id] : STAFF_CHATS, key, turn);
  return chat.map((text, i) => {
    const listener = i % 2 === 0 ? b : a, call = listener.gender === 'nu' ? 'chị' : 'anh';
    return { speakerId: i % 2 === 0 ? a.id : b.id, text: fillText(text, { a: given(listener.fullName), lop: someClass(state, b) }).replace(/chị/g, call).replace(/Chị/g, call.charAt(0).toUpperCase() + call.slice(1)) };
  });
}
/** Hiệu trưởng uống trà với một thầy cô. */
export function officeScript(state: SchoolState, guest: Teacher, turn = 0): Line[] {
  const chat = pick(OFFICE_CHATS, `${guest.id}${state.date}`, turn);
  return chat.map((text, i) => ({ speakerId: i % 2 === 0 ? PRINCIPAL_ID : guest.id, text: fillText(text, { a: politeName(guest), lop: someClass(state, guest) }) }));
}
/** Hiệu trưởng gọi một em lên trò chuyện, nội dung theo tinh thần và điểm số của em. */
export function encourageScript(state: SchoolState, student: Student): Line[] {
  const { average, fromMarks } = standingOf(student);
  const mood = driveDays(student, state.date) < 0 ? 'buon' : fromMarks && average < 6 ? 'diem_thap' : fromMarks && average >= 8 ? 'diem_cao' : 'thuong';
  const title = principalTitle(state.principal);
  const values = { a: given(student.fullName), ht: title.toLowerCase(), thay: title.toLowerCase(), mon: getSubject(SCORED_SUBJECTS[extremes(student).low] ?? 'toan').name };
  return pick(ENCOURAGE_CHATS[mood], student.id + state.date, 6).map((text, i) => ({ speakerId: i % 2 === 0 ? PRINCIPAL_ID : student.id, text: fillText(text, values) }));
}
