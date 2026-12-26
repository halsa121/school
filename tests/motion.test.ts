import { describe, expect, it } from 'vitest';
import { Camera } from '../src/render/camera';
import { Bodies, restingFrame, treadAt, type Mover } from '../src/render/motion/body';
import { AmbientClock, ambientRate, gaitRate } from '../src/render/motion/clock';
import { alphaStep, easeInOutCubic, easeInOutQuad, easeInQuad, easeOutBack, easeOutCubic, follow } from '../src/render/motion/easing';
import { crowdLimit, Emotes, type Cue } from '../src/render/motion/emotes';
import { fadeOf, Floats, LIFE } from '../src/render/motion/floats';
import { ICON_GROUPS, ICONS } from '../src/art/emotes';
import { feelingOf } from '../src/render/feelings';
import { Lamps } from '../src/render/motion/lamps';
import { Particles, POOL_SIZE } from '../src/render/motion/particles';
import { Stage } from '../src/render/motion/stage';
import { boardingOver, GateMotion, Transit } from '../src/render/motion/transit';
import { STAIR_FLIGHT, floorBaseline } from '../src/engine/worldLayout';
import { Wind } from '../src/render/motion/wind';
import { POSE_FRAMES, POSE_MARK } from '../src/art/character';

const someone = (over: Partial<Mover> = {}): Mover => ({ personId: 'hs-1', x: 100, y: 600, zone: 'yard', facing: 1, pose: 'idle', frame: null, vehicle: null, animTime: 0, route: [], ...over });
const beatOf = (time: number, raw = 1 / 60, speed = 1) => ({ time, dt: raw, raw, speed });

describe('Đường cong và đồng hồ', () => {
  it('mọi đường cong đi từ 0 tới 1, bật nảy thì vượt đích rồi mới về', () => {
    for (const f of [easeOutCubic, easeInQuad, easeInOutQuad, easeInOutCubic, easeOutBack]) { expect(f(0)).toBeCloseTo(0); expect(f(1)).toBeCloseTo(1); expect(f(9)).toBeCloseTo(1); }
    expect(Math.max(...Array.from({ length: 50 }, (_, i) => easeOutBack(i / 50)))).toBeGreaterThan(1.05);
    expect(new Set(Array.from({ length: 100 }, (_, i) => alphaStep(i / 100))).size).toBe(5);
  });
  it('bám đích không phụ thuộc số khung hình', () => {
    const run = (n: number) => { let v = 0; for (let i = 0; i < n; i++) v = follow(v, 10, 0.5 / n, 0.2); return v; };
    expect(run(10)).toBeCloseTo(run(120), 5);
  });
  it('tua nhanh thì cảnh vật và bước chân chỉ nhanh có hạn', () => {
    expect(ambientRate(1)).toBe(1); expect(gaitRate(1)).toBe(1);
    for (const m of [8, 16, 100]) { expect(ambientRate(m)).toBeGreaterThanOrEqual(1.5); expect(ambientRate(m)).toBeLessThanOrEqual(2.5); expect(gaitRate(m)).toBeLessThanOrEqual(2.5); }
  });
  it('rời trang rồi quay lại không làm cảnh nhảy cóc', () => {
    const clock = new AmbientClock();
    clock.tick(10, 1); expect(clock.tick(500, 1).raw).toBeLessThanOrEqual(0.1);
  });
});

describe('Gió', () => {
  it('cơn gió đi từ trái sang phải: cây bên trái ngả trước cây bên phải', () => {
    const wind = new Wind(), peak = [0, 600, 1200].map(() => ({ at: 0, power: 0 }));
    wind.gust(0, 1.4);
    for (let t = 0; t < 6; t += 0.02) { wind.update(0.02, 0, 1400); [0, 600, 1200].forEach((x, i) => { const p = wind.at(x), top = peak[i]!; if (p > top.power) { top.power = p; top.at = t; } }); }
    expect(peak[0]!.at).toBeLessThan(peak[1]!.at); expect(peak[1]!.at).toBeLessThan(peak[2]!.at);
    for (const p of peak) expect(p.power).toBeGreaterThan(1);
  });
  it('ngày thường gió nhẹ nhưng không bao giờ đứng yên hẳn', () => {
    const wind = new Wind(), seen: number[] = [];
    for (let i = 0; i < 2000; i++) { wind.update(0.03, 0, 1400); seen.push(wind.at(500)); }
    expect(Math.max(...seen)).toBeLessThan(1.6); expect(Math.max(...seen) - Math.min(...seen)).toBeGreaterThan(0.2);
  });
});

describe('Bể hạt', () => {
  it('không bao giờ vượt sức chứa, hạt chết thì chỗ được dùng lại', () => {
    const pool = new Particles(), wind = new Wind();
    for (let i = 0; i < POOL_SIZE * 2; i++) pool.emit('bui', 0, 0, 0, 0, 0.5);
    expect(pool.count).toBe(POOL_SIZE);
    for (let i = 0; i < 40; i++) pool.update(0.03, wind);
    expect(pool.count).toBe(0);
    pool.emit('sao', 0, 0, 0, 0, 1); expect(pool.count).toBe(1);
  });
  it('cánh phượng rơi xuống sân, nằm lại vài giây rồi mới tan; quét tới thì được gom đi', () => {
    const run = (sweep: boolean) => { const pool = new Particles(), wind = new Wind(); pool.emit('hoa_phuong', 100, 300, 0, 30, 30, 340); let gone = 0; for (let t = 0; t < 20; t += 0.05) { pool.update(0.05, wind); if (sweep && t > 2) for (let x = 60; x < 260; x += 20) pool.sweep(x, 340, 26); if (pool.count === 0) { gone = t; break; } } return gone; };
    expect(run(false)).toBeGreaterThan(4.5); expect(run(true)).toBeLessThan(3.5); expect(run(true)).toBeGreaterThan(1);
  });
  it('nâng cấp công trình có khói bụi quanh mép và sao vàng', () => {
    const stage = new Stage(), at = { x: 0, y: 0, w: 384, h: 150 };
    stage.watch('a', [{ id: 'p1', level: 1, rect: at }]); expect(stage.particles.count).toBe(0);
    stage.watch('a', [{ id: 'p1', level: 2, rect: at }]);
    expect(stage.particles.countOf('bui')).toBeGreaterThan(20); expect(stage.particles.countOf('sao')).toBeGreaterThan(5); expect(stage.bounceOf('p1')).toBe(-1);
    const fresh = stage.particles.count; stage.watch('b', [{ id: 'p1', level: 9, rect: at }]); expect(stage.particles.count).toBe(fresh);
  });
});

describe('Đèn, cổng, xe buýt', () => {
  it('đèn bật lần lượt, mỗi phòng cách nhau 0,1–0,4 giây, tắt cũng lần lượt', () => {
    const lamps = new Lamps(), ids = ['a', 'b', 'c', 'd', 'e'], on = new Map<string, number>();
    lamps.update([], 0.02);
    for (let t = 0; t < 4; t += 0.02) { lamps.update(ids, 0.02); for (const id of ids) if (!on.has(id) && lamps.level(id) > 0) on.set(id, t); }
    const times = ids.map((id) => on.get(id)!);
    for (let i = 1; i < times.length; i++) { expect(times[i]! - times[i - 1]!).toBeGreaterThan(0.07); expect(times[i]! - times[i - 1]!).toBeLessThan(0.45); }
    lamps.update([], 0.02); expect(ids.filter((id) => lamps.level(id) > 0)).toHaveLength(5);
    for (let t = 0; t < 4; t += 0.02) lamps.update([], 0.02);
    expect(ids.some((id) => lamps.level(id) > 0)).toBe(false);
  });
  it('mở bản lưu ban đêm thì đèn đã sáng sẵn', () => { const lamps = new Lamps(); lamps.update(['a'], 0.02, 'truong'); expect(lamps.level('a')).toBe(1); lamps.update(['k'], 0.02, 'ktx'); expect(lamps.level('k')).toBe(1); expect(lamps.level('a')).toBe(0); });
  it('cổng khép lại khi đêm vắng, có người tới thì mở êm hai đầu', () => {
    const gate = new GateMotion();
    for (let i = 0; i < 600; i++) gate.update(1 / 60, 1, false, false);
    expect(gate.open).toBe(0); expect(gate.barrier).toBe(0);
    const opened: number[] = []; for (let i = 0; i < 90; i++) { gate.update(1 / 60, 1, true, false); opened.push(gate.open); }
    expect(gate.open).toBe(1); expect(opened[5]! - opened[4]!).toBeLessThan(opened[33]! - opened[32]!);
  });
  it('xe buýt dừng hẳn mới mở cửa, đóng cửa xong mới tính là khép', () => {
    const transit = new Transit(); let v = transit.view('b', 900, false, true, beatOf(0));
    for (let i = 1; i < 60; i++) v = transit.view('b', 900 - i * 5, false, true, beatOf(i / 60));
    expect(v.door).toBe(0); expect(v.pace).toBeGreaterThan(200);
    const doors: number[] = []; let dips = 0;
    for (let i = 60; i < 110; i++) { v = transit.view('b', 605, true, true, beatOf(i / 60)); doors.push(v.door); if (v.dy > 0) dips++; }
    expect(doors[2]).toBe(0); expect(v.door).toBe(1); expect(dips).toBeGreaterThan(5);
    for (let i = 110; i < 140; i++) v = transit.view('b', 605, true, false, beatOf(i / 60));
    expect(v.door).toBe(0);
  });
  it('cảnh bước lên xe có lúc kết thúc', () => { expect(boardingOver({ id: 'a', bus: 'b', fromX: 0, y: 0, age: 2, out: false })).toBe(true); expect(boardingOver({ id: 'a', bus: 'b', fromX: 0, y: 0, age: 0.3, out: false })).toBe(false); });
});

describe('Nhịp sống của nhân vật', () => {
  it('đứng yên vẫn thở, chớp mắt; hai em không cùng nhịp; số khung luôn hợp lệ', () => {
    const bodies = new Bodies(), seen = new Map<string, number[]>([['a', []], ['b', []]]); let blinks = 0;
    for (let t = 0; t < 30; t += 1 / 60) { bodies.tick(beatOf(t)); for (const [id, list] of seen) { const s = bodies.pose(someone({ personId: id }), 'idle', 0); list.push(s.frame & 63); if (s.frame & POSE_MARK.chop) blinks++; expect(s.frame & 63).toBeLessThan(POSE_FRAMES.idle.count); expect([s.x, s.y]).toEqual([100, 600]); } }
    expect(blinks).toBeGreaterThan(40); expect(blinks).toBeLessThan(400);
    const [a, b] = [...seen.values()]; expect(new Set(a).size).toBeGreaterThan(1); expect(a).not.toEqual(b);
  });
  it('đang đi thì tăng tốc dần, dừng thì hãm dần, cuối cùng đứng đúng chỗ mô phỏng', () => {
    const bodies = new Bodies(), gaps: number[] = []; let last = 100;
    for (let i = 0; i < 40; i++) { bodies.tick(beatOf(i / 60)); const s = bodies.pose(someone({ x: 100 + Math.min(i, 20) * 1.2, pose: 'walk', route: [1] }), i < 20 ? 'walk' : 'idle', 0); gaps.push(s.x - last); last = s.x; }
    expect(gaps[2]!).toBeLessThan(gaps[15]!); expect(gaps[21]!).toBeLessThan(gaps[19]!); expect(last).toBeCloseTo(124, 0);
  });
  it('đổi chỗ xa thì hiện ngay ở chỗ mới, không trượt ngang cả trường', () => {
    const bodies = new Bodies(); bodies.tick(beatOf(0)); bodies.pose(someone(), 'idle', 0); bodies.tick(beatOf(0.016));
    expect(bodies.pose(someone({ x: 900 }), 'idle', 0).x).toBe(900);
  });
  it('gió giật thì tóc và tà áo bị thổi, quay mặt hướng nào cũng đúng chiều', () => {
    const bodies = new Bodies(); bodies.tick(beatOf(0));
    expect(bodies.pose(someone(), 'idle', 1).frame & POSE_MARK.gio_toi).toBeTruthy(); expect(bodies.pose(someone({ facing: -1 }), 'idle', 1).frame & POSE_MARK.gio_lui).toBeTruthy();
  });
  it('chân dung chỉ dùng khung thở và chớp mắt', () => { for (let t = 0; t < 20; t += 0.05) expect([0, 2, 64, 66]).toContain(restingFrame(t, 0.4)); });
});

describe('Camera', () => {
  const make = () => { const c = new Camera(); c.resize(1400, 760, 1); c.fitWorld(-2000, 6000); c.zoomBy(1); c.x = 1000; c.y = 0; return c; };
  it('thả tay lúc kéo nhanh thì trôi thêm rồi đứng yên', () => {
    const c = make(); c.fling(-900, 0); const from = c.x; for (let i = 0; i < 240; i++) c.update(1 / 60);
    expect(c.x).toBeGreaterThan(from + 20); expect(c.moving).toBe(false); expect(Number.isInteger(c.x)).toBe(true);
  });
  it('lướt tới chỗ mới trong 0,4 giây và dừng ở tọa độ nguyên', () => {
    const c = make(); c.glideTo(2500.4, 200.7); for (let i = 0; i < 26; i++) c.update(1 / 60);
    expect(c.moving).toBe(false); expect(Number.isInteger(c.x) && Number.isInteger(c.y)).toBe(true); expect(c.x + c.viewWidth / 2).toBeCloseTo(2500, -1);
  });
});

describe('bước cầu thang', () => {
  const base = floorBaseline(2) - STAIR_FLIGHT.foot, tread = STAIR_FLIGHT.rise / STAIR_FLIGHT.steps;
  const path = Array.from({ length: 238 }, (_, i) => treadAt('hall:2', base - i / 2)?.y ?? NaN);
  it('phần lớn thời gian chân đứng đúng trên một mặt bậc', () => {
    const onTread = path.filter((y) => { const k = (base - y) / tread; return Math.abs(k - Math.round(k)) < 0.02; });
    expect(onTread.length).toBeGreaterThan(path.length * 0.45);
  });
  it('lên thang thì không bao giờ tụt xuống và không lệch quá một sải chân', () => {
    path.forEach((y, i) => { expect(Math.abs(y - (base - i / 2))).toBeLessThanOrEqual(tread * 1.1); if (i) expect(y).toBeLessThanOrEqual((path[i - 1] as number) + 1e-9); });
  });
  it('đứng ở sàn hay đi trong sân thì không đụng tới', () => {
    expect(treadAt('hall:2', floorBaseline(2) + 21)).toBeNull();
    expect(treadAt('yard', base - 40)).toBeNull();
  });
});

describe('Bong bóng và chữ nổi', () => {
  const chat: Cue = { frame: 'cam_xuc', icon: 'tim', rank: 0 }, ill: Cue = { frame: 'canh_bao_do', icon: 'y_te', rank: 3 };
  const run = (emotes: Emotes, frames: number, speed: number, offers: () => void) => { for (let i = 0; i < frames; i++) { emotes.tick(1 / 60, i / 60, speed); offers(); emotes.settle(); } };
  it('mỗi hình đúng 9 × 9 ô, nhiều nhất ba màu, nằm trong đúng một nhóm', () => {
    for (const i of Object.values(ICONS)) { expect(i.rows.length).toBe(9); for (const r of i.rows) expect(r.length).toBe(9); expect(Object.keys(i.colors).length).toBeLessThanOrEqual(3); expect([...new Set(i.rows.join(''))].filter((c) => c !== '.').every((c) => c in i.colors)).toBe(true); }
    expect(ICON_GROUPS.flatMap((g) => g.icons).sort()).toEqual(Object.keys(ICONS).sort());
  });
  it('bật nảy quá cỡ rồi đứng yên, hết giờ thì thu lại và không hiện lại chuyện cũ', () => {
    const emotes = new Emotes(), sizes: number[] = [];
    for (let i = 0; i < 300; i++) { emotes.tick(1 / 60, i / 60, 1); emotes.offer('a', { key: 'k', cue: chat }, 'san', 0, 0); emotes.settle(); let k = 0; emotes.each((s) => { k = s.scale; }); sizes.push(k); }
    expect(Math.max(...sizes)).toBeGreaterThan(1.05); expect(sizes[40]).toBeCloseTo(1); expect(sizes.slice(200).every((k) => k === 0)).toBe(true);
  });
  it('đám đông 20 em chỉ hiện 3 đến 5 bong bóng thưa nhau, việc gấp được chen vào', () => {
    const emotes = new Emotes(), crowd = () => { for (let i = 0; i < 20; i++) emotes.offer(`hs-${i}`, { key: 'k', cue: chat }, 'san', i * 40, 0); };
    run(emotes, 20, 1, crowd);
    expect(emotes.countIn('san')).toBe(crowdLimit('san', 1)); expect(crowdLimit('san', 1)).toBeGreaterThanOrEqual(3); expect(crowdLimit('san', 1)).toBeLessThanOrEqual(5);
    run(emotes, 20, 1, () => { crowd(); emotes.offer('om', { key: 'y', cue: ill }, 'san', 5000, 0); });
    const seen: (string | null)[] = []; emotes.each((s) => seen.push(s.icon)); expect(seen).toContain('y_te'); expect(emotes.countIn('san')).toBeLessThanOrEqual(crowdLimit('san', 1));
  });
  it('tua ×16 thì cất chuyện trò, giữ huy hiệu cảnh báo', () => {
    const emotes = new Emotes();
    run(emotes, 20, 16, () => { emotes.offer('a', { key: 'k', cue: chat }, 'san', 0, 0); emotes.offer('b', { key: 'k', cue: ill }, 'san', 200, 0); });
    expect(emotes.count).toBe(1); emotes.each((s) => expect(s.icon).toBe('y_te'));
  });
  it('bốn dòng chữ bay cùng lúc không dòng nào đè dòng nào', () => {
    const floats = new Floats();
    for (const t of ['a', 'b', 'c', 'd']) floats.add(t, 'thu', 100, 100);
    for (let i = 0; i < 70; i++) { floats.update(1 / 60); const ups = floats.lines().map((l) => l.up).sort((a, b) => a - b); for (let j = 1; j < ups.length; j++) expect(ups[j]! - ups[j - 1]!).toBeGreaterThanOrEqual(12); }
    for (let i = 0; i < 90; i++) floats.update(1 / 60); expect(floats.count).toBe(0);
    expect(fadeOf(LIFE * 0.6)).toBe(1); expect(fadeOf(LIFE * 0.75)).toBeLessThan(1);
  });
  it('biểu tượng khớp với chuyện đang xảy ra', () => {
    const base = { personId: 'hs-1', kind: 'student' as const, pose: 'idle' as const, task: null, rush: false, bubble: null, zone: 'room:x' as const, waitFor: null, costume: null, route: [] }, scene = { time: 0, minute: 700, month: 10, temp: 25, raining: false, testing: false };
    const room = { type: 'phong_hoc' as const, level: 1 as const }, cool = { ...room, level: 10 as const }, over = (f: (t: number) => string | null | undefined) => new Set(Array.from({ length: 60 }, (_, t) => f(t)).filter(Boolean));
    expect(feelingOf({ ...base, bubble: { kind: 'tim', timeLeft: 1 } }, scene, room, null)?.cue.icon).toBe('tim');
    expect(feelingOf({ ...base, bubble: { kind: 'banh_mi', timeLeft: 1 } }, scene, room, null)?.cue).toMatchObject({ frame: 'suy_nghi', icon: 'com' });
    expect([...over((time) => feelingOf(base, { ...scene, temp: 37, time }, room, null)?.cue.icon)]).toEqual(['nong']);
    expect(over((time) => feelingOf(base, { ...scene, temp: 37, time }, cool, null)?.cue.icon).size).toBe(0);
    expect([...over((time) => feelingOf({ ...base, pose: 'lie' }, { ...scene, time }, { type: 'phong_y_te', level: 1 }, null)?.cue.icon)]).toEqual(['y_te']);
  });
});
