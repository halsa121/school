import * as F from './furniture';
import { crisp } from './crisp';
import { pale, rod } from './masonry';
import { finePx, hash2, roundCorners, type Fill, type Hex, type Pt, type Px, type Ramp } from './px';
import { INK, INK_SOFT, R } from './ramps';

const BRASS: Hex = 0xd9ae4e, SPORT: Ramp = [0x7ba0b1, 0x557e91, 0x476b7c, 0x365260, 0x263b46], NAVY: Ramp = [0x4a6c94, 0x34557c, 0x274263, 0x1d3350, 0x16283f], MAPLE: Ramp = [0xe2c094, 0xcfa67c, 0xb88d63, 0x916b49, 0x694b33];
/** Từ cấp này sân có mái che kín. */
const ROOFED = 6;
/**
 * Sân nằm dọc, sát mép trái của trường để chừa trọn lối từ cổng vào. Tọa độ khung cảnh:
 * cạnh trong (66–166, 464), cạnh ngoài (4–114, 610), nghiêng theo mạch gạch của sân.
 */
export const COURT = { x: 0, y: 460 } as const;
const BACK = 4, DEEP = 146;
/** Điểm trên mặt sân: `u` ngang từ trái sang phải, `v` sâu từ trong ra ngoài, tính theo gốc hình của sân. */
const spot = (u: number, v: number): Pt => { const l = 66 - 62 * v; return [l + (100 + 10 * v) * u, BACK + DEEP * v]; };
/** Vùng có mái của nhà thể chất, theo tọa độ thế giới: mái, tường sau rồi mặt sân kéo về phía trước. */
export const HALL_ROOF: readonly Pt[] = [[50, 378], [125, 334], [200, 378], [190, 448], [166, 464], [114, 614], [4, 614], [50, 500], [60, 448]];
export const COURT_BACK = { open: { x: 32, y: 350, baseline: 462 }, hall: { x: 40, y: 324, baseline: 452 } } as const;
export const HOOP_POST = { x: 92, y: 373, baseline: 468 } as const;

/** Mặt sàn theo cấp: đất nện, bê tông, sơn xanh, thảm hai màu, gỗ thể thao. */
function surface(level: number): Fill {
  if (level === 1) return (x, y) => { const n = hash2(Math.floor(x / 3), Math.floor(y / 2), 9); return n > 0.93 ? 0xa8835c : Math.hypot((x % 71) - 34, ((y + 9) % 37) * 2 - 34) < 21 ? 0xd9b98a : n < 0.05 ? 0xe9d3a8 : 0xceab7c; };
  if (level < 5) return (x, y) => (Math.hypot(((x + y) % 83) - 40, ((y + 11) % 41) * 2 - 40) < 24 ? 0xc6c9c4 : hash2(Math.floor(x / 2), Math.floor(y / 2), 4) > 0.97 ? 0xa4a8a4 : 0xb9bdb8);
  if (level < 7) return (x, y) => F.wash([SPORT[0], SPORT[1]] as Hex[], 0.3 + y / 160, x, y);
  if (level < 9) return (x, y) => { const v = (y - BACK) / DEEP, u = (x - spot(0, v)[0]) / (spot(1, v)[0] - spot(0, v)[0]); return u > 0.11 && u < 0.89 && v > 0.08 && v < 0.92 ? F.wash([0x6f97a9, 0x557e91] as Hex[], 0.3 + y / 160, x, y) : 0xefe5cd; };
  return (x, y) => { const row = Math.floor(y / 5), u = x + row * 23, seam = Math.abs(y - row * 5) < 0.5 || Math.abs(u % 38) < 0.6; return seam ? (MAPLE[2] as Hex) : hash2(Math.floor(u / 38), row, 3) > 0.62 ? (MAPLE[0] as Hex) : (MAPLE[1] as Hex); };
}

export function paintCourt(grade: number): Px {
  const px = finePx(178, 160), quad = (u0: number, v0: number, u1: number, v1: number): Pt[] => [spot(u0, v0), spot(u1, v0), spot(u1, v1), spot(u0, v1)];
  const run = (u0: number, v0: number, u1: number, v1: number, c: Hex) => px.line(...spot(u0, v0), ...spot(u1, v1), c);
  if (grade === 0) {
    const chalk = (a: Pt, b: Pt, n: number) => { for (let i = 0; i < n; i++) { const at = (t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; px.curve([at((i + 0.12) / n), at((i + 0.68) / n)], 0xfffaf0, 1); } };
    chalk(spot(0, 0), spot(1, 0), 7); chalk(spot(0, 1), spot(1, 1), 8); chalk(spot(0, 0), spot(0, 1), 11); chalk(spot(1, 0), spot(1, 1), 11); chalk(spot(0, 0.5), spot(1, 0.5), 7);
    return px;
  }
  const hall = grade >= ROOFED, edge = grade === 1 ? 0xb08a60 : grade < 5 ? 0x8a8f8c : hall ? (NAVY[2] as Hex) : (R.brick[2] as Hex), [fx, fy] = spot(0, 1), [gx] = spot(1, 1);
  if (hall) { px.poly(quad(0, 0, 1, 1), surface(grade)); px.part(INK, (p) => p.poly([[fx, fy - 1], [gx, fy - 1], [gx, fy + 3.5], [fx, fy + 3.5]], grade === 10 ? BRASS : 0x34557c)); }
  else px.part(edge, (p) => p.poly(roundCorners(quad(0, 0, 1, 1), grade === 1 ? 7 : 3), surface(grade)));
  // Viền gạch quanh sân từ cấp 5.
  if (grade === 5) { px.path(quad(0.01, 0.004, 0.99, 0.996), R.brick[0], 2.6, true); for (let i = 0; i < 20; i++) px.rect(fx + 3 + i * 5.4, fy - 2, 0.6, 3, R.brick[2]); }
  if (grade === 1) { for (let i = 0; i < 10; i++) if (i % 4 !== 2) { const v = 0.06 + i * 0.09; run(0.07, v, 0.07, v + 0.06, 0xf0dfbc); run(0.93, v, 0.93, v + 0.06, 0xf0dfbc); } return crisp(px); }
  const L: Hex = grade === 2 ? 0xe6e8e4 : 0xfff8ea; px.path(quad(0.06, 0.035, 0.94, 0.965), L, 1, true);
  if (grade === 2) { const pit = quad(0.5, 0.74, 0.88, 0.93); run(0.06, 0.5, 0.94, 0.5, L); px.part(INK_SOFT, (p) => p.poly(pit, (x, y) => (hash2(Math.floor(x / 2), Math.floor(y / 2), 6) > 0.86 ? 0xd9b57a : 0xeed29b))); px.path(pit, R.wood[1], 1.6, true); return crisp(px); }
  // Hai vạch dọc trong, vạch giữa, vạch giao cầu.
  for (const u of [0.18, 0.82]) run(u, 0.035, u, 0.965, L); for (const v of [0.3, 0.5, 0.7]) run(0.06, v, 0.94, v, L); run(0.5, 0.035, 0.5, 0.3, L); run(0.5, 0.7, 0.5, 0.965, L);
  const arc = (u: number, v: number, r: number, c: Hex, from = 0, to = 24) => { const [cx, cy] = spot(u, v); px.curve(Array.from({ length: to - from + 1 }, (_, i): Pt => { const a = ((from + i) * Math.PI) / 12, dy = Math.sin(a) * r * 0.8; return [cx + Math.cos(a) * r - dy * 0.38, cy + dy]; }), c, 1, to - from === 24); };
  const [mx, my] = spot(0.5, 0.5); if (grade >= 5) arc(0.5, 0.5, 19, L);
  if (grade >= 9) { arc(0.5, 0.035, 36, 0xd96b4f, 0, 12); arc(0.5, 0.965, 38, 0xd96b4f, 12, 24); }
  if (grade === 10) { px.ellipse(mx, my, 13, 9, 0x34557c); px.ring(mx, my, 13, 9, 1, BRASS); F.star(px, mx, my, 5, 0xffe39a); }
  return crisp(px);
}

/** Gốc hình của lưới căng ngang giữa sân: chân cọc ở (31, 537) và (145, 537). */
export const NET = { x: 24, y: 498, baseline: 538 } as const;
export function paintCourtNet(level: number): Px {
  const px = finePx(130, 46), post: Ramp = level < 2 ? R.wood : level < 6 ? R.steelBlue : NAVY, foot = 39, a = 7, b = 121, top = foot - 32, low = foot - 13;
  px.tintPoly([[a, foot], [b, foot], [b + 3, foot + 3], [a + 3, foot + 3]], 0x3b4a56, 0.18);
  px.tintPoly([[a, top], [b, top], [b, low], [a, low]], 0xffffff, 0.16);
  for (let x = a + 5; x < b; x += 5) px.line(x, top, x, low, 0xeef3f5, 0.6); for (let y = top + 4.5; y < low; y += 4) px.line(a, y, b, y, 0xeef3f5, 0.6);
  px.line(a, low, b, low, 0xd5dfe4, 1); px.line(a, top, b, top, 0x6b7c88, 3.4); px.line(a, top - 0.2, b, top - 0.2, 0xffffff, 2.2);
  for (const x of [a, b]) { px.part(INK, (p) => { rod(p, x - 2, top - 3, 4, foot - top + 3, post); if (level >= 3) p.slab(x - 5, foot - 2, 10, 4, 1.4, post[2] as Hex); }); if (level >= 4) px.part(INK, (p) => p.ellipse(x - 0.2, top - 3.5, 2, 2, level === 10 ? BRASS : 0xee6b5b)); }
  return crisp(px);
}
/** Cột bóng rổ ở đầu sân phía trong, bảng rổ quay ra cổng. */
export function paintCourtHoop(level: number): Px {
  const px = finePx(48, 100), post: Ramp = level < 3 ? R.wood : level < 6 ? R.steelBlue : NAVY, cx = 24, foot = 95; F.shadow(px, cx, foot, 14, 2.6);
  px.part(INK, (p) => { if (level >= 3) p.slab(cx - 13, foot - 7, 26, 8, 2, post[1] as Hex); rod(p, cx - 2.5, 24, 5, foot - 24 - (level >= 3 ? 5 : 0), post); });
  const face: Fill = level < 4 ? (_, y) => (Math.floor(y / 5) % 2 ? (R.wood[1] as Hex) : (R.wood[0] as Hex)) : level < 7 ? 0xfff8ea : (x, y) => ((x + y) % 24 < 5 ? 0xffffff : 0xcfe6ee);
  px.part(INK, (p) => p.slab(cx - 18, 4, 36, 25, 1.4, face)); px.path([[cx - 7, 13], [cx + 7, 13], [cx + 7, 23], [cx - 7, 23]], level === 10 ? BRASS : 0xe0453a, 1, true);
  if (level >= 2) { for (let i = 0; i < 6; i++) px.line(cx - 8 + i * 3.2, 28, cx - 5 + i * 2, 39, 0xf7f8fa, 0.7); for (const y of [31, 35]) px.rect(cx - 7, y, 14, 0.6, 0xf7f8fa); }
  px.part(INK_SOFT, (p) => p.slab(cx - 9, 25.5, 18, 2.8, 1.3, 0xe0552f));
  return crisp(px);
}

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

/** Trụ rổ nhìn nghiêng của sân ký túc xá: cọc gỗ, bảng gỗ, bảng kính, bảng kính viền đồng. */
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
  // Gốc hình ở (32, 350): rào chạy từ 48 tới 188, cột rổ đứng trước quãng giữa nên chừa trống.
  const px = finePx(172, 118), G = 112, A = 14, B = 156;
  // Hai cột đèn pha, rào lưới chắn bóng và băng rôn từ cấp 4.
  if (level >= 4) {
    for (const x of [A - 4, B]) { px.part(INK, (p) => { rod(p, x, 14, 3.4, G - 14, R.steelBlue); p.slab(x - 9, 2, 21, 11, 2, R.plastic[1]); }); for (const d of [-7, 3]) px.slab(x + d, 4, 7, 7, 2, 0xfff3c0); }
    px.part(INK_SOFT, (p) => { for (let x = A; x <= B - 2; x += 35) p.slab(x, 44, 2, G - 45, 0.8, R.steelBlue[1]); p.slab(A, 43, B - A, 2, 1, R.steelBlue[1]); });
    px.polyFine([[A + 2, 46], [B, 46], [B, G - 1], [A + 2, G - 1]], (x, y) => ((x + y) % 7 < 0.6 || (((x - y) % 7) + 7) % 7 < 0.6 ? 0xb9ccd4 : null));
    px.part(INK, (p) => p.poly([[34, 20], [138, 20], [138, 34], [86, 36], [34, 34]], 0xd43b34)); px.line(A, 18, 34, 22, INK_SOFT, 0.8); px.line(138, 22, B + 1, 18, INK_SOFT, 0.8); px.rect(36, 22, 100, 1, 0xfbd98a); for (let i = 0; i < 4; i++) F.ball(px, 47 + i * 26, 28, 3.4, [0xf5a14a, 0xffffff, 0xfbd266, 0x9ccbee][i] as Hex);
  }
  // Xà đơn bên trái; ghế đá, mái che bên phải.
  const bar: Ramp = level === 1 ? R.brick : NAVY; px.part(INK, (p) => { rod(p, 22, 60, 3.4, G - 60, bar); rod(p, 50, 60, 3.4, G - 60, bar); p.slab(20, 60, 36, 3, 1.4, bar[0] as Hex); }); for (const x of [23.6, 51.6]) F.shadow(px, x, G, 5, 1.6);
  if (level === 1) { for (const x of [110, 128, 146]) px.part(INK, (p) => p.slab(x, G - 17, 3.4, 17, 1, R.wood[1])); px.line(111, G - 14, 148, G - 14, 0xf0e2c0, 0.8); }
  if (level >= 3) { const x = 112; F.shadow(px, x + 18, G + 1, 20, 2.4); px.part(INK, (p) => { for (const d of [4, 28]) p.slab(x + d, G - 11, 5, 11, 1, R.stone[1]); p.slab(x, G - 15, 37, 5, 1.8, (_, y) => (y < G - 13 ? 0xffffff : (R.stone[0] as Hex))); }); }
  if (level === 5) { px.part(INK, (p) => { for (const x of [106, 151]) rod(p, x, 70, 3, G - 70, R.steelBlue); p.poly([[99, 72], [107, 60], [153, 60], [161, 72], [161, 76], [99, 76]], (x, y) => (y > 72 ? 0x3c5f78 : Math.floor(x / 5) % 2 ? 0x6f9ab4 : 0x86b0c8)); }); }
  return crisp(px);
}

function hall(level: number): Px {
  // Gốc hình ở (40, 324): tường sau từ 58 tới 124, sàn kéo xuống mép sân ở 140.
  const px = finePx(172, 200), L = 22, RR = 148, W = RR - L, top = 58, foot = 124, steel: Ramp = level === 10 ? NAVY : level >= 8 ? R.navy : R.steelBlue, wood = level >= 9, wall: Ramp = level >= 8 ? R.wallWhite : R.wallCream, trim: Hex = level === 10 ? BRASS : (steel[0] as Hex), S = surface(level);
  // Sàn chạy từ chân tường ra tới sân.
  px.poly([[L, foot], [RR - 8, foot], [127, 141], [25, 141], [10, 176], [6, 176]], (x, y) => (wood ? (S as (a: number, b: number) => Hex)(x, y + 1) : level >= 7 ? 0xefe5cd : F.wash([SPORT[0], SPORT[1]] as Hex[], 0.2 + (y - foot) / 300, x, y)));
  // Tường sau và chân tường.
  px.part(INK, (p) => p.poly([[L, top], [RR, top], [RR, foot], [L, foot]], (x, y) => (y > foot - 16 ? (level >= 8 ? ([0xdcb489, 0xc99567][Math.floor(x / 6) % 2] as Hex) : (steel[0] as Hex)) : F.wash([wall[0], wall[1]] as Hex[], (y - top) / 60, x, y)))); px.rect(L, foot - 17, W, 1.4, level === 10 ? BRASS : 0xfffaf0);
  // Tường bên trái cắt thấp dần về phía người xem, cột thép ở hai góc.
  px.part(INK, (p) => p.poly([[L, top + 10], [L, foot], [6, 176], [6, 163]], (x, y) => { const h = foot + (L - x) * 3.25 - y; return h < 16 ? (steel[1] as Hex) : h < 18 ? 0xfffaf0 : (wall[2] as Hex); })); px.part(INK, (p) => { rod(p, L - 3, top - 8, 6, foot - top + 9, steel); rod(p, RR - 3, top - 8, 6, foot - top + 9, steel); });
  // Cửa kính lấy sáng trên cao, vách tiêu âm.
  if (level >= 8) for (let i = 0; i < 3; i++) { const x = L + 9 + i * 37; px.part(INK_SOFT, (p) => p.slab(x, top + 4, 32, 12, 1, 0xfffdf8)); F.pane(px, x + 2, top + 6, 28, 8); }
  else for (let i = 0; i < 2; i++) { const x = L + 12 + i * 62; px.part(INK_SOFT, (p) => p.slab(x, top + 5, 38, 9, 1, 0xdceff3)); for (let k = 1; k < 4; k++) px.rect(x + k * 9.5, top + 5, 1, 9, steel[1] as Hex); }
  // Mảng gương bên trái, loa kéo; trụ rổ đứng trước quãng giữa.
  F.mirror(px, L + 6, top + 20, 32, 38, level === 10 ? BRASS : (R.metal[1] as Hex)); px.rect(L + 22, top + 22, 0.7, 34, 0x9fb9c6); if (level >= 8) F.speaker(px, L + 40, foot + 2, 22);
  // Bảng điểm: bảng số lật rồi bảng điện tử.
  if (level >= 7) { const w = level === 10 ? 44 : 38, x = RR - 8 - w, y = top + 19; px.part(INK, (p) => p.slab(x, y, w, 17, 2, level >= 9 ? 0x27303a : 0x3f7a62)); if (level === 10) px.slab(x + 1, y + 1, w - 2, 15, 1, null, BRASS, 0.8); const c: Hex = level >= 9 ? 0xff7a5a : 0xfffaf0; for (const d of [0.12, 0.62]) { px.rect(x + w * d, y + 4, 1.4, 9, c); for (const v of [4, 8, 12]) px.rect(x + w * d + 3.6, y + v, 5, 1.2, c); px.rect(x + w * d + 7.6, y + 4, 1.2, 9, c); } for (const v of [6, 10]) px.rect(x + w / 2 - 0.6, y + v, 1.6, 1.6, 0xfbd266); }
  // Kho dụng cụ ở góc, khán đài hai đến ba tầng.
  const seats = level === 10 ? NAVY : R.blue, tiers = level >= 9 ? 3 : 2, sx = RR - 54; if (level >= 8) for (let k = tiers - 1; k >= 0; k--) { const y = foot + 2 - k * 8; px.part(INK, (p) => { p.slab(sx, y - 9, 48, 10, 1, R.metal[1]); for (let i = 0; i < 5; i++) p.slab(sx + 2 + i * 9, y - 13, 7.4, 5, 1.8, (_, j) => (j < y - 11 ? pale(seats[0] as Hex, 0.2) : (seats[level === 10 ? 1 : k % 2] as Hex))); }); if (level === 10) px.rect(sx, y - 8, 48, 0.8, BRASS); }
  else if (level === 7) { F.locker(px, RR - 50, foot + 2, 22, 26, R.steelBlue, true); for (const [i, x] of [RR - 21, RR - 10, RR - 15.5].entries()) F.ball(px, x, foot - (i === 2 ? 11 : 3), 5, [0xf5a14a, 0xfbd266, 0xffffff][i] as Hex); }
  if (level < 7) { const cx = RR - 26, cy = top + 34; px.part(INK, (p) => { p.ellipse(cx, cy, 13, 13, 0xe6edf0); }); px.ring(cx, cy, 10, 10, 1, 0x8d97a0); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + 0.5; px.line(cx, cy, cx + Math.cos(a) * 9, cy + Math.sin(a) * 9, 0x8d97a0, 3); } px.ellipse(cx, cy, 3, 3, 0x5c6b78); }
  // Mái: vì kèo thép, đèn cao áp; cấp 10 là mái vòm xanh than chỉ đồng.
  const A = 10, B = 160, mid = (A + B) / 2, eave = 46, arch = (x: number): number => (level === 10 ? eave - Math.sin((Math.PI * (x - A)) / (B - A)) * 34 : eave - (1 - Math.abs(x - mid) / (mid - A)) * 22), roof: Ramp = level >= 8 ? NAVY : R.steelBlue, pts: Pt[] = Array.from({ length: 31 }, (_, i) => [A + i * 5, arch(A + i * 5)] as Pt);
  px.part(INK, (p) => p.poly([...pts, [B, 54], [A, 54]], (x, y) => { const e = y - arch(x); return e < 2.4 ? pale(roof[0] as Hex, 0.3) : e < 9 ? (Math.floor(x / 8) % 2 ? (roof[0] as Hex) : (roof[1] as Hex)) : e < 10.4 ? trim : level >= 8 ? 0xe9f0f2 : 0xd9e3e8; }));
  px.part(INK, (p) => p.slab(A + 4, 49, B - A - 8, 5, 1, steel[1] as Hex)); for (let x = A + 11; x < B - 16; x += 16) { const a = arch(x) + 11, b = arch(x + 8) + 11; if (a < 47) px.line(x, 49, x + 8, Math.min(48, b), steel[1] as Hex, 1.3); if (b < 47) px.line(x + 8, Math.min(48, b), x + 16, 49, steel[1] as Hex, 1.3); }
  for (const x of [mid - 46, mid, mid + 46]) { px.part(INK, (p) => (wood ? p.slab(x - 11, 54, 24, 3, 1.4, 0xfff6d0) : p.poly([[x - 5, 59], [x + 6, 59], [x + 3, 54], [x - 2, 54]], 0xe6edf0))); px.tintPoly([[x - 5, 59], [x + 6, 59], [x + 17, 89], [x - 16, 89]], 0xfff3c8, 0.2); }
  if (level === 10) { px.path(pts, BRASS, 1); F.bunting(px, L + 4, RR - 4, 60, [0xd43b34, 0xfbd266, 0x3f7ab0, 0x5f9a56]); }
  return crisp(px);
}
