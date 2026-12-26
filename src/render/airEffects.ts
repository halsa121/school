import { FLOOR_LINE, wallQuad } from '../art/furniture';
import { hash2 } from '../art/px';
import type { Phenomena } from '../engine/phenomena';
import { isRaining, type Weather } from '../engine/weather';
import { FLOOR_STRIDE, WORLD, hallLine } from '../engine/worldLayout';
import type { Room } from '../types';
import { addDisc, pixelArc, pixelDisc, pixelPoly, pixelRing, discPath } from './motion/shapes';
import type { Wind } from './motion/wind';
import { PUDDLES } from './weatherEffects';

/**
 * Nắng, gió, hơi nước trên cảnh: bóng lá, bóng mây, bụi nắng, sân ngập, nước chảy trên kính...
 * Tất cả vẽ thẳng lên cảnh theo toạ độ thế giới, chỉ để ngắm.
 */
type Ctx = CanvasRenderingContext2D;
interface Box { x: number; y: number; w: number; h: number }
export interface Air { weather: Weather; now: Phenomena; minute: number; month: number; time: number; view: Box; building: Box; night: number; wind: Wind }
const frac = (v: number): number => v - Math.floor(v);
const half = (v: number): number => Math.round(v * 2) / 2;
const on = (air: Air, id: Parameters<Phenomena['get']>[0]): number => air.now.get(id) ?? 0;
const sunnyKind = (w: Weather): boolean => w.kind === 'nang_diu' || w.kind === 'nang_gat';
/** Nắng đang soi được tới sân: trời nắng, không sương, ban ngày. */
const sunOf = (air: Air): number => (!sunnyKind(air.weather) || on(air, 'suong_mu') > 0.3 ? 0 : Math.max(0, Math.min(1, (air.minute - 385) / 45, (1050 - air.minute) / 40)));
/** Nắng xế: lên dần từ 15:30, tắt trước 17:50. */
const lateOf = (air: Air): number => (air.weather.rain || !sunnyKind(air.weather) ? 0 : Math.max(0, Math.min(1, (air.minute - 930) / 50, (1070 - air.minute) / 30)));
const YARD = { top: 452, bottom: 704 } as const;

/** Bóng của tán cây: chỗ đứng, bề ngang và bề sâu. */
const SHADES = [{ x: 236, y: 462, rx: 116, ry: 24 }, { x: 586, y: 458, rx: 112, ry: 25 }, { x: 44, y: 722, rx: 58, ry: 11 }] as const;

/** Những gì nằm trên mặt đất, dưới chân mọi người. */
export function drawGroundAir(ctx: Ctx, air: Air): void {
  const { view: v, building: b, time, minute } = air, wet = on(air, 'vung_nuoc'), sun = sunOf(air), late = lateOf(air), yardRight = Math.min(b.x, v.x + v.w);
  if (v.y + v.h < 400) return;
  ctx.save();
  // Gạch, bê tông thấm nước thì sẫm màu lại.
  if (wet > 0) {
    ctx.fillStyle = `rgba(58,58,76,${0.17 * Math.min(1, wet * 1.6)})`;
    if (yardRight > v.x) ctx.fillRect(v.x, 398, yardRight - v.x, 302);
    ctx.fillRect(v.x, 700, v.w, 160);
  }
  mirrorPuddles(ctx, air, wet);
  if (on(air, 'san_ngap') > 0) flood(ctx, air, on(air, 'san_ngap'));
  // Đốm nắng lọt qua tán lá, đung đưa theo gió.
  if (sun > 0) for (const [k, s] of SHADES.entries()) {
    if (s.x + s.rx < v.x || s.x - s.rx > v.x + v.w) continue;
    ctx.fillStyle = `rgba(70,62,86,${0.075 * sun})`;
    for (const grow of [-10, -3, 4]) { pixelDisc(ctx, s.x + Math.sin(time * 0.5) * 2, s.y, s.rx + grow, s.ry + grow * 0.35); }
    for (let i = 0; i < 46; i++) {
      const a = hash2(i, k + 1) * Math.PI * 2, r = Math.sqrt(hash2(i, k + 5)), sway = Math.sin(time * 0.9 + i * 0.7) * 2.4, light = i % 3 !== 0;
      ctx.fillStyle = light ? `rgba(255,243,196,${(0.6 + 0.25 * Math.sin(time * 0.8 + i)) * sun})` : `rgba(60,62,76,${0.2 * sun})`;
      pixelDisc(ctx, s.x + Math.cos(a) * r * s.rx * 0.94 + sway, s.y + Math.sin(a) * r * s.ry * 0.9, 2.5 + (i % 4), 1.2 + (i % 3) * 0.5);
    }
  }
  // Chiều muộn, bóng toà nhà và hàng cây đổ dài ra sân.
  if (late > 0) {
    const long = 60 + 210 * Math.min(1, Math.max(0, (minute - 930) / 110));
    ctx.fillStyle = `rgba(74,52,92,${0.17 * late})`;
    pixelPoly(ctx, [[b.x + 4, YARD.top + 2], [b.x - long * 0.72, YARD.top + 2], [b.x - long, YARD.bottom], [b.x + 4, YARD.bottom]]);
    for (const x of [244, 586]) { pixelPoly(ctx, [[x + 8, 470], [x - long * 0.9, 482], [x - long * 0.9, 492], [x + 8, 478]]); pixelDisc(ctx, x - long * 0.95, 487, 40, 9); }
  }
  // Bóng mây trôi ngang sân.
  if (!air.weather.rain && minute > 420 && minute < 1010 && (air.weather.kind === 'nhieu_may' || air.weather.kind === 'nang_diu')) {
    const t = frac(time / 74 + 0.2), x = -240 + t * 1300, a = 0.11 * Math.min(1, t * 6, (1 - t) * 6);
    ctx.beginPath(); ctx.rect(v.x, 446, Math.max(0, yardRight - v.x), 256); ctx.rect(v.x, 700, v.w, 150); ctx.clip();
    // Ba lớp chồng nhau, lớp sau rộng hơn, cho mép bóng mềm.
    ctx.fillStyle = `rgba(52,60,92,${a * 0.42})`;
    for (const grow of [0, 9, 18]) { ctx.beginPath(); for (const [dx, y, rx, ry] of [[0, 560, 170, 54], [120, 610, 150, 48], [-110, 640, 120, 40], [30, 690, 170, 60], [40, 770, 190, 40]] as const) addDisc(ctx, x + dx, y, rx + grow, ry + grow * 0.5, 2); ctx.fill(); }
  }
  ctx.restore();
}

let pane: HTMLCanvasElement | undefined;
/** Chép một mảng cảnh đã vẽ rồi lật ngược xuống, như soi gương. Toạ độ thế giới. */
function mirror(ctx: Ctx, from: Box, y: number, h: number, wave: number, time: number): void {
  pane ??= document.createElement('canvas');
  const m = ctx.getTransform(), k = m.a, rows = Math.ceil(h / 3), sw = Math.min(ctx.canvas.width, Math.round(from.w * k)), sx = Math.round(from.x * k + m.e);
  if (sx + sw <= 0 || sx >= ctx.canvas.width) return;
  const left = Math.max(0, sx), width = Math.min(ctx.canvas.width, sx + sw) - left;
  // Chép mảng cần soi ra tấm riêng một lần: đọc thẳng từ khung đang vẽ thì mỗi dải lại phải sao cả khung.
  const from0 = Math.max(0, Math.floor(from.y * k + m.f)), to0 = Math.min(ctx.canvas.height, Math.ceil((from.y + from.h) * k + m.f) + 1), copy = pane.getContext('2d');
  if (to0 <= from0 || !copy) return;
  if (pane.width < width) pane.width = width; if (pane.height < to0 - from0) pane.height = to0 - from0;
  copy.imageSmoothingEnabled = false; copy.globalCompositeOperation = 'copy'; copy.drawImage(ctx.canvas, left, from0, width, to0 - from0, 0, 0, width, to0 - from0);
  for (let i = 0; i < rows; i++) {
    const src = Math.round((from.y + from.h - ((i + 1) * from.h) / rows) * k + m.f), band = Math.max(1, Math.round((from.h / rows) * k));
    if (src < from0 || src + band > to0) continue;
    ctx.drawImage(pane, 0, src - from0, width, band, (left - m.e) / k + Math.sin(time * 2 + i * 0.9) * wave, y + i * 3, width / k, 3.2);
  }
}
/** Vũng nước lớn trên sân soi bóng cây và trời. */
function mirrorPuddles(ctx: Ctx, air: Air, wet: number): void {
  if (wet < 0.45) return;
  for (const p of PUDDLES.filter((q) => q.y < 700 && q.at < wet - 0.1)) {
    const ry = Math.round(p.rx * 0.19), high = ry * 9;
    if (p.x + p.rx < air.view.x || p.x - p.rx > air.view.x + air.view.w) continue;
    ctx.save(); discPath(ctx, p.x, p.y, p.rx * 0.78, ry * 0.8); ctx.clip();
    ctx.globalAlpha = 0.42; mirror(ctx, { x: p.x - p.rx, y: 440 - high, w: p.rx * 2, h: high }, p.y - ry, ry * 2, 0.6, air.time); ctx.restore();
  }
}
/** Mưa to lâu thì sân ngập một lớp nước mỏng, soi bóng cây và toà nhà. */
function flood(ctx: Ctx, air: Air, deep: number): void {
  const { view: v, building: b, time } = air, right = b.x + 2, top = 512, h = 186;
  if (v.x > right) return;
  ctx.save();
  ctx.beginPath(); for (let x = -40; x <= right; x += 4) { const edge = Math.round(top + 5 + Math.sin(x / 47) * 5 + Math.sin(x / 19) * 2); ctx.rect(x, edge, Math.min(4, right - x), top + h - edge); } ctx.clip();
  ctx.globalAlpha = 0.52 * deep; mirror(ctx, { x: Math.max(0, v.x), y: 222, w: Math.min(right, v.x + v.w) - Math.max(0, v.x), h: 230 }, top, h, 1.4, time);
  ctx.globalAlpha = 1; ctx.fillStyle = `rgba(142,182,206,${0.36 * deep})`; ctx.fillRect(-40, top, right + 40, h);
  for (let i = 0; i < 34; i++) { const y = top + 8 + hash2(i, 3) * (h - 12), x = hash2(i, 5) * right + Math.sin(time * 0.7 + i) * 5; ctx.fillStyle = `rgba(255,255,255,${0.34 * deep})`; ctx.fillRect(half(x), half(y), 8 + (i % 5) * 5, 0.75); }
  if (isRaining(air.weather, air.minute)) for (let i = 0; i < 40; i++) {
    const beat = time * 1.1 + i * 0.31, step = Math.floor(frac(beat) * 3), n = Math.floor(beat);
    ctx.fillStyle = `rgba(250,253,255,${[0.7, 0.45, 0.2][step]! * deep})`;
    pixelRing(ctx, hash2(i, n) * right, top + 10 + hash2(n, i + 7) * (h - 16), 2 + step * 3, 1 + step);
  }
  ctx.restore();
}

/** Bóng người đổ dài lúc chiều muộn. */
export function drawLongShadow(ctx: Ctx, air: Air, x: number, y: number): void {
  const late = lateOf(air);
  if (late <= 0) return;
  const long = 16 + 40 * Math.min(1, Math.max(0, (air.minute - 930) / 110));
  ctx.fillStyle = `rgba(74,52,92,${0.2 * late})`;
  ctx.fillRect(Math.round(x - long * 0.5), y - 2, Math.round(long * 0.5) - 3, 1); ctx.fillRect(Math.round(x - long - 2), y - 1, Math.round(long) + 5, 2); ctx.fillRect(Math.round(x - long - 4), y + 1, Math.round(long) + 9, 1); ctx.fillRect(Math.round(x - long - 1), y + 2, Math.round(long * 0.6), 1);
}

/** Vết giày ướt trên hành lang khi ngoài trời đang mưa hoặc vừa tạnh. */
export function drawFootprints(ctx: Ctx, air: Air, stairways: readonly number[], floors: number): void {
  const { weather, minute, view: v, building: b } = air;
  if (!weather.rain || minute < weather.rain[0] + 6 || minute > weather.rain[1] + 35) return;
  const fade = Math.min(1, (minute - weather.rain[0]) / 20, (weather.rain[1] + 35 - minute) / 25);
  for (let f = 1; f <= Math.min(floors, 4); f++) for (const left of stairways) for (let i = 0; i < 22 - f * 4; i++) {
    const x = left + 118 + i * 15, y = hallLine(f) + (i % 2 ? 1.5 : -1.5) - 13;
    if (x < v.x || x > v.x + v.w || x > b.x + b.w - 20 || y < v.y || y > v.y + v.h) continue;
    ctx.fillStyle = `rgba(74,98,118,${0.34 * fade * (1 - i / 24)})`;
    pixelDisc(ctx, x, y, 3.2, 1.1); pixelDisc(ctx, x - 3.6, y, 1.3, 0.8);
    if (i % 5 === 2) { ctx.fillStyle = `rgba(210,232,244,${0.5 * fade})`; ctx.fillRect(half(x + 2), half(y - 1), 5, 0.75); }
  }
}

/** Trước cảnh: bụi nắng, bông gòn, chuồn chuồn, bụi cuộn, nước tràn mái, sương trên nóc. */
export function drawFrontAir(ctx: Ctx, air: Air): void {
  const { view: v, building: b, time, weather, minute } = air, wet = isRaining(weather, minute), late = lateOf(air);
  ctx.save(); ctx.beginPath(); ctx.rect(v.x, v.y, Math.max(0, b.x - v.x), v.h); ctx.clip();
  if (late > 0) for (let i = 0; i < 70; i++) {
    const x = v.x + frac(hash2(i, 2) + time * 0.006 * (1 + (i % 3))) * v.w, y = v.y + frac(hash2(i, 8) - time * 0.008 * (1 + (i % 4) / 3)) * v.h, a = (0.35 + 0.35 * Math.sin(time * 1.3 + i * 1.7)) * late;
    if (y > 700 || a < 0.05) continue;
    ctx.fillStyle = `rgba(255,226,150,${a})`; ctx.fillRect(half(x + Math.sin(time * 0.6 + i) * 6), half(y), i % 4 ? 1.5 : 2, i % 4 ? 1.5 : 2);
  }
  const cotton = on(air, 'bong_gon');
  for (let i = 0; i < 44 * cotton; i++) {
    const t = frac(time * (0.018 + (i % 5) * 0.004) + i * 0.137), x = v.x + frac(t + hash2(i, 4)) * (v.w + 40) - 20, y = 300 + hash2(i, 6) * 360 + Math.sin(time * 0.8 + i) * 14 + t * 30;
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,.5)' : 'rgba(214,214,226,.6)'; pixelDisc(ctx, x, y, 4.4, 3.6);
    ctx.fillStyle = 'rgba(255,255,255,.95)'; pixelDisc(ctx, x, y, 2.5, 2);
  }
  const flies = on(air, 'chuon_chuon');
  if (flies > 0) for (let i = 0; i < 9; i++) {
    const cx = 90 + i * 66, a = time * (0.7 + (i % 3) * 0.16) + i * 2, x = cx + Math.cos(a) * 46, y = 566 + (i % 4) * 22 + Math.sin(a * 1.7) * 9, dir = Math.sin(a) > 0 ? -1 : 1, beat = Math.floor(time * 22 + i) % 2;
    ctx.globalAlpha = Math.min(1, flies * 1.4);
    ctx.fillStyle = i % 3 ? '#b8452e' : '#4f7f9a'; ctx.fillRect(half(dir > 0 ? x - 9 : x), half(y), 9, 1.5); ctx.fillRect(half(dir > 0 ? x : x - 4), half(y - 1), 4, 3);
    ctx.fillStyle = 'rgba(236,246,252,.85)'; for (const s of [-1, 1]) { for (let j = 0; j < 4; j++) ctx.fillRect(Math.round(x) + s * (1 + j) - (s < 0 ? 1 : 0), Math.round(y) + (beat ? -2 - j : 2 + (j >> 1)), 2, 1); }
    ctx.globalAlpha = 1;
  }
  const dust = on(air, 'bui_cuon');
  if (dust > 0) {
    // Cột bụi xoáy: chân hẹp, ngọn loe, từng vòng quay lệch nhau.
    const cx = frac(time * 0.045) * (b.x + 60) - 60, foot = 628, ring = (u: number): readonly [number, number, number] => [cx + Math.sin(time * 2.2 + u * 4) * 7 * u, foot - u * 82, 5 + u * 25];
    for (let i = 0; i <= 20; i++) { const [x, y, r] = ring(i / 20); ctx.fillStyle = `rgba(222,190,142,${0.2 * dust * (1 - i / 26)})`; pixelDisc(ctx, x, y, r, 3 + r * 0.24); }
    for (let i = 0; i < 26; i++) {
      const [x, y, r] = ring(i / 26), a = time * (7 - i * 0.12) + i * 2.1;
      ctx.fillStyle = i % 2 ? `rgba(150,108,70,${0.55 * dust * (1 - i / 34)})` : `rgba(255,246,226,${0.75 * dust * (1 - i / 34)})`;
      pixelArc(ctx, x, y, r, r * 0.26, a, a + 1.5 + (i % 3) * 0.4, 1 + (i % 2));
    }
    for (let i = 0; i < 12; i++) { const t = frac(time * 0.9 + i / 12), side = i % 2 ? 1 : -1; ctx.fillStyle = `rgba(196,156,108,${0.6 * dust * (1 - t)})`; pixelDisc(ctx, cx + side * (4 + t * 30), foot + 2 - t * 6, 3 + t * 6, 1.6 + t * 2.4); }
  }
  ctx.restore();
  if (wet && weather.kind !== 'mua_phun') roofWater(ctx, air);
  const fog = on(air, 'suong_mu');
  if (fog > 0 && b.y > v.y - 60) for (let i = 0; i < 9; i++) {
    // Sương vắt ngang nóc nhà.
    const x = b.x + frac(i / 9 + time * 0.004) * (b.w + 200) - 100; ctx.fillStyle = `rgba(246,250,252,${0.2 * fog})`;
    for (let k = 0; k < 3; k++) { pixelDisc(ctx, x + k * 26, b.y - 6 - k * 5, 74 - k * 14, 13 - k * 2); }
  }
  notices(ctx, air);
}

/** Nước bắn trên mái, rồi tràn máng xối chảy thành dòng xuống mép nhà. */
function roofWater(ctx: Ctx, air: Air): void {
  const { building: b, view: v, time, weather } = air, strong = weather.heavy ? 1 : 0.55;
  if (b.y > v.y - 10 && b.y < v.y + v.h) { ctx.fillStyle = 'rgba(240,250,255,.85)'; for (let i = 0; i < 70; i++) {
    const beat = time * 2.6 + i * 0.41, t = frac(beat), x = Math.max(b.x, v.x) + hash2(i, Math.floor(beat)) * Math.min(b.w, v.w);
    if (x < b.x + b.w) for (const s of [-1, 1]) ctx.fillRect(half(x + s * (1 + t * 4)), half(b.y + 1 - Math.sin(t * Math.PI) * 5), 1, 1);
  } }
  for (const x of [b.x - 3, b.x + b.w - 5]) {
    if (x < v.x - 12 || x > v.x + v.w) continue;
    ctx.fillStyle = `rgba(196,222,238,${0.62 * strong})`;
    for (let y = b.y + 4; y < b.y + b.h; y += 4) { const wob = Math.sin(y / 9 - time * 13) * 0.9; ctx.fillRect(half(x + wob), y, 2.5 + strong * 1.5 + (hash2(Math.floor(y / 4 - time * 26), 1) > 0.6 ? 1 : 0), 4); }
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    for (let y = b.y + 6 + frac(time * 3) * 22; y < b.y + b.h; y += 22) ctx.fillRect(half(x + 1), half(y), 1, 7);
    for (let i = 0; i < 9; i++) { const t = frac(time * 2.2 + i / 9); ctx.fillRect(half(x + 2 + (i % 2 ? 1 : -1) * t * 11), half(b.y + b.h - Math.sin(t * Math.PI) * (6 + (i % 3) * 3)), 1.5, 1.5); }
  }
}
/** Mấy tờ giấy ghim trên bảng tin lật phật khi cơn gió đi ngang qua. */
function notices(ctx: Ctx, air: Air): void {
  for (const [i, [x, y, w]] of ([[494, 398, 7], [509, 403, 9], [530, 399, 7], [539, 405, 6]] as const).entries()) {
    const gust = Math.min(1.2, air.wind.at(x)), flap = (0.4 + Math.sin(air.time * 8 + i * 1.9) * 0.6) * gust * 3.4;
    ctx.fillStyle = 'rgba(92,70,58,.4)'; ctx.fillRect(x + 0.5, y + 1, w, 7);
    ctx.fillStyle = ['#fffaf0', '#fdf0b8', '#e4f0fa', '#fbe0e4'][i] ?? '#fff';
    for (let j = 0; j < 7 - Math.round(Math.abs(flap) * 0.6); j++) ctx.fillRect(x + Math.round((flap * j) / 7), y + j, w, 1);
    ctx.fillStyle = '#d9483e'; ctx.fillRect(x + w / 2 - 0.5, y, 1.5, 1.5);
  }
}

/** Mối cánh bay quanh bóng đèn hành lang tối sau mưa. */
export function drawTermites(ctx: Ctx, air: Air, lamps: readonly (readonly [number, number])[]): void {
  const power = on(air, 'moi_canh');
  if (power <= 0) return;
  for (const [k, [x, y]] of lamps.entries()) {
    if (x < air.view.x - 40 || x > air.view.x + air.view.w + 40) continue;
    ctx.fillStyle = `rgba(255,236,190,${0.1 * power})`; pixelDisc(ctx, x, y, 46, 30);
    for (let i = 0; i < 24 * power; i++) {
      const a = air.time * (1.6 + (i % 5) * 0.5) * (i % 2 ? 1 : -1) + i * 1.3, r = 8 + (i % 6) * 6 + Math.sin(air.time * 3 + i) * 5, px = x + Math.cos(a) * r, py = y + Math.sin(a * 1.3) * r * 0.62;
      ctx.fillStyle = (Math.floor(air.time * 18) + i + k) % 2 ? 'rgba(255,246,222,.95)' : 'rgba(214,170,116,.9)';
      ctx.fillRect(half(px), half(py), 4, 1.5); ctx.fillStyle = '#7a4a2c'; ctx.fillRect(half(px + 1), half(py + 1), 2, 1);
    }
  }
}

/** Ô vừa che mưa vẩy nước quanh mép tán, vẩy mạnh khi bước vào hiên. */
export function drawUmbrellaDrops(ctx: Ctx, air: Air, x: number, y: number, clock: number): void {
  const near = x > air.building.x - 70, n = near ? 9 : 3;
  ctx.fillStyle = 'rgba(232,246,255,.9)';
  for (let i = 0; i < n; i++) {
    const t = frac(clock * (near ? 1.9 : 0.9) + i / n), side = i % 2 ? 1 : -1, far = near ? 8 + (i % 3) * 5 : 1;
    ctx.fillRect(half(x + 5 + side * (17 + t * far)), half(y - 50 + t * t * 34 - (near ? Math.sin(t * Math.PI) * 7 : 0)), 1, near ? 1.5 : 2);
  }
}

/** Phòng nào có cửa sổ ở vách phải; các phòng khác vách kín. */
const BLIND: ReadonlySet<Room['type']> = new Set(['hoi_truong', 'vuon_sinh_hoc', 'nha_the_chat', 'lan_xe', 'lan_xe_gv', 'cong_phu', 'nha_ve_sinh', 'san_the_duc']);
/** Khung kính nghiêng theo phối cảnh, cắt bằng từng cột pixel để mép không bị nhòe. */
function quadPath(ctx: Ctx, pts: readonly (readonly [number, number])[]): void {
  const xs = pts.map((p) => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), near = pts.filter((p) => Math.abs(p[0] - x0) < 1).map((p) => p[1]), far = pts.filter((p) => Math.abs(p[0] - x1) < 1).map((p) => p[1]);
  ctx.beginPath();
  for (let x = Math.round(x0); x < Math.round(x1); x++) { const t = (x - x0) / (x1 - x0 || 1), top = Math.round(Math.min(...near) * (1 - t) + Math.min(...far) * t), low = Math.round(Math.max(...near) * (1 - t) + Math.max(...far) * t); ctx.rect(x, top, 1, low - top); }
}

/** Hiệu ứng bên trong một căn phòng, vẽ sau người và đồ đạc. `ctx` đã cắt theo khung phòng. */
export function drawRoomAir(ctx: Ctx, air: Air, room: Room, rect: Box, people: number): void {
  const { weather, minute, time, now } = air, wet = isRaining(weather, minute), glass = !BLIND.has(room.type), lesson = room.type === 'phong_hoc', seed = rect.x * 0.013 + rect.y * 0.07;
  // Vườn sân thượng để trời: mưa rơi thẳng xuống luống rau, chừa phần có nhà kính.
  if (room.type === 'vuon_sinh_hoc' && wet) {
    const dry = room.level >= 6 ? rect.x + 196 : Infinity, n = weather.heavy ? 46 : 26;
    for (let i = 0; i < n; i++) { const t = frac(time * (1.1 + (i % 5) * 0.14) + hash2(i, 41)), x = rect.x + hash2(i, 17) * rect.w, y = rect.y + t * 190; ctx.fillStyle = 'rgba(214,236,250,.7)'; if (x < dry || x > dry + 158 || y > rect.y + 128) ctx.fillRect(half(x - t * 6), half(y), 1, 5); if (t > 0.94 && x < dry) ctx.fillRect(half(x - 7), Math.round(rect.y + 150 + hash2(i, 5) * 42), 3, 1); }
  }
  if (glass) {
    const quad = wallQuad(rect.w, 'right', 0.14, 0.82, 30, lesson ? 86 : 74).map(([x, y]) => [rect.x + x, rect.y + y] as const), xs = quad.map((p) => p[0]), ys = quad.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const misty = now.has('nom_am') ? 0.66 : weather.temp <= 16 ? 0.58 : wet && weather.heavy ? 0.3 : 0;
    ctx.save(); quadPath(ctx, quad); ctx.clip();
    if (misty > 0) {
      // Kính mờ hơi nước, có chỗ ai đó lấy tay quệt.
      ctx.fillStyle = `rgba(232,242,246,${misty})`; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      ctx.fillStyle = 'rgba(120,150,160,.6)'; const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      if (hash2(Math.round(rect.x), 5) > 0.4) { pixelRing(ctx, cx, cy, 3, 4); ctx.fillRect(Math.round(cx) - 1, Math.round(cy) + 1, 3, 1); }
    }
    if (wet || misty > 0.4) for (let i = 0; i < 9; i++) {
      // Từng vệt nước ngoằn ngoèo chảy xuống mặt kính.
      const t = frac(time * (0.07 + (i % 4) * 0.035) * (wet ? 1.6 : 0.4) + hash2(i, 2)), x = x0 + 1 + hash2(i, 9) * (x1 - x0 - 2), head = y0 + t * (y1 - y0 + 24);
      ctx.fillStyle = 'rgba(238,249,255,.55)'; for (let k = 0; k < 12; k++) ctx.fillRect(half(x + Math.sin((head - k * 2) / 6 + i) * 1.2), half(head - k * 2), 1, 2);
      ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.fillRect(half(x + Math.sin(head / 6 + i) * 1.2), half(head), 1.5, 2);
    }
    const sun = sunOf(air);
    if (sun > 0.4 && !wet) {
      // Một vệt loá chạy ngang mặt kính.
      const t = frac(time / 9 + seed); if (t < 0.16) { ctx.fillStyle = 'rgba(255,255,240,.5)'; const x = x0 - 8 + (t / 0.16) * (x1 - x0 + 16); pixelPoly(ctx, [[x, y0], [x + 4, y0], [x - 3, y1], [x - 7, y1]]); }
    }
    ctx.restore();
    if (sun > 0.4 && !wet) { const t = frac(time / 9 + seed); if (t > 0.06 && t < 0.12) { ctx.fillStyle = 'rgba(255,255,248,.95)'; const gx = half((x0 + x1) / 2), gy = half(y0 + 16); ctx.fillRect(gx - 4, gy, 9, 1); ctx.fillRect(gx, gy - 4, 1, 9); } }
    if (room.level >= 4) curtainSway(ctx, air, rect, lesson);
    if (lesson && sun > 0 && !wet) sunbeam(ctx, air, rect, sun, [x0, y0, y1]);
  }
  // Phòng có máy lạnh, trời trên 35 độ thì thấy luồng hơi mát lượn xuống.
  if (room.level >= 6 && glass && weather.temp > 35 && people > 0) {
    const ax = rect.x + rect.w - 47, ay = rect.y + 29;
    for (let i = 0; i < 5; i++) for (let k = 0; k < 11; k++) { const t = frac(time * 0.32 + i / 5) * 0.8 + k * 0.018, x = ax - 12 + i * 6 - t * 30 + Math.sin(t * 9 + i) * 3; ctx.fillStyle = `rgba(217,242,250,${0.85 * Math.sin(Math.min(1, t) * Math.PI)})`; ctx.fillRect(half(x), half(ay + t * 38), 2.5, 1.5); }
  }
  // Giông to, đèn ống chập chờn rồi sáng lại.
  if (now.has('sam_set') && people > 0) {
    const turn = Math.floor(time / 5.3 + seed), t = frac(time / 5.3 + seed), dim = hash2(turn, Math.round(rect.x)) > 0.45 && t < 0.14 ? [0.34, 0.05, 0.4, 0.1, 0.28, 0.04][Math.floor((t / 0.14) * 6)] ?? 0 : 0;
    if (dim > 0) { ctx.fillStyle = `rgba(26,30,62,${dim})`; ctx.fillRect(rect.x, rect.y, rect.w, rect.h); }
  }
}
/** Vệt nắng xiên từ cửa sổ, bụi phấn lơ lửng trong nắng. */
function sunbeam(ctx: Ctx, air: Air, rect: Box, sun: number, [x0, y0, y1]: readonly [number, number, number]): void {
  const warm = air.minute > 900, long = 150 + (warm ? 34 : 0), floor = rect.y + FLOOR_LINE + 60, tone = warm ? '255,208,120' : '255,244,196', power = sun * (air.weather.kind === 'nang_gat' ? 1 : 0.75);
  for (const [a, b] of [[0, 0.42], [0.54, 0.96]] as const) {
    // Ba nấc sáng tách bạch thay cho dải chuyển màu mịn; nhìn kỹ thấy từng bậc.
    const top = y0 + (y1 - y0) * a, low = y0 + (y1 - y0) * b, left = x0 - long - 40, right = x0 + 4, up = Math.min(floor - 10, top + 74), down = Math.min(floor, low + 74);
    for (const [from, to, alpha] of [[0, 0.34, 0.34], [0.34, 0.68, 0.2], [0.68, 1, 0.09]] as const) {
      ctx.fillStyle = `rgba(${tone},${alpha * power})`;
      for (let x = Math.round(right - (right - left) * to); x < Math.round(right - (right - left) * from); x += 2) { const t = (right - x) / (right - left), yTop = Math.round(top + (up - top) * t), yLow = Math.round(low + (down - low) * t); ctx.fillRect(x, yTop, 2, yLow - yTop); }
    }
  }
  for (let i = 0; i < 34; i++) {
    const t = frac(hash2(i, 3) + air.time * 0.012 * (1 + (i % 3) * 0.4)), u = hash2(i, 7), x = x0 - t * long, y = y0 + (y1 - y0) * u + t * 62 + Math.sin(air.time * 0.7 + i) * 4, glow = 0.5 + 0.5 * Math.sin(air.time * 1.1 + i * 2.1);
    ctx.fillStyle = `rgba(255,252,232,${(0.35 + 0.6 * glow) * power * (1 - t * 0.6)})`; ctx.fillRect(half(x), half(y), i % 3 ? 1.5 : 2, i % 3 ? 1.5 : 2);
  }
}
/** Rèm phồng nhẹ theo gió. */
function curtainSway(ctx: Ctx, air: Air, rect: Box, lesson: boolean): void {
  const gust = 0.8 + Math.min(1.4, air.wind.at(rect.x + rect.w)) * 1.8;
  for (const [i, [u0, u1]] of (lesson ? [[0.07, 0.22], [0.78, 0.95]] as const : [[0.02, 0.24], [0.76, 0.98]] as const).entries()) {
    const q = wallQuad(rect.w, 'right', u0, u1, lesson ? 24 : 20, lesson ? 95 : 84).map(([x, y]) => [rect.x + x, rect.y + y] as const), ys = q.map((p) => p[1]), xs = q.map((p) => p[0]), top = Math.min(...ys), low = Math.max(...ys), left = Math.min(...xs), wide = Math.max(...xs) - left;
    for (let k = 0; k < 2; k++) for (let y = top + 6; y < low - 4; y += 2) { const v = (y - top) / (low - top), dx = Math.sin(air.time * 1.6 + v * 5 + i * 2 + k) * gust * v; ctx.fillStyle = k ? 'rgba(30,30,60,.22)' : 'rgba(255,255,255,.3)'; ctx.fillRect(half(left + wide * (0.3 + k * 0.35) + dx), half(y), 1, 2); }
  }
}
/** Đèn hành lang từng tầng, chỗ mối cánh hay bu. */
export const hallLamps = (stairways: readonly number[], floors: number): (readonly [number, number])[] => stairways.flatMap((left) => Array.from({ length: Math.min(3, floors) }, (_, f) => [left + 80, WORLD.baseY - f * FLOOR_STRIDE - 118] as const));
