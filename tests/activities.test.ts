import { SIGHTS } from '../src/data/sights';
import { describe, expect, it } from 'vitest';
import { labourPlan } from '../src/engine/labourPlan';
import { TOOLS } from '../src/art/tools';
import { CORE_TASKS, PARENT_CHATS, REMIND_CHATS, TASKS, type TaskId } from '../src/data/activities';
import { ActorSystem, type Actor } from '../src/engine/actors';
import { GUEST_ID, dutyPair, gateTeacher, isDrillDay, parentScript, parentVisit, remindScript, taskScript } from '../src/engine/activities';
import { slipOf } from '../src/engine/classLife';
import { GAMES, HOOP, PASS, handsOf, winnerOf, type PlayGame } from '../src/engine/play';
import { lessonsAt } from '../src/engine/timetable';
import { isRaining, weatherToday } from '../src/engine/weather';
import { GRIP } from '../src/render/festive';
import type { Room, SchoolState } from '../src/types';
import { addDays } from '../src/utils/date';
import { makeSchool } from './helpers';

const room = (type: Room['type'], slot: string): Room => ({ ...base.rooms[0]!, id: type, type, slot, classId: null });
const base = makeSchool(4242);
/** Trường thử có thêm căng tin và phòng thí nghiệm, đặt vào một ngày khô ráo. */
function on(date: string, patch: Partial<SchoolState> = {}): SchoolState {
  // Người cuối danh sách dạy Khoa học tự nhiên, để phòng thí nghiệm có người dùng.
  const teachers = base.teachers.map((t, i) => (i === base.teachers.length - 1 ? { ...t, subjectGroup: 'khtn' as const } : t));
  const s = { ...base, teachers, rooms: [...base.rooms.filter((r) => r.slot !== 't3-3'), room('can_tin', 't2-5'), room('lab_ly_hoa_sinh', 't3-3')], dayOpened: true, date, ...patch };
  for (let seed = 1; seed < 80; seed++) if (weatherToday({ ...s, seed }).rain === null) return { ...s, seed };
  throw new Error('không tìm được ngày nắng');
}
const play = (s: SchoolState, minute: number, seconds: number, scene = new ActorSystem(), each: (scene: ActorSystem) => void = () => undefined): ActorSystem => {
  for (let t = 0; t < seconds; t += 0.05) { scene.sync(s, minute); scene.step(0.05, s); each(scene); }
  return scene;
};
const doing = (scene: ActorSystem, task: TaskId): Actor[] => scene.actors.filter((a) => a.task === task);
/** Các ngày học từ Thứ 3 tới Thứ 6 của tháng 10 và 11. */
const days = Array.from({ length: 56 }, (_, i) => addDays('2026-10-01', i)).filter((d) => { const w = new Date(d).getUTCDay(); return w >= 2 && w <= 5; });

describe('sinh hoạt trong ngày', () => {
  it('qua hai tháng, mọi hoạt động đều có lúc diễn ra', () => {
    const seen = new Set<TaskId>(), games = new Set<string>();
    for (const date of days) {
      const s = on(date);
      for (const minute of [390, 425, 460, 510, 540, 570, 620, 660, 700, 820, 880, 945]) {
        const scene = new ActorSystem();
        scene.sync(s, minute);
        for (const a of scene.actors) if (a.task) seen.add(a.task);
        for (const g of scene.games) games.add(g.kind);
      }
    }
    // Giờ quốc phòng của lớp này rơi vào sáng Thứ 2.
    for (let i = 0; i < 6; i++) { const scene = new ActorSystem(); scene.sync(on(addDays('2026-10-05', i * 7)), 570); for (const a of scene.actors) if (a.task) seen.add(a.task); }
    // Trường thử chỉ có 18 em, nên nhân đôi số em và xét từng món cảnh trí một: món nào có chỗ dùng thì sớm muộn cũng có em tới.
    for (const sight of SIGHTS.filter((x) => x.spots.length > 0)) for (const date of days) {
      const scene = new ActorSystem(), want = sight.spots.map((p) => p.task);
      scene.sync({ ...on(date), students: [...base.students, ...base.students.map((x) => ({ ...x, id: `${x.id}_b` }))], sights: [sight.id] }, 540);
      for (const a of scene.actors) if (a.task) seen.add(a.task);
      if (want.every((t) => seen.has(t))) break;
    }
    // Buổi lao động: trường thử ít em nên chia việc cho danh sách nhân bốn.
    const crowd = Array.from({ length: 4 }, (_, k) => base.students.map((x) => ({ ...x, id: `${x.id}_${k}` }))).flat();
    for (const spot of labourPlan(base, crowd, { classId: base.students[0]!.classId, wet: false }).values()) seen.add(spot.task);
    // Ngồi quán cần có quầy đồ ăn trước cổng; xem riêng ở bài kiểm thử giờ trưa.
    // Các cảnh nhỏ (mượn bút, so đáp án...) xét riêng ở `ban5_4.test.ts`.
    expect([...seen, 'ngoi_quan', 'coi_thi'].filter((v, i, all) => all.indexOf(v) === i && v in CORE_TASKS).sort()).toEqual(Object.keys(CORE_TASKS).sort());
    for (const kind of ['bong_ro', 'oan_tu_ti', 'chay_vong']) expect(games, kind).toContain(kind);
  }, 60_000);
  it('cùng một ngày thì trực nhật và trực cổng không đổi người, sang ngày khác thì đổi', () => {
    const a = on('2026-10-07'), mates = a.students;
    expect(dutyPair(a, mates)).toEqual(dutyPair(a, [...mates].reverse()));
    expect(new Set(days.map((date) => dutyPair({ date }, mates)[0]!.id)).size).toBeGreaterThan(5);
    const gate = gateTeacher(a)!;
    expect(lessonsAt(a, a.date, 0).some((l) => l.teacher?.id === gate.id)).toBe(false);
  });
  it('em đi muộn đúng là em bị ghi đi muộn hôm đó, chạy vào cổng sát giờ rồi mới vào chỗ', () => {
    const date = days.find((d) => base.students.some((x) => slipOf({ ...base, date: d }, x) === 'di_muon'))!, s = on(date);
    const late = s.students.filter((x) => slipOf(s, x) === 'di_muon').map((x) => x.id), scene = new ActorSystem(), ran = new Set<string>();
    let minute = 380;
    for (let t = 0; t < 1400; t++) {
      minute += 0.05; scene.sync(s, minute); scene.step(0.05, s);
      for (const a of scene.actors) if (a.pose === 'run') { ran.add(a.personId); expect(minute).toBeGreaterThan(412); }
      if (minute < 410) for (const id of late) expect(scene.actors.find((a) => a.personId === id)!.zone).toBe('away');
    }
    expect([...ran].every((id) => late.includes(id))).toBe(true);
    for (const id of late) { const a = scene.actors.find((x) => x.personId === id)!; expect(a.zone).not.toBe('away'); expect(a.route).toHaveLength(0); expect(a.task).not.toBe('chay_muon'); }
  });
  it('Thứ 3, Thứ 5 tập thể dục theo cùng một nhịp; mưa hoặc ngày khác thì không', () => {
    expect(['2026-10-05', '2026-10-06', '2026-10-07', '2026-10-08'].map(isDrillDay)).toEqual([false, true, false, true]);
    const scene = play(on('2026-10-06'), 540, 25), team = doing(scene, 'the_duc_giua_gio');
    expect(team.length).toBeGreaterThan(10);
    expect(new Set(team.filter((a) => a.route.length === 0).map((a) => a.frame)).size).toBe(1);
    expect(scene.games.some((g) => g.zone === 'yard')).toBe(false);
    expect(doing(play(on('2026-10-07'), 540, 1), 'the_duc_giua_gio')).toHaveLength(0);
    const hue = { provinceId: '46', ward: 0 };
    for (let i = 0; i < 400; i++) {
      const wet = { ...on('2026-10-06'), place: hue, date: i % 2 ? '2026-11-10' : '2026-10-20', seed: i };
      if (!isRaining(weatherToday(wet), 540)) continue;
      const rainy = play(wet, 540, 1);
      for (const task of ['the_duc_giua_gio', 'bang_tin', 'rua_tay'] as const) expect(doing(rainy, task)).toHaveLength(0);
      return;
    }
    throw new Error('không tìm được ngày mưa');
  });
  it('thầy cô đi hành lang luôn ở trong khoảng của mình và có quay đầu', () => {
    const date = days.find((d) => doing(play(on(d), 460, 0.1), 'di_kiem_tra').length > 0)!, scene = play(on(date), 460, 20), walker = doing(scene, 'di_kiem_tra')[0]!;
    const [from, to] = walker.destination!.patrol!, turned = new Set<number>();
    play(on(date), 460, 60, scene, () => { turned.add(walker.facing); if (walker.route.length === 0) { expect(walker.x).toBeGreaterThanOrEqual(from); expect(walker.x).toBeLessThanOrEqual(to); } });
    expect(turned.size).toBe(2);
  });
  it('mỗi người chỉ ở một chỗ, không ai đứng trùng khít lên nhau', () => {
    for (const date of days.slice(0, 6)) for (const minute of [390, 460, 540, 700]) {
      const scene = new ActorSystem(); scene.sync(on(date), minute);
      const spots = scene.actors.filter((a) => a.destination && a.destination.zone !== 'away').map((a) => `${a.destination!.zone}|${a.destination!.x}|${a.destination!.y}`);
      expect(new Set(spots).size, `${date} ${minute}`).toBe(spots.length);
    }
  });
});

describe('lời thoại khi sinh hoạt', () => {
  const clean = (text: string) => { expect(text).not.toMatch(/[{}]|undefined/); expect(text).toMatch(/^"?[A-ZÀ-ỸĐ]/); expect(text.length).toBeLessThan(110); };
  it('câu nào cũng điền đủ tên, bắt đầu bằng chữ hoa', () => {
    const s = on('2026-10-07'), [a, b] = s.students as [SchoolState['students'][0], SchoolState['students'][0]], [t, u] = s.teachers as [SchoolState['teachers'][0], SchoolState['teachers'][0]];
    for (const task of Object.keys(TASKS) as TaskId[]) for (const pair of [[a, b], [t, u]] as const) for (let turn = 0; turn < 8; turn++) for (const line of taskScript(s, task, pair[0], pair[1], turn)) { clean(line.text); expect(pair.map((p) => p.id)).toContain(line.speakerId); }
    for (const slip of Object.keys(REMIND_CHATS) as (keyof typeof REMIND_CHATS)[]) for (const x of s.students) for (const line of remindScript(s, t, x, slip)) clean(line.text);
    for (const topic of Object.keys(PARENT_CHATS) as (keyof typeof PARENT_CHATS)[]) for (const x of s.students) for (const line of parentScript(s, { teacher: t, student: x, look: t.appearance, topic })) clean(line.text);
  });
  it('phụ huynh gặp đúng chủ nhiệm của con, khi chủ nhiệm trống tiết, và cả hai đều lên tiếng', () => {
    const meet = days.flatMap((date) => [3, 4].flatMap((period) => { const s = on(date), busy = new Set(lessonsAt(s, date, period).flatMap((l) => (l.teacher ? [l.teacher.id] : []))), v = parentVisit(s, period, s.students, busy); return v ? [{ s, period, v, busy }] : []; }));
    expect(meet.length).toBeGreaterThan(1);
    for (const { v, busy } of meet) { expect(v.teacher.homeroomClass).toBe(v.student.classId); expect(busy.has(v.teacher.id)).toBe(false); }
    const { s, period } = meet[0]!, heard = new Set<string>();
    const scene = play(s, period === 3 ? 605 : 650, 40, new ActorSystem(), (x) => { for (const id of x.talks.speeches.keys()) heard.add(id); });
    expect(heard).toContain(GUEST_ID);
    expect(heard).toContain(scene.visit!.teacher.id);
  });
  it('trực nhật và thầy cô chấm bài có buột miệng nói', () => {
    const heard = new Set<TaskId>(), note = (x: ActorSystem) => { for (const a of x.actors) if (a.task && x.talks.speeches.has(a.personId)) heard.add(a.task); };
    for (const date of days.slice(0, 5)) { play(on(date), 700, 25, new ActorSystem(), note); play(on(date), 460, 25, new ActorSystem(), note); }
    expect(heard.size).toBeGreaterThan(4);
  });
});

describe('trò chơi và đồ dùng mới', () => {
  it('oẳn tù tì: búa thắng kéo, kéo thắng bao, bao thắng búa', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const game: PlayGame = { id: 'x', kind: 'oan_tu_ti', zone: 'yard', x: 0, y: 0, players: ['a', 'b'], clock: i * PASS.oan_tu_ti + 0.1 }, [a, b] = handsOf(game);
      seen.add(`${a}${b}`);
      const beats: Record<number, number> = { 0: 2, 2: 1, 1: 0 };
      expect(winnerOf(game)).toBe(a === b ? -1 : beats[a] === b ? 0 : 1);
    }
    expect(seen.size).toBe(9);
  });
  it('món nào cũng có chỗ cầm, hình không rỗng và các khung cùng khổ', () => {
    for (const [id, item] of Object.entries(TOOLS)) {
      expect(GRIP[id as keyof typeof TOOLS], id).toBeDefined();
      const frames = Array.from({ length: item.frames }, (_, i) => item.paint(i));
      expect(new Set(frames.map((p) => `${p.pw}x${p.ph}`)).size, id).toBe(1);
      expect(frames[0]!.data.some((v) => v >>> 24 > 0), id).toBe(true);
    }
    for (const task of Object.values(TASKS)) if (task.tool) expect(TOOLS[task.tool]).toBeDefined();
    expect(GAMES.bong_ro.players.every((p) => p.dx > HOOP.dx)).toBe(true);
  });
});
