import type { RoomArt } from '../art/rooms';
import { pixelDisc } from './motion/shapes';

type Ctx = CanvasRenderingContext2D;
/** Đèn học, đèn ngủ còn bật sau giờ giới nghiêm: luồng sáng hình quạt hai nấc, mép sắc. */
export function roomLamps(ctx: Ctx, rooms: readonly { art: RoomArt; x: number; y: number }[], night: number): void {
  ctx.save();
  for (const { art, x, y } of rooms) for (const f of art.fixtures) {
    if (f.kind !== 'lamp') continue;
    const cx = Math.round(x + f.x), cy = Math.round(y + f.y);
    ctx.fillStyle = '#fbe6a2';
    for (const [spread, long, a] of [[1.25, 30, 0.16], [0.95, 22, 0.2], [0.6, 14, 0.3]] as const) { ctx.globalAlpha = a * night; for (let j = 0; j < long; j += 2) { const half = 3 + Math.round(j * spread); ctx.fillRect(cx - half, cy + j, half * 2, 2); } }
    ctx.globalAlpha = 0.95 * night; ctx.fillStyle = '#fff6d0'; ctx.fillRect(cx - 3, cy - 1, 6, 1);
  }
  ctx.restore();
}
interface PostLight { x: number; y: number; spots: { den: readonly [number, number] | null; exit: readonly [number, number] }; strip: { x: number; y: number; w: number } | null }
/** Đèn hành lang dịu, dải sáng chân tường và chấm xanh lối thoát. */
export function postLights(ctx: Ctx, posts: readonly PostLight[], night: number): void {
  ctx.save();
  for (const { x, y, spots, strip } of posts) {
    if (spots.den) { const cx = x + spots.den[0], cy = y + spots.den[1]; ctx.fillStyle = '#fbe6a2'; for (const [r, a] of [[24, 0.1], [15, 0.14], [6, 0.5]] as const) { ctx.globalAlpha = a * night; pixelDisc(ctx, cx, cy, r, r); } }
    if (strip) { ctx.fillStyle = '#fbe6a2'; for (const [h, a] of [[1.5, 0.85], [6, 0.22], [12, 0.14]] as const) { ctx.globalAlpha = a * night; ctx.fillRect(strip.x, strip.y, strip.w, h); } }
    const cx = x + spots.exit[0], cy = y + spots.exit[1]; ctx.fillStyle = '#74b570'; for (const [r, a] of [[7, 0.22], [3, 0.4]] as const) { ctx.globalAlpha = a * night; pixelDisc(ctx, cx, cy, r, r); } ctx.globalAlpha = night; ctx.fillStyle = '#a5e6a0'; ctx.fillRect(cx - 2, cy - 1, 4, 2);
  }
  ctx.restore();
}
