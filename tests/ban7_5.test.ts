import { describe, expect, it } from 'vitest';
import { getStream } from '../src/data/elite';
import { SCORED_SUBJECTS, scoredIndex } from '../src/data/subjects';
import { getMajor } from '../src/data/universities';
import { acceptEntrance, entranceResults, graduateSeniors, holdEntranceExam, startNewYear, streamPlaces } from '../src/engine/academicYear';
import { bonusOf, directRight, totalWith } from '../src/engine/advantage';
import { directLetters } from '../src/engine/direct';
import { streamPaper, toggleStream } from '../src/engine/elite';
import { setting } from '../src/engine/insight';
import { bandOf, bestBand, certDay, certProblem, courseDay, toggleCourse } from '../src/engine/language';
import { fairScore, fairToday, guideOf, projectsOf, researchDay, researchProblem, startProject, topicsOf } from '../src/engine/research';
import { newRng } from '../src/engine/rng';
import { parseSave, serialize } from '../src/engine/storage';
import { selectionProblem } from '../src/engine/teams';
import { trophies } from '../src/engine/contests';
import { admitOne, admitSeniors, ensureWishes, lightOf } from '../src/engine/wishes';
import type { ClassId, SchoolState, Student } from '../src/types';
import { bigSchool, playUntil } from './helpers';

const award = (title: string, date: string) => ({ title, date });
const QG = 'Giải Ba môn Toán, Học sinh Giỏi Quốc gia', FAIR = 'Giải Nhì, Cuộc thi Khoa học Kỹ thuật cấp Quốc gia';
/** Trường có đủ ba khối và CLB Khoa học Kỹ thuật đang hoạt động. */
function school(date: string, level = 16, club = true): SchoolState {
  const s = bigSchool(level), ids = [...new Set(s.students.map((x) => x.classId))], rename = (c: ClassId | null): ClassId | null => (c === null ? null : (`${10 + (ids.indexOf(c) % 3)}A${Math.floor(ids.indexOf(c) / 3) + 1}` as ClassId));
  const students = s.students.map((x): Student => ({ ...x, classId: rename(x.classId) }));
  const khkt = { since: date, advisorId: s.teachers[0]!.id, leaderId: null, members: students.slice(0, 12).map((x) => x.id), budget: 'vua' as const, paused: [], steadySince: date, sessions: 3 };
  return ensureWishes({ ...s, date, students, rooms: s.rooms.map((r) => ({ ...r, classId: rename(r.classId) })), societies: club ? { khkt } : {}, minuteOfDay: 420, dayOpened: true });
}
const seniorOf = (s: SchoolState): Student => s.students.find((x) => x.classId?.startsWith('12'))!;
const patch = (s: SchoolState, id: string, p: Partial<Student>): SchoolState => ({ ...s, students: s.students.map((x) => (x.id === id ? { ...x, ...p } : x)) });

describe('lớp chọn mũi nhọn', () => {
  const base = playUntil({ ...bigSchool(16), reputation: 75, wordOfMouth: 40, date: '2027-06-28' }, '2027-07-02');
  it('chỉ mở từ Cấp 13, trước kỳ thi, không quá số lớp 10', () => {
    expect(base.admission?.status).toBe('open');
    expect(toggleStream({ ...base, level: 12 }, 'toan_tin').ok).toBe(false);
    const on = toggleStream(base, 'toan_tin'); expect(on.ok).toBe(true); expect(on.state.admission?.streams).toEqual(['toan_tin']);
    expect(toggleStream(on.state, 'toan_tin').state.admission?.streams).toEqual([]);
    expect(toggleStream(holdEntranceExam(on.state, 12).state, 'xa_hoi').ok).toBe(false);
  });
  it('bài thi môn mũi nhọn theo sức học, không đọc tiềm năng ẩn', () => {
    const s = base.students[0]!, strong = { ...s, mastery: s.mastery.map((m, i) => (i === scoredIndex('toan') || i === scoredIndex('tin') ? 9.5 : m)) };
    expect(streamPaper(strong, 'toan_tin')).toBeGreaterThan(streamPaper({ ...s, mastery: s.mastery.map(() => 5) }, 'toan_tin'));
    expect(streamPaper({ ...s, potential: { ...s.potential, tier: 4 } }, 'toan_tin')).toBe(streamPaper({ ...s, potential: { ...s.potential, tier: 1 } }, 'toan_tin'));
  });
  it('em đỗ lớp mũi nhọn vào chung một lớp 10 riêng, không ai bị bỏ sót', () => {
    const exam = holdEntranceExam(toggleStream(base, 'toan_tin').state, 10).state, res = entranceResults(exam), placed = streamPlaces(exam, res.list);
    expect(placed.size).toBeGreaterThanOrEqual(10); expect([...placed.values()].every((p) => p.paper >= 7.5)).toBe(true);
    const done = graduateSeniors(acceptEntrance(exam).state, newRng(exam, 2)).state, next = startNewYear({ ...done, date: '2027-09-01' }, newRng(done, 1)).state, sharp = Object.keys(next.streams).filter((c) => c.startsWith('10'));
    expect(sharp).toEqual(['10A1']); expect(next.streams['10A1']).toBe('toan_tin'); expect(next.combos['10A1']).toBe(getStream('toan_tin').combo);
    expect(next.students.filter((s) => s.classId === '10A1').map((s) => s.id).sort()).toEqual([...placed.keys()].sort());
    expect(next.students.filter((s) => s.cohort === 2027).length).toBe(res.accepted.length);
    const later = startNewYear({ ...next, date: '2028-09-01' }, newRng(next, 1)).state; expect(later.streams['11A1']).toBe('toan_tin');
  });
  it('năng khiếu lộ sớm hơn và được dự thi chọn cụm chuyên', () => {
    const s = school('2027-10-10'), c = '10A1' as ClassId, i = scoredIndex('ly'), on = { ...s, streams: { [c]: 'tu_nhien' as const } };
    expect(setting(on, c, i)).toBeGreaterThan(setting(s, c, i)); expect(setting(on, c, scoredIndex('van'))).toBe(setting(s, c, scoredIndex('van')));
    const weak = { ...s.students.find((x) => x.classId === c)!, awards: [], mastery: SCORED_SUBJECTS.map(() => 5) };
    const empty = { ...weak, books: weak.books.map((b) => ({ ...b, marks: b.marks.map(() => [null, null, null, null]) })) as unknown as Student['books'], entryAverage: 5, records: [] };
    expect(selectionProblem(empty, 'cum', 'ly', 2027)).not.toBeNull(); expect(selectionProblem(empty, 'cum', 'ly', 2027, on.streams)).toBeNull(); expect(selectionProblem(empty, 'cum', 'van', 2027, on.streams)).not.toBeNull();
  });
});

describe('Cuộc thi Khoa học Kỹ thuật', () => {
  it('cần câu lạc bộ đang hoạt động, tối đa hai đề tài, học sinh khối 11, 12', () => {
    expect(researchProblem(school('2027-10-10', 16, false))).toMatch(/thành lập/); expect(researchProblem(school('2027-10-10', 12))).toMatch(/Cấp 13/);
    const s = school('2027-10-10'), off = { ...s, societies: { khkt: { ...s.societies.khkt!, paused: ['Thiếu cố vấn'] } } }; expect(researchProblem(off)).toMatch(/tạm ngưng/);
    let now = s; for (const t of topicsOf(s).slice(0, 3)) now = startProject(now, t.id).state;
    expect(projectsOf(now)).toHaveLength(2); expect(researchProblem(now)).toMatch(/tối đa/);
    const ids = projectsOf(now).flatMap((p) => p.members); expect(new Set(ids).size).toBe(4);
    expect(now.students.filter((x) => ids.includes(x.id)).every((x) => /^1[12]/.test(x.classId!))).toBe(true);
    expect(researchProblem({ ...s, date: '2028-02-10' })).toMatch(/05\/09/);
  });
  it('câu lạc bộ tạm ngưng thì đề tài đứng yên; thầy cô nghỉ dài ngày có người làm thay', () => {
    const s = school('2027-10-10'), one = startProject(s, topicsOf(s)[0]!.id).state, p = projectsOf(one)[0]!;
    expect(projectsOf(researchDay(one))[0]!.progress).toBeGreaterThan(0);
    const off = { ...one, societies: { khkt: { ...one.societies.khkt!, paused: ['x'] } } }; expect(projectsOf(researchDay(off))[0]!.progress).toBe(0);
    const away = { ...one, teachers: one.teachers.map((t) => (t.id === p.guideId ? { ...t, suspended: true as const } : t)) } as unknown as SchoolState;
    expect(guideOf(away, p)?.id).not.toBe(p.guideId);
  });
  it('làm sớm, xưởng tốt thì điểm cao hơn; giải Tỉnh cao thì đi Quốc gia, giải vào tủ cúp', () => {
    const s = school('2028-01-20'), one = startProject({ ...s, date: '2027-10-10' }, topicsOf({ ...s, date: '2027-10-10' })[0]!.id).state;
    const ready = (progress: number, mark: number): SchoolState => ({ ...one, date: '2028-01-20', research: { ...one.research, projects: one.research.projects.map((p) => ({ ...p, progress })) }, students: one.students.map((x) => (one.research.projects[0]!.members.includes(x.id) ? { ...x, mastery: x.mastery.map(() => mark) } : x)) });
    expect(fairScore(ready(1, 8), projectsOf(ready(1, 8))[0]!, 'tinh')).toBeGreaterThan(fairScore(ready(0.2, 8), projectsOf(ready(0.2, 8))[0]!, 'tinh') + 1.5);
    // Đội rất mạnh vẫn có năm trắng tay: tìm một trường mà cả hai vòng đều có giải.
    const both = Array.from({ length: 60 }, (_, seed) => ({ ...ready(1, 9.8), seed })).map((x) => { const a = fairToday(x); return { won: a, end: fairToday({ ...a.state, date: '2028-03-22' }) }; });
    const lucky = both.find((x) => x.end.state.students.some((k) => directRight(k)))!; expect(both.filter((x) => x.end.state.students.some((k) => directRight(k))).length).toBeLessThan(55);
    const { won } = lucky; expect(projectsOf(won.state)[0]!.stage).toBe('quoc_gia');
    expect(trophies(won.state).filter((t) => t.title.includes('Khoa học Kỹ thuật cấp Tỉnh'))).toHaveLength(2);
    expect(won.state.students.some((x) => directRight(x))).toBe(false);
    const last = fairToday({ ...won.state, date: '2028-03-22' }).state; expect(projectsOf(last)[0]!.stage).toBe('xong');
    expect(last.students.filter((x) => directRight(x))).toHaveLength(2);
    const lost = fairToday(ready(0, 4)); expect(projectsOf(lost.state)[0]!.stage).toBe('xong'); expect(trophies(lost.state).length).toBe(trophies(ready(0, 4)).length);
  });
});

describe('Chứng chỉ Ngoại ngữ', () => {
  const anh = scoredIndex('anh');
  it('chỉ khối 11, 12 khá Tiếng Anh; ôn lâu và có câu lạc bộ thì bậc cao hơn', () => {
    const s = school('2027-10-10'), strong = { ...s, students: s.students.map((x) => ({ ...x, entryAverage: 9, mastery: x.mastery.map(() => 9) })) };
    expect(strong.students.filter((x) => x.classId?.startsWith('10')).every((x) => certProblem(x) !== null)).toBe(true);
    const on = toggleCourse(strong); expect(on.ok).toBe(true);
    const id = Object.keys(on.state.language.prep)[0]!, club = { ...on.state, societies: { ...on.state.societies, ngoai_ngu: { ...on.state.societies.khkt!, members: [id] } } };
    expect(courseDay(club).language.prep[id]!).toBeGreaterThan(courseDay(on.state).language.prep[id]!);
    const kid = strong.students[0]!; expect(bandOf(strong, kid, 1)).toBeGreaterThan(bandOf(strong, kid, 0)); expect(bandOf(strong, kid, 1) * 2 % 1).toBe(0);
    const day = certDay({ ...on.state, date: '2027-11-21', language: { open: true, prep: { [id]: 0.8 } } }).state.students.find((x) => x.id === id)!; expect(bestBand(day)).toBeGreaterThanOrEqual(6); expect(day.certs).toHaveLength(1);
  });
  it('quy đổi điểm Tiếng Anh; trường top đầu cho thay môn thấp nhất trừ môn chính', () => {
    const marks = SCORED_SUBJECTS.map((_, i) => (i === anh ? 6 : 7)), cert = { points: 0, parts: [], band: 7 };
    expect(totalWith(marks, 'toan_dien', undefined)).toBe(20); expect(totalWith(marks, 'toan_dien', cert)).toBe(24);
    expect(totalWith(marks, 'tu_nhien', cert)).toBe(21); expect(totalWith(marks, 'tu_nhien', cert, true)).toBe(24);
  });
});

describe('tuyển thẳng và xét tuyển kết hợp', () => {
  it('chỉ giải Quốc gia từ hạng Ba và giải Khoa học Kỹ thuật Quốc gia', () => {
    const s = seniorOf(school('2028-05-22')), has = (t: string, d = '2028-01-05') => directRight({ ...s, awards: [award(t, d)] });
    expect(has(QG)?.fields).toContain('tu_nhien'); expect(has(QG, '2027-01-05')).not.toBeNull(); expect(has(FAIR)?.fields).toContain('sang_tao');
    for (const t of ['Giải Khuyến khích môn Toán, Học sinh Giỏi Quốc gia', 'Giải Nhất môn Toán, Học sinh Giỏi cấp thành phố Hà Nội', 'Huy chương Vàng môn Toán, Olympic Truyền thống 30/4', 'Giải Nhất, Cuộc thi Khoa học Kỹ thuật cấp Tỉnh']) expect(has(t)).toBeNull();
  });
  it('giấy báo làm nguyện vọng 1 xanh, đỗ tốt nghiệp thì tuyển thẳng, trượt thì hết hiệu lực', () => {
    const s = school('2028-05-22'), kid = seniorOf(s), got = directLetters(patch(s, kid.id, { awards: [award(QG, '2028-01-05')], mastery: kid.mastery.map(() => 5.6) })), now = got.state.students.find((x) => x.id === kid.id)!;
    expect(got.feed).toHaveLength(1); expect(lightOf(now, now.wishes!.picks[0], 2028)).toBe('xanh'); expect(['tu_nhien', 'sang_tao', 'toan_dien']).toContain(getMajor(now.direct!.wish.major)!.field);
    const out = graduateSeniors({ ...got.state, date: '2028-06-10' }, newRng(s, 1)).state, a = out.alumni.find((x) => x.studentId === kid.id)!;
    expect(admitOne({ ...a, passed: true }, 2028, newRng(s, 2)).admitted).toMatchObject({ wish: 1, via: 'tuyen_thang' }); expect(admitOne({ ...a, passed: false }, 2028, newRng(s, 2)).admitted).toBeUndefined();
    const all = admitSeniors({ ...out, date: '2028-07-20' }, newRng(s, 3)); expect(all.feed[0]!.text).toMatch(/đại học/);
    expect(directLetters({ ...s, date: '2028-05-21' }).feed).toHaveLength(0);
  });
  it('giải Tỉnh, vai trò câu lạc bộ cộng điểm nhưng không chắc suất', () => {
    const s = school('2028-05-22'), kid = seniorOf(s), none = bonusOf({ societies: {} }, { ...kid, awards: [] }), prize = bonusOf({ societies: {} }, { ...kid, awards: [award('Giải Nhất môn Toán, Học sinh Giỏi cấp thành phố Hà Nội', '2028-03-10'), award('Huy chương Bạc môn Toán, Olympic Truyền thống 30/4', '2027-04-08')] });
    expect(none.points).toBe(0); expect(prize.points).toBe(1.5);
    const lead = bonusOf({ societies: { khkt: { ...s.societies.khkt!, members: [kid.id], leaderId: kid.id } } }, { ...kid, awards: [] }); expect(lead.points).toBe(0.5);
    const a = graduateSeniors(s, newRng(s, 1)).state.alumni.find((x) => x.studentId === kid.id)!;
    expect(admitOne({ ...a, passed: true, examMarks: SCORED_SUBJECTS.map(() => 3), bonus: prize }, 2028, newRng(s, 2)).admitted).toBeUndefined();
  });
});

describe('bản lưu', () => {
  it('giữ lớp mũi nhọn, đề tài, chứng chỉ; bản lưu cũ có sổ trống', () => {
    const s = school('2027-10-10'), one = startProject({ ...s, streams: { '10A1': 'xa_hoi' }, language: { open: true, prep: { x: 0.4 } } }, topicsOf(s)[0]!.id).state, back = parseSave(serialize(one));
    expect(back.ok && [back.data.school.streams, back.data.school.research, back.data.school.language]).toEqual([one.streams, one.research, one.language]);
    const raw = JSON.parse(serialize(one)); delete raw.school.streams; delete raw.school.research; delete raw.school.language;
    const up = parseSave(JSON.stringify(raw)); expect(up.ok && [up.data.school.streams, up.data.school.research.projects, up.data.school.language.open]).toEqual([{}, [], false]);
  });
  it('chơi trọn năm không hỏng', () => {
    const raw = school('2027-09-10'), club = raw.societies.khkt!, lead = raw.students.find((x) => x.classId?.startsWith('11'))!.id;
    const s: SchoolState = { ...raw, rooms: [...raw.rooms, { ...raw.rooms[0]!, id: 'clb', slot: 't9-3', type: 'phong_clb', classId: null, club: 'khkt' }], societies: { khkt: { ...club, leaderId: lead, members: [...new Set([lead, ...raw.students.filter((x) => !x.classId?.startsWith('12')).slice(0, 25).map((x) => x.id)])] } } };
    const start = toggleCourse(startProject(s, topicsOf(s)[0]!.id).state).state, end = playUntil(start, '2028-04-01');
    expect(end.research.projects[0]!.progress).toBeGreaterThan(0.6); expect(end.research.projects[0]!.stage).toBe('xong'); expect(end.gameOver).toBe(false);
  }, 60000);
});
