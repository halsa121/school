import { EDGE, ROOM_H, SLAB, WALKWAY, WORLD } from '../engine/worldLayout';
import { block, bush, plant, shadow } from './furniture';
import { INK, INK_SOFT, R } from './ramps';
import { soften } from './soften';
import { Px, ditherRamp, finePx, foliage, hash2, mixHex, smoothNoise, type Hex, type Pt, type Ramp } from './px';

const G = WORLD.groundY;
const YT = WORLD.yardTop;

function railing(px: Px, x: number, y: number, w: number, h: number, step = 8): void {
  for (let i = 0; i < w; i += step) { px.rect(x + i, y + 2, 2, h - 2, R.steelBlue[2]); px.rect(x + i + 2, y + 2, 1, h - 2, INK_SOFT); }
  px.rect(x, y, w, 3, R.steelBlue[1]); px.rect(x, y + 3, w, 1, INK);
  px.rect(x, y - 1, w, 1, INK);
  px.rect(x, y + h - 3, w, 2, R.steelBlue[2]);
}

function stairs(px: Px, x: number, base: number, w: number, h: number, dir: 1 | -1, steps: number): void {
  for (let i = 0; i < steps; i++) {
    const y0 = base - (h * i) / steps, y1 = base - (h * (i + 1)) / steps;
    const sx = x + (dir === 1 ? (w * i) / steps * 0.55 : 0), ww = w - (w * i) / steps * 0.55;
    px.rect(sx, y1, ww, y0 - y1, (_, j) => (j < y1 + 1.5 ? R.stone[0] : R.stone[2]) as Hex);
    px.rect(sx, y1, ww, 1, R.stone[4]);
  }
}

/** Thành cầu thang đứng ngay trên đầu các bậc: dầm nghiêng ôm sát mép bậc, song sắt cắm vào dầm, tay vịn chạy song song, hai đầu có trụ. */
function banister(px: Px, x: number, base: number, w: number, h: number, steps: number): void {
  const tall = 25, rise = h / steps, run = (w / steps) * 0.55, foot = (i: number): Pt => [x + run * i, base - rise * i], [topX, topY] = foot(steps);
  // Mặt bên của vế thang: mỗi bậc một khấc, liền với bậc.
  px.poly([[x - 5, base], [x + 1, base], [topX + 1, topY], [topX - 5, topY]], (i, j) => ditherRamp([R.stone[1], R.stone[2]], 0.35 + smoothNoise(i / 6, j / 9, 5) * 0.4, i, j), INK);
  // Song sắt: cứ một bậc rưỡi một thanh, chân cắm vào dầm.
  for (let i = 1; i < steps; i += 1.5) { const [a, b] = foot(i); px.rect(a - 2, b - tall + 2, 1, tall, R.steelBlue[1]); px.rect(a - 1, b - tall + 2, 0.5, tall, R.steelBlue[3]); }
  // Tay vịn gỗ chạy từ trụ chân lên trụ đầu.
  px.poly([[x - 4, base - tall], [x + 1, base - tall], [topX + 1, topY - tall], [topX - 4, topY - tall]], (i) => (hash2(Math.round(i), 1, 2) > 0.8 ? R.wood[2] : R.wood[1]) as Hex, INK);
  px.box(topX - 5, topY - tall - 3, 6, tall + 5, (i) => (i < topX - 2 ? R.wallCream[1] : R.wallCream[3]) as Hex, INK);
  px.box(x - 6, base - tall - 4, 8, tall + 6, (i) => (i < x - 3 ? R.wallCream[0] : i < x ? R.wallCream[1] : R.wallCream[3]) as Hex, INK);
  px.box(x - 7, base - tall - 6, 10, 3, R.wallCream[0], INK); px.box(x - 7, base - 2, 10, 5, R.stone[1], INK);
}

/** Bụi hoa giấy rủ trên tường rào. */
const BLOSSOM: Ramp = [0xffc3cf, 0xf79db2, 0xe77896, 0xc9587d, 0x99406a];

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
    px.box(x, y, w, h + 16, (i, j) => (i > x + w - 7 ? haze(wall, 0.12) - 0x0a0a08 : smoothNoise(i / 9, j / 7, 4) > 0.66 ? mixHex(wall, 0xffffff, 0.14) : wall), ink);
    if (kind) {
      for (let f = 0; f * 17 < h - 8; f++) { px.box(x + 6, y + 6 + f * 17, 8, 9, haze(0x6d92a4, 0.35), ink); px.box(x + w - 15, y + 6 + f * 17, 8, 9, haze(0x6d92a4, 0.35), ink); px.rect(x + 1, y + 17 + f * 17, w - 2, 1, haze(0x8a7a6a, 0.45)); }
      px.box(x + 5, y - 9, 11, 9, haze(0xaebbc1, 0.35), ink); px.line(x + w - 6, y - 14, x + w - 6, y, ink); px.line(x + w - 10, y - 12, x + w - 2, y - 12, ink);
    } else {
      px.poly([[x - 5, y + 2], [x + 9, y - 15], [x + w - 9, y - 15], [x + w + 5, y + 2]], (i, j) => haze(R.roofTile[((j - y) % 4 === 0 ? 2 : (i + (j >> 2) * 2) % 5 === 0 ? 1 : 0)] as Hex, 0.34), ink);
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

/** Hàng rào cuối sân: chân tường quét vôi, song sắt mũi giáo, trụ mũ ngói, hoa giấy và bồn hoa dưới chân. */
function yardFence(px: Px): void {
  const base = YT + 8, top = base - 50, sill = base - 16;
  const cream: Ramp = [R.wallCream[0], R.wallCream[1], R.wallCream[2], R.wallCream[3]];
  const plaster = (x: number, y: number, w: number, h: number) => px.box(x, y, w, h, (i, j) => ditherRamp(cream, 0.15 + ((i - x) / w) * 0.4 + smoothNoise(i / 11, j / 7, 6) * 0.5, i, j), INK);
  for (let x = 3; x < YARD_END; x += 7) {
    px.rect(x, top + 8, 1, sill - top - 7, R.steelBlue[2]); px.rect(x + 1, top + 8, 0.5, sill - top - 7, R.steelBlue[4]);
    px.poly([[x - 1, top + 8], [x + 0.5, top + 3], [x + 2, top + 8]], R.gold[2]);
  }
  for (const y of [top + 12, sill - 6]) { px.rect(0, y, YARD_END, 1, R.steelBlue[1]); px.rect(0, y + 1, YARD_END, 1, R.steelBlue[4]); }
  plaster(-2, sill, YARD_END + 2, 17);
  for (let x = 14; x < YARD_END; x += 26) { px.rect(x, sill + 5, 18, 7, R.wallCream[2]); px.rect(x, sill + 5, 18, 1, R.wallCream[4]); px.rect(x, sill + 11, 18, 1, R.wallCream[0]); }
  px.box(-2, sill - 2, YARD_END + 2, 4, (x) => (x % 6 === 0 ? R.roofTile[3] : R.roofTile[1]) as Hex, INK);
  for (let x = 58; x < YARD_END; x += 78) {
    plaster(x, top, 12, base - top); px.rect(x + 3, top + 7, 6, 22, R.wallCream[1]); px.rect(x + 3, top + 7, 1, 22, R.wallCream[3]);
    px.box(x - 2, top - 3, 16, 4, R.wallCream[0], INK);
    px.part(INK, (p) => p.poly([[x - 3, top - 3], [x + 5, top - 10], [x + 7, top - 10], [x + 15, top - 3]], (i, j) => R.roofTile[((j + 400) % 3 === 0 ? 2 : i > x + 6 ? 2 : 0)] as Hex));
  }
  // Hoa giấy vắt qua rào, xen vài khoảng trống để thấy song sắt.
  for (const [x, seed] of [[26, 13], [172, 29], [330, 17], [502, 41], [664, 23], [812, 37]] as const) foliage(px, [[x, top + 12, 26, 10], [x + 14, top + 22, 18, 9], [x - 14, top + 20, 14, 7]], R.leaf, seed, { density: 0.42, accent: BLOSSOM, accentRate: 0.52 });
  // Bồn hoa chạy dọc chân rào.
  foliage(px, Array.from({ length: 30 }, (_, i) => [i * 30 + 8, base - 1, 18, 6 + hash2(i, 3) * 2.5] as const), R.leaf, 53, { density: 0.6, accent: [0xfff3d6, 0xf7a8b8, 0xf6cf6b, 0xe2632f], accentRate: 0.16 });
  px.box(-2, base + 4, YARD_END + 2, 7, (x, y) => ((x + (y > base + 7 ? 6 : 0)) % 12 === 0 || y === base + 7 ? R.brick[3] : hash2(x >> 3, y >> 2, 7) > 0.6 ? R.brick[0] : R.brick[1]) as Hex, INK);
  px.tintRect(0, base + 11, YARD_END, 4, 0x5a4a5e, 0.2);
}

function paving(px: Px): void {
  const right = WORLD.corridorX + 4, top = YT + 10;
  px.rect(0, top, right, G - top, (x, y) => ditherRamp([R.pave[0], R.pave[1], R.pave[2]], 0.28 + smoothNoise(x / 46, y / 20, 5) * 0.42, x, y));
  // Mạch gạch chéo phối cảnh; vài viên sậm nhạt khác nhau cho nền đỡ đều.
  const rows: number[] = [];
  for (let y = top + 7, step = 9; y < G; y += step, step += 1.6) rows.push(Math.round(y));
  const slant = (x: number, y: number) => x + ((y - top) / (G - top)) * 120;
  rows.forEach((y, r) => {
    const next = rows[r + 1] ?? G;
    for (let i = -1; i < 32; i++) { const n = hash2(i, r, 23); if (n > 0.72 || n < 0.14) { const at = (u: number, v: number): Pt => [u - ((v - top) / (G - top)) * 120, v]; px.tintPoly([at(i * 34, y), at(i * 34 + 34, y), at(i * 34 + 34, next), at(i * 34, next)], n > 0.72 ? 0xfff6dc : R.pave[4], n > 0.72 ? 0.2 : 0.13); } }
    for (let x = 0; x < right; x += 0.5) { px.tintRect(x, y, 0.5, 1, R.pave[4], 0.2); }
  });
  for (let i = 0; i < 32; i++) px.tintPoly([[i * 34, top], [i * 34 + 1, top], [i * 34 - 119, G], [i * 34 - 120, G]], R.pave[4], 0.42);
  // Rêu, cỏ mọc kẽ gạch và lá rơi.
  for (let i = 0; i < 170; i++) { const y = rows[Math.floor(hash2(i, 41) * rows.length)] ?? top, x = hash2(i, 42) * right; if (smoothNoise(slant(x, y) / 60, y / 30, 9) < 0.52) continue; for (let k = 0; k < 4; k++) px.speck(x + k * 0.5, y - (hash2(i, k) > 0.5 ? 0.5 : 0), R.leaf[2 + (k % 2)] as Hex); }
  for (let i = 0; i < 85; i++) { const x = hash2(i, 43) * right, y = top + 6 + hash2(i, 44) * (G - top - 12); px.speck(x, y, R.flame[i % 3] as Hex); px.speck(x + 0.5, y, R.flame[1 + (i % 3)] as Hex); px.speck(x + 1, y + 0.5, R.pave[4]); }
  px.grain(0, top, right, G - top, R.pave[4], 0.2, 24, 6);
  // Nắng xiên.
  for (const [a, b] of [[30, 90], [330, 360], [610, 680]] as const) px.tintPoly([[a, top], [b, top], [b - 130, G], [a - 150, G]], 0xfffbe0, 0.16);
}

/** Sân cầu lông / bóng rổ, đẹp dần theo bậc của Sân thể dục. Bậc 0 = sân đất kẻ vạch tạm. */
export function paintCourt(grade: number): Px {
  const level = grade === 0 ? 0 : grade < 4 ? 1 : grade < 7 ? 2 : 3;
  const px = finePx(262, 92);
  const q: Pt[] = [[40, 4], [256, 4], [222, 88], [4, 88]];
  if (level === 0) {
    for (let i = 0; i < 40; i += 1) if (i % 4 < 2) { const t = i / 40; px.dot(40 + t * 216, 4, 0xffffff); px.dot(4 + t * 218, 88, 0xffffff); }
    return px;
  }
  const ramp = level === 1 ? R.clay : level === 2 ? R.green : R.blue;
  px.poly(q, (x, y) => ditherRamp([ramp[0], ramp[1], ramp[2]], 0.3 + smoothNoise(x / 20, y / 12, 3) * 0.5, x, y), ramp[4]);
  const L = 0xfff6e6;
  px.path([[48, 9], [246, 9], [215, 83], [15, 83]], L, 1, true);
  px.line(41, 22, 240, 22, L); px.line(24, 69, 221, 69, L);
  px.line(100, 9, 69, 83, L); px.line(196, 9, 163, 83, L); px.line(148, 9, 116, 83, L);
  if (level === 3) px.path([[120, 40], [136, 30], [152, 34], [146, 50], [128, 54]], L, 1, true);
  // Mỗi bậc sắm thêm một món quanh sân.
  if (grade >= 2) { px.path([[44, 6], [251, 6], [219, 86], [9, 86]], 0xf9c846, 1, true); }
  if (grade >= 3) for (const x of [26, 58]) { px.box(x, 14 - (x - 26) * 0.1, 24, 4, R.wood[1], INK); px.rect(x + 2, 18, 2, 4, R.wood[3]); px.rect(x + 20, 18, 2, 4, R.wood[3]); }
  if (grade >= 5) { px.box(228, 60, 20, 10, R.steelBlue[1], INK); for (const [i, x] of [231, 237, 243].entries()) px.ellipse(x, 59, 3, 3, [0xf9693a, 0xf3f5f7, 0xf9c846][i] as Hex, INK); }
  if (grade >= 6) for (const x of [36, 246]) { px.rect(x, 2, 2, 20, R.steelBlue[3]); px.box(x - 4, 0, 10, 4, 0xfff0b0, INK); }
  if (grade >= 8) { px.box(120, 0, 44, 13, R.plastic[2], INK); px.rect(124, 3, 14, 6, 0xdc4a3a); px.rect(146, 3, 14, 6, 0x4fa3d8); px.rect(140, 4, 2, 1, 0xf9c846); px.rect(140, 7, 2, 1, 0xf9c846); }
  if (grade >= 9) px.path([[40, 4], [256, 4], [222, 88], [4, 88]], 0xf3f5f7, 2, true);
  if (grade >= 10) px.path([[38, 3], [258, 3], [224, 89], [2, 89]], 0xf9c846, 1, true);
  return soften(px);
}

export function paintNet(level: number): Px {
  const px = finePx(60, 92);
  for (let i = 0; i <= 42; i++) { const y0 = 58 - i * 1.25, x = 8 + i; for (let j = 0; j < 22; j++) if ((i + j) % 3 === 0 || (i - j + 60) % 3 === 0) px.dot(x, y0 + j, 0xe4e8ec); px.dot(x, y0, 0xffffff); px.dot(x, y0 + 1, 0xffffff); }
  px.box(6, 54, 4, 36, R.steelBlue[2], INK); px.box(49, 2, 4, 36, R.steelBlue[2], INK);
  if (level >= 4) { px.rect(6, 52, 4, 3, 0xdc4a3a); px.rect(49, 1, 4, 3, 0xdc4a3a); }
  return soften(px);
}

export { paintBanyan, paintPhuong, paintStreetTree } from './trees';

export function paintPlanter(kind: 'square' | 'round', bloom = false): Px {
  const px = finePx(132, 56);
  if (kind === 'square') {
    shadow(px, 66, 34, 62, 16);
    px.poly([[14, 24], [96, 24], [118, 6], [38, 6]], R.leafCool[2], INK);
    for (let i = 0; i < 260; i++) { const x = 24 + hash2(i, 1) * 78, y = 9 + hash2(i, 2) * 14; px.dot(x, y, R.leaf[1 + (i % 3)] as Hex); }
    px.path([[14, 24], [38, 6], [118, 6], [96, 24]], R.stone[1], 3, true);
    px.box(12, 24, 86, 13, R.stone[2], INK); px.poly([[97, 24], [120, 5], [120, 18], [97, 37]], R.stone[3], INK); px.rect(13, 25, 84, 3, R.stone[0]);
    // Mùa hoa thì cánh phượng rụng quanh bồn.
    if (bloom) for (let i = 0; i < 46; i++) { const x = hash2(i, 7) * 130, y = 26 + hash2(i, 8) * 28; if (x < 10 || x > 104 || y > 40) px.rect(x, y, 2, 1, R.flame[1 + (i % 3)] as Hex); }
  } else {
    px.ellipse(66, 22, 50, 14, R.leafCool[3], INK); for (let i = 0; i < 300; i++) { const a = hash2(i, 1) * 6.28, d = Math.sqrt(hash2(i, 2)); px.dot(66 + Math.cos(a) * d * 46, 22 + Math.sin(a) * d * 11, R.leaf[2 + (i % 2)] as Hex); }
    for (const [x, y] of [[4, 26], [49, 34], [94, 26]] as const) { shadow(px, x + 17, y + 19, 20, 3); px.box(x, y - 10, 34, 9, R.stone[1], INK); px.box(x - 1, y + 2, 37, 6, R.stone[0], INK); px.box(x + 3, y + 8, 5, 11, R.stone[2], INK); px.box(x + 27, y + 8, 5, 11, R.stone[2], INK); }
  }
  return soften(px);
}

export function paintFlagPole(): Px {
  const px = finePx(108, 290);
  shadow(px, 54, 276, 52, 10);
  for (const [x, y, w, h, d] of [[4, 286, 84, 10, 12], [18, 266, 58, 9, 9], [28, 250, 36, 9, 7]] as const) block(px, x, y, w, h, d, R.stone, 12);
  px.box(46, 196, 13, 46, (x) => (x < 50 ? R.stone[0] : x > 54 ? R.stone[3] : R.stone[1]) as Hex, INK);
  px.box(50, 6, 5, 192, (x) => (x < 52 ? 0xffffff : R.metal[2]), INK); px.ellipse(52, 5, 3, 3, 0xf9c846, INK);
  return soften(px);
}

export function paintFlag(frame: number): Px {
  const px = finePx(66, 50);
  const wave = (x: number) => Math.sin(x / 9 - (frame / 8) * Math.PI * 2) * (x / 26);
  px.part(0x6b1f22, (p) => {
    for (let x = 1; x < 60; x++) for (let y = 4; y < 42; y++) { const s = Math.cos(x / 9 - (frame / 8) * Math.PI * 2); p.dot(x, y + wave(x) + x * 0.08, s > 0.55 ? R.red[0] : s < -0.6 ? R.red[2] : R.red[1]); }
    const star: Pt[] = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 4.4 : 11; return [30 + Math.cos(a) * r, 23 + wave(30) + 2 + Math.sin(a) * r] as Pt; });
    p.poly(star, 0xf9c846);
  });
  return soften(px);
}

/**
 * Mặt tiền trường: hai trụ lớn ốp đá, dầm ngang mang biển tên với đường gờ uốn cong ở giữa để gắn huy hiệu,
 * cổng sắt hai cánh mở vào trong, cổng phụ có mái ngói nhỏ và hàng rào song sắt có hoa giấy.
 * Gốc sprite đặt ở `GATE_ORIGIN`, chân tường ở dòng 149.
 */
export const GATE_ORIGIN = { x: 0, y: 548 } as const;
/** Khoảng đặt chữ trên biển, tọa độ thế giới. */
export const GATE_SIGN = { cx: 245.5, y: 591, w: 176 } as const;
/** Tâm huy hiệu trường trên đỉnh dầm, tọa độ thế giới. */
export const GATE_LOGO = { cx: 245, cy: 572 } as const;
/** Hàng rào chạy từ đầu sân, ngàm thẳng vào cột góc của tòa nhà. */
const COLUMN = WORLD.corridorX - 8, GATE_W = WORLD.corridorX + 12, FENCE_POSTS = [50, 480, 541, 602, 663, 724, 785];
export function paintGate(golden: boolean): Px {
  const px = finePx(GATE_W, 156);
  const base = 149, mid = 245;
  const cream: Ramp = [R.wallCream[0], R.wallCream[1], R.wallCream[2], R.wallCream[3]];
  const plaster = (x: number, y: number, w: number, h: number) => px.box(x, y, w, h, (i, j) => ditherRamp(cream, ((i - x) / w) * 1.5 + smoothNoise(i / 9, j / 9, 6) * 0.5, i, j), INK);
  const iron: Ramp = golden ? R.gold : R.steelBlue;
  const trim: Ramp = golden ? R.gold : R.roofTile;
  const [bar, barLight, barDark] = [iron[2] as Hex, iron[0] as Hex, iron[3] as Hex];
  /** Mũi giáo mạ đồng trên đầu song sắt. */
  const spear = (x: number, y: number) => { px.rect(x - 1, y, 3, 1, R.gold[2]); px.rect(x, y - 3, 1, 3, R.gold[1]); px.dot(x, y - 4, R.gold[0]); };
  /** Mũ trụ hai nấc với chóp ngói. */
  const cap = (x: number, y: number, w: number, peak: number) => {
    px.box(x - 2, y - 4, w + 4, 5, R.wallCream[0], INK);
    px.part(INK, (p) => p.poly([[x - 4, y - 5], [x + w / 2 - 1, y - 5 - peak], [x + w / 2 + 1, y - 5 - peak], [x + w + 4, y - 5]], (i, j) => trim[(j % 3 === 0 ? 2 : i > x + w / 2 ? 2 : 0) + ((i + j) % 4 === 0 ? 1 : 0)] ?? 0));
  };

  // Hàng rào: tường thấp có ô lõm, song sắt mũi giáo, trụ nhỏ chia nhịp.
  const fence = (x0: number, x1: number) => {
    for (let x = x0 + 5; x < x1 - 2; x += 8) { px.rect(x, 97, 1, 33, bar); px.rect(x + 1, 97, 1, 33, barDark); spear(x, 96); }
    for (const y of [101, 121]) { px.rect(x0, y, x1 - x0, 1, barLight); px.rect(x0, y + 1, x1 - x0, 1, barDark); }
    for (let x = x0 + 9; x < x1 - 4; x += 16) px.ellipse(x, 111, 2.4, 3.6, (i, j) => (((i - x) / 2.2) ** 2 + ((j - 111) / 3) ** 2 < 0.7 ? null : bar));
    plaster(x0, 128, x1 - x0, base - 128);
    for (let x = x0 + 6; x + 24 < x1; x += 30) { px.rect(x, 134, 24, 7, R.wallCream[2]); px.rect(x, 134, 24, 1, R.wallCream[3]); px.rect(x, 140, 24, 1, R.wallCream[0]); }
    px.box(x0 - 1, 126, x1 - x0 + 2, 4, trim[1] as Hex, INK); px.rect(x0, 127, x1 - x0, 1, trim[0] as Hex);
    px.rect(x0, base - 5, x1 - x0, 5, (i) => (i % 11 === 0 ? R.stone[3] : R.stone[1]) as Hex);
  };
  const stoneFoot = (x: number, w: number, h: number) => px.box(x - 2, base - h, w + 4, h + 1, (i, j) => ((j - base + h) % 7 === 0 || (i + (Math.floor((j - base + h) / 7) % 2) * 6) % 12 === 0 ? R.stone[3] : j < base - h + 3 ? R.stone[0] : R.stone[1]) as Hex, INK);
  const post = (x: number) => { plaster(x, 95, 12, base - 95); px.rect(x + 3, 101, 6, 20, R.wallCream[1]); px.rect(x + 3, 101, 1, 20, R.wallCream[3]); stoneFoot(x, 12, 14); cap(x, 95, 12, 5); };
  fence(0, 118); fence(418, COLUMN + 1);
  for (const x of FENCE_POSTS) post(x);
  // Chân cột góc ốp cùng thứ đá với trụ rào, trên có gờ vôi, nên tường rào chạy liền vào nhà.
  stoneFoot(COLUMN, 15, 14); px.box(COLUMN - 1, base - 18, 17, 5, R.wallCream[0], INK);

  // Cánh cổng sắt mở vào sân: đầu xa cao hơn và ngắn lại theo phối cảnh.
  const leaf = (hinge: number, free: number) => {
    const at = (t: number) => ({ x: hinge + (free - hinge) * t, foot: 147 - t * 15, top: 84 - t * 5 + Math.sin(t * Math.PI * 0.5) * -5 });
    const n = 6;
    const [p0, p1] = [at(0), at(1)];
    px.poly([[p0.x, p0.foot - 18], [p1.x, p1.foot - 16], [p1.x, p1.foot], [p0.x, p0.foot]], barDark);
    px.line(p0.x, p0.foot - 9, p1.x, p1.foot - 8, bar);
    for (let i = 0; i <= n; i++) { const { x, foot, top } = at(i / n); px.rect(x, top, i % n === 0 ? 2 : 1, foot - top, i % n === 0 ? bar : mixHex(bar, barLight, 0.35)); spear(Math.round(x), Math.round(top) - 1); }
    for (const [h0, h1] of [[0, 0], [16, 15], [44, 40], [62, 57]] as const) { px.line(p0.x, p0.foot - h0, p1.x, p1.foot - h1, barLight); px.line(p0.x, p0.foot - h0 + 1, p1.x, p1.foot - h1 + 1, barDark); }
    const c = at(0.5);
    px.ellipse(c.x, c.foot - 29, 4.4, 5.4, (i, j) => (((i - c.x) / 3.4) ** 2 + ((j - c.foot + 29) / 4.4) ** 2 < 0.9 ? null : R.gold[1]));
  };
  leaf(153, 181); leaf(337, 309);
  // Ray thép chạy ngang lối vào.
  px.rect(152, base - 1, 186, 1, R.stone[3]); px.rect(152, base, 186, 1, R.stone[0]);

  // Cổng phụ cho người đi bộ: trụ nhỏ, mái ngói hắt, cánh song sắt khép hờ.
  px.rect(372, 100, 32, 3, bar); px.rect(372, 103, 32, 1, barDark);
  for (let i = 0; i < 5; i++) { const x = 392 + i * 2.6, up = i * 1.2; px.rect(x, 105 - up * 0.4, 1, base - 107 - up, mixHex(bar, barLight, 0.35)); }
  px.line(392, 116, 403, 113, barLight); px.line(392, 136, 403, 132, barLight);
  plaster(404, 90, 14, base - 90); stoneFoot(404, 14, 16); cap(404, 90, 14, 6);
  px.part(INK, (p) => p.poly([[369, 99], [373, 88], [400, 88], [404, 99]], (i, j) => trim[i % 5 === 0 ? 3 : (j - 88) % 4 === 3 ? 2 : i % 5 < 3 ? 0 : 1] ?? 0));
  px.rect(372, 87, 29, 2, trim[2] as Hex);

  // Dầm ngang: thân quét vôi, gờ trên uốn lượn dâng cao ở giữa.
  const crest = (x: number) => { const d = Math.abs(x - mid); return d < 26 ? 40 - Math.sqrt(26 * 26 - d * d) * 1.02 : d < 46 ? 40 - ((46 - d) / 20) ** 2 * 5 : 40; };
  px.part(INK, (p) => {
    for (let x = 124; x <= 366; x++) for (let y = Math.round(crest(x)); y <= 68; y++) p.dot(x, y, ditherRamp(cream, 0.25 + (y - 30) / 60 + smoothNoise(x / 9, y / 9, 6) * 0.5, x, y));
  });
  for (let x = 124; x <= 366; x++) { const y = Math.round(crest(x)); px.rect(x, y, 1, 2, trim[0] as Hex); px.dot(x, y + 2, trim[2] as Hex); }
  px.rect(124, 66, 243, 2, trim[1] as Hex); px.rect(124, 68, 243, 1, trim[3] as Hex);
  // Tay đỡ dầm vào trụ.
  for (const s of [-1, 1]) px.poly([[mid + s * 91, 69], [mid + s * 80, 69], [mid + s * 91, 80]], R.wallCream[2], INK);
  const board: Ramp = golden ? [0xffeeb0, 0xf9d977, 0xeec05a, 0xc9953f] : [0x5d8fc0, 0x3f74aa, 0x315f92, 0x254a75];
  px.box(154, 43, 183, 22, (i, j) => ditherRamp(board, 0.35 + (j - 43) / 17 + smoothNoise(i / 14, j / 6, 5) * 0.3, i, j), R.gold[3]);
  px.rect(155, 44, 181, 1, R.gold[1]); px.rect(155, 63, 181, 1, R.gold[2]);

  // Trụ chính: chân ốp đá, thân có rãnh dọc, mũ ngói và đèn cầu.
  const pillar = (x: number) => {
    const w = 32;
    plaster(x, 30, w, base - 30);
    for (let k = 0; k < 3; k++) { px.rect(x + 6 + k * 8, 74, 4, 34, golden ? R.gold[1] : R.roofTile[1]); px.rect(x + 6 + k * 8, 74, 1, 34, golden ? R.gold[3] : R.roofTile[3]); }
    px.box(x - 1, 66, w + 2, 5, R.wallCream[0], INK); px.box(x - 1, 109, w + 2, 4, R.wallCream[0], INK);
    stoneFoot(x, w, 34);
    // Bảng đồng nhỏ và đèn tường.
    px.box(x + 9, 121, 14, 10, R.gold[2], INK); px.rect(x + 11, 124, 10, 1, R.gold[4]); px.rect(x + 12, 127, 8, 1, R.gold[4]);
    px.box(x + 12, 52, 8, 3, bar, INK); px.ellipse(x + 15.5, 46, 5, 5, (i, j) => (i + j < x + 60 ? 0xfffdf0 : 0xfdeec2), 0xc9a873);
    cap(x, 30, w, 10);
    px.ellipse(x + w / 2 - 0.5, 13, 2, 2, R.gold[1], INK);
  };
  pillar(119); pillar(339);

  // Hoa giấy rủ trên rào.
  foliage(px, [[20, 101, 22, 10], [90, 100, 20, 9], [8, 114, 12, 8], [100, 112, 9, 7]], R.leaf, 13, { density: 0.42, accent: BLOSSOM, accentRate: 0.5 });
  // Mỗi nhịp rào một bụi, bụi to bụi nhỏ cho khỏi đều tăm tắp.
  for (const [i, x] of [446, 514, 574, 636, 696, 757, 822].entries()) foliage(px, [[x, 101, 20 - (i % 3) * 2, 9], [x + (i % 2 ? 10 : -8), 112, 10, 7]], R.leaf, 29 + i * 7, { density: 0.42, accent: BLOSSOM, accentRate: 0.5 });
  // Bụi cuối leo lên cột góc.
  foliage(px, [[846, 92, 9, 8], [851, 80, 6, 7]], R.leaf, 83, { density: 0.42, accent: BLOSSOM, accentRate: 0.5 });
  return soften(px);
}

/** Bồn cây ở góc nhà: bó vỉa ôm đầu bậc thềm, che chỗ tường rào gặp thềm nhà. */
export const CORNER_BED = { x: WORLD.corridorX - 88, y: 678, base: 717 } as const;
export function paintCornerBed(): Px {
  const px = finePx(76, 44), top = 28, end = 72;
  /** Đầu trái bo tròn. */
  const left = (y: number) => 3 + 9 * (1 - Math.sqrt(Math.max(0, 1 - ((y - top) / 14) ** 2)));
  for (let y = top; y < 41; y++) px.rect(left(y), y, end - left(y), 1, (x) => (y < top + 3 ? R.stone[0] : Math.round(x) % 15 === 0 ? R.stone[3] : y < top + 7 ? R.stone[1] : R.stone[2]) as Hex);
  for (let y = top; y < 41; y++) { px.rect(left(y) - 1, y, 1, 1, INK); }
  px.rect(3, top - 1, end - 3, 1, INK); px.rect(12, 41, end - 12, 1, INK); px.rect(end, top, 1, 13, INK);
  px.rect(7, top, end - 11, 1, R.wood[3]);
  foliage(px, [[14, 22, 11, 7], [33, 19, 14, 9], [52, 17, 14, 11], [65, 21, 8, 8]], R.leaf, 47, { density: 0.5, accent: BLOSSOM, accentRate: 0.22 });
  for (let i = 0; i < 15; i++) { const x = 7 + i * 4.4, h = 4 + hash2(i, 3, 5) * 5; px.line(x, top, x - 2, top - h, R.leaf[1]); px.line(x + 1, top, x + 3, top - h + 1, R.leaf[2]); }
  return soften(px);
}

/** Vòng nguyệt quế vàng ôm quanh huy hiệu, phần thưởng của trường Cấp 20. */
export function paintLaurel(): Px {
  const px = finePx(58, 52), [cx, cy] = [29, 24];
  for (const s of [-1, 1]) {
    px.path(Array.from({ length: 14 }, (_, i) => { const a = Math.PI / 2 - s * (0.62 + i * 0.165); return [cx + Math.cos(a) * 20, cy + Math.sin(a) * 20] as Pt; }), R.gold[3] as Hex);
    for (let i = 0; i < 8; i++) for (const side of [-1, 1]) {
      const a = Math.PI / 2 - s * (0.72 + i * 0.27), r = 20 + side * 2.6, tip = a - s * 0.24;
      px.poly([[cx + Math.cos(a) * 20, cy + Math.sin(a) * 20], [cx + Math.cos(a) * r - 1, cy + Math.sin(a) * r], [cx + Math.cos(tip) * (r + side * 1.6), cy + Math.sin(tip) * (r + side * 1.6)], [cx + Math.cos(tip) * 20.5, cy + Math.sin(tip) * 20.5]], (side < 0 ? R.gold[1] : R.gold[0]) as Hex, R.gold[3] as Hex);
    }
  }
  return soften(px);
}

export function paintPlantBox(): Px {
  const px = finePx(60, 48);
  bush(px, 4, 24, 50, 20, 4, true);
  px.box(4, 22, 50, 20, R.steelBlue[2], INK); px.rect(5, 23, 48, 3, R.steelBlue[1]); px.rect(8, 42, 6, 3, INK); px.rect(44, 42, 6, 3, INK);
  return soften(px);
}

/** Bề ngang mỗi mảnh nền; cảnh rộng bao nhiêu cũng chỉ vẽ những mảnh đang nhìn thấy. */
export const BACKDROP_CHUNK = 240;
const SEAM = 6;
/** Mép phải của sân trường, từ đây trở đi là phố và đất trống. */
const CAMPUS = WORLD.corridorX + 40;
const CITY_LOOP = 1290;

/** Một mảnh nền: phố xa, xóm sau rào, sân, vỉa hè và lòng đường. Hoa văn tính theo tọa độ thế giới nên các mảnh khớp nhau. */
export function paintBackdrop(chunk: number): Px {
  const from = chunk * BACKDROP_CHUNK - SEAM, wide = BACKDROP_CHUNK + SEAM * 2, to = from + wide;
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
    px.box(x, horizon - h, w, h, (i, j) => ((i - x) % 18 > 5 && (i - x) % 18 < 15 && (j - horizon + h) % 26 > 9 && (j - horizon + h) % 26 < 20 ? mixHex(base, 0x5e8093, 0.32) : i > x + w - 12 ? mixHex(base, 0x5e8093, 0.2) : base), mixHex(base, 0x486677, 0.5));
    if (c === 1) { px.box(x + 20, horizon - h - 16, 26, 16, mixHex(base, 0x5e8093, 0.12), mixHex(base, 0x486677, 0.5)); }
    px.tintRect(x, horizon - h, w, h, 0xd5e8ee, 0.3);
  }
  // Hàng cây chân phố, mỗi cụm dài 240 để hai mảnh cạnh nhau vẽ ra cùng một tán lá.
  for (let k = Math.floor((from - 40) / 240); k * 240 < to + 40; k++) { if (k * 240 < CAMPUS - 260) continue; bush(px, k * 240, horizon + 8, 256, 66, 31 + (k % 5)); bush(px, k * 240 - 6, horizon + 22, 256, 34, 17 + (k % 4), true); }
  // Đất trống phía phải.
  px.rect(CAMPUS, horizon + 6, to - CAMPUS, G - horizon - 6, (x, y) => ditherRamp([R.leaf[1], R.leaf[2], R.leaf[3]], 0.2 + smoothNoise(x / 30, y / 9, 3) * 0.6, x, y));
  if (from < CAMPUS) {
    village(px);
    paving(px);
    yardFence(px);
  }
  // Bóng cây trên sân.
  if (from < CAMPUS) for (const [x, y, rx, ry] of [[250, 442, 118, 24], [624, 440, 100, 22]] as const) for (let j = -ry; j < ry; j++) for (let i = -rx; i < rx; i++) if ((i / rx) ** 2 + (j / ry) ** 2 + smoothNoise((x + i) / 7, (y + j) / 4, 3) * 0.6 < 1) px.tint(x + i, y + j, 0x5a4a5e, 0.26);
  // Vỉa hè, lề đường, mặt đường.
  px.rect(from, G, wide, WORLD.roadY - G - 6, (x, y) => ditherRamp([R.pave[1], R.pave[2], R.pave[3]], 0.35 + smoothNoise(x / 34, y / 12, 9) * 0.45, x, y));
  for (let y = G + 12; y < WORLD.roadY - 6; y += 13) for (let x = from; x < to; x++) px.tint(x, y, R.pave[4], 0.5);
  for (let i = Math.floor(from / 26); i * 26 < to + 40; i++) for (let y = G; y < WORLD.roadY - 6; y++) px.tint(Math.round(i * 26 - (y - G) * 0.6), y, R.pave[4], 0.45);
  px.rect(from, WORLD.roadY - 6, wide, 8, (_, y) => (y < WORLD.roadY - 3 ? R.stone[0] : R.stone[2]) as Hex); px.rect(from, WORLD.roadY + 2, wide, 1, INK_SOFT);
  const road = (y0: number, h: number) => px.rect(from, y0, wide, h, (x, y) => ditherRamp([R.asphalt[1], R.asphalt[2], R.asphalt[3]], 0.3 + smoothNoise(x / 40, y / 12, 4) * 0.35 + hash2(x, y, 1) * 0.12, x, y));
  road(WORLD.roadY + 3, WORLD.roadBottom - WORLD.roadY - 3);
  for (let x = 20 + Math.floor((from - 60) / 58) * 58; x < to; x += 58) px.poly([[x + 4, 789], [x + 34, 789], [x + 30, 792], [x, 792]], 0xe9dfc2);
  // Lề bên kia đường: bó vỉa, dải cỏ và hoa dại.
  px.rect(from, WORLD.roadBottom, wide, 5, (_, y) => (y < WORLD.roadBottom + 3 ? R.stone[0] : R.stone[2]) as Hex);
  px.rect(from, WORLD.roadBottom + 5, wide, WORLD.height - WORLD.roadBottom - 5, (x, y) => ditherRamp([R.leaf[1], R.leaf[2], R.leaf[3]], 0.35 + smoothNoise(x / 26, y / 8, 12) * 0.7, x, y));
  for (let i = Math.floor(from / 11); i * 11 < to; i++) { const x = i * 11 + hash2(i, 5, 3) * 10, y = WORLD.roadBottom + 9 + hash2(i, 6, 3) * 22; if (i % 3) { px.rect(x, y, 1, 3, R.leaf[0]); px.dot(x + 1, y - 1, R.leaf[0]); } else px.rect(x, y, 2, 2, ([0xfff3d6, 0xf7a8b8, 0xf6cf6b] as Hex[])[((i / 3) % 3 + 3) % 3 | 0] as Hex); }
  // Lối xe vào cổng và vạch sang đường.
  px.poly([[158, G - 22], [332, G - 22], [354, WORLD.roadY + 4], [136, WORLD.roadY + 4]], (x, y) => ditherRamp([R.asphalt[0], R.asphalt[1], R.asphalt[2]], 0.3 + smoothNoise(x / 20, y / 9, 7) * 0.5, x, y));
  for (let i = 0; i < 9; i++) px.poly([[360 + i * 22, WORLD.roadY + 10], [374 + i * 22, WORLD.roadY + 10], [362 + i * 22, WORLD.roadBottom - 6], [346 + i * 22, WORLD.roadBottom - 6]], 0xeeeade);
  for (let x = 900; x < to; x += 780) { if (!seen(x, 34)) continue; px.box(x, WORLD.roadY + 8, 34, 8, R.plastic[2], INK); for (let i = 0; i < 7; i++) px.rect(x + 3 + i * 4, WORLD.roadY + 10, 2, 4, R.plastic[4]); }
  return soften(px);
}

const CX = WORLD.corridorX;
/** Mặt gờ mái cao 30 điểm, ngay trên phòng của tầng cao nhất. */
export const PARAPET = 34;

function corridor(px: Px, seed: number): void {
  const y = 0, w = WORLD.corridorW, x = 0;
  px.rect(x, y, w, ROOM_H, (i, j) => ditherRamp([R.wallCream[1], R.wallCream[2], R.wallCream[3]], Math.max(0, 0.8 - (j - y) / 60) + (i - x) / w * 0.2, i, j));
  // Khoảng mở nhìn ra sân.
  px.box(x + 14, y + 26, 32, 88, (i, j) => (j > y + 78 ? (hash2(i >> 1, j >> 1, 3) > 0.5 ? R.leaf[1] : R.leaf[2]) : 0xd6eaf0), INK); px.box(x + 46, y, 10, 130, R.wallCream[0], INK);
  // Sàn.
  px.poly([[x, y + 126], [x + w, y + 126], [x + w, y + ROOM_H], [x, y + ROOM_H]], (i, j) => ditherRamp([R.floorGrey[0], R.floorGrey[1], R.floorGrey[2]], 0.7 - (j - y - 126) / 92, i, j));
  for (const d of [12, 28, 47]) for (let i = 0; i < w; i++) px.tint(x + i, y + 126 + d, R.floorGrey[4], 0.5);
  for (let i = 0; i < 8; i++) px.line(x + 24 + i * 23, y + 127, x + 2 + i * 27, y + ROOM_H - 1, R.floorGrey[3]);
  px.line(x, y + 126, x + w, y + 126, INK_SOFT);
  // Gầm cầu thang phía trên và bậc thang.
  px.poly([[x + 60, y], [x + 134, y], [x + 120, y + 70], [x + 84, y + 70]], (i, j) => ditherRamp([R.stone[1], R.stone[2], R.stone[3]], (j - y) / 72, i, j), INK);
  stairs(px, x + 124, y + 150, 66, 122, 1, 19);
  banister(px, x + 124, y + 150, 66, 122, 19);
  px.grain(x, y, w, 126, R.wallCream[4], 0.18, 12, seed + 3);
}

/** Một tầng hành lang cùng cầu thang; tầng trên có dầm xanh đỡ sàn, gian giữa nhà không có bậc thềm và gờ thò ra sân. Gốc hình lệch (16, 0) so với mép trái phòng hành lang. */
export function paintCorridor(seed: number, middle = false): Px {
  const w = WORLD.roomsX - CX - 9, px = finePx(w + 16, ROOM_H + 2);
  px.ox = 16;
  corridor(px, seed);
  if (middle) { px.box(-9, -1, 9, ROOM_H + 1, (x) => (x < -6 ? R.green[0] : x > -3 ? R.green[3] : R.green[1]) as Hex, INK); return soften(px, { round: false }); }
  px.box(-8, -1, 15, ROOM_H + 2, (x) => (x < -3 ? R.green[0] : x > 2 ? R.green[3] : R.green[1]) as Hex, INK);
  return soften(px, { round: false });
}
/** Bề ngang mỗi đoạn hành lang lặp lại. */
export const WALK_TILE = 240;
/** Mặt hành lang chạy dọc trước các phòng, nối liền các cầu thang; tầng trệt là thềm nhà hai bậc. */
export function paintWalkway(ground: boolean): Px {
  const px = finePx(WALK_TILE, SLAB), deep = ground ? 13 : WALKWAY, W = WALK_TILE;
  // Mặt sàn gạch: sát phòng khuất sáng, càng ra ngoài càng sáng.
  px.rect(0, 0, W, deep, (x, y) => ditherRamp([R.floorGrey[0], R.floorGrey[1], R.floorGrey[2], R.floorGrey[3]], Math.max(0, 0.62 - (y / deep) * 0.6) + smoothNoise((x % W) / 24, y / 9, 11) * 0.12, x, y));
  px.rect(0, 0, W, 1, INK_SOFT); for (let x = 0; x < W; x++) { px.tint(x, 1, 0x4a4456, 0.4); px.tint(x, 2, 0x4a4456, 0.25); px.tint(x, 3, 0x4a4456, 0.12); }
  for (const d of ground ? [6] : [10, 23]) for (let x = 0; x < W; x++) px.tint(x, d, R.floorGrey[4], 0.45);
  for (let i = 0; i * 24 < W; i++) for (let y = 3; y < deep; y++) px.tint(i * 24 + Math.round((y / deep) * 4), y, R.floorGrey[4], 0.35);
  if (ground) { px.rect(0, deep, W, 4, R.stone[0]); px.rect(0, deep + 1, W, 4, R.stone[2]); px.rect(0, deep, W, 1, R.stone[0]); px.rect(0, deep + 5, W, 1, INK); return soften(px, { round: false }); }
  // Gờ sàn sơn xanh cùng màu gờ mái.
  px.rect(0, deep, W, 1, INK); px.rect(0, deep + 1, W, EDGE - 2, (x, y) => (y < deep + 3 ? R.green[0] : ditherRamp([R.green[1], R.green[2], R.green[3]], (y - deep) / 14 + (smoothNoise((x % W) / 15, y / 4, 3) > 0.7 ? 0.25 : 0), x, y))); px.rect(0, SLAB - 1, W, 1, INK);
  return soften(px, { round: false });
}
/** Lan can hành lang: trụ vuông cách đều, tay vịn dày, vẽ đè lên người đi phía sau. */
export const RAIL_H = 24;
export function paintHallRail(): Px {
  const px = finePx(WALK_TILE, RAIL_H), W = WALK_TILE;
  for (let x = 6; x < W; x += 10) if (x % 60 > 5) { px.rect(x, 4, 2, RAIL_H - 5, R.steelBlue[1]); px.rect(x + 2, 4, 1, RAIL_H - 5, INK_SOFT); }
  px.rect(0, RAIL_H - 4, W, 2, R.steelBlue[2]); px.rect(0, RAIL_H - 2, W, 1, INK_SOFT);
  for (let x = 0; x < W; x += 60) px.box(x, 1, 6, RAIL_H - 1, (i) => (i - x < 2 ? R.wallCream[0] : i - x < 4 ? R.wallCream[1] : R.wallCream[3]) as Hex, INK);
  px.rect(0, 0, W, 1, INK); px.rect(0, 1, W, 1, R.steelBlue[0]); px.rect(0, 2, W, 2, R.steelBlue[1]); px.rect(0, 4, W, 1, INK);
  return soften(px, { round: false });
}
/** Lan can hai đầu hồi hành lang: chạy dọc mép sàn từ chân tường ra trụ góc. Nhìn dọc theo tay vịn nên song sắt chỉ lộ một dải ở mặt trong. Hình vẽ cho đầu bên phải. */
export const RAIL_END = { w: 10, h: WALKWAY + RAIL_H - 2 } as const;
export function paintRailEnd(): Px {
  const { w, h } = RAIL_END, px = finePx(w, h), tall = RAIL_H - 1, deep = h - tall, l = w - 6;
  // Mặt trong: thanh chân song và các song sắt lần lượt lùi vào sát tường.
  px.rect(l - 3, 4, 3, h - 5, R.floorGrey[1]); px.rect(l - 3.5, 4, 1, h - 5, R.steelBlue[2]); px.rect(l - 4, 4, 0.5, h - 5, INK_SOFT);
  for (let y = 6; y < h - 4; y += 5) { px.rect(l - 2.5, y, 2.5, 1.5, R.steelBlue[1]); px.rect(l - 2.5, y + 1.5, 2.5, 0.5, INK_SOFT); }
  // Mặt trên của tay vịn.
  px.rect(l, 0, 6, deep + 2, INK); px.rect(l + 1, 1, 1.5, deep + 1, R.steelBlue[0]); px.rect(l + 2.5, 1, 2.5, deep + 1, R.steelBlue[1]);
  // Đầu trụ giữa quãng và trụ góc.
  px.box(l, Math.round(deep / 2) - 3, 6, 5, (x) => (x - l < 3 ? R.wallCream[0] : R.wallCream[1]) as Hex, INK);
  px.box(l, deep, 6, tall, (x) => (x - l < 2 ? R.wallCream[0] : x - l < 4 ? R.wallCream[1] : R.wallCream[3]) as Hex, INK);
  return soften(px, { round: false });
}

/** Bề ngang mỗi đoạn mái lặp lại. */
export const ROOF_TILE = 320;
export const ROOF_ART_H = 200;
/** Dòng của mép trên gờ mái trong mọi hình mái. */
const RY = 164;
function terrace(px: Px, x0: number, x1: number): void {
  const back = RY - 58;
  px.rect(x0, back, x1 - x0, 58, (x, y) => ditherRamp([R.floorGrey[0], R.floorGrey[1], R.floorGrey[2]], 0.65 - (y - back) / 100 + smoothNoise((x % ROOF_TILE) / 32, y / 12, 3) * 0.25, x, y));
  px.rect(x0, back, x1 - x0, 14, R.wallCream[1]); px.rect(x0, back, x1 - x0, 1, INK); px.rect(x0, back + 14, x1 - x0, 1, INK_SOFT);
  for (const d of [28, 44]) for (let x = x0; x < x1; x++) px.tint(x, back + d, R.floorGrey[4], 0.4);
  for (let i = Math.floor(x0 / 32); i * 32 < x1; i++) for (let y = back + 15; y < RY; y++) px.tint(i * 32 + Math.round((y - back) * 0.2), y, R.floorGrey[4], 0.35);
}
const parapet = (px: Px, x0: number, x1: number) => {
  px.rect(x0, RY, x1 - x0, 30, (x, y) => (y < RY + 4 ? R.green[0] : ditherRamp([R.green[1], R.green[2], R.green[3]], (y - RY) / 34 + (smoothNoise((x % ROOF_TILE) / 16, y / 6, 7) > 0.66 ? 0.35 : 0), x, y)));
  px.rect(x0, RY, x1 - x0, 1, INK); px.rect(x0, RY + 29, x1 - x0, 1, INK);
};
/** Đoạn mái lặp: sân thượng, lan can sau; từ Cấp 8 có thêm pin mặt trời. */
export function paintRoofTile(solar: boolean): Px {
  const px = finePx(ROOF_TILE, ROOF_ART_H);
  railing(px, 0, RY - 76, ROOF_TILE, 20, 10);
  terrace(px, 0, ROOF_TILE);
  if (solar) for (let i = 0; i < 4; i++) {
    const x = 40 + i * 52; px.line(x + 40, RY - 58, x + 44, RY - 14, INK, 2);
    px.poly([[x, RY - 62], [x + 34, RY - 62], [x + 50, RY - 14], [x + 14, RY - 14]], (a, b) => ((b - RY) % 12 === 0 || (a - Math.round((b - RY + 62) * 0.3) - x) % 11 === 0 ? 0x9ccbee : ditherRamp([0x4f76a6, 0x2e4a72, 0x243a5a], (a - x + b - RY + 62) / 100, a, b)), INK);
  } else { plant(px, 70, RY - 22, 1, R.brick, 4); plant(px, 236, RY - 24, 0.85, R.steelBlue, 6); }
  parapet(px, 0, ROOF_TILE);
  return soften(px, { round: false });
}
/** Đầu mái phía sân: tum cầu thang, bồn nước, chậu cây và ghế. Gốc đặt ở mép trái hành lang trừ 16. */
export const ROOF_HEAD = 640;
export function paintRoofHead(): Px {
  const px = finePx(ROOF_HEAD + 16, ROOF_ART_H), ry = RY;
  px.ox = 16;
  const back = ry - 58;
  railing(px, 150, back - 18, ROOF_HEAD - 150, 20, 10);
  terrace(px, 134, ROOF_HEAD);
  px.poly([[140, back], [160, back], [160, ry], [-4, ry]], (x, y) => ditherRamp([R.floorGrey[0], R.floorGrey[1], R.floorGrey[2]], 0.65 - (y - back) / 100, x, y));
  px.box(6, ry - 108, 128, 108, (x, y) => ditherRamp([R.wallCream[0], R.wallCream[1], R.wallCream[2]], 0.2 + smoothNoise(x / 14, y / 14, 6) * 0.55, x, y), INK);
  px.poly([[133, ry - 108], [152, ry - 122], [152, ry - 18], [133, ry]], R.wallCream[3], INK);
  px.poly([[-2, ry - 122], [136, ry - 122], [160, ry - 140], [28, ry - 140]], R.stone[1], INK);
  px.box(-2, ry - 122, 139, 16, (_, y) => (y < ry - 118 ? R.green[0] : R.green[1]), INK); px.poly([[136, ry - 122], [160, ry - 140], [160, ry - 124], [136, ry - 106]], R.green[3], INK);
  px.box(88, ry - 76, 32, 74, R.steelBlue[4], INK); px.box(91, ry - 73, 26, 68, R.steelBlue[3], R.steelBlue[4]); px.rect(111, ry - 40, 3, 5, 0xf9c846); px.box(84, ry - 82, 40, 6, R.green[1], INK);
  px.box(66, ry - 58, 14, 10, R.green[2], INK_SOFT);
  const tx = 196; shadow(px, tx, ry - 24, 26, 6);
  px.line(tx - 16, ry - 38, tx - 20, ry - 22, INK, 3); px.line(tx + 16, ry - 38, tx + 20, ry - 22, INK, 3); px.line(tx, ry - 38, tx, ry - 22, INK, 2);
  px.box(tx - 21, ry - 94, 43, 58, (x, y) => ditherRamp([0xf3f7f8, R.metal[0], R.metal[1], R.metal[2], R.metal[3]], Math.abs((x - tx + 8) / 32) + ((y - ry) % 12 === 0 ? 0.3 : 0), x, y), INK);
  px.ellipse(tx, ry - 95, 21, 6, R.metal[0], INK); px.box(tx - 5, ry - 103, 11, 5, R.metal[1], INK); px.path([[tx - 20, ry - 90], [tx - 30, ry - 90], [tx - 30, ry - 20]], R.metal[2], 2);
  for (const [i, dx] of [246, 278, 310, 340].entries()) plant(px, dx, ry - 24, [0.8, 1.15, 1.2, 0.8][i], [R.steelBlue, R.brick, R.brick, R.steelBlue][i], i + 2);
  px.box(480, ry - 40, 92, 10, R.wood[1], INK); px.rect(484, ry - 30, 5, 9, R.wood[3]); px.rect(562, ry - 30, 5, 9, R.wood[3]);
  parapet(px, -16, ROOF_HEAD); px.rect(-16, RY, 1, 30, INK);
  return soften(px, { round: false });
}
/** Lan can trước của sân thượng, vẽ đè lên người đứng trên mái. */
export function paintRoofRail(): Px {
  const px = finePx(ROOF_TILE, 24);
  railing(px, 0, 1, ROOF_TILE, 22, 10);
  return soften(px, { round: false });
}
export const ROOF_BASE = RY;

export function paintVacantLot(w: number): Px {
  const px = finePx(w, 80);
  shadow(px, w / 2, 66, w / 2 - 10, 8, 0.12);
  for (let x = 6; x < w - 6; x += 24) { px.box(x, 40, 4, 34, R.wood[1], INK); px.dot(x + 1, 39, R.wood[0]); }
  px.rect(6, 48, w - 14, 3, R.wood[0]); px.rect(6, 51, w - 14, 1, INK); px.rect(6, 62, w - 14, 3, R.wood[1]); px.rect(6, 65, w - 14, 1, INK);
  px.box(w / 2 - 2, 36, 5, 42, R.wood[2], INK); px.box(w / 2 - 44, 6, 89, 32, 0xfff6e0, INK); px.path([[w / 2 - 42, 8], [w / 2 + 42, 8], [w / 2 + 42, 35], [w / 2 - 42, 35]], 0xdc4a3a, 1, true);
  return soften(px);
}
