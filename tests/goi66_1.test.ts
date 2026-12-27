import { describe, expect, it } from 'vitest';
import { CONFESSION_TEMPLATES } from '../src/data/confessions';
import { DAILY_COMMENTS } from '../src/data/dailyComments';
import { DAILY_EVENTS, DAILY_FOLLOW_UPS, DAILY_WAIT } from '../src/data/dailyEvents';
import { QUICK_EVENTS } from '../src/data/dailyQuick';
import { DAILY_POSTS } from '../src/data/confessionsDaily';
import { scoredIndex } from '../src/data/subjects';
import { castDaily, sceneOf } from '../src/engine/dailyCast';
import { askedThisMonth, dailyMoment, rollAsked, rollQuick, stageDaily } from '../src/engine/dailyLife';
import { bellsOf } from '../src/engine/bells';
import { describeEffects, fillEventText, getEvent, isEligible, resolveEvent } from '../src/engine/eventsEngine';
import { gateLoad } from '../src/engine/gates';
import { choicesOf } from '../src/engine/lifeActs';
import { upgradeLife } from '../src/engine/lifeState';
import { runPeriod } from '../src/engine/learning';
import { addRipple, rippleOf, settleRipples } from '../src/engine/ripples';
import { newRng } from '../src/engine/rng';
import { parseSave, serialize } from '../src/engine/storage';
import { calendarOf, commonTestOn } from '../src/engine/timetable';
import { isRaining, weatherOn } from '../src/engine/weather';
import { placeInfo } from '../src/engine/place';
import { ensureWishes } from '../src/engine/wishes';
import type { EventEffect, SchoolState, Student } from '../src/types';
import { addDays } from '../src/utils/date';
import { bigSchool, makeSchool, playUntil } from './helpers';

const flat = (list: readonly EventEffect[]): EventEffect[] => list.flatMap((e) => (e.kind === 'luck' ? [e, ...e.good, ...e.bad] : [e]));
const on = (s: SchoolState, date: string, minute = 600): SchoolState => ({ ...s, date, minuteOfDay: minute });
/** Ngày học có mưa nặng hạt vào đúng phút cần thử. */
function rainyDay(s: SchoolState, from: string, minute: number, test: (d: string) => boolean = () => true): string {
  for (let d = from, i = 0; i < 400; i++, d = addDays(d, 1)) { const w = weatherOn(s.seed, placeInfo(s.place).region, d), day = new Date(d).getUTCDay(); if (day >= 1 && day <= 5 && isRaining(w, minute) && test(d)) return d; }
  throw new Error('không có ngày mưa');
}
/** Trường có đủ mọi bối cảnh: cũ, trẻ, lớn tuổi, đôi bạn, phòng ốc, câu lạc bộ... */
function richSchool(): SchoolState {
  const base = bigSchool(16, 20), byClass = (id: string) => base.students.filter((s) => s.classId === id);
  const tie = (a: Student, b: Student, affinity: number) => [[a.id, b.id, affinity], [b.id, a.id, affinity]] as const;
  const [a1, a2, a3, a4] = byClass('11A1') as [Student, Student, Student, Student], ties = [...tie(a1, a2, 95), ...tie(a3, a4, 70)], year = 2026;
  const students = base.students.map((s, i): Student => {
    const own = ties.filter(([id]) => id === s.id);
    const next: Student = { ...s, conduct: 60 + (i * 7) % 38, friends: [...s.friends.filter((f) => !own.some(([, to]) => to === f.studentId)), ...own.map(([, studentId, affinity]) => ({ studentId, affinity }))], fondness: 66 };
    if (s.id === a1.id || s.id === a2.id) return { ...next, conduct: 88 };
    if (i === 5) return { ...next, family: { ...next.family, backgroundId: 'vuot_kho' }, mastery: next.mastery.map(() => 5), traits: ['cu_dem', 'tram_lang'] };
    if (i === 6) return { ...next, drive: { value: 1, until: '2027-12-30' }, conduct: 90, mastery: next.mastery.map(() => 8.6) };
    return next;
  });
  const teachers = base.teachers.map((t, i) => (i === 0 ? { ...t, birthDate: `${year - 25}-05-05`, stats: { ...t.stats, kyLuat: 50 } } : i === 1 ? { ...t, birthDate: `${year - 55}-05-05` } : i === 2 ? { ...t, birthDate: `${year - 30}-05-05`, stats: { ...t.stats, truyenCamHung: 80 } } : t));
  const extra = (['can_tin', 'thu_vien', 'lab_tin', 'phong_phat_thanh'] as const).map((type, i) => ({ id: `phong-9${i}`, type, level: 3 as const, slot: `t9-${i + 1}`, classId: null }));
  const classic = base.rooms.map((r) => (r.classId === '10A1' ? { ...r, level: 3 as const } : r));
  return { ...base, students, teachers, rooms: [...classic, ...extra] as SchoolState['rooms'], romances: [{ a: a1.id, b: a2.id, stage: 3, since: '2026-10-01' }], officers: { '11A1': { lop_truong: a3.id } } };
}

describe('Kho 66 chuyện đời thường', () => {
  it('đủ 39 chuyện cần chọn và 27 chuyện nhanh, đánh số từ 1 tới 66', () => {
    expect(DAILY_EVENTS).toHaveLength(39); expect(QUICK_EVENTS).toHaveLength(27);
    expect([...DAILY_EVENTS, ...QUICK_EVENTS].map((e) => e.no).sort((a, b) => (a ?? 0) - (b ?? 0))).toEqual(Array.from({ length: 66 }, (_, i) => i + 1));
    for (const e of DAILY_EVENTS) { expect(e.choices.length).toBeGreaterThanOrEqual(2); expect(e.choices.length).toBeLessThanOrEqual(3); expect(e.trigger.cooldownDays).toBeGreaterThanOrEqual(150); expect(e.moments?.length).toBeGreaterThan(0); }
    expect(DAILY_WAIT).toBeGreaterThanOrEqual(150);
  });
  it('mọi bài đăng được nhắc tới đều có thật, có bình luận riêng; mọi hệ quả đều có chữ', () => {
    const known = new Set(CONFESSION_TEMPLATES.map((t) => t.id)), used = new Set<string>();
    for (const e of [...DAILY_EVENTS, ...DAILY_FOLLOW_UPS]) for (const c of e.choices) { for (const x of flat(c.effects)) if (x.kind === 'post') used.add(x.template); expect(describeEffects(flat(c.effects)).every((d) => d.text.length > 2)).toBe(true); expect(describeEffects(c.effects).length).toBeGreaterThan(0); }
    for (const q of QUICK_EVENTS) for (const v of Object.values(q.variants)) if (v.post) used.add(v.post);
    for (const id of used) expect(known.has(id), id).toBe(true);
    for (const p of DAILY_POSTS) { expect(used.has(p.id), p.id).toBe(true); expect(DAILY_COMMENTS[p.id]?.length ?? 0, p.id).toBeGreaterThanOrEqual(4); }
  });
  it('chuyện nào cũng có lúc hợp cảnh, chữ điền đủ, và mọi lựa chọn đều chạy được', () => {
    const rich = richSchool(), noon = bellsOf(rich).noon + 16, exam = calendarOf('2026-12-20').find((e) => e.kind === 'thi' && e.schoolOpen && !e.id.startsWith('giua_ky'))!, mid = calendarOf('2026-10-20').find((e) => e.id.startsWith('giua_ky'))!;
    const test = [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(mid.start, i)).find((d) => commonTestOn(rich, d)?.subjects.includes('van'))!;
    const marked = (s: SchoolState): SchoolState => ({ ...s, students: s.students.map((x, i) => ({ ...x, books: x.books.map((b) => ({ ...b, marks: b.marks.map(() => [5 + (i % 5), null, 5 + (i % 5), null]) })) as unknown as Student['books'] })) });
    const wet = on(rich, rainyDay(rich, '2026-09-08', noon), noon), wishes = ensureWishes({ ...rich, date: '2027-05-12', students: rich.students.map((s) => ({ ...s, mastery: s.mastery.map(() => 4.5) })) });
    const ill = { ...rich, students: rich.students.map((s, i) => (i === 3 ? { ...s, restUntil: '2026-11-20' } : s)) }, night = rich.students.filter((_, i) => i < 8).map((s) => s.id);
    const scenes: SchoolState[] = [on(rich, '2026-11-12'), on(rich, '2026-11-16', 470), wet, on(rich, exam.start), on(marked(rich), addDays(mid.start, -6)), on(rich, test), wishes, on(ill, '2026-11-12'), on(marked(rich), '2026-11-12'),
      { ...on(marked(rich), '2026-11-12'), nightClasses: [{ id: 'n', subject: 'toan', grade: 10, days: 'le', paid: true, teacherId: rich.teachers[0]!.id, roomId: 'phong-20', students: night, sessions: 20 } as unknown as SchoolState['nightClasses'][number]], students: marked(rich).students.map((s) => ({ ...s, entryAverage: 7 })) },
      { ...on(rich, '2026-11-12'), alumni: [{ studentId: 'x', fullName: 'Lê Thị Cũ', graduationYear: 2024 } as unknown as SchoolState['alumni'][number]] }, { ...on(rich, '2026-11-12'), rooms: rich.rooms.filter((r) => r.type !== 'nha_the_chat') }];
    const missing: number[] = [];
    for (const e of [...DAILY_EVENTS, ...QUICK_EVENTS]) {
      const no = e.no!; let found = false;
      for (const scene of scenes) for (const salt of [1, 2, 3, 4, 5, 6]) {
        const hit = castDaily(sceneOf(scene, newRng(scene, salt)), no, e.id);
        if (!hit) continue;
        found = true;
        if ('choices' in e) {
          const asked: SchoolState = { ...scene, eventQueue: [hit.active] };
          expect(`${fillEventText(asked, hit.active, e.title)} ${fillEventText(asked, hit.active, e.description)}`, e.id).not.toMatch(/\{\w+\}/);
          for (const c of choicesOf(asked, e, hit.active)) { const done = resolveEvent(asked, c, newRng(asked, salt)); expect(done.ok).toBe(true); expect(done.message, e.id).not.toMatch(/\{\w+\}/); expect(Number.isFinite(done.state.fund + done.state.happiness + done.state.reputation)).toBe(true); expect(done.state.eventLog[0]?.kind).toBe('ben_le'); }
        } else {
          const done = stageDaily(scene, no, salt);
          expect(done, e.id).not.toBeNull(); expect(done!.eventLog[0]?.outcome, e.id).not.toMatch(/\{\w+\}/); expect(done!.eventLog[0]?.kind).toBe('nhanh'); expect(done!.eventQueue).toEqual(scene.eventQueue);
        }
      }
      if (!found) missing.push(no);
    }
    expect(missing).toEqual([]);
  }, 60_000);
  it('chuyện gắn với khu cấp cao chỉ xảy ra khi đã có khu ấy', () => {
    const s = on(makeSchool(), '2026-11-12'), cast = (state: SchoolState, no: number) => [1, 2, 3, 4, 5].some((salt) => castDaily(sceneOf(state, newRng(state, salt)), no, 'x') !== null);
    for (const no of [4, 33, 36, 54, 62, 63]) expect(cast(s, no), String(no)).toBe(false);
    expect(isEligible(s, getEvent('n11_may_chieu'))).toBe(false);
    const leave = getEvent('n64_chuyen_cong_tac'), hit = castDaily(sceneOf(s, newRng(s, 1)), 64, leave.id)!;
    expect(choicesOf(s, leave, hit.active).map((c) => c.id)).toEqual(['chia_tay']);
    const poor = getEvent('n51_lam_them');
    expect(choicesOf(s, poor, { eventId: poor.id, studentIds: [s.students[0]!.id], teacherIds: [] }).map((c) => c.id)).toEqual(['hoc_bong', 'phu_dao']);
    const rich = { ...s, level: 14, alumniFund: { balance: 9_000_000, log: [] } }, asked = { ...rich, eventQueue: [{ eventId: poor.id, studentIds: [s.students[0]!.id], teacherIds: [] }] };
    expect(choicesOf(rich, poor, asked.eventQueue[0]!)).toHaveLength(3);
    const paid = resolveEvent(asked, poor.choices[1]!, newRng(asked, 1)).state;
    expect(paid.alumniFund.balance).toBe(4_000_000); expect(paid.fund).toBe(rich.fund); expect(paid.students[0]!.monthlyTuition).toBeLessThan(s.students[0]!.monthlyTuition);
  });
});

describe('Nhịp xảy ra', () => {
  it('chơi trọn một năm học: tối đa hai chuyện cần chọn mỗi tháng, không chuyện nào lặp trong một học kỳ', () => {
    let s = bigSchool(16, 12); const seen: { id: string; date: string; kind: string }[] = []; let last = 0;
    for (let d = '2026-09-10'; d < '2027-05-31'; d = addDays(d, 5)) { s = playUntil(s, d, 240); s.eventLog.slice(0, 40).filter((e) => /^n\d\d/.test(e.eventId) && !seen.some((x) => x.id === e.eventId && x.date === e.date)).forEach((e) => seen.push({ id: e.eventId, date: e.date, kind: e.kind })); last = askedThisMonth(s); expect(last).toBeLessThanOrEqual(2); }
    const months = new Map<string, number>();
    for (const e of seen) if (e.kind === 'ben_le') months.set(e.date.slice(0, 7), (months.get(e.date.slice(0, 7)) ?? 0) + 1);
    expect(Math.max(...months.values())).toBeLessThanOrEqual(2);
    const quick = seen.filter((e) => e.kind === 'nhanh'); expect(quick.length).toBeGreaterThan(15); expect(quick.length).toBeLessThan(60);
    for (const e of seen) for (const f of seen) if (e !== f && e.id === f.id) expect(Math.abs(Date.parse(e.date) - Date.parse(f.date)) / 86_400_000).toBeGreaterThanOrEqual(150);
  }, 60_000);
  it('cùng một ngày tua chậm hay tua nhanh thì chuyện xảy ra như nhau; đang chờ quyết định thì không chồng thêm', () => {
    const s = on(richSchool(), '2026-11-12');
    expect(rollQuick(s, 'choi')?.state.eventLog[0]).toEqual(rollQuick(s, 'choi')?.state.eventLog[0]);
    const asked = rollAsked(s, 'choi')!; expect(asked.eventQueue).toHaveLength(1);
    for (let i = 0; i < 30; i++) expect(dailyMoment({ ...asked, seed: i }, 'choi').state.eventQueue).toHaveLength(1);
  });
});

describe('Hệ quả thật', () => {
  const base = on(richSchool(), '2026-11-12', 500);
  const run = (id: string, choice: number, active: Partial<SchoolState['eventQueue'][number]>, s = base, salt = 1) => { const asked = { ...s, eventQueue: [{ eventId: id, studentIds: [], teacherIds: [], ...active }] }; return resolveEvent(asked, getEvent(id).choices[choice]!, newRng(asked, salt)); };
  it('đèn nhấp nháy làm lớp học vào kém tới khi sửa, rồi tự nhắc lại', () => {
    const late = run('n08_den_nhay', 1, { classId: '10A1' }).state;
    expect(rippleOf(late, 'hoc_vao', '10A1')).toBe(-8); expect(rippleOf(late, 'hoc_vao', '10A2')).toBe(0);
    expect(late.scheduledEvents.at(-1)).toMatchObject({ eventId: 'n08_den_van_nhay', classId: '10A1' });
    const sum = (s: SchoolState) => [0, 1, 2, 3].reduce((x, p) => runPeriod(x, p, 1).state, s).students.filter((x) => x.classId === '10A1').reduce((n, x) => n + x.mastery.reduce((p, q) => p + q, 0), 0);
    expect(sum(late)).toBeLessThan(sum(base));
    expect(rippleOf(run('n08_den_van_nhay', 0, { classId: '10A1' }, late).state, 'hoc_vao', '10A1')).toBe(0);
  });
  it('phân luồng thì cổng thông hơn; hết hạn thì trở lại như cũ', () => {
    const before = gateLoad(base).pressure, after = run('n66_do_xe', 0, { classId: '10A1' }).state;
    expect(gateLoad(after).pressure).toBeLessThan(before);
    expect(settleRipples({ ...after, date: addDays(base.date, 120) }).life.ripples).toHaveLength(0);
  });
  it('kiểm tra bất ngờ ghi điểm thật vào sổ; ăn vụng thì vào Sổ đầu bài khi trường đang cấm', () => {
    const done = stageDaily(base, 18)!, log = done.eventLog[0]!; expect(log.eventId).toBe('n18_danh_up');
    expect(done.students.some((s, i) => s.books[0].marks.some((row, j) => row[1] !== null && base.students[i]!.books[0].marks[j]![1] === null))).toBe(true);
    const book = runPeriod(on(base, '2026-11-12', 480), 0, 1).state, strict = { ...book, policies: { ...book.policies, an_vat: 'cam' as const } }, named = stageDaily(strict, 53)!;
    const count = (s: SchoolState) => Object.values(s.classBooks).flatMap((w) => w?.[0]?.lines.flatMap((l) => l.ten ?? []) ?? []).filter(([, what]) => what === 'an_vat').length;
    expect(count(named)).toBe(count(strict) + 1);
  });
  it('phát hiện năng khiếu nâng một bậc Tiềm năng; học sinh chuyển trường thì không còn tên ở đâu', () => {
    const gem = [1, 2, 3, 4, 5, 6, 7, 8].map((salt) => stageDaily(base, 19, salt)).find((x) => x !== null)!;
    expect(gem.students.filter((s, i) => s.potential.tier === base.students[i]!.potential.tier + 1)).toHaveLength(1);
    const lead = base.students.find((s) => s.id === base.officers['11A1']!.lop_truong)!, gone = run('n64_chuyen_cong_tac', 1, { studentIds: [lead.id] }).state;
    expect(gone.students).toHaveLength(base.students.length - 1); expect(JSON.stringify([gone.officers, gone.seating, gone.romances, gone.duty])).not.toContain(`"${lead.id}"`);
    expect(gone.students.some((s) => s.friends.some((f) => f.studentId === lead.id))).toBe(false);
  });
  it('lệch tủ kéo điểm 45 phút môn ấy xuống', () => {
    const i = scoredIndex('van'), full = { ...base, students: base.students.map((s) => ({ ...s, books: [{ ...s.books[0], marks: s.books[0].marks.map((r, j) => (j === i ? [r[0], r[1], 7, r[3]] : r)) }, s.books[1]] as Student['books'] })) };
    const day = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => addDays(calendarOf('2026-10-20').find((e) => e.id.startsWith('giua_ky'))!.start, n)).find((d) => commonTestOn(full, d)?.subjects.includes('van'))!;
    const done = stageDaily({ ...full, date: day }, 43)!;
    expect(done.students.filter((s) => (s.books[0].marks[i]![2] ?? 0) < 7).length).toBeGreaterThan(full.students.length * 0.2);
  });
});

describe('Bản lưu cũ', () => {
  it('chưa có đời sống học đường thì tự thêm; phần hỏng thì bỏ riêng', () => {
    const s = makeSchool(), { life, ...old } = s; expect(life.ripples).toEqual([]);
    const text = serialize(old as SchoolState), back = parseSave(text); expect(back.ok && back.data.school.life).toMatchObject({ ripples: [] });
    expect(upgradeLife({ ripples: [{ id: 'hoc_vao', from: 'n08', until: '2026-12-01', power: -8 }, { id: 3 }, null] }).ripples).toHaveLength(1);
    const kept = parseSave(serialize(addRipple(s, { id: 'quay', from: 'x', power: 5, days: 9 }))); expect(kept.ok && kept.data.school.life.ripples).toHaveLength(1);
  });
});
