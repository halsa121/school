import { campusSick } from './campusCore';
import { LODGING } from '../data/lodging';
import { rents } from './lodging';
import { GAME_CONFIG } from '../config/gameConfig';
import { repeating } from './verdict';
import { slumpDrop } from './slumpCore';
import { academicStartYear, semesterIndex } from '../data/calendarVN';
import { countsAs, scaled } from '../data/rooms';
import { SCORED_SUBJECTS, getSubject, isNearGroup, scoredIndex, type SubjectDef } from '../data/subjects';
import { sumEffect, sumTraitPercent } from '../data/traits';
import type { BookLine, ClassId, FeedItem, MarkKind, RoomTypeId, SchoolState, SemesterBook, Student, SubjectId, SubjectMarks, Teacher } from '../types';
import { addDays, diffDays } from '../utils/date';
import { clamp } from '../utils/format';
import { FRONT_SEATS, activeSpeech, classmates, driveDays, groupByClass, inConflict, officerPower, ruleTotal, seatMap, slipOf } from './classLife';
import { formatMark, round1, schoolTermAverage, strongSubjects } from './grades';
import { hashId } from './hash';
import { eyeOf, noticeMark, setting } from './insight';
import { inChuyen, inStream } from './elite';
import { branchClasses, branchLesson, classroomLevel } from './branchCore';
import { bookLesson } from './mentorCore';
import { strainDrag, strainMark, streamLesson } from './strain';
import { sweethearts } from './relations';
import { newRng, type Rng } from './rng';
import { calendarOf, commonTestOn, lessonsAt, testsAt, subjectOfLesson, type Lesson, finalExamNear, papersOn } from './timetable';
import { lasts } from './lasting';
import { examLift } from './exams';
import { isCold, isHot, isRaining, weatherToday } from './weather';
import { bellsOf } from './bells';
import { S as CLB, societyOn } from './societyCore';
import { teachingLift } from './posts';
import { excused, onLeave, teamDay } from './teamCore';
import { service } from './workers';
import { fileLines, testLine, writeLine } from './classBook';
import { coldSick, policyTotal } from './policies';
import { rippleOf, rippleStudy, ripplesByStudent } from './ripples';
import { comboOf } from '../data/combos';
import { onBreak } from './review';

const RT = GAME_CONFIG.retake;
const L = GAME_CONFIG.learning;
const M = GAME_CONFIG.marks;
const E = GAME_CONFIG.roomEffects;
const C = GAME_CONFIG.cooling;

export const bestRoom = (state: Pick<SchoolState, 'rooms'> & Partial<Pick<SchoolState, 'date' | 'lasting'>>, type: RoomTypeId): number => type === 'can_tin' && state.date && lasts({ date: state.date, ...(state.lasting ? { lasting: state.lasting } : {}) }, 'dong_can_tin') ? 0 : state.rooms.reduce((best, r) => (countsAs(r.type, type) && r.level > best ? r.level : best), 0);
const roomEffect = (state: Pick<SchoolState, 'rooms'>, type: RoomTypeId, values: readonly number[]): number => scaled(values, bestRoom(state, type));

// ---------------------------------------------------------------------------
// Nghỉ học
// ---------------------------------------------------------------------------

/** Hôm nay em có nghỉ học không. Trời rét, mưa dễ ốm hơn; tủ thuốc trong lớp, Phòng Y tế và sân thể dục giúp đỡ ốm. */
/** Em đang đi trao đổi ở Trường Kết nghĩa: vắng có phép, không tính vào số buổi nghỉ. */
export const onExchange = (state: Pick<SchoolState, 'summit' | 'date'>, id: string): boolean => { const e = state.summit.exchange; return e !== null && e.from <= state.date && state.date < e.until && e.ids.includes(id); };
export function isAbsent(state: SchoolState, student: Student): boolean {
  if (onExchange(state, student.id) || onBreak(state, student)) return true;
  if ((student.suspendedUntil && student.suspendedUntil > state.date) || (student.restUntil && student.restUntil > state.date)) return true;
  if (student.slump?.kind === 'bo_buoi' && hashId(student.id + state.date, 773) < GAME_CONFIG.retake.slump.skip) return true;
  const roll = hashId(student.id + state.date, 91);
  if (roll > 0.12) return false;
  const w = weatherToday(state);
  const classroom = classroomLevel(state, student.classId) ?? 1;
  const cupboard = classroom >= 3 ? 0.7 : 1;
  const care = 1 - Math.max(roomEffect(state, 'phong_y_te', E.clinic) / 100, 0) * (0.5 + 0.6 * service(state, 'y_te'));
  const season = coldSick(state, w.temp) * (isCold(w) || w.rain !== null ? GAME_CONFIG.absence.sickSeason : 1);
  const fit = 1 - roomEffect(state, 'san_the_duc', E.courtHealth) / 100;
  return roll < GAME_CONFIG.absence.daily * Math.max(0.2, 1 + sumTraitPercent(student.traits, 'absence') / 100) * season * cupboard * care * fit * (rents(student) ? LODGING.absence : student.lodging?.site ? campusSick(state, student) : 1) * (state.clubs.includes('the_thao') ? 0.8 : 1) * (societyOn(state, 'ky_nang') ? CLB.sick : 1) * (societyOn(state, 'the_thao') ? CLB.sporty : 1);
}

// ---------------------------------------------------------------------------
// Tiến bộ
// ---------------------------------------------------------------------------

/** Hệ số giảng dạy của một giáo viên; không có ai đứng lớp thì học sinh tự học. */
export function teachingFactor(teacher: Teacher | null, subject: SubjectDef): number {
  if (!teacher) return 0.35;
  const fit = teacher.subjectGroup === subject.group ? 1 : isNearGroup(teacher.subjectGroup, subject.group) ? 0.93 : 0.75;
  const s = teacher.stats;
  return (0.5 + s.chuyenMon / 100) * (0.92 + s.truyenCamHung / 700) * (1 + sumTraitPercent(teacher.traits, 'teachingPower') / 100) * (s.doBen < 25 ? 0.8 : 1) * fit;
}

export function ceilingOf(student: Pick<Student, 'id' | 'traits' | 'potential' | 'best'>, subject: SubjectDef, teacher: Teacher | null, classroomLevel: number): number {
  const { tier, lean } = student.potential;
  const leaning = lean === 'toan_dien' ? L.leanCeiling * 0.45 : lean === subject.field ? L.leanCeiling : 0;
  const support = (clamp(((teacher?.stats.chuyenMon ?? 40) - 50) / 45, 0, 1) + (classroomLevel - 1) / 9) / 2;
  const best = student.best === subject.id ? L.bestCeiling : 0, strong = strongSubjects(student), tilt = strong.length === 0 ? 0 : sumEffect(student.traits, 'lopsided', (e) => (strong.includes(scoredIndex(subject.id)) ? e.strong : e.weak));
  return Math.min(10, (L.ceiling[tier - 1] ?? 7) + leaning + tilt + best + support * L.supportCeiling);
}

/** Sức học tăng sau một tiết: người dạy, phòng học, tiềm năng, tinh thần và khoảng cách còn lại tới trần. */
export function lessonGain(student: Student, subject: SubjectDef, teacher: Teacher | null, classroomLevel: number, extraPercent: number, driving: number): number {
  const index = scoredIndex(subject.id), now = student.mastery[index] ?? 0;
  const room = 1 + scaled(E.classroom, classroomLevel) / 100;
  const { tier, lean } = student.potential;
  const talent = (L.pace[tier - 1] ?? 1) * (student.best === subject.id ? L.bestPace : 1) * (1 + (lean === subject.field ? L.leanPace : lean === 'toan_dien' ? L.leanPace * 0.4 : 0)) * (1 + sumEffect(student.traits, 'learn', (e) => (e.field === subject.field || e.field === 'toan_dien' ? e.percent : 0)) / 100 + sumEffect(student.traits, 'learnSubject', (e) => (e.subject === subject.id ? e.percent : 0)) / 100);
  const space = clamp((ceilingOf(student, subject, teacher, classroomLevel) - now) / L.easing, 0, 1);
  const lessons = Math.max(1, subject.weekly[0] + subject.weekly[1]) * L.schoolWeeks;
  return (L.perYear / lessons) * teachingFactor(teacher, subject) * room * talent * (1 + driving * L.driveBonus) * (1 + extraPercent / 100) * space;
}

/** Trên 35°C, phòng chưa có điều hòa (dưới bậc 6) thì ngồi học mệt, chỉ phát huy được một phần. */
export const heatShare = (state: SchoolState, type: RoomTypeId): number => (isHot(weatherToday(state)) && bestRoom(state, type) < C.from ? C.hotRoom : 1);
function functionRoomPercent(state: SchoolState, subject: SubjectDef, afternoon: boolean): number {
  let percent = 0;
  const effectOf = (s: SchoolState, type: RoomTypeId, values: readonly number[]) => roomEffect(s, type, values) * heatShare(s, type);
  if (subject.group === 'tin_cn') percent += effectOf(state, 'lab_tin', E.lab);
  if (subject.group === 'khtn') percent += effectOf(state, 'lab_ly_hoa_sinh', E.science);
  if (subject.group === 'ngoai_ngu') percent += effectOf(state, 'phong_ngoai_ngu', E.lab);
  if (subject.field === 'sang_tao') percent += effectOf(state, 'phong_nghe_thuat', E.lab);
  if (subject.field === 'sang_tao' || subject.group === 'tin_cn') percent += effectOf(state, 'xuong_cong_nghe', E.workshop);
  if (subject.group === 'khtn') percent += effectOf(state, 'vuon_sinh_hoc', E.garden) * (subject.id === 'sinh' ? 1.5 : 1);
  if (subject.id === 'quoc_phong') percent += effectOf(state, 'phong_quoc_phong', E.defence);
  if (afternoon) percent += effectOf(state, 'thu_vien', E.library) * (0.6 + 0.5 * service(state, 'thu_thu'));
  return percent;
}

// ---------------------------------------------------------------------------
// Cho điểm
// ---------------------------------------------------------------------------

const KIND_INDEX: Record<MarkKind, 0 | 1 | 2 | 3> = { mieng: 0, p15: 1, p45: 2, cuoi_ky: 3 };
interface MarkContext {
  rng: Rng;
  /** Buổi chiều nắng gắt trong phòng thiếu quạt mới, điều hòa. */
  hot: boolean;
  driving: number;
  front: boolean;
  conflict: boolean;
  /** Cộng thêm từ ôn tập cùng lớp phó, học bổ trợ, đôi bạn cùng tiến, và cách chấm của giáo viên. */
  extra?: number;
}
const quick0 = (kind: MarkKind) => kind === 'mieng' || kind === 'p15';
/** Điểm một bài: sức học thật cộng phong độ, cá tính, tinh thần và chỗ ngồi. */
export function rollMark(student: Student, index: number, kind: MarkKind, ctx: MarkContext): number {
  const noise = (ctx.rng.next() + ctx.rng.next() + ctx.rng.next() - 1.5) * 1.33;
  const traits = sumEffect(student.traits, 'test', (e) => (e.when === kind || e.when === 'tat_ca' ? e.value : 0));
  const quick = quick0(kind);
  const steady = quick0(kind) ? 0 : sumEffect(student.traits, 'steady', (e) => e.value);
  const raw = (student.mastery[index] ?? 0) + (steady > 0 ? Math.max(0, noise) : noise) * M.spread[kind] + steady + (ctx.extra ?? 0) - slumpDrop(student, index) + traits + ctx.driving * M.drive
    + (quick && ctx.front ? M.frontRow : 0) + (ctx.conflict ? M.conflictPair : 0) + (ctx.hot ? M.hotAfternoon : 0);
  return quick ? clamp(Math.round(raw * 2) / 2, 0, 10) : round1(clamp(raw, 0, 10));
}

const withMark = (book: SemesterBook, index: number, kind: MarkKind, mark: number): SemesterBook => ({
  ...book,
  marks: book.marks.map((row, i) => { if (i !== index) return row; const next: SubjectMarks = [...row]; next[KIND_INDEX[kind]] = mark; return next; }),
});
const withBook = (student: Student, semester: 0 | 1, book: SemesterBook): Student => ({ ...student, books: semester === 0 ? [book, student.books[1]] : [student.books[0], book] });
export function recordMark(student: Student, semester: 0 | 1, index: number, kind: MarkKind, mark: number): Student {
  return withBook(student, semester, withMark(student.books[semester], index, kind, mark));
}

/** Ngày bắt đầu và số ngày dạy học trước tuần thi cuối kỳ. */
function semesterWindow(date: string): { start: string; days: number } {
  const entries = calendarOf(date), second = semesterIndex(date) === 1;
  const start = entries.find((e) => e.id === (second ? 'hoc_ky_2' : 'khai_giang'))?.start ?? date;
  const end = entries.find((e) => e.id === (second ? 'cuoi_ky_2' : 'cuoi_ky_1'))?.start ?? date;
  return { start, days: Math.max(1, diffDays(start, end)) };
}
/** Bài 15 phút của mỗi lớp, mỗi môn rơi vào một ngày không báo trước; tiết đầu tiên từ ngày đó là kiểm tra. */
function quizDue(state: Pick<SchoolState, 'seed' | 'date'>, classId: ClassId, subject: SubjectDef): boolean {
  const { start, days } = semesterWindow(state.date);
  const roll = hashId(`${classId}-${subject.id}-${academicStartYear(state.date)}-${semesterIndex(state.date)}`, state.seed);
  return state.date >= addDays(start, Math.round(days * (0.15 + roll * 0.62)));
}

// ---------------------------------------------------------------------------
// Một tiết học
// ---------------------------------------------------------------------------

/** Những môn được tra cứu bằng điện thoại trong giờ thì học vào hơn. */
const LOOKUP: readonly SubjectId[] = ['tin', 'anh', 'cong_nghe'];

export interface PeriodResult { state: SchoolState; feed: FeedItem[] }

/** Thể dục, Quốc phòng gặp mưa hay nắng trên 35°C: có Nhà Thể chất thì vẫn tập, có Hội trường thì tập tạm, không có thì ngồi nghe lý thuyết. */
export function sportPower(state: SchoolState, minute: number): number {
  const w = weatherToday(state), S = GAME_CONFIG.sport;
  if (state.rooms.some((r) => r.type === 'nha_the_chat')) return S.gym;
  return isRaining(w, minute) || isHot(w) ? (bestRoom(state, 'hoi_truong') > 0 ? S.hall : S.indoors) : 1;
}
/** Tiết làm bài 45 phút: chấm điểm cả trường và ghi vào Sổ đầu bài, không học bài mới. */
function sitTest(state: SchoolState, period: number, lessons: readonly Lesson[]): PeriodResult {
  const out = runCommonTest(state, undefined, period), mates = groupByClass(state.students);
  const lines = lessons.flatMap((l): [ClassId, BookLine][] => { const subject = subjectOfLesson(l), list = mates.get(l.classId) ?? []; return subject && list.length > 0 ? [[l.classId, testLine(state, { classId: l.classId, subject: subject.id, teacher: l.teacher, period, mates: list, present: list.filter((s) => !isAbsent(state, s)) })]] : []; });
  return { ...out, state: fileLines(out.state, lines) };
}
/** Phụ đạo giúp em yếu nhiều hơn em đã vững. */
const tutorShare = (mastery: number): number => clamp(1.55 - (mastery - 4) * 0.17, 0.45, 1.55);
/** Diễn ra một tiết của cả trường: học, kiểm tra miệng, 15 phút, và giáo viên tốn sức. */
export function runPeriod(state: SchoolState, period: number, power: number): PeriodResult {
  const all = lessonsAt(state, state.date, period), lessons = all.filter((l) => !l.test);
  if (all.length > 0 && lessons.length === 0) return sitTest(state, period, all);
  if (lessons.length === 0) return { state, feed: [] };
  const feed: FeedItem[] = [];
  const rng = newRng(state, 40 + period);
  const byClass = new Map(lessons.map((l) => [l.classId, l])), weather = weatherToday(state);
  const mates = groupByClass(state.students);
  const rooms = new Map<ClassId, number>([...state.rooms.flatMap((r) => (r.classId ? [[r.classId, r.level] as const] : [])), ...branchClasses(state).map((c) => [c, state.summit.branch?.wings.phong_hoc ?? 1] as const)]);
  const seats = seatMap(state.seating), sweet = sweethearts(state), drilled = ruleTotal(state, 'test') + policyTotal(state, 'test'), lines: [ClassId, BookLine][] = [];
  const people = new Map(state.students.map((s) => [s.id, s]));
  const semester = semesterIndex(state.date), afternoon = period >= 5;
  const schoolwide = activeSpeech(state) === 'on_thi' ? 6 : 0;
  const climbing = ripplesByStudent(state, 'hoc_vao');
  const heat = afternoon && isHot(weatherToday(state));
  const changed = new Map<string, Student>(), bells = bellsOf(state), outside = sportPower(state, (afternoon ? bells.afternoon[period - 5] : bells.morning[period])?.[0] ?? 0);
  const points: Partial<Record<ClassId, number>> = { ...state.emulation.points };

  for (const [classId, lesson] of byClass) {
    const subject = subjectOfLesson(lesson);
    if (!subject) continue;
    const list = mates.get(classId) ?? [];
    const index = scoredIndex(subject.id);
    if (index < 0) continue;
    const combo = comboOf(state, classId), level = rooms.get(classId) ?? 1, hot = heat && level < C.from;
    const helpers = list.reduce((sum, s) => sum + sumTraitPercent(s.traits, 'mateLearn'), 0);
    const extra = schoolwide + rippleStudy(state, classId, subject) + branchLesson(state, classId) + (inStream(state, classId, subject.id) ? streamLesson(state, classId) + bookLesson(state, subject.id) : 0) + functionRoomPercent(state, subject, afternoon) + Math.min(6, helpers) + officerPower(state, classId, 'lop_pho_hoc_tap', list) * 2 + teachingLift(state, subject.group) + (combo && combo.field === subject.field ? GAME_CONFIG.combos.lift : 0) + (state.policies.dien_thoai === 'tra_cuu' && LOOKUP.includes(subject.id) ? 8 : 0);
    // Đi ôn đội tuyển thì ghi riêng một nhãn, không tính là vắng.
    const away = new Map(list.flatMap((s) => { const why = excused(state, s.id, period, subject.id); return why && !isAbsent(state, s) ? [[s.id, why] as const] : []; }));
    // Em phải về thay đồng phục thì lỡ tiết 1.
    const changing = period === 0 && state.life.dress.day === state.date ? state.life.dress.home : [];
    const present = list.filter((s) => !away.has(s.id) && !isAbsent(state, s) && !changing.includes(s.id)), strict = lesson.teacher ? sumEffect(lesson.teacher.traits, 'marks', (e) => e.value) : 0, calm = officerPower(state, classId, 'lop_truong', list);
    const line = writeLine(state, { classId, subject: subject.id, teacher: lesson.teacher, period, mates: away.size > 0 ? list.filter((s) => !away.has(s.id)) : list, present, calm, hot, sleepy: (s) => slipOf(state, s) === 'ngu_gat' }), oral: [string, number][] = [];
    const notebooks = rippleOf(state, 'bai_15', classId), quiz = quizDue(state, classId, subject) && !list.some((s) => s.books[semester].marks[index]?.[1] !== null);
    // Mỗi tiết gọi vài em chưa có điểm miệng lên bảng.
    const weekly = Math.max(1, subject.weekly[0]);
    const quota = quiz ? 0 : Math.min(4, Math.max(1, Math.ceil(list.length / (weekly * 11))));
    const called = new Set(present.filter((s) => s.books[semester].marks[index]?.[0] === null).sort((a, b) => hashId(a.id + subject.id, 3) - hashId(b.id + subject.id, 3)).slice(0, quota).map((s) => s.id));
    const eye = eyeOf(lesson.teacher) * setting(state, classId, index), heavy = inChuyen(state, classId);
    const rough = isHot(weather) || isCold(weather);
    for (const s of present) {
      const seat = seats.get(s.id), mate = seat?.mateId ? people.get(seat.mateId) : undefined;
      const driving = Math.sign(driveDays(s, state.date));
      const pair = mate && (mate.mastery[index] ?? 0) - (s.mastery[index] ?? 0) >= 1 ? M.strongPair * 100 : 0;
      const conflict = mate !== undefined && inConflict(s, mate);
      const gain = lessonGain(s, subject, lesson.teacher, level, extra + (climbing.get(s.id) ?? 0) + (s.slump ? RT.slump.study : 0) + (repeating(s) ? RT.again.study : 0) + pair + (rough ? sumEffect(s.traits, 'weather', (e) => e.percent) : 0) + (conflict ? -8 : 0) - (heavy ? strainDrag(state, s.id) : 0) + (combo && combo.field === subject.field && s.potential.lean === combo.field ? GAME_CONFIG.combos.leanLift : 0), driving) * (subject.group === 'the_chat' ? outside : 1) * power * (afternoon ? tutorShare(s.mastery[index] ?? 0) : 1);
      let next: Student = { ...s, mastery: s.mastery.map((m, i) => (i === index ? Math.min(10, m + gain) : m)) };
      const kind: MarkKind | null = quiz ? 'p15' : called.has(s.id) ? 'mieng' : null;
      if (kind) {
        const mark = rollMark(next, index, kind, { rng, hot, driving, front: (seat?.seat ?? 99) < FRONT_SEATS, conflict, extra: strict + drilled + (kind === 'p15' ? notebooks : 0) - (heavy ? strainMark(state, s.id) : 0) + (sweet.has(s.id) ? M.together : 0) });
        next = noticeMark(recordMark(next, semester, index, kind, mark), index, kind, mark, eye);
        if (mark >= 9) points[classId] = (points[classId] ?? 0) + 2;
        else if (mark < 4) points[classId] = (points[classId] ?? 0) - 1;
        if (kind === 'mieng') oral.push([s.id, mark]);
      }
      changed.set(s.id, next);
    }
    lines.push([classId, { ...line, ...(oral.length ? { mieng: oral } : {}), ...(quiz ? { p15: true as const } : {}), ...(away.size > 0 ? { dt: [away.size, [...away.values()].filter((w) => w === 'dac_cach').length] as [number, number] } : {}) }]);
    if (quiz && (lessons.length < 4 || rng.chance(2 / lessons.length))) feed.push({ icon: 'thi', text: `Lớp ${classId} kiểm tra 15 phút môn ${subject.name}`, tone: 'trung_tinh' });
  }
  return {
    feed,
    state: fileLines({
      ...state,
      emulation: { ...state.emulation, points },
      students: state.students.map((s) => changed.get(s.id) ?? s),
      teachers: tire(state, lessons, rooms, power),
    }, lines),
  };
}

function tire(state: SchoolState, lessons: readonly Lesson[], rooms: ReadonlyMap<ClassId, number>, power: number): Teacher[] {
  const at = new Map(lessons.flatMap((l) => (l.teacher ? [[l.teacher.id, l.classId] as const] : [])));
  const paper = 1 - roomEffect(state, 'phong_giao_vu', E.paperEase) / 100;
  return state.teachers.map((t) => {
    const classId = at.get(t.id);
    if (!classId) return t;
    const ease = (1 - scaled(E.classroomStamina, rooms.get(classId) ?? 1) / 100) * paper;
    const cost = GAME_CONFIG.teacher.staminaPerPeriod * power * ease * (1 + sumTraitPercent(t.traits, 'staminaCost') / 100);
    return { ...t, stats: { ...t.stats, doBen: clamp(t.stats.doBen - cost, 0, 100) } };
  });
}

// ---------------------------------------------------------------------------
// Kiểm tra 45 phút chung và thi cuối kỳ
// ---------------------------------------------------------------------------

/** Môn thi hôm nay của đợt kiểm tra chung đang diễn ra; `null` nếu không có bài nào. */
export function commonTestToday(state: Pick<SchoolState, 'date' | 'saturdayMorningClasses'> & Partial<Pick<SchoolState, 'teams'>>): { kind: 'p45' | 'cuoi_ky'; subjects: number[]; last: boolean; name: string; semester: 0 | 1 } | null {
  const entry = calendarOf(state.date).find((e) => e.kind === 'thi' && e.schoolOpen && state.date >= e.start && state.date <= e.end);
  if (!entry) return null;
  const papers = papersOn(state.date), final = papers && finalExamNear(state.date);
  if (final) return { kind: 'cuoi_ky', subjects: papers.map(scoredIndex), last: state.date === entry.end, name: entry.name, semester: final.semester };
  const test = commonTestOn(state, state.date);
  return test && { kind: 'p45', subjects: test.subjects.map(scoredIndex), last: test.last, name: entry.name, semester: entry.id.endsWith('_2') ? 1 : 0 };
}

const markContext = (state: SchoolState, student: Student, rng: Rng, people: ReadonlyMap<string, Student>, extra: number): MarkContext => {
  const seat = seatMap(state.seating).get(student.id), mate = seat?.mateId ? people.get(seat.mateId) : undefined;
  return { rng, hot: false, driving: Math.sign(driveDays(student, state.date)), front: (seat?.seat ?? 99) < FRONT_SEATS, conflict: mate !== undefined && inConflict(student, mate), extra };
};

/** Cả trường làm bài cùng một giờ; thi cuối kỳ thì chấm từng môn (`paper`). Môn cuối cùng của học kỳ chốt luôn những đầu điểm còn thiếu. */
export function runCommonTest(state: SchoolState, paper?: number, period?: number): PeriodResult {
  const today = commonTestToday(state);
  if (!today) return { state, feed: [] };
  // Đợt 45 phút: mỗi tiết làm bài của môn ghi trên thời khóa biểu.
  const now = period === undefined ? null : testsAt(state, state.date, period).map(scoredIndex);
  if (now && now.length === 0) return { state, feed: [] };
  const test = now ? { ...today, subjects: now, last: today.last && now.includes(today.subjects.at(-1) ?? -1) } : paper === undefined ? today : { ...today, subjects: today.subjects.slice(paper, paper + 1), last: today.last && paper === today.subjects.length - 1 };
  const rng = newRng(state, period !== undefined ? 90 + period : paper === undefined ? 11 : 48 + paper), room = paper === undefined ? null : examLift(state), people = new Map(state.students.map((s) => [s.id, s]));
  // Lớp phó học tập mở buổi ôn trước kỳ thi; đôi bạn cùng tiến kèm nhau cũng nhỉnh hơn chút.
  const review = new Map([...groupByClass(state.students)].map(([id, mates]) => [id, officerPower(state, id, 'lop_pho_hoc_tap', mates) * M.review]));
  const sweet = sweethearts(state), drilled = ruleTotal(state, 'test') + policyTotal(state, 'test') + roomEffect(state, 'phong_giao_vu', E.examMarks);
  const sight = new Map<string, number>(), eyes = (classId: ClassId, i: number): number => {
    const key = `${classId}|${i}`, group = getSubject(SCORED_SUBJECTS[i] ?? 'toan').group, known = sight.get(key);
    if (known !== undefined) return known;
    const found = eyeOf(state.teachers.find((t) => t.subjectGroup === group && t.assignedClasses.includes(classId))) * setting(state, classId, i);
    sight.set(key, found);
    return found;
  };
  const fullLeave = teamDay(state).full, paired = test.kind === 'p45' ? ripplesByStudent(state, 'bai_45') : null;
  const students = state.students.map((s) => {
    // Đang nghỉ ôn đặc cách toàn phần thì hoãn bài, thi Quốc gia xong mới làm bù.
    if (!s.classId || fullLeave.has(s.id)) return s;
    const ctx = markContext(state, s, rng, people, (review.get(s.classId) ?? 0) + drilled + (sweet.has(s.id) ? M.together : 0) + (paired?.get(s.id) ?? 0) + (room?.(s) ?? 0));
    const marks = s.books[test.semester].marks.map((row, i): SubjectMarks => {
      if (!test.subjects.includes(i)) return row;
      const next: SubjectMarks = [...row];
      next[KIND_INDEX[test.kind]] = rollMark(s, i, test.kind, ctx);
      return next;
    });
    const done = withBook(s, test.semester, { ...s.books[test.semester], marks });
    const classId = s.classId, seen = test.subjects.reduce((x, i) => noticeMark(x, i, test.kind, done.books[test.semester].marks[i]?.[KIND_INDEX[test.kind]] ?? 0, eyes(classId, i)), done);
    return test.kind === 'cuoi_ky' && test.last && !onLeave(state, s.id) ? completeBook(seen, test.semester, ctx) : seen;
  });
  const names = test.subjects.map((i) => getSubject(SCORED_SUBJECTS[i] as (typeof SCORED_SUBJECTS)[number]).name).join(', ');
  const feed: FeedItem[] = state.students.length === 0 ? [] : [{ icon: 'thi', text: `Cả trường ${test.kind === 'p45' ? 'kiểm tra 45 phút' : 'thi cuối học kỳ'}: ${names}`, tone: 'trung_tinh' }];
  if (test.last && state.students.length > 0) feed.push({ icon: 'thi', text: test.kind === 'p45' ? 'Đã có điểm kiểm tra 45 phút, xem ở Học bạ.' : `Đã chốt điểm Học kỳ ${test.semester === 0 ? 'I' : 'II'}, xem ở Học bạ.`, tone: 'tot' });
  const average = test.kind === 'cuoi_ky' && test.last ? schoolTermAverage(students, test.semester) : null;
  if (average !== null) feed.push({ icon: 'thi', text: `Thành tích toàn trường: trung bình ${formatMark(average)} điểm.`, tone: average >= 6.5 ? 'tot' : 'trung_tinh' });
  return { state: { ...state, students, ...(average === null ? {} : { termAverage: average }) }, feed };
}

/** Kiểm tra bù mọi đầu điểm còn trống và đánh giá ba môn Đạt / Chưa đạt. */
export function completeBook(student: Student, semester: 0 | 1, ctx: MarkContext, kinds: readonly MarkKind[] = ['mieng', 'p15', 'p45', 'cuoi_ky']): Student {
  const book = student.books[semester];
  const marks = book.marks.map((row, i): SubjectMarks => {
    const next: SubjectMarks = [...row];
    for (const kind of kinds) if (next[KIND_INDEX[kind]] === null) { next[KIND_INDEX[kind]] = rollMark(student, i, kind, ctx); }
    return next;
  });
  const sporty = sumEffect(student.traits, 'learn', (e) => (e.field === 'the_chat' ? e.percent : 0));
  const passed = !kinds.includes('cuoi_ky') ? book.passed : book.passed.map((p, i) => p ?? !ctx.rng.chance(clamp(0.012 - sporty * 0.0004 + (i === 1 && student.conduct < 40 ? 0.08 : 0) + (student.absences > 20 ? 0.05 : 0), 0.001, 0.2)));
  return withBook(student, semester, { marks, passed });
}
/** Bộ sổ điểm khớp với thời điểm trong năm, dùng khi nâng cấp bản lưu cũ. */
export function backfillBooks(student: Student, date: string, rng: Rng): Student {
  const ctx: MarkContext = { rng, hot: false, driving: 0, front: false, conflict: false };
  const month = Number(date.slice(5, 7));
  const entries = calendarOf(date), past = (id: string) => (entries.find((e) => e.id === id)?.end ?? '9999') < date;
  if (month >= 6 && month <= 8) return completeBook(completeBook(student, 0, ctx), 1, ctx);
  let out = student;
  if (past('cuoi_ky_1')) out = completeBook(out, 0, ctx); else if (past('giua_ky_1')) out = completeBook(out, 0, ctx, ['mieng', 'p45']);
  if (past('cuoi_ky_2')) out = completeBook(out, 1, ctx); else if (past('giua_ky_2')) out = completeBook(out, 1, ctx, ['mieng', 'p45']);
  return out;
}

/** Em có trong lớp hôm nay, dùng cho cảnh vẽ. */
export const presentStudents = (state: SchoolState, classId: ClassId): Student[] => classmates(state, classId).filter((s) => !isAbsent(state, s));
