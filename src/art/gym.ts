import * as F from './furniture';
import { crisp } from './crisp';
import { pale, rod } from './masonry';
import { finePx, hash2, roundCorners, type Fill, type Hex, type Pt, type Px, type Ramp } from './px';
import { INK, INK_SOFT, R } from './ramps';

const BRASS: Hex = 0xd9ae4e, SPORT: Ramp = [0x7ba0b1, 0x557e91, 0x476b7c, 0x365260, 0x263b46], NAVY: Ramp = [0x4a6c94, 0x34557c, 0x274263, 0x1d3350, 0x16283f], MAPLE: Ramp = [0xe2c094, 0xcfa67c, 0xb88d63, 0x916b49, 0x694b33];
/** Từ cấp này sân có mái che kín. */
const ROOFED = 6;
/** Chỗ đặt phần đứng phía sau sân và trụ rổ, theo tọa độ khung cảnh. */
/** Vùng có mái của nhà thể chất, theo tọa độ thế giới: mái, tường sau rồi mặt sân kéo về phía trước. */
export const HALL_ROOF: readonly Pt[] = [[60, 380], [188, 352], [316, 380], [300, 452], [272, 506], [236, 598], [14, 598], [52, 506], [76, 452]];
export const COURT_BACK = { open: { x: 4, y: 396, baseline: 507 }, hall: { x: 4, y: 318, baseline: 452 } } as const;
export const HOOP_POST = { x: 238, y: 468, baseline: 564 } as const;

/** Mặt sàn theo cấp: đất nện, bê tông, sơn xanh, thảm hai màu, gỗ thể thao. */
function surface(level: number): Fill {
  if (level === 1) return (x, y) => { const n = hash2(Math.floor(x / 3), Math.floor(y / 2), 9); return n > 0.93 ? 0xa8835c : Math.hypot((x % 71) - 34, ((y + 9) % 37) * 2 - 34) < 21 ? 0xd9b98a : n < 0.05 ? 0xe9d3a8 : 0xceab7c; };
  if (level < 5) return (x, y) => (Math.hypot(((x + y) % 83) - 40, ((y + 11) % 41) * 2 - 40) < 24 ? 0xc6c9c4 : hash2(Math.floor(x / 2), Math.floor(y / 2), 4) > 0.97 ? 0xa4a8a4 : 0xb9bdb8);
  if (level < 7) return (x, y) => F.wash([SPORT[0], SPORT[1]] as Hex[], 0.3 + y / 160, x, y);
  if (level < 9) return (x, y) => { const u = x + y * 0.42; return u > 62 && u < 236 && y > 18 && y < 74 ? F.wash([0x6f97a9, 0x557e91] as Hex[], 0.3 + y / 160, x, y) : 0xefe5cd; };
  return (x, y) => { const row = Math.floor(y / 5), u = x + row * 23, seam = Math.abs(y - row * 5) < 0.5 || Math.abs(u % 38) < 0.6; return seam ? (MAPLE[2] as Hex) : hash2(Math.floor(u / 38), row, 3) > 0.62 ? (MAPLE[0] as Hex) : (MAPLE[1] as Hex); };
}

export function paintCourt(grade: number): Px {
  const px = finePx(262, 92), q: Pt[] = [[40, 4], [256, 4], [222, 88], [4, 88]];
  if (grade === 0) {
    const chalk = (a: Pt, b: Pt, n: number) => { for (let i = 0; i < n; i++) { const at = (t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; px.curve([at((i + 0.12) / n), at((i + 0.68) / n)], 0xfffaf0, 1); } };
    chalk([40, 4], [256, 4], 16); chalk([4, 88], [222, 88], 16); chalk([40, 4], [4, 88], 7); chalk([256, 4], [222, 88], 7);
    return px;
  }
  const hall = grade >= ROOFED, line = grade === 1 ? 0xb08a60 : grade < 5 ? 0x8a8f8c : hall ? (NAVY[2] as Hex) : (R.brick[2] as Hex);
  if (hall) { px.poly([[42, 0], [258, 0], [222, 88], [4, 88]], surface(grade)); px.part(INK, (p) => p.poly([[4, 87], [222, 87], [222, 91.5], [4, 91.5]], grade === 10 ? BRASS : 0x34557c)); }
  else px.part(line, (p) => p.poly(roundCorners(q, grade === 1 ? 7 : 3), surface(grade)));
  // Viền gạch quanh sân từ cấp 5.
  if (grade === 5) { px.path([[40, 4.5], [255, 4.5], [221.4, 87.4], [5, 87.4]], R.brick[0], 2.6, true); for (let i = 0; i < 40; i++) px.rect(8 + i * 5.4, 86, 0.6, 3, R.brick[2]); }
  const L = grade === 1 ? 0xf0dfbc : 0xfff8ea, alpha = grade === 1;
  if (alpha) { for (let i = 0; i < 14; i++) if (i % 4 !== 2) { px.rect(20 + i * 14, 83, 9, 1, L); px.rect(52 + i * 14, 9, 9, 1, L); } return crisp(px); }
  if (grade === 2) { px.path([[48, 9], [246, 9], [215, 83], [15, 83]], 0xe6e8e4, 1, true); px.part(INK_SOFT, (p) => p.poly([[172, 62], [216, 62], [208, 82], [163, 82]], (x, y) => (hash2(Math.floor(x / 2), Math.floor(y / 2), 6) > 0.86 ? 0xd9b57a : 0xeed29b))); px.path([[172, 62], [216, 62], [208, 82], [163, 82]], R.wood[1], 1.6, true); return crisp(px); }
  px.path([[48, 9], [246, 9], [215, 83], [15, 83]], L, 1, true); px.line(41, 22, 240, 22, L); px.line(24, 69, 221, 69, L); px.line(100, 9, 69, 83, L); px.line(196, 9, 163, 83, L); px.line(148, 9, 116, 83, L);
  const arc = (cx: number, cy: number, r: number, c: Hex, from = 0, to = 24) => px.curve(Array.from({ length: to - from + 1 }, (_, i): Pt => { const a = ((from + i) * Math.PI) / 12; return [cx + Math.cos(a) * r - Math.sin(a) * r * 0.25, cy + Math.sin(a) * r * 0.6]; }), c, 1, to - from === 24);
  if (grade >= 5) arc(132, 46, 20, L);
  if (grade >= 9) { arc(214, 46, 30, 0xd96b4f, 7, 17); arc(50, 46, 30, 0xd96b4f, 0, 5); arc(50, 46, 30, 0xd96b4f, 19, 24); px.path([[84, 14], [214, 14], [186, 78], [56, 78]], 0x3f7ab0, 1, true); }
  if (grade === 10) { px.ellipse(132, 46, 13, 7.6, 0x34557c); px.ring(132, 46, 13, 7.6, 1, BRASS); F.star(px, 132, 46, 5, 0xffe39a); }
  return crisp(px);
}

/** Gốc hình của lưới: hai chân cọc cắm đúng hai đầu vạch giữa sân, (162, 515) và (130, 589). */
export const NET = { x: 120, y: 477, baseline: 590 } as const;
/** Lưới căng dọc vạch giữa sân, mắt lưới chạy song song với vạch chứ không xiên ngang mặt sân. */
export function paintNet(level: number, run = 74, lean = 32): Px {
  const px = finePx(56, run + 44), post: Ramp = level < 2 ? R.wood : level < 6 ? R.steelBlue : NAVY, tall = 33, deep = 21;
  const foot = (t: number): Pt => [10 + lean * t, run + 38 - run * t], at = (t: number, up: number): Pt => { const [x, y] = foot(t); return [x, y - up]; };
  // Bóng lưới đổ sát vạch.
  px.tintPoly([foot(0), foot(1), [foot(1)[0] + 5, foot(1)[1] + 1], [foot(0)[0] + 5, foot(0)[1] + 1]], 0x3b4a56, 0.18);
  px.tintPoly([at(0, tall - 2), at(1, tall - 2), at(1, tall - deep), at(0, tall - deep)], 0xffffff, 0.22);
  for (let i = 1; i < 15; i++) px.line(...at(i / 15, tall - 2), ...at(i / 15, tall - deep), 0xeef3f5, 0.7);
  for (const d of [6, 10, 14, 18]) px.line(...at(0, tall - d), ...at(1, tall - d), 0xeef3f5, 0.7);
  px.line(...at(0, tall - deep), ...at(1, tall - deep), 0xd5dfe4, 1);
  px.line(...at(0, tall - 1.4), ...at(1, tall - 1.4), 0x6b7c88, 3.4); px.line(...at(0, tall - 1.6), ...at(1, tall - 1.6), 0xffffff, 2.2);
  for (const t of [1, 0]) { const [x, y] = foot(t); px.part(INK, (p) => { rod(p, x - 2, y - tall - 2, 4, tall + 2, post); if (level >= 3) p.slab(x - 5, y - 2, 10, 4, 1.4, post[2] as Hex); }); if (level >= 4) px.part(INK, (p) => p.ellipse(x - 0.2, y - tall - 2.5, 2, 2, level === 10 ? BRASS : 0xee6b5b)); }
  return crisp(px);
}

/** Trụ rổ ở đầu sân: cọc gỗ, bảng gỗ, bảng kính, bảng kính viền đồng. */
export function paintHoopPost(level: number): Px {
  const px = finePx(56, 100), post: Ramp = level < 3 ? R.wood : level < 6 ? R.steelBlue : NAVY; F.shadow(px, 38, 96, 14, 3);
  px.part(INK, (p) => { if (level >= 3) p.slab(24, 88, 30, 8, 2, post[1] as Hex); rod(p, 40, 20, 5, level >= 3 ? 70 : 76, post); p.line(41, 28, 27, 20, post[1] as Hex, 2.4); });
  const face: Fill = level < 4 ? (_, y) => (Math.floor(y / 5) % 2 ? (R.wood[1] as Hex) : (R.wood[0] as Hex)) : level < 7 ? 0xfff8ea : (x, y) => ((x * 2 + y) % 24 < 5 ? 0xffffff : 0xcfe6ee);
  px.part(INK, (p) => p.poly([[19, 4], [28, 0], [28, 30], [19, 36]], face)); px.path([[21.5, 16], [26, 14], [26, 25], [21.5, 28]], level === 10 ? BRASS : 0xe0453a, 1, true);
  px.part(INK_SOFT, (p) => p.slab(5, 28.5, 15, 2.6, 1.2, 0xe0552f)); if (level >= 2) { for (let i = 0; i < 5; i++) px.line(6 + i * 3.2, 31, 8 + i * 2.2, 41, 0xf7f8fa, 0.7); for (const y of [34, 38]) px.rect(7, y, 11, 0.6, 0xf7f8fa); }
  return crisp(px);
}

/** Phần đứng phía sau sân. Cấp 1–5 là đồ ngoài trời, từ cấp 6 là cả gian nhà cắt mở phía trước. */
export const paintCourtBack = (level: number): Px => (level < ROOFED ? openAir(level) : hall(level));

function openAir(level: number): Px {
  const px = finePx(300, 118), G = 112;
  // Hai cột đèn pha, rào lưới chắn bóng và băng rôn từ cấp 4.
  if (level >= 4) {
    for (const x of [46, 268]) { px.part(INK, (p) => { rod(p, x, 14, 3.4, G - 14, R.steelBlue); p.slab(x - 9, 2, 21, 11, 2, R.plastic[1]); }); for (const d of [-7, 3]) px.slab(x + d, 4, 7, 7, 2, 0xfff3c0); }
    px.part(INK_SOFT, (p) => { for (let x = 50; x <= 266; x += 36) p.slab(x, 44, 2, G - 45, 0.8, R.steelBlue[1]); p.slab(50, 43, 218, 2, 1, R.steelBlue[1]); });
    px.polyFine([[52, 46], [266, 46], [266, G - 1], [52, G - 1]], (x, y) => ((x + y) % 7 < 0.6 || (((x - y) % 7) + 7) % 7 < 0.6 ? 0xb9ccd4 : null));
    px.part(INK, (p) => p.poly([[96, 24], [224, 24], [224, 39], [160, 41], [96, 39]], 0xd43b34)); px.line(49, 22, 96, 26, INK_SOFT, 0.8); px.line(224, 26, 269, 22, INK_SOFT, 0.8); px.rect(98, 26, 124, 1, 0xfbd98a); for (let i = 0; i < 4; i++) F.ball(px, 118 + i * 28, 32, 3.6, [0xf5a14a, 0xffffff, 0xfbd266, 0x9ccbee][i] as Hex);
  }
  // Xà đơn, hố cát, ghế đá.
  const bar: Ramp = level === 1 ? R.brick : NAVY; px.part(INK, (p) => { rod(p, 62, 60, 3.4, G - 60, bar); rod(p, 92, 60, 3.4, G - 60, bar); p.slab(60, 60, 38, 3, 1.4, bar[0] as Hex); }); for (const x of [63.6, 93.6]) F.shadow(px, x, G, 5, 1.6);
  if (level === 1) { for (const x of [128, 150, 172]) px.part(INK, (p) => p.slab(x, G - 17, 3.4, 17, 1, R.wood[1])); px.line(129, G - 14, 174, G - 14, 0xf0e2c0, 0.8); }
  if (level >= 3) for (const x of [138, 186]) { F.shadow(px, x + 16, G + 1, 18, 2.4); px.part(INK, (p) => { for (const d of [4, 24]) p.slab(x + d, G - 11, 5, 11, 1, R.stone[1]); p.slab(x, G - 15, 33, 5, 1.8, (_, y) => (y < G - 13 ? 0xffffff : (R.stone[0] as Hex))); }); }
  if (level === 5) { px.part(INK, (p) => { for (const x of [128, 224]) rod(p, x, 70, 3, G - 70, R.steelBlue); p.poly([[120, 72], [130, 60], [226, 60], [236, 72], [236, 76], [120, 76]], (x, y) => (y > 72 ? 0x3c5f78 : Math.floor(x / 5) % 2 ? 0x6f9ab4 : 0x86b0c8)); }); }
  return crisp(px);
}

function hall(level: number): Px {
  // Gốc hình ở (4, 318): tường sau cao từ 74 tới 134, sàn kéo xuống mép sân ở 192.
  const px = finePx(312, 196), L = 74, RR = 294, top = 70, foot = 134, steel: Ramp = level === 10 ? NAVY : level >= 8 ? R.navy : R.steelBlue, wood = level >= 9, wall: Ramp = level >= 8 ? R.wallWhite : R.wallCream, trim: Hex = level === 10 ? BRASS : (steel[0] as Hex), S = surface(level);
  // Sàn chạy từ chân tường ra tới sân.
  px.poly([[L, foot], [RR, foot], [266, 193], [50, 193]], (x, y) => (level >= 9 ? (S as (a: number, b: number) => Hex)(x - 10, y + 6) : level >= 7 ? 0xefe5cd : F.wash([SPORT[0], SPORT[1]] as Hex[], 0.2 + (y - foot) / 300, x, y)));
  // Tường sau và chân tường.
  px.part(INK, (p) => p.poly([[L, top], [RR, top], [RR, foot], [L, foot]], (x, y) => (y > foot - 16 ? (level >= 8 ? ([0xdcb489, 0xc99567][Math.floor(x / 6) % 2] as Hex) : (steel[0] as Hex)) : F.wash([wall[0], wall[1]] as Hex[], (y - top) / 60, x, y)))); px.rect(L, foot - 17, RR - L, 1.4, level === 10 ? BRASS : 0xfffaf0);
  // Tường bên trái cắt thấp dần về phía người xem, cột thép ở hai góc.
  px.part(INK, (p) => p.poly([[L, top + 10], [L, foot], [50, 193], [50, 180]], (x, y) => { const h = foot + (L - x) * 2.46 - y; return h < 16 ? (steel[1] as Hex) : h < 18 ? 0xfffaf0 : (wall[2] as Hex); })); px.part(INK, (p) => { rod(p, L - 3, top - 8, 6, foot - top + 9, steel); rod(p, RR - 3, top - 8, 6, foot - top + 9, steel); });
  // Cửa kính lấy sáng trên cao, vách tiêu âm.
  if (level >= 8) for (let i = 0; i < 6; i++) { px.part(INK_SOFT, (p) => p.slab(L + 12 + i * 34, top + 4, 28, 12, 1, 0xfffdf8)); F.pane(px, L + 14 + i * 34, top + 6, 24, 8); }
  else for (let i = 0; i < 4; i++) { px.part(INK_SOFT, (p) => p.slab(L + 16 + i * 52, top + 5, 34, 9, 1, 0xdceff3)); for (let k = 1; k < 4; k++) px.rect(L + 16 + i * 52 + k * 8.5, top + 5, 1, 9, steel[1] as Hex); }
  if (level >= 8) for (let i = 0; i < 9; i++) for (let k = 0; k < 2; k++) px.slab(L + 128 + i * 9.6, top + 22 + k * 10, 8.6, 9, 1, (i + k) % 2 ? 0xe0c9a6 : 0xd3b88f);
  // Mảng gương và loa kéo tập nhảy.
  const mw = wood ? 84 : 58; F.mirror(px, L + 10, top + 20, mw, 40, level === 10 ? BRASS : (R.metal[1] as Hex)); for (let x = 1; x < (wood ? 4 : 3); x++) px.rect(L + 10 + (x * mw) / (wood ? 4 : 3), top + 22, 0.7, 36, 0x9fb9c6); F.speaker(px, L + 16 + mw, foot + 2, 24);
  // Bảng điểm: bảng số lật rồi bảng điện tử.
  if (level >= 7) { const X = 186, W = level === 10 ? 54 : 40, x = X - W / 2 + (wood ? 14 : 4), y = top + 20; px.part(INK, (p) => p.slab(x, y, W, 18, 2, level >= 9 ? 0x27303a : 0x3f7a62)); if (level === 10) px.slab(x + 1, y + 1, W - 2, 16, 1, null, BRASS, 0.8); const c: Hex = level >= 9 ? 0xff7a5a : 0xfffaf0; for (const d of [0.12, 0.62]) { px.rect(x + W * d, y + 4, 1.4, 9, c); for (const v of [4, 8, 12]) px.rect(x + W * d + 4, y + v, 6, 1.2, c); px.rect(x + W * d + 9, y + 4, 1.2, 9, c); } for (const v of [6, 10]) px.rect(x + W / 2 - 0.6, y + v, 1.6, 1.6, 0xfbd266); }
  // Kho dụng cụ ở góc, khán đài hai đến ba tầng.
  const seats = level === 10 ? NAVY : R.blue, tiers = level >= 9 ? 3 : 2; if (level >= 8) for (let k = tiers - 1; k >= 0; k--) { const x = 214 + (wood ? 6 : 0), y = foot + 2 - k * 9; px.part(INK, (p) => { p.slab(x, y - 9, RR - x - 6, 10, 1, R.metal[1]); for (let i = 0; i * 9 < RR - x - 14; i++) p.slab(x + 2 + i * 9, y - 14, 7.4, 6, 1.8, (_, j) => (j < y - 12 ? pale(seats[0] as Hex, 0.2) : (seats[level === 10 ? 1 : k % 2] as Hex))); }); if (level === 10) px.rect(x, y - 8, RR - x - 6, 0.8, BRASS); }
  else if (level >= 7) { F.locker(px, 232, foot + 2, 26, 40, R.steelBlue, true); for (const [i, x] of [266, 277, 271.5].entries()) F.ball(px, x, foot - (i === 2 ? 11 : 3), 5, [0xf5a14a, 0xfbd266, 0xffffff][i] as Hex); }
  if (level < 7) { px.part(INK, (p) => { p.ellipse(250, top + 34, 13, 13, 0xe6edf0); }); px.ring(250, top + 34, 10, 10, 1, 0x8d97a0); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + 0.5; px.line(250, top + 34, 250 + Math.cos(a) * 9, top + 34 + Math.sin(a) * 9, 0x8d97a0, 3); } px.ellipse(250, top + 34, 3, 3, 0x5c6b78); }
  // Mái: vì kèo thép, đèn cao áp; cấp 10 là mái vòm xanh than chỉ đồng.
  const arch = (x: number): number => (level === 10 ? 56 - Math.sin((Math.PI * (x - 58)) / 252) * 42 : 56 - (1 - Math.abs(x - 184) / 126) * 24), roof: Ramp = level >= 8 ? NAVY : R.steelBlue, pts: Pt[] = Array.from({ length: 43 }, (_, i) => [58 + i * 6, arch(58 + i * 6)] as Pt);
  px.part(INK, (p) => p.poly([...pts, [310, 64], [58, 64]], (x, y) => { const e = y - arch(x); return e < 2.4 ? pale(roof[0] as Hex, 0.3) : e < 9 ? (Math.floor(x / 8) % 2 ? (roof[0] as Hex) : (roof[1] as Hex)) : e < 10.4 ? trim : level === 10 || level >= 8 ? 0xe9f0f2 : 0xd9e3e8; }));
  px.part(INK, (p) => p.slab(62, 60, 246, 5, 1, steel[1] as Hex)); for (let x = 72; x < 296; x += 16) { const a = arch(x) + 11, b = arch(x + 8) + 11; if (a < 58) px.line(x, 60, x + 8, Math.min(59, b), steel[1] as Hex, 1.3); if (b < 58) px.line(x + 8, Math.min(59, b), x + 16, 60, steel[1] as Hex, 1.3); }
  for (const x of [108, 158, 208, 258]) { px.part(INK, (p) => (level >= 9 ? p.slab(x - 11, 65, 24, 3, 1.4, 0xfff6d0) : p.poly([[x - 5, 70], [x + 6, 70], [x + 3, 65], [x - 2, 65]], 0xe6edf0))); px.tintPoly([[x - 5, 70], [x + 6, 70], [x + 17, 100], [x - 16, 100]], 0xfff3c8, 0.2); }
  if (level === 10) { px.path(pts, BRASS, 1); F.bunting(px, L + 6, RR - 6, 72, [0xd43b34, 0xfbd266, 0x3f7ab0, 0x5f9a56]); }
  return crisp(px);
}
