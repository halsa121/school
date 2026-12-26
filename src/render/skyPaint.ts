import { alphaStep } from './motion/easing';
import { stage } from './motion/stage';
import { celestialAt, css, mix, type SkyState } from './skyLighting';

type Ctx = CanvasRenderingContext2D;
/** Trời chia chừng này dải màu phẳng; chỗ giáp hai dải xen kẽ vài hàng cho mắt tự trộn. */
const BANDS = 18, WEAVE = 3;

/** Nền trời, sao, mặt trời hoặc mặt trăng. Tất cả là mảng màu phẳng, không chuyển màu mịn. */
export function paintSky(ctx: Ctx, sky: SkyState, minute: number, grey: number, time: number, w: number, h: number, horizon: number): void {
  const colorOf = (band: number): string => { const t = (Math.max(0, Math.min(BANDS - 1, band)) + 0.5) / BANDS; return css(t < 0.55 ? mix(sky.top, sky.middle, t / 0.55) : mix(sky.middle, sky.bottom, (t - 0.55) / 0.45)); };
  const tall = Math.max(8, Math.round(horizon / BANDS));
  for (let band = 0; band * tall < h; band++) {
    ctx.fillStyle = colorOf(band);
    ctx.fillRect(0, band * tall, w, band >= BANDS - 1 ? h - band * tall : tall);
    if (band >= BANDS - 1) break;
    ctx.fillStyle = colorOf(band + 1);
    for (let i = 0; i < WEAVE; i++) ctx.fillRect(0, (band + 1) * tall - 2 - i * 3, w, 1);
  }
  const night = sky.night;
  if (night > 0.5) for (let i = 0; i < 90; i++) {
    // Mỗi ngôi sao một nhịp lấp lánh riêng, sáng tối theo từng bậc.
    ctx.fillStyle = `rgba(255,250,225,${alphaStep((night - 0.5) * (Math.sin(time * (1.1 + (i % 7) * 0.23) + i * 1.9) * 0.45 + 1.1) * (1 - grey))})`;
    ctx.fillRect((i * 149) % w, (i * 83) % Math.max(60, Math.round(horizon * 0.7)), i % 9 ? 1 : 2, i % 9 ? 1 : 2);
  }
  const orb = celestialAt(minute), ox = Math.round(orb.x * w), oy = Math.round(orb.y * Math.min(260, horizon * 0.6) + 20), seen = stage.daylight.orb;
  sunRings(ctx, ox, oy, Math.max(w, h), (1 - night) * (1 - grey) * seen);
  ctx.globalAlpha = alphaStep(Math.max(0, 1 - grey * 1.25) * seen, 6);
  ctx.fillStyle = orb.kind === 'sun' ? '#fff0a8' : '#f3f1e0';
  for (let y = -13; y <= 13; y += 0.5) { const half = Math.round(Math.sqrt(13.4 ** 2 - y * y) * 2) / 2; ctx.fillRect(ox - half, oy + y, half * 2, 0.5); }
  ctx.globalAlpha = 1;
}
const rings = new Map<number, HTMLCanvasElement>();
/** Nắng quanh mặt trời: ba vòng sáng tách bậc, tắt dần khi về đêm hoặc nhiều mây. Vẽ sẵn một lần cho mỗi cỡ màn hình. */
function sunRings(ctx: Ctx, ox: number, oy: number, reach: number, strength: number): void {
  if (strength < 0.03) return;
  const far = Math.round(reach * 0.4);
  let sheet = rings.get(far);
  if (!sheet) {
    rings.clear();
    sheet = document.createElement('canvas'); sheet.width = sheet.height = far * 2;
    const pen = sheet.getContext('2d') as Ctx;
    pen.fillStyle = 'rgba(255,241,207,.05)';
    for (const part of [0.12, 0.24, 0.4]) {
      const r = Math.round(reach * part);
      for (let y = -r; y < r; y += 2) { const half = Math.round(Math.sqrt(r * r - y * y) / 2) * 2; pen.fillRect(far - half, far + y, half * 2, 2); }
    }
    rings.set(far, sheet);
  }
  ctx.globalAlpha = Math.min(1, strength);
  ctx.drawImage(sheet, ox - far, oy - far);
  ctx.globalAlpha = 1;
}
