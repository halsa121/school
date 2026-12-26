import { describe, expect, it } from 'vitest';
import { ActorSystem } from '../src/engine/actors';
import { autoSpeed } from '../src/engine/autoSpeed';
import { bellsOf } from '../src/engine/bells';
import { advanceTime, blockReason, holidayNow, skipHoliday } from '../src/engine/dayEngine';
import { ceremonyIndoors } from '../src/engine/flagCeremony';
import { festivalOn } from '../src/engine/festive';
import { guestsAt, officeVisit } from '../src/engine/guests';
import { officeDone, openOffice } from '../src/engine/meeting';
import { needsOf } from '../src/engine/needs';
import { parentsHour, parentsTalk, veteranTalk } from '../src/engine/occasions';
import { PRINCIPAL_ID } from '../src/engine/principal';
import { fitOf, tierOf, tieCap, warmTie } from '../src/engine/relations';
import { dayLocked, editCell, openWeek, planRhythm, slotLocked } from '../src/engine/timetableEdits';
import { cellOn, changeover, dayKindFor, isTalkDay, isTalkPeriod, lessonsAt, mondayOf, papersOn, phaseLabel, slotOf, talkDay } from '../src/engine/timetable';
import { TASKS } from '../src/data/activities';
import { toolHome } from '../src/engine/toolHome';
import { cloudCover, isRaining, rainPower, weatherOn } from '../src/engine/weather';
import { weekView } from '../src/engine/weekPlan';
import { STORE_ZONE, storePlan } from '../src/engine/storehouse';
import { yardEvents } from '../src/engine/yardSet';
import type { ClassId, SchoolState } from '../src/types';
import { addDays } from '../src/utils/date';
import { answer, attendMeeting, makeSchool } from './helpers';

const base = makeSchool(), on = (date: string, minuteOfDay = 420): SchoolState => ({ ...base, date, minuteOfDay });
const run = (scene: ActorSystem, s: SchoolState, from: number, to: number): void => { for (let m = from; m <= to; m++) { scene.sync(s, m); for (let i = 0; i < 20; i++) scene.step(0.05, s); } };
const play = (start: SchoolState, until: number): SchoolState => { let s = start; const { date } = s; for (let i = 0; i < 4000 && s.date === date && s.minuteOfDay < until; i++) s = blockReason(s) === 'event' ? answer(s) : blockReason(s) === 'meeting' ? attendMeeting(s) : advanceTime(s, 2).state; return s; };

describe('ngày 22/12', () => {
  it('rơi vào 22/12 thì để trống lịch thi; cuối tuần thì lùi về ngày học gần nhất', () => {
    expect(talkDay('2026')).toBe('2026-12-22'); expect(papersOn('2026-12-22')).toBeNull();
    for (let y = 2026; y < 2045; y++) { const day = talkDay(String(y)); expect(dayKindFor(base, day), day).toBe('school'); expect(papersOn(day)).toBeNull(); expect(festivalOn(day)?.def.id).toBe('quan_doi'); }
  });
  it('cả trường thôi học tiết 3, 4 để xuống sân nghe các bác nói chuyện', () => {
    const date = '2026-12-22', s = on(date), talk = veteranTalk(s)!; expect(isTalkDay(date)).toBe(true);
    for (const p of [2, 3]) { expect(isTalkPeriod(date, p)).toBe(true); expect(lessonsAt(s, date, p)).toEqual([]); }
    expect(lessonsAt(s, date, 1).length).toBeGreaterThan(0);
    const [classId] = Object.keys(s.timetables) as ClassId[], day = weekView(s, classId!, mondayOf(date)).find((d) => d.date === date)!;
    expect(day.cells.filter((c) => c.kind === 'noi_chuyen').map((c) => c.slot % 8)).toEqual([2, 3]);
    expect(phaseLabel(talk.span[0] + 47, 'school', bellsOf(s), date)).toBe('NÓI CHUYỆN 22/12');
    expect(yardEvents(s).some((e) => e.id === 'noi_chuyen')).toBe(!talk.indoors);
    const scene = new ActorSystem(); run(scene, s, talk.span[0] - 20, talk.span[0] + 32);
    const pupils = scene.actors.filter((a) => a.kind === 'student' && a.destination?.zone === 'yard' && a.stool);
    expect(pupils.length > base.students.length * 0.7).toBe(!talk.indoors);
    const old = scene.crew.find((a) => a.personId === 'cuu_chien_binh_1')!; expect(old.route).toHaveLength(0); expect(old.costume).toBe('th_quan_phuc');
    run(scene, s, talk.span[1] + 6, talk.span[1] + 50); expect(scene.crew.some((a) => a.personId.startsWith('cuu_chien_binh'))).toBe(false);
  });
  it('nghe xong thì cả trường vui hơn', () => {
    const s = on('2026-12-22', 420), after = play(s, veteranTalk(s)!.span[1] + 4);
    expect(after.students.every((x, i) => x.conduct >= s.students[i]!.conduct)).toBe(true);
  });
});

describe('phụ huynh', () => {
  it('họp phụ huynh: đi bộ vào lớp ngồi, chủ nhiệm đứng trên bục, xong thì ra về', () => {
    for (const date of ['2026-12-28', '2027-05-30']) {
      const s = on(date), hour = parentsHour(s)!, scene = new ActorSystem(); expect(hour).not.toBeNull();
      run(scene, s, hour[0] - 27, hour[0] + 10);
      const parents = scene.crew.filter((a) => a.personId.startsWith('ph_')); expect(parents.length, date).toBeGreaterThan(7);
      expect(parents.every((a) => a.route.length === 0 && a.zone.startsWith('room:') && a.pose === 'sit_back'), date).toBe(true);
      expect(new Set(parents.map((a) => `${a.zone}${a.x},${a.y}`)).size).toBe(parents.length);
      const host = s.teachers.find((t) => t.homeroomClass)!; expect(scene.actors.find((a) => a.personId === host.id)!.pose).toBe('teach');
      run(scene, s, hour[1], hour[1] + 60); expect(scene.crew.some((a) => a.personId.startsWith('ph_')), date).toBe(false);
    }
  });
  it('phiên hỏi đáp mở lúc phụ huynh đã ngồi yên, đồng hồ không lướt qua', () => {
    const s = on('2026-12-28'), hour = parentsHour(s)!; expect(autoSpeed(s, hour[0])).toBeNull();
    let x: SchoolState = s; for (let i = 0; i < 4000 && blockReason(x) !== 'meeting' && x.date === s.date; i++) x = blockReason(x) === 'event' ? answer(x) : advanceTime(x, 1).state;
    expect(blockReason(x)).toBe('meeting'); expect(x.minuteOfDay).toBeGreaterThanOrEqual(parentsTalk(hour)); expect(x.minuteOfDay).toBeLessThan(hour[1]);
  });
  it('vài hôm lại có phụ huynh lên phòng Hiệu trưởng; tiếp hay để tự nói chuyện đều được', () => {
    const days = Array.from({ length: 90 }, (_, i) => addDays('2026-10-01', i)).filter((d) => officeVisit(on(d))); expect(days.length).toBeGreaterThan(8); expect(days.length).toBeLessThan(40);
    for (const d of days) expect(dayKindFor(base, d)).toBe('school');
    const s = on(days[0]!), visit = officeVisit(s)!, scene = new ActorSystem(), id = `ph_${visit.student.id}`;
    run(scene, s, visit.from - 40, visit.from + 24); const guest = scene.crew.find((a) => a.personId === id)!, boss = scene.crew.find((a) => a.personId === PRINCIPAL_ID)!;
    expect(guest.zone).toBe(`room:${visit.room.id}`); expect(guest.route).toHaveLength(0); expect(boss.pose).toBe('sit_chat'); expect(boss.x).not.toBe(guest.x);
    const open = openOffice({ ...s, minuteOfDay: visit.from + 5 }, visit); expect(open.ok).toBe(true); expect(blockReason(open.state)).toBe('meeting');
    const done = attendMeeting(open.state); expect(officeDone(done)).toBe(true); expect(openOffice(done, visit).ok).toBe(false); expect(Math.abs(done.reputation - s.reputation)).toBeLessThan(1);
  });
});

describe('qua nghỉ lễ', () => {
  it('chỉ có khi đang nghỉ lễ, dừng đúng sáng đi học lại', () => {
    expect(holidayNow(on('2026-10-05'))).toBeNull(); expect(holidayNow(on('2026-10-04'))).toBeNull();
    const tet = Array.from({ length: 40 }, (_, i) => addDays('2027-01-25', i)).find((d) => holidayNow(on(d)))!, back = holidayNow(on(tet))!.back;
    expect(dayKindFor(base, back)).not.toBe('off'); let s = on(tet, 500);
    for (let i = 0; i < 60 && s.date < back; i++) s = blockReason(s) === 'event' ? answer(s) : blockReason(s) === 'meeting' ? attendMeeting(s) : skipHoliday(s).state;
    expect(s.date).toBe(back); expect(s.minuteOfDay).toBeLessThan(420);
  });
});

describe('thời khóa biểu', () => {
  const s = on('2026-10-07', 600), classId = Object.keys(s.timetables)[0] as ClassId, monday = mondayOf(s.date), next = addDays(monday, 7), slot = slotOf(4, 1), empty = { subject: null, teacherId: null };
  it('ngày đã học và hôm nay không sửa được, ngày mai thì được', () => {
    expect(dayLocked(s, '2026-10-05')).toBe(true); expect(dayLocked(s, '2026-10-07')).toBe(true); expect(dayLocked(s, '2026-10-08')).toBe(false);
    expect(slotLocked(s, monday, slotOf(1, 1))).toBe(true); expect(editCell(s, classId, slotOf(1, 1), empty, monday, true).ok).toBe(false);
    expect(editCell(s, classId, slot, empty, monday, true).ok).toBe(true);
  });
  it('đổi từ tuần sau trở đi thì tuần này giữ nguyên', () => {
    const before = cellOn(s, classId, addDays(monday, 4), slot), out = editCell(s, classId, slot, empty, next, false); expect(out.ok).toBe(true);
    expect(cellOn(out.state, classId, addDays(monday, 4), slot)).toEqual(before); expect(cellOn(out.state, classId, addDays(next, 4), slot)?.subject ?? null).toBeNull();
  });
  it('đổi nếp buổi chiều giữa tuần thì chờ tới Thứ 2 mới áp dụng', () => {
    const mode = s.afternoonMode === 'tu_do' ? 'tang_cuong' : 'tu_do', out = planRhythm(s, { afternoonMode: mode }); expect(out.ok).toBe(true);
    expect(out.state.afternoonMode).toBe(s.afternoonMode); expect(out.state.rhythm?.from).toBe(openWeek(s) > monday ? openWeek(s) : next); expect(out.state.rhythm?.afternoonMode).toBe(mode);
  });
  it('năm phút đổi tiết có tên riêng và đếm ngược', () => {
    const b = bellsOf(s), end = b.morning[0]![1], pause = changeover(end + 1, 'school', b)!; expect(pause).toMatchObject({ done: 0, next: 1 });
    expect(phaseLabel(end, 'school', b, s.date)).toBe('GIẢI LAO, CÒN 5 PHÚT'); expect(changeover(b.recess[0] + 3, 'school', b)).toBeNull();
  });
});

describe('thời tiết', () => {
  it('mây kéo tới trước, mưa nặng hạt dần, tạnh rồi trời mới quang', () => {
    let seen = 0;
    for (let i = 0; i < 200 && seen < 12; i++) {
      const w = weatherOn(7, 'nam', addDays('2027-06-01', i)); if (!w.rain) continue; seen++;
      const [from, to] = w.rain; expect(rainPower(w, from - 1)).toBe(0); expect(rainPower(w, from + 1)).toBeLessThan(0.5); expect(rainPower(w, to + 1)).toBe(0);
      expect(cloudCover(w, from - 5)).toBeGreaterThan(cloudCover(w, from - 60)); for (let m = from - 90; m < to + 90; m++) expect(Math.abs(cloudCover(w, m + 1) - cloudCover(w, m))).toBeLessThan(0.1);
    }
    expect(seen).toBeGreaterThan(5);
  });
  it('mưa thì không ai chơi ngoài sân, trừ mấy em đang chung ô', () => {
    let checked = 0;
    for (let i = 0; i < 160 && checked < 4; i++) {
      const s = on(addDays('2026-10-05', i)), b = bellsOf(s), w = weatherOn(s.seed, 'bac', s.date), minute = b.recess[0] + 14; if (dayKindFor(s, s.date) !== 'school') continue;
      const scene = new ActorSystem(); scene.sync(s, minute); if (!w.rain || !isRaining(w, minute)) continue; checked++;
      expect(scene.actors.filter((a) => a.destination?.zone === 'yard' && a.task !== 'chung_o').length, s.date).toBe(0);
    }
  });
});

describe('nhu cầu và quan hệ', () => {
  it('bốn nhu cầu nằm trong 0–100; có căn tin thì ăn no hơn, thiếu nhà vệ sinh thì khổ', () => {
    const s = on('2026-10-07'), who = s.students[0]!, now = needsOf(s, who), room = s.rooms[0]!;
    for (const v of Object.values(now)) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(100); }
    expect(needsOf({ ...s, rooms: [...s.rooms.filter((r) => r.type !== 'can_tin'), { ...room, id: 'can-tin', type: 'can_tin', level: 5 }] }, who).an).toBeGreaterThan(needsOf({ ...s, rooms: s.rooms.filter((r) => r.type !== 'can_tin') }, who).an);
    expect(needsOf({ ...s, rooms: s.rooms.filter((r) => r.type !== 'nha_ve_sinh') }, who).ve_sinh).toBeLessThan(now.ve_sinh);
  });
  it('thân nhau chậm dần, ít cặp chạm mức cao nhất, và có những cặp xích mích', () => {
    const ids = Array.from({ length: 60 }, (_, i) => `em${i}`), caps = ids.flatMap((a, i) => ids.slice(i + 1).map((b) => tieCap(a, b)));
    expect(caps.filter((c) => c >= 95).length / caps.length).toBeLessThan(0.2);
    const pair = ids.slice(1).map((b) => ['em0', b] as const).sort((x, y) => fitOf(...y) - fitOf(...x))[0]!;
    const low = warmTie(pair[0], { studentId: pair[1], affinity: 10 } as never, 1).affinity - 10, high = warmTie(pair[0], { studentId: pair[1], affinity: 75 } as never, 1).affinity - 75; expect(high).toBeLessThan(low);
    expect(tierOf(-30).id).not.toBe('ban_hoc'); expect(tierOf(-80).id).toBe('xich_mich');
  });
});

describe('trống trường, bảo vệ, trực tuần', () => {
  it('chưa thuê bảo vệ thì cổng trống và thầy cô ra đánh trống', () => {
    const s: SchoolState = { ...on('2026-10-07'), workers: [] }, b = bellsOf(s), scene = new ActorSystem(); run(scene, s, b.recess[0] - 5, b.recess[0]);
    expect(scene.crew.every((a) => a.personId === PRINCIPAL_ID || scene.guestLooks.has(a.personId))).toBe(true); expect(guestsAt(s, b.recess[0], 'school').every((g) => g.job !== 'khach' || g.look)).toBe(true);
    expect(scene.actors.filter((a) => a.destination?.pose === 'drum' && a.kind === 'teacher')).toHaveLength(1);
  });
  it('biển lớp chỉ xuống sân khi xếp hàng; ghế gỗ, bục được bê ra rồi cất lại', () => {
    const monday = Array.from({ length: 12 }, (_, i) => addDays('2026-10-05', i * 7)).find((date) => !ceremonyIndoors(on(date)))!, s = on(monday), b = bellsOf(s), [first, end] = b.morning[0]!, scene = new ActorSystem();
    run(scene, s, first - 26, first + 8); expect(scene.items.filter((i) => i.kind === 'ghe' && i.zone === 'yard').length).toBeGreaterThan(2); expect(scene.items.find((i) => i.kind === 'buc')!.zone).toBe('yard'); expect(scene.items.find((i) => i.kind === 'trong')!.zone).toBe('hall:1');
    expect(scene.actors.some((a) => a.sign)).toBe(true);
    run(scene, s, end, end + 45); expect(scene.items.every((i) => i.zone === (i.kind === 'trong' ? 'hall:1' : STORE_ZONE))).toBe(true); expect(scene.actors.some((a) => a.sign)).toBe(false);
  });
});

describe('đồ dùng có chỗ lấy, chỗ cất', () => {
  it('không ai tới nơi làm việc với món đồ chưa lấy từ chỗ cất, xong việc thì đồ về hết', () => {
    const lao = { ...base.teachers[0]!, id: 'lao-cong-1', role: 'lao_cong' as const, name: 'Người dọn dẹp' } as unknown as SchoolState['workers'][number];
    const s: SchoolState = { ...on('2026-10-07'), workers: [lao] }, scene = new ActorSystem(), b = bellsOf(s); let used = 0;
    for (let m = b.review - 20; m < b.leave + 90; m++) {
      scene.sync(s, m); for (let i = 0; i < 10; i++) scene.step(0.1, s);
      for (const a of [...scene.actors, ...scene.crew]) {
        const tool = a.destination?.prop ?? (a.destination?.task && TASKS[a.destination.task].tool);
        if (a.route.length > 0 || a.zone === 'away' || !tool || !toolHome(tool, a.zone, s.rooms, storePlan(s))) continue;
        used++; expect(a.kept?.tool, `${m} ${a.personId}`).toBe(tool);
      }
    }
    expect(used).toBeGreaterThan(20); expect([...scene.actors, ...scene.crew].filter((a) => a.zone === 'away' && a.kept)).toEqual([]);
  });
});
