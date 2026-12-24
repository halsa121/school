import { describe, expect, it } from 'vitest';
import { LESSON_NOTES, TEST_NOTES, lessonNote } from '../src/data/classBook';
import { EVENT_NOTES, SUBJECT_NOTES, YEAR_NOTES, readCode, subjectCodes, yearCodes } from '../src/data/lessonNotes';
import { GRADE_ASIDE, GRADE_CHATS, GRADE_END, GRADE_OPEN } from '../src/data/gradeTalk';
import { LECTURES } from '../src/data/lectures';
import { lectureOf, lessonScript } from '../src/engine/dialogue';
import { lessonsAt } from '../src/engine/timetable';
import { addDays } from '../src/utils/date';
import type { SchoolState } from '../src/types';
import { bigSchool, makeSchool, playUntil } from './helpers';

const all = [...Object.values(LESSON_NOTES).flat(), ...TEST_NOTES, ...SUBJECT_NOTES.flatMap(([, t]) => t.flat()), ...YEAR_NOTES.flat(2), ...EVENT_NOTES.map(([, t]) => t)];
describe('nhận xét Sổ đầu bài', () => {
  it('hơn ba trăm câu, không câu nào trùng; số nào cũng đọc lại đúng câu', () => {
    expect(all.length).toBeGreaterThan(300); expect(new Set(all).size).toBe(all.length);
    for (const [id, tiers] of SUBJECT_NOTES) (['A', 'B', 'C'] as const).forEach((xl, k) => expect(subjectCodes(id, xl).map(readCode)).toEqual([...tiers[k]!]));
    for (const g of [10, 11, 12]) (['A', 'B', 'D'] as const).forEach((xl, k) => expect(yearCodes(g, xl).map(readCode)).toEqual([...YEAR_NOTES[g - 10]![k]!]));
    // Sổ cũ chỉ có số nhỏ thì vẫn đọc như trước.
    expect(lessonNote({ xl: 'A', nx: 0 })).toBe('Lớp học sôi nổi'); expect(lessonNote({ xl: 'D', nx: 2 })).toBe('Lớp tự ý đổi chỗ, làm việc riêng');
  });
  it('trong một tuần một lớp không bị ghi lại câu cũ, câu của môn nào vào đúng môn đó', () => {
    const s = playUntil(makeSchool(), '2026-10-12'), weeks = s.classBooks['10A1']!, own = new Map(SUBJECT_NOTES.flatMap(([id, t]) => t.flat().map((text) => [text, id] as const)));
    for (const w of weeks.slice(0, 3)) { const said = w.lines.filter((l) => !l.p45).map(lessonNote); expect(said.length).toBeGreaterThan(20); expect(new Set(said).size).toBe(said.length); for (const l of w.lines) { expect(lessonNote(l).length).toBeGreaterThan(5); const id = own.get(lessonNote(l)); if (id) expect(id).toBe(l.mon); } }
  });
});
describe('lời giảng, lời thoại theo khối', () => {
  it('mỗi khối có câu mở bài, dặn dò, nói thầm, chuyện trò riêng', () => {
    for (const table of [GRADE_OPEN, GRADE_END, GRADE_ASIDE, GRADE_CHATS]) { const list = Object.values(table).flat(); for (const g of [10, 11, 12] as const) expect(table[g].length).toBeGreaterThan(4); expect(new Set(list.map(String)).size).toBe(list.length); }
    expect(Object.values(LECTURES).flat().length).toBeGreaterThan(160);
  });
  it('khối nào nghe bài khối đó; các tiết trong tuần lần lượt qua đủ bài của môn', () => {
    const s: SchoolState = { ...bigSchool(8), date: '2026-10-05' }, heard = new Map<string, Set<string>>(), said = new Set<string>();
    for (let d = 0; d < 26; d++) { const now = { ...s, date: addDays(s.date, d) }; for (let p = 0; p < 5; p++) for (const l of lessonsAt(now, now.date, p)) {
      const lecture = lectureOf(now, l, p), grade = Number(l.classId.slice(0, 2)), key = `${grade}${l.subject.id}`; expect(lecture.grade).toBe(grade); heard.set(key, (heard.get(key) ?? new Set()).add(lecture.title));
      const { lines } = lessonScript(now, l, p, s.students.filter((x) => x.classId === l.classId)); for (const line of lines) { expect(line.text).not.toMatch(/[{}]/); said.add(line.text); }
      for (const g of [10, 11, 12] as const) if (g !== grade) for (const t of GRADE_ASIDE[g]) if (!t.includes('{')) expect(lines.some((x) => x.text === t)).toBe(false);
    } }
    for (const g of [10, 11, 12]) for (const id of ['toan', 'van', 'anh'] as const) expect(heard.get(`${g}${id}`)!.size, `${g} ${id}`).toBeGreaterThanOrEqual(4);
    expect(said.size).toBeGreaterThan(600);
  });
});
