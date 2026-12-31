import { FESTIVAL_CHATS, FESTIVAL_STAFF_CHATS } from '../data/festivalChats';
import { festivalOn } from './festive';
import { AFTER_EXAMS, AFTER_PAPER, BETWEEN_PAPERS, PAPER_CHATS, PROCTOR_CHATS } from '../data/examChats';
import { bellsOf } from './bells';
import { ENCOURAGE_CHATS, LESSON_INTRO, OFFICE_CHATS, STAFF_CHATS, STUDENT_ASIDE, STUDENT_CHATS, TEACHER_CALL, TEACHER_CORRECT, TEACHER_OPEN, TEACHER_PASS, TEACHER_PRAISE, TEACHER_WAKE, type ChatWhen } from '../data/dialogues';
import { SUBJECT_ASIDE, SUBJECT_CALL, SUBJECT_OPEN } from '../data/lessonTalk';
import { SUBJECT_QUESTIONS, TEACHER_PAUSE } from '../data/lessonTalkMore';
import { REVIEW_ASIDE, REVIEW_END, REVIEW_INTRO, REVIEW_LECTURES, REVIEW_OPEN, REVIEW_SUMMER } from '../data/lecturesReview';
import { BEST_CHATS, ORAL_CHATS, PLACE_CHATS, SUBJECT_CHATS, TIME_CHATS, type ChatPlace, type ChatTime } from '../data/placeChats';
import { GRADE_ASIDE, GRADE_CHATS, GRADE_END, GRADE_OPEN } from '../data/gradeTalk';
import { LECTURES, type Lecture } from '../data/lectures';
import { SCORED_SUBJECTS, getSubject } from '../data/subjects';
import type { ConcernId, ClassId, Grade, SchoolState, ScoredSubjectId, Student, Teacher } from '../types';
import { diffDays } from '../utils/date';
import { ceremonyIndoors } from './flagCeremony';
import { fillText, givenName as given, politeName } from '../utils/names';
import { driveDays, inConflict, slipOf } from './classLife';
import { formatMark, standingOf } from './grades';
import { hashId } from './hash';
import { getConcern } from '../data/meeting';
import { extremes, fillMeeting } from './meeting';
import { adultLook } from './traffic';
import { PRINCIPAL_ID, principalTitle } from './principal';
import { affinityBetween, romanceOf } from './relations';
import { calendarOf, finalExamNear, isExamDay, lessonsAt, papersOn, weekdayIndex, type Lesson } from './timetable';
import { phenomenaAt } from './phenomena';
import { isCold, isHot, isRaining, weatherToday } from './weather';
import { inSummer } from './review';

/** Một câu trong đoạn thoại; `whisper` là lời nói thầm, chỉ bạn cùng bàn nghe. */
export interface Line { speakerId: string; text: string; whisper?: true }

/** "Thầy Tuấn", "Cô Hoa". */
export const teacherCall = (t: Teacher): string => fillText('{t}', { t: politeName(t) });
const pick = <T>(list: readonly T[], id: string, salt: number): T => list[Math.floor(hashId(id, salt) * list.length)] as T;
const byTrait = (table: Readonly<Record<string, readonly string[]>>, traits: readonly string[], id: string, salt: number): string => {
  const own = traits.flatMap((t) => table[t] ?? []);
  return own.length > 0 ? pick(own, id, salt) : pick(Object.values(table).flat(), id, salt);
};

const gradeOf = (classId: string | null): Grade => { const n = Number(classId?.slice(0, 2)); return n === 11 || n === 12 ? n : 10; };
/** Bài giảng của tiết này: cùng lớp, cùng ngày, cùng tiết thì luôn là một bài; các tiết gần nhau trong tuần thì lần lượt qua hết các bài của khối. */
export function lectureOf(state: Pick<SchoolState, 'date'>, lesson: Lesson, period: number): Lecture {
  const id = lesson.subject.id, all = (lesson.review && REVIEW_LECTURES[id as ScoredSubjectId]) || LECTURES[id], grade = gradeOf(lesson.classId), day = diffDays('2026-01-05', state.date);
  const own = all.filter((l) => l.grade === grade), pool = own.length > 0 ? own : all;
  return pool[(Math.floor(hashId(lesson.classId + lesson.subject.id, 41) * pool.length) + day + period) % pool.length] as Lecture;
}

/**
 * Đoạn giảng bài: vào lớp, giảng, trò hỏi lại, gọi hai em trả lời, khép bài, chen vài câu nói thầm.
 * `live` là lời nói trên cảnh: một tiết chỉ kéo dài 45 giây nên mỗi tiết chọn một khúc của bài, có tiết nghe lúc mở bài, có tiết nghe lúc hỏi đáp.
 */
export function lessonScript(state: SchoolState, lesson: Lesson, period: number, mates: readonly Student[], live = false): { lecture: Lecture; lines: Line[] } {
  const lecture = lectureOf(state, lesson, period), { teacher, review = false } = lesson, subject = lesson.subject.id;
  const grade = gradeOf(lesson.classId), awake = mates.filter((s) => slipOf(state, s) !== 'ngu_gat');
  if (!teacher || awake.length === 0) return { lecture, lines: [] };
  const key = `${state.date}${lesson.classId}${period}`, index = SCORED_SUBJECTS.findIndex((s) => s === subject);
  const skill = (s: Student) => (index < 0 ? standingOf(s).average : s.mastery[index] ?? 5);
  const order = [...awake].sort((a, b) => hashId(a.id + key, 1) - hashId(b.id + key, 1));
  const half = [...order].sort((a, b) => skill(b) - skill(a));
  // Gọi một em đang yếu trước, rồi một em khá; lớp toàn em khá thì ai cũng trả lời đúng.
  const weak = order.find((s) => half.indexOf(s) >= half.length / 2 && skill(s) < 8), strong = order.find((s) => s !== weak && half.indexOf(s) < Math.ceil(half.length / 2)) ?? (order[0] as Student);
  const rest = order.filter((s) => s !== weak && s !== strong), aside = rest[0], curious = rest[1] ?? strong, gv = politeName(teacher), self = teacher.gender === 'nam' ? 'thầy' : 'cô';
  const fill = (text: string, em?: Student) => fillText(text, { gv, lop: lesson.classId, thay: self, bai: `“${lecture.title}”`, em: em ? given(em.fullName) : 'em' }), say = (text: string, em?: Student): Line => ({ speakerId: teacher.id, text: fill(text, em) });
  const sleeper = mates.find((s) => slipOf(state, s) === 'ngu_gat'), chance = (salt: number) => hashId(key, salt);
  const summer = review && inSummer(state.date), gradeOpen = review ? [...REVIEW_OPEN, ...(summer ? REVIEW_SUMMER.open : [])] : GRADE_OPEN[grade], gradeAside = review ? [...REVIEW_ASIDE, ...(summer ? REVIEW_SUMMER.aside : [])] : GRADE_ASIDE[grade];

  const open = say(chance(148) < 0.5 ? pick(SUBJECT_OPEN[subject], key, 2) : review || chance(151) < 0.55 ? pick(gradeOpen, key, 2) : byTrait(TEACHER_OPEN, teacher.traits, key, 2));
  const intro = say(pick(review ? REVIEW_INTRO : LESSON_INTRO, key, 6)), [first = intro, ...more] = lecture.explain.map((text) => say(text));
  const murmur: Line[] = aside ? [{ speakerId: aside.id, text: fillText(chance(149) < 0.45 ? pick(SUBJECT_ASIDE[subject], key, 3) : review || chance(152) < 0.6 ? pick(gradeAside, key, 3) : byTrait(STUDENT_ASIDE, aside.traits, key, 3), { gv }), whisper: true }] : [];
  const [hoi, dap] = pick(SUBJECT_QUESTIONS[subject], key, 11), question: Line[] = [{ speakerId: curious.id, text: fill(hoi) }, say(dap)];
  const wake = sleeper ? [say(pick(TEACHER_WAKE, key, 7), sleeper)] : [], pause = say(pick(TEACHER_PAUSE, key, 12));
  const call = say(`${lecture.ask} ${pick(chance(150) < 0.65 ? SUBJECT_CALL[subject] ?? TEACHER_CALL : TEACHER_CALL, key, 8)}`, weak ?? strong);
  const wrong = weak ? [{ speakerId: weak.id, text: fill(lecture.wrong) }, say(byTrait(TEACHER_CORRECT, teacher.traits, key, 4)), say(pick(TEACHER_PASS, key, 9), strong)] : [];
  const right: Line = { speakerId: strong.id, text: fill(lecture.right) }, praise = say(byTrait(TEACHER_PRAISE, teacher.traits, key, 5)), close = say(lecture.close), end = say(pick(review ? REVIEW_END : GRADE_END[grade], key, 10));
  if (!live) return { lecture, lines: [open, intro, first, ...murmur, ...more.slice(0, 1), ...(chance(153) < 0.5 ? [pause] : []), ...more.slice(1), ...wake, ...question, call, ...wrong, right, praise, close, end] };
  const part = chance(154);
  const lines = part < 0.3 ? [open, intro, first, ...murmur, ...more, ...question]
    : part < 0.6 ? [intro, first, call, ...wrong, right, close]
    : part < 0.85 ? [first, ...more.slice(-1), ...wake, call, ...wrong, right, praise, close]
    : [...question, ...more.slice(-1), pause, ...murmur, call, right, close, end];
  return { lecture, lines };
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
  if (weather.heavy && isRaining(weather, state.minuteOfDay)) list.push('mua');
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

/** Buổi trong ngày, ngày trong tuần, mùa trong năm và khối lớp đang đúng với hai em. */
function chatTimes(state: SchoolState, a: Student): ChatTime[] {
  const bells = bellsOf(state), now = state.minuteOfDay, day = weekdayIndex(state.date), month = Number(state.date.slice(5, 7)), out: ChatTime[] = [];
  const first = bells.morning[0]?.[1] ?? 0;
  out.push(now < first ? 'sang_som' : now >= bells.night - 40 ? 'buoi_toi' : now >= bells.noon && now < (bells.afternoon[0]?.[0] ?? bells.leave) ? 'nghi_trua' : now >= bells.leave - 20 ? 'cuoi_chieu' : 'ra_choi');
  if (day === 0 && now > first && !inSummer(state.date) && !ceremonyIndoors(state)) out.push('thu_hai');
  if (day === 4) out.push('thu_sau');
  if (day === 5) out.push('thu_bay');
  if (month === 9) out.push('dau_nam');
  if (month === 5) out.push('cuoi_nam');
  if (calendarOf(state.date).some((e) => e.id === 'tet_nguyen_dan' && e.end < state.date && diffDays(e.end, state.date) <= 12)) out.push('sau_tet');
  const grade = a.classId?.slice(0, 2);
  if (grade === '10' && (month >= 9 && month <= 11)) out.push('lop_10');
  if (grade === '11') out.push('lop_11');
  if (grade === '12' && (month <= 6 || month >= 11)) out.push('lop_12');
  return out;
}
/** Tiết vừa học xong và tiết sắp tới của lớp trong ngày. */
function lessonsAround(state: SchoolState, classId: ClassId | null): { last: Lesson | null; next: Lesson | null; lastPeriod: number } {
  if (!classId || papersOn(state.date)) return { last: null, next: null, lastPeriod: -1 };
  const bells = bellsOf(state), spans = [...bells.morning, ...bells.afternoon], of = (period: number) => (period < 0 ? null : lessonsAt(state, state.date, period).find((l) => l.classId === classId) ?? null);
  const done = spans.filter(([, to]) => to <= state.minuteOfDay).length - 1, ahead = spans.findIndex(([from]) => from >= state.minuteOfDay);
  return { last: of(done), next: ahead >= 0 && (spans[ahead]?.[0] ?? 0) - state.minuteOfDay < 60 ? of(ahead) : null, lastPeriod: done };
}
interface Topic { lines: readonly string[]; mon?: string; gvMon?: string; mieng?: string }
/** Chuyện hợp với chỗ đứng, giờ giấc, môn vừa học, điểm miệng vừa được ghi. */
function sceneTalk(state: SchoolState, a: Student, key: string, turn: number, place: ChatPlace | null): Topic | null {
  const salt = turn * 3 + 13, roll = hashId(key, turn * 3 + 14), { last, next, lastPeriod } = lessonsAround(state, a.classId);
  const about = (lesson: Lesson) => ({ mon: lesson.subject.name, gvMon: lesson.teacher ? politeName(lesson.teacher) : 'thầy cô' });
  const line = last && a.classId ? state.classBooks[a.classId]?.find((w) => diffDays(w.monday, state.date) < 7 && w.monday <= state.date)?.lines.find((l) => l.o === weekdayIndex(state.date) * 8 + lastPeriod) : undefined, oral = line?.mieng?.find(([id]) => id === a.id);
  if (last && oral && (oral[1] >= 8 || oral[1] < 5) && roll < 0.7) return { lines: pick(ORAL_CHATS[oral[1] >= 8 ? 'cao' : 'kem'], key, salt), ...about(last), mieng: formatMark(oral[1]) };
  if (roll < 0.3 && last) return { lines: pick(SUBJECT_CHATS[last.subject.id].sau, key, salt), ...about(last) };
  if (roll < 0.42 && next) return { lines: pick(SUBJECT_CHATS[next.subject.id].truoc, key, salt), ...about(next) };
  if (roll < 0.72 && place) return { lines: pick(PLACE_CHATS[place], key, salt) };
  if (roll >= 0.72 && roll < 0.82 && a.classId) return { lines: pick(GRADE_CHATS[gradeOf(a.classId)], key, salt) };
  if (roll < 0.95) return { lines: pick(TIME_CHATS[pick(chatTimes(state, a), key, salt + 1)], key, salt) };
  return a.best && a.insight.stage === 2 ? { lines: pick(BEST_CHATS, key, salt), mon: getSubject(a.best).name } : null;
}

/** Hai em nói chuyện, nội dung theo chỗ đứng, giờ giấc, môn học, quan hệ, điểm số, thời tiết và lịch thi thật. */
export function chatScript(state: SchoolState, a: Student, b: Student, turn = 0, place: ChatPlace | null = null): Line[] {
  const { list, days } = chatContexts(state, a, b);
  const pool = STUDENT_CHATS.filter((c) => list.includes(c.when) && (!c.trait || a.traits.includes(c.trait)));
  // Chuyện riêng của hai em và chuyện đang nóng được ưu tiên hơn chuyện phiếm.
  const special = pool.filter((c) => c.when !== 'luon_co' || c.trait), key = `${a.id}${b.id}${state.date}`;
  // Dịp lễ thì gần nửa số chuyện xoay quanh ngày hội; bạn đang giận nhau thì không có hứng.
  const fest = inConflict(a, b) ? null : festivalOn(state.date), festive = fest && hashId(key, turn * 3) < (fest.day === state.date ? 0.65 : 0.4) ? pick(FESTIVAL_CHATS[fest.def.id], key, turn * 3 + 2) : null;
  const chat = pick(special.length > 0 && hashId(key, turn * 3 + 1) < 0.7 ? special : pool, key, turn * 3 + 2);
  const homeroom = state.teachers.find((t) => t.homeroomClass === a.classId), exam = inConflict(a, b) ? null : examTalk(state, key, turn);
  // Quá nửa số chuyện là chuyện ngay lúc này, ngay chỗ này; còn lại là chuyện riêng và chuyện phiếm.
  const scene = exam || festive || inConflict(a, b) || hashId(key, turn * 3 + 15) >= 0.62 ? null : sceneTalk(state, a, key, turn, place);
  const values = { mon: exam?.mon ?? scene?.mon ?? '', gv_mon: scene?.gvMon ?? '', mieng: scene?.mieng ?? '', sau: exam?.sau ?? '', a: given(a.fullName), b: given(b.fullName), lop: a.classId ?? '', diem: formatMark(standingOf(a).average), ngay: String(days), gv: homeroom ? politeName(homeroom) : 'cô chủ nhiệm' };
  return (exam?.lines ?? festive ?? scene?.lines ?? chat.lines).map((text, i) => ({ speakerId: i % 2 === 0 ? a.id : b.id, text: fillText(text, values) }));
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
/** Phụ huynh lên phòng Hiệu trưởng: chào hỏi, nói chuyện của con, còn cách giải quyết thì để Hiệu trưởng tự quyết. */
export function officeCallScript(state: SchoolState, visit: { student: Student; concern: ConcernId }, parentId: string): Line[] {
  const { student, concern } = visit, texts = getConcern(concern).texts, you = adultLook(student.id).gender === 'nam' ? 'anh' : 'chị', child = given(student.fullName);
  const at = Math.floor(hashId(student.id + state.date, 189) * 3), text = texts[at % texts.length] ?? texts[0] ?? '';
  const hello = [`Mời ${you} ngồi, uống chén nước đã.`, `Chào ${you}, ${you} là phụ huynh em ${child} phải không?`, `${you === 'anh' ? 'Anh' : 'Chị'} lên từ sớm thế, có việc gì gấp không?`][at] ?? '';
  const close = [`Tôi hiểu rồi. Để tôi xem lại từng việc cùng ${you}.`, `Cảm ơn ${you} đã lên tận nơi. Việc này trường sẽ lo cùng gia đình.`, `${you === 'anh' ? 'Anh' : 'Chị'} nói vậy là đúng lúc lắm, tôi ghi lại đây rồi.`][at] ?? '';
  return [{ speakerId: PRINCIPAL_ID, text: hello }, { speakerId: parentId, text: fillMeeting(state, student, text) }, { speakerId: PRINCIPAL_ID, text: close }];
}
/** Hiệu trưởng gọi một em lên trò chuyện, nội dung theo tinh thần và điểm số của em. */
export function encourageScript(state: SchoolState, student: Student): Line[] {
  const { average, fromMarks } = standingOf(student);
  const mood = driveDays(student, state.date) < 0 ? 'buon' : fromMarks && average < 6 ? 'diem_thap' : fromMarks && average >= 8 ? 'diem_cao' : 'thuong';
  const title = principalTitle(state.principal);
  const values = { a: given(student.fullName), ht: title.toLowerCase(), thay: title.toLowerCase(), mon: getSubject(SCORED_SUBJECTS[extremes(student).low] ?? 'toan').name };
  return pick(ENCOURAGE_CHATS[mood], student.id + state.date, 6).map((text, i) => ({ speakerId: i % 2 === 0 ? PRINCIPAL_ID : student.id, text: fillText(text, values) }));
}
