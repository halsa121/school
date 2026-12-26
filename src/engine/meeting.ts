import { strapped } from './lodging';
import { GAME_CONFIG } from '../config/gameConfig';
import { SCORED_SUBJECTS, getSubject } from '../data/subjects';
import { getConcern, type MeetingReply } from '../data/meeting';
import { scaled } from '../data/rooms';
import { fillText, politeName } from '../utils/names';
import type { ConcernId, MeetingSpeaker, SchoolState, Student } from '../types';
import { clamp } from '../utils/format';
import { spend, type ActionResult } from './actions';
import { addDrive } from './classLife';
import { reputationChange, withReputation } from './fame';
import { formatMark, standingOf } from './grades';
import { hashId } from './hash';
import { bestRoom } from './learning';
import type { Rng } from './rng';

const subjectAt = (index: number) => getSubject(SCORED_SUBJECTS[index] ?? 'toan').name;
/** Môn thấp nhất và cao nhất theo sổ điểm; chưa có điểm thì theo sức học. */
export function extremes(student: Student): { low: number; high: number; lowMark: number } {
  const marks = standingOf(student).subjects.map((m, i) => m ?? student.mastery[i] ?? 5);
  const low = marks.indexOf(Math.min(...marks)), high = marks.indexOf(Math.max(...marks));
  return { low, high, lowMark: marks[low] ?? 5 };
}

/** Những điều phụ huynh của em này thật sự có thể nói, lấy từ học bạ và gia cảnh. */
export function concernsOf(student: Student): ConcernId[] {
  const { average } = standingOf(student), { lowMark } = extremes(student), home = student.family.backgroundId;
  const out: ConcernId[] = [];
  if (average < 5.8) out.push('diem_tut');
  if (student.conduct < 52) out.push('hanh_kiem');
  if (home === 'vuot_kho' || strapped(student)) out.push('hoc_phi');
  if (student.lodging) out.push('xa_nha');
  if (student.absences >= 5) out.push('nghi_nhieu');
  if (average >= 5.8 && lowMark < 5.5) out.push('mon_yeu');
  if (average >= 8) out.push('hoc_tot');
  if ((home === 'tri_thuc' || student.traits.includes('ap_luc_gia_dinh')) && average >= 6 && average < 9) out.push('ap_luc');
  if (home === 'kinh_doanh' || home === 'tu_lap') out.push('ban_ron');
  if (out.length === 0) out.push('tien_bo');
  return out;
}

/** Mời hai đến ba phụ huynh, mỗi người một chuyện khác nhau. */
export function openMeeting(state: SchoolState, term: 1 | 2, rng: Rng): SchoolState {
  const wanted = state.students.length >= 15 ? 3 : 2;
  const speakers: MeetingSpeaker[] = [], used = new Set<ConcernId>();
  const pool = state.students.filter((s) => s.classId !== null).map((s) => ({ s, order: rng.next() })).sort((a, b) => a.order - b.order);
  for (const { s } of pool) {
    const concern = concernsOf(s).find((c) => !used.has(c));
    if (!concern || speakers.length >= wanted) continue;
    used.add(concern);
    speakers.push({ studentId: s.id, concern, replyId: null });
  }
  return speakers.length === 0 ? state : { ...state, meeting: { date: state.date, term, speakers, reputation: 0, closed: false } };
}

export const meetingOpen = (state: Pick<SchoolState, 'meeting'>): boolean => state.meeting !== null && !state.meeting.closed;

/** Điền tên, điểm thật của em vào lời thoại. */
export function fillMeeting(state: SchoolState, student: Student, text: string): string {
  const { low, high, lowMark } = extremes(student);
  const homeroom = state.teachers.find((t) => t.homeroomClass === student.classId);
  const values: Record<string, string> = {
    con: student.fullName.split(' ').slice(-1)[0] ?? student.fullName, tb: formatMark(standingOf(student).average), mon: subjectAt(low), diem: formatMark(Math.round(lowMark * 10) / 10), gioi: subjectAt(high), nghi: String(student.absences),
    gvcn: homeroom ? politeName(homeroom) : 'giáo viên chủ nhiệm',
  };
  return fillText(text, values);
}
export const speakerText = (state: SchoolState, speaker: MeetingSpeaker, student: Student): string => {
  const { texts } = getConcern(speaker.concern);
  return fillMeeting(state, student, texts[Math.floor(hashId(student.id + (state.meeting?.date ?? ''), 81) * texts.length)] ?? texts[0] ?? '');
};

/** Câu trả lời này đem lại gì: hợp hay không hợp gia cảnh, cộng phòng Hiệu trưởng tươm tất. */
export function replyValue(state: SchoolState, student: Student, reply: MeetingReply): { reputation: number; fit: 'hop' | 'khong_hop' | null } {
  const home = student.family.backgroundId, fit = reply.likes?.includes(home) ? 'hop' : reply.dislikes?.includes(home) ? 'khong_hop' : null;
  const host = 1 + scaled(GAME_CONFIG.roomEffects.officeMeeting, bestRoom(state, 'phong_hieu_truong')) / 100;
  const v = reply.reputation + (fit === 'hop' ? 1 : fit === 'khong_hop' ? -1 : 0);
  return { reputation: reputationChange((v > 0 ? v * host : v) * (state.meeting?.office ? GAME_CONFIG.privateVisit : 1)), fit };
}

/** Hiệu trưởng trả lời người đang phát biểu. */
export function replyMeeting(state: SchoolState, replyId: string): ActionResult {
  const meeting = state.meeting, at = meeting?.speakers.findIndex((s) => s.replyId === null) ?? -1;
  const speaker = meeting?.speakers[at], student = state.students.find((s) => s.id === speaker?.studentId);
  const reply = speaker && getConcern(speaker.concern).replies.find((r) => r.id === replyId);
  if (!meeting || meeting.closed || !speaker || !student || !reply) return { state, ok: false, message: 'Không có phụ huynh nào đang chờ.' };
  const gain = replyValue(state, student, reply), { low } = extremes(student);
  const paid = reply.fund ? spend(state, 'su_kien', `${meeting.office ? 'Gặp phụ huynh' : 'Họp phụ huynh'}: ${student.fullName}`, -reply.fund) : state;
  return {
    state: {
      ...paid,
      reputation: withReputation(state, gain.reputation),
      meeting: { ...meeting, reputation: meeting.reputation + gain.reputation, speakers: meeting.speakers.map((s, i) => (i === at ? { ...s, replyId } : s)) },
      students: paid.students.map((s) => {
        if (s.id !== student.id) return s;
        const lifted = { ...s, conduct: clamp(s.conduct + (reply.conduct ?? 0), 0, 100), mastery: s.mastery.map((m, i) => (i === low ? clamp(m + (reply.tutor ?? 0), 0, 10) : m)), notes: [{ date: state.date, text: `${meeting.office ? 'Gặp phụ huynh' : 'Họp phụ huynh'}: ${reply.answer.replace(/\{con\}/g, 'cháu').replace(/\{\w+\}/g, 'môn này')}`, tone: 'trung_tinh' as const }, ...s.notes].slice(0, 40) };
        return reply.drive ? addDrive(lifted, reply.drive, state.date) : lifted;
      }),
    },
    ok: true, message: `${gain.fit === 'hop' ? 'Rất hợp ý phụ huynh. ' : gain.fit === 'khong_hop' ? 'Phụ huynh hơi chạnh lòng. ' : ''}Uy tín ${sign(gain.reputation)}.`,
  };
}
const sign = (n: number) => `${n >= 0 ? '+' : '−'}${String(Math.abs(n)).replace('.', ',')}`;

export function closeMeeting(state: SchoolState): ActionResult {
  const { meeting } = state;
  if (!meeting || meeting.speakers.some((s) => s.replyId === null)) return { state, ok: false, message: 'Vẫn còn phụ huynh đang chờ phát biểu.' };
  return { state: { ...state, meeting: { ...meeting, closed: true } }, ok: true, message: `${meeting.office ? 'Đã tiễn phụ huynh ra về' : 'Họp phụ huynh kết thúc'}: Uy tín ${sign(Math.round(meeting.reputation * 10) / 10)}.` };
}

/** Hiệu trưởng tự mình ngồi tiếp phụ huynh đang đợi trong phòng. */
export function openOffice(state: SchoolState, visit: { student: Student; concern: ConcernId } | null): ActionResult {
  if (!visit || officeDone(state)) return { state, ok: false, message: 'Hiện không có phụ huynh nào đang đợi.' };
  return { state: { ...state, meeting: { date: state.date, term: 1, office: true, speakers: [{ studentId: visit.student.id, concern: visit.concern, replyId: null }], reputation: 0, closed: false } }, ok: true, message: '' };
}
export const officeDone = (state: Pick<SchoolState, 'meeting' | 'date'>): boolean => state.meeting?.office === true && state.meeting.date === state.date;
