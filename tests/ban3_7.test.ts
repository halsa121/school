import { describe, expect, it } from 'vitest';
import { GAME_CONFIG } from '../src/config/gameConfig';
import { CONFESSION_TEMPLATES } from '../src/data/confessions';
import { ROOM_DEFS, cooled } from '../src/data/rooms';
import { ActorSystem } from '../src/engine/actors';
import { bellsOf } from '../src/engine/bells';
import { buildRoom, expandGrounds, placementProblem, roomTypeProblem } from '../src/engine/building';
import { runContest } from '../src/engine/contests';
import { CONTESTS } from '../src/data/contests';
import { happinessTarget, reputationTarget, sportJoy } from '../src/engine/dayEngine';
import { coolingCost } from '../src/engine/economy';
import { gateLoad, gateOpen, gateRush, gatesOf, lateToday, setGateMode, stuckAtGate, truancy } from '../src/engine/gates';
import { heatShare, isAbsent, sportPower } from '../src/engine/learning';
import { checkCondition } from '../src/engine/progression';
import { newRng } from '../src/engine/rng';
import { parseSave, serialize } from '../src/engine/storage';
import { dayKindOf } from '../src/engine/timetable';
import { stallSpots } from '../src/engine/vendors';
import { isHot, isRaining, weatherToday } from '../src/engine/weather';
import { SLOTS, YARD_SLOT, columnX, getSlot, stairBays, worldWidth } from '../src/engine/worldLayout';
import type { ClassId, Room, RoomLevel, RoomTypeId, SchoolState, Student, Worker } from '../src/types';
import { addDays } from '../src/utils/date';
import { fullDays, makeSchool } from './helpers';

const base: SchoolState = { ...fullDays(makeSchool()), date: '2026-09-09' };
const guard = (i: number): Worker => ({ id: `bv${i}`, fullName: 'Trần Văn Bền', surname: 'Trần', givenName: 'Bền', gender: 'nam', birthDate: '1980-01-01', role: 'bao_ve', skill: 70, attitude: 'nhiet_tinh', monthlySalary: 6e6, joinedOn: '2026-08-01' }) as unknown as Worker;
const room = (type: RoomTypeId, slot: string, level: RoomLevel = 1): Room => ({ id: `${type}-${slot}`, type, level, slot, classId: null, builtOn: '2026-08-01' });
const crowd = (s: SchoolState, n: number): SchoolState => ({ ...s, students: Array.from({ length: n }, (_, i): Student => { const m = s.students[i % s.students.length] as Student; return { ...m, id: `${m.id}_${i}` }; }) });
/** Trường dài 16 ô, tám lớp ở hai đầu, hai cổng phụ. */
const wide: SchoolState = (() => {
  const model = base.rooms.find((r) => r.type === 'phong_hoc') as Room, seats = base.seating[model.classId as ClassId] ?? [];
  const copies = ['t2-5', 't2-9', 't2-10', 't2-13', 't2-14', 't3-13', 't3-14', 't2-15'].map((slot, i) => ({ slot, n: i + 2, classId: `10A${i + 2}` as ClassId }));
  return {
    ...base, level: 16, fund: 9e9, grounds: { floors: 4, columns: 16 }, workers: [guard(1), guard(2), guard(3)],
    rooms: [...base.rooms, ...copies.map(({ slot, n, classId }) => ({ ...model, id: `lop_${n}`, slot, classId })), room('cong_phu', 't1-8', 5), room('cong_phu', 't1-12', 5)],
    students: [...base.students, ...copies.flatMap(({ n, classId }) => base.students.map((s) => ({ ...s, id: `${s.id}_${n}`, classId })))],
    timetables: { ...base.timetables, ...Object.fromEntries(copies.map(({ classId }) => [classId, base.timetables[model.classId as ClassId] ?? []])) },
    seating: { ...base.seating, ...Object.fromEntries(copies.map(({ n, classId }) => [classId, seats.map((id) => (id ? `${id}_${n}` : id))])) },
  };
})();
const oneGate: SchoolState = { ...wide, rooms: wide.rooms.filter((r) => r.type !== 'cong_phu') };
const findDay = (s: SchoolState, ok: (s: SchoolState) => boolean): SchoolState => { for (let i = 0; i < 700; i++) { const next = { ...s, date: addDays(s.date, i) }; if (dayKindOf(next.date, false) === 'school' && ok(next)) return next; } throw new Error('Không có ngày phù hợp'); };
const wetAtGate = (s: SchoolState) => { const w = weatherToday(s), b = bellsOf(s); return isRaining(w, b.review) && w.heavy; };

describe('dồn ứ cổng trường', () => {
  it('trường nhỏ thông thoáng; quá sức một cổng hoặc dãy nhà quá dài thì ùn, có cổng phụ thì hết', () => {
    expect(gateLoad({ ...base, students: base.students }).jam).toBe(0);
    const dry = findDay(crowd(base, 180), (s) => weatherToday(s).rain === null);
    expect(gateLoad(dry).jam).toBeGreaterThan(0); expect(gateLoad(dry).causes).toContain('quá đông cho số cổng');
    const long = { ...crowd(dry, 120), grounds: { floors: 3, columns: 14 } };
    expect(gateLoad({ ...long, grounds: base.grounds }).jam).toBe(0); expect(gateLoad(long).jam).toBeGreaterThan(0);
    const calm = { ...wide, date: dry.date }; expect(gateLoad(calm).jam).toBe(0); expect(gateLoad({ ...oneGate, date: dry.date }).jam).toBeGreaterThan(0);
  });
  it('mưa lớn, dắt xe qua cổng, hàng rong đông, thiếu bảo vệ đều làm cổng chậm hơn', () => {
    const s = { ...crowd(base, 150), level: 5, workers: [guard(1)], date: findDay(base, (x) => weatherToday(x).rain === null).date }, p = gateLoad(s).pressure;
    expect(gateLoad({ ...s, workers: [] }).pressure).toBeGreaterThan(p);
    expect(gateLoad({ ...s, policies: { ...s.policies, cong_truong: 'long' } }).pressure).toBeLessThan(p);
    expect(gateLoad({ ...s, policies: { ...s.policies, hang_rong: 'han_che' } }).pressure).toBeLessThan(p);
    const storm = findDay({ ...s, place: { provinceId: '48', ward: 0 } }, wetAtGate); expect(gateLoad(storm).pressure).toBeGreaterThan(p * 1.1); expect(gateLoad(storm).causes).toContain('mưa lớn');
  });
  it('hôm ùn: có em vào trễ oan, Hạnh phúc và Truyền miệng chỉ giảm chứ không tăng, thỉnh thoảng có bài than', () => {
    const s = { ...oneGate, wordOfMouth: 5 }, { jam } = gateLoad(s), out = gateRush(s);
    expect(jam).toBeGreaterThan(0.3);
    expect(out.state.happiness).toBeLessThan(s.happiness); expect(out.state.wordOfMouth).toBeLessThan(5); expect(out.state.gateJam?.date).toBe(s.date);
    const stuck = s.students.filter((x) => stuckAtGate(s, jam, x)); expect(stuck.length).toBeGreaterThan(0); expect(stuck.every((x) => lateToday(s, jam, x))).toBe(true);
    expect(s.students.some((x) => stuckAtGate(s, 0, x))).toBe(false);
    let posts = 0, now = s as SchoolState; for (let i = 0; i < 60; i++) { now = gateRush({ ...now, date: addDays(s.date, i) }).state; posts = now.confessions.filter((c) => c.templateId === 'don_cong').length; }
    expect(posts).toBeGreaterThan(0); expect(posts).toBeLessThan(7);
    expect(CONFESSION_TEMPLATES.some((t) => t.id === 'don_cong')).toBe(true);
  });
});

describe('cổng phụ', () => {
  it('mở từ Cấp 6 ở Tầng 1, cổng thứ hai cần 16 ô ngang, không có cổng thứ ba', () => {
    const s = { ...base, level: 6, fund: 9e9, grounds: { floors: 3, columns: 9 } };
    expect(roomTypeProblem({ ...s, level: 5 }, 'cong_phu')).toContain('Cấp 6');
    expect(placementProblem(s, 'cong_phu', getSlot('t2-8'))).toContain('Tầng 1'); expect(placementProblem(s, 'cong_phu', getSlot('t1-8'))).toBeNull();
    const built = buildRoom(s, 'cong_phu', 't1-8'); expect(built.ok).toBe(true); expect(built.message).toContain('Bảo vệ');
    expect(roomTypeProblem(built.state, 'cong_phu')).toContain('16');
    const longer = { ...built.state, level: 15, grounds: { floors: 3, columns: 16 } }; expect(roomTypeProblem(longer, 'cong_phu')).toBeNull();
    expect(roomTypeProblem(buildRoom(longer, 'cong_phu', 't1-12').state, 'cong_phu')).toContain('hai cổng phụ');
  });
  it('hai chế độ mở; mỗi cổng một bảo vệ, thiếu thì cảnh báo và trốn tiết nhiều hơn', () => {
    const side = gatesOf(wide)[1]!, b = bellsOf(wide), id = side.id;
    expect(gatesOf(wide).every((g) => g.guarded)).toBe(true);
    expect([b.review - 20, b.morning[2]![0], b.leave + 5].map((m) => gateOpen(wide, side, m, false))).toEqual([true, false, true]);
    const all = setGateMode(wide, id, 'suot_ngay').state; expect(gateOpen(all, gatesOf(all)[1]!, b.morning[2]![0], false)).toBe(true);
    expect(truancy(all)).toBeGreaterThan(truancy(wide)); expect(happinessTarget(all)).toBeGreaterThan(happinessTarget(wide));
    const thin = { ...wide, workers: [guard(1)], date: '2026-09-14' }; expect(gatesOf(thin).filter((g) => !g.guarded)).toHaveLength(2); expect(truancy(thin)).toBeGreaterThan(truancy(wide) * 2);
    expect(gateLoad(thin).capacity).toBeLessThan(gateLoad(wide).capacity); expect(gateRush(thin).feed[0]?.text).toContain('chưa có Bảo vệ');
    expect(setGateMode(wide, 'chinh', 'cao_diem').ok).toBe(false);
  });
  it('mỗi người đi cổng gần lớp mình, tới đủ trước tiết 1; Đội Xung kích và hàng rong chia đều', () => {
    const s = { ...wide, date: findDay(wide, (x) => weatherToday(x).rain === null).date }, b = bellsOf(s), scene = new ActorSystem(), used = new Map<string, number>(), watch = new Set<number>(), gates = gatesOf(s).map((g) => g.x);
    const start = b.morning[0]![0];
    for (let t = 0; t < (start + 5 - 375) * 12; t++) {
      scene.sync(s, 375 + t / 12); scene.step(1 / 12, s);
      if (t % 4 === 0) for (const a of scene.actors) {
        const way = used.has(a.personId) ? undefined : a.route.find((w) => w.zone === 'walk' && w.y === 716 && gates.includes(w.x)); if (way && a.task !== 'xung_kich' && a.task !== 'truc_cong') used.set(a.personId, way.x);
        if (a.task === 'xung_kich' && a.route.length === 0) watch.add(gates.reduce((best, x) => (Math.abs(x - a.x) < Math.abs(best - a.x) ? x : best)));
      }
    }
    expect(watch.size).toBe(3);
    const count = gates.map((x) => [...used.values()].filter((g) => g === x).length); expect(Math.min(...count)).toBeGreaterThan(5);
    const { jam } = gateLoad(s), here = s.students.filter((x) => !isAbsent(s, x) && !lateToday(s, jam, x)).map((x) => x.id), seated = new Set(scene.actors.filter((a) => a.zone !== 'away' && a.zone !== 'walk').map((a) => a.personId));
    expect(here.filter((id) => !seated.has(id))).toEqual([]);
    const spots = stallSpots(s).map((p) => gates.reduce((best, x) => (Math.abs(x - p.x) < Math.abs(best - p.x) ? x : best))); expect(new Set(spots).size).toBe(3);
    expect(stallSpots(s)).toHaveLength(5); expect(stallSpots(base).every((p) => p.x < 600)).toBe(true);
    // Tan học: không ai kẹt lại, người dùng cổng phụ về theo đầu đường bên phải.
    let right = 0; for (let t = 0; t < 110 * 12; t++) { const m = b.leave - 30 + t / 12; scene.sync(s, m); scene.step(1 / 12, s); }
    for (const a of scene.actors) if (a.x > worldWidth(s.grounds)) right++;
    expect(scene.actors.filter((a) => a.zone !== 'away').length).toBe(0); expect(right).toBeGreaterThan(0);
  }, 40_000);
});

describe('điều hòa từ bậc 6', () => {
  it('trên 35°C phòng từ bậc 6 không bị trừ gì; mùa nóng trả thêm tiền điện, mùa lạnh thì không', () => {
    const hot = findDay({ ...base, date: '2027-04-01' }, (s) => isHot(weatherToday(s))), at = (level: RoomLevel): SchoolState => ({ ...hot, rooms: hot.rooms.map((r) => ({ ...r, level })) });
    const drop = (level: RoomLevel) => happinessTarget({ ...at(level), date: hot.date }) - happinessTarget({ ...at(level), date: '2026-09-09' });
    expect(drop(5)).toBeLessThan(drop(6)); expect(heatShare(at(5), 'phong_giao_vien')).toBeLessThan(1); expect(heatShare(at(6), 'phong_giao_vien')).toBe(1);
    expect(coolingCost(at(5).rooms, 6)).toBe(0); expect(coolingCost(at(6).rooms, 6)).toBeGreaterThan(0); expect(coolingCost(at(6).rooms, 12)).toBe(0);
    expect(cooled({ type: 'san_the_duc', level: 9 })).toBe(false); expect(cooled({ type: 'thu_vien', level: 6 })).toBe(true); expect(cooled({ type: 'thu_vien', level: 5 })).toBe(false);
  });
});

describe('chín phòng chức năng mới và Nhà Thể chất', () => {
  const NEW: [RoomTypeId, number][] = [['phong_doan', 6], ['phong_giao_vu', 7], ['phong_quoc_phong', 8], ['phong_phat_thanh', 9], ['phong_tam_ly', 10], ['phong_doi_tuyen', 11], ['xuong_cong_nghe', 12], ['vuon_sinh_hoc', 13], ['phong_truyen_thong', 14]];
  const ready: SchoolState = {
    ...base, level: 20, fund: 9e10, reputation: 60, grounds: { floors: 4, columns: 12 }, accreditation: { status: 'dat', on: '2026-09-01' },
    counters: { ...base.counters, cohorts: [{ year: 2029 } as unknown as SchoolState['counters']['cohorts'][number]] },
    rooms: [...base.rooms, room('lab_tin', 't2-2', 5), room('san_the_duc', YARD_SLOT.id, 7)],
    students: base.students.map((s, i) => (i === 0 ? { ...s, classId: '11A1' as ClassId, awards: [{ date: '2026-09-02', title: 'Giải Nhì môn Toán, kỳ thi Học sinh Giỏi Thành phố' }] } : s)),
  };
  it('mỗi phòng 10 bậc, mở đúng cấp trường', () => {
    for (const [type, level] of NEW) { expect(ROOM_DEFS[type].levels).toHaveLength(10); expect(ROOM_DEFS[type].levels[0]!.requiredSchoolLevel, type).toBe(level); expect(ROOM_DEFS[type].functional).toBe(true); expect(roomTypeProblem({ ...ready, level: level - 1 }, type), type).toContain(`Cấp ${level}`); expect(roomTypeProblem({ ...ready, level }, type), type).toBeNull(); }
  });
  it('điều kiện riêng của từng phòng', () => {
    const no = (type: RoomTypeId, change: Partial<SchoolState>) => expect(roomTypeProblem({ ...ready, ...change }, type), type).not.toBeNull();
    no('phong_giao_vu', { students: base.students }); no('phong_phat_thanh', { reputation: 49 }); no('phong_tam_ly', { accreditation: { status: 'truot', on: null } }); no('phong_doi_tuyen', { students: ready.students.map((s) => ({ ...s, awards: [] })) });
    no('xuong_cong_nghe', { rooms: ready.rooms.map((r) => (r.type === 'lab_tin' ? { ...r, level: 4 } : r)) }); no('phong_truyen_thong', { counters: { ...ready.counters, cohorts: [] } }); no('nha_the_chat', { rooms: ready.rooms.map((r) => (r.type === 'san_the_duc' ? { ...r, level: 6 } : r)) });
  });
  it('Vườn chỉ ở tầng cao nhất và dời lên khi xây thêm tầng', () => {
    expect(placementProblem(ready, 'vuon_sinh_hoc', getSlot('t3-5'))).toContain('tầng cao nhất');
    const built = buildRoom(ready, 'vuon_sinh_hoc', 't4-5').state, taller = expandGrounds(built, 'floor'); expect(taller.ok).toBe(true); expect(taller.state.rooms.find((r) => r.type === 'vuon_sinh_hoc')?.slot).toBe('t5-5');
  });
  it('phòng nào cũng có tác dụng thật', () => {
    const add = (type: RoomTypeId): SchoolState => ({ ...ready, rooms: [...ready.rooms, room(type, 't3-5', 10)] });
    for (const type of ['phong_doan', 'phong_phat_thanh', 'phong_tam_ly', 'vuon_sinh_hoc'] as const) expect(happinessTarget(add(type)), type).toBeGreaterThan(happinessTarget(ready));
    expect(reputationTarget(add('phong_truyen_thong'))).toBeGreaterThan(reputationTarget(ready)); expect(truancy(add('phong_tam_ly'))).toBeLessThan(truancy(ready));
    const contest = CONTESTS.find((c) => c.weight >= 1)!, strong = (s: SchoolState): SchoolState => ({ ...s, students: s.students.map((x) => ({ ...x, mastery: x.mastery.map(() => 8.9) })) });
    const prizes = (s: SchoolState) => Array.from({ length: 12 }, (_, i) => runContest(strong(s), contest, newRng({ ...s, seed: i }, 14)).state.students.reduce((sum, x) => sum + x.awards.length, 0)).reduce((a, b) => a + b, 0);
    expect(prizes(add('phong_doi_tuyen'))).toBeGreaterThanOrEqual(prizes(ready));
  });
  it('Nhà Thể chất dựng từ Sân thể dục bậc 7, giữ bậc, hết sợ mưa nắng, vẫn tính là Sân thể dục', () => {
    expect(roomTypeProblem({ ...ready, level: 15 }, 'nha_the_chat')).toContain('Cấp 16');
    const out = buildRoom(ready, 'nha_the_chat', 't2-5'), gym = out.state; expect(out.ok).toBe(true); expect(ready.fund - gym.fund).toBeGreaterThan(5e8);
    expect(gym.rooms.find((r) => r.type === 'nha_the_chat')?.level).toBe(7); expect(gym.rooms.some((r) => r.type === 'san_the_duc')).toBe(false); expect(roomTypeProblem(gym, 'san_the_duc')).not.toBeNull();
    expect(checkCondition(gym, { metric: 'roomBuilt', room: 'san_the_duc' }).ok).toBe(true);
    const south = { ...ready, place: { provinceId: '48', ward: 0 } }, storm = findDay(south, wetAtGate), hot = findDay({ ...south, date: '2027-04-01' }, (s) => isHot(weatherToday(s))), minute = bellsOf(storm).review;
    for (const bad of [storm, hot]) { expect(sportPower(bad, minute)).toBeLessThan(1); expect(sportPower({ ...gym, place: south.place, date: bad.date }, minute)).toBe(GAME_CONFIG.sport.gym); expect(sportJoy({ ...gym, place: south.place, date: bad.date })).toBe(sportJoy(gym)); expect(sportJoy(bad)).toBeLessThan(sportJoy(gym)); }
  });
});

describe('bản lưu và mặt bằng', () => {
  it('bản lưu cũ chưa có cổng phụ vẫn mở được, bản mới giữ nguyên chế độ cổng', () => {
    const { gateModes: _g, gateJam: _j, ...old } = base, opened = parseSave(JSON.stringify({ ...JSON.parse(serialize(base)), school: old }));
    expect(opened.ok && opened.data.school.gateModes).toEqual({});
    const again = parseSave(serialize(setGateMode(wide, gatesOf(wide)[1]!.id, 'suot_ngay').state)); expect(again.ok && again.data.school.gateModes[gatesOf(wide)[1]!.id]).toBe('suot_ngay');
  });
  it('ô hẹp Tầng 1 nào cũng nằm ngoài gian cầu thang', () => {
    for (const s of SLOTS.filter((x) => x.floor === 1 && x.size === 'S')) for (const bay of stairBays({ floors: 2, columns: 20 })) expect(s.rect.x + s.rect.w <= bay || s.rect.x >= bay).toBe(true);
    expect(columnX(7)).toBeGreaterThan(600);
  });
});
