import { describe, expect, it } from 'vitest';
import { TRIPS } from '../src/data/dayOff';
import { getVendor } from '../src/data/vendors';
import { ActorSystem } from '../src/engine/actors';
import { autoSpeed } from '../src/engine/autoSpeed';
import { bellsOf } from '../src/engine/bells';
import { bigDay, cancelTrip, finishTrip, offDaysAhead, offKind, planTrip, tripProblem, tripsFor } from '../src/engine/dayOff';
import { isAbsent } from '../src/engine/learning';
import { NIGHT_DAYS, NIGHT_END, enroll, finishNight, nightInterest, nightProblem, nightStage, nightsToday, openNight, refreshNight } from '../src/engine/night';
import { snackRound, snackShare } from '../src/engine/snacks';
import { parseSave, serialize } from '../src/engine/storage';
import { dayKindOf } from '../src/engine/timetable';
import { stallsAt } from '../src/engine/vendors';
import { ownWishes } from '../src/engine/wishes';
import { bagCode, wardrobeOf, withBag } from '../src/engine/wardrobe';
import { weatherToday } from '../src/engine/weather';
import type { SchoolState, Student } from '../src/types';
import { addDays } from '../src/utils/date';
import { fullDays, makeSchool, playUntil } from './helpers';

const base = fullDays(makeSchool());
const night = (() => { const made = openNight({ ...base, date: '2026-10-05', fund: 1e9 }, { subject: 'toan', grade: 10, days: 't246', paid: false }); if (!made.ok) throw new Error(made.message); return { ...made.state, dayOpened: true }; })();
/** Chạy cảnh từng nửa phút trong game. */
const run = (s: SchoolState, from: number, to: number, scene = new ActorSystem(), each: (m: number, scene: ActorSystem) => void = () => undefined): ActorSystem => { for (let m = from; m < to; m += 0.5) { scene.sync(s, m); for (let i = 0; i < 5; i++) scene.step(0.1, s); each(m, scene); } return scene; };
const pupil = (scene: ActorSystem) => scene.actors.filter((a) => a.kind === 'student');

describe('cặp sách', () => {
  it('mỗi em một mã cố định; cùng đầu vào trả về cùng hình', () => {
    const [a, b] = base.students; expect(bagCode(a!.id)).toBe(bagCode(a!.id)); expect(new Set(base.students.map((s) => bagCode(s.id))).size).toBeGreaterThan(base.students.length / 2);
    expect(withBag(a!.appearance, a!.id, true)).toBe(withBag(a!.appearance, a!.id, true)); expect(withBag(a!.appearance, a!.id, false).bag?.worn).toBe(false); expect(b).toBeDefined();
  });
  it('đeo khi tới trường, cất khi vào chỗ, suốt ngày không đeo, tan học đeo lại rồi mới về', () => {
    const s = { ...base, date: '2026-10-06' }, b = bellsOf(s); let came = 0, left = 0;
    run(s, 375, b.leave + 60, undefined, (m, scene) => {
      for (const a of pupil(scene)) {
        if (a.zone === 'away') continue;
        if (m < b.review - 3 && a.route.length > 0 && a.zone === 'walk') { came++; expect(a.bag).toBe(true); }
        if (m > (b.morning[0]?.[0] ?? 0) + 10 && m < b.leave) expect(a.bag, `${m} ${a.zone}`).toBe(false);
        if (m > b.leave + 1 && a.zone === 'walk') { left++; expect(a.bag, `${m} ${a.task} ${a.route.length} ${a.destination?.zone} ${a.x} ${a.y}`).toBe(true); }
      }
      for (const a of scene.actors) if (a.kind === 'teacher') expect(a.bag).toBe(false);
    });
    expect(came).toBeGreaterThan(0); expect(left).toBeGreaterThan(0);
  });
});

describe('áo khoác và hàng rong', () => {
  it('từ 20°C đồng phục thường, 15–19°C đồng phục mùa đông, dưới 15°C thêm áo khoác; em hay ốm mặc sớm, em thể thao mặc muộn', () => {
    const plain: Student = { ...base.students[0]!, traits: [] }, frail = { ...plain, traits: ['hay_om_vat'] }, sporty = { ...plain, traits: ['the_thao'] }, temps = new Set<number>();
    for (let i = 0; i < 150; i++) for (const provinceId of ['01', '14']) {
      const s = { ...base, timetables: {}, place: { provinceId, ward: 0 }, date: addDays('2026-10-20', i) }, { temp } = weatherToday(s), wear = wardrobeOf(s);
      if (![2, 3, 4].includes(new Date(s.date).getUTCDay()) || dayKindOf(s.date, false) !== 'school') continue;
      const coat = (p: typeof plain) => ['dong_phao', 'dong_gio'].includes(wear.outfit(p, 500)); temps.add(temp);
      expect([coat(plain), coat(frail), coat(sporty)], `${temp}`).toEqual([temp < 15, temp < 18, temp < 13]);
      if (temp >= 18 && temp < 20) expect(wear.outfit(plain, 500)).toBe('dp_mua_dong');
      if (temp < 20) expect(wardrobeOf({ ...s, policies: { ...s.policies, ao_khoac: 'cam' } }).outfit(frail, 500)).toBe('dp_mua_dong');
    }
    expect(Math.min(...temps)).toBeLessThan(15);
  });
  it('trưa ngày học có hàng khác buổi sáng; trên 25°C chiều không có món nóng, dưới 18°C không có món lạnh; tối chỉ một xe khi có lớp', () => {
    let hot = 0, cold = 0;
    for (const provinceId of ['01', '79']) for (let i = 0; i < 240; i++) {
      const s = { ...base, level: 8, date: addDays('2026-09-08', i), place: { provinceId, ward: 0 } }, w = weatherToday(s), b = bellsOf(s), kind = new Date(s.date).getUTCDay();
      if (kind === 0 || kind === 6 || w.kind === 'bao') continue;
      const ids = (minute: number) => stallsAt(s, minute).filter((x) => x.moving === 0).map((x) => x.vendor.id), morning = ids(b.review);
      if (!w.rain && morning.length > 0) { expect(ids(b.noon + 30).length, s.date).toBeGreaterThan(0); expect(ids(b.noon + 30).filter((id) => morning.includes(id)), s.date).toEqual([]); }
      expect(ids((b.afternoon[0]?.[0] ?? 0) + 5), s.date).toHaveLength(0);
      if (w.rain) continue;
      for (const x of stallsAt(s, b.leave + 10)) { const m = getVendor(x.vendor.id).mood ?? {}; if (w.temp > 25) { hot++; expect(m.cold ?? 1, x.vendor.id).toBeLessThanOrEqual(1); } if (w.temp < 18) { cold++; expect(m.hot ?? 1, x.vendor.id).toBeLessThanOrEqual(1); } }
      expect(stallsAt(s, 1260)).toHaveLength(0);
    }
    expect(hot).toBeGreaterThan(20); expect(cold).toBeGreaterThan(5);
    expect(stallsAt(night, 1262).filter((x) => x.moving === 0)).toHaveLength(1);
  });
  it('mua quà vui thêm, thân thêm; nội quy nhắc hạn chế thì ít em mua hẳn', () => {
    const s = { ...base, date: '2026-10-06', happiness: 50 }, after = snackRound(s, 'c'), bonds = (x: SchoolState) => x.students.reduce((sum, p) => sum + p.friends.reduce((t, f) => t + f.affinity, 0), 0);
    expect(after.happiness).toBeGreaterThan(50); expect(bonds(after)).toBeGreaterThan(bonds(s)); expect(snackShare({ policies: { ...s.policies, hang_rong: 'han_che' } }, 'c')).toBeLessThan(snackShare(s, 'c') / 2);
  });
});

describe('ngày nghỉ', () => {
  it('ngày nghỉ trống tự x100; mốc quan trọng, ngày học và giờ hoạt động thì theo người chơi', () => {
    expect(autoSpeed({ ...base, date: '2026-10-11' }, 600)).toMatchObject({ speed: 100, label: 'Ngày nghỉ — Tự động x100' }); expect(autoSpeed({ ...base, date: '2026-10-06' }, 600)).toBeNull(); expect(autoSpeed({ ...base, date: '2026-10-06' }, 1150)).toMatchObject({ speed: 100, label: 'Buổi tối trống — Tự động x100' });
    for (const d of ['2027-08-05', '2027-06-01', '2027-08-31']) { expect(bigDay(d)).toBe(true); expect(autoSpeed({ ...base, date: d }, 600)).toBeNull(); }
    expect(autoSpeed({ ...base, date: '2027-07-20' }, 600)?.speed).toBe(100);
    const booked = planTrip({ ...base, date: '2026-10-06', fund: 1e9 }, 'da_ngoai', '2026-10-11').state, day = { ...booked, date: '2026-10-11' }; expect(autoSpeed(day, 600)).toBeNull(); expect(autoSpeed(day, 1010)?.speed).toBe(100);
  });
  it('đủ chín hoạt động đúng loại ngày, mỗi ngày một việc, có ngày chờ, hủy được', () => {
    expect(tripsFor('cuoi_tuan').map((t) => t.id)).toEqual(['da_ngoai', 'thien_nguyen', 'lao_dong', 'boi_duong', 'the_thao', 'vuot_kho']); expect(tripsFor('tet').map((t) => t.id)).toEqual(['chuc_tet', 'vuot_kho']); expect(tripsFor('he').map((t) => t.id)).toEqual(expect.arrayContaining(['phu_dao', 'trai_he']));
    const s: SchoolState = { ...base, date: '2026-10-06', fund: 1e9 }, days = offDaysAhead(s, 6).map((d) => d.date), one = planTrip(s, 'da_ngoai', days[0]!).state;
    expect(planTrip(one, 'the_thao', days[0]!).ok).toBe(false); expect(tripProblem(one, 'da_ngoai', days[1]!)).toContain('45 ngày'); expect(planTrip(one, 'da_ngoai', '2026-10-07').ok).toBe(false); expect(cancelTrip(one, days[0]!).state.trips).toHaveLength(0);
    expect(offKind(base, '2027-02-06')).toBe('tet'); expect(offKind(base, '2027-04-30')).toBe('le'); expect(planTrip({ ...s, fund: 0 }, 'da_ngoai', days[0]!).ok).toBe(false);
  });
  it('làm xong thì trừ tiền, đúng tác dụng', () => {
    for (const t of TRIPS) {
      const s: SchoolState = { ...base, date: '2026-10-11', fund: 1e9, happiness: 50, trips: [{ id: t.id, date: '2026-10-11' }], students: base.students.map((p, i) => ({ ...p, conduct: 60, mastery: p.mastery.map(() => (i % 2 ? 8 : 4)), family: { ...p.family, backgroundId: i === 0 ? 'vuot_kho' as const : 'binh_di' as const } })) }, { state, feed } = finishTrip(s);
      expect(state.fund, t.id).toBeLessThan(s.fund); expect(feed).toHaveLength(1); expect(Math.sign(state.happiness - 50), t.id).toBe(Math.sign(t.joy));
      if (t.place === 'lop') expect(state.students.filter((p, i) => p.mastery.some((m, k) => m > s.students[i]!.mastery[k]!)).length).toBeGreaterThan(0);
      if (t.id === 'vuot_kho') expect(state.students[0]!.drive?.value).toBe(1); if (t.id === 'lao_dong') expect(state.labour.sessions).toBeGreaterThan(0);
    }
  });
  it('dã ngoại: đeo cặp tập trung ở sân rồi lên xe đi hết, tới chiều chạy lại x16', () => {
    const s: SchoolState = { ...base, date: '2026-10-11', dayOpened: true, trips: [{ id: 'da_ngoai', date: '2026-10-11' }] }, scene = run(s, 389, 419), here = pupil(scene).filter((a) => a.zone === 'yard');
    expect(here.length).toBeGreaterThan(10); expect(here.every((a) => a.bag)).toBe(true);
    let bus = false; run(s, 420, 560, scene, (_, sc) => { if (sc.fleet.some((v) => v.kind === 'xe_buyt' && v.aboard.length > 0)) bus = true; }); expect(bus).toBe(true); expect(pupil(scene).every((a) => a.zone === 'away')).toBe(true);
  });
  it('lao động thì quét sân, phụ đạo thì ngồi trong lớp có thầy cô', () => {
    const at = (id: 'lao_dong' | 'phu_dao', m: number) => { const sc = new ActorSystem(); sc.sync({ ...base, date: '2026-10-11', trips: [{ id, date: '2026-10-11' }], students: base.students.map((p) => ({ ...p, mastery: p.mastery.map(() => 4) })) }, m); return sc; };
    expect(at('lao_dong', 500).actors.filter((a) => a.pose === 'sweep').length).toBeGreaterThan(3); const room = at('phu_dao', 520); expect(pupil(room).filter((a) => a.pose === 'sit_back').length).toBeGreaterThan(8); expect(room.actors.some((a) => a.kind === 'teacher' && a.pose === 'teach')).toBe(true);
  });
});

describe('lớp học tối', () => {
  it('mở lớp không trùng giáo viên, phòng, buổi của học sinh', () => {
    const more = openNight({ ...night }, { subject: 'toan', grade: 10, days: 't35', paid: false }); expect(more.ok).toBe(true);
    expect(nightProblem(night, { subject: 'toan', grade: 10, days: 't246', paid: true })).toContain('mở rồi'); expect(nightProblem(night, { subject: 'toan', grade: 12, days: 't35', paid: true })).toContain('khối 12');
    const all = enroll({ ...more.state, rooms: [...more.state.rooms, { ...more.state.rooms.find((r) => r.classId)!, id: 'p2' }], nightClasses: [...more.state.nightClasses, { ...more.state.nightClasses[0]!, id: 'toi-9', subject: 'van', teacherId: 'x', roomId: 'p2' }] }).nightClasses;
    for (const a of all) for (const b of all) if (a.id < b.id && NIGHT_DAYS[a.days].days.some((d) => NIGHT_DAYS[b.days].days.includes(d))) { expect(a.students.filter((id) => b.students.includes(id))).toHaveLength(0); expect(a.teacherId).not.toBe(b.teacherId); }
  });
  it('tự đăng ký theo gia cảnh, tính nết, điểm môn và đèn nguyện vọng', () => {
    const s: Student = { ...base.students[0]!, traits: [], mastery: base.students[0]!.mastery.map(() => 6), family: { ...base.students[0]!.family, backgroundId: 'binh_di' as const } }, toan = { subject: 'toan' as const, paid: true }, want = (p: Partial<Student>, n: { subject: 'toan'; paid: boolean } = toan) => nightInterest({ ...s, ...p }, n, '2026-10-05');
    expect(want({ mastery: s.mastery.map(() => 4) })).toBeGreaterThan(want({})); expect(want({ traits: ['ap_luc_gia_dinh'] })).toBeGreaterThan(want({})); expect(want({ traits: ['thong_minh_luoi'] })).toBeLessThan(want({}));
    const poor = { family: { ...s.family, backgroundId: 'vuot_kho' as const } }; expect(want(poor)).toBeLessThan(want({})); expect(want(poor, { subject: 'toan', paid: false })).toBeGreaterThan(want(poor));
    const senior = ownWishes({ ...s, classId: '12A1', potential: { ...s.potential, lean: 'tu_nhien' } }, base, 2027); expect(want({ wishes: senior })).toBeGreaterThan(want({}));
  });
  it('tối có lớp về x1, đeo cặp tới, 21:00 tan rồi về hết; học vào hơn, thân hơn', () => {
    const start = bellsOf(night).night; expect(nightStage(night, start - 10)).toBe('toi'); expect(nightStage(night, start + 10)).toBe('hoc'); expect(autoSpeed(night, start + 10)?.speed).toBe(1); expect(autoSpeed({ ...night, date: '2026-10-06' }, start + 10)?.speed).toBe(100); expect(nightStage({ ...night, date: '2027-04-30' }, start)).toBeNull();
    const [session] = nightsToday(night), ids = new Set(session!.students.map((s) => s.id)); let worn = 0;
    const scene = run(night, start - 60, start + 12, undefined, (_, sc) => { for (const a of pupil(sc)) if (a.zone === 'walk' && ids.has(a.personId) && a.bag) worn++; }); expect(worn).toBeGreaterThan(0);
    const seated = pupil(scene).filter((a) => a.zone === `room:${session!.room.id}` && a.route.length === 0); expect(seated.length).toBe(ids.size); expect(seated.every((a) => !a.bag)).toBe(true); expect(scene.actors.find((a) => a.personId === session!.teacher.id)?.pose).toBe('teach'); expect(new Set(seated.map((a) => `${a.x}|${a.y}`)).size).toBe(ids.size);
    run(night, start + 12, 1294, scene); expect(scene.actors.filter((a) => a.zone !== 'away').map((a) => a.zone)).toEqual([]);
    const done = finishNight(night).state, i = 0; expect(done.students.filter((s, k) => s.mastery[i]! > night.students[k]!.mastery[i]!).length).toBe(ids.size); expect(done.nightClasses[0]!.sessions).toBe(1);
  });
  it('dạy đủ buổi trong tuần khi chơi thật; đầu tháng đăng ký lại; mất thầy cô thì lớp nghỉ; lưu mở lại nguyên vẹn', () => {
    const later = playUntil(night, '2026-10-13'), absent = night.students.filter((s) => isAbsent(night, s)).length; expect(absent).toBeGreaterThanOrEqual(0); expect(later.nightClasses[0]!.sessions).toBe(4);
    expect(refreshNight({ ...night, teachers: [] }).nightClasses).toHaveLength(0); const back = parseSave(serialize(later)); if (!back.ok) throw new Error(back.errors.join()); expect(back.data.school.nightClasses).toEqual(later.nightClasses); expect(NIGHT_END).toBe(1260);
  });
});
