import { GAME_CONFIG } from '../config/gameConfig';
import type { SchoolBook, SchoolState, ScoredSubjectId, SubjectId } from '../types';

const L = GAME_CONFIG.summit.legacy;
type With = Pick<SchoolState, 'summit'>;
/** Người kế cận đã thạo nghề thì đứng đội tuyển chắc tay hơn. */
export const heirPower = (state: With, teacherId: string | null | undefined): number => (teacherId && state.summit.mentoring.some((m) => m.heirId === teacherId && m.done) ? L.mentor.coach : 1);
/** Người đang được thầy cô nào đó truyền nghề, để nhận đội khi người ấy rời lớp. */
export const heirOf = (state: With, mentorId: string | null | undefined): string | null => (mentorId ? state.summit.mentoring.find((m) => m.mentorId === mentorId)?.heirId ?? null : null);
export const bookOf = (state: With, subject: SubjectId): SchoolBook | undefined => state.summit.books.find((b) => b.subject === subject && b.done);
const between = ([low, high]: readonly [number, number], quality: number): number => low + (high - low) * Math.max(0, Math.min(1, (quality - 70) / 28));
/** Hệ số ôn đội tuyển nhờ Tuyển tập của trường. */
export const bookPower = (state: With, subject: ScoredSubjectId): number => { const b = bookOf(state, subject); return b ? 1 + between(L.book.team, b.quality) : 1; };
/** Phần trăm học nhanh hơn trong giờ học của Lớp Chuyên, lớp chọn đúng môn. */
export const bookLesson = (state: With, subject: SubjectId): number => { const b = bookOf(state, subject); return b ? between(L.book.lesson, b.quality) : 0; };
