import { fieldIndexes } from '../data/subjects';
import type { ClassId, LearnField, SchoolIndicators, SchoolState, Student } from '../types';
import { clamp } from '../utils/format';
import { groupByClass } from './classLife';
import { mean } from './grades';
import { compareClass } from './scheduler';

/** Sức học thật trung bình của một em, thang 10. */
export const masteryAverage = (student: Pick<Student, 'mastery'>): number => mean(student.mastery);
export const schoolMastery = (students: readonly Student[]): number => mean(students.map(masteryAverage));
/** Trung bình toàn trường của một nhóm môn. */
export const fieldAverage = (students: readonly Student[], field: LearnField | 'ngoai_ngu'): number => {
  const indexes = field === 'ngoai_ngu' ? [2] : fieldIndexes(field);
  return mean(students.map((s) => mean(indexes.map((i) => s.mastery[i] ?? 0))));
};

/** Quy thành tích thang 10 ra mức đóng góp cho uy tín: 3,5 điểm là 0, 9,5 điểm là 100; chưa thi thì chưa có gì. */
export const achievementWeight = (average: number | null): number => (average === null ? 0 : clamp(((average - 3.5) / 6) * 100, 0, 100));

type IndicatorState = Pick<SchoolState, 'students' | 'happiness' | 'termAverage'>;
export const computeIndicators = (state: IndicatorState): SchoolIndicators => ({
  achievement: state.termAverage,
  happiness: state.happiness,
  studentCount: state.students.length,
});

export const activeClasses = (state: Pick<SchoolState, 'students'>): ClassId[] => [...groupByClass(state.students).keys()].sort(compareClass);
