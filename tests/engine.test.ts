import { describe, expect, it } from 'vitest';
import { GAME_CONFIG } from '../src/config/gameConfig';
import { EVENTS } from '../src/data/events';
import { ROOM_DEFS } from '../src/data/rooms';
import { admissionApplicants, admissionReminder, skipAdmission, submitAdmission } from '../src/engine/academicYear';
import { newRng } from '../src/engine/rng';
import { admissionCapacity } from '../src/engine/summer';
import { buildRoom, demolishRoom, openSlots, placementProblem, roomTypeProblem, slotProblem, upgradeRoom } from '../src/engine/building';
import { advanceTime, blockReason, skipSummer, skipToTomorrow } from '../src/engine/dayEngine';
import { enqueueEvent, getEvent, resolveEvent } from '../src/engine/eventsEngine';
import { levelUpStatus, upgradeSchool } from '../src/engine/progression';
import { dismissTeacher } from '../src/engine/staff';
import { parseSave, serialize } from '../src/engine/storage';
import { getSlot } from '../src/engine/worldLayout';
import { answer, makeSchool, playUntil } from './helpers';
import type { SchoolState } from '../src/types';

describe('thời gian', () => {
  it('nhảy một lần hay chia nhỏ đều cho cùng kết quả', () => {
    const start = makeSchool();
    const run = (chunk: number) => { let s = start; for (let t = 0; t < 1800; t += chunk) s = advanceTime(s, chunk).state; return s; };
    const a = run(5), b = run(60);
    expect(a.date).toBe(b.date);
    expect(a.minuteOfDay).toBeCloseTo(b.minuteOfDay, 6);
    expect(a.fund).toBe(b.fund);
    expect(a.students.map((s) => s.mastery.map((m) => Math.round(m * 1e6)))).toEqual(b.students.map((s) => s.mastery.map((m) => Math.round(m * 1e6))));
  });

  it('x1 trôi đúng một phút mỗi giây, ngày nghỉ cũng vậy', () => {
    const s = makeSchool();
    expect(advanceTime(s, 1).state.minuteOfDay - s.minuteOfDay).toBeCloseTo(1, 6);
    const lesson = { ...s, date: '2026-09-07', minuteOfDay: 500 };
    expect(advanceTime(lesson, 20).state.minuteOfDay).toBeCloseTo(520, 6);
  });

  it('Qua ngày mới đưa tới đúng sáng hôm sau', () => {
    const s = { ...makeSchool(), date: '2026-09-07', minuteOfDay: 700 };
    const next = skipToTomorrow(s).state;
    if (next.eventQueue.length === 0) {
      expect(next.date).toBe('2026-09-08');
      expect(next.minuteOfDay).toBeCloseTo(GAME_CONFIG.dayStartMinute, 2);
    }
    else expect(next.date).toBe('2026-09-07');
  });

  it('một năm học thu đúng 9 kỳ học phí, trả lương từng tháng, thi đủ kỳ', () => {
    const s = playUntil(makeSchool(), '2027-06-20');
    const dates = (category: string) => new Set(s.ledger.filter((l) => l.category === category).map((l) => l.date.slice(0, 7)));
    expect(dates('hoc_phi').size).toBe(9);
    expect(dates('luong').size).toBe(9);
    expect(s.students.every((x) => x.records.length === 1 && x.records[0]!.average > 0)).toBe(true);
  });

  it('mỗi học sinh giữ cá tính riêng sau một năm', () => {
    const s = playUntil(makeSchool(), '2027-05-20');
    const spread = (values: number[]) => Math.max(...values) - Math.min(...values);
    expect(spread(s.students.map((x) => x.conduct))).toBeGreaterThan(8);
    expect(spread(s.students.map((x) => x.mastery[0]!))).toBeGreaterThan(0.8);
  });

  it('qua nhanh mùa hè vẫn trả đủ ba tháng lương và lớp 10A1 lên 11A1', () => {
    const june = buildRoom({ ...playUntil(makeSchool(), '2027-06-05'), fund: 5e8 }, 'phong_hoc', 't3-2').state;
    let result = skipSummer(june);
    // Sự kiện hè và hạn chốt tuyển sinh đều dừng việc tua nhanh để hỏi người chơi.
    for (let guard = 0; blockReason(result.state) && guard < 20; guard++) {
      const s = result.state;
      result = skipSummer(blockReason(s) === 'admission' ? skipAdmission(s).state : answer(s));
    }
    const s = result.state;
    expect(s.date).toBe('2027-09-01');
    expect(s.ledger.filter((l) => l.category === 'luong' && l.date > '2027-06-04' && l.date < '2027-09-01')).toHaveLength(3);
    expect(s.students).toHaveLength(june.students.length);
    expect(s.students.every((x) => x.classId === '11A1')).toBe(true);
    expect(s.rooms.some((r) => r.classId === '11A1')).toBe(true);
  });

  it('quỹ âm 30 ngày liên tiếp thì đóng cửa', () => {
    const s = playUntil({ ...makeSchool(), fund: -900_000_000 }, '2026-12-01');
    expect(s.gameOver).toBe(true);
    expect(s.counters.consecutiveNegativeDays).toBe(GAME_CONFIG.bankruptcyDays);
    expect(advanceTime(s, 100).state.date).toBe(s.date);
  });

  it('đếm ngày âm quỹ về 0 khi quỹ dương trở lại', () => {
    const low = playUntil({ ...makeSchool(), fund: -900_000_000 }, '2026-09-15');
    expect(low.counters.consecutiveNegativeDays).toBeGreaterThan(5);
    expect(playUntil({ ...low, fund: 100_000_000 }, '2026-09-17').counters.consecutiveNegativeDays).toBe(0);
  });
});

describe('tiếng trống trường', () => {
  it('bản tin chỉ báo tiết mấy, ra chơi, nghỉ trưa, tan học cho cả trường', () => {
    const day = (date: string): string[] => {
      let state: SchoolState = { ...playUntil(makeSchool(), date, 5), minuteOfDay: 400 };
      const heard: string[] = [];
      while (state.date === date) {
        if (state.eventQueue.length > 0) { state = { ...state, eventQueue: [] }; continue; }
        const step = advanceTime(state, 5);
        heard.push(...step.feed.filter((f) => f.icon === 'lop').map((f) => f.text));
        if (step.state === state) break;
        state = step.state;
      }
      return heard;
    };
    expect(day('2026-09-08')).toEqual(['Truy bài đầu giờ', 'Bắt đầu tiết 1', 'Hết tiết 1, giải lao 5 phút rồi vào tiết 2', 'Bắt đầu tiết 2', 'Ra chơi', 'Bắt đầu tiết 3', 'Hết tiết 3, giải lao 5 phút rồi vào tiết 4', 'Bắt đầu tiết 4', 'Bắt đầu tiết 5', 'Tan học']);
    expect(day('2026-09-09').slice(-4)).toEqual(['Nghỉ trưa, lớp không có phụ đạo ra về', 'Phụ đạo chiều, tiết 1', 'Phụ đạo chiều, tiết 2', 'Tan học']);
  });
});

describe('xây dựng và cấp trường', () => {
  it('Tầng 1 chỉ có hai nhà xe, Tầng 2 có phòng Hiệu trưởng, phòng giáo viên, nhà vệ sinh thầy cô; Tầng 3 có lớp 10A1, nhà vệ sinh học sinh', () => {
    expect(makeSchool().rooms.map((r) => [r.slot, r.type])).toEqual([['t2-1', 'phong_hieu_truong'], ['t2-2', 'phong_giao_vien'], ['t1-2', 'lan_xe'], ['t3-3', 'nha_ve_sinh'], ['t3-1', 'phong_hoc'], ['t1-3', 'lan_xe_gv'], ['t3-4', 'nha_ve_sinh'], ['t2-3', 'nha_ve_sinh'], ['t2-4', 'nha_ve_sinh']]);
    expect(makeSchool().rooms.find((r) => r.type === 'phong_hoc')!.classId).toBe('10A1');
  });

  it('có sẵn ba tầng, xây được phòng học ở Tầng 3 ngay từ Cấp 1; ngoài khung và Tầng 1 thì không', () => {
    const s = { ...makeSchool(), fund: 5e9 };
    expect(buildRoom(s, 'phong_hoc', 't3-2').ok).toBe(true);
    expect(buildRoom(s, 'phong_hoc', 't1-5').message).toContain('Tầng 1 chỉ có sảnh');
    expect(buildRoom({ ...s, rooms: s.rooms.filter((r) => r.type !== 'lan_xe') }, 'lan_xe', 't1-1').message).toContain('sảnh chính');
    expect(slotProblem(s, getSlot('t4-1'))).toBe('Cần xây thêm tầng trước.');
    expect(slotProblem(s, getSlot('t1-6'))).toBe('Cần mở rộng sang phải trước.');
    const full = { ...s, rooms: [...s.rooms, { ...s.rooms[0]!, id: 'a', type: 'phong_hoc' as const, slot: 't3-2' }, { ...s.rooms[0]!, id: 'b', type: 'phong_hoc' as const, slot: 't3-5' }] };
    expect(roomTypeProblem(full, 'phong_hoc')).toContain('tối đa 1 lớp mỗi khối');
  });

  it('xây trừ tiền, nâng bậc và thanh lý hoạt động, không ghi đè ô có phòng', () => {
    const s = { ...makeSchool(), fund: 5e9, level: 20 };
    const slot = openSlots(s).find((x) => placementProblem(s, 'can_tin', x) === null)!;
    const built = buildRoom(s, 'can_tin', slot.id).state;
    expect(built.fund).toBe(s.fund - ROOM_DEFS.can_tin.levels[0]!.cost);
    expect(buildRoom(built, 'thu_vien', slot.id).ok).toBe(false);
    const room = built.rooms.find((r) => r.type === 'can_tin')!;
    expect(upgradeRoom(built, room.id).state.rooms.find((r) => r.id === room.id)!.level).toBe(2);
    expect(demolishRoom(built, room.id).state.rooms).toHaveLength(s.rooms.length);
    expect(demolishRoom(built, built.rooms.find((r) => r.classId)!.id).ok).toBe(false);
  });

  it('lên Cấp 2 phải nâng đủ bốn nhà vệ sinh và nhà xe học sinh', () => {
    const s = makeSchool(), rich = { ...s, fund: 9e8 }, ask = (x: typeof s) => levelUpStatus(x).conditions.find((c) => c.label.includes('vệ sinh'))!;
    const toilets = rich.rooms.filter((r) => r.type === 'nha_ve_sinh'), shed = rich.rooms.find((r) => r.type === 'lan_xe')!, raise = (ids: string[]) => ids.reduce((x, id) => upgradeRoom(x, id).state, rich as typeof s);
    expect(toilets).toHaveLength(4);
    expect(ask(rich)).toMatchObject({ label: 'Cả bốn nhà vệ sinh và Nhà xe học sinh đạt bậc 2', display: '0 / 5', ok: false });
    expect(ask(raise([toilets[0]!.id, shed.id]))).toMatchObject({ display: '2 / 5', ok: false });
    expect(ask(raise(toilets.map((r) => r.id)))).toMatchObject({ display: '4 / 5', ok: false });
    expect(ask(raise([...toilets.map((r) => r.id), shed.id]))).toMatchObject({ display: '5 / 5', ok: true });
    // Trường từ bản cũ mới có một nhà vệ sinh dùng chung thì chỉ cần nâng phòng ấy.
    const old = { ...rich, rooms: rich.rooms.filter((r) => r.type !== 'nha_ve_sinh' || r.id === toilets[0]!.id) };
    expect(ask(old)).toMatchObject({ label: 'Nhà vệ sinh và Nhà xe học sinh đạt bậc 2', display: '0 / 2' });
  });

  it('chưa đủ điều kiện thì không nâng cấp, đủ thì trừ phí đúng', () => {
    const s = makeSchool();
    expect(upgradeSchool(s).ok).toBe(false);
    const rich = { ...s, fund: 9e8 };
    const wc = rich.rooms.filter((r) => r.type === 'nha_ve_sinh' || r.type === 'lan_xe').reduce((all, r) => upgradeRoom(all, r.id).state, rich);
    const ready = { ...wc, reputation: 90, happiness: 80, fund: 9e8, counters: { ...s.counters, schoolDays: 300 } };
    const status = levelUpStatus(ready);
    expect(status.ready).toBe(true);
    const up = upgradeSchool(ready).state;
    expect(up.level).toBe(2);
    expect(up.fund).toBe(ready.fund - status.cost);
  });
});

describe('tuyển sinh, nhân sự, sự kiện', () => {
  it('thiếu phòng thì chỉ nhắc nhở; xây xong là mở tuyển sinh ngay', () => {
    const july = playUntil(makeSchool(), '2027-07-02');
    expect(july.admission?.year).not.toBe(2027);
    expect(admissionCapacity(july).seats).toBe(0);
    expect(admissionReminder(july)).toBe('Cần xây thêm 1 phòng học trước 05/08 để mở tuyển sinh khối 10.');
    const bigger = playUntil(buildRoom({ ...july, fund: 5e8 }, 'phong_hoc', 't3-2').state, '2027-07-03');
    expect(bigger.admission?.status).toBe('open');
    const { seats } = admissionCapacity(bigger);
    expect(seats).toBeGreaterThan(0);
    const accepted = submitAdmission(bigger, admissionApplicants(bigger).slice(0, seats).map((a) => a.id)).state;
    const s = playUntil(accepted, '2027-09-03');
    expect(new Set(s.students.map((x) => x.classId))).toEqual(new Set(['10A1', '11A1']));
    expect(new Set(s.students.map((x) => x.id)).size).toBe(s.students.length);
  });

  it('GVCN nghỉ việc thì lớp có chủ nhiệm mới ngay', () => {
    const s = makeSchool();
    const next = dismissTeacher(s, s.teachers.find((t) => t.homeroomClass)!.id).state;
    expect(next.teachers.filter((t) => t.homeroomClass === '10A1')).toHaveLength(1);
  });

  it('hai sự kiện cùng lúc xếp hàng, thời gian đứng yên tới khi giải quyết xong', () => {
    const s = makeSchool();
    const pair = { studentIds: s.students.slice(0, 2).map((x) => x.id), teacherIds: [] };
    let queued = enqueueEvent(s, { eventId: 'tin_don_thich_nhau', ...pair });
    queued = enqueueEvent(queued, { eventId: 'tin_don_thich_nhau', ...pair });
    queued = enqueueEvent(queued, { eventId: EVENTS.find((e) => e.id !== 'tin_don_thich_nhau')!.id, ...pair, teacherIds: [s.teachers[0]!.id] });
    expect(queued.eventQueue).toHaveLength(2);
    expect(advanceTime(queued, 60).state.date).toBe(s.date);
    const done = resolveEvent(queued, getEvent(queued.eventQueue[0]!.eventId).choices[0]!, newRng(queued, 1)).state;
    expect(done.eventQueue.length).toBe(queued.eventQueue.length - 1);
  });
});

describe('lưu trữ', () => {
  it('xuất rồi nhập lại cho đúng dữ liệu cũ', () => {
    const s = playUntil(makeSchool(), '2026-10-20');
    const back = parseSave(serialize(s));
    if (!back.ok) throw new Error(back.errors.join());
    // Số lẻ được làm tròn khi lưu; lưu lần hai phải giống hệt lần một.
    const again = parseSave(serialize(back.data.school));
    expect(again.ok && again.data.school).toEqual(back.data.school);
    expect(back.data.school.students.map((x) => x.books)).toEqual(s.students.map((x) => x.books));
    expect({ ...back.data.school, students: [], admission: null }).toEqual({ ...s, students: [], admission: null });
  });

  it('bản lưu cũ còn danh sách nhiệm vụ vẫn mở được', () => {
    const old = JSON.parse(serialize(makeSchool())) as { school: Record<string, unknown> };
    old.school.claimedQuests = ['nv_1'];
    expect(parseSave(JSON.stringify(old)).ok).toBe(true);
  });

  it('từ chối JSON hỏng, sai phiên bản, thiếu hoặc sai kiểu dữ liệu', () => {
    const good = JSON.parse(serialize(makeSchool())) as { version: number; school: Record<string, unknown> };
    const bad = ['{', 'null', '[]', '{}', JSON.stringify({ ...good, version: 9 }), JSON.stringify({ ...good, school: { ...good.school, students: 'x' } }), JSON.stringify({ ...good, school: { ...good.school, fund: 'nhiều' } }), JSON.stringify({ ...good, school: { ...good.school, rooms: [{}] } })];
    for (const text of bad) { const r = parseSave(text); expect(r.ok, text.slice(0, 40)).toBe(false); if (!r.ok) expect(r.errors.length).toBeGreaterThan(0); }
  });
});
