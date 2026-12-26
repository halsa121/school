import { EDGE, ROOM_H, SLAB, STAIR_FLIGHT, WALKWAY, WORLD } from '../engine/worldLayout';
import * as F from './furniture';
import { block, bush, plant, shadow } from './furniture';
import { INK, INK_SOFT, R } from './ramps';
import { crisp } from './crisp';
import { Px, clump, finePx, foliage, hash2, mixHex, roundCorners, smoothNoise, type Hex, type Pt, type Ramp } from './px';

const G = WORLD.groundY;
const YT = WORLD.yardTop;

/** Thanh tròn cạnh có vệt sáng: dùng cho song sắt, tay vịn, cột. */
const rod = (p: Px, x: number, y: number, w: number, h: number, ramp: Ramp): void => p.slab(x, y, w, h, Math.min(w, h) / 2, (i, j) => ((w < h ? i < x + w * 0.4 : j < y + h * 0.4) ? mixHex(ramp[0] as Hex, 0xffffff, 0.35) : (ramp[1] as Hex)), undefined, 1, true);
const pale = (c: Hex, t: number): Hex => mixHex(c, 0xffffff, t);
/** Mảng tường quét vôi bo góc: sáng bên trái, dịu dần sang phải. */
const plasterFill = (x: number, w: number) => (i: number): Hex => { const u = (i - x) / w; return u < 0.16 ? 0xfffaea : u < 0.62 ? R.wallCream[0] : u < 0.86 ? R.wallCream[1] : R.wallCream[2]; };
const plaster = (px: Px, x: number, y: number, w: number, h: number, r = 2): void => px.part(INK, (p) => p.slab(x + 1, y + 1, w - 2, h - 2, r, plasterFill(x, w), undefined, 1, true));

function railing(px: Px, x: number, y: number, w: number, h: number, step = 8): void {
  px.part(R.steelBlue[2], (p) => { for (let i = 0; i < w; i += step) rod(p, x + i + 1, y + 1, 1.8, h - 3, R.steelBlue); rod(p, x - 4, y + h - 4, w + 8, 2, R.steelBlue); });
  px.part(INK_SOFT, (p) => rod(p, x - 4, y, w + 8, 3.4, R.steelBlue));
}

/** Vế thang: mỗi bậc có mặt bậc sáng bo đầu, thân bậc dịu dần. */
function stairs(px: Px, x: number, base: number, w: number, h: number, dir: 1 | -1, steps: number): void {
  px.part(INK_SOFT, (p) => {
    for (let i = 0; i < steps; i++) {
      const y0 = base - (h * i) / steps, y1 = base - (h * (i + 1)) / steps, sx = x + (dir === 1 ? (w * i) / steps * 0.55 : 0), ww = w - (w * i) / steps * 0.55;
      p.slab(sx, y1, ww, y0 - y1 + 1, 1.2, (_, j) => (j < y1 + 1.8 ? 0xf6efe0 : j < y1 + 2.4 ? 0xcdbfae : mixHex(0xe2d6c6, 0xcfc1b0, (j - y1) / 7)), undefined, 1, true);
    }
  });
}

/** Thành cầu thang đứng ngay trên đầu các bậc: dầm nghiêng ôm sát mép bậc, song cắm vào dầm, tay vịn chạy song song, hai đầu có trụ. */
function banister(px: Px, x: number, base: number, w: number, h: number, steps: number): void {
  const tall = 25, rise = h / steps, run = (w / steps) * 0.55, foot = (i: number): Pt => [x + run * i, base - rise * i], [topX, topY] = foot(steps);
  px.part(INK_SOFT, (p) => { for (let i = 1; i < steps; i += 1.5) { const [a, b] = foot(i); rod(p, a - 2.6, b - tall + 1, 1.6, tall + 1, R.steelBlue); } });
  px.part(INK, (p) => p.poly(roundCorners([[x - 4, base], [x + 1, base], [topX + 1, topY], [topX - 4, topY]], 1.5), (i, j) => (((i - x) / (topX - x)) * (topY - base) + base > j + 1 ? 0xf3eadb : 0xd9ccbb)));
  px.part(INK, (p) => { p.curve([[x - 1.5, base - tall], [topX - 1.5, topY - tall]], R.wood[1], 3.6); p.curve([[x - 2, base - tall - 0.6], [topX - 2, topY - tall - 0.6]], pale(R.wood[0], 0.25), 1); });
  const post = (X: number, Y: number, W: number, H: number) => { plaster(px, X, Y, W, H, 1.8); px.part(INK, (p) => p.slab(X - 0.5, Y - 2.5, W + 1, 4, 2, 0xfffaea)); };
  post(topX - 5, topY - tall - 2, 7, tall + 4); post(x - 6, base - tall - 3, 9, tall + 6);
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

/** Ngói vảy cá trên mũ trụ. */
const tileCap = (px: Px, x: number, y: number, w: number, peak: number, trim: Ramp = R.roofTile): void => {
  px.part(INK, (p) => p.polyFine(roundCorners([[x - 3.5, y], [x + w / 2 - 2, y - peak], [x + w / 2 + 2, y - peak], [x + w + 3.5, y]], 1.8), (i, j) => { const row = Math.floor((j - y + peak) / 3.4), u = ((((i - x) + row * 2.2) % 4.4) + 4.4) % 4.4 - 2.2, v = j - y + peak - row * 3.4; return v > 1.7 + Math.sqrt(Math.max(0, 4.84 - u * u)) * 0.6 ? (trim[2] as Hex) : i < x + w * 0.42 ? pale(trim[0] as Hex, 0.15) : (trim[0] as Hex); }));
  px.part(INK, (p) => p.ellipse(x + w / 2 - 0.5, y - peak - 0.6, 1.7, 1.7, R.gold[1]));
};
/** Trụ rào nhỏ: thân vôi có ô lõm hình vòm, đế đá, mũ ngói. */
const smallPost = (px: Px, x: number, top: number, w: number, base: number, trim: Ramp = R.roofTile): void => {
  plaster(px, x, top, w, base - top);
  px.slab(x + 3.5, top + 6, w - 7, 18, (w - 7) / 2, R.wallCream[1], R.wallCream[2], 0.5);
  px.part(INK, (p) => p.slab(x - 1, base - 11, w + 2, 11, 2.4, (_, j) => (j < base - 9 ? 0xf3efe6 : R.stone[0]), undefined, 1, true));
  px.part(INK, (p) => p.slab(x - 1.5, top - 3, w + 3, 4.5, 2, 0xfffaea)); tileCap(px, x, top - 3, w, 6.5, trim);
};
/** Nhịp rào sắt: song tròn đầu mạ vàng, giữa các song có vòng tròn, hai thanh ngang. */
const ironSpan = (px: Px, x0: number, x1: number, top: number, sill: number, step: number, iron: Ramp = R.steelBlue): void => {
  px.part(INK_SOFT, (p) => {
    for (let x = x0; x < x1; x += step) { rod(p, x, top + 3, 1.6, sill - top, iron); p.ellipse(x + 0.3, top + 1.6, 1.4, 2, R.gold[1]); }
    for (let x = x0 + step / 2; x < x1 - step / 2; x += step) p.ring(x + 0.8, (top + sill) / 2 + 2, step / 2 - 1.6, step / 2 - 1.2, 0.8, R.gold[1]);
    for (const y of [top + 8, sill - 5]) rod(p, x0 - 4, y, x1 - x0 + 8, 1.6, iron);
  });
};
/** Tường thấp dưới rào: vôi kem, mũ ngói bo tròn, hàng ô lõm. */
const lowWall = (px: Px, x0: number, x1: number, y: number, base: number, step: number, trim: Ramp = R.roofTile): void => {
  px.slab(x0, y, x1 - x0, base - y, 0, (_, j) => (j < y + 5 ? R.wallCream[1] : j > base - 3 ? R.wallCream[2] : R.wallCream[0]), undefined, 1, true);
  for (let x = Math.ceil(x0 / step) * step + 4; x + step - 8 < x1; x += step) px.slab(x, y + 6, step - 8, base - y - 10, 2.6, 0xfffaea, R.wallCream[2], 0.5);
  px.rect(x0, base - 0.5, x1 - x0, 0.5, INK_SOFT);
  px.part(INK, (p) => p.slab(x0 - 3, y - 2, x1 - x0 + 6, 4.5, 2, (_, j) => (j < y - 0.6 ? pale(trim[0] as Hex, 0.3) : (trim[0] as Hex)), undefined, 1, true));
};

/** Hàng rào cuối sân: chân tường quét vôi, song sắt, trụ mũ ngói, hoa giấy và bồn hoa dưới chân. */
function yardFence(px: Px): void {
  const base = YT + 8, top = base - 50, sill = base - 16;
  ironSpan(px, 3, YARD_END, top, sill, 9);
  lowWall(px, -6, YARD_END, sill, base + 1, 26);
  for (let x = 58; x < YARD_END; x += 78) smallPost(px, x, top, 12, base);
  // Hoa giấy vắt qua rào, xen vài khoảng trống để thấy song sắt.
  for (const [x, seed] of [[26, 13], [172, 29], [330, 17], [502, 41], [664, 23], [812, 37]] as const) clump(px, [[x, top + 12, 26, 10], [x + 14, top + 22, 18, 9], [x - 14, top + 20, 14, 7]], R.leaf, seed, { accent: BLOSSOM, accentRate: 0.6 });
  // Bồn hoa chạy dọc chân rào.
  clump(px, Array.from({ length: 30 }, (_, i) => [i * 30 + 8, base - 1, 18, 6 + hash2(i, 3) * 2.5] as const), R.leaf, 53, { accent: [0xfff6de, 0xf9b6c4, 0xfbd98a], accentRate: 0.35 });
  px.slab(-6, base + 4, YARD_END + 6, 7, 0, F.brickwork(-6, base + 4, 13, 7, 0xf3dcc6, (c, r0) => mixHex(R.brick[0], 0xe9a883, hash2(c, r0, 7) * 0.8)), undefined, 1, true); px.rect(-6, base + 3.5, YARD_END + 6, 0.5, R.brick[3]);
  px.tintRect(0, base + 11, YARD_END, 3, 0x5a4a5e, 0.16);
}

/** Nền sân lát gạch bo góc theo phối cảnh, vài viên có hoa văn, cỏ non mọc kẽ và lá rụng. */
function paving(px: Px): void {
  const right = WORLD.corridorX + 4, top = YT + 10, rows: number[] = [0];
  for (let y = 7, step = 9; y < G - top; y += step, step += 1.6) rows.push(Math.round(y));
  rows.push(G - top + 8);
  const slant = -120 / (G - top);
  F.paving(px, 0, top, right, G - top, rows, 34, slant, R.pave, 40);
  // Thỉnh thoảng một viên gạch bông hoa.
  for (let row = 2; row < rows.length - 2; row++) for (let col = 0; col < 32; col++) if (hash2(col, row, 23) > 0.93) {
    const y0 = top + (rows[row] as number), high = (rows[row + 1] as number) - (rows[row] as number), cy = y0 + high / 2, cx = (col + 0.5) * 34 + (cy - top) * slant;
    if (cx > right - 20 || cx < -20) continue;
    for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3; px.ellipse(cx + Math.cos(a) * 6, cy + Math.sin(a) * high * 0.2, 3, Math.max(1, high * 0.11), 0xf0c993); } px.ellipse(cx, cy, 2.6, Math.max(1, high * 0.1), 0xfff3d2);
  }
  for (let i = 0; i < 60; i++) {
    const row = 1 + Math.floor(hash2(i, 41) * (rows.length - 2)), y = top + (rows[row] as number), x = hash2(i, 42) * right;
    if (smoothNoise(x / 60, y / 30, 9) < 0.5) continue;
    for (let k = -1; k <= 1; k++) px.curve([[x, y + 0.5], [x + k * 1.4, y - 2 - (k === 0 ? 1 : 0)]], R.leaf[k === 0 ? 0 : 1], 0.5);
  }
  for (let i = 0; i < 46; i++) { const x = hash2(i, 43) * right, y = top + 6 + hash2(i, 44) * (G - top - 12), c = [0xf9a86a, 0xf4c25e, 0xe98a62][i % 3] as Hex; px.ellipse(x, y, 1.4, 0.8, c); px.speck(x + 1.5, y - 0.5, mixHex(c, INK, 0.3)); }
  for (const [a, b] of [[30, 90], [330, 360], [610, 680]] as const) px.tintPoly([[a, top], [b, top], [b - 130, G], [a - 150, G]], 0xfffbe0, 0.14);
}

/** Sân cầu lông / bóng rổ, đẹp dần theo bậc của Sân thể dục. Bậc 0 = sân đất kẻ vạch tạm. */
export function paintCourt(grade: number): Px {
  const level = grade === 0 ? 0 : grade < 4 ? 1 : grade < 7 ? 2 : 3;
  const px = finePx(262, 92);
  const q: Pt[] = [[40, 4], [256, 4], [222, 88], [4, 88]];
  if (level === 0) {
    const chalk = (a: Pt, b: Pt, n: number) => { for (let i = 0; i < n; i++) { const at = (t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; px.curve([at((i + 0.12) / n), at((i + 0.68) / n)], 0xfffaf0, 1); } };
    chalk([40, 4], [256, 4], 16); chalk([4, 88], [222, 88], 16); chalk([40, 4], [4, 88], 7); chalk([256, 4], [222, 88], 7);
    return px;
  }
  const ramp = level === 1 ? R.clay : level === 2 ? R.green : R.blue;
  px.part(mixHex(ramp[3] as Hex, INK, 0.2), (p) => p.poly(roundCorners(q, 4), (x, y) => F.wash([pale(ramp[0] as Hex, 0.18), ramp[0], ramp[1]] as Hex[], 0.2 + (y / 92) * 0.45, x, y)));
  const L = 0xfff6e6;
  px.path([[48, 9], [246, 9], [215, 83], [15, 83]], L, 1, true);
  px.line(41, 22, 240, 22, L); px.line(24, 69, 221, 69, L);
  px.line(100, 9, 69, 83, L); px.line(196, 9, 163, 83, L); px.line(148, 9, 116, 83, L);
  if (level === 3) px.curve(Array.from({ length: 16 }, (_, i): Pt => { const a = (i * Math.PI) / 8; return [132 + Math.cos(a) * 20 - Math.sin(a) * 5, 46 + Math.sin(a) * 13]; }), L, 1, true);
  // Mỗi bậc sắm thêm một món quanh sân.
  if (grade >= 2) { px.path(roundCorners([[44, 6], [251, 6], [219, 86], [9, 86]], 3), 0xfbd98a, 1, true); }
  if (grade >= 3) for (const x of [26, 58]) px.part(INK, (p) => { for (const d of [2, 20]) p.slab(x + d, 16, 2.4, 6, 1.2, R.wood[2]); p.slab(x, 13, 24, 4, 1.9, (_, j) => (j < 14.4 ? pale(R.wood[0], 0.25) : R.wood[1]), undefined, 1, true); });
  if (grade >= 5) { for (const [i, x] of [232, 244, 238].entries()) F.ball(px, x, i === 2 ? 57 : 60, 3.6, [0xf5907a, 0xfbd266, 0xffffff][i] as Hex); px.part(INK, (p) => p.slab(227, 61, 22, 10, 3, R.steelBlue[0])); }
  if (grade >= 6) for (const x of [36, 246]) px.part(INK, (p) => { rod(p, x, 2, 2, 20, R.steelBlue); p.slab(x - 4, 1, 10, 4, 1.8, 0xfff3c0); });
  if (grade >= 8) { px.part(INK, (p) => p.slab(120, 1, 44, 13, 3.4, R.plastic[0])); px.slab(123.5, 4, 14, 6.5, 1.8, 0xf08a74); px.slab(146.5, 4, 14, 6.5, 1.8, 0x8fc4ea); for (const y of [5, 8]) px.slab(141, y, 1.6, 1.6, 0.8, 0xfbd98a); }
  if (grade >= 9) px.path(roundCorners(q, 4), 0xffffff, 1.5, true);
  if (grade >= 10) px.path(roundCorners([[42, 5], [254, 5], [221, 87], [7, 87]], 4), 0xf9c846, 1, true);
  return crisp(px);
}

export function paintNet(level: number): Px {
  const px = finePx(60, 92);
  px.polyFine([[8, 58], [50, 5.5], [50, 28], [8, 80]], (x, y) => { const v = y - 58 + (x - 8) * 1.25, a = (((x + v) % 4) + 4) % 4, b = (((x - v) % 4) + 4) % 4; return a < 0.7 || b < 0.7 ? 0xf3f6f7 : null; });
  px.curve([[8, 58.5], [50, 6]], 0xffffff, 2); px.part(INK, (p) => { rod(p, 6, 54, 4, 36, R.steelBlue); rod(p, 49, 2, 4, 36, R.steelBlue); });
  if (level >= 4) for (const [x, y] of [[8, 53], [51, 2.5]] as const) px.part(INK, (p) => p.ellipse(x - 0.5, y, 2, 2, 0xee6b5b));
  return crisp(px);
}

export { paintBanyan, paintPhuong, paintStreetTree } from './trees';

export function paintPlanter(kind: 'square' | 'round', bloom = false): Px {
  const px = finePx(132, 56);
  if (kind === 'square') {
    shadow(px, 66, 34, 62, 16);
    px.part(INK, (p) => p.poly(roundCorners([[12, 30], [98, 30], [120, 6], [36, 6]], 4), (_, j) => (j > 26 ? R.stone[1] : 0xf3efe6)));
    px.part(R.leaf[3], (p) => p.poly(roundCorners([[18, 23], [94, 23], [112, 9], [40, 9]], 4), R.leaf[1]));
    for (let i = 0; i < 26; i++) { const v = hash2(i, 2), x = 26 + v * 0 + hash2(i, 1) * 72 + (1 - v) * 8, y = 11 + v * 10; if (i % 4 === 0) { px.ellipse(x, y, 1.6, 1.3, [0xfff6de, 0xf9b6c4, 0xfbd98a][i % 3] as Hex); px.speck(x, y, 0xf6b93b); } else for (let k = -1; k <= 1; k++) px.curve([[x, y], [x + k * 1.6, y - 2.6]], R.leaf[0], 0.5); }
    px.part(INK, (p) => { p.poly(roundCorners([[96, 25], [120, 6], [120, 19], [96, 38]], 1.5), R.stone[2]); p.slab(12, 24, 86, 14, 3, (_, j) => (j < 27 ? 0xfbf8f0 : R.stone[0]), undefined, 1, true); });
    for (let x = 30; x < 92; x += 21) px.slab(x, 29, 0.5, 7, 0.2, R.stone[2]);
    // Mùa hoa thì cánh phượng rụng quanh bồn.
    if (bloom) for (let i = 0; i < 46; i++) { const x = hash2(i, 7) * 130, y = 26 + hash2(i, 8) * 28; if (x < 10 || x > 104 || y > 40) px.ellipse(x, y, 1.3, 0.8, [0xff9a6a, 0xf4785a, 0xffb27a][i % 3] as Hex); }
  } else {
    clump(px, [[40, 20, 28, 10], [66, 24, 34, 11], [92, 20, 28, 10], [66, 16, 34, 9]], R.leaf, 9, { accent: [0xfff6de, 0xf9b6c4, 0xfbd98a], accentRate: 0.3 });
    for (const [x, y] of [[4, 26], [49, 34], [94, 26]] as const) { shadow(px, x + 17, y + 19, 20, 3); px.part(INK, (p) => { for (const d of [3, 27]) p.slab(x + d, y + 6, 5, 13, 2, R.stone[1]); p.slab(x + 1, y - 9, 32, 8, 3, (_, j) => (j < y - 7 ? 0xfbf8f0 : R.stone[0]), undefined, 1, true); }); px.part(INK, (p) => p.slab(x - 1, y + 2, 37, 6, 2.8, (_, j) => (j < y + 4 ? 0xfffdf6 : R.stone[0]), undefined, 1, true)); }
  }
  return crisp(px);
}

export function paintFlagPole(): Px {
  const px = finePx(108, 290);
  shadow(px, 54, 276, 52, 10);
  for (const [x, y, w, h, d] of [[4, 286, 84, 10, 12], [18, 266, 58, 9, 9], [28, 250, 36, 9, 7]] as const) block(px, x, y, w, h, d, R.stone, 12);
  px.part(INK, (p) => { p.slab(50, 6, 5, 194, 2, (x) => (x < 52 ? 0xffffff : x < 53.6 ? 0xdfe6ea : R.metal[1]), undefined, 1, true); p.ellipse(52, 5, 3, 3, 0xfbd266); });
  px.part(INK, (p) => { p.slab(46, 196, 13, 47, 3, (x) => (x < 49 ? 0xfbf8f0 : x > 55 ? R.stone[1] : R.stone[0]), undefined, 1, true); p.slab(44, 193, 17, 5, 2.4, 0xfbf8f0); }); F.star(px, 52.5, 218, 4.6, R.gold[1]);
  return crisp(px);
}

export function paintFlag(frame: number): Px {
  const px = finePx(66, 50);
  const wave = (x: number) => Math.sin(x / 9 - (frame / 8) * Math.PI * 2) * (x / 26);
  px.part(0x6b1f22, (p) => {
    for (let x = 1; x < 60; x += 0.5) for (let y = 4; y < 42; y += 0.5) { const s = Math.cos(x / 9 - (frame / 8) * Math.PI * 2 + y / 60); p.speck(x, y + wave(x) + x * 0.08, s > 0.6 ? 0xf47a62 : s < -0.65 ? 0xcf3f32 : 0xe2523f); }
    p.poly(F.starPts(30, 25 + wave(30), 11), 0xfbcf4f);
  });
  return crisp(px);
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
/** Hàng rào chạy từ đầu sân tới mép hành lang Tầng 1; trụ cuối cũng là trụ đầu của lan can hành lang. */
export const FENCE_END = WORLD.corridorX - 20;
const GATE_W = FENCE_END + 24, FENCE_POSTS = [50, 480, 540, 600, 660, 720, 780, FENCE_END];
export function paintGate(golden: boolean): Px {
  const px = finePx(GATE_W, 156);
  const base = 149, mid = 245, iron: Ramp = golden ? R.gold : R.steelBlue, trim: Ramp = golden ? R.gold : R.roofTile;
  const foot = (x: number, w: number, h: number) => { px.part(INK, (p) => p.slab(x - 1.5, base - h, w + 3, h, 3, F.brickwork(x - 1.5, base - h + 2.5, 11, 7, 0xf6f1e6, (c, k) => mixHex(R.stone[0], R.stone[1], hash2(c, k, 3) * 0.7)), undefined, 1, true)); px.slab(x - 0.5, base - h + 0.8, w + 1, 1.8, 0.9, 0xfffaf0); };

  // Hàng rào hai bên: tường thấp mũ ngói, song sắt có vòng tròn mạ vàng, trụ nhỏ chia nhịp.
  const fence = (x0: number, x1: number) => { ironSpan(px, x0 + 5, x1 - 2, 95, 128, 9, iron); lowWall(px, x0, x1, 128, base + 1, 30, trim); };
  fence(0, 118); fence(418, FENCE_END + 1);
  for (const x of FENCE_POSTS) smallPost(px, x, 95, 12, base, trim);

  px.slab(152, base - 1, 186, 1.8, 0.9, R.stone[2]); px.slab(152, base - 1, 186, 0.6, 0.3, 0xfbf8f0);

  // Cổng phụ cho người đi bộ: vòm sắt, mái ngói nhỏ, cánh khép hờ.
  px.part(INK, (p) => { for (let i = 0; i < 4; i++) { const x = 392 + i * 3.4; rod(p, x, 106 - i * 0.6, 1.4, base - 108 - i * 1.4, iron); } p.curve([[392, 117], [403, 114]], iron[0] as Hex, 1.4); p.curve([[392, 136], [403, 132]], iron[0] as Hex, 1.4); rod(p, 371, 100, 34, 3.4, iron); });
  plaster(px, 404, 90, 14, base - 90); foot(404, 14, 16); px.part(INK, (p) => p.slab(402.5, 87, 17, 4.5, 2, 0xfffaea)); tileCap(px, 404, 87, 14, 7, trim);
  px.part(INK, (p) => p.polyFine(roundCorners([[367, 100], [373, 88], [401, 88], [407, 100]], 2.2), (i, j) => { const row = Math.floor((j - 88) / 4), u = ((((i - 367) + row * 2.5) % 5) + 5) % 5 - 2.5, v = j - 88 - row * 4; return v > 2 + Math.sqrt(Math.max(0, 6.25 - u * u)) * 0.6 ? (trim[2] as Hex) : (trim[0] as Hex); }));
  px.part(INK, (p) => p.slab(371, 86, 32, 3, 1.5, trim[1] as Hex));

  // Dầm ngang: thân quét vôi, gờ trên uốn lượn dâng cao ở giữa, viền ngói chạy liền một nét.
  const crest = (x: number) => { const d = Math.abs(x - mid); return d < 26 ? 40 - Math.sqrt(26 * 26 - d * d) * 1.02 : d < 46 ? 40 - ((46 - d) / 20) ** 2 * 5 : 40; };
  const edge = Array.from({ length: 122 }, (_, i): Pt => [124 + i * 2, crest(124 + i * 2)]);
  px.part(INK, (p) => { p.polyFine([...edge, [366, 69], [124, 69]], (_, y) => (y > 64 ? R.wallCream[1] : y < 44 ? 0xfffaea : R.wallCream[0])); p.curve(edge, trim[0] as Hex, 3); p.slab(122, 65.5, 246, 3.6, 1.7, trim[0] as Hex); });
  px.curve(edge.map(([x, y]): Pt => [x, y - 0.8]), pale(trim[0] as Hex, 0.4), 0.8);
  for (const d of [-1, 1]) px.part(INK, (p) => p.polyFine(Array.from({ length: 10 }, (_, i): Pt => { if (i === 9) return [mid + d * 91, 69]; const a = (i / 8) * (Math.PI / 2); return [mid + d * (79 + Math.sin(a) * 12), 81 - Math.cos(a) * 12]; }), () => R.wallCream[1]));
  const board: Ramp = golden ? [0xfff0b8, 0xfbdd85, 0xf3c962] : [0x7fb0dc, 0x5f95c9, 0x4d82b8];
  px.part(INK, (p) => p.slab(153, 42.5, 185, 23, 5, R.gold[1])); px.slab(155, 44.5, 181, 19, 3.6, (x, y) => F.wash(board, 0.1 + ((y - 44) / 19) * 0.8, x, y), undefined, 1, true); px.slab(158, 45.4, 175, 1, 0.5, pale(board[0] as Hex, 0.4));

  // Trụ chính: chân ốp đá, thân có ba rãnh tròn đầu, mũ ngói vảy cá và đèn cầu.
  const pillar = (x: number) => {
    const w = 32, band = (p: Px, y: number, h: number) => p.slab(x - 1.5, y, w + 3, h, 2, (_, j) => (j < y + 1.4 ? 0xffffff : 0xfff3d8), undefined, 1, true);
    plaster(px, x, 30, w, base - 30, 2.4);
    for (let k = 0; k < 3; k++) px.slab(x + 5.5 + k * 8, 75, 5, 31, 2.5, (i) => (i < x + 7 + k * 8 ? pale(trim[1] as Hex, 0.1) : (trim[0] as Hex)), undefined, 1, true);
    px.part(INK, (p) => { band(p, 66, 5); band(p, 109, 4); });
    foot(x, w, 34);
    px.part(INK, (p) => p.slab(x + 8.5, 121, 15, 11, 3, R.gold[1])); F.star(px, x + 16, 126.8, 3.2, 0xfff6d0);
    px.tintEllipse(x + 15.5, 46, 13, 12, 0xfff2b8, 0.3); px.part(INK, (p) => { p.slab(x + 12, 52, 8, 3.4, 1.6, iron[1] as Hex); p.ellipse(x + 15.5, 46, 5, 5, (i, j) => (i + j < x + 59 ? 0xffffff : 0xfff3cf)); });
    px.part(INK, (p) => p.slab(x - 2.5, 26, w + 5, 5.5, 2.5, 0xfffaea)); tileCap(px, x, 26, w, 12, trim);
  };
  pillar(119); pillar(339);

  // Hoa giấy rủ trên rào, bụi to bụi nhỏ cho khỏi đều tăm tắp; bụi cuối ôm lấy trụ giáp hành lang.
  const bloom = { accent: BLOSSOM, accentRate: 0.6 };
  clump(px, [[20, 101, 22, 10], [90, 100, 20, 9], [8, 114, 12, 8], [100, 112, 9, 7]], R.leaf, 13, bloom);
  for (const [i, x] of [446, 514, 574, 636, 696, 757, 822].entries()) clump(px, [[x, 101, 20 - (i % 3) * 2, 9], [x + (i % 2 ? 10 : -8), 112, 10, 7]], R.leaf, 29 + i * 7, bloom);
  clump(px, [[FENCE_END - 4, 104, 9, 8], [FENCE_END + 2, 116, 7, 6]], R.leaf, 83, bloom);
  return crisp(px);
}

/** Cánh cổng trái tính từ bản lề; cánh phải là hình soi gương. `HINGE` là chỗ bản lề nằm trong tấm hình. */
export const GATE_LEAF = { hinge: 153, mirror: 337, inset: 3, steps: 8 } as const;
/** Một cánh cổng sắt ở nấc mở 0 (khép kín) – 8 (mở hết vào sân): càng mở càng ngắn lại và đầu xa càng cao lên theo phối cảnh. */
export function paintGateLeaf(golden: boolean, step: number): Px {
  const px = finePx(100, 156), iron: Ramp = golden ? R.gold : R.steelBlue, open = step / GATE_LEAF.steps, wide = 91 * Math.cos(open * 1.26);
  const at = (t: number) => ({ x: GATE_LEAF.inset + wide * t, low: 147 - t * 15 * open, top: 84 - t * 5 * open + Math.sin(t * Math.PI * 0.5) * -6 }), n = open > 0.7 ? 6 : 10, [p0, p1] = [at(0), at(1)];
  px.part(INK, (p) => {
    p.poly(roundCorners([[p0.x, p0.low - 18], [p1.x, p1.low - 16], [p1.x, p1.low], [p0.x, p0.low]], 1.4), mixHex(iron[1] as Hex, iron[2] as Hex, 0.4));
    for (let i = 0; i <= n; i++) { const { x, low, top } = at(i / n), thick = i % n === 0 ? 2.4 : 1.4; rod(p, x - thick / 2, top, thick, low - top, iron); p.ellipse(x - 0.4, top - 1, 1.2, 1.7, R.gold[1]); }
    for (const [h0, h1] of [[17, 15], [44, 40], [61, 56]] as const) p.curve([[p0.x, p0.low - h0], [p1.x, p1.low - h1]], iron[0] as Hex, 1.6);
    p.curve(Array.from({ length: 9 }, (_, i): Pt => { const a = at(i / 8); return [a.x, a.top + 5]; }), iron[0] as Hex, 1.6);
  });
  const c = at(0.5), round = Math.max(4.4, 7 * (1 - open));
  px.part(INK, (p) => p.ring(c.x + 0.4, c.low - 29, round, Math.max(5.6, round), 1.6, R.gold[1])); F.star(px, c.x + 0.4, c.low - 29, 2, R.gold[0]);
  return crisp(px);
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
  return crisp(px);
}

export function paintPlantBox(): Px {
  const px = finePx(60, 48);
  bush(px, 4, 24, 50, 20, 4, true);
  px.part(INK, (p) => { for (const x of [9, 45]) p.slab(x, 40, 5, 5, 1.8, R.steelBlue[2]); p.slab(4, 22, 50, 20, 4, (_, y) => (y < 25 ? pale(R.steelBlue[0], 0.3) : y > 38 ? R.steelBlue[1] : R.steelBlue[0]), undefined, 1, true); }); F.heart(px, 29, 33, 3.4, 0xffffff);
  return crisp(px);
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
    paving(px);
    yardFence(px);
  }
  // Bóng cây trên sân.
  // Tán đổ bóng thành một mảng liền, mép là nhiều cung tròn.
  if (from < CAMPUS) for (const [x, y, rx, ry] of [[250, 442, 118, 24], [624, 440, 100, 22]] as const) {
    const lobes = Array.from({ length: 9 }, (_, i) => { const a = (i * Math.PI * 2) / 9 + rx; return [x + Math.cos(a) * rx * 0.58, y + Math.sin(a) * ry * 0.56, 0.42 + hash2(i, rx, 4) * 0.08] as const; });
    for (let j = -ry - 2; j < ry + 2; j++) for (let i = Math.max(-rx - 4, from - x - 1); i < Math.min(rx + 4, to - x + 1); i++) if (Math.hypot(i / rx, j / ry) < 0.62 || lobes.some(([cx, cy, k]) => Math.hypot((x + i - cx) / (rx * k), (y + j - cy) / (ry * k)) < 1)) px.tint(x + i, y + j, 0x5a4a5e, 0.2);
  }
  // Vỉa hè lát gạch bo góc, bó vỉa tròn cạnh, mặt đường nhẵn.
  F.paving(px, from, G, wide, WORLD.roadY - G - 5, [0, 12, 25, 38, 51, 64], 26, -0.6, [R.pave[0], R.pave[1], R.pave[2], R.pave[3]], 11);
  px.rect(from, WORLD.roadY - 6, wide, 9, (_, y) => (y < WORLD.roadY - 4 ? 0xfbf8f0 : y < WORLD.roadY - 1 ? R.stone[0] : R.stone[1]) as Hex); for (let x = Math.floor(from / 40) * 40; x < to; x += 40) px.rect(x, WORLD.roadY - 4, 0.5, 6, R.stone[2]); px.rect(from, WORLD.roadY + 2, wide, 0.5, INK_SOFT);
  px.slab(from, WORLD.roadY + 3, wide, WORLD.roadBottom - WORLD.roadY - 3, 0, (x, y) => F.wash([mixHex(R.asphalt[0], R.asphalt[1], 0.4), R.asphalt[1], R.asphalt[2]], 0.25 + smoothNoise(x / 60, y / 14, 4) * 0.4, x, y), undefined, 1, true);
  for (let x = 20 + Math.floor((from - 60) / 58) * 58; x < to; x += 58) if (x + 34 < 340 || x > 566) px.poly(roundCorners([[x + 4, 789], [x + 34, 789], [x + 30, 792.5], [x, 792.5]], 1.6), 0xfff3d4);
  // Lề bên kia đường: bó vỉa, dải cỏ và hoa dại.
  px.rect(from, WORLD.roadBottom, wide, 5, (_, y) => (y < WORLD.roadBottom + 2 ? 0xfbf8f0 : R.stone[0]) as Hex);
  px.slab(from, WORLD.roadBottom + 5, wide, WORLD.height - WORLD.roadBottom - 5, 0, (x, y) => F.wash([R.leaf[0], R.leaf[1], mixHex(R.leaf[1], R.leaf[2], 0.7)], 0.25 + smoothNoise(x / 34, y / 10, 12) * 0.6, x, y), undefined, 1, true);
  for (let i = Math.floor(from / 11); i * 11 < to; i++) { const x = i * 11 + hash2(i, 5, 3) * 10, y = WORLD.roadBottom + 9 + hash2(i, 6, 3) * 22; if (i % 3) for (let k = -1; k <= 1; k++) px.curve([[x, y + 2], [x + k * 1.6, y - 1]], i % 2 ? pale(R.leaf[0], 0.25) : R.leaf[2], 0.5); else { const c = ([0xfffdf6, 0xf9b6c4, 0xfbd98a] as Hex[])[((i / 3) % 3 + 3) % 3 | 0] as Hex; px.slab(x - 1, y, 3, 1.2, 0.5, c); px.slab(x - 0.1, y - 0.9, 1.2, 3, 0.5, c); px.speck(x + 0.5, y + 0.5, 0xf6b93b); } }
  // Lối xe vào cổng và vạch sang đường.
  px.poly([[158, G - 22], [332, G - 22], [354, WORLD.roadY + 4], [136, WORLD.roadY + 4]], (x, y) => F.wash([mixHex(R.asphalt[0], 0xffffff, 0.15), R.asphalt[0], R.asphalt[1]], 0.3 + smoothNoise(x / 40, y / 12, 7) * 0.4, x, y));
  for (let i = 0; i < 9; i++) px.poly(roundCorners([[360 + i * 22, WORLD.roadY + 10], [374 + i * 22, WORLD.roadY + 10], [362 + i * 22, WORLD.roadBottom - 6], [346 + i * 22, WORLD.roadBottom - 6]], 2.4), 0xfbf6e8);
  for (let x = 900; x < to; x += 780) { if (!seen(x, 34)) continue; px.part(INK_SOFT, (p) => p.slab(x, WORLD.roadY + 8, 34, 8, 3, 0x7d8790)); for (let i = 0; i < 7; i++) px.slab(x + 3 + i * 4.2, WORLD.roadY + 9.8, 2, 4.4, 1, 0x545c66); }
  return crisp(px, { calm: 0.1 });
}

const CX = WORLD.corridorX;
/** Mặt gờ mái cao 30 điểm, ngay trên phòng của tầng cao nhất. */
export const PARAPET = 34;

function corridor(px: Px, seed: number): void {
  const y = 0, w = WORLD.corridorW, x = 0;
  px.slab(x, y, w, ROOM_H, 0, (i, j) => F.wash([pale(R.wallCream[0], 0.15), R.wallCream[0], R.wallCream[1]], Math.max(0, 0.7 - j / 60) * 0.7 + (i / w) * 0.25, i, j), undefined, 1, true);
  // Khoảng mở nhìn ra sân, khung bo góc có bậu cửa.
  px.part(INK, (p) => p.slab(x + 12, y + 24, 36, 92, 4, 0xfffaea)); px.slab(x + 15, y + 27, 30, 86, 2.4, (i, j) => F.outdoors(i - x - 15, j - y - 27, 30, 86, 'tree'), undefined, 1, true); px.part(INK, (p) => p.slab(x + 10, y + 113, 40, 5, 2.4, 0xfffdf6));
  px.part(INK, (p) => p.slab(x + 47, y - 3, 11, 132, 2, (i) => (i < x + 50 ? 0xfffdf6 : i < x + 55 ? R.wallCream[0] : R.wallCream[1]), undefined, 1, true));
  px.slab(x, y + 121, w, 5, 0, (_, j) => (j < y + 122 ? 0xfff3d8 : R.wallCream[2]), undefined, 1, true);
  F.paving(px, x, y + 126, w, ROOM_H - 126, [0, 12, 28, 47, 72], 28, 0.1, R.floorGrey, seed);
  for (const [deep, a] of [[2, 0.12], [5, 0.1]] as const) px.tintRect(x, y + 126, w, deep, 0x4a4456, a);
  // Gầm cầu thang phía trên và bậc thang.
  px.part(INK_SOFT, (p) => p.polyFine(roundCorners([[x + 60, y - 4], [x + 134, y - 4], [x + 120, y + 70], [x + 84, y + 70]], 4), (i, j) => F.wash([0xf3eadb, 0xe2d6c6, 0xcfc1b0], 0.1 + (j / 72) * 0.8, i, j)));
  const { foot, rise, steps } = STAIR_FLIGHT, base = y + ROOM_H - foot;
  stairs(px, x + 124, base, 66, rise, 1, steps);
  banister(px, x + 124, base, 66, rise, steps);
}

/** Một tầng hành lang cùng cầu thang; tầng trên có dầm xanh đỡ sàn, gian giữa nhà không có bậc thềm và gờ thò ra sân. Gốc hình lệch (16, 0) so với mép trái phòng hành lang. */
export function paintCorridor(seed: number, middle = false): Px {
  const w = WORLD.roomsX - CX - 9, px = finePx(w + 16, ROOM_H + 2);
  px.ox = 16;
  corridor(px, seed);
  if (middle) { px.slab(-9, -3, 9, ROOM_H + 5, 0, (x) => (x < -8 || x > -1 ? 0x5a7f66 : x < -6 ? pale(R.green[0], 0.3) : x > -3 ? R.green[1] : R.green[0]), undefined, 1, true); return crisp(px, { corner: false, calm: 0.08 }); }
  px.slab(-8, -3, 15, ROOM_H + 6, 0, (x) => (x < -7 || x > 6 ? 0x5a7f66 : x < -4 ? pale(R.green[0], 0.35) : x < 2 ? R.green[0] : R.green[1]), undefined, 1, true);
  return crisp(px, { corner: false, calm: 0.08 });
}
/** Bề ngang mỗi đoạn hành lang lặp lại. */
export const WALK_TILE = 240;
/** Mặt hành lang chạy dọc trước các phòng, nối liền các cầu thang; Tầng 1 đặt trên bệ đá sát vỉa hè. */
export function paintWalkway(ground: boolean): Px {
  const px = finePx(WALK_TILE, SLAB), deep = WALKWAY, W = WALK_TILE;
  // Mặt sàn gạch bo góc: sát phòng khuất sáng, càng ra ngoài càng sáng.
  F.paving(px, 0, 0, W, deep, [0, 10, 23, deep + 1], 24, 0.1, R.floorGrey, 3, 10);
  px.rect(0, 0, W, 0.5, INK_SOFT); for (const [d, a] of [[1.5, 0.2], [3, 0.14], [6, 0.08]] as const) px.tintRect(0, 0, W, d, 0x4a4456, a);
  if (ground) {
    // Bệ đá: gờ trên tròn cạnh, thân xếp đá bo góc.
    px.slab(0, deep, W, EDGE, 0, F.brickwork(0, deep + 2.5, 24, 6, 0xb5aea2, (c, k) => mixHex(R.stone[0], R.stone[1], hash2(((c % 10) + 10) % 10, k, 5))), undefined, 1, true); px.rect(0, deep, W, 3, (_, y) => (y < deep + 2 ? 0xfbf8f0 : R.stone[0])); px.rect(0, deep, W, 0.5, INK_SOFT); px.rect(0, SLAB - 0.5, W, 0.5, INK_SOFT);
    return crisp(px, { corner: false, calm: 0.08 });
  }
  // Gờ sàn sơn xanh cùng màu gờ mái, mép trên bắt sáng.
  px.slab(0, deep, W, EDGE, 0, (_, y) => (y < deep + 0.6 || y > SLAB - 0.6 ? 0x5a7f66 : y < deep + 2.4 ? pale(R.green[0], 0.45) : y < SLAB - 2.4 ? R.green[0] : R.green[1]), undefined, 1, true);
  return crisp(px, { corner: false, calm: 0.08 });
}
/** Lan can hành lang: trụ vuông cách đều, tay vịn dày, vẽ đè lên người đi phía sau. */
export const RAIL_H = 24;
export function paintHallRail(): Px {
  const px = finePx(WALK_TILE, RAIL_H), W = WALK_TILE;
  // Song tròn cách đều; trụ vôi bo góc; tay vịn hai lớp chạy suốt.
  px.part(R.steelBlue[2], (p) => {
    for (let k = 0; k < W; k += 60) for (let i = 1; i < 6; i++) rod(p, k + 3 + i * 10 - 1, 4, 2, RAIL_H - 5, R.steelBlue);
    rod(p, -4, RAIL_H - 4, W + 8, 2, R.steelBlue);
  });
  for (let x = 0; x <= W; x += 60) { px.part(INK, (p) => p.slab(x, 3, 6, RAIL_H - 4, 1.6, plasterFill(x, 6), undefined, 1, true)); }
  px.part(INK, (p) => p.slab(-4, 1, W + 8, 3.6, 1.7, (_, y) => (y < 2.3 ? 0xffffff : R.steelBlue[0]), undefined, 1, true));
  return crisp(px, { corner: false });
}
/** Lối từ vỉa hè lên hành lang trước cổng phụ: hai trụ kết thúc lan can và dốc bê tông trùm qua bệ đá. */
export const RAMP = { w: 84, h: RAIL_H + EDGE + 4 } as const;
export function paintRamp(): Px {
  const { w, h } = RAMP, px = finePx(w, h), top = RAIL_H - 2;
  px.poly([[7, top], [w - 7, top], [w - 2, h - 1], [2, h - 1]], (x, y) => F.wash([0xfbf8f0, R.stone[0], R.stone[1]], 0.15 + (y - top) / 34, x, y), INK);
  for (let y = top + 4; y < h - 2; y += 4) px.slab(9, y, w - 18, 0.75, 0.3, R.stone[2]);
  for (const x of [0, w - 7]) { px.part(INK, (p) => p.slab(x + 1, 3, 5, RAIL_H - 4, 1.6, plasterFill(x, 7), undefined, 1, true)); px.part(INK, (p) => p.slab(x, 1, 7, 3.6, 1.7, 0xfffdf6)); }
  return crisp(px, { corner: false });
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
  px.slab(l, Math.round(deep / 2) - 3, 6, 5, 2, 0xfffdf6, INK);
  px.slab(l, deep, 6, tall, 2, plasterFill(l, 6), INK, 1, true);
  return crisp(px, { corner: false });
}

/** Bề ngang mỗi đoạn mái lặp lại. */
export const ROOF_TILE = 320;
export const ROOF_ART_H = 200;
/** Dòng của mép trên gờ mái trong mọi hình mái. */
const RY = 164;
function terrace(px: Px, x0: number, x1: number): void {
  const back = RY - 58;
  F.paving(px, x0, back + 14, x1 - x0, 44, [0, 14, 30, 45], 32, 0.2, R.floorGrey, 7, 10);
  px.slab(x0, back, x1 - x0, 14, 0, (_, y) => (y < back + 2 ? 0xfffaea : y > back + 12 ? R.wallCream[1] : R.wallCream[0]), undefined, 1, true); px.rect(x0, back, x1 - x0, 0.5, INK_SOFT); px.rect(x0, back + 14, x1 - x0, 0.5, INK_SOFT); px.tintRect(x0, back + 14, x1 - x0, 3, 0x4a4456, 0.14);
}
const parapet = (px: Px, x0: number, x1: number) => {
  // Gờ mái xanh có hàng ô tròn và diềm lượn sóng dưới cùng.
  px.slab(x0, RY, x1 - x0, 30, 0, (x, y) => { const a = (((x - 10) % 20) + 20) % 20 - 10, d = Math.hypot(a, y - RY - 14); return y < RY + 0.6 || y > RY + 29.4 ? 0x5a7f66 : y < RY + 3.4 ? pale(R.green[0], 0.5) : y < RY + 4.2 ? R.green[2] : d < 1.4 ? 0xfff3cf : d < 4.6 ? pale(R.green[0], 0.3) : d < 5.4 ? R.green[1] : y > RY + 25 + Math.abs(Math.sin((x / 10) * Math.PI)) * 2 ? R.green[1] : R.green[0]; }, undefined, 1, true);
};
/** Đoạn mái lặp: sân thượng, lan can sau; từ Cấp 8 có thêm pin mặt trời. */
export function paintRoofTile(solar: boolean): Px {
  const px = finePx(ROOF_TILE, ROOF_ART_H);
  railing(px, 0, RY - 76, ROOF_TILE, 20, 10);
  terrace(px, 0, ROOF_TILE);
  if (solar) for (let i = 0; i < 4; i++) {
    const x = 40 + i * 52; px.part(INK, (p) => p.curve([[x + 38, RY - 56], [x + 45, RY - 12]], R.metal[2], 2));
    px.part(INK, (p) => p.polyFine(roundCorners([[x, RY - 62], [x + 34, RY - 62], [x + 50, RY - 14], [x + 14, RY - 14]], 2.5), (a, b) => { const v = b - RY + 62, u = a - v * 0.292 - x, e = Math.min(u, 35 - u, v, 48 - v), cu = ((u % 11.6) + 11.6) % 11.6, cv = ((v % 12) + 12) % 12; return e < 1.2 ? 0xe6ecef : cu < 0.7 || cv < 0.7 ? 0xb9d6f0 : (u + v * 0.6) % 40 < 6 ? 0x8fb4de : F.wash([0x7fa6d6, 0x628cc2, 0x4f78ae], (u + v) / 90, a, b); }));
  } else { plant(px, 70, RY - 22, 1, R.brick, 4); plant(px, 236, RY - 24, 0.85, R.steelBlue, 6); }
  parapet(px, 0, ROOF_TILE);
  return crisp(px, { corner: false });
}
/** Đầu mái phía sân: tum cầu thang, bồn nước, chậu cây và ghế. Gốc đặt ở mép trái hành lang trừ 16. */
export const ROOF_HEAD = 640;
export function paintRoofHead(): Px {
  const px = finePx(ROOF_HEAD + 16, ROOF_ART_H), ry = RY;
  px.ox = 16;
  const back = ry - 58;
  railing(px, 150, back - 18, ROOF_HEAD - 150, 20, 10);
  terrace(px, 134, ROOF_HEAD);
  px.poly([[140, back], [160, back], [160, ry], [-4, ry]], (x, y) => F.wash([pale(R.floorGrey[0], 0.1), R.floorGrey[0], R.floorGrey[1]], 0.6 - (y - back) / 110, x, y));
  px.part(INK, (p) => { p.poly([[131, ry - 108], [152, ry - 122], [152, ry - 18], [131, ry]], R.wallCream[2]); p.slab(6, ry - 110, 128, 112, 2.4, (x, y) => (x < 10 ? 0xfffaea : y > ry - 14 ? R.wallCream[1] : R.wallCream[0]), undefined, 1, true); });
  px.part(INK, (p) => { p.poly(roundCorners([[0, ry - 120], [136, ry - 120], [160, ry - 140], [28, ry - 140]], 3), 0xf3efe6); p.poly(roundCorners([[134, ry - 121], [160, ry - 140], [160, ry - 124], [134, ry - 106]], 2), R.green[2]); p.slab(-2, ry - 122, 139, 16, 3, (_, y) => (y < ry - 119 ? pale(R.green[0], 0.45) : y > ry - 109 ? R.green[1] : R.green[0]), undefined, 1, true); });
  px.part(INK, (p) => p.slab(87, ry - 77, 34, 78, 3, 0xfffaea)); px.slab(90, ry - 74, 28, 75, 2.6, (x) => (x < 92 ? pale(R.steelBlue[0], 0.3) : R.steelBlue[0]), R.steelBlue[3], 0.5, true); px.slab(94, ry - 69, 20, 24, 3, 0xd3eef6, R.steelBlue[2], 0.5); px.slab(94, ry - 38, 20, 30, 3, null, R.steelBlue[1], 1); px.slab(112, ry - 42, 2.4, 7, 1.2, 0xfbd266);
  px.part(INK, (p) => p.slab(82, ry - 84, 44, 7, 3.2, (_, y) => (y < ry - 81.6 ? pale(R.green[0], 0.45) : R.green[0]), undefined, 1, true)); px.part(INK, (p) => p.slab(64, ry - 60, 16, 12, 3.4, 0xfff3cf)); F.star(px, 72, ry - 53.6, 3.4, 0xf6b93b);
  px.part(INK, (p) => p.slab(22, ry - 78, 30, 30, 4, 0xfffaea)); px.slab(25, ry - 75, 24, 24, 2.4, (x, y) => F.outdoors(x - 25, y - ry + 75, 24, 24, 'sky'), undefined, 1, true); px.rect(36.5, ry - 75, 1, 24, 0xfffaea); px.rect(25, ry - 65, 24, 1, 0xfffaea);
  const tx = 196; shadow(px, tx, ry - 24, 26, 6);
  px.part(INK, (p) => { p.curve([[tx - 16, ry - 38], [tx - 20, ry - 22]], R.metal[2], 2.4); p.curve([[tx + 16, ry - 38], [tx + 20, ry - 22]], R.metal[2], 2.4); p.curve([[tx, ry - 38], [tx, ry - 22]], R.metal[2], 2); p.curve([[tx - 20, ry - 88], [tx - 29, ry - 86], [tx - 30, ry - 76], [tx - 30, ry - 20]], R.metal[1], 2); });
  px.part(INK, (p) => { p.slab(tx - 5, ry - 106, 11, 8, 2.6, R.metal[1]); p.slab(tx - 21, ry - 101, 43, 65, 8, (x, y) => { const u = (x - tx + 21) / 43; return Math.abs(((y - ry + 101) % 14) - 13) < 0.8 ? R.metal[1] : u < 0.14 ? 0xe6ecef : u < 0.4 ? 0xffffff : u < 0.75 ? R.metal[0] : mixHex(R.metal[0], R.metal[1], 0.7); }, undefined, 1, true); });
  for (const [i, dx] of [246, 278, 310, 340].entries()) plant(px, dx, ry - 24, [0.8, 1.15, 1.2, 0.8][i], [R.steelBlue, R.brick, R.brick, R.steelBlue][i], i + 2);
  px.part(INK, (p) => { for (const x of [486, 561]) p.slab(x, ry - 32, 5, 12, 2, R.wood[2]); p.slab(480, ry - 40, 92, 9, 3.6, (_, y) => (y < ry - 37.6 ? pale(R.wood[0], 0.3) : R.wood[1]), undefined, 1, true); });
  parapet(px, -16, ROOF_HEAD); px.rect(-16, RY, 1, 30, INK);
  return crisp(px, { corner: false });
}
/** Lan can trước của sân thượng, vẽ đè lên người đứng trên mái. */
export function paintRoofRail(): Px {
  const px = finePx(ROOF_TILE, 24);
  railing(px, 0, 1, ROOF_TILE, 22, 10);
  return crisp(px, { corner: false });
}
export const ROOF_BASE = RY;

export function paintVacantLot(w: number): Px {
  const px = finePx(w, 80);
  shadow(px, w / 2, 66, w / 2 - 10, 8, 0.12);
  px.part(INK, (p) => { for (let x = 6; x < w - 6; x += 24) p.slab(x, 39, 5, 35, 2.4, R.wood[1]); for (const y of [48, 61]) p.slab(4, y, w - 10, 4, 1.9, (_, j) => (j < y + 1.4 ? pale(R.wood[0], 0.35) : R.wood[0]), undefined, 1, true); });
  px.part(INK, (p) => { p.slab(w / 2 - 2, 34, 5, 44, 2, R.wood[2]); p.slab(w / 2 - 45, 6, 91, 33, 4, R.wood[1]); }); px.slab(w / 2 - 42.5, 8.5, 86, 28, 2.6, 0xfff9ea); px.slab(w / 2 - 40.5, 10.5, 82, 24, 2, null, 0xee8a74, 1);
  return crisp(px);
}

/** Trụ vôi ngăn giữa hai phòng: đầu trụ và chân trụ loe tròn, thân có vệt nắng. */
export function paintPillar(): Px {
  const px = finePx(11, ROOM_H + 2);
  px.slab(0, 0, 11, ROOM_H + 2, 0, (x) => (x < 1 || x > 9.9 ? INK_SOFT : x < 3 ? 0xfffdf4 : x < 7 ? R.wallCream[0] : R.wallCream[1]), undefined, 1, true);
  px.part(INK_SOFT, (p) => { for (const [y, h] of [[2, 6], [ROOM_H - 9, 9]] as const) p.slab(0.5, y, 10, h, 2.4, (_, j) => (j < y + 1.6 ? 0xffffff : 0xfdeecb), undefined, 1, true); });
  return crisp(px, { corner: false });
}
/** Cổng Ký túc xá và dải rào thấp chạy tới chân nhà; gốc hình ở `DORM_GATE`. */
export const DORM_GATE = { dx: -44, y: 536 } as const;
export function paintDormGate(reach: number): Px {
  const px = finePx(reach + 44, 170), base = 166;
  ironSpan(px, 180, reach + 40, 92, 114, 10); lowWall(px, 178, reach + 42, 110, 122, 24);
  for (let x = 262; x < reach + 30; x += 84) smallPost(px, x, 88, 10, 121);
  for (const x of [14, 162]) { plaster(px, x, 48, 18, base - 48, 2.4); px.part(INK, (p) => p.slab(x - 1.5, base - 16, 21, 16, 3, R.stone[0])); px.slab(x - 0.5, base - 15, 19, 1.6, 0.8, 0xfffaf0); }
  // Bảng tên gỗ sơn đỏ treo ngang hai trụ, viền vàng, hai góc có hoa.
  px.part(INK, (p) => p.slab(18, 14, 158, 44, 6, (_, y) => (y < 16.5 ? 0xffe9a8 : R.gold[1]), undefined, 1, true)); px.slab(21, 17, 152, 38, 4, (_, y) => (y < 20 ? 0xd9705c : 0xc95a48), undefined, 1, true);
  for (const x of [29, 165]) for (const y of [24, 48]) F.star(px, x, y, 2.6, 0xffe9a8);
  for (const x of [14, 162]) tileCap(px, x, 14, 18, 9);
  clump(px, [[23, 60, 11, 6], [15, 70, 7, 7]], R.leaf, 5, { accent: BLOSSOM, accentRate: 0.6 }); clump(px, [[171, 60, 11, 6], [180, 71, 7, 7]], R.leaf, 9, { accent: BLOSSOM, accentRate: 0.6 });
  return crisp(px);
}
