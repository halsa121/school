import type { Px } from '../art/px';
import { asset, stamp } from './assets';
import { pixelDisc } from './motion/shapes';
import { stage } from './motion/stage';
import { css, mix, type RGB, type SkyState } from './skyLighting';

type Ctx = CanvasRenderingContext2D;
interface Box { x: number; y: number; w: number; h: number }
export interface LitRoom { id: string; rect: Box }
export interface Glow { id: string; x: number; y: number; rx: number }

/** Trời ngoài ô thoáng tối dần theo giờ, kể cả khi trong phòng vẫn sáng đèn. */
export function nightGlass(ctx: Ctx, name: string, glass: Px | undefined, at: { x: number; y: number }, night: number): void {
  if (!glass || night < 0.02) return;
  ctx.save(); ctx.globalAlpha = Math.min(1, night * 1.15); stamp(ctx, asset(`${name}/kinh_dem`, () => glass), at.x, at.y); ctx.restore();
}

/** Trời sẩm tới mức này thì người ta bắt đầu đi bật đèn. */
const DUSK = 0.05;
/** Đêm phủ lam lên cả cảnh; từng phòng, từng ngọn đèn sáng lên lần lượt chứ không cùng một lúc. */
export function paintNight(ctx: Ctx, view: Box, sky: SkyState, place: string, rooms: readonly LitRoom[], glows: readonly Glow[], dt: number): void {
  const { tint, night } = sky, { lamps } = stage, dark = 1 - (tint[0] + tint[1] + tint[2]) / 765;
  // Đèn ngoài trời bật trước, rồi tới từng tầng từ dưới lên, trái sang phải.
  const order = [...rooms].sort((a, b) => b.rect.y - a.rect.y || a.rect.x - b.rect.x);
  lamps.update(dark < DUSK ? [] : [...glows.map((g) => g.id), ...order.map((r) => r.id)], dt, place);
  if (dark < 0.01) return;
  const shade: RGB = mix([255, 140, 60], [18, 24, 74], Math.min(1, night * 1.15)), depth = Math.min(0.62, dark * (night > 0.4 ? 1.25 : 0.8));
  // Đang sáng hẳn thì chừa ra; vừa bật hoặc đang tắt thì phủ một phần. Người trong phòng ban ngày không cần đèn.
  const lit = rooms.map(({ id, rect }) => ({ rect, level: dark < DUSK ? 1 : lamps.level(id) }));
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.beginPath();
  ctx.rect(view.x, view.y, view.w, view.h);
  for (const { rect: r, level } of lit) if (level > 0) ctx.rect(r.x, r.y, r.w, r.h);
  ctx.fillStyle = css(shade);
  ctx.globalAlpha = depth;
  ctx.fill('evenodd');
  for (const { rect: r, level } of lit) if (level > 0 && level < 1) { ctx.globalAlpha = depth * (1 - level); ctx.fillRect(r.x, r.y, r.w, r.h); }
  if (night > 0.3) {
    ctx.fillStyle = 'rgb(255,196,110)';
    for (const { rect: r, level } of lit) if (level > 0) { ctx.globalAlpha = 0.1 * night * level; ctx.fillRect(r.x, r.y, r.w, r.h); }
    ctx.globalCompositeOperation = 'lighter';
    // Quầng đèn là bốn vòng phẳng chồng nhau, thấy rõ từng nấc.
    for (const { id, x, y, rx } of glows) {
      const level = lamps.level(id);
      if (level === 0 || x + rx < view.x || x - rx > view.x + view.w || y + rx < view.y || y - rx > view.y + view.h) continue;
      ctx.globalAlpha = 0.055 * night * level;
      for (let k = 4; k > 0; k--) pixelDisc(ctx, x, y, (rx * k) / 4, (rx * 0.75 * k) / 4);
    }
  }
  ctx.restore();
}
