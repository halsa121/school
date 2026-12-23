import { finePx } from '../art/px';
import { INK } from '../art/ramps';
import { soften } from '../art/soften';
import { hashId } from '../engine/hash';
import { isRaining, type Weather } from '../engine/weather';
import { asset } from './assets';

const UMBRELLAS = [0xd9584a, 0x4077ab, 0x55904a, 0xe3b04b, 0x9a7bb8, 0x3fa39b] as const;
/** Ô che mưa, mỗi người một màu cố định. */
export function umbrella(id: string): HTMLCanvasElement {
  const k = Math.floor(hashId(id, 61) * UMBRELLAS.length);
  return asset(`do_vat/o_${k}`, () => {
    const px = finePx(35, 34), color = UMBRELLAS[k] ?? 0xd9584a;
    px.rect(17, 12, 1, 20, 0x6b5a50);
    px.part(INK, (p) => p.ellipse(17, 13, 15, 11, (x, y) => (y > 13 ? null : Math.floor((x - 2) / 6) % 2 ? color : 0xf6efe2)));
    for (let i = 0; i < 5; i++) px.rect(4 + i * 6, 13, 3, 1, 0x4a372c);
    px.rect(17, 0, 1, 3, 0x6b5a50);
    return soften(px);
  });
}

interface View { x: number; y: number; w: number; h: number }

/** Hiệu ứng trời: nắng xiên, mưa rơi chéo, mưa phùn mờ, gió lạnh và lá rụng. Vẽ theo tọa độ thế giới để không trôi khi kéo camera. */
export function drawWeather(ctx: CanvasRenderingContext2D, weather: Weather, minute: number, time: number, month: number, view: View): void {
  const { x, y, w, h } = view;
  if (isRaining(weather, minute)) {
    const drizzle = weather.kind === 'mua_phun', fierce = weather.kind === 'bao' || weather.kind === 'giong' || weather.kind === 'mua_lon';
    const count = Math.min(620, Math.round((w * h) / (drizzle ? 5200 : fierce ? 2100 : 3100)));
    const fall = drizzle ? 150 : fierce ? 620 : 470, slant = weather.kind === 'bao' ? 0.55 : drizzle ? 0.1 : 0.24, length = drizzle ? 3 : fierce ? 12 : 9;
    ctx.fillStyle = drizzle ? 'rgba(226,236,244,.5)' : 'rgba(214,230,244,.62)';
    for (let i = 0; i < count; i++) {
      const seedX = (i * 97.13) % 1, speed = 0.82 + ((i * 7) % 10) / 28;
      const top = (((i * 53.7) % h) + time * fall * speed) % (h + 20);
      const left = (((seedX * 7919 + i * 61.3) % w) - top * slant + w * 4) % w;
      for (let k = 0; k < length; k += 3) ctx.fillRect(Math.round(x + left - k * slant), Math.round(y + top - 10 + k), 1, 3);
    }
    // Giọt bắn tung trên sân và vỉa hè.
    if (!drizzle) for (let i = 0; i < 60; i++) {
      const t = (time * 2.2 + i * 0.37) % 1, sx = x + ((i * 131) % w), sy = 600 + ((i * 47) % 230);
      if (sx > 560 && sy < 705) continue;
      ctx.fillRect(Math.round(sx - 2 - t * 2), sy - Math.round(t * 3), 1, 1); ctx.fillRect(Math.round(sx + 2 + t * 2), sy - Math.round(t * 3), 1, 1);
    }
    if (drizzle || weather.kind === 'bao') { ctx.fillStyle = 'rgba(222,230,236,.2)'; ctx.fillRect(x, y, w, h); }
    else { ctx.fillStyle = 'rgba(70,90,120,.13)'; ctx.fillRect(x, y, w, h); }
    if (weather.kind === 'giong' && Math.sin(time * 0.9) > 0.985) { ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(x, y, w, h); }
    return;
  }
  if (weather.temp < 20) {
    // Sương sớm và gió lạnh lùa qua sân.
    const fog = Math.max(0, 1 - Math.abs(minute - 420) / 130);
    for (let i = 0; i < 5; i++) { ctx.fillStyle = `rgba(232,240,246,${0.05 + fog * 0.09})`; const drift = ((time * (6 + i) + i * 340) % (w + 500)) - 500; ctx.fillRect(Math.round(x + drift), 560 + i * 34, 460, 22); }
    ctx.fillStyle = 'rgba(240,246,250,.7)';
    for (let i = 0; i < 16; i++) { const t = (time * 0.34 + i * 0.173) % 1; ctx.fillRect(Math.round(x + t * (w + 60) - 30), Math.round(y + ((i * 71) % h) + Math.sin(t * 9 + i) * 5), 9, 1); }
  }
  if (month >= 9 && month <= 11) {
    for (let i = 0; i < 16; i++) {
      const t = (time * (0.05 + (i % 4) * 0.014) + i * 0.131) % 1;
      ctx.fillStyle = ['#d98a3a', '#c4622f', '#e3b04b'][i % 3] ?? '#d98a3a';
      ctx.fillRect(Math.round(60 + ((i * 67) % 480) + Math.sin(time * 1.6 + i) * 12 + t * 50), Math.round(410 + t * 280), 3, i % 2 ? 2 : 1);
    }
  }
  if ((weather.kind === 'nang_diu' || weather.kind === 'nang_gat') && minute > 390 && minute < 1010) {
    // Vệt nắng xiên qua sân, đậm hơn vào hôm nắng gắt.
    const strength = (weather.kind === 'nang_gat' ? 0.13 : 0.07) * Math.min(1, (minute - 390) / 60, (1010 - minute) / 60);
    ctx.fillStyle = `rgba(255,240,190,${strength})`;
    for (let i = 0; i < 4; i++) { const at = 40 + i * 150 + Math.sin(time * 0.2 + i) * 8; for (let row = 0; row < 330; row += 4) ctx.fillRect(Math.round(at - row * 0.4), 380 + row, 34 + (i % 2) * 22, 4); }
  }
}
