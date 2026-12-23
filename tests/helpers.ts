import { blockReason, advanceTime } from '../src/engine/dayEngine';
import { closeExamPlan } from '../src/engine/exams';
import { skipAdmission } from '../src/engine/academicYear';
import { getConcern } from '../src/data/meeting';
import { closeMeeting, replyMeeting } from '../src/engine/meeting';
import { getEvent, resolveEvent } from '../src/engine/eventsEngine';
import { generateStudentApplicants, generateTeacherCandidates, suggestStudents, suggestTeachers } from '../src/engine/recruitment';
import { newRng } from '../src/engine/rng';
import { createSchool } from '../src/engine/school';
import type { Place, SchoolState } from '../src/types';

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
