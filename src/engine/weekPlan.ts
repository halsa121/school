import { GAME_CONFIG } from '../config/gameConfig';
import { getSubject } from '../data/subjects';
import { getTrip } from '../data/dayOff';
import type { ClassId, ISODate, SchoolState, SubjectId, Teacher } from '../types';
import { addDays } from '../utils/date';
import { CELLS, inWeek, settleRhythm, isTutorSlot, slotActive } from './scheduler';
import { festivalOn } from './festive';
import { contestsFor } from './contests';
import { FLAG_SLOT, PERIODS_PER_DAY, classDayKind, classHourSlot, commonTestOn, dayKindFor, entriesOn, isTalkPeriod, nationalExamOn, papersOn, periodAt, slotOf, testsAt, weekdayIndex, type DayKind } from './timetable';
import { teamDay } from './teamCore';
import { nationalStage } from './teamTable';
import { bellsOf } from './bells';
import { labourNow, labourTitle } from './labour';
import { labourClass, unionPlan } from './union';
import { fairDay } from './societies';
import { inSummer, isSeniorClass, reviewPlan, reviewSeason, summerReview } from './review';

export type NoteTone = 'thi' | 'nghi' | 'le' | 'viec';
export interface DayNote { text: string; tone: NoteTone }
export type CellKind = 'chao_co' | 'noi_chuyen' | 'sinh_hoat' | 'kiem_tra' | 'thi' | 'hoc' | 'phu_dao' | 'on_thi' | 'nghi';
export interface WeekCell { slot: number; kind: CellKind; subject: SubjectId | null; teacher: Teacher | null; /** Chỉ đổi riêng tuần này. */ own: boolean; /** Số em của lớp tách ra học đội tuyển vào ca đó. */ team: number }
export interface WeekDay { date: ISODate; weekday: number; kind: DayKind; /** Cả ngày không có tiết nào, kèm lý do. */ off: string | null; notes: DayNote[]; cells: WeekCell[] }

const REVIEW_START = 'Khối 12 bắt đầu ôn thi đại học';
const OFF_NAME: Readonly<Record<string, string>> = { chuan_bi: 'Tập trung, chuẩn bị năm học' };
/** Mọi việc của trường rơi vào một ngày, ghi lên thời khóa biểu. */
export function notesOn(state: SchoolState, date: ISODate): DayNote[] {
  const out: DayNote[] = [], add = (text: string, tone: NoteTone) => { if (!out.some((n) => n.text === text)) out.push({ text, tone }); };
  const now = { ...state, date }, md = date.slice(5), test = commonTestOn(state, date), papers = papersOn(date);
  if (test) add(`Kiểm tra 45 phút: ${test.subjects.map((id) => getSubject(id).short).join(', ')}`, 'thi');
  if (papers) add('Thi cuối học kỳ', 'thi');
  for (const e of entriesOn(date)) {
    if (e.kind === 'thi' || e.kind === 'he') continue;
    if (e.id === 'on_thi_dh') { if (e.start === date && reviewSeason(state, date)) add(REVIEW_START, 'viec'); continue; }
    if (e.kind === 'hoc_ky') { if (e.start === date) add(e.id === 'hoc_ky_1' ? 'Vào Học kỳ I' : 'Vào Học kỳ II', 'viec'); continue; }
    add(OFF_NAME[e.id] ?? e.name, e.kind === 'nghi' ? 'nghi' : e.kind === 'le' ? 'le' : 'viec');
  }
  const fest = festivalOn(date);
  if (fest?.day === date) add(fest.def.name, 'le');
  if (nationalExamOn(state, date)) add('Thi HSG Quốc gia tại trường, học sinh khác nghỉ', 'thi');
  else for (const c of contestsFor(state)) if (c.date === md && state.level >= c.level && c.weight >= 0) add(`Thi ${c.name}`, 'thi');
  if (state.level >= GAME_CONFIG.wishes.mockLevel && (GAME_CONFIG.wishes.mockDates as readonly string[]).includes(md) && state.students.some((s) => s.classId?.startsWith('12'))) add('Khối 12 thi thử tốt nghiệp', 'thi');
  const union = unionPlan(now);
  if (state.students.length > 0) {
    if (union.branch) add('Họp chi đoàn sau giờ học', 'viec');
    if (union.cleaning) add('Tổng vệ sinh', 'viec');
    if (union.youth) add(union.youth === 'bao_tuong' ? 'Chấm báo tường' : 'Trò chơi dân gian', 'le');
    if (union.admit) add('Kết nạp Đoàn viên', 'viec');
    if (union.labour && !state.trips.some((t) => t.date === date && dayKindFor(state, date) === 'off')) { const who = date < addDays(state.date, 7) && date >= state.date ? labourClass(state) : null; add(who ? `Lao động: lớp ${who}` : 'Lao động cuối tuần', 'viec'); }
    if (dayKindFor(state, date) === 'school' && date === fairDay(Number(date.slice(0, 4))) && Object.keys(state.societies).length > 0) add('Ngày hội câu lạc bộ', 'le');
  }
  if (state.accreditation.status === 'hen' && state.accreditation.on === date) add('Đón Đoàn Thẩm định', 'viec');
  if (state.inspection.status === 'hen' && state.inspection.on === date) add('Đón Đoàn Kiểm định', 'viec');
  const trip = state.trips.find((t) => t.date === date);
  if (trip) add(getTrip(trip.id).name, 'le');
  return out;
}

/** Thời khóa biểu của một lớp trong tuần bắt đầu từ Thứ 2 `monday`, đã ghi sẵn ngày thi, ngày nghỉ và các việc của trường. */
export function weekView(input: SchoolState, classId: ClassId, monday: ISODate): WeekDay[] {
  const school = settleRhythm(input, monday), state = inWeek(school, monday), cells = state.timetables[classId] ?? [], own = school.weekCells[classId]?.[monday] ?? {}, staff = new Map(school.teachers.map((t) => [t.id, t]));
  const mates = new Set(school.students.filter((s) => s.classId === classId).map((s) => s.id)), hour = classHourSlot(school);
  return Array.from({ length: CELLS / PERIODS_PER_DAY }, (_, weekday): WeekDay => {
    const date = addDays(monday, weekday), kind = classDayKind(school, classId, date), notes = notesOn(school, date), papers = papersOn(date), learning = kind === 'school' || kind === 'half';
    const review = isSeniorClass(classId) ? reviewPlan(school, date).get(classId) : undefined;
    const today = learning ? teamDay({ ...school, date }) : null, team = today ? [...today.train].filter((id) => mates.has(id)).length : 0;
    const reason = learning ? null : notes.find((n) => n.tone === 'nghi' || n.tone === 'thi')?.text ?? notes.find((n) => n.tone === 'le' || n.tone === 'viec')?.text ?? (kind === 'summer' ? 'Nghỉ hè' : 'Nghỉ');
    return {
      date, weekday, kind, off: reason, notes: [...(review ? [{ text: 'Ôn thi đại học', tone: 'viec' as const }] : []), ...notes.filter((n) => n.text !== reason && !(review && n.text === REVIEW_START))],
      cells: Array.from({ length: PERIODS_PER_DAY }, (_, period): WeekCell => {
        const slot = slotOf(weekday, period), base = { slot, subject: null, teacher: null, own: false, team: 0 };
        if (papers) { const paper = papers[period]; return paper ? { ...base, kind: 'thi', subject: paper } : { ...base, kind: 'nghi' }; }
        if (!learning) return { ...base, kind: 'nghi' };
        const lesson = review?.get(period);
        if (lesson) return { ...base, kind: 'on_thi', subject: lesson.subject, teacher: lesson.teacher };
        if (inSummer(date)) return { ...base, kind: 'nghi' };
        if (slot === FLAG_SLOT) return { ...base, kind: 'chao_co' };
        if (isTalkPeriod(date, period)) return { ...base, kind: 'noi_chuyen' };
        const teacherOf = (id: string | null | undefined) => (id ? staff.get(id) ?? null : null);
        if (slot === hour) return { ...base, kind: 'sinh_hoat', teacher: school.teachers.find((t) => t.homeroomClass === classId) ?? null };
        if (!slotActive(slot, school.afternoonMode, school.saturdayMorningClasses) || (period >= 5 && kind === 'half')) return { ...base, kind: 'nghi' };
        const cell = cells[slot], [test] = testsAt(school, date, period);
        if (test) return { ...base, kind: 'kiem_tra', subject: test, teacher: teacherOf(cell?.teacherId) };
        const tutor = isTutorSlot(slot);
        return { slot, kind: tutor ? (cell?.subject ? 'phu_dao' : 'nghi') : 'hoc', subject: cell?.subject ?? null, teacher: teacherOf(cell?.teacherId), own: own[slot] !== undefined, team: tutor ? team : 0 };
      }),
    };
  });
}
/** Còn xem trước được bao nhiêu tuần, tính từ tuần này. */
export const WEEKS_AHEAD = 8;

/** Tên riêng của giờ đang diễn ra, viết lên đồng hồ; `null` = giờ bình thường. */
export function hourName(state: SchoolState, minute: number): string | null {
  const national = nationalStage(state, minute);
  if (national) return national === 'tap_trung' ? 'TẬP TRUNG ĐI THI' : 'THI HSG QUỐC GIA';
  const labour = labourNow(state, minute);
  if (labour && labour.stage !== 've') return labourTitle(labour.shift).toLocaleUpperCase('vi');
  const kind = dayKindFor(state, state.date), period = kind === 'school' || kind === 'half' ? periodAt(minute, kind, bellsOf(state)) : null;
  if (summerReview(state, state.date)) return period === null ? null : 'ÔN THI';
  if (period === null || papersOn(state.date)) return null;
  if (testsAt(state, state.date, period).length > 0) return 'KIỂM TRA 45 PHÚT';
  return slotOf(weekdayIndex(state.date), period) === classHourSlot(state) ? 'SINH HOẠT LỚP' : null;
}
