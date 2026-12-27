import { WORLD } from '../engine/worldLayout';
import { crisp } from './crisp';
import * as F from './furniture';
import { bush } from './furniture';
import { at, bougainvillea, ironSpan, lowWall, pale, smallPost } from './masonry';
import { CREAM, PAL } from './palette';
import { clump, finePx, foliage, hash2, mixHex, roundCorners, smoothNoise, type Hex, type Pt, type Px, type Ramp } from './px';
import { INK, INK_SOFT, R } from './ramps';
import { CLASSIC, gateIron, type Site } from './site';

/** Sân trường, hàng rào cuối sân, xóm phía xa, vỉa hè và lòng đường. */
const G = WORLD.groundY;
const YT = WORLD.yardTop;

/** Mép phải của hàng rào cuối sân, khuất sau tòa nhà. */
const YARD_END = WORLD.corridorX + 10;

/** Xóm nhỏ sau hàng rào: mái ngói, nhà ống, bể nước, lẫn trong lũy tre và hàng cau; nhạt dần theo độ xa. */
function village(px: Px): void {
  const haze = (c: Hex, t: number): Hex => mixHex(c, 0xd3e6ec, t);
  // Dãy đồi thấp mờ sương.
  for (const [base, tall, seed, c] of [[YT - 34, 58, 2, 0xb9d3d6], [YT - 22, 40, 5, 0xa5c8bd]] as const) for (let x = 0; x < YARD_END; x++) {
    const top = base - smoothNoise(x / 120, 3, seed) * tall - smoothNoise(x / 34, 8, seed) * 7;
    px.rect(x, top, 1, YT - top, c);
  }
  // Nhà mái ngói và nhà ống.
  for (const [x, w, h, kind] of [[18, 74, 26, 0], [104, 34, 62, 1], [150, 66, 24, 0], [262, 30, 50, 1], [296, 36, 70, 1], [350, 78, 28, 0], [470, 32, 56, 1], [508, 70, 26, 0], [604, 34, 66, 1], [648, 72, 24, 0], [730, 30, 52, 1], [766, 76, 28, 0]] as const) {
    const y = YT - 14 - h, wall = haze(kind ? [0xe9d3a0, 0xcfdde0, 0xe7c3ae][(x >> 3) % 3] as Hex : 0xeadcb8, 0.38), ink = haze(0x6b5a55, 0.5);
    px.box(x, y, w, h + 16, (i) => (i > x + w - 7 ? mixHex(wall, 0x8a8a90, 0.14) : i < x + 5 ? mixHex(wall, 0xffffff, 0.3) : wall), ink);
    if (kind) {
      for (let f = 0; f * 17 < h - 8; f++) { px.box(x + 6, y + 6 + f * 17, 8, 9, haze(0x6d92a4, 0.35), ink); px.box(x + w - 15, y + 6 + f * 17, 8, 9, haze(0x6d92a4, 0.35), ink); px.rect(x + 1, y + 17 + f * 17, w - 2, 1, haze(0x8a7a6a, 0.45)); }
      px.box(x + 5, y - 9, 11, 9, haze(0xaebbc1, 0.35), ink); px.line(x + w - 6, y - 14, x + w - 6, y, ink); px.line(x + w - 10, y - 12, x + w - 2, y - 12, ink);
    } else {
      px.part(ink, (p) => p.polyFine(roundCorners([[x - 5, y + 2], [x + 9, y - 15], [x + w - 9, y - 15], [x + w + 5, y + 2]], 2.5), (i, j) => { const row = Math.floor((j - y + 15) / 4.2), u = (((i + row * 3) % 6) + 6) % 6 - 3, v = (j - y + 15) - row * 4.2; return haze(v > 2.6 + Math.sqrt(Math.max(0, 9 - u * u)) * 0.5 ? R.roofTile[1] : v < 1 ? 0xf09a78 : R.roofTile[0], 0.34); }));
      px.box(x + 12, y + 8, 10, 11, haze(0x6d92a4, 0.35), ink); px.box(x + w - 24, y + 8, 10, 11, haze(0x6d92a4, 0.35), ink);
    }
  }
  // Hàng cau thân mảnh, tàu lá xòe.
  for (const [x, h] of [[96, 96], [232, 112], [246, 90], [444, 104], [458, 84], [592, 98], [642, 106], [724, 90], [738, 112], [846, 94]] as const) {
    const top = YT - 12 - h;
    for (let y = top; y < YT; y++) px.rect(x + Math.sin((y - top) / 40) * 2, y, 2, 1, haze(y % 7 === 0 ? 0x8f8168 : 0xb2a488, 0.22));
    for (let k = 0; k < 9; k++) {
      const a = Math.PI * (1.08 + (k / 8) * 0.84), len = 17 + (k % 2) * 4;
      for (let t = 0; t <= 1; t += 0.04) { const fx = x + 1 + Math.cos(a) * len * t, fy = top + Math.sin(a) * len * t * 0.8 + t * t * 13; const c = haze(R.leafCool[t < 0.5 ? 2 : 1] as Hex, 0.24); px.speck(fx, fy, c); px.speck(fx, fy + 0.5, c); for (const d of [1, 1.5, 2, 2.5]) if ((Math.round(t * 25) + k) % 2) px.speck(fx + 0.2 * d, fy + d, haze(R.leafCool[2], 0.2)); }
    }
  }
  // Lũy tre và vòm cây sát rào.
  const far: Ramp = R.leafCool.map((c) => haze(c, 0.26));
  foliage(px, Array.from({ length: 20 }, (_, i) => [i * 46 + 6, YT - 22 - hash2(i, 4) * 14, 32, 16 + hash2(i, 9) * 8] as const), far, 71, { density: 0.42, line: haze(0x3f6a4a, 0.3) });
}

/** Hàng rào cuối sân: chân tường quét vôi, song sắt, trụ mũ ngói, hoa giấy và bồn hoa dưới chân. */
function yardFence(px: Px, s: Site): void {
  const base = YT + 8, top = base - 50, sill = base - 16, n = s.level;
  ironSpan(px, 3, YARD_END, top, sill, 9, s, gateIron(s));
  lowWall(px, -6, YARD_END, sill, base + 1, 26, s);
  for (let x = 58; x < YARD_END; x += 78) smallPost(px, x, top, 12, base, s);
  // Hoa giấy vắt qua rào từ Cấp 6, xen vài khoảng trống để thấy song sắt; trước đó là cỏ dại và bụi dại.
  if (n >= 6) for (const [x, seed] of [[26, 13], [172, 29], [330, 17], [502, 41], [664, 23], [812, 37]] as const) bougainvillea(px, [[x, top + 12, 26, 10], [x + 14, top + 22, 18, 9], [x - 14, top + 20, 14, 7]], seed);
  if (n < 3) { for (let i = 0; i < (n === 1 ? 90 : 46); i++) { const x = hash2(i, 5) * YARD_END; for (let k = -1; k <= 1; k++) px.curve([[x, base + 6], [x + k * 2.6, base - 1 - hash2(i, 6) * 8]], at(PAL.la, k === 0 ? 0 : 2), 1); } return; }
  // Bồn bê tông dài chạy dọc chân rào.
  clump(px, Array.from({ length: 30 }, (_, i) => [i * 30 + 8, base - 1, n < 5 ? 13 : 18, (n < 5 ? 4 : 6) + hash2(i, 3) * 2.5] as const), R.leaf, 53, { accent: [0xfff6de, 0xf9b6c4, 0xfbd98a], accentRate: n < 5 ? 0.12 : 0.35 });
  const kerb = n < 6 ? PAL.xi_mang : n < 9 ? PAL.gach_tau : n < 13 ? PAL.hoa_cuong : PAL.granite;
  px.slab(-6, base + 4, YARD_END + 6, 7, 0, n < 6 ? (_, j) => at(kerb, j < base + 6 ? 0 : 1) : F.brickwork(-6, base + 4, n < 9 ? 13 : 24, 7, pale(at(kerb, 0), 0.4), (c, k) => mixHex(at(kerb, 0), at(kerb, 1), hash2(c, k, 7) * 0.8)), undefined, 1, true); px.rect(-6, base + 3.5, YARD_END + 6, 0.5, at(kerb, 3));
  px.tintRect(0, base + 11, YARD_END, 3, 0x5a4a5e, 0.16);
}

/** Mặt sân theo cấp: đất nện, vá xi măng, bê tông, gạch block, gạch caro, đá granite; càng về sau càng có lối đi, bó vỉa, đèn âm đất. */
function paving(px: Px, s: Site): void {
  const n = s.level, right = WORLD.corridorX + 4, top = YT + 10, deep = G - top, ground = s.yard, rows: number[] = [0];
  const bigger = n >= 13 ? 1.5 : 1;
  for (let y = 7, step = 9 * bigger; y < deep; y += step, step += 1.6) rows.push(Math.round(y));
  rows.push(deep + 8);
  const slant = -120 / deep, lean = (x: number, y: number): number => x + (y - top) * slant;
  const strip = (x0: number, x1: number, y0: number, y1: number, fill: (x: number, y: number) => Hex | null) => px.polyFine([[lean(x0, y0), y0], [lean(x1, y0), y0], [lean(x1, y1), y1], [lean(x0, y1), y1]], fill);
  if (n < 5) {
    // Đất nện và bê tông: mảng sáng tối lớn, không có mạch gạch.
    px.slab(0, top, right, deep, 0, (x, y) => { const v = smoothNoise(x / 46, y / 17, 9); return v > 0.66 ? pale(at(ground, 0), 0.1) : v < 0.3 ? at(ground, 1) : at(ground, 0); }, undefined, 1, true);
    if (n < 3) {
      for (let i = 0; i < 150; i++) { const x = hash2(i, 61) * right, y = top + 4 + hash2(i, 62) * (deep - 8), r = 1 + hash2(i, 63) * 1.8; px.ellipse(x, y + 0.6, r + 0.4, r * 0.6 + 0.4, at(ground, 3)); px.ellipse(x, y, r, r * 0.6, at(PAL.xi_mang, i % 3 ? 0 : 1)); }
      for (let i = 0; i < 26; i++) { const x = hash2(i, 64) * right, y = top + 10 + hash2(i, 65) * (deep - 20); if (n === 2 && x > 150 && x < 700) continue; for (let k = -2; k <= 2; k++) px.curve([[x + k, y], [x + k * 2.4, y - 5 - (2 - Math.abs(k)) * 1.4]], at(PAL.la, k % 2 ? 2 : 0), 1); }
      // Vệt mòn do người đi lại nhiều.
      px.tintPoly([[170, G], [330, G], [860, 676], [860, 652]], 0xf2e2c0, 0.3);
      if (n === 2) for (const [x, y, w, h] of [[210, 470, 120, 40], [420, 560, 150, 46], [640, 620, 130, 34], [90, 610, 96, 30], [560, 470, 90, 24]] as const) px.part(INK_SOFT, (p) => p.poly(roundCorners([[x + 8, y], [x + w, y], [x + w - 14, y + h], [x - 8, y + h]], 5), (i, j) => (smoothNoise(i / 24, j / 9, 4) > 0.6 ? at(PAL.xi_mang, 1) : at(PAL.xi_mang, 0))));
    } else {
      const joint = at(ground, 2);
      for (let k = 2; k < rows.length - 1; k += 3) px.rect(0, top + (rows[k] as number), right, 1, joint);
      for (let x = 0; x < right + 160; x += 116) px.line(lean(x, top), top, lean(x, G), G, joint, 1);
      // Rãnh nước dọc chân rào; Cấp 4 thêm vạch chào cờ và bó vỉa.
      px.rect(0, top + 3, right, 5, (x, y) => ((x % 9) < 1.2 || y < top + 4 ? at(PAL.xi_mang, 4) : at(PAL.xi_mang, 3)));
      if (n === 4) { for (const y of [500, 532, 566, 604]) for (let x = 330; x < 800; x += 26) px.poly([[x, y], [x + 16, y], [x + 15, y + 2], [x - 1, y + 2]], CREAM); px.rect(0, G - 9, right, 4, (_, y) => (y < G - 7 ? CREAM : at(PAL.xi_mang, 1))); }
    }
  } else {
    F.paving(px, 0, top, right, deep, rows, 34 * bigger, slant, ground, 40);
    const eachTile = (test: (col: number, row: number) => boolean, paint: (cx: number, cy: number, w: number, h: number) => void) => { const size = 34 * bigger; for (let row = 0; row < rows.length - 1; row++) for (let col = -1; col < right / size + 6; col++) if (test(col, row)) { const y0 = top + (rows[row] as number), high = Math.min(G, top + (rows[row + 1] as number)) - y0, cy = y0 + high / 2; paint((col + 0.5) * size + (cy - top) * slant, cy, size, high); } };
    const tone = (c: Hex, a: number) => (cx: number, cy: number, w: number, h: number) => { if (cx < right + 20) px.tintPoly([[cx - w / 2 + 1.5 - (h / 2) * slant, cy - h / 2 + 1], [cx + w / 2 - 1 - (h / 2) * slant, cy - h / 2 + 1], [cx + w / 2 - 1 + (h / 2) * slant, cy + h / 2 - 0.5], [cx - w / 2 + 1.5 + (h / 2) * slant, cy + h / 2 - 0.5]], c, a); };
    if (n >= 9 && n < 11) eachTile((c, r) => (c + r) % 2 === 0, tone(at(PAL.gach_block, 2), 0.28));
    if (n === 11 || n === 12) eachTile((c, r) => (c + r * 2) % 5 === 0, tone(at(PAL.granite, 2), 0.3));
    if (n < 9) eachTile((c, r) => hash2(c, r, 23) > 0.94, (cx, cy, _, high) => { if (cx > right - 20 || cx < 6) return; for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3; px.ellipse(cx + Math.cos(a) * 6, cy + Math.sin(a) * high * 0.2, 3, Math.max(1, high * 0.11), at(PAL.gach_tau, 0)); } px.ellipse(cx, cy, 2.6, Math.max(1, high * 0.1), CREAM); });
    if (n >= 13) for (let i = 0; i < 260; i++) px.rect(hash2(i, 71) * right, top + hash2(i, 72) * deep, 1, 1, i % 2 ? CREAM : at(PAL.granite, 2));
    // Viền gạch tàu, rồi viền đá.
    if (n >= 6) { const edge = n < 9 ? PAL.gach_tau : n < 13 ? PAL.hoa_cuong : PAL.granite; px.slab(0, G - 12, right, 9, 0, F.brickwork(0, G - 12, n < 9 ? 16 : 30, 9, pale(at(edge, 0), 0.4), (c, k) => mixHex(at(edge, 0), at(edge, 1), hash2(c, k, 7))), undefined, 1, true); if (n >= 17) px.rect(0, G - 13, right, 1, at(PAL.dong_vang, 1)); }
    // Nắp đan rãnh nước từ Cấp 7.
    if (n >= 7) for (let x = 60; x < right; x += 150) px.part(INK_SOFT, (p) => p.slab(x, top + 7, 22, 6, 0.8, (i) => ((i - x) % 4 < 1.4 ? at(PAL.xi_mang, 4) : at(n >= 13 ? PAL.inox : PAL.xi_mang, 1)), undefined, 1, true));
    // Lối chính từ cổng vào sảnh: gạch tàu Cấp 8, đá sẫm Cấp 12, dải đá sáng Cấp 14.
    if (n >= 8) { const way = n < 9 ? PAL.gach_tau : n < 12 ? PAL.gach_tau.map((c) => mixHex(c, at(PAL.hoa_cuong, 1), 0.35)) : n < 14 ? PAL.xanh_than.map((c) => mixHex(c, at(PAL.hoa_cuong, 0), 0.45)) : PAL.granite; strip(330, 1010, G - 48, G - 16, F.brickwork(0, G - 48, 21, 8, pale(at(way, 0), 0.35), (c, k) => mixHex(at(way, 0), at(way, 1), hash2(c, k, 9) * 0.7))); for (const y of [G - 49, G - 16]) strip(330, 1010, y, y + 1.4, () => (n >= 17 ? at(PAL.dong_vang, 1) : CREAM)); }
    // Vạch dẫn hướng Cấp 10, đèn âm đất Cấp 19.
    if (n >= 10 && n < 13) for (let x = 380; x < 950; x += 64) strip(x, x + 26, G - 33, G - 31, () => CREAM);
    if (n >= 19) for (let x = 360; x < 990; x += 58) { const y = G - 32, X = lean(x, y); px.tintEllipse(X, y, 9, 4, 0xfff3bf, 0.4); px.ellipse(X, y, 3, 1.6, 0xfff3bf, at(PAL.dong_vang, 2)); }
    // Khu thể chất phủ sơn xanh dịu từ Cấp 15.
    if (n >= 15) px.polyFine([[56, 455], [180, 455], [124, 618], [0, 618], [0, 602]], (x, y) => (y < 457 || y > 616 || x > 177 - (y - 455) * 0.344 || x < 59 - (y - 455) * 0.381 ? CREAM : at(PAL.son_the_thao, smoothNoise(x / 40, y / 12, 5) > 0.6 ? 0 : 1)));
    // Hoa văn mặt trống đồng giữa sân ở Cấp 20, chênh màu rất nhẹ để người vẫn nổi.
    if (n >= 17) { const cx = 520, cy = 560, k = 0.36, soft = mixHex(at(PAL.dong_vang, 0), at(ground, 0), 0.55), dim = mixHex(at(PAL.granite, 1), at(ground, 0), 0.5); for (const r of n >= 20 ? [140, 116, 92, 64, 36] : [128, 92]) for (const [d, c] of [[0, soft], [2.4, dim]] as const) px.ring(cx, cy, r - d, (r - d) * k, 1.6, c);
      if (n >= 20) { for (let i = 0; i < 28; i++) { const a = (i * Math.PI) / 14; for (const r of [104, 78]) px.poly([[cx + Math.cos(a) * r - 5, cy + Math.sin(a) * r * k], [cx + Math.cos(a) * r, cy + Math.sin(a) * r * k - 2.6], [cx + Math.cos(a) * r + 6, cy + Math.sin(a) * r * k + 1]], i % 2 ? soft : dim); } px.poly(Array.from({ length: 28 }, (_, i): Pt => { const a = (i * Math.PI) / 14 - Math.PI / 2, r = i % 2 ? 14 : 32; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r * k]; }), soft); } }
  }
  // Ô chơi vẽ phấn, lò cò và cầu lông mini ở góc trống của sân.
  chalkGames(px, n);
  if (n >= 3) for (let i = 0; i < (n < 5 ? 30 : n < 13 ? 46 : 14); i++) { const x = hash2(i, 41) * right, y = top + 12 + hash2(i, 44) * (deep - 30); if (smoothNoise(x / 60, y / 30, 9) > 0.5) for (let k = -1; k <= 1; k++) px.curve([[x, y + 0.5], [x + k * 1.4, y - 2]], at(PAL.la, k === 0 ? 0 : 1), 0.5); }
  for (let i = 0; i < 40; i++) { const x = hash2(i, 43) * right, y = top + 6 + hash2(i, 44) * (deep - 12), c = [0xf9a86a, 0xf4c25e, 0xe98a62][i % 3] as Hex; px.ellipse(x, y, 1.4, 0.8, c); px.speck(x + 1.5, y - 0.5, mixHex(c, INK, 0.3)); }
  for (const [a, b] of [[30, 90], [330, 360], [610, 680]] as const) px.tintPoly([[a, top], [b, top], [b - 130, G], [a - 150, G]], 0xfffbe0, n >= 11 ? 0.1 : 0.14);
}
/** Ô nhảy lò cò và ô cờ vẽ phấn trên nền sân. */
function chalkGames(px: Px, n: number): void {
  const c = n < 3 ? 0xf2e6cc : CREAM, box = (x: number, y: number, w: number, h: number) => px.path([[x, y], [x + w, y], [x + w - h * 0.4, y + h], [x - h * 0.4, y + h]], c, 1, true);
  for (const [k, two] of [0, 1, 0, 1, 0].entries()) { const y = 520 + k * 11; if (two) { box(716 - k * 4.4, y, 15, 11); box(731 - k * 4.4, y, 15, 11); } else box(723 - k * 4.4, y, 16, 11); }
  if (n >= 4) for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) if ((i + j) % 2 === 0) px.tintPoly([[640 + i * 7 - j * 1.4, 606 + j * 3.6], [647 + i * 7 - j * 1.4, 606 + j * 3.6], [645.6 + i * 7 - j * 1.4, 609.6 + j * 3.6], [638.6 + i * 7 - j * 1.4, 609.6 + j * 3.6]], n >= 13 ? at(PAL.granite, 3) : 0x7a6a58, 0.5);
}

/** Bề ngang mỗi mảnh nền; cảnh rộng bao nhiêu cũng chỉ vẽ những mảnh đang nhìn thấy. */
export const BACKDROP_CHUNK = 240;
/** Bề ngang mỗi lát nền dùng lúc chơi: lát hẹp vẽ nhanh, kéo cảnh không bị khựng. */
export const BACKDROP_SLICE = 80;
const SEAM = 6;
/** Mép phải của sân trường, từ đây trở đi là phố và đất trống. */
const CAMPUS = WORLD.corridorX + 40;
const CITY_LOOP = 1290;

/** Một mảnh nền: phố xa, xóm sau rào, sân, vỉa hè và lòng đường. Hoa văn tính theo tọa độ thế giới nên các mảnh khớp nhau. */
export function paintBackdrop(chunk: number, s: Site = CLASSIC, size = BACKDROP_CHUNK): Px {
  const from = chunk * size - SEAM, wide = size + SEAM * 2, to = from + wide;
  const px = finePx(wide, WORLD.height);
  px.ox = -from;
  const seen = (x: number, w: number) => x < to && x + w > from;
  // Phố xá phía xa bên phải.
  const horizon = 640;
  const first = Math.floor((from - 1560) / CITY_LOOP), rounds = [first, first + 1].filter((n) => 1560 + (n + 1) * CITY_LOOP > CAMPUS - 400);
  for (const n of rounds) for (const [x0, w, h, c] of [[1560, 90, 300, 0], [1640, 130, 210, 1], [1790, 84, 340, 2], [1880, 150, 170, 0], [2040, 100, 260, 1], [2160, 140, 190, 2], [2310, 90, 320, 0], [2410, 150, 180, 1], [2570, 110, 270, 2], [2690, 130, 220, 0]] as const) {
    const x = x0 + n * CITY_LOOP;
    if (!seen(x, w)) continue;
    const base = ([0xc9d3cf, 0xd8cdb6, 0xb9c8d2] as Hex[])[c] as Hex;
    px.slab(x, horizon - h, w, h + 6, 4, (i) => (i > x + w - 12 ? mixHex(base, 0x5e8093, 0.16) : i < x + 6 ? pale(base, 0.25) : base), mixHex(base, 0x486677, 0.42), 1, true);
    for (let a = x + 7; a + 9 < x + w - 5; a += 18) for (let b = horizon - h + 10; b < horizon - 10; b += 26) px.slab(a, b, 9, 11, 2.4, (_, j) => (j < b + 4 ? mixHex(base, 0x9fc9da, 0.55) : mixHex(base, 0x7fa9bd, 0.5)), undefined, 1, true);
    if (c === 1) { px.box(x + 20, horizon - h - 16, 26, 16, mixHex(base, 0x5e8093, 0.12), mixHex(base, 0x486677, 0.5)); }
    px.tintRect(x, horizon - h, w, h, 0xd5e8ee, 0.3);
  }
  // Hàng cây chân phố, mỗi cụm dài 240 để hai mảnh cạnh nhau vẽ ra cùng một tán lá.
  for (let k = Math.floor((from - 40) / 240); k * 240 < to + 40; k++) { if (k * 240 < CAMPUS - 260) continue; bush(px, k * 240, horizon + 8, 256, 66, 31 + (k % 5)); bush(px, k * 240 - 6, horizon + 22, 256, 34, 17 + (k % 4), true); }
  // Đất trống phía phải.
  px.slab(CAMPUS, horizon + 6, Math.max(0, to - CAMPUS), G - horizon - 6, 0, (x, y) => F.wash([R.leaf[0], R.leaf[1], mixHex(R.leaf[1], R.leaf[2], 0.6)], 0.2 + smoothNoise(x / 38, y / 11, 3) * 0.6, x, y), undefined, 1, true);
  if (from < CAMPUS) {
    village(px);
    paving(px, s);
    yardFence(px, s);
  }
  // Bóng cây trên sân.
  // Tán đổ bóng thành một mảng liền, mép là nhiều cung tròn.
  if (from < CAMPUS) for (const [x, y, rx, ry] of [[250, 442, 118, 24], [624, 440, 100, 22]] as const) {
    const lobes = Array.from({ length: 9 }, (_, i) => { const a = (i * Math.PI * 2) / 9 + rx; return [x + Math.cos(a) * rx * 0.58, y + Math.sin(a) * ry * 0.56, 0.42 + hash2(i, rx, 4) * 0.08] as const; });
    for (let j = -ry - 2; j < ry + 2; j++) for (let i = Math.max(-rx - 4, from - x - 1); i < Math.min(rx + 4, to - x + 1); i++) if (Math.hypot(i / rx, j / ry) < 0.62 || lobes.some(([cx, cy, k]) => Math.hypot((x + i - cx) / (rx * k), (y + j - cy) / (ry * k)) < 1)) px.tint(x + i, y + j, 0x5a4a5e, 0.2);
  }
  // Vỉa hè lát gạch bo góc, bó vỉa tròn cạnh, mặt đường nhẵn.
  F.paving(px, from, G, wide, WORLD.roadY - G - 5, [0, 12, 25, 38, 51, 64], 26, -0.6, s.level >= 19 ? PAL.granite.map((c) => mixHex(c, 0xf4efe4, 0.3)) : s.level >= 9 ? PAL.hoa_cuong.map((c) => mixHex(c, 0xf2e8d6, 0.35)) : R.pave, 11);
  // Vạch đi bộ dẫn vào cổng từ Cấp 14.
  if (s.level >= 14) for (let i = 0; i < 7; i++) px.poly([[176 + i * 22, G + 8], [188 + i * 22, G + 8], [190 + i * 22, G + 32], [176 + i * 22, G + 32]], CREAM);
  px.rect(from, WORLD.roadY - 6, wide, 9, (_, y) => (y < WORLD.roadY - 4 ? 0xfbf8f0 : y < WORLD.roadY - 1 ? R.stone[0] : R.stone[1]) as Hex); for (let x = Math.floor(from / 40) * 40; x < to; x += 40) px.rect(x, WORLD.roadY - 4, 0.5, 6, R.stone[2]); px.rect(from, WORLD.roadY + 2, wide, 0.5, INK_SOFT);
  px.slab(from, WORLD.roadY + 3, wide, WORLD.roadBottom - WORLD.roadY - 3, 0, (x, y) => F.wash([mixHex(R.asphalt[0], R.asphalt[1], 0.4), R.asphalt[1], R.asphalt[2]], 0.25 + smoothNoise(x / 60, y / 14, 4) * 0.4, x, y), undefined, 1, true);
  for (let x = 20 + Math.floor((from - 60) / 58) * 58; x < to; x += 58) if (x + 34 < 136 || x > 362) px.poly(roundCorners([[x + 4, 789], [x + 34, 789], [x + 30, 792.5], [x, 792.5]], 1.6), 0xfff3d4);
  // Lề bên kia đường: bó vỉa, dải cỏ và hoa dại.
  px.rect(from, WORLD.roadBottom, wide, 5, (_, y) => (y < WORLD.roadBottom + 2 ? 0xfbf8f0 : R.stone[0]) as Hex);
  px.slab(from, WORLD.roadBottom + 5, wide, WORLD.height - WORLD.roadBottom - 5, 0, (x, y) => F.wash([R.leaf[0], R.leaf[1], mixHex(R.leaf[1], R.leaf[2], 0.7)], 0.25 + smoothNoise(x / 34, y / 10, 12) * 0.6, x, y), undefined, 1, true);
  for (let i = Math.floor(from / 11); i * 11 < to; i++) { const x = i * 11 + hash2(i, 5, 3) * 10, y = WORLD.roadBottom + 9 + hash2(i, 6, 3) * 22; if (i % 3) for (let k = -1; k <= 1; k++) px.curve([[x, y + 2], [x + k * 1.6, y - 1]], i % 2 ? pale(R.leaf[0], 0.25) : R.leaf[2], 0.5); else { const c = ([0xfffdf6, 0xf9b6c4, 0xfbd98a] as Hex[])[((i / 3) % 3 + 3) % 3 | 0] as Hex; px.slab(x - 1, y, 3, 1.2, 0.5, c); px.slab(x - 0.1, y - 0.9, 1.2, 3, 0.5, c); px.speck(x + 0.5, y + 0.5, 0xf6b93b); } }
  // Lối xe vào cổng và vạch sang đường.
  px.poly([[158, G - 22], [332, G - 22], [354, WORLD.roadY + 4], [136, WORLD.roadY + 4]], (x, y) => F.wash([mixHex(R.asphalt[0], 0xffffff, 0.15), R.asphalt[0], R.asphalt[1]], 0.3 + smoothNoise(x / 40, y / 12, 7) * 0.4, x, y));
  for (let i = 0; i < 9; i++) px.poly(roundCorners([[156 + i * 22, WORLD.roadY + 10], [170 + i * 22, WORLD.roadY + 10], [158 + i * 22, WORLD.roadBottom - 6], [142 + i * 22, WORLD.roadBottom - 6]], 2.4), 0xfbf6e8);
  for (let x = 900; x < to; x += 780) { if (!seen(x, 34)) continue; px.part(INK_SOFT, (p) => p.slab(x, WORLD.roadY + 8, 34, 8, 3, 0x7d8790)); for (let i = 0; i < 7; i++) px.slab(x + 3 + i * 4.2, WORLD.roadY + 9.8, 2, 4.4, 1, 0x545c66); }
  return crisp(px, { calm: 0.1 });
}

