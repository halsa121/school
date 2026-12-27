import { describe, expect, it } from 'vitest';
import { GAME_CONFIG } from '../src/config/gameConfig';
import { MATERNITY_EVENTS } from '../src/data/maternityEvents';
import { MATERNITY_COMMENTS, MATERNITY_POSTS } from '../src/data/confessionsMaternity';
import { careerDue, monthlyPay, staminaCap } from '../src/engine/careers';
import { teachersPay } from '../src/engine/economy';
import { describeEffects, fillEventText, getEvent, resolveEvent } from '../src/engine/eventsEngine';
import { choicesOf } from '../src/engine/lifeActs';
import { actingChoices, announce, chooseCover, dutiesOf, rollEnd, sendGift, setActing, setLight, settleMaternity, strainOf, tireMaternity, watchMaternity } from '../src/engine/maternity';
import { coverOf, maternityLabel, onLeave } from '../src/engine/maternityCore';
import { nightTeachers } from '../src/engine/night';
import { postHolder } from '../src/engine/posts';
import { newRng } from '../src/engine/rng';
import { repairTimetables, weeklyPeriods } from '../src/engine/scheduler';
import { advisorOf } from '../src/engine/societyCore';
import { appointPost, dismissTeacher, ensureHomerooms, settleCareers } from '../src/engine/staff';
import { parseSave, serialize } from '../src/engine/storage';
import type { Maternity, SchoolState, Teacher } from '../src/types';
import { addDays } from '../src/utils/date';
import { bigSchool, playUntil } from './helpers';

const M = GAME_CONFIG.maternity;
const raw: SchoolState = { ...bigSchool(14, 10), date: '2026-10-05', eventQueue: [], fund: 900_000_000 };
raw.counters.schoolDays = 300;
const groups = raw.teachers.map((t) => t.subjectGroup), group = groups.find((g) => groups.filter((x) => x === g).length >= 3)!;
const HER = raw.teachers.filter((t) => t.subjectGroup === group)[0]!.id;
/** Một cô cơ hữu 30 tuổi, chủ nhiệm một lớp, tổ trưởng, cố vấn một câu lạc bộ. */
const base: SchoolState = (() => {
  const calm = ensureHomerooms({ ...raw, teachers: raw.teachers.map((t): Teacher => ({ ...t, contract: { kind: 'co_huu', until: null }, leaving: null, ...(t.id === HER ? { gender: 'nu', birthDate: '1996-03-01', homeroomClass: t.homeroomClass ?? '10A1' } : { homeroomClass: t.homeroomClass === '10A1' ? null : t.homeroomClass }), stats: { ...t.stats, haiLong: 60, doBen: 80 } })) });
  const club = { since: '2026-09-05', advisorId: HER, leaderId: null, members: calm.students.slice(0, 12).map((s) => s.id), budget: 'vua', paused: [], steadySince: '2026-09-05', sessions: 0 } as unknown as NonNullable<SchoolState['societies']['the_thao']>;
  const post = (['to_toan', 'to_van', 'to_khtn', 'to_khxh'] as const).map((id) => appointPost(calm, id as never, HER)).find((r) => r.ok);
  return repairTimetables({ ...(post?.state ?? calm), societies: { ...calm.societies, the_thao: club } });
})();
const her = (s: SchoolState): Teacher => s.teachers.find((t) => t.id === HER)!;
const patch = (s: SchoolState, change: Partial<Maternity>): SchoolState => ({ ...s, teachers: s.teachers.map((t) => (t.id === HER && t.maternity ? { ...t, maternity: { ...t.maternity, ...change } } : t)) });
const choose = (state: SchoolState, id: string): SchoolState => { const active = state.eventQueue[0]!; return resolveEvent(state, getEvent(active.eventId).choices.find((c) => c.id === id)!, newRng(state, 3)).state; };
const told = announce(base, HER, 45);
const off = settleMaternity({ ...told, date: her(told).maternity!.from, eventQueue: [] }).state;
const hired = choose(off, 'thue'), shared = choose(off, 'to');
const dutyRoles = dutiesOf(base, her(base)).map((d) => d.role);

describe('báo trước và thăm hỏi', () => {
  it('chỉ cô giáo 24–40 tuổi, báo trước 30–60 ngày, mỗi tổ một người', () => {
    let found = 0;
    for (let i = 0; i < 4000; i++) {
      const s = watchMaternity({ ...base, seed: i }, newRng({ ...base, seed: i }, 777)), who = s.teachers.find((t) => t.maternity);
      if (!who) continue;
      found++;
      const age = 2026 - Number(who.birthDate.slice(0, 4)); expect(who.gender).toBe('nu'); expect(age).toBeGreaterThanOrEqual(24); expect(age).toBeLessThanOrEqual(40);
      expect(who.maternity!.from >= addDays(base.date, 30) && who.maternity!.from <= addDays(base.date, 60)).toBe(true);
    }
    expect(found).toBeGreaterThan(0); expect(found).toBeLessThan(60);
    expect(Array.from({ length: 3000 }, (_, i) => watchMaternity({ ...told, seed: i }, newRng({ ...told, seed: i }, 777)).teachers.filter((t) => t.maternity).length).every((n) => n <= Math.max(1, Math.floor(told.teachers.length / M.perStaff)))).toBe(true);
  });
  it('nhãn ghi ngày dự kiến, quà làm cô và cả đội ngũ vui, có bài chúc mừng', () => {
    expect(maternityLabel(her(told), told.date)).toBe('Sắp nghỉ thai sản — dự kiến 19/11/2026');
    const text = getEvent('ts_bao_truoc'), shown = [text.title, text.description, ...text.choices.map((c) => c.label)].map((t) => fillEventText(told, told.eventQueue[0]!, t)).join(' '); expect(shown).not.toMatch(/[{}]/); expect(shown).toContain('19/11/2026');
    const s = choose(told, 'qua'), mate = s.teachers.find((t) => t.id !== HER)!; expect(told.fund - s.fund).toBe(M.gift.cost); expect(her(s).stats.haiLong - her(told).stats.haiLong).toBe(M.gift.own); expect(mate.stats.haiLong).toBeGreaterThan(told.teachers.find((t) => t.id === mate.id)!.stats.haiLong);
    expect(s.happiness).toBeGreaterThan(told.happiness); expect(s.confessions.length).toBeGreaterThan(told.confessions.length); expect(sendGift(s, HER).ok).toBe(false);
  });
});

describe('sáu tháng nghỉ', () => {
  it('giữ chỗ trong biên chế, không tính lương, việc kiêm nhiệm có người tạm quyền', () => {
    const t = her(off); expect(onLeave(t)).toBe(true); expect(t.contract.kind).toBe('co_huu'); expect(monthlyPay(t, 11, 0)).toBe(0); expect(dismissTeacher(off, HER).ok).toBe(false); expect(maternityLabel(t, off.date)).toBe('Đang nghỉ thai sản (còn 6 tháng)');
    expect(dutyRoles).toContain('gvcn'); expect(dutyRoles.length).toBeGreaterThanOrEqual(2); expect(Object.keys(t.maternity!.acting).sort()).toEqual([...dutyRoles].sort());
    expect(off.teachers.find((x) => x.id === t.maternity!.acting.gvcn)!.homeroomClass).toBe('10A1'); expect(advisorOf(off, off.societies.the_thao!)?.covering).toBeTruthy();
    const role = dutyRoles.find((r) => r.startsWith('cv:')); if (role) { const id = role.slice(3) as never; expect(off.posts[id as 'doan']).toBe(HER); expect(postHolder(off, id)!.id).toBe(t.maternity!.acting[role]); }
  });
  it('đổi người tạm quyền được, chức vụ gốc vẫn giữ chỗ', () => {
    const other = actingChoices(off, her(off), 'gvcn').find((t) => t.id !== her(off).maternity!.acting.gvcn)!, s = setActing(off, HER, 'gvcn', other.id); expect(s.ok).toBe(true); expect(s.state.teachers.filter((t) => t.homeroomClass === '10A1').map((t) => t.id)).toEqual([other.id]);
    const role = dutyRoles.find((r) => r.startsWith('cv:')); if (role) { const id = role.slice(3) as 'doan', next = actingChoices(off, her(off), role).at(-1)!, r = appointPost(off, id, next.id); expect(r.ok).toBe(true); expect(r.state.posts[id]).toBe(HER); expect(postHolder(r.state, id)!.id).toBe(next.id); }
  });
  it('thuê người dạy thay: nhận đủ tiết, hợp đồng tới đúng ngày cô về', () => {
    const temp = coverOf(hired, HER)!; expect(temp.subjectGroup).toBe(group); expect(temp.contract.until).toBe(her(hired).maternity!.until); expect(weeklyPeriods(hired).get(temp.id)!.own).toBeGreaterThan(2); expect(weeklyPeriods(hired).get(HER)!.own).toBe(0);
    expect(careerDue({ ...hired, date: addDays(her(hired).maternity!.until, 3) }).cover).toHaveLength(0);
  });
  it('cùng tổ tăng tiết: tốn phụ cấp, hao sức nhanh hơn', () => {
    const ids = Object.keys(her(shared).maternity!.helpers); expect(ids.length).toBe(M.overtime.people); expect(coverOf(shared, HER)).toBeUndefined();
    expect(teachersPay(shared, 11) - teachersPay({ ...shared, teachers: patch(shared, { helpers: {} }).teachers }, 11)).toBe(ids.length * M.overtime.pay);
    const tired = tireMaternity(shared).teachers.find((t) => t.id === ids[0])!; expect(tired.stats.doBen).toBeLessThan(shared.teachers.find((t) => t.id === ids[0])!.stats.doBen);
    const swap = chooseCover(shared, HER, 'thue'); expect(swap.ok).toBe(true); expect(her(swap.state).maternity!.helpers).toEqual({});
  });
  it('người dạy thay bị cho nghỉ giữa chừng thì báo chưa có người phụ trách', () => {
    const s = settleMaternity({ ...hired, teachers: hired.teachers.filter((t) => t.contract.coverFor !== HER) }).state; expect(her(s).maternity!.cover).toBeNull();
  });
});

describe('ba kịch bản trở lại', () => {
  it('phần lớn về đúng hạn; buồn mà không được thăm hỏi thì dễ thôi việc', () => {
    const rate = (t: Teacher) => { const n = { dung_han: 0, xin_them: 0, thoi_viec: 0 }; for (let i = 0; i < 4000; i++) n[rollEnd(t, newRng({ ...base, seed: i }, 780))]++; return { back: n.dung_han / 4000, more: n.xin_them / 4000, quit: n.thoi_viec / 4000 }; };
    const calm = rate(her(off)), sad = { ...her(off), stats: { ...her(off).stats, haiLong: 30 } };
    expect(calm.back).toBeGreaterThan(0.74); expect(calm.back).toBeLessThan(0.82); expect(calm.more).toBeGreaterThan(0.12); expect(calm.more).toBeLessThan(0.18); expect(calm.quit).toBeGreaterThan(0.05); expect(calm.quit).toBeLessThan(0.1);
    expect(rate(sad).quit).toBeGreaterThan(0.3); expect(rate({ ...sad, maternity: { ...sad.maternity!, gift: true } }).quit).toBeLessThan(0.1);
  });
  const until = her(hired).maternity!.until, back = settleMaternity({ ...patch(hired, { end: 'dung_han' }), date: until, eventQueue: [] }).state;
  it('về đúng hạn: nhận lại lớp, chức vụ, có bài chào đón, hỏi chuyện người dạy thay', () => {
    const t = her(back); expect(t.suspended).toBeNull(); expect(t.homeroomClass).toBe('10A1'); expect(maternityLabel(t, back.date)).toBe('Đang nuôi con nhỏ'); expect(dutiesOf(back, t).map((d) => d.role).sort()).toEqual([...dutyRoles].sort()); expect(advisorOf(back, back.societies.the_thao!)?.covering).toBeNull();
    expect(back.happiness).toBeGreaterThan(hired.happiness); expect(back.confessions[0]!.text.length).toBeGreaterThan(30);
    expect(back.eventQueue.map((e) => e.eventId)).toEqual(['ts_don_ve']); const e = getEvent('ts_don_ve'), temp = back.teachers.find((x) => x.contract.coverFor === HER)!; expect(fillEventText(back, back.eventQueue[0]!, e.title)).not.toMatch(/[{}]/); expect(choicesOf(back, e, back.eventQueue[0]!).length).toBeGreaterThanOrEqual(1);
    expect(choose(back, 'ket_thuc').teachers.some((x) => x.id === temp.id)).toBe(false);
    expect(choose(back, 'day_them').teachers.find((x) => x.id === temp.id)!.contract).toMatchObject({ kind: 'thinh_giang' }); expect(choose(back, 'co_huu').teachers.find((x) => x.id === temp.id)!.contract).toEqual({ kind: 'co_huu', until: null });
  });
  it('xin nghỉ thêm: đồng ý thì kéo dài cả hợp đồng dạy thay và rất gắn bó', () => {
    const asked: SchoolState = { ...patch(hired, { end: 'xin_them' }), eventQueue: [{ eventId: 'ts_xin_them', studentIds: [], teacherIds: [HER], vars: { thang: '2' } }] }, yes = choose(asked, 'dong_y'), no = choose(asked, 'dung_han');
    expect(her(yes).maternity!.until).toBe(addDays(until, 60)); expect(her(yes).suspended!.until).toBe(addDays(until, 60)); expect(coverOf(yes, HER)!.contract.until).toBe(addDays(until, 60)); expect(her(yes).loyal).toBe(true); expect(her(yes).stats.haiLong).toBeGreaterThan(her(asked).stats.haiLong + 20);
    expect(her(no).maternity!.until).toBe(until); expect(her(no).stats.haiLong).toBeLessThan(her(asked).stats.haiLong);
  });
  it('xin thôi việc: chức vụ sang người tạm quyền, giữ hoặc chia tay người dạy thay', () => {
    const asked: SchoolState = { ...patch(hired, { end: 'thoi_viec' }), eventQueue: [{ eventId: 'ts_xin_thoi', studentIds: [], teacherIds: [HER] }] }, kept = choose(asked, 'giu_thay'), temp = coverOf(hired, HER)!;
    expect(her(kept)).toBeUndefined(); expect(kept.teachers.find((t) => t.id === temp.id)!.contract.kind).toBe('co_huu'); expect(kept.societies.the_thao!.advisorId).toBe(her(hired).maternity!.acting['clb:the_thao']); expect(kept.teachers.some((t) => t.homeroomClass === '10A1')).toBe(true);
    const later = settleCareers({ ...choose(asked, 'tuyen_moi'), date: until }).state; expect(her(later)).toBeUndefined(); expect(later.teachers.some((t) => t.id === temp.id)).toBe(false); expect(Object.values(later.posts)).not.toContain(HER);
  });
});

describe('nuôi con nhỏ', () => {
  const until = her(shared).maternity!.until, back = settleMaternity({ ...patch(shared, { end: 'dung_han' }), date: until, eventQueue: [] }).state;
  it('trần Độ bền thấp hơn 10–15%, người cùng tổ trả lại lớp', () => {
    const free = { ...her(back) }; delete free.maternity; expect(staminaCap(her(back), until) / staminaCap(free, until)).toBeCloseTo(M.nursing.cap); expect(M.nursing.cap).toBeGreaterThanOrEqual(0.85); expect(M.nursing.cap).toBeLessThanOrEqual(0.9);
    for (const t of back.teachers) if (t.id !== HER) expect(t.assignedClasses.length).toBe(off.teachers.find((x) => x.id === t.id)!.assignedClasses.length);
  });
  it('xếp vừa phải và không dạy tối thì mỗi tháng hài lòng hơn nhiều; ép kín lịch thì ngược lại', () => {
    const light = setLight(back, HER, true).state; expect(strainOf(light, her(light))).toEqual({ night: false, full: false }); expect((weeklyPeriods(light).get(HER)!.own + weeklyPeriods(light).get(HER)!.substitute)).toBeLessThanOrEqual(M.nursing.periods);
    const first = `${addDays(until, 32).slice(0, 7)}-01`, glad = settleMaternity({ ...light, date: first }).state; expect(her(glad).stats.haiLong - her(light).stats.haiLong).toBe(M.nursing.thanks);
    const night: SchoolState = { ...back, nightClasses: [{ id: 'toi-1', subject: 'toan', grade: 10, days: 't246', paid: true, teacherId: HER, roomId: back.rooms[0]!.id, students: [], sessions: 0 }] }, sad = settleMaternity({ ...night, date: first }).state; expect(her(sad).stats.haiLong).toBeLessThan(her(night).stats.haiLong); expect(her(tireMaternity(night)).stats.doBen).toBeLessThan(her(night).stats.doBen);
    const subject = back.teachers.length > 0 ? ({ toan_tin: 'toan', van: 'van', ngoai_ngu: 'anh' } as Record<string, 'toan' | 'van' | 'anh'>)[group] : undefined; if (subject) expect(nightTeachers(back, subject, 't246').at(-1)!.id).toBe(HER);
    const done = settleMaternity({ ...light, date: her(light).maternity!.until }).state; expect(her(done).maternity).toBeUndefined(); expect(her(done).stats.doBen).toBe(staminaCap(her(done), done.date));
  });
});

describe('ráp vào trò chơi', () => {
  it('mọi lựa chọn nói rõ hệ quả, bài viết đủ bình luận', () => {
    for (const e of MATERNITY_EVENTS) for (const c of e.choices) { const shown = describeEffects(c.effects); expect(shown.length, `${e.id}/${c.id}`).toBeGreaterThan(0); expect(shown.map((x) => x.text).join()).not.toMatch(/[a-z]_[a-z]/); }
    for (const p of MATERNITY_POSTS) expect(MATERNITY_COMMENTS[p.id]!.length).toBeGreaterThanOrEqual(4);
  });
  it('lưu giữa kỳ nghỉ rồi mở lại vẫn nguyên', () => { const r = parseSave(serialize(hired)); if (!r.ok) throw new Error(r.errors.join()); expect(her(r.data.school).maternity).toEqual(her(hired).maternity); });
  it('nghỉ qua năm học mới vẫn trọn vẹn: không ai dạy hộ tên cô, cô về đúng ngày', () => {
    const start = { ...base, date: '2031-05-10', students: base.students.map((x) => ({ ...x, cohort: x.cohort + 4 })) }, t = announce(start, HER, 1), s = playUntil(t, '2031-12-15');
    const mom = her(s); if (mom) { expect(mom.suspended).toBeNull(); expect(mom.assignedClasses.length).toBeGreaterThan(0); } expect(s.teachers.filter((x) => x.contract.coverFor === HER)).toHaveLength(0);
    for (const c of new Set(s.students.flatMap((x) => (x.classId ? [x.classId] : [])))) expect(s.teachers.filter((x) => x.homeroomClass === c), c).toHaveLength(1);
  }, 40_000);
});
