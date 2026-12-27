import { describe, expect, it } from 'vitest';
import { ActorSystem } from '../src/engine/actors';
import { autoSpeed, busySpans, untilBusy } from '../src/engine/autoSpeed';
import { bellsOf } from '../src/engine/bells';
import { advanceTime } from '../src/engine/dayEngine';
import { planTrip } from '../src/engine/dayOff';
import { assignLabour, labourCrew, labourNow, labourShift } from '../src/engine/labour';
import { labourPlan, yardTidy } from '../src/engine/labourPlan';
import { dayKindFor } from '../src/engine/timetable';
import type { SchoolState } from '../src/types';
import { addDays } from '../src/utils/date';
import { fullDays, makeSchool } from './helpers';

const base = fullDays(makeSchool());
/** Thứ 7: trường học buổi sáng, và trường nghỉ cả ngày. */
const half: SchoolState = { ...base, date: '2026-10-10', saturdayMorningClasses: true, dayOpened: true }, off: SchoolState = { ...half, saturdayMorningClasses: false };
const run = (s: SchoolState, from: number, to: number, scene = new ActorSystem()): ActorSystem => { for (let m = from; m < to; m += 0.5) { scene.sync(s, m); for (let i = 0; i < 5; i++) scene.step(0.1, s); } return scene; };

describe('buổi lao động', () => {
  it('học sáng Thứ 7 thì làm sau tiết cuối, nghỉ Thứ 7 thì tới từ sáng; có hoạt động khác thì thôi', () => {
    const a = labourShift(half)!, b = labourShift(off)!;
    expect(a).toMatchObject({ gather: bellsOf(half).noon, come: false }); expect(b).toMatchObject({ from: 450, to: 540, come: true }); expect(a.classId).toBe(b.classId);
    const booked = { ...planTrip({ ...off, date: '2026-10-05', fund: 1e9 }, 'da_ngoai', '2026-10-10').state, date: '2026-10-10' }; expect(labourShift(booked)).toBeNull();
    expect(labourShift({ ...base, date: '2026-11-19' })).toMatchObject({ classId: null, come: false }); expect(labourShift({ ...base, date: '2026-10-07' })).toBeNull();
  });
  it('làm xong mới ghi công; đang làm thì chưa đổi lớp được', () => {
    const { from, to, classId } = labourShift(off)!, gap = (m: number, n: number) => (n - m);
    const during = advanceTime({ ...off, minuteOfDay: from - 1, labour: { ...off.labour, turns: {}, sessions: 0 } }, gap(from - 1, from + 20)); expect(during.state.labour.sessions).toBe(0); expect(during.feed.some((f) => f.text.includes('bắt đầu lao động'))).toBe(true);
    expect(assignLabour(during.state, classId!).ok).toBe(false);
    const done = advanceTime(during.state, gap(from + 20, to + 1)).state; expect(done.labour.sessions).toBe(1); expect(Object.values(done.labour.turns)).toEqual([off.date]); expect(assignLabour({ ...done, minuteOfDay: to + 20 }, classId!).ok).toBe(true);
  });
  it('chia việc: không ai giẫm chỗ ai, đủ việc trong lẫn ngoài; mưa thì vào nhà hết', () => {
    const shift = labourShift(half)!, crew = labourCrew(half, shift), dry = labourPlan(half, crew, { classId: shift.classId, wet: false }), wet = labourPlan(half, crew, { classId: shift.classId, wet: true });
    for (const plan of [dry, wet, labourPlan(half, labourCrew(half, { classId: null }), { classId: null, wet: false })]) expect(new Set([...plan.values()].map((p) => `${p.zone}|${p.x}|${p.y}`)).size).toBe(plan.size);
    expect(crew.every((s) => dry.has(s.id))).toBe(true); expect(new Set([...dry.values()].map((p) => p.task)).size).toBeGreaterThanOrEqual(Math.min(8, crew.length)); expect([...dry.values()].some((p) => p.zone === 'yard')).toBe(true); expect([...wet.values()].every((p) => p.zone !== 'yard')).toBe(true);
  });
  it('trên cảnh: chỉ lớp trực ở lại, cầm đồ nghề; xong việc thì về hết', () => {
    for (const s of [half, off]) {
      const shift = labourShift(s)!, crew = new Set(labourCrew(s, shift).map((x) => x.id)), scene = run(s, shift.gather - 6, shift.to - 4), here = scene.actors.filter((a) => a.kind === 'student' && a.zone !== 'away');
      expect(here.length).toBe(crew.size); expect(here.every((a) => crew.has(a.personId))).toBe(true); expect(here.filter((a) => a.prop !== null).length).toBeGreaterThan(crew.size * 0.7);
      expect(run(s, shift.to - 4, shift.to + 40, scene).actors.filter((a) => a.kind === 'student' && a.zone !== 'away').length).toBe(0);
    }
  });
  it('sân sạch dần: lá rụng vơi đi, đống lá rồi cũng hết, bao đầy lên', () => {
    const c = { from: 100, to: 200, rain: null }; expect(yardTidy(c, 90)).toEqual({ litter: 1, piles: [0, 0, 0], sacks: 0 }); expect(Math.max(...yardTidy(c, 145).piles)).toBe(4); expect(yardTidy(c, 200)).toEqual({ litter: 0, piles: [0, 0, 0], sacks: 6 });
    // Mưa suốt buổi thì sân còn nguyên, mưa nửa buổi thì mới xong nửa việc.
    expect(yardTidy({ ...c, rain: [90, 260] }, 200)).toEqual({ litter: 1, piles: [0, 0, 0], sacks: 0 }); expect(yardTidy({ ...c, rain: [150, 260] }, 200)).toEqual(yardTidy(c, 150));
  });
});

describe('buổi trống tự x100', () => {
  it('cả năm: có tiết hoặc có việc thì không lướt, buổi nào trống thì x100', () => {
    for (let i = 0, date = '2026-09-07'; i < 330; i += 1, date = addDays(date, 1)) {
      const s: SchoolState = { ...base, date, saturdayMorningClasses: i % 2 === 0 }, kind = dayKindFor(s, date), spans = busySpans(s);
      if (kind === 'school' || kind === 'half') for (const [from, to] of [...bellsOf(s).morning, ...(kind === 'school' ? bellsOf(s).afternoon : [])]) { expect(autoSpeed(s, from)).toBeNull(); expect(autoSpeed(s, to)).toBeNull(); }
      for (let m = 360; m < 1300; m += 47) { const free = !spans.some(([a, b]) => m >= a && m < b), auto = autoSpeed(s, m); if (free) expect(auto?.speed).toBe(100); else expect(auto).toBeNull(); }
    }
  });
  it('chiều cả trường nghỉ thì lướt sau khi mọi người đã về; lao động, tổng vệ sinh thì để người chơi xem', () => {
    const shift = labourShift(half)!; expect(autoSpeed(half, shift.from + 5)).toBeNull(); expect(autoSpeed(half, shift.to + 20)).toMatchObject({ speed: 100, label: 'Buổi chiều trống — Tự động x100' });
    const free: SchoolState = { ...base, date: '2026-10-07', afternoonMode: 'tu_do' }; expect(autoSpeed(free, bellsOf(free).leave + 30)).toBeNull(); expect(autoSpeed(free, 900)?.speed).toBe(100);
    expect(autoSpeed(off, 400)?.label).toBe('Buổi sáng trống — Tự động x100'); expect(labourNow(off, 460)?.stage).toBe('lam'); expect(autoSpeed(off, 460)).toBeNull(); expect(autoSpeed(off, 700)?.speed).toBe(100);
  });
  it('đang lướt thì dừng đúng phút việc kế tiếp bắt đầu', () => {
    expect(untilBusy(off, 400)).toBe(labourShift(off)!.gather - 400); expect(untilBusy(off, 700)).toBe(Infinity);
  });
});
