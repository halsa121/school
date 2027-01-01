import { describe, expect, it } from 'vitest';
import { VENDORS } from '../src/data/vendors';
import { ActorSystem } from '../src/engine/actors';
import { accent } from '../src/engine/vendors';
import type { SchoolState } from '../src/types';
import { SUBJECT_QUESTIONS } from '../src/data/lessonTalkMore';
import { REVIEW_ASIDE, REVIEW_LECTURES, REVIEW_OPEN, REVIEW_SUMMER } from '../src/data/lecturesReview';
import { BLOCKS } from '../src/data/review';
import { SCORED_SUBJECTS, SUBJECTS } from '../src/data/subjects';
import { lectureOf, lessonScript } from '../src/engine/dialogue';
import { lessonsAt } from '../src/engine/timetable';
import { addDays } from '../src/utils/date';
import { bigSchool, playUntil } from './helpers';

const base = playUntil(bigSchool(8), '2026-10-07');
const orders = new Set(VENDORS.flatMap((v) => v.orders).flatMap((t) => [t, accent(t, true), accent(t, false)]));

/** Chạy cảnh từ phút này tới phút kia ở một tốc độ, như màn hình vẫn làm. `see` được gọi sau mỗi nhịp. */
function run(from: number, to: number, rate: number, see: (actors: ActorSystem, minute: number) => void): void {
  const actors = new ActorSystem(), day: SchoolState = { ...base, minuteOfDay: from };
  actors.talkRate = 1 / rate;
  for (let m = from; m < to; m += 0.05) { const s = { ...day, minuteOfDay: Math.floor(m) }; actors.sync(s, m); actors.step(0.05, s); see(actors, m); }
}

describe('lời nói đúng chỗ', () => {
  for (const rate of [1, 4, 16]) it(`tốc độ ${rate}: câu mua quà chỉ nói ở hàng rong, vào lớp là thôi`, () => {
    let bought = 0; const wrong = new Set<string>();
    for (const [from, to] of [[375, 430], [690, 800]] as const) run(from, to, rate, (actors, m) => {
      for (const [id, { text }] of actors.street) { if (!orders.has(text) || id.startsWith('quay:')) continue; const a = actors.actors.find((x) => x.personId === id)!; bought++; if (a.zone !== 'walk' || a.route.length === 0 && a.pose.startsWith('sit')) wrong.add(`${Math.floor(m)} ${a.zone} ${text}`); }
    });
    expect([...wrong]).toEqual([]);
    if (rate === 1) expect(bought).toBeGreaterThan(20);
  });
});

describe('lời giảng', () => {
  const read = (text: string) => 1.85 + text.length * 0.048;
  it('lời trên cảnh gói gọn trong một tiết 45 giây, có tiết nghe lúc mở bài, có tiết nghe lúc hỏi đáp', () => {
    let n = 0, over = 0, asked = 0, answered = 0; const said = new Set<string>();
    for (let d = 0; d < 12; d++) { const s = { ...base, date: addDays('2026-10-05', d) }; for (let p = 0; p < 5; p++) for (const l of lessonsAt(s, s.date, p)) {
      const { lecture, lines } = lessonScript(s, l, p, s.students.filter((x) => x.classId === l.classId), true); if (lines.length === 0) continue;
      n++; if (lines.reduce((t, x) => t + read(x.text), 0) > 60) over++; for (const x of lines) { expect(x.text).not.toMatch(/[{}]/); said.add(x.text); }
      // Tới giây 45 thì đã nghe được gì.
      let t = 0; const heard = lines.filter((x) => { t += read(x.text); return t <= 45; }).map((x) => x.text);
      if (heard.some((x) => x.startsWith('Thưa') || x.startsWith('Báo cáo'))) asked++; if (heard.includes(lecture.right) || heard.some((x) => x.slice(1) === lecture.right.slice(1))) answered++;
    } }
    expect(n).toBeGreaterThan(200); expect(over / n).toBeLessThan(0.1); expect(asked / n).toBeGreaterThan(0.2); expect(answered / n).toBeGreaterThan(0.4); expect(said.size).toBeGreaterThan(900);
  });
  it('môn nào cũng có trò hỏi thầy cô đáp; dự giờ thì nghe trọn bài', () => {
    for (const { id } of SUBJECTS) { expect(SUBJECT_QUESTIONS[id].length, id).toBeGreaterThan(2); for (const [hoi, dap] of SUBJECT_QUESTIONS[id]) { expect(hoi).toMatch(/^(Thưa|Báo cáo) \{thay\},/); expect(dap.length).toBeGreaterThan(10); } }
    const date = '2026-10-07', l = lessonsAt(base, date, 1)[0]!, s = { ...base, date }, mates = s.students.filter((x) => x.classId === l.classId), { lecture, lines } = lessonScript(s, l, 1, mates), all = lines.map((x) => x.text).join(' ');
    expect(lines.length).toBeGreaterThan(9); expect(all).toContain(lecture.title); expect(lines.some((x) => /^(Thưa|Báo cáo)/.test(x.text))).toBe(true);
  });
  it('giờ ôn thi đại học nói chuyện ôn thi, tháng 5 chưa nhắc lớp dưới nghỉ hè', () => {
    for (const id of SCORED_SUBJECTS) for (const x of REVIEW_LECTURES[id]) expect(x.grade).toBe(12);
    const teacher = base.teachers[0]!, summer = new Set([...REVIEW_SUMMER.open, ...REVIEW_SUMMER.aside]), own = new Set([...REVIEW_OPEN, ...REVIEW_ASIDE]); let hot = 0, exam = 0;
    for (const id of new Set(Object.values(BLOCKS).flat())) for (const month of ['05-28', '06-04']) for (let p = 0; p < 7; p++) {
      const s = { ...base, date: `2029-${month}` }, lesson = { classId: '12A1' as const, subject: SUBJECTS.find((x) => x.id === id)!, teacher, substitute: false, review: true as const };
      expect(REVIEW_LECTURES[id]).toContain(lectureOf(s, lesson, p));
      const { lines } = lessonScript(s, lesson, p, s.students.slice(0, 24)); for (const x of lines) { expect(x.text).not.toMatch(/[{}]|bài mới của mình|học bài/); if (own.has(x.text)) exam++; if (summer.has(x.text)) { hot++; expect(month).toBe('06-04'); } }
    }
    expect(hot).toBeGreaterThan(0); expect(exam).toBeGreaterThan(10);
  });
});
