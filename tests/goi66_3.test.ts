import { describe, expect, it } from 'vitest';
import { GAME_CONFIG } from '../src/config/gameConfig';
import { RETAKE_EVENTS } from '../src/data/retakeEvents';
import { closeAcademicYear, graduateSeniors, startNewYear } from '../src/engine/academicYear';
import { encourageStudent } from '../src/engine/actions';
import { enqueueEvent, describeEffects, fillEventText, getEvent, resolveEvent } from '../src/engine/eventsEngine';
import { subjectResults } from '../src/engine/grades';
import { choicesOf } from '../src/engine/lifeActs';
import { completeBook, isAbsent } from '../src/engine/learning';
import { askMarks, askSummer, assignHelp, leakOdds, passOdds, settleRetake } from '../src/engine/retake';
import { newRng } from '../src/engine/rng';
import { settleSlumps } from '../src/engine/slump';
import { parseSave, serialize } from '../src/engine/storage';
import { admissionCapacity } from '../src/engine/summer';
import { heldBack, heldYears, judge, lastRecord, outlook, repeating, verdictLine } from '../src/engine/verdict';
import { rankScore, ownYear } from '../src/engine/region';
import type { SchoolState, Student, SubjectMarks } from '../src/types';
import { bigSchool, playUntil } from './helpers';

const base: SchoolState = { ...bigSchool(16, 8), date: '2027-05-30', eventQueue: [] };
const ctx = { rng: newRng(base, 1), hot: false, driving: 0, front: false, conflict: false };
/** Ép mọi đầu điểm trong năm về một mức, riêng vài môn thì mức khác. */
const graded = (s: Student, mark: number, special: Record<number, number> = {}): Student => { const book = (b: Student['books'][0]) => ({ ...b, marks: b.marks.map((_, i): SubjectMarks => { const m = special[i] ?? mark; return [m, m, m, m]; }) }), full = completeBook(completeBook(s, 0, ctx), 1, ctx); return { ...full, books: [book(full.books[0]), book(full.books[1])] }; };
const of = (grade: number) => base.students.filter((s) => s.classId?.startsWith(String(grade)));
const set = (state: SchoolState, change: Record<string, (s: Student) => Student>): SchoolState => ({ ...state, students: state.students.map((s) => change[s.id]?.(s) ?? s) });
const all = (state: SchoolState): SchoolState => ({ ...state, students: state.students.map((s) => graded({ ...s, conduct: 72, absences: 2 }, 7)) });
const tens = of(10), elevens = of(11), twelves = of(12);
const ids = { retest: tens[0]!.id, one: tens[1]!.id, rough: tens[2]!.id, poor: tens[3]!.id, away: tens[4]!.id, both: elevens[0]!.id, barred: twelves[0]!.id };
const spring = set(all(base), {
  [ids.retest]: (s) => graded(s, 4.4), [ids.one]: (s) => graded(s, 6.5, { 2: 3 }), [ids.rough]: (s) => ({ ...s, conduct: 20 }), [ids.poor]: (s) => graded(s, 3),
  [ids.away]: (s) => ({ ...s, absences: 46 }), [ids.both]: (s) => ({ ...graded(s, 4.4), conduct: 20 }), [ids.barred]: (s) => graded(s, 4),
});
const closed = closeAcademicYear(spring, newRng(spring, 12));
const recordOf = (state: SchoolState, id: string) => lastRecord(state.students.find((s) => s.id === id)!)!;
const choose = (state: SchoolState, id: string): SchoolState => { const active = state.eventQueue[0]!, event = getEvent(active.eventId); return resolveEvent(state, event.choices.find((c) => c.id === id)!, newRng(state, 3)).state; };

describe('ba ngưỡng xét lên lớp', () => {
  it('đúng từng mốc của quy chế', () => {
    const nine = (n: number, ...rest: number[]) => [...Array.from({ length: 10 - rest.length }, () => n), ...rest];
    expect(judge(nine(5), 'trung_binh', 45, 10).verdict).toBe('len_lop');
    expect(judge(nine(4.9), 'tot', 0, 10).verdict).toBe('thi_lai');
    expect(judge(nine(7, 3.4), 'tot', 0, 11).verdict).toBe('thi_lai');
    expect(judge(nine(7, 3.5), 'tot', 0, 11).verdict).toBe('len_lop');
    expect(judge(nine(7), 'yeu', 45, 10).verdict).toBe('ren_luyen');
    expect(judge(nine(7), 'yeu', 46, 10).verdict).toBe('o_lai');
    expect(judge(nine(3.4), 'tot', 0, 10).verdict).toBe('o_lai');
    expect(judge(nine(3.5), 'tot', 0, 10).verdict).toBe('thi_lai');
    expect(judge(nine(4.4), 'yeu', 0, 10).verdict).toBe('o_lai');
    expect(judge(nine(7), 'tot', 46, 10).verdict).toBe('o_lai');
    expect(judge(nine(4.4), 'tot', 0, 12).verdict).toBe('khong_du');
    expect(judge(nine(7), 'tot', 0, 12).verdict).toBe('du_thi');
  });
  it('bế giảng ghi kết luận vào Học bạ và lập danh sách hè', () => {
    const s = closed.state, verdicts = Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, recordOf(s, id).verdict]));
    expect(verdicts).toEqual({ retest: 'thi_lai', one: 'thi_lai', rough: 'ren_luyen', poor: 'o_lai', away: 'o_lai', both: 'o_lai', barred: 'khong_du' });
    expect(s.life.retake?.entries.map((e) => [e.id, e.kind])).toEqual([[ids.retest, 'thi_lai'], [ids.one, 'thi_lai'], [ids.rough, 'ren_luyen']]);
    expect(s.life.retake?.entries[1]?.subjects).toEqual([2]);
    expect(closed.feed[0]?.text).toContain('3 em phải thi lại hoặc rèn luyện trong hè, 3 em ở lại lớp');
    expect(verdictLine(recordOf(s, ids.poor))).toBe('Ở lại lớp năm học 2026–2027');
    expect(s.counters.latestPromotionRate).toBeLessThan(100);
  });
  it('giữa năm Học bạ đã báo trước em nào dễ phải thi lại', () => {
    const now = (id: string) => outlook(spring.students.find((s) => s.id === id)!);
    expect(now(ids.retest)?.verdict).toBe('thi_lai'); expect(now(ids.retest)?.reasons.join()).toContain('4,4'); expect(now(tens[6]!.id)).toBeNull();
    expect(outlook(base.students[0]!)).toBeNull();
  });
});

describe('thi lại và rèn luyện hè', () => {
  const july: SchoolState = { ...closed.state, date: '2027-07-01', eventQueue: [] };
  it('có người kèm thì dễ đạt, tự ôn thì phần lớn trượt', () => {
    const [test, , rough] = july.life.retake!.entries;
    expect(passOdds(july, test!, 'phu_dao')).toBeGreaterThan(0.85); expect(passOdds(july, test!, 'kem')).toBeGreaterThan(0.6); expect(passOdds(july, test!, 'tu_on')).toBeLessThan(0.35);
    expect(passOdds(july, rough!, 'cung_doan')).toBeGreaterThan(0.7); expect(passOdds(july, rough!, 'o_nha')).toBeLessThan(0.5);
  });
  it('01/07 hỏi lần lượt hai chuyện, chọn xong thì trừ tiền và không hỏi lại', () => {
    const asked = askSummer(july); expect(asked.eventQueue.map((e) => e.eventId)).toEqual(['tl_thi_lai_he', 'tl_ren_luyen_he']);
    const event = getEvent('tl_thi_lai_he'), text = [event.title, event.description, ...event.choices.map((c) => c.label)].map((t) => fillEventText(asked, asked.eventQueue[0]!, t)).join(' ');
    expect(text).not.toMatch(/[{}]/); expect(text).toContain('6,4 triệu');
    const done = choose(choose(asked, 'phu_dao'), 'cung_doan');
    expect(asked.fund - done.fund).toBe(6_400_000 + 400_000); expect(done.life.retake!.entries.map((e) => e.help)).toEqual(['phu_dao', 'phu_dao', 'cung_doan']);
    expect(askSummer(done).eventQueue).toHaveLength(0); expect(assignHelp(done, [ids.retest], 'kem').ok).toBe(false);
    expect(assignHelp({ ...july, date: '2027-07-26' }, [ids.retest], 'kem').ok).toBe(false);
  });
  it('28/07 chốt: đạt thì lên lớp, không đạt thì ở lại; bỏ mặc cũng có kết quả', () => {
    const run = (help: 'phu_dao' | null) => Array.from({ length: 60 }, (_, i) => { const from: SchoolState = { ...july, date: '2027-07-28', seed: i, life: { ...july.life, retake: { ...july.life.retake!, entries: july.life.retake!.entries.map((e) => ({ ...e, help: e.kind === 'thi_lai' ? help : null })) } } }; return settleRetake(from, newRng(from, 774)).state; });
    const rate = (list: SchoolState[]) => list.filter((s) => s.life.retake!.entries[0]!.passed).length / list.length;
    expect(rate(run('phu_dao'))).toBeGreaterThan(0.8); expect(rate(run(null))).toBeLessThan(0.45);
    const fail = run(null).find((s) => !s.life.retake!.entries[0]!.passed)!, r = recordOf(fail, ids.retest);
    expect(heldBack(r)).toBe(true); expect(verdictLine(r)).toContain('Ở lại lớp năm học 2026–2027'); expect(settleRetake(fail, newRng(fail, 1)).feed).toHaveLength(0);
    const ok = run('phu_dao').find((s) => s.life.retake!.entries[0]!.passed)!; expect(heldBack(recordOf(ok, ids.retest))).toBe(false); expect(verdictLine(recordOf(ok, ids.retest))).toContain('được lên lớp');
  });
});

describe('ở lại lớp', () => {
  const gone = graduateSeniors({ ...closed.state, date: '2027-06-12', eventQueue: [] }, newRng(base, 13));
  const settled = (() => { const s: SchoolState = { ...choose(gone.state, 've_tu_on'), date: '2027-07-28', eventQueue: [] }; return settleRetake(s, newRng(s, 774)).state; })();
  const younger = (() => { const pool = bigSchool(16, 8).students.slice(0, 14).map((s, i): Student => ({ ...s, id: `moi-${i}`, classId: null, friends: [], records: [], cohort: 2027 })); return pool; })();
  const autumn = (from: SchoolState): SchoolState => startNewYear({ ...from, date: '2027-09-01', eventQueue: [], admission: { year: 2027, seed: 1, status: 'done', cutoff: null, accepted: younger } as SchoolState['admission'] }, newRng(from, 1)).state;
  it('vào lớp cùng khóa đàn em, đúng khối cũ, bắt đầu với thiện cảm thấp', () => {
    const s = autumn(settled), kid = s.students.find((x) => x.id === ids.poor)!, eleven = s.students.find((x) => x.id === ids.both)!, mate = s.students.find((x) => x.id === tens[6]!.id)!;
    expect(kid.classId).toMatch(/^10A/); expect(eleven.classId).toMatch(/^11A/); expect(mate.classId).toMatch(/^11A/);
    expect(s.students.filter((x) => x.classId === kid.classId).some((x) => x.id.startsWith('moi-'))).toBe(true);
    expect(kid.fondness).toBeLessThan(25); expect(kid.cohort).toBe(tens[3]!.cohort + 1); expect(repeating(kid)).toBe(true); expect(repeating(mate)).toBe(false); expect(kid.drive?.value).toBe(-1);
    expect(kid.records.at(-1)!.grade).toBe(10); expect(s.seating[kid.classId!]!.includes(kid.id)).toBe(true); expect(s.life.retake).toBeNull();
    expect(s.scheduledEvents.some((e) => e.eventId === 'tl_mac_cam')).toBe(true);
    expect(s.happiness).toBeLessThan(settled.happiness);
  });
  it('khối 10 mới chừa chỗ cho em ở lại', () => {
    const none: SchoolState = { ...settled, students: settled.students.map((s) => ({ ...s, records: [] })) }; expect(admissionCapacity(settled).classes).toBe(admissionCapacity(none).classes);
    if (admissionCapacity(none).classes > 0) expect(admissionCapacity(none).seats - admissionCapacity(settled).seats).toBe(settled.students.filter((s) => s.classId?.startsWith('10') && heldBack(lastRecord(s))).length);
  });
  it('khối 12 chưa tốt nghiệp: học lại cùng khóa dưới hoặc về ôn thi tự do', () => {
    const s = gone.state; expect(s.eventQueue.at(-1)?.eventId).toBe('tl_khoi_12'); expect(s.alumni.some((a) => a.studentId === ids.barred)).toBe(false); expect(s.life.staying.find((e) => e.id === ids.barred)?.why).toBe('khong_du');
    expect(gone.feed[0]?.text).toContain('không đủ điều kiện dự thi');
    const kept = choose(s, 'nhan_hoc_lai'), back = autumn(kept).students.find((x) => x.id === ids.barred)!;
    expect(back.classId).toMatch(/^12A/); expect(back.records.at(-1)!.again).toBe(true); expect(repeating(back)).toBe(true);
    const left = choose(s, 've_tu_on'), a = left.alumni.find((x) => x.studentId === ids.barred)!;
    expect(a.passed).toBe(false); expect(a.pending).toBeUndefined(); expect(a.career).toBe('Về ôn thi tự do'); expect(left.students.some((x) => x.id === ids.barred)).toBe(false); expect(left.life.staying).toHaveLength(0);
  });
  it('hai năm liền ở lại thì nộp đơn xin thôi học; nhận đơn là mất Uy tín', () => {
    const twice = set(settled, { [ids.poor]: (s) => ({ ...s, records: [{ ...s.records[0]!, year: 2025 }, ...s.records] }) }), s = autumn(twice);
    expect(heldYears(s.students.find((x) => x.id === ids.poor)!)).toBe(2); expect(s.scheduledEvents.find((e) => e.studentIds.includes(ids.poor))?.eventId).toBe('tl_xin_thoi_hoc');
    const asked = enqueueEvent({ ...s, reputation: 50, wordOfMouth: 40, eventQueue: [] }, { eventId: 'tl_xin_thoi_hoc', studentIds: [ids.poor], teacherIds: [] }), left = choose(asked, 'nhan_don');
    expect(left.students.some((x) => x.id === ids.poor)).toBe(false); expect(left.reputation).toBeLessThan(50); expect(left.wordOfMouth).toBeLessThan(40);
  });
  it('mặc cảm: Phòng Tham vấn chỉ hiện khi trường có phòng', () => {
    const active = { eventId: 'tl_mac_cam', studentIds: [ids.poor], teacherIds: [] }, event = getEvent('tl_mac_cam'), bare = { ...settled, rooms: settled.rooms.filter((r) => r.type !== 'phong_tam_ly') }, s = enqueueEvent({ ...bare, eventQueue: [] }, active);
    expect(choicesOf(bare, event, active).some((c) => c.id === 'tham_van')).toBe(false); expect(choicesOf({ ...bare, rooms: [...bare.rooms, { ...bare.rooms[0]!, id: 'tl', type: 'phong_tam_ly' }] }, event, active)).toHaveLength(4);
    const better = choose(s, 'ban_tot').students.find((x) => x.id === ids.poor)!; expect(better.drive?.value).toBe(1);
  });
  it('học lại mà vươn lên thì có bài truyền cảm hứng và thêm Uy tín', () => {
    const start = set({ ...all(base), reputation: 40, confessions: [] }, { [tens[5]!.id]: (s) => ({ ...s, records: [{ ...recordOf(closed.state, ids.poor), year: 2025 }] }) }), end = closeAcademicYear(start, newRng(start, 12)).state;
    expect(end.reputation).toBeGreaterThan(40); expect(end.confessions[0]?.text.length).toBeGreaterThan(40);
  });
  it('nhiều em ở lại thì điểm xếp hạng tụt', () => {
    const own = ownYear(closed.state, 2027)!; expect(own.held).toBeGreaterThan(5); expect(rankScore(own)).toBeLessThan(rankScore({ ...own, held: 0 }));
  });
});

describe('nâng điểm vớt và quãng sa sút', () => {
  const near = set({ ...all(base), date: '2027-05-27' }, { [ids.retest]: (s) => graded(s, 4.8), [ids.poor]: (s) => graded(s, 3) });
  it('chỉ hỏi khi có em mấp mé; nâng thì lên lớp nhưng hổng kiến thức', () => {
    expect(askMarks({ ...all(base), date: '2027-05-27' }).eventQueue).toHaveLength(0);
    const asked = askMarks(near); expect(asked.eventQueue[0]?.eventId).toBe('tl_vot_diem'); expect(asked.eventQueue[0]?.vars?.so).toBe('1');
    const up = choose(asked, 'nang_vot'), s = up.students.find((x) => x.id === ids.retest)!, was = near.students.find((x) => x.id === ids.retest)!;
    expect(s.lifted).toBe(1); expect(s.mastery[0]!).toBeLessThan(was.mastery[0]!); expect(up.life.lifts).toEqual([{ year: 2027, count: 1 }]);
    expect(judge(subjectResults(s.books).map((r) => r.year ?? 0), 'tot', 0, 10).verdict).toBe('len_lop');
    const honest = choose(asked, 'thuc_chat').students.find((x) => x.id === ids.retest)!; expect(honest.lifted).toBeUndefined();
  });
  it('năm nào cũng nâng thì càng dễ bị phản ánh', () => {
    const again: SchoolState = { ...near, life: { ...near.life, lifts: [{ year: 2026, count: 2 }, { year: 2025, count: 1 }] } }; expect(leakOdds(again, 1)).toBeGreaterThan(leakOdds(near, 1) + 0.3);
  });
  it('em sa sút làm bài kém hẳn, được trò chuyện thì gượng dậy sớm hơn', () => {
    const one = near.students[0]!, low = { ...near, students: near.students.map((s) => (s.id === one.id ? { ...s, slump: { kind: 'bo_buoi' as const, from: '2026-10-01', left: 90, depth: 2 } } : s)) };
    const days = Array.from({ length: 60 }, (_, i) => ({ ...low, date: `2026-1${i % 3}-${String((i % 28) + 1).padStart(2, '0')}` })); expect(days.filter((d) => isAbsent(d, d.students[0]!)).length).toBeGreaterThan(12);
    expect(encourageStudent(low, one.id).state.students[0]!.slump!.left).toBeLessThan(90);
    let s: SchoolState = { ...low, date: '2026-10-05' }; for (let i = 0; i < 95 && s.students[0]!.slump; i++) s = settleSlumps(s, newRng({ ...s, seed: i }, 776)).state; expect(s.students[0]!.slump).toBeUndefined();
  });
  it('mỗi lựa chọn đều nói rõ hệ quả, không lộ mã', () => {
    for (const e of RETAKE_EVENTS) for (const c of e.choices) { const shown = describeEffects(c.effects); expect(shown.length, `${e.id}/${c.id}`).toBeGreaterThan(0); expect(shown.map((x) => x.text).join()).not.toMatch(/[a-z]_[a-z]/); }
  });
  it('bản lưu cũ và bản lưu đang dở giữa hè đều mở được', () => {
    const back = parseSave(serialize(closed.state)); if (!back.ok) throw new Error(back.errors.join()); expect(back.data.school.life.retake).toEqual(closed.state.life.retake);
    const raw = JSON.parse(serialize(closed.state)); delete raw.school.life; const old = parseSave(JSON.stringify(raw)); if (!old.ok) throw new Error(old.errors.join()); expect(old.data.school.life.staying).toEqual([]);
  });
  it('chơi trọn hai năm không kẹt, ngày nào cũng trôi', () => {
    const start = { ...bigSchool(10, 10), date: '2031-04-01' }, weak: SchoolState = { ...start, students: start.students.map((s, i) => (i % 3 === 0 ? { ...s, mastery: s.mastery.map(() => 3.6) } : s)) };
    const s = playUntil(weak, '2032-09-10'); expect(s.date).toBe('2032-09-10'); expect(s.alumni.length).toBeGreaterThan(10); expect(s.students.every((x) => x.classId !== null)).toBe(true); expect(GAME_CONFIG.retake.absences).toBe(45);
  }, 40_000);
});
