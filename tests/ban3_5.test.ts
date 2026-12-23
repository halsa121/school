import { describe, expect, it } from 'vitest';
import { buildAcademicCalendar } from '../src/data/calendarVN';
import { CONFESSION_TEMPLATES } from '../src/data/confessions';
import { CONTESTS } from '../src/data/contests';
import { EVENTS } from '../src/data/events';
import { SCHOOL_EVENTS } from '../src/data/eventsSchool';
import { COMMENTS, TOPIC_OF, TRAIT_COMMENTS_POST, topicOf } from '../src/data/postComments';
import { DEPARTMENTS } from '../src/data/posts';
import { STUDENT_TRAITS } from '../src/data/traits';
import { writeComments } from '../src/engine/comments';
import { contestToday, contestsFor, hasProvinceAward, runContest, trophies } from '../src/engine/contests';
import { fillEventText, getEvent, postNotice, resolveEvent } from '../src/engine/eventsEngine';
import { festivalsOf } from '../src/engine/festive';
import { matchWon } from '../src/engine/friendly';
import { bookVisit, criteria, receiveVisit, visitProblem } from '../src/engine/outreach';
import { newRng } from '../src/engine/rng';
import { parseSave, serialize } from '../src/engine/storage';
import type { SchoolState } from '../src/types';
import { makeSchool, playUntil } from './helpers';

const school = makeSchool();
const bright = (s: SchoolState, level: number): SchoolState => ({ ...s, students: s.students.map((x) => ({ ...x, mastery: x.mastery.map(() => level) })) });

describe('lộ trình Học sinh Giỏi', () => {
  const at = (provinceId: string, date: string, level: number) => contestToday({ place: { provinceId, ward: 0 }, date, level })?.id;
  it('mở đúng cấp, đúng tháng, cụm chuyên theo vùng', () => {
    expect(at('01', '2026-10-14', 1)).toBe('truong'); expect(at('01', '2026-12-08', 2)).toBeUndefined(); expect(at('01', '2026-12-08', 3)).toBe('quan'); expect(at('01', '2027-03-12', 6)).toBe('tinh');
    expect(at('01', '2027-04-20', 13)).toBe('cum_duyen_hai'); expect(at('14', '2027-07-29', 13)).toBe('cum_nui'); expect(at('01', '2027-04-08', 13)).toBeUndefined();
    expect(at('01', '2028-01-08', 15)).toBeUndefined(); expect(at('01', '2028-01-08', 16)).toBe('quoc_gia');
    for (const p of ['01', '14', '46', '79']) expect(contestsFor({ place: { provinceId: p, ward: 0 } }).filter((c) => c.zone)).toHaveLength(1);
  });
  it('thi trong trường không làm tăng Truyền miệng; giải cấp Tỉnh thì có và ghi vào tủ cúp', () => {
    const own = runContest(bright(school, 9.8), CONTESTS[0]!, newRng(school, 14)).state; expect(trophies(own).length).toBeGreaterThan(0); expect(own.wordOfMouth).toBe(0); expect(hasProvinceAward(own)).toBe(false);
    const big = runContest(bright(school, 9.8), CONTESTS.find((c) => c.id === 'tinh')!, newRng(school, 14)).state; expect(big.wordOfMouth).toBeGreaterThan(0); expect(hasProvinceAward(big)).toBe(true);
  });
  it('Olympic Quốc tế chỉ dành cho em có giải Nhất, Nhì Quốc gia', () => {
    const olympic = CONTESTS.find((c) => c.id === 'olympic')!, base = { ...bright(school, 10), date: '2029-07-10', students: bright(school, 10).students.map((s) => ({ ...s, classId: '12A1' as never })) };
    expect(runContest(base, olympic, newRng(school, 14)).feed).toHaveLength(0);
    const star = { ...base, students: base.students.map((s, i) => (i === 0 ? { ...s, awards: [{ date: '2029-01-08', title: 'Giải Nhất môn Toán, Học sinh Giỏi Quốc gia' }] } : s)) };
    expect(new Set(trophies(runContest(star, olympic, newRng(school, 14)).state).map((t) => t.id)).size).toBe(1);
  });
});

describe('Đoàn Thẩm định', () => {
  it('mời từ Cấp 10; đủ bốn tiêu chí thì đạt chuẩn, thiếu thì phải chờ mời lại', () => {
    expect(visitProblem(school)).not.toBeNull();
    const s: SchoolState = { ...school, level: 10, date: '2030-10-10' }, booked = bookVisit(s).state; expect(booked.accreditation.status).toBe('hen'); expect(bookVisit(booked).ok).toBe(false);
    const failed = receiveVisit({ ...booked, date: booked.accreditation.on! }).state; expect(failed.accreditation.status).toBe('truot'); expect(bookVisit(failed).ok).toBe(false); expect(visitProblem({ ...failed, date: '2031-02-10' })).toBeNull();
    const team = DEPARTMENTS.map((d, i) => ({ ...s.teachers[i % s.teachers.length]!, id: `t${i}`, subjectGroup: d.groups[0]! })), cohort = { graduationYear: 2029, studentCount: 20, passRate: 100, universityRate: 80, averageScore: 8 };
    const ready: SchoolState = { ...booked, date: booked.accreditation.on!, teachers: team, posts: Object.fromEntries(DEPARTMENTS.map((d, i) => [d.id, `t${i}`])), timetables: {}, rooms: s.rooms.map((r) => ({ ...r, level: 5 })), speech: { month: booked.accreditation.on!.slice(0, 7), topic: 'ne_nep' }, emulation: { points: {}, flagClass: null, lastSummary: { date: booked.accreditation.on!, leader: null, praise: [], remind: [], indoors: false } }, bookSigned: Array.from({ length: 7 }, (_, i) => `2030-10-${String(i + 1).padStart(2, '0')}`), counters: { ...s.counters, cohorts: [cohort, cohort] } };
    expect(criteria(ready).map((c) => [c.name, c.ok])).toEqual([['Cơ sở vật chất', true], ['Tổ chuyên môn', true], ['Nền nếp', true], ['Kết quả đầu ra', true]]);
    const done = receiveVisit(ready).state; expect(done.accreditation.status).toBe('dat'); expect(done.reputation).toBeGreaterThan(ready.reputation); expect(visitProblem(done)).not.toBeNull();
  });
});

describe('sự kiện, lễ và giao lưu mới', () => {
  it('đủ mười hai sự kiện và ba giao lưu, cái nào cũng nằm trong danh sách chung', () => {
    expect(SCHOOL_EVENTS).toHaveLength(15); const ids = new Set(EVENTS.map((e) => e.id)); expect(ids.size).toBe(EVENTS.length); for (const e of SCHOOL_EVENTS) expect(ids.has(e.id)).toBe(true);
  });
  it('lời kể trận đấu khớp với kết quả ghi lại', () => {
    for (let day = 10; day < 20; day++) {
      const s: SchoolState = { ...school, date: `2030-11-${day}`, eventQueue: [{ eventId: 'giao_luu_bong_ro', studentIds: [], teacherIds: [] }] }, won = matchWon(s, 'bong_ro'), pick = getEvent('giao_luu_bong_ro').choices[0]!;
      expect(fillEventText(s, s.eventQueue[0]!, pick.outcome).includes('Trường mình thắng')).toBe(won); expect(resolveEvent(s, pick, newRng(s, 3)).state.matches[0]!.won).toBe(won);
    }
  });
  it('Giỗ Tổ là ngày nghỉ, có 20/10, 22/12 và hội chợ xuân trước Tết', () => {
    expect(buildAcademicCalendar(2026).find((e) => e.id === 'gio_to')).toMatchObject({ start: '2027-04-16', kind: 'nghi' });
    const list = festivalsOf(2026).map((f) => f.def.id); for (const id of ['trung_thu', 'phu_nu_vn', 'quan_doi', 'cho_xuan', 'gio_to', 'khai_giang']) expect(list).toContain(id); expect(list.indexOf('cho_xuan')).toBeLessThan(list.indexOf('tet'));
  });
  it('05/09 năm sau mừng sinh nhật trường', () => { const s = playUntil({ ...school, date: '2027-09-04', minuteOfDay: 1000, dayOpened: true, happiness: 50 }, '2027-09-06'); expect(s.date >= '2027-09-06').toBe(true); expect(s.happiness).toBeGreaterThan(50); });
});

describe('bình luận Góc tâm sự', () => {
  it('chủ đề nào cũng đủ câu, mẫu bài nào cũng có chủ đề, đủ 24 cá tính', () => {
    for (const list of Object.values(COMMENTS)) expect(list.length).toBeGreaterThanOrEqual(6);
    const ids = new Set(CONFESSION_TEMPLATES.map((t) => t.id)); for (const t of CONFESSION_TEMPLATES) expect(topicOf(t.id) !== 'chung' || t.id.startsWith('doi_thuong') || t.id in TOPIC_OF, t.id).toBe(true); expect(ids.has('so_dau_bai')).toBe(true);
    expect(Object.keys(TRAIT_COMMENTS_POST).sort()).toEqual(STUDENT_TRAITS.map((t) => t.id).sort());
  });
  it('hai đến năm bình luận, người thật trong trường, không ai nói hai lần; bài tế nhị hay giấu tên', () => {
    let hidden = 0, open = 0;
    for (let i = 0; i < 60; i++) for (const id of ['cam_nang', 'thieu_can_tin']) {
      const list = writeComments(school, id, school.students[0], newRng(school, i)); expect(list.length).toBeGreaterThanOrEqual(2); expect(list.length).toBeLessThanOrEqual(5); expect(new Set(list.map((c) => c.text)).size).toBe(list.length); expect(list.filter((c) => c.reply).length).toBeLessThanOrEqual(1);
      for (const c of list) { expect(c.text).not.toMatch(/[{}]/); if (c.by) expect(school.students.some((s) => s.id === c.by)).toBe(true); if (id === 'cam_nang') { if (c.by) open++; else hidden++; } else expect(c.by).not.toBeNull(); }
    }
    expect(hidden).toBeGreaterThan(open);
  });
  it('bài đăng có bình luận và còn nguyên sau khi lưu', () => { const s = postNotice(school, 'xung_kich', newRng(school, 4)), back = parseSave(serialize(s)); if (!back.ok) throw new Error(back.errors.join()); expect(back.data.school.confessions[0]!.comments).toEqual(s.confessions[0]!.comments); expect(s.confessions[0]!.comments!.length).toBeGreaterThanOrEqual(2); });
});
