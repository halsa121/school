import * as Ride from '../../art/vehicles';
import { asset, stamp } from '../assets';
import type { Stage } from './stage';
import { BOARD_STEP, BOARD_WALK, boardingAt, type Boarding, type BusView } from './transit';
import { easeInOutQuad, easeOutCubic } from './easing';

type Ctx = CanvasRenderingContext2D;
/** Đời xe theo cấp trường: đời 1–4 chạy dầu nên có khói, đời 5 chạy điện, sàn thấp có bậc phụ thò ra. */
export const busGeneration = (level: number): number => Math.max(1, Math.min(5, Math.ceil(level / 4)));
export const bodyLeft = (v: BusView): number => Math.round(v.x) - Ride.BUS_W / 2;

export function drawBusBody(ctx: Ctx, v: BusView, lane: number): number {
  const top = lane - Ride.BUS_BASE + v.dy, roll = Math.floor(v.rolled / 6) % 4;
  stamp(ctx, asset(`xe/buyt_${roll}`, () => Ride.paintBus(roll)), bodyLeft(v), top);
  return top;
}
/** Cửa, đèn hậu, xi nhan, gạt mưa, khói và nước bắn: vẽ sau khi hành khách đã ngồi vào chỗ. */
export function drawBusTrim(ctx: Ctx, stage: Stage, v: BusView, top: number, { generation, raining, leaving }: { generation: number; raining: boolean; leaving: boolean }): void {
  const left = bodyLeft(v), { x, y, steps } = Ride.BUS_DOOR, step = Math.round(v.door * steps), { time } = stage.beat, lane = top - v.dy + Ride.BUS_BASE;
  stamp(ctx, asset(`xe/cua_buyt_${step}`, () => Ride.paintBusDoor(step)), left + x, top + y);
  if (generation >= 5 && step > 1) { ctx.fillStyle = '#6b5a5e'; ctx.fillRect(left + x + 1, top + 67, 21, 3); ctx.fillStyle = '#f6cf6b'; ctx.fillRect(left + x + 2, top + 67, 19, 1); }
  // Đạp phanh thì đèn đỏ sáng đều; sắp dừng hoặc sắp đi thì xi nhan nháy mỗi nửa giây.
  const braking = v.stopped || (!leaving && v.pace < 150);
  if (braking) { ctx.fillStyle = '#ff4a3c'; ctx.fillRect(left + 161, top + 52, 3, 9); ctx.fillStyle = 'rgba(255,90,70,.35)'; ctx.fillRect(left + 164, top + 50, 3, 13); }
  if (v.blink && (v.stopped || v.pace < 220)) { ctx.fillStyle = '#ffb52e'; ctx.fillRect(left + 160, top + 45, 4, 5); ctx.fillRect(left + 3, top + 45, 4, 5); ctx.fillStyle = 'rgba(255,190,70,.4)'; ctx.fillRect(left + 158, top + 43, 8, 9); ctx.fillRect(left, top + 43, 8, 9); }
  if (raining) {
    // Cần gạt nước quét qua lại trên kính lái, mỗi nhịp bốn nấc.
    const at = [0, 1, 2, 3, 2, 1][Math.floor(time * 7) % 6] ?? 0;
    ctx.fillStyle = '#4a4350';
    for (let i = 0; i < 9; i++) ctx.fillRect(left + 12 + at * 3 + Math.round((i * (at - 1.5)) / 4), top + 37 - i, 1, 1);
  }
  if (!v.puff) return;
  if (generation < 5) stage.particles.emit('khoi', left + 166, lane - 8, v.stopped ? 9 : 22, -9 - Math.random() * 6, 0.8 + Math.random() * 0.5);
  if (raining && v.pace > 40) for (const wheel of [36, 132]) for (let i = 0; i < 3; i++) stage.particles.emit('tia_nuoc', left + wheel + 8, lane - 2, 20 + Math.random() * 46, -34 - Math.random() * 40, 0.6, lane + 2);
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
