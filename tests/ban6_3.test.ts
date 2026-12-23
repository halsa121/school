import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { GAME_CONFIG } from '../src/config/gameConfig';
import { SUBJECT_INSIGHT } from '../src/data/insight';
import { SCORED_SUBJECTS, scoredIndex } from '../src/data/subjects';
import { buildRoom } from '../src/engine/building';
import { getEvent, resolveEvent } from '../src/engine/eventsEngine';
import { bestOf, eyeOf, insightFrom, insightText, noticeMark, settleInsight, setting } from '../src/engine/insight';
import { newRng } from '../src/engine/rng';
import { parseSave, serialize } from '../src/engine/storage';
import type { SchoolState, Student } from '../src/types';
import { addDays } from '../src/utils/date';
import { makeSchool, playUntil } from './helpers';

const base = makeSchool(), I = GAME_CONFIG.insight, first = base.students[0]!, best = scoredIndex(bestOf(first));
const withPoints = (points: number, more: Partial<Student['insight']> = {}): SchoolState => ({ ...base, clubs: [], students: base.students.map((s, i) => (i === 0 ? { ...s, insight: { points, stage: 0, ...more } } : s)) });

describe('hé lộ tiềm năng ba giai đoạn', () => {
  it('nhập học thì chưa ai bộc lộ, giao diện không để lộ môn giỏi', () => {
    for (const s of base.students) expect(insightText(s)).toEqual({ stage: 0, label: 'Chưa bộc lộ', short: 'Chưa bộc lộ', best: null, side: null, line: '' });
    for (const file of ['ApplicantList', 'ProfileModal', 'HocBa', 'RecruitScreens', 'AdmissionPanel', 'ClassPanel']) { const text = readFileSync(`src/ui/${file}.tsx`, 'utf8'); expect(text, file).not.toMatch(/\.best\b.*getSubject|getSubject\([a-z]+\.best/); expect(text, file).not.toMatch(/potential\.(tier|lean)/); }
    expect(Object.keys(SUBJECT_INSIGHT).sort()).toEqual([...SCORED_SUBJECTS].sort());
  });
  it('chỉ điểm cao đúng sở trường mới để lại dấu hiệu; câu khó trên bảng đáng giá hơn', () => {
    const got = (index: number, kind: 'mieng' | 'p45', mark: number, lift = 1) => noticeMark(first, index, kind, mark, lift).insight.points;
    expect(got(best, 'p45', 9)).toBeGreaterThan(0); expect(got(best, 'p45', 5)).toBe(0);
    const other = SCORED_SUBJECTS.findIndex((_, i) => got(i, 'p45', 9.5) === 0); expect(other).toBeGreaterThanOrEqual(0);
    expect(got(best, 'mieng', 9.5)).toBeGreaterThan(got(best, 'mieng', 8.5) * 1.5);
    const eye = (n: number) => eyeOf({ stats: { ...base.teachers[0]!.stats, chuyenMon: n, truyenCamHung: n } }); expect(eye(90)).toBeGreaterThan(eye(45) * 1.5);
    const shop = { rooms: [...base.rooms, { ...base.rooms[0]!, type: 'xuong_cong_nghe' as const }], streams: {}, combos: { '10A1': 'sang_tao' as const } };
    expect(setting(shop, '10A1', scoredIndex('tin'))).toBeGreaterThan(1.4); expect(setting(shop, '10A1', scoredIndex('van'))).toBe(1);
  });
  it('đủ dấu hiệu thì gợi ý, cách một thời gian mới lộ rõ kèm lời chúc mừng, ghi chú và định hướng', () => {
    const one = settleInsight(withPoints(I.full + 5)), s1 = one.state.students[0]!;
    expect(s1.insight.stage).toBe(1); expect(insightText(s1).best).toBeNull(); expect(insightText(s1).line).toBe(`${SUBJECT_INSIGHT[bestOf(s1)].hint}.`); expect(one.feed.length).toBe(1);
    expect(settleInsight(one.state).state.students[0]!.insight.stage).toBe(1);
    const two = settleInsight({ ...one.state, date: addDays(one.state.date, I.gap + 1) }), s2 = two.state.students[0]!, text = insightText(s2);
    expect(s2.insight.stage).toBe(2); expect(text.best).toBeTruthy(); expect(text.side).toBeTruthy(); expect(['Bình thường', 'Khá', 'Giỏi', 'Xuất sắc', 'Đặc biệt nổi bật']).toContain(text.label);
    expect(two.feed[0]!.text).toMatch(/^Chúc mừng/); expect(s2.notes[0]!.text).toContain(text.best!);
  });
  it('đúng nhóm chiều thì lộ dần kể cả không có bài kiểm tra', () => {
    const lead: Student = { ...first, traits: ['uoc_mo_du_hoc'], best: 'anh' }, state: SchoolState = { ...base, clubs: ['ngoai_ngu'], students: [lead, ...base.students.slice(1)] };
    expect(settleInsight(state).state.students[0]!.insight.points).toBeGreaterThan(0); expect(settleInsight({ ...state, clubs: [] }).state).toEqual({ ...state, clubs: [] });
  });
  it('sự kiện phát hiện năng khiếu ẩn giấu cộng dấu hiệu cho đúng em đó', () => {
    const event = getEvent('nang_khieu_an_giau'), queued: SchoolState = { ...base, eventQueue: [{ eventId: event.id, studentIds: [first.id], teacherIds: [base.teachers[0]!.id] }] };
    const after = resolveEvent(queued, event.choices[0]!, newRng(base, 3)).state; expect(after.students[0]!.insight.points).toBeGreaterThan(20); expect(after.students[1]!.insight.points).toBe(0);
  });
  it('chơi thật ba năm: đầu lớp 10 gần như chưa ai lộ rõ, ra trường thì phần lớn đã lộ', () => {
    let s = buildRoom(buildRoom({ ...makeSchool(77), fund: 5e9 }, 'phong_hoc', 't3-2').state, 'phong_hoc', 't3-5').state;
    const share = (stage: number) => { const c = s.students.filter((x) => x.cohort === 2026); return c.filter((x) => x.insight.stage >= stage).length / c.length; };
    s = playUntil(s, '2026-10-20', 600); expect(share(2)).toBeLessThan(0.1);
    s = playUntil(s, '2027-06-05', 600); expect(share(1)).toBeGreaterThan(0.4); expect(share(2)).toBeLessThan(0.7);
    s = playUntil({ ...s, fund: 5e9 }, '2028-06-05', 600); s = playUntil({ ...s, fund: 5e9 }, '2029-05-25', 600); expect(share(2)).toBeGreaterThan(0.55);
  }, 30_000);
});

describe('nâng cấp bản lưu cũ', () => {
  const old = (over: Partial<Student>): Student => { const { insight: _, ...rest } = { ...first, ...over }; return rest as Student; };
  it('giữ trạng thái đã lộ cho em có giải, em khác quay về chưa bộc lộ', () => {
    expect(insightFrom(old({ awards: [{ date: '2027-01-20', title: 'Giải Nhì môn Toán, kỳ thi Học sinh Giỏi' }] }), 40, '2027-02-01').insight.stage).toBe(2);
    expect(insightFrom(old({}), 40, '2027-02-01').insight.stage).toBe(0);
  });
  it('nạp bản lưu có số bài kiểm tra kiểu cũ không lỗi', () => {
    const raw = JSON.parse(serialize(base)) as { school: { students: { insight?: unknown; tested?: number }[] } };
    raw.school.students.forEach((s) => { delete s.insight; s.tested = 30; });
    const back = parseSave(JSON.stringify(raw)); if (!back.ok) throw new Error('hỏng bản lưu');
    for (const s of back.data.school.students) { expect(s.insight.stage).toBe(0); expect(s.insight.points).toBeLessThan(I.hint); expect('tested' in s).toBe(false); }
  });
});
