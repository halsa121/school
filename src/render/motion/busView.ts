import * as Ride from '../../art/vehicles';
import { asset, stamp } from '../assets';
import type { Stage } from './stage';
import { BOARD_STEP, BOARD_WALK, boardingAt, type Boarding, type BusView } from './transit';
import { easeInOutQuad, easeOutCubic } from './easing';
import { hashId } from '../../engine/hash';
import { drawSignTexts, type SignText } from '../signs';

type Ctx = CanvasRenderingContext2D;
/** Đời xe theo cấp trường: đời 1–4 chạy dầu nên có khói, đời 5 chạy điện, sàn thấp có bậc phụ thò ra. */
export const busGeneration = (level: number): Ride.BusGen => Math.max(1, Math.min(5, Math.ceil(level / 4))) as Ride.BusGen;
/** Bến chờ đi cùng năm giai đoạn khung trường. */
export const stopStage = busGeneration;
export const bodyLeft = (v: BusView): number => Math.round(v.x) - Ride.BUS_W / 2;
/** Hình dáng một chiếc xe trên đường: đội xe, đời xe, số bóng đầu vẽ sẵn trong khoang. */
export interface BusSkin { fleet: Ride.BusFleet; gen: Ride.BusGen; crowd: number }

/** Bác tài nào lái xe nào là cố định theo mã xe; thỉnh thoảng chớp mắt, lúc mở cửa đón khách thì cười. */
function drawDriver(ctx: Ctx, gen: Ride.BusGen, id: string, left: number, top: number, time: number, greet: boolean): void {
  const who = hashId(id, 57) % Ride.DRIVERS, pose = greet ? 2 : (time + hashId(id, 58) % 7) % 3.4 < 0.14 ? 1 : 0;
  stamp(ctx, asset(`xe/tai_xe_${gen}_${who}_${pose}`, () => Ride.paintBusDriver(gen, who, pose)), left + Ride.BUS_CAB.x, top + Ride.BUS_CAB.y);
}
export function drawBusBody(ctx: Ctx, v: BusView, lane: number, { fleet, gen, crowd }: BusSkin, id: string, time: number): number {
  const top = lane - Ride.BUS_BASE + v.dy, roll = Math.floor(v.rolled / 6) % 4;
  stamp(ctx, asset(`xe/buyt_${fleet}_${gen}_${crowd}_${roll}`, () => Ride.paintBus(roll, gen, fleet, crowd)), bodyLeft(v), top);
  drawDriver(ctx, gen, id, bodyLeft(v), top, time, v.stopped && v.door > 0.6);
  return top;
}
/** Cửa, đèn hậu, xi nhan, gạt mưa, khói và nước bắn: vẽ sau khi hành khách đã ngồi vào chỗ. */
export function drawBusTrim(ctx: Ctx, stage: Stage, v: BusView, top: number, { fleet, gen }: BusSkin, raining: boolean, leaving: boolean): void {
  const left = bodyLeft(v), { x, y, steps } = Ride.BUS_DOOR, step = Math.round(v.door * steps), { time } = stage.beat, lane = top - v.dy + Ride.BUS_BASE, { end, rear } = Ride.BUS_BUILDS[gen];
  stamp(ctx, asset(`xe/cua_buyt_${fleet}_${gen}_${step}`, () => Ride.paintBusDoor(step, gen, fleet)), left + x, top + y);
  // Xe điện hạ bệ bước xuống khi mở cửa.
  if (gen === 5 && step > 1) { const drop = step > 3 ? 1 : 0; ctx.fillStyle = '#4c5768'; ctx.fillRect(left + x + 1, top + 67 + drop, 21, 4); ctx.fillStyle = '#d9ae4e'; ctx.fillRect(left + x + 2, top + 67 + drop, 19, 1); }
  // Đạp phanh thì đèn đỏ sáng đều; sắp dừng hoặc sắp đi thì xi nhan nháy mỗi nửa giây.
  const braking = v.stopped || (!leaving && v.pace < 150);
  if (braking) { ctx.fillStyle = '#ff5a48'; ctx.fillRect(left + end - 3, top + 51, 3, 9); ctx.fillStyle = 'rgba(255,90,70,.35)'; ctx.fillRect(left + end, top + 49, 3, 13); }
  if (v.blink && (v.stopped || v.pace < 220)) { ctx.fillStyle = '#ffb52e'; ctx.fillRect(left + end - 4, top + 45, 4, 4); ctx.fillRect(left + 4, top + 46, 4, 4); }
  if (raining) {
    // Cần gạt nước quét qua lại trên kính lái, mỗi nhịp bốn nấc.
    const at = [0, 1, 2, 3, 2, 1][Math.floor(time * 7) % 6] ?? 0;
    ctx.fillStyle = '#3a3a44';
    for (let i = 0; i < 11; i++) ctx.fillRect(left + 13 + at * 3 + Math.round((i * (at - 1.5)) / 4), top + 38 - i, 1, 1);
  }
  if (!v.puff) return;
  if (gen < 5) stage.particles.emit('khoi', left + end + 5, lane - 8, v.stopped ? 9 : 22, -9 - Math.random() * 6, (gen === 1 ? 0.6 : 0.8) + Math.random() * 0.5);
  if (raining && v.pace > 40) for (const wheel of [36, rear]) for (let i = 0; i < 3; i++) stage.particles.emit('tia_nuoc', left + wheel + 8, lane - 2, 20 + Math.random() * 46, -34 - Math.random() * 40, 0.6, lane + 2);
}

const ROUTE = { hs: { no: 'HS 01', name: 'XE HỌC SINH', ink: '#2f4a72' }, ktx: { no: 'KTX', name: 'NỘI TRÚ', ink: '#2f5f8a' } } as const;
/** Chữ trên hai bảng tuyến. Bảng điện tử chạy chữ hổ phách từng nấc một ký tự. */
export function busSigns({ fleet, gen }: BusSkin, left: number, top: number, time: number, no: string = ROUTE[fleet].no): SignText[] {
  const { name, ink } = ROUTE[fleet], { board, led } = Ride.BUS_BUILDS[gen], P = Ride.BUS_PLATE, out: SignText[] = [{ text: no, cx: left + P.x + 24.5, base: top + P.y + 8.6, size: 11, color: ink }];
  if (!board) return out;
  const loop = `${no} · ${name} · `, room = Math.floor((board.w - 6) / 4.4), at = Math.floor(time * 3.5) % loop.length, text = led ? loop.repeat(4).slice(at, at + room) : name;
  out.push({ text, cx: left + board.x + board.w / 2, base: top + board.y + board.h - 1.6, size: led ? 11 : 10, color: led ? '#ffb347' : ink });
  return out;
}

export interface LitBus { left: number; top: number; gen: Ride.BusGen; lane: number }
/** Đèn xe lúc trời tối hoặc mưa: luồng pha hình thang hai nấc mép sắc, khoang khách sáng ấm, đèn hậu đỏ. `night` 0–1. */
export function drawBusLights(ctx: Ctx, buses: readonly LitBus[], night: number, raining: boolean): void {
  const glow = Math.max(night, raining ? 0.45 : 0);
  if (glow < 0.22 || buses.length === 0) return;
  ctx.save();
  for (const { left, top, gen, lane } of buses) {
    const { end, count } = Ride.BUS_BUILDS[gen], y = top + 52, { x: wx, y: wy, step, w, h } = Ride.BUS_WINDOWS, wide = (count - 1) * step + w;
    ctx.fillStyle = '#fff3bf';
    for (const [long, spread, a] of [[92, 0.3, 0.2], [62, 0.22, 0.24]] as const) {
      ctx.globalAlpha = a * glow;
      for (let i = 0; i < long; i += 4) { const up = 2 + Math.round(i * spread * 0.55), down = Math.min(lane + 6 - y, 3 + Math.round(i * spread)); ctx.fillRect(left + 2 - i - 4, y - up, 4, up + down); }
    }
    ctx.globalAlpha = glow; ctx.fillStyle = '#fffbe6'; ctx.fillRect(left + 4, y - 1, 6, 4);
    ctx.globalAlpha = 0.34 * night; ctx.fillStyle = '#ffd98a'; ctx.fillRect(left + wx, top + wy - 1, wide, h); ctx.fillRect(left + 13, top + wy - 1, 13, h - 2);
    ctx.globalAlpha = 0.5 * night; ctx.fillStyle = '#fff1c4'; ctx.fillRect(left + wx + 1, top + wy - 1, wide - 2, 1);
    ctx.globalAlpha = 0.9 * glow; ctx.fillStyle = '#ff5a48'; ctx.fillRect(left + end - 3, top + 51, 3, 9); ctx.globalAlpha = 0.28 * glow; ctx.fillRect(left + end, top + 48, 8, 15); ctx.fillRect(left + end + 8, top + 51, 5, 9);
    if (gen >= 4) { ctx.globalAlpha = 0.95 * glow; ctx.fillStyle = '#ffb347'; for (const x of gen === 4 ? [18, 34, 80, 96, 150] : [30, 154]) ctx.fillRect(left + x, top + 6, 4, 2); }
  }
  ctx.restore();
}

/**
 * Cửa thật nằm phía lề đường, khuất sau thân xe: các em đi dọc lề sau xe (`le`), rồi hiện ra trong khung cửa đang mở và bước lên khoang (`cua`).
 * Lúc xuống xe thì ngược lại.
 */
export function drawBoarding(ctx: Ctx, list: readonly Boarding[], part: 'le' | 'cua', { left, top }: { left: number; top: number }, draw: (b: Boarding, x: number, y: number) => void): void {
  const { x: dx, y: dy, w, h } = Ride.BUS_DOOR, door = left + dx + Math.floor(w / 2), floor = top + dy + h - 9;
  for (const b of list) {
    const { walk, climb } = boardingAt(b), walking = !b.out && b.age < BOARD_WALK;
    if (part === 'le') { 
      // Đi vòng sau thân xe thì cúi xuống dần cho khuất hẳn, không để đầu nhô trên nóc.
      const x = b.fromX + (door - b.fromX) * walk, behind = Math.min(1, Math.max(0, Math.min(x - left + 14, left + 182 - x) / 14));
      if (walking) draw(b, x, b.y + Math.round(behind * 16));
      continue;
    }
    if (walking) continue;
    const up = b.out ? 1 - Math.min(1, b.age / BOARD_STEP) : climb;
    ctx.save(); ctx.beginPath(); ctx.rect(left + dx + 2, top + dy + 2, w - 4, h - 3); ctx.clip();
    draw(b, door + easeInOutQuad(Math.max(0, up - 0.5) * 2) * 16, floor + 9 - easeOutCubic(up * 1.6) * 8);
    ctx.restore();
  }
}

/** Một chiếc xe trước bến chờ để xem thử trong bảng, cỡ 200 × 104. */
export function drawBusPreview(canvas: HTMLCanvasElement, { fleet, gen, parked }: { fleet: Ride.BusFleet; gen: Ride.BusGen; parked: boolean }, stop: Ride.BusGen, time: number): void {
  const ctx = canvas.getContext('2d'), skin: BusSkin = { fleet, gen, crowd: 5 }, left = 18, top = 24, roll = parked ? 0 : Math.floor(time * 8) % 4, step = parked ? Ride.BUS_DOOR.steps : 0;
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false; ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.fillStyle = '#cfe6ee'; ctx.fillRect(0, 0, 200, 52); ctx.fillStyle = '#d9d2c4'; ctx.fillRect(0, 52, 200, 34); ctx.fillStyle = '#fbf8f0'; ctx.fillRect(0, 84, 200, 2); ctx.fillStyle = '#9b9a9c'; ctx.fillRect(0, 86, 200, 18);
  stamp(ctx, asset(`canh/tram_${fleet}_thu_${stop}`, () => Ride.paintBusStop(stop, fleet)), 46, 0);
  const jolt = parked ? 0 : roll % 2;
  stamp(ctx, asset(`xe/buyt_${fleet}_${gen}_5_${roll}`, () => Ride.paintBus(roll, gen, fleet, 5)), left, top - jolt);
  drawDriver(ctx, gen, fleet, left, top - jolt, time, parked);
  stamp(ctx, asset(`xe/cua_buyt_${fleet}_${gen}_${step}`, () => Ride.paintBusDoor(step, gen, fleet)), left + Ride.BUS_DOOR.x, top + Ride.BUS_DOOR.y - jolt);
  drawSignTexts(ctx, busSigns(skin, left, top - jolt, time), 2, 0, 0);
}
