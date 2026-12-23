import { GAME_CONFIG } from '../config/gameConfig';
import { MARK_KINDS, PASS_SUBJECTS, SCORED_SUBJECTS, fieldIndexes } from '../data/subjects';
import type { AcademicRank, Conduct, SemesterBook, Student, SubjectMarks } from '../types';
import { hashId } from './hash';

export const RANK_LABEL: Record<AcademicRank, string> = { gioi: 'Giỏi', kha: 'Khá', trung_binh: 'Trung bình', yeu: 'Yếu' };
export const RANK_NOTE: Record<AcademicRank, string> = { gioi: 'Giỏi (Tốt)', kha: 'Khá', trung_binh: 'Trung bình (Đạt)', yeu: 'Yếu (Chưa đạt)' };
export const CONDUCT_LABEL: Record<Conduct, string> = { tot: 'Tốt', kha: 'Khá', trung_binh: 'Trung bình', yeu: 'Yếu' };
export const RANKS: readonly AcademicRank[] = ['gioi', 'kha', 'trung_binh', 'yeu'];
export const CONDUCTS: readonly Conduct[] = ['tot', 'kha', 'trung_binh', 'yeu'];

export const round1 = (n: number): number => Math.round((n + 1e-9) * 10) / 10;
export const mean = (values: readonly number[]): number => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0);

export const emptyBook = (): SemesterBook => ({ marks: SCORED_SUBJECTS.map((): SubjectMarks => [null, null, null, null]), passed: PASS_SUBJECTS.map(() => null) });
export const emptyBooks = (): [SemesterBook, SemesterBook] => [emptyBook(), emptyBook()];

/** (Miệng×1 + 15 phút×1 + 45 phút×2 + Cuối kỳ×3) / 7. `null` khi chưa đủ bốn đầu điểm. */
export function semesterAverage(marks: SubjectMarks): number | null {
  return marks.some((m) => m === null) ? null : provisionalAverage(marks);
}
/** Trung bình tạm tính trên những đầu điểm đã có. */
export function provisionalAverage(marks: SubjectMarks): number | null {
  let sum = 0, weight = 0;
  marks.forEach((mark, i) => {
    const w = MARK_KINDS[i]?.weight ?? 0;
    if (mark !== null) { sum += mark * w; weight += w; }
  });
  return weight === 0 ? null : round1(sum / weight);
}
/** (Học kỳ I + Học kỳ II × 2) / 3, một chữ số thập phân. */
export const yearAverage = (first: number | null, second: number | null): number | null => (first === null || second === null ? null : round1((first + second * 2) / 3));

export interface SubjectResult { first: number | null; second: number | null; year: number | null }
export const subjectResults = (books: readonly [SemesterBook, SemesterBook]): SubjectResult[] =>
  SCORED_SUBJECTS.map((_, i) => {
    const first = semesterAverage(books[0].marks[i] as SubjectMarks), second = semesterAverage(books[1].marks[i] as SubjectMarks);
    return { first, second, year: yearAverage(first, second) };
  });
/** Trung bình chung các môn; `null` khi còn môn chưa có điểm. */
export const overallAverage = (list: readonly (number | null)[]): number | null => (list.length === 0 || list.some((n) => n === null) ? null : round1(mean(list as number[])));

/**
 * Xếp loại học lực theo Thông tư 22/2021/TT-BGDĐT. Mức Tốt, Đạt, Chưa đạt được gọi thêm là Giỏi, Trung bình, Yếu.
 * Chỉ một môn kéo tụt từ hai mức trở lên thì được xét lên mức liền kề.
 */
export function rankOf(averages: readonly number[], passed: readonly (boolean | null)[]): AcademicRank {
  const base = strictRank(averages, passed.filter((p) => p === false).length);
  const best = averages.reduce<AcademicRank>((top, _, skip) => {
    // Bỏ qua ảnh hưởng của đúng một môn: coi như môn đó vừa đủ mức cao nhất.
    const lifted = strictRank(averages.map((n, i) => (i === skip ? Math.max(n, 6.5) : n)), passed.filter((p) => p === false).length);
    return RANKS.indexOf(lifted) < RANKS.indexOf(top) ? lifted : top;
  }, base);
  return RANKS.indexOf(base) - RANKS.indexOf(best) >= 2 ? (RANKS[RANKS.indexOf(base) - 1] as AcademicRank) : base;
}
function strictRank(averages: readonly number[], failed: number): AcademicRank {
  const atLeast = (n: number) => averages.filter((a) => a >= n).length;
  if (failed === 0 && atLeast(6.5) === averages.length && atLeast(8) >= 6) return 'gioi';
  if (failed === 0 && atLeast(5) === averages.length && atLeast(6.5) >= 6) return 'kha';
  if (failed <= 1 && atLeast(5) >= 6 && atLeast(3.5) === averages.length) return 'trung_binh';
  return 'yeu';
}
/** Học lực ước lượng từ một điểm trung bình duy nhất, dùng cho hồ sơ xét tuyển. */
export const roughRank = (average: number): AcademicRank => (average >= 8 ? 'gioi' : average >= 6.5 ? 'kha' : average >= 5 ? 'trung_binh' : 'yeu');

export function conductOf(value: number): Conduct {
  const c = GAME_CONFIG.conduct;
  return value >= c.tot ? 'tot' : value >= c.kha ? 'kha' : value >= c.trungBinh ? 'trung_binh' : 'yeu';
}
/** Danh hiệu cuối năm; rỗng nếu chưa đạt. */
export function titleOf(averages: readonly number[], rank: AcademicRank, conduct: Conduct): string {
  if (conduct !== 'tot') return '';
  if (rank === 'gioi') return averages.filter((a) => a >= 9).length >= 6 ? 'Học sinh Xuất sắc' : 'Học sinh Giỏi';
  return rank === 'kha' ? 'Học sinh Tiên tiến' : '';
}

/** Trung bình các môn của toàn trường ở một học kỳ, tính trên những em đã đủ điểm; `null` khi chưa ai đủ. */
export function schoolTermAverage(students: readonly Pick<Student, 'classId' | 'books'>[], semester: 0 | 1): number | null {
  const list = students.flatMap((s) => (s.classId ? overallAverage(s.books[semester].marks.map(semesterAverage)) ?? [] : []));
  return list.length ? round1(mean(list)) : null;
}

export interface Standing {
  /** Điểm trung bình đang có, tạm tính nếu chưa hết năm. */
  average: number;
  /** `false`: chưa có bài kiểm tra nào trong năm, đang dùng điểm năm trước hoặc điểm hồ sơ. */
  fromMarks: boolean;
  rank: AcademicRank;
  /** Trung bình tạm tính từng môn; `null` = chưa có điểm. */
  subjects: (number | null)[];
}
const standings = new WeakMap<Student, Standing>();
/** Tình hình học tập hiện tại của một em, tính từ sổ điểm. */
export function standingOf(student: Student): Standing {
  let found = standings.get(student);
  if (found) return found;
  const subjects = SCORED_SUBJECTS.map((_, i) => {
    const first = provisionalAverage(student.books[0].marks[i] as SubjectMarks), second = provisionalAverage(student.books[1].marks[i] as SubjectMarks);
    return first !== null && second !== null ? round1((first + second * 2) / 3) : second ?? first;
  });
  const known = subjects.filter((n): n is number => n !== null);
  const last = student.records[student.records.length - 1];
  const failed = student.books[1].passed.some((p) => p !== null) ? student.books[1].passed : student.books[0].passed;
  found = known.length === 0
    ? { average: last?.average ?? student.entryAverage, fromMarks: false, rank: last?.rank ?? roughRank(student.entryAverage), subjects }
    // Chưa đủ môn thì ước lượng theo trung bình, đủ môn mới xét đúng quy chế.
    : { average: round1(mean(known)), fromMarks: true, rank: known.length < SCORED_SUBJECTS.length ? roughRank(mean(known)) : rankOf(known, failed), subjects };
  standings.set(student, found);
  return found;
}

/** Hai môn sở trường của em học lệch, thường nằm trong nhóm thiên hướng; em khác thì rỗng. */
export function strongSubjects(student: Pick<Student, 'id' | 'traits' | 'potential'>): readonly number[] {
  if (!student.traits.includes('hoc_lech')) return [];
  const near = fieldIndexes(student.potential.lean), pool = near.length >= 2 ? near : SCORED_SUBJECTS.map((_, i) => i);
  return [...pool].sort((a, b) => hashId(student.id, 500 + a) - hashId(student.id, 500 + b)).slice(0, 2);
}

/** Tiềm năng đã lộ tới đâu sau số bài kiểm tra đã làm. */
export function potentialKnown(student: Pick<Student, 'tested'>): 'an' | 'thien_huong' | 'day_du' {
  const { revealLean, revealTier } = GAME_CONFIG.potential;
  return student.tested >= revealTier ? 'day_du' : student.tested >= revealLean ? 'thien_huong' : 'an';
}
/** `7,3` */
export const formatMark = (n: number | null): string => (n === null ? '–' : n.toFixed(1).replace('.', ','));
