import { academicStartYear } from '../data/calendarVN';
import type { SchoolState } from '../types';

/** Một dòng trên Bảng vàng: danh hiệu hoặc giải, kèm năm học hoặc lớp. */
export interface Honour { text: string; when: string }
export interface HonourPerson { id: string; name: string; classId: string; honours: Honour[] }
export interface HonourCohort { from: number; to: number; people: HonourPerson[] }

const MERIT = /^Học sinh (Xuất sắc|Giỏi)/;
const term = (year: number): string => `${year}–${year + 1}`;
const weight = (h: Honour): number => (/^Thủ khoa/.test(h.text) ? 5 : /^(Giải|Huy chương)/.test(h.text) ? 3 : h.text.startsWith('Đỗ') ? 3 : h.text.includes('Xuất sắc') ? 2 : 1);

/** Ai từng đạt danh hiệu gì, xếp theo khóa; khóa mới nhất đứng đầu. */
export function honourRoll(state: Pick<SchoolState, 'students' | 'alumni'>): HonourCohort[] {
  const cohorts = new Map<number, HonourPerson[]>();
  const add = (from: number, person: HonourPerson) => { if (person.honours.length > 0) cohorts.set(from, [...(cohorts.get(from) ?? []), person]); };
  const best = new Map<number, number>();
  for (const a of state.alumni) best.set(a.graduationYear, Math.max(best.get(a.graduationYear) ?? 0, a.graduationScore));
  const yearly = (records: SchoolState['students'][number]['records']): Honour[] => records.flatMap((r) => (MERIT.test(r.title) ? [{ text: r.title, when: `lớp ${r.classId}, ${term(r.year)}` }] : []));
  for (const s of state.students) if (s.classId) add(s.cohort, { id: s.id, name: s.fullName, classId: s.classId, honours: [...s.awards.map((a) => ({ text: a.title, when: term(academicStartYear(a.date)) })), ...yearly(s.records)] });
  for (const a of state.alumni) add(a.graduationYear - 3, {
    id: a.studentId, name: a.fullName, classId: a.records[a.records.length - 1]?.classId ?? '',
    honours: [
      ...(a.passed && a.graduationScore > 0 && a.graduationScore === best.get(a.graduationYear) ? [{ text: 'Thủ khoa đầu ra', when: `khóa ${a.graduationYear}` }] : []),
      ...(a.topUniversity ? [{ text: `Đỗ ${a.topUniversity}`, when: `năm ${a.graduationYear}` }] : []),
      ...a.records.flatMap((r) => r.awards.map((text) => ({ text, when: term(r.year) }))), ...yearly(a.records),
    ],
  });
  return [...cohorts].sort(([a], [b]) => b - a).map(([from, people]) => ({ from, to: from + 3, people: people.map((p) => ({ ...p, honours: [...p.honours].sort((x, y) => weight(y) - weight(x)) })).sort((x, y) => score(y) - score(x) || x.name.localeCompare(y.name, 'vi')) }));
}
const score = (p: HonourPerson): number => p.honours.reduce((n, h) => n + weight(h), 0);
