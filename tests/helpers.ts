import { blockReason, advanceTime } from '../src/engine/dayEngine';
import { closeExamPlan } from '../src/engine/exams';
import { skipAdmission } from '../src/engine/academicYear';
import { getConcern } from '../src/data/meeting';
import { closeMeeting, replyMeeting } from '../src/engine/meeting';
import { getEvent, resolveEvent } from '../src/engine/eventsEngine';
import { generateStudentApplicants, generateTeacherCandidates, suggestStudents, suggestTeachers } from '../src/engine/recruitment';
import { newRng } from '../src/engine/rng';
import { createSchool } from '../src/engine/school';
import { ensureSeating } from '../src/engine/classLife';
import { repairTimetables, setAfternoon } from '../src/engine/scheduler';
import type { ClassId, Place, SchoolState } from '../src/types';

export function makeSchool(seed = 4242, place?: Place): SchoolState {
  const applicants = generateStudentApplicants(seed, place ? { place } : {}), candidates = generateTeacherCandidates(seed);
  const ids = suggestStudents(applicants), pick = suggestTeachers(candidates);
  return createSchool({ seed, name: 'Trường Thử', ...(place ? { place } : {}), students: applicants.filter((s) => ids.includes(s.id)), teachers: candidates.filter((t) => pick.ids.includes(t.id)), homeroomTeacherId: pick.homeroomId as string });
}

export const answer = (s: SchoolState): SchoolState => resolveEvent(s, getEvent(s.eventQueue[0]!.eventId).choices[0]!, newRng(s, 3)).state;

/** Trả lời hết các phụ huynh bằng phương án đầu rồi kết thúc buổi họp. */
export function attendMeeting(start: SchoolState): SchoolState {
  let s = start;
  for (let speaker = s.meeting?.speakers.find((x) => x.replyId === null); speaker; speaker = s.meeting?.speakers.find((x) => x.replyId === null)) s = replyMeeting(s, getConcern(speaker.concern).replies[0]!.id).state;
  return closeMeeting(s).state;
}

/** Chơi tới ngày cho trước: luôn chọn phương án đầu, bỏ tuyển sinh nếu bị chặn. */
export function playUntil(start: SchoolState, date: string, chunk = 60): SchoolState {
  let s = start;
  for (let guard = 0; s.date < date && guard < 200_000; guard++) {
    const blocked = blockReason(s);
    if (blocked === 'game_over') return s;
    if (blocked === 'event') s = answer(s);
    else if (blocked === 'meeting') s = attendMeeting(s);
    else if (blocked === 'exam_rooms') s = closeExamPlan(s).state;
    else if (blocked === 'admission') s = skipAdmission(s).state;
    else s = advanceTime(s, chunk).state;
  }
  return s;
}

/** Trường lớn đủ ba khối, đủ phòng, nhiều tiền; dùng cho những phần chỉ mở ở cấp cao. */
export function bigSchool(level = 16, perClass = 20, place?: Place): SchoolState {
  const base = makeSchool(77, place), grades = [10, 11, 12] as const;
  const applicants = generateStudentApplicants(99, { count: perClass * 6, ...(place ? { place } : {}) }), staff = generateTeacherCandidates(515, 24);
  const students = applicants.slice(0, perClass * 6).map((s, i) => { const grade = grades[Math.floor(i / (perClass * 2))]!, classId = `${grade}A${1 + (Math.floor(i / perClass) % 2)}` as ClassId; return { ...s, classId, cohort: 2026 - (grade - 10) }; });
  const ids = [...new Set(students.map((s) => s.classId))], columns = 12;
  const rooms = [...base.rooms.filter((r) => r.type !== 'phong_hoc'), ...ids.map((classId, i) => ({ id: `phong-${20 + i}`, type: 'phong_hoc' as const, level: 6 as const, slot: `t${4 + Math.floor(i / 2)}-${1 + (i % 2)}`, classId, builtOn: base.date }))];
  const teachers = [...base.teachers, ...staff].map((t, i) => ({ ...t, homeroomClass: ids[i] ?? null, assignedClasses: ids }));
  return repairTimetables(ensureSeating({ ...base, level, fund: 90_000_000_000, students, teachers, rooms, grounds: { ...base.grounds, floors: 9, columns } }));
}

/** Chiều nào cả trường cũng có phụ đạo, để thử các cảnh buổi chiều vào bất kỳ ngày nào. */
export const fullDays = (s: SchoolState): SchoolState => setAfternoon(s, 'tang_cuong').state;
