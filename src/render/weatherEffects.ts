import { LA_XOAY } from '../art/library/weather';
import { finePx, hash2, mixHex, smoothNoise, type Hex } from '../art/px';
import { FLOOR_STRIDE, WORLD } from '../engine/worldLayout';
import type { Phenomena } from '../engine/phenomena';
import { isRaining, rainPower, type Weather } from '../engine/weather';
import { asset, stamp, widthOf } from './assets';
import { pixelDisc, pixelRing, pixelStreak } from './motion/shapes';
import type { Wind } from './motion/wind';

interface View { x: number; y: number; w: number; h: number }
/** Vùng ngoài trời và khối nhà: mưa rơi dày ngoài sân, trước mặt phòng thì thưa để còn nhìn rõ bên trong. */
interface Scene extends View { building: { x: number; y: number; w: number; h: number }; roof?: Shape }
type Shape = readonly (readonly [number, number])[];
export const traceShape = (ctx: CanvasRenderingContext2D, shape: Shape): void => { shape.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.closePath(); };
/** Điểm có nằm trong vùng có mái không. */
export const inShape = (shape: Shape, x: number, y: number): boolean => shape.reduce((inside, [ax, ay], i) => { const [bx, by] = shape[(i + 1) % shape.length] ?? [ax, ay]; return (ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !inside : inside; }, false);
const frac = (v: number): number => v - Math.floor(v);

// --- Vũng nước -------------------------------------------------------------

interface Puddle { x: number; y: number; rx: number; seed: number; at: number }
/** Chỗ trũng trên sân, vỉa hè và lòng đường; `at` càng nhỏ thì đọng sớm, khô muộn. */
export const PUDDLES: readonly Puddle[] = [
  { x: 214, y: 566, rx: 40, seed: 1, at: 0.1 }, { x: 470, y: 604, rx: 34, seed: 2, at: 0.18 }, { x: 92, y: 634, rx: 30, seed: 3, at: 0.3 }, { x: 352, y: 652, rx: 26, seed: 4, at: 0.42 },
  { x: 250, y: 496, rx: 22, seed: 5, at: 0.55 }, { x: 520, y: 520, rx: 20, seed: 6, at: 0.66 },
  ...Array.from({ length: 14 }, (_, i): Puddle => ({ x: 60 + i * 230 + Math.round(hash2(i, 7) * 90), y: i % 2 ? 734 : 796 + Math.round(hash2(i, 9) * 34), rx: i % 2 ? 24 : 38, seed: 10 + i, at: 0.12 + hash2(i, 5) * 0.5 })),
];
const flat = (p: Puddle): number => (p.y > 725 && p.y < 745 ? 3 : Math.round(p.rx * 0.19));
function paintPuddle(rx: number, ry: number, seed: number): ReturnType<typeof finePx> {
  const w = rx * 2 + 8, h = ry * 2 + 8, px = finePx(w, h);
  for (let y = 0; y < h; y += 0.5) for (let x = 0; x < w; x += 0.5) {
    const u = (x - w / 2) / rx, v = (y - h / 2) / ry, d = Math.hypot(u, v) + (smoothNoise(x / 7 + seed * 9, y / 3, seed) - 0.5) * 0.5;
    if (d > 1) continue;
    const c: Hex = v < -0.35 ? 0x7f9fb0 : mixHex(0x9cc1d3, 0xd8edf4, Math.max(0, smoothNoise(x / 9 + seed, y / 2, 5) * 1.5 - 0.45));
    px.veil(x, y, d > 0.9 ? 0x7d8f98 : c, d > 0.9 ? 0.45 : 0.78);
  }
  for (let i = 0; i < rx * 0.7; i += 0.5) px.veil(w / 2 - rx * 0.4 + i, h / 2 - ry * 0.25, 0xffffff, 0.75);
  return px;
}
const puddleSize = (p: Puddle, wet: number): number => (wet <= p.at ? 0 : 0.55 + Math.min(1, (wet - p.at) * 2.2) * 0.45);

/** Vũng nước nằm dưới chân mọi người; đang mưa thì gợn vòng tròn. */
export function drawPuddles(ctx: CanvasRenderingContext2D, wet: number, raining: boolean, time: number, view: View): void {
  if (wet <= 0) return;
  for (const p of PUDDLES) {
    const size = puddleSize(p, wet), ry = flat(p);
    if (size === 0 || p.x + p.rx < view.x || p.x - p.rx > view.x + view.w || p.y < view.y || p.y > view.y + view.h + 10) continue;
    const image = asset(`troi/vung_${p.seed}`, () => paintPuddle(p.rx, ry, p.seed)), w = (p.rx * 2 + 8) * size, h = (ry * 2 + 8) * size;
    ctx.globalAlpha = Math.min(1, size * 1.05);
    ctx.drawImage(image, Math.round(p.x - w / 2), Math.round(p.y - h / 2), w, h);
    ctx.globalAlpha = 1;
    if (raining) for (let i = 0; i < 4; i++) {
      // Giọt rơi xuống vũng: vòng gợn nở qua ba nấc bán kính rồi tắt.
      const beat = time * 0.9 + i / 4 + p.seed * 0.17, n = Math.floor(beat), step = Math.floor(frac(beat) * 3);
      ctx.fillStyle = ['rgba(245,251,255,.9)', 'rgba(245,251,255,.6)', 'rgba(245,251,255,.3)'][step] ?? '';
      pixelRing(ctx, p.x + (hash2(n, i) - 0.5) * p.rx * 1.1 * size, p.y + (hash2(n, i + 9) - 0.5) * ry * 0.9, 2 + step * 3, 1 + Math.min(step, ry - 1));
    }
  }
}
/** Nước bắn lên quanh chân người đang đi qua vũng. */
export function drawSplash(ctx: CanvasRenderingContext2D, wet: number, x: number, y: number, step: number): void {
  if (wet <= 0 || !PUDDLES.some((p) => puddleSize(p, wet) > 0 && ((x - p.x) / p.rx) ** 2 + ((y - p.y) / (flat(p) + 2)) ** 2 < 0.8)) return;
  const t = frac(step * 2.6);
  ctx.fillStyle = `rgba(236,248,255,${0.95 - t * 0.6})`;
  for (const [dx, up] of [[-7, 5], [-4, 8], [4, 7], [8, 4]] as const) ctx.fillRect(Math.round((x + dx * (0.6 + t)) * 2) / 2, Math.round((y - Math.sin(t * Math.PI) * up) * 2) / 2, 1.5, 1.5);
}

// --- Bầu trời ---------------------------------------------------------------

const BOW = [0xe0594a, 0xf08a4b, 0xf6cf4a, 0x6fb36a, 0x5f9ed0, 0x6a6fc4, 0x9a80c4] as const;
const BOW_R = 210;
function paintRainbow(): ReturnType<typeof finePx> {
  const px = finePx(BOW_R * 2, BOW_R);
  // Cung chính và cung phụ mờ, đảo màu, ở phía ngoài.
  const arc = (r: number, band: number, alpha: number, flip: boolean) => { for (let a = Math.PI; a <= Math.PI * 2; a += 0.0011) for (let d = 0; d < band * 7; d += 0.5) { const k = Math.min(6, Math.floor(d / band)), c = BOW[flip ? 6 - k : k] as Hex, x = Math.round((BOW_R + Math.cos(a) * (r - d)) * 2) / 2, y = Math.round((BOW_R + Math.sin(a) * (r - d)) * 2) / 2, soft = Math.min(1, (d + 1) / band, (band * 7 - d) / band), key = y * 100000 + x; if (seen.has(key)) continue; seen.add(key); px.veil(x, y, c, alpha * soft * Math.min(1, (BOW_R - y) / 70)); } };
  const seen = new Set<number>();
  arc(BOW_R - 24, 3, 0.62, false);
  arc(BOW_R - 2, 2, 0.2, true);
  return px;
}
function paintBolt(seed: number): ReturnType<typeof finePx> {
  const px = finePx(90, 190), fork = (x: number, y: number, long: number, th: number, lean: number): void => {
    for (let i = 0; i < long; i++) {
      const nx = x + (hash2(seed * 31 + i, Math.round(y)) - 0.5) * 17 + lean, ny = y + 9 + hash2(i, seed) * 7;
      px.line(x, y, nx, ny, 0xb9c4f6, th + 2); px.line(x, y, nx, ny, 0xffffff, th);
      if (th > 1 && i % 4 === 2) fork(nx, ny, 4, 1, i % 8 === 2 ? -5 : 5);
      x = nx; y = ny;
    }
  };
  fork(45, 0, 14, 1.5, 0);
  return px;
}
/** Nhịp sét: mỗi lượt chừng bảy giây có thể lóe một lần, chớp hai nhịp rồi tắt theo từng bậc. */
export function flashAt(time: number): { power: number; seed: number } {
  const turn = Math.floor(time / 6.8), t = time - turn * 6.8 - hash2(turn, 3) * 5;
  return { seed: turn, power: hash2(turn, 8) > 0.72 || t < 0 || t > 0.6 ? 0 : t < 0.09 ? 1 : t < 0.16 ? 0 : t < 0.25 ? 0.85 : t < 0.4 ? 0.3 : 0.12 };
}
/** Phần nằm sau nhà cửa, vẽ theo tọa độ màn hình: cầu vồng và tia sét. */
export function drawSkyPhenomena(ctx: CanvasRenderingContext2D, now: Phenomena, time: number, w: number, horizon: number): void {
  const bow = now.get('cau_vong') ?? 0, storm = now.get('sam_set') ?? 0, { power, seed } = flashAt(time);
  if (bow > 0) { ctx.globalAlpha = bow; stamp(ctx, asset('troi/cau_vong', paintRainbow), Math.round(Math.min(w * 0.42, 330) - BOW_R), Math.round(horizon - BOW_R - 70)); ctx.globalAlpha = 1; }
  if (storm > 0 && power > 0.2) { ctx.globalAlpha = Math.min(1, power * 1.2) * storm; stamp(ctx, asset(`troi/set_${seed % 4}`, () => paintBolt(seed % 4)), Math.round(hash2(seed, 5) * Math.max(60, Math.min(w, 620) - 90)), Math.round(horizon - 385)); ctx.globalAlpha = 1; }
}

// --- Lớp phủ trước cảnh ------------------------------------------------------

const BANK_W = 420, BANK_H = 110;
/** Dải sương liền mép trái phải, đậm ở giữa, tan ra trên dưới. */
function paintFogBank(seed: number): ReturnType<typeof finePx> {
  const px = finePx(BANK_W, BANK_H), at = (u: number, y: number) => 0.65 * smoothNoise(u / 42 + 9, y / 17, seed) + 0.35 * smoothNoise(u / 15 + 9, y / 8, seed + 3);
  for (let y = 0; y < BANK_H; y += 0.5) for (let x = 0; x < BANK_W; x += 0.5) {
    const t = x / BANK_W, n = at(x + BANK_W, y) * (1 - t) + at(x, y) * t, edge = Math.sin((y / BANK_H) * Math.PI);
    px.veil(x, y, 0xf6fafc, Math.max(0, n * 1.35 - 0.2) * edge * 0.85);
  }
  return px;
}
function fogBank(ctx: CanvasRenderingContext2D, seed: number, y: number, drift: number, alpha: number, view: View): void {
  if (y > view.y + view.h || y + BANK_H < view.y) return;
  const image = asset(`troi/suong_${seed}`, () => paintFogBank(seed)), w = widthOf(image), from = view.x - ((((view.x - drift) % w) + w) % w);
  ctx.globalAlpha = alpha;
  for (let x = from; x < view.x + view.w; x += w) stamp(ctx, image, Math.round(x * 2) / 2, y);
  ctx.globalAlpha = 1;
}
/** Vệt gió lượn, thuôn hai đầu. */
function streaks(ctx: CanvasRenderingContext2D, n: number, speed: number, color: string, view: View, time: number): void {
  const { x, y, w, h } = view;
  for (let i = 0; i < n; i++) {
    const t = frac(time * speed + i * 0.173), long = 26 + hash2(i, 4) * 34, left = x + t * (w + long * 2) - long, top = y + frac(i * 0.381) * h;
    for (let k = 0; k < long; k += 2) { ctx.globalAlpha = Math.sin((k / long) * Math.PI) * 0.75; ctx.fillStyle = color; ctx.fillRect(Math.round((left + k) * 2) / 2, Math.round((top + Math.sin(k / 10 + i) * 2) * 2) / 2, 2, 0.75); }
  }
  ctx.globalAlpha = 1;
}
/** Lá, cành khô bị gió cuốn ngang. */
function flyingLeaves(ctx: CanvasRenderingContext2D, n: number, speed: number, fall: number, colors: readonly string[], view: View, time: number): void {
  const { x, y, w, h } = view;
  for (let i = 0; i < n; i++) {
    const t = frac(time * speed * (0.8 + hash2(i, 2) * 0.5) + i * 0.137), px = x + t * (w + 60) - 30, py = y + frac(hash2(i, 6) + t * fall) * h + Math.sin(time * 4 + i) * 8; const flip = Math.floor(time * 6 + i) % 2;
    ctx.fillStyle = colors[i % colors.length] ?? '#8a7a3a';
    ctx.fillRect(Math.round(px) - (flip ? 2 : 1), Math.round(py), flip ? 4 : 2, flip ? 1 : 2);
  }
}

const rainDrops = new Map<string, HTMLCanvasElement>();
/** Vệt một hạt mưa, vẽ sẵn theo độ xiên: mỗi hạt chỉ còn một lần dán hình. */
function rainDrop(lean: number, long: number, color: string): HTMLCanvasElement {
  const key = `${lean}|${long}|${color}`, kept = rainDrops.get(key);
  if (kept) return kept;
  const canvas = document.createElement('canvas');
  canvas.width = Math.abs(lean) + 1; canvas.height = long + 2;
  const ctx = canvas.getContext('2d');
  if (ctx) { ctx.fillStyle = color; pixelStreak(ctx, lean < 0 ? -lean : 0, 0, lean, long); }
  rainDrops.set(key, canvas);
  return canvas;
}

function rainfall(ctx: CanvasRenderingContext2D, weather: Weather, power: number, sunny: boolean, time: number, view: Scene, wind: Wind): void {
  const { x, y, w, h, building: b } = view;
  const drizzle = weather.kind === 'mua_phun', fierce = weather.kind === 'bao' || weather.kind === 'giong' || weather.kind === 'mua_lon';
  const count = Math.round(Math.min(900, (w * h) / (drizzle ? 1300 : sunny ? 1500 : fierce ? 620 : 850)) * power);
  const fall = drizzle ? 150 : fierce ? 620 : 470, slant = weather.kind === 'bao' ? 0.62 : drizzle ? 0.1 : 0.24, length = drizzle ? 3 : fierce ? 13 : 10;
  /** Hai lớp hạt: xa thì mảnh và mờ, gần thì dài và rõ. Độ xiên theo gió tại chỗ, nên cơn gió giật đi tới đâu mưa ngả tới đó. */
  const slants = Array.from({ length: 33 }, (_, i) => slant + Math.min(0.75, wind.at(x + (i / 32) * w) * 0.42));
  // Trước khối nhà mưa thưa và mờ; dưới mái Nhà Thể chất thì không có. Tính thẳng từng hạt, khỏi phải khoét vùng vẽ.
  const housed = (px: number, py: number) => px > b.x && px < b.x + b.w && py > b.y && py < b.y + b.h, dry = (px: number, py: number) => view.roof !== undefined && inShape(view.roof, px, py);
  for (const near of [false, true]) {
    const color = drizzle ? `rgba(232,240,246,${near ? 0.6 : 0.4})` : sunny ? `rgba(255,255,255,${near ? 0.85 : 0.5})` : `rgba(218,233,246,${near ? 0.72 : 0.42})`, long = Math.max(2, Math.round(length * (near ? 1 : 0.65)));
    for (let i = 0; i < count; i++) {
      if ((i % 3 === 0) !== near) continue;
      const top = (i * 53.7 + time * fall * (0.82 + (i % 10) / 28)) % (h + 20) - 12, left = (((i * 97.13 + (i % 7) * 31) % w) + top * slant) % w;
      const lean = Math.round((slants[Math.floor((left / w) * 32)] ?? slant) * long), px = Math.round(x + left), py = Math.round(y + top), inside = housed(px, py) || housed(px + lean, py + long);
      if ((inside && i % 4 !== 0) || dry(px, py + long)) continue;
      ctx.globalAlpha = inside ? 0.5 : 1;
      ctx.drawImage(rainDrop(lean, long, color), px + Math.min(0, lean), py);
    }
  }
  ctx.globalAlpha = 1;
  // Giọt bắn tung trên sân, vỉa hè và mặt đường.
  if (!drizzle) { ctx.fillStyle = 'rgba(236,246,252,.8)'; for (let i = 0; i < 90 * power; i++) {
    const beat = time * 2.4 + i * 0.37, t = frac(beat), n = Math.floor(beat), sx = x + hash2(i, n) * w, sy = 470 + hash2(n, i + 3) * 380;
    if (housed(sx, sy) || dry(sx, sy)) continue;
    for (const s of [-1, 1]) ctx.fillRect(Math.round((sx + s * (1 + t * 3)) * 2) / 2, Math.round((sy - Math.sin(t * Math.PI) * 3) * 2) / 2, 1, 1);
  } }
  ctx.globalAlpha = power; ctx.fillStyle = sunny ? 'rgba(255,240,184,.1)' : drizzle ? 'rgba(222,230,236,.16)' : 'rgba(66,84,116,.15)';
  ctx.fillRect(x, y, w, h); ctx.globalAlpha = 1;
}

/** Đốm đá nảy trên sân rồi nằm lại, tan dần. */
function hail(ctx: CanvasRenderingContext2D, strength: number, falling: boolean, time: number, view: Scene): void {
  const { x, y, w, h, building: b } = view;
  const stone = (sx: number, sy: number, r: number) => { ctx.fillStyle = 'rgba(120,146,166,.7)'; ctx.fillRect(sx - r, sy - r + 0.5, r * 2 + 0.5, r * 2); ctx.fillStyle = '#fbfeff'; ctx.fillRect(sx - r, sy - r, r * 2, r * 2 - 0.5); };
  for (let i = 0; i < 170 * strength; i++) stone(Math.round(hash2(i, 41) * 1150 - 20) + (i > 85 ? 860 : 0), i > 85 ? 712 + Math.round(hash2(i, 43) * 26) : 480 + Math.round(hash2(i, 43) * 210), i % 3 ? 1 : 1.5);
  if (!falling) return;
  for (let i = 0; i < 90; i++) {
    const t = frac(time * 0.95 + i * 0.217), n = Math.floor(time * 0.95 + i * 0.217), sx = x + hash2(i, n) * w;
    const ground = sx > b.x && sx < b.x + b.w ? 716 + hash2(n, i) * 24 : 500 + hash2(n, i) * 220, sy = t < 0.7 ? y - 20 + ((ground - y + 20) * t) / 0.7 : ground - Math.sin(((t - 0.7) / 0.3) * Math.PI) * 9;
    if (sy < y + h && !(sx > b.x && sx < b.x + b.w && sy > b.y && sy < b.y + b.h)) stone(Math.round(sx * 2) / 2, Math.round(sy * 2) / 2, i % 4 ? 1 : 1.5);
  }
}

/** Hiệu ứng trời phủ lên cảnh. Vẽ theo tọa độ thế giới để không trôi khi kéo camera. */
export function drawWeather(ctx: CanvasRenderingContext2D, weather: Weather, now: Phenomena, minute: number, time: number, view: Scene, wind: Wind): void {
  const { x, y, w, h, building: b } = view, on = (id: Parameters<Phenomena['get']>[0]): number => now.get(id) ?? 0, raining = isRaining(weather, minute);
  /** Gió và lá chỉ bay ngoài trời, không lọt vào các phòng đang mở vách. */
  const outside = (draw: () => void): void => { ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.rect(b.x, b.y, b.w, b.h); ctx.clip('evenodd'); draw(); ctx.restore(); };
  if (raining) rainfall(ctx, weather, rainPower(weather, minute), on('mua_bong_may') > 0, time, view, wind);
  if (on('mua_da') > 0) hail(ctx, on('mua_da'), raining && on('mua_da') > 0.55, time, view);
  if (on('gio_bao') > 0) outside(() => { streaks(ctx, 22, 0.9, '#eef4f8', view, time); flyingLeaves(ctx, 30, 0.55, 0.5, ['#5f8a4a', '#8a9a4a', '#7a5a3a', '#4d7340'], view, time); });
  if (on('sam_set') > 0) { const { power } = flashAt(time); if (power > 0.05) { ctx.fillStyle = `rgba(240,244,255,${0.24 * power * on('sam_set')})`; ctx.fillRect(x, y, w, h); } }
  const fog = on('suong_mu');
  if (fog > 0) {
    ctx.fillStyle = `rgba(238,244,247,${0.27 * fog})`; ctx.fillRect(x, y, w, h);
    // Ngoài sân sương dày; trong nhà chỉ phảng phất.
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.rect(b.x, b.y, b.w, b.h); ctx.clip('evenodd');
    [[1, 300, 5, 0.55], [2, 372, -4, 0.7], [1, 450, 7, 0.8], [2, 530, -6, 0.75], [1, 610, 9, 0.7], [2, 690, -8, 0.6]].forEach(([seed = 1, top = 0, speed = 0, alpha = 0]) => fogBank(ctx, seed, top, time * speed + top * 3, alpha * fog, view));
    ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.rect(b.x, b.y, b.w, b.h); ctx.clip(); fogBank(ctx, 1, 618, time * 6, 0.3 * fog, view); ctx.restore();
  }
  if (on('gio_mua') > 0) outside(() => { streaks(ctx, 13, 0.32, '#f4f9fc', view, time); flyingLeaves(ctx, 7, 0.16, 0.35, ['#b08a5a', '#8a6a48'], view, time); });
  if (on('gio_lao') > 0) { ctx.fillStyle = `rgba(238,186,110,${0.1 * on('gio_lao')})`; ctx.fillRect(x, y, w, h); outside(() => streaks(ctx, 11, 0.26, '#f0cf98', view, time)); }
  if (on('nang_nong') > 0) {
    // Hơi nóng lượn sóng trên mặt sân và mặt đường.
    ctx.fillStyle = `rgba(255,252,238,${0.4 * on('nang_nong')})`;
    for (const [i, line] of [478, 520, 566, 612, 658, 716, 760, 790, 822].entries()) {
      if (line < y || line > y + h) continue;
      const to = line > 705 ? x + w : Math.min(b.x - 6, x + w), phase = time * 3 + i * 1.7;
      for (let u = Math.max(0, Math.floor(x / 90)) * 90 + (i % 3) * 30; u < to; u += 90) for (let n = 0; n <= 46 && u + n < to; n += 4) ctx.fillRect(u + n, Math.round(line + Math.sin(n / 5 + phase) * 1.6 - frac(time * 0.4 + i * 0.3) * 7), 4, 1);
    }
  }
  if (on('nom_am') > 0) {
    ctx.fillStyle = 'rgba(224,236,230,.13)'; ctx.fillRect(x, y, w, h);
    // Sàn các tầng loáng nước, tường đọng giọt chảy xuống.
    for (let floor = WORLD.baseY; floor > b.y; floor -= FLOOR_STRIDE) for (let i = Math.floor(Math.max(x, b.x) / 26); i * 26 < Math.min(x + w, b.x + b.w); i++) {
      const u = i * 26 + hash2(i, floor) * 18;
      ctx.fillStyle = `rgba(255,255,255,${0.4 + 0.35 * Math.sin(time * 1.4 + i)})`; ctx.fillRect(Math.round(u), floor - 4 - Math.round(hash2(i, 3) * 26), 5 + (i % 4) * 3, 0.75);
      const drip = frac(time * 0.07 + hash2(i, floor + 1)); if (i % 2) { ctx.fillStyle = 'rgba(244,251,255,.75)'; const v = floor - 146 + drip * 70; ctx.fillRect(Math.round(u * 2) / 2, v, 1, 2); ctx.fillStyle = 'rgba(244,251,255,.3)'; ctx.fillRect(Math.round(u * 2) / 2 + 0.25, v - 12 * drip, 0.5, 12 * drip); }
    }
  }
  if (raining) return;
  if ((weather.kind === 'nang_diu' || weather.kind === 'nang_gat') && fog < 0.3 && minute > 390 && minute < 1010) {
    // Vệt nắng xiên qua sân, đậm hơn vào hôm nắng gắt.
    const strength = (weather.kind === 'nang_gat' ? 0.13 : 0.07) * Math.min(1, (minute - 390) / 60, (1010 - minute) / 60);
    ctx.fillStyle = `rgba(255,240,190,${strength})`;
    for (let i = 0; i < 4; i++) { const at = 40 + i * 150 + Math.sin(time * 0.2 + i) * 8; for (let row = 0; row < 330; row += 4) ctx.fillRect(Math.round(at - row * 0.4), 380 + row, 34 + (i % 2) * 22, 4); }
  }
}

/** Cột lá xoáy lang thang giữa sân. Xếp chung lớp với người và cây, nên nằm sau cổng và hàng rào. */
export function leafWhirl(ctx: CanvasRenderingContext2D, power: number, time: number): { baseline: number; draw: () => void }[] {
  if (power <= 0) return [];
  const x = 400 + Math.sin(time * 0.21) * 210, y = 530 + Math.sin(time * 0.33) * 30, f = Math.floor(time * LA_XOAY.fps) % LA_XOAY.frames;
  return [{ baseline: y, draw: () => { ctx.globalAlpha = power; stamp(ctx, asset(`troi/la_xoay_${f}`, () => LA_XOAY.paint(f)), Math.round((x - 52) * 2) / 2, Math.round((y - 67) * 2) / 2); ctx.globalAlpha = 1; } }];
}

/** Hơi thở trắng phả ra trước mặt trong sáng rét buốt. */
export function drawBreath(ctx: CanvasRenderingContext2D, x: number, y: number, facing: 1 | -1, clock: number): void {
  const t = frac(clock * 0.42);
  if (t > 0.6) return;
  const k = t / 0.6;
  ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - k)})`;
  for (const [dx, dy, r] of [[0, 0, 2.2], [3.4, -1.4, 1.7], [-2.6, -1, 1.5]] as const) { pixelDisc(ctx, x + facing * (10 + k * 9 + dx), y - 35 - k * 5 + dy, r + k * 2, (r + k * 2) * 0.75); }
}
