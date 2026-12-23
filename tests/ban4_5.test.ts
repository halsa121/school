import { describe, expect, it } from 'vitest';
import { LECTURES } from '../src/data/lectures';
import { SUBJECT_ASIDE, SUBJECT_OPEN } from '../src/data/lessonTalk';
import { ORAL_CHATS, PLACE_CHATS, SUBJECT_CHATS, TIME_CHATS } from '../src/data/placeChats';
import { bellsOf } from '../src/engine/bells';
import { chatScript, lectureOf, lessonScript } from '../src/engine/dialogue';
import { placeOf } from '../src/engine/talks';
import { lessonsAt, weekdayIndex } from '../src/engine/timetable';
import type { LessonId, SchoolState, Student } from '../src/types';
import { addDays } from '../src/utils/date';
import { makeSchool } from './helpers';

const base = makeSchool(), [a, b] = base.students.map((s): Student => ({ ...s, friends: [], traits: [] })) as [Student, Student];
const at = (date: string, minuteOfDay: number): SchoolState => ({ ...base, date, minuteOfDay });
const talk = (s: SchoolState, place: Parameters<typeof chatScript>[4], me = a) => Array.from({ length: 160 }, (_, i) => chatScript(s, me, b, i, place).map((l) => l.text));
const has = (said: string[][], script: readonly string[]) => said.some((lines) => lines.length === script.length && script.every((t, i) => t.includes('{') || t === lines[i]));

describe('lời thoại hợp bối cảnh', () => {
  it('nói đúng chỗ đang đứng, không lẫn chuyện nơi khác', () => {
    const s = at('2026-10-07', 545);
    for (const place of ['san', 'lan_can', 'trong_lop', 'can_tin', 'thu_vien'] as const) {
      const said = talk(s, place); expect(PLACE_CHATS[place].filter((c) => has(said, c)).length, place).toBeGreaterThan(1);
      for (const [other, chats] of Object.entries(PLACE_CHATS)) if (other !== place) expect(chats.some((c) => has(said, c)), `${place} lẫn ${other}`).toBe(false);
    }
    expect([placeOf(base, 'yard'), placeOf(base, 'hall:1'), placeOf(base, 'hall:3'), placeOf(base, 'roof')]).toEqual(['san', null, 'lan_can', 'san_thuong']);
    expect(placeOf(base, `room:${base.rooms.find((r) => r.type === 'phong_hoc')!.id}`)).toBe('trong_lop');
  });
  it('hỏi nhau về đúng môn vừa học và môn sắp học', () => {
    const date = '2026-10-07', bells = bellsOf(at(date, 0)), minute = bells.recess[0] + 5, s = at(date, minute), done = bells.morning.filter(([, to]) => to <= minute).length;
    const of = (p: number) => lessonsAt(s, date, p).find((l) => l.classId === a.classId)!.subject.id, last = of(done - 1), next = of(done), said = talk(s, null);
    expect(SUBJECT_CHATS[last].sau.some((c) => has(said, c))).toBe(true); expect(SUBJECT_CHATS[next].truoc.some((c) => has(said, c))).toBe(true);
    for (const id of Object.keys(SUBJECT_CHATS) as LessonId[]) { if (id !== last) expect(SUBJECT_CHATS[id].sau.some((c) => has(said, c)), id).toBe(false); if (id !== next) expect(SUBJECT_CHATS[id].truoc.some((c) => has(said, c)), id).toBe(false); }
    expect(said.flat().some((t) => /[{}]/.test(t))).toBe(false);
  });
  it('vừa bị ghi điểm miệng thì có chuyện để kể; ngày lễ, thứ Hai, cuối năm nói chuyện của lúc ấy', () => {
    const date = '2026-10-07', bells = bellsOf(at(date, 0)), minute = bells.recess[0] + 5, period = bells.morning.filter(([, to]) => to <= minute).length - 1, s = at(date, minute);
    const mon = lessonsAt(s, date, period).find((l) => l.classId === a.classId)!.subject.id;
    if (mon === 'sinh_hoat') throw new Error('chọn ngày khác');
    const noted = { ...s, classBooks: { [a.classId!]: [{ monday: '2026-10-05', lines: [{ o: weekdayIndex(date) * 8 + period, mon, gv: null, xl: 'A' as const, cp: 0, kp: 0, nx: 0, mieng: [[a.id, 3]] as [string, number][] }] }] } };
    expect(ORAL_CHATS.kem.some((c) => has(talk(noted, null), c))).toBe(true); expect(ORAL_CHATS.kem.some((c) => has(talk(s, null), c))).toBe(false);
    expect(TIME_CHATS.cuoi_nam.some((c) => has(talk(at('2027-05-12', 545), null), c))).toBe(true); expect(TIME_CHATS.cuoi_nam.some((c) => has(talk(s, null), c))).toBe(false);
    expect(TIME_CHATS.thu_sau.some((c) => has(talk(at('2026-10-09', 545), null), c))).toBe(true);
  });
  it('mỗi môn mỗi khối có từ hai bài giảng, câu mở bài và nói thầm riêng theo môn', () => {
    for (const [id, list] of Object.entries(LECTURES)) for (const grade of [10, 11, 12]) expect(list.filter((l) => l.grade === grade).length, `${id} ${grade}`).toBeGreaterThan(1);
    expect(new Set(Object.values(LECTURES).flat().map((l) => l.title)).size).toBe(Object.values(LECTURES).flat().length);
    let own = 0, total = 0; const titles = new Set<string>();
    for (let d = 0; d < 21; d++) { const date = addDays('2026-10-05', d), s = at(date, 480); for (let p = 0; p < 5; p++) for (const lesson of lessonsAt(s, date, p)) {
      if (!lesson.teacher) continue;
      const { lines } = lessonScript(s, lesson, p, s.students), self = lesson.teacher.gender === 'nam' ? 'thầy' : 'cô', opens = SUBJECT_OPEN[lesson.subject.id].map((t) => t.replaceAll('{thay}', self).toLowerCase());
      total++; titles.add(lectureOf(s, lesson, p).title); if (opens.includes(lines[0]!.text.toLowerCase())) own++; expect(lines.some((l) => /[{}]/.test(l.text))).toBe(false);
    } }
    expect(own / total).toBeGreaterThan(0.4); expect(own / total).toBeLessThan(0.8); expect(titles.size).toBeGreaterThan(15); expect(Object.keys(SUBJECT_ASIDE)).toEqual(Object.keys(SUBJECT_ASIDE).filter((k) => k in LECTURES));
  });
});
