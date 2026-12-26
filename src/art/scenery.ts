import * as F from './furniture';
import { bush, shadow } from './furniture';
import { crisp } from './crisp';
import { at, bougainvillea, bricks, ironSpan, lowWall, pale, plaster, rod, smallPost, tileCap } from './masonry';
import { CREAM, PAL } from './palette';
import { Px, clump, finePx, hash2, mixHex, roundCorners, type Hex, type Pt } from './px';
import { INK, R } from './ramps';
import type { Site } from './site';

export * from './frame';
export * from './gate';
export * from './landmark';
export * from './yard';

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

/** Bồn quanh gốc cây: gạch đỏ vuông, rồi lục giác quét vôi; bồn tròn có ghế đá mài. */
export function paintPlanter(kind: 'square' | 'round', bloom = false, level = 0): Px {
  const px = finePx(132, 56);
  if (kind === 'square' && level >= 7) {
    const top: Pt[] = [[8, 21], [30, 31], [96, 31], [124, 19], [102, 6], [34, 6]], lime = PAL.kho;
    shadow(px, 66, 36, 62, 15); px.part(INK, (p) => { p.poly([[8, 21], [30, 31], [96, 31], [124, 19], [124, 31], [96, 45], [30, 45], [8, 34]], (x) => (x < 30 ? at(lime, 0) : x < 96 ? CREAM : at(lime, 1))); p.poly(top, CREAM); }); px.poly([[18, 20.5], [34, 27], [92, 27], [112, 18.5], [98, 10], [38, 10]], R.leaf[1]);
    clump(px, [[38, 17, 13, 6], [66, 20, 16, 6], [94, 16, 12, 6]], R.leaf, 9, { accent: [0xfff6de, 0xf9b6c4, 0xfbd98a], accentRate: 0.45 }); for (let x = 42; x < 94; x += 13) px.rect(x, 33, 0.5, 11, at(lime, 0));
    if (bloom) for (let i = 0; i < 40; i++) px.ellipse(hash2(i, 7) * 128 + 2, 40 + hash2(i, 8) * 14, 1.3, 0.8, [0xff9a6a, 0xf4785a, 0xffb27a][i % 3] as Hex);
    return crisp(px);
  }
  const brick = level > 0;
  if (kind === 'square') {
    shadow(px, 66, 34, 62, 16);
    px.part(INK, (p) => p.poly(roundCorners([[12, 30], [98, 30], [120, 6], [36, 6]], 4), (_, j) => (j > 26 ? (brick ? at(PAL.gach_tau, 2) : R.stone[1]) : brick ? pale(at(PAL.gach_tau, 0), 0.4) : 0xf3efe6)));
    px.part(R.leaf[3], (p) => p.poly(roundCorners([[18, 23], [94, 23], [112, 9], [40, 9]], 4), R.leaf[1]));
    for (let i = 0; i < 26; i++) { const v = hash2(i, 2), x = 26 + v * 0 + hash2(i, 1) * 72 + (1 - v) * 8, y = 11 + v * 10; if (i % 4 === 0) { px.ellipse(x, y, 1.6, 1.3, [0xfff6de, 0xf9b6c4, 0xfbd98a][i % 3] as Hex); px.speck(x, y, 0xf6b93b); } else for (let k = -1; k <= 1; k++) px.curve([[x, y], [x + k * 1.6, y - 2.6]], R.leaf[0], 0.5); }
    px.part(INK, (p) => { p.poly(roundCorners([[96, 25], [120, 6], [120, 19], [96, 38]], 1.5), brick ? at(PAL.gach_tau, 2) : R.stone[2]); p.slab(12, 24, 86, 14, brick ? 1.4 : 3, brick ? (x, j) => (j < 27 ? pale(at(PAL.gach_tau, 0), 0.4) : bricks(12, 27, PAL.gach_tau, 9, 4)(x, j)) : (_, j) => (j < 27 ? 0xfbf8f0 : R.stone[0]), undefined, 1, true); });
    if (!brick) for (let x = 30; x < 92; x += 21) px.slab(x, 29, 0.5, 7, 0.2, R.stone[2]);
    // Mùa hoa thì cánh phượng rụng quanh bồn.
    if (bloom) for (let i = 0; i < 46; i++) { const x = hash2(i, 7) * 130, y = 26 + hash2(i, 8) * 28; if (x < 10 || x > 104 || y > 40) px.ellipse(x, y, 1.3, 0.8, [0xff9a6a, 0xf4785a, 0xffb27a][i % 3] as Hex); }
  } else {
    clump(px, [[40, 20, 28, 10], [66, 24, 34, 11], [92, 20, 28, 10], [66, 16, 34, 9]], R.leaf, 9, { accent: [0xfff6de, 0xf9b6c4, 0xfbd98a], accentRate: 0.3 });
    for (const [x, y] of [[4, 26], [49, 34], [94, 26]] as const) { shadow(px, x + 17, y + 19, 20, 3); px.part(INK, (p) => { for (const d of [3, 27]) p.slab(x + d, y + 6, 5, 13, 2, R.stone[1]); p.slab(x + 1, y - 9, 32, 8, 3, (_, j) => (j < y - 7 ? 0xfbf8f0 : R.stone[0]), undefined, 1, true); }); px.part(INK, (p) => p.slab(x - 1, y + 2, 37, 6, 2.8, (_, j) => (j < y + 4 ? 0xfffdf6 : R.stone[0]), undefined, 1, true)); }
  }
  return crisp(px);
}

/** Bệ cột cờ hai bậc; Cấp 11 ốp đá, từ Cấp 18 nâng ba bậc viền đồng có bồn hoa. */
/** Ba bậc của bệ cờ, từ dưới lên: mép trước ở đâu, cao mấy điểm, nửa bề ngang trước và sau, mặt bậc lùi sâu bao nhiêu. Bậc trên đứng giữa mặt bậc dưới. */
const FLAG_STEPS = [[276, 10, 47, 42, 15], [264, 9, 34, 30, 13], [253, 8, 22, 19, 11]] as const;
const FLAG_X = 52.5;
export function paintFlagPole(s: Site): Px {
  const px = finePx(108, 290), stone = s.level < 3 ? PAL.xi_mang : s.level < 11 ? R.stone : s.level < 17 ? PAL.hoa_cuong : PAL.granite;
  shadow(px, 54, 284, 53, 5);
  FLAG_STEPS.forEach(([front, rise, half, back, depth], n) => {
    if (n > 0) px.ellipse(FLAG_X + 2, front + rise - 0.5, half + 3, 2.6, at(stone, 1));
    px.part(at(stone, 4), (p) => {
      p.poly([[FLAG_X - half, front], [FLAG_X - back, front - depth], [FLAG_X + back, front - depth], [FLAG_X + half, front], [FLAG_X + half, front + rise], [FLAG_X - half, front + rise]], (x, y) =>
        y < front ? pale(at(stone, 0), x < FLAG_X - 4 ? 0.34 : 0.16) : y < front + 1.5 ? pale(at(stone, 0), 0.5) : y > front + rise - 2 ? at(stone, 2) : x > FLAG_X + half - 4 ? at(stone, 2) : at(stone, 1));
    });
    if (s.level >= 18) px.rect(FLAG_X - half + 1, front, half * 2 - 2, 1.5, at(PAL.dong_vang, 0));
  });
  if (s.level >= 18) clump(px, [[13, 270, 7, 5], [92, 270, 7, 5]], R.leaf, 3, { accent: [0xf26e57, 0xfbe997], accentRate: 0.4 });
  px.part(INK, (p) => { p.slab(50, 6, 5, 194, 2, (x) => (x < 52 ? 0xffffff : x < 53.6 ? 0xdfe6ea : R.metal[1]), undefined, 1, true); p.ellipse(52, 5, 3, 3, 0xfbd266); });
  px.part(INK, (p) => { p.slab(46, 196, 13, 52, 3, (x) => (x < 49 ? 0xfbf8f0 : x > 55 ? R.stone[1] : R.stone[0]), undefined, 1, true); p.slab(44, 193, 17, 5, 2.4, 0xfbf8f0); }); F.star(px, 52.5, 218, 4.6, R.gold[1]);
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

export function paintVacantLot(w: number): Px {
  const px = finePx(w, 80);
  shadow(px, w / 2, 66, w / 2 - 10, 8, 0.12);
  px.part(INK, (p) => { for (let x = 6; x < w - 6; x += 24) p.slab(x, 39, 5, 35, 2.4, R.wood[1]); for (const y of [48, 61]) p.slab(4, y, w - 10, 4, 1.9, (_, j) => (j < y + 1.4 ? pale(R.wood[0], 0.35) : R.wood[0]), undefined, 1, true); });
  px.part(INK, (p) => { p.slab(w / 2 - 2, 34, 5, 44, 2, R.wood[2]); p.slab(w / 2 - 45, 6, 91, 33, 4, R.wood[1]); }); px.slab(w / 2 - 42.5, 8.5, 86, 28, 2.6, 0xfff9ea); px.slab(w / 2 - 40.5, 10.5, 82, 24, 2, null, 0xee8a74, 1);
  return crisp(px);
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
  bougainvillea(px, [[23, 60, 11, 6], [15, 70, 7, 7]], 5); bougainvillea(px, [[171, 60, 11, 6], [180, 71, 7, 7]], 9);
  return crisp(px);
}
