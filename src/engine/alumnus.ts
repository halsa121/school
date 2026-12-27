import type { Alumni, SchoolState, Student } from '../types';
import { bonusOf } from './advantage';
import { WAITING_JOB } from './wishes';

/** Trang của một em trong Sổ Cựu học sinh lúc vừa ra trường. */
export function alumnusOf(state: SchoolState, s: Student, exam: { year: number; marks: number[]; score: number; passed: boolean }): Alumni {
  const bonus = bonusOf(state, s);
  return {
    studentId: s.id, code: s.code, fullName: s.fullName, gender: s.gender, birthDate: s.birthDate, ethnicity: s.ethnicity, hometown: s.hometown, family: s.family, potential: s.potential, ...(s.insight.stage === 2 ? {} : { unseen: true as const }), appearance: s.appearance, records: s.records,
    graduationYear: exam.year, graduationScore: exam.score, passed: exam.passed, universityAdmitted: false, examMarks: exam.marks, wishes: s.wishes?.picks ?? [], ...(s.mocks ? { mocks: s.mocks } : {}), ...(s.direct ? { direct: s.direct } : {}), ...(s.certs ? { certs: s.certs } : {}),
    ...(bonus.points > 0 || bonus.band ? { bonus } : {}), career: WAITING_JOB, successful: false, donatedTotal: 0, lastVisitOn: null,
  };
}
