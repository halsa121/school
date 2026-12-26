import { crisp } from './crisp';
import * as F from './furniture';
import { OAK } from './interior/skin';
import { PAL } from './palette';
import { finePx, mixHex, type Fill, type Hex, type Pt, type Px, type Ramp } from './px';
import { INK, INK_SOFT, R } from './ramps';

/** Hai đội xe buýt, mỗi đội năm đời xe, và bến chờ năm giai đoạn. Đầu xe hướng sang trái để chữ trên thân luôn đọc xuôi. */
export type BusFleet = 'hs' | 'ktx';
export const BUS_W = 168, BUS_BASE = 76;
/** Mọi đời xe chung nhịp ô cửa sổ và chỗ cửa lên xuống, chỉ khác số ô và chiều dài thân. */
export const BUS_WINDOWS = { x: 30, y: 21, w: 19, h: 17, step: 21 } as const;
/** Cửa lên xuống nằm ở ô cửa sổ thứ hai. Tính từ góc trên trái thân xe. */
export const BUS_DOOR = { x: 49, y: 15, w: 23, h: 52, steps: 6, column: 1 } as const;
/** `end`: đuôi xe; `rear`: bánh sau; `count`: số ô cửa sổ; `board`: bảng tuyến phía trên cửa sổ. */
export interface BusBuild { end: number; rear: number; count: number; roof: number; board: { x: number; y: number; w: number; h: number } | null; led: boolean }
export const BUS_BUILDS: Record<1 | 2 | 3 | 4 | 5, BusBuild> = {
  1: { end: 123, rear: 102, count: 4, roof: 14, board: null, led: false },
  2: { end: 145, rear: 121, count: 5, roof: 9, board: { x: 75, y: 10, w: 58, h: 8 }, led: false },
  3: { end: 159, rear: 132, count: 6, roof: 9, board: { x: 75, y: 10, w: 72, h: 8 }, led: false },
  4: { end: 164, rear: 147, count: 6, roof: 8, board: { x: 75, y: 9, w: 80, h: 9 }, led: true },
  5: { end: 164, rear: 140, count: 6, roof: 8, board: { x: 75, y: 9, w: 78, h: 9 }, led: true },
};
export type BusGen = keyof typeof BUS_BUILDS;
/** Những cột cửa sổ có ghế ngồi: trừ cửa trước, và cửa sau của xe 45 chỗ. */
export const seatColumns = (gen: BusGen): number[] => Array.from({ length: BUS_BUILDS[gen].count }, (_, i) => i).filter((i) => i !== BUS_DOOR.column && !(gen === 4 && i === 4));
/** Bảng tuyến trên thân xe, bên phải cửa. */
export const BUS_PLATE = { x: 74, y: 43, w: 38, h: 11 } as const;

const BRASS: Hex = 0xd9ae4e, LEAF: Hex = 0x74b570, NAVY: Hex = 0x3e5269, AMBER: Hex = 0xffb347;
const COAT: Record<BusFleet, { body: Ramp; line: Hex; roof: Hex; stripe: Hex }> = {
  hs: { body: [0xf6d47a, 0xe5b33e, 0xcc952f, 0x9a6a24, 0x6b461f], line: 0x6b461f, roof: 0xf7f0dc, stripe: 0x2f4a72 },
  ktx: { body: [0xf4f2ec, 0xe2e0d8, 0xc6c6c4, 0x8f97a2, 0x4c5768], line: 0x46526a, roof: 0xf7f5ef, stripe: 0x4180b0 },
};
const pale = (c: Hex, k = 0.35): Hex => mixHex(c, 0xfffaf0, k);

function bodyShape(gen: BusGen): Pt[] {
  const e = BUS_BUILDS[gen].end;
  if (gen === 1) return [[4, 47], [8, 41], [17, 17], [21, 14], [e - 4, 14], [e, 18], [e, 66], [5, 67], [3, 62]];
  if (gen === 2) return [[4, 40], [9, 13], [14, 9], [e - 4, 9], [e, 13], [e, 66], [5, 67], [3, 61]];
  if (gen === 3) return [[4, 36], [9, 12], [13, 9], [e - 4, 9], [e, 13], [e, 66], [5, 67], [3, 61]];
  if (gen === 4) return [[3, 34], [8, 11], [12, 8], [e - 3, 8], [e, 11], [e, 67], [4, 67], [2, 62]];
  return [[2, 56], [4, 40], [11, 19], [21, 9], [27, 8], [e - 8, 8], [e, 16], [e, 62], [e - 3, 67], [6, 67]];
}
const inside = (x: number, y: number, h: number, deep: boolean): Hex => ((x - y + 300) % 19 < 3.4 ? (deep ? 0xdff0f6 : 0xeef8fa) : y < h ? (deep ? 0x7fb0c6 : 0xa9d2e2) : deep ? 0x6a9cb4 : 0x93c2d6);

const windshield = (gen: BusGen): Pt[] => (gen === 1 ? [[10.4, 39], [17.6, 18.4], [27, 18.4], [27, 39]] : gen === 5 ? [[7, 42], [14, 21], [22, 15], [27, 15], [27, 42]] : [[8, 39], [12, 16], [27, 16], [27, 39]]);

/** Khoang lái: góc trên trái so với thân xe. */
export const BUS_CAB = { x: 4, y: 12, w: 26, h: 32 } as const;
/** Ba bác tài khác nhau: nước da, tóc, màu áo, màu mũ. */
export const DRIVERS = 3;
const DRIVER_LOOKS: readonly { skin: Ramp; hair: Hex; shirt: Ramp; cap: Ramp; beard: boolean }[] = [
  { skin: [0xf6cfa4, 0xe2ad80, 0xb97a58], hair: 0x3a2c2c, shirt: [0xd8ecf8, 0xaccfe6, 0x6f9fc4], cap: [0x5a80ac, 0x3f6290, 0x2a4468], beard: false },
  { skin: [0xeabb8c, 0xd09a6c, 0xa56c4a], hair: 0x8e93a1, shirt: [0xfffdf6, 0xe0e6ea, 0xa2b0bc], cap: [0x6f7f8c, 0x55636f, 0x3a4651], beard: true },
  { skin: [0xf3c79c, 0xdba67a, 0xb07450], hair: 0x4a352c, shirt: [0xcfe6f2, 0x9fc4de, 0x6390b6], cap: [0xa85a4c, 0x8a4038, 0x5f2b2a], beard: false },
];
/** Bác tài ngồi sau vô lăng, vẽ vừa ô kính lái của từng đời xe nên mặt không bao giờ bị khung kính che. `pose`: 0 nhìn đường, 1 chớp mắt, 2 cười chào khách. */
export function paintBusDriver(gen: BusGen, who: number, pose: 0 | 1 | 2): Px {
  const { x: ox, y: oy, w, h } = BUS_CAB, px = finePx(w, h), art = finePx(w, h), mask = finePx(w, h), L = DRIVER_LOOKS[who % DRIVERS] ?? (DRIVER_LOOKS[0] as (typeof DRIVER_LOOKS)[number]);
  mask.poly(windshield(gen).map(([x, y]): Pt => [x - ox, y - oy]), 0xffffff);
  // Tâm đầu: đời 1 kính thấp và dốc nên đầu lùi về sau và nhỏ hơn một chút.
  const cx = (gen === 1 ? 21.4 : 20.4) - ox, cy = (gen === 1 ? 28.8 : gen === 5 ? 28.4 : 27.4) - oy, k = gen === 1 ? 0.88 : 1, X = (d: number): number => cx + d * k, Y = (d: number): number => cy + d * k, floor = (gen === 5 ? 42 : 39) - oy, line = mixHex(L.skin[2] as Hex, INK, 0.35);
  // Lưng ghế, thân áo, cánh tay đặt lên vô lăng.
  art.slab(X(4), Y(1), 7, floor - Y(1), 2, 0x4a5f70);
  art.part(mixHex(L.shirt[2] as Hex, INK, 0.3), (p) => p.poly([[X(-3.6), Y(6)], [X(4.4), Y(5.6)], [X(7), Y(8.4)], [X(7.4), floor + 1], [X(-6.4), floor + 1], [X(-5.6), Y(8.4)]], (i) => (i < X(-2) ? (L.shirt[0] as Hex) : i > X(4) ? (L.shirt[2] as Hex) : (L.shirt[1] as Hex))));
  art.poly([[X(-2.4), Y(5.8)], [X(0), Y(9)], [X(2.4), Y(5.6)]], L.skin[1] as Hex);
  // Đầu, tai, tóc mai.
  art.part(line, (p) => p.ellipse(X(0), Y(0.6), 5.7 * k, 5.9 * k, (i) => (i > X(3.6) ? (L.skin[1] as Hex) : (L.skin[0] as Hex))));
  art.poly([[X(2.8), Y(-3)], [X(5.8), Y(-3)], [X(5.8), Y(2)], [X(4.4), Y(3)], [X(3.6), Y(0)]], L.hair);
  art.slab(X(2.6), Y(0), 2 * k, 2.8 * k, 1, L.skin[1] as Hex);
  // Mắt, miệng, má: mặt quay về phía trước xe, tức là bên trái.
  for (const d of [-3.4, 0.4]) { if (pose === 0) { art.rect(X(d), Y(-0.2), 1.1, 2.1, 0x352b3a); art.rect(X(d), Y(-0.2), 0.5, 0.6, 0xf7f1e6); } else if (pose === 1) art.rect(X(d) - 0.2, Y(1), 1.5, 0.6, 0x5a3c3c); else { art.rect(X(d) - 0.4, Y(0.8), 0.6, 0.6, 0x5a3c3c); art.rect(X(d) + 0.1, Y(0.3), 0.9, 0.6, 0x5a3c3c); art.rect(X(d) + 0.9, Y(0.8), 0.6, 0.6, 0x5a3c3c); } }
  art.rect(X(-2.3), Y(3.6), pose === 2 ? 2.2 : 1.6, pose === 2 ? 1.1 : 0.6, 0xa8534a); art.rect(X(1.4), Y(2.6), 1.6, 0.8, 0xeda088);
  if (L.beard) art.rect(X(-2.8), Y(2.8), 2.8, 0.6, L.hair);
  // Mũ lưỡi trai, lưỡi chĩa về phía trước.
  art.part(mixHex(L.cap[2] as Hex, INK, 0.3), (p) => { p.poly([[X(-5), Y(-2)], [X(-4.6), Y(-4.8)], [X(-2.4), Y(-6.8)], [X(2.6), Y(-6.8)], [X(5.2), Y(-4.8)], [X(5.8), Y(-2)]], (i, j) => (j < Y(-5.2) && i < X(2) ? (L.cap[0] as Hex) : i > X(3.4) ? (L.cap[2] as Hex) : (L.cap[1] as Hex))); p.slab(X(-7), Y(-2.8), 8.6 * k, 1.5, 0.7, L.cap[0] as Hex); });
  // Vô lăng và bàn tay.
  const wx = (gen === 1 ? 14.6 : 12.4) - ox, wy = floor - 2.6;
  art.line(wx + 2.6, wy - 3.6, wx - 1.2, wy + 3.4, 0x3a3a44, 1.3); art.part(line, (p) => p.slab(wx + 1, wy - 2.6, 2.8, 2.4, 1, L.skin[0] as Hex)); art.line(wx + 3.8, wy - 1, X(-4), Y(9.6), L.shirt[0] as Hex, 1.8);
  // Vệt loá trên kính, tránh khuôn mặt.
  for (let i = 0; i < art.data.length; i++) if ((mask.data[i] as number) >>> 24 && (art.data[i] as number) >>> 24) px.data[i] = art.data[i] as number;
  return px;
}

/** `crowd`: số bóng đầu hành khách ngồi trong khoang, 0 khi khoang trống hoặc khi cảnh tự xếp người thật vào chỗ. */
export function paintBus(frame: number, gen: BusGen = 3, fleet: BusFleet = 'hs', crowd = 0): Px {
  const px = finePx(BUS_W, 82), b = BUS_BASE, S = BUS_BUILDS[gen], { body, line, roof, stripe } = COAT[fleet], e = S.end, shape = bodyShape(gen);
  F.shadow(px, (e + 4) / 2, b, e / 2, 4);
  // Đồ trên nóc: nắp thông gió, cục điều hòa, hộp pin thấp, đèn định vị.
  const box = (x: number, y: number, w: number, h: number, c: Hex): void => px.part(line, (p) => p.poly([[x + 1, y], [x + w - 1, y], [x + w, y + 1], [x + w, y + h], [x, y + h], [x, y + 1]], (_, j) => (j < y + 1.6 ? pale(c, 0.6) : c)));
  if (gen === 2) for (const x of [40, 96]) box(x, 5, 22, 5, 0xe9dfc8);
  if (gen === 3) { box(84, 2, 42, 8, 0xe6eaec); for (let i = 0; i < 5; i++) px.rect(90 + i * 6, 5, 3.4, 2.4, 0x9aa7b2); box(34, 6, 18, 4, 0xe9dfc8); }
  if (gen === 4) { box(40, 2, 34, 7, 0xe6eaec); box(100, 2, 40, 7, 0xe6eaec); for (const x0 of [45, 106]) for (let i = 0; i < 5; i++) px.rect(x0 + i * 5.6, 4.6, 3, 2.2, 0x9aa7b2); }
  if (gen === 5) { px.part(line, (p) => p.poly([[34, 8], [40, 3], [138, 3], [148, 8]], (_, j) => (j < 4.6 ? 0xffffff : 0xdfe6ea))); px.rect(42, 6.2, 98, 0.8, BRASS); }
  // Thân xe ba mảng sáng tối, nóc kem.
  const coat: Fill = (x, y) => (y < S.roof + 4 ? (y < S.roof + 1.4 ? 0xfffdf6 : roof) : y > 60 ? (body[2] as Hex) : y < 40 ? (body[0] as Hex) : x > e - 5 ? (body[2] as Hex) : (body[1] as Hex));
  px.part(line, (p) => p.poly(shape, coat));
  const clip = (draw: (p: Px) => void): void => { const mask = finePx(BUS_W, 82), art = finePx(BUS_W, 82); mask.poly(shape, 0xffffff); draw(art); for (let i = 0; i < art.data.length; i++) if ((mask.data[i] as number) >>> 24 && (art.data[i] as number) >>> 24) px.data[i] = art.data[i] as number; };
  if (fleet === 'hs') clip((p) => { p.rect(0, 40.4, e + 2, 2.2, stripe); p.rect(0, 58, e + 2, 1.4, stripe); if (gen >= 3) p.rect(0, 43.4, e + 2, 0.7, 0xfffaf0); });
  else clip((p) => { const x = e - 40; p.poly([[x - 4, 67], [x + 19, 13], [x + 31, 13], [x + 8, 67]], stripe); if (gen >= 3) p.poly([[x + 12, 67], [x + 35, 13], [x + 40, 13], [x + 17, 67]], gen >= 4 ? NAVY : 0x7fb0d2); p.rect(0, 58, e + 2, 1.4, gen >= 4 ? NAVY : stripe); p.rect(0, 40.4, 48, 1.4, stripe); });
  if (gen === 5) clip((p) => { p.rect(0, 56.2, e + 2, 0.9, BRASS); p.rect(20, 19, e, 0.7, BRASS); });
  if (gen === 2) px.rect(26, 13.6, e - 30, 0.8, body[3] as Hex);
  // Kính lái.
  const deep = gen >= 3, rim: Hex = gen >= 4 ? 0x2f3a48 : mixHex(line, 0x3a3a44, 0.4);
  px.part(rim, (p) => p.poly(windshield(gen), (i, j) => inside(i, j, 30, deep)));
  // Khoang khách: từng ô hoặc kính liền; bóng ghế và bóng đầu bên trong.
  const { x, y, w, h, step } = BUS_WINDOWS, last = x + (S.count - 1) * step + w, cell = (i: number): number => x + i * step;
  if (deep) px.part(rim, (p) => p.slab(x - 1, y - 2, last - x + 2, h + 3, gen >= 4 ? 2 : 1, (i, j) => inside(i, j, 27, true), undefined, 1, true));
  else for (let i = 0; i < S.count; i++) px.part(rim, (p) => p.slab(cell(i), y - 1.4, w, h + 1.6, 1.4, (a, j) => inside(a, j, 28, false), undefined, 1, true));
  for (let i = 0; i < S.count; i++) {
    if (i === BUS_DOOR.column) continue; const c = cell(i), glass = (p: Px): void => { p.slab(c + 11.6, y + 9, 5.6, h - 9, 1.6, deep ? 0x4d7f98 : 0x6f9fb4); };
    if (!deep) px.rect(c + 1, y + 4, w - 2, 0.8, rim); glass(px); if (crowd > 0 && (i * 5 + 2) % 7 < crowd && !(gen === 4 && i === 4)) { const hair = [0x3a2c2c, 0x4a352c, 0x2f2a36, 0x57402f][i % 4] as Hex, skin = 0xf0c7a0; px.part(mixHex(hair, INK, 0.4), (p) => { p.ellipse(c + 8.6, y + 7.4, 4.6, 4.8, hair); p.slab(c + 4, y + 12.6, 9.4, h - 12.6, 2, i % 2 ? 0xfffdf8 : 0x3d7eb8); p.ellipse(c + 7.6, y + 8.8, 3.9, 3.5, skin); }); px.poly([[c + 4, y + 4], [c + 13, y + 4], [c + 12.6, y + 7], [c + 9.6, y + 6.2], [c + 7, y + 6.8], [c + 4.2, y + 7.4]], hair); px.rect(c + 5.2, y + 8.4, 1, 1.6, 0x352b3a); px.rect(c + 8.4, y + 8.4, 1, 1.6, 0x352b3a); }
    if (deep) { px.rect(c + w + 0.4, y - 1, 1.2, h + 1, rim); px.tintPoly([[c + 2, y + h - 1], [c + 8, y - 1], [c + 11, y - 1], [c + 5, y + h - 1]], 0xffffff, 0.34); }
  }
  if (gen === 4) { const c = cell(4); px.part(rim, (p) => p.slab(c - 1, 15, w + 2, 51, 1.4, (i, j) => (j > 50 ? (body[1] as Hex) : inside(i, j, 34, true)))); px.rect(c + w / 2 - 0.4, 16, 1, 49, rim); for (const d of [-3, 2.4]) px.rect(c + w / 2 + d, 38, 0.9, 9, 0xe6edf0); }
  // Khoang hành lý gầm, nắp máy, ống xả.
  if (gen === 4) for (const [a, W] of [[74, 19], [94, 18]] as const) { px.slab(a, 55.4, W, 9, 1, null, body[3] as Hex, 0.7); px.rect(a + W / 2 - 2, 57, 4, 1, body[4] as Hex); }
  if (gen >= 2) for (let i = 0; i < 4; i++) px.rect(e - 9, 46 + i * 2.4, 6, 0.9, body[3] as Hex);
  if (gen < 5) px.part(INK_SOFT, (p) => p.slab(e - 1, 67, 5, 2.4, 1, 0x6f757c));
  // Bảng tuyến trên cao và bảng số hiệu bên thân.
  if (S.board) { const { x: X, y: Y, w: W, h: H } = S.board; px.part(line, (p) => p.slab(X, Y, W, H, 1, S.led ? 0x232b36 : 0xfffaf0)); if (gen === 5) px.slab(X, Y, W, H, 1, null, BRASS, 0.6); }
  else { px.part(INK_SOFT, (p) => p.slab(12, 42.6, 13, 6.6, 0.8, 0xe3c48f)); px.rect(14, 44.2, 9, 1, 0x8a5a34); px.rect(14, 46.6, 6.4, 0.9, 0x8a5a34); }
  { const { x: X, y: Y, w: W, h: H } = BUS_PLATE; px.slab(X, Y, W, H, 1.6, fleet === 'hs' ? 0xfffaf0 : 0xfffdf8, stripe, 0.7); if (fleet === 'hs') { px.poly([[X + 2, Y + 4.4], [X + 6.4, Y + 2], [X + 11, Y + 4.4], [X + 6.4, Y + 6.8]], stripe); px.rect(X + 4, Y + 6, 5, 2.6, stripe); px.rect(X + 10, Y + 4.6, 0.8, 4, BRASS); } else { px.poly([[X + 2, Y + 5], [X + 6.5, Y + 1.6], [X + 11, Y + 5]], stripe); px.rect(X + 3.2, Y + 5, 6.8, 4.2, stripe); px.rect(X + 4.4, Y + 6.6, 4.4, 1.2, 0xfffdf8); px.rect(X + 4.4, Y + 5.6, 1.4, 1, 0xfffdf8); } }
  if (gen === 5) { px.part(INK_SOFT, (p) => p.ellipse(120, 48.6, 5, 5, LEAF)); px.poly([[121.4, 44.6], [117.4, 49.4], [119.8, 49.4], [118.6, 52.8], [122.6, 47.8], [120.2, 47.8]], 0xfffdf6); }
  // Đèn pha, đèn hậu, phản quang, cản.
  if (gen === 5) { px.poly([[3.4, 50], [11, 48.4], [10, 51.4], [3.4, 53]], 0xfff6d0, line); px.rect(4, 54.4, 7, 0.8, 0x9fd0ff); } else if (gen === 4) px.slab(3.4, 51, 7.4, 4, 1.4, 0xfff6d0, line, 0.7); else px.ellipse(7, 54, 3, 3, 0xfff3c8, line);
  if (gen >= 4) for (const X of gen === 4 ? [18, 34, 80, 96, 150] : [30, 154]) px.slab(X, S.roof - 1.4, 3.4, 1.8, 0.8, AMBER);
  px.slab(e - 3, 51, 3, gen >= 4 ? 10 : 7, 1, 0xd9503f); for (const [d, c] of [[0, 0xd9503f], [3, 0xfffdf8]] as const) if (fleet === 'ktx') px.rect(e - 12 + d, 61.4, 3, 1.6, c);
  clip((p) => p.rect(0, 63.6, e + 2, 4, gen === 5 ? 0xdfe6ea : gen >= 3 ? (body[3] as Hex) : 0x8e8c92));
  // Gương chiếu hậu: gương vươn từ đời 2.
  if (gen >= 2 && gen < 5) px.curve([[11, 15], [4, 16], [2.6, 21]], rim, 1.2); px.part(rim, (p) => p.slab(gen === 1 ? 10 : gen === 5 ? 9 : 1, gen === 1 ? 33 : gen === 5 ? 30 : 21, 4, 7, 1.4, 0xc9dfe8));
  // Bánh: mâm sắt, rồi mâm sáng.
  for (const wx of [36, S.rear]) {
    const cy = b - 10; clip((p) => p.ellipse(wx, cy, 13, 12.4, 0x4a4650)); px.ellipse(wx, cy, 9.8, 9.8, 0x4d4a55, 0x33303a);
    const hub: Hex = gen <= 2 ? 0xaab2b8 : 0xe6ecef; px.ellipse(wx, cy, 5.6, 5.6, hub, 0x6f757c); if (gen === 5) px.ring(wx, cy, 5.4, 5.4, 0.7, BRASS);
    for (let k = 0; k < (gen <= 2 ? 4 : 5); k++) { const a = (k / (gen <= 2 ? 4 : 5) + frame / 20) * Math.PI * 2; if (gen <= 2) px.slab(wx + Math.cos(a) * 3.4 - 0.8, cy + Math.sin(a) * 3.4 - 0.8, 1.6, 1.6, 0.8, 0x6f757c); else px.line(wx + Math.cos(a) * 1.4, cy + Math.sin(a) * 1.4, wx + Math.cos(a) * 4.8, cy + Math.sin(a) * 4.8, 0x8d97a0, 1); }
    px.slab(wx - 1.2, cy - 1.2, 2.4, 2.4, 1.2, 0x8d97a0);
  }
  return crisp(px);
}

/** Cửa xe ở nấc 0 (đóng) – 6 (mở hết): đời 1 trượt ngang, đời 2 gập một cánh về trước, từ đời 3 hai cánh tự động. */
export function paintBusDoor(step: number, gen: BusGen = 3, fleet: BusFleet = 'hs'): Px {
  const { w, h, steps } = BUS_DOOR, px = finePx(w, h + 6), open = step / steps, { body, line } = COAT[fleet], y0 = gen === 1 ? 3 : 1, H = h - y0, rim: Hex = gen >= 4 ? 0x2f3a48 : line;
  px.part(line, (p) => p.slab(0.5, y0, w - 1, H, 1.4, body[1] as Hex)); px.rect(2, y0 + 1, w - 4, H - 2, (_, y) => (y > h - 13 ? 0x7d6252 : y > h - 15 ? 0xc29a6c : 0x54434e)); px.rect(4, y0 + 4, w - 8, 2, 0xfff1c4); px.rect(4, h - 8, w - 8, 1.6, 0xd9b27c); px.rect(w / 2 - 0.5, y0 + 7, 1, h - 26, 0xf6cf6b);
  const leaf = (x: number, W: number): void => { if (W < 1) return; px.part(rim, (p) => p.slab(x, y0 + 1, W, H - 2, 1, (_, y) => (y > h - 15 ? (body[1] as Hex) : y < y0 + 4 ? (body[0] as Hex) : (body[0] as Hex)), undefined, 1, true)); if (W > 4) { px.slab(x + 1.6, y0 + 5, W - 3.2, h - 24, 1, (i, j) => inside(i, j, 20, gen >= 3), rim, 0.5); px.rect(x + W - 2.6, h - 20, 1, 5, 0xe6edf0); } };
  if (gen === 1) leaf(2 + (w - 5) * open * 0.86, (w - 4) * (1 - open * 0.84)); else if (gen === 2) { const W = (w - 4) * (1 - open * 0.8); leaf(2, W); if (W > 8) px.rect(2 + W / 2 - 0.4, y0 + 2, 0.9, H - 4, rim); }
  else { const W = Math.max(1.6, ((w - 4) / 2) * (1 - open * 0.84)); leaf(2, W); leaf(w - 2 - W, W); }
  return px;
}

// --- Bến chờ ---------------------------------------------------------------------

export const STOP = { w: 160, h: 82, foot: 76, mid: 70 } as const;
/** Bến chờ theo năm giai đoạn khung trường. Chân bến ở dòng `foot`, tâm ở `mid`. */
export function paintBusStop(stage = 1, fleet: BusFleet = 'hs'): Px {
  const px = finePx(STOP.w, STOP.h), G = STOP.foot, sign: Hex = fleet === 'hs' ? 0xe5b33e : 0x4180b0;
  const pole = (x: number, top: number, w: number, c: Ramp): void => px.part(INK, (p) => p.slab(x, top, w, G - top, 1, (i) => (i < x + w * 0.4 ? pale(c[0] as Hex) : (c[1] as Hex)), undefined, 1, true));
  // Trụ biển báo: hình xe buýt trên nền xanh, dải màu của đội xe.
  const sx = [70, 18, 14, 12, 14][stage - 1] as number, st: Ramp = stage === 1 ? PAL.ri_sat : stage >= 4 ? PAL.xanh_than : R.steelBlue; F.shadow(px, sx + 2, G, 9, 2.4); pole(sx, G - 46, 3.4, st); px.part(INK, (p) => p.slab(sx - 5, G - 3, 13, 4, 1.4, stage >= 4 ? 0xa2a9b5 : R.stone[1]));
  px.part(INK, (p) => p.slab(sx - 10, G - 66, 23, 22, 3, (_, j) => (j < G - 64 ? 0x8fb9d2 : 0x4d86ab), undefined, 1, true)); px.slab(sx - 8, G - 50, 19, 4, 1, sign); px.part(0x2f5470, (p) => p.slab(sx - 6, G - 62, 15, 9.6, 1.6, 0xfffaf0)); for (const d of [-4.4, 0.6, 5]) px.rect(sx + d, G - 60, 3.2, 3.2, 0x8fb9d2); for (const d of [-3.4, 4.4]) px.slab(sx + d, G - 54, 2.6, 2.6, 1.3, 0x2f3a44); if (stage === 5) px.slab(sx - 10, G - 66, 23, 22, 3, null, BRASS, 0.8);
  if (stage === 1) return crisp(px);
  // Nhà chờ.
  const a = stage === 5 ? 36 : 32, z = [0, 118, 122, 126, 144][stage - 1] as number, W = z - a, steel: Ramp = stage === 2 ? R.steelBlue : stage === 3 ? R.metal : PAL.xanh_than, top = G - 58;
  px.tintPoly([[a - 2, G - 4], [z + 2, G - 4], [z + 4, G + 3], [a - 4, G + 3]], 0x4a3350, 0.16);
  if (stage >= 4) { for (let x = a + 2; x < z - 2; x += 0.5) for (let y = top + 8; y < G - 7; y += 0.5) px.veil(x, y, (x + y * 0.4) % 26 < 5 ? 0xffffff : 0xcfe8ef, (x + y * 0.4) % 26 < 5 ? 0.5 : 0.34); }
  else if (stage === 3) px.part(INK_SOFT, (p) => { p.slab(a + 2, top + 24, W - 4, 2, 1, steel[0] as Hex); p.slab(a + 2, G - 20, W - 4, 2, 1, steel[0] as Hex); });
  for (const x of [a, z - 3.4, ...(stage === 5 ? [(a + z) / 2 - 1.7] : [])]) pole(x, top + 4, 3.4, steel);
  // Ghế chờ.
  const seat = (x: number, w: number, c: Fill, legs: Hex): void => { px.part(INK, (p) => { for (const d of [3, w - 6]) p.slab(x + d, G - 11, 3, 10, 1, legs); p.slab(x, G - 14.6, w, 4.4, 1.6, c, undefined, 1, true); }); };
  const slat: Fill = (_, j) => (j < G - 13.2 ? pale(OAK[0]) : j > G - 12 ? OAK[2] : OAK[0]);
  if (stage === 2) seat(a + 14, 48, (_, j) => (j < G - 13 ? 0xf2ede2 : 0xc9c2b4), 0xa8a090); else if (stage < 5) { seat(a + 10, stage === 3 ? 46 : 52, slat, steel[2] as Hex); if (stage === 4) px.part(INK, (p) => { p.slab(a + 10, G - 24, 52, 2.6, 1, OAK[1]); p.slab(a + 10, G - 20, 52, 2.6, 1, OAK[1]); }); } else for (const x of [a + 9, (a + z) / 2 + 7]) seat(x, 38, slat, steel[2] as Hex);
  // Bảng giờ chạy, bảng điện tử, thùng rác.
  if (stage === 3) { px.part(INK, (p) => p.slab(z - 26, top + 13, 18, 24, 1.6, steel[1] as Hex)); px.slab(z - 24, top + 15, 14, 20, 0.8, 0xfffdf8); px.rect(z - 22, top + 17, 10, 1.6, sign); for (let i = 0; i < 5; i++) { px.rect(z - 22, top + 21 + i * 2.6, 3, 0.9, 0x5c6b78); px.rect(z - 18, top + 21 + i * 2.6, i % 2 ? 5 : 7, 0.9, 0xa9b4bd); } px.tintPoly([[z - 23, top + 34], [z - 17, top + 15], [z - 14, top + 15], [z - 20, top + 34]], 0xffffff, 0.5); }
  if (stage >= 4) { const X = stage === 5 ? (a + z) / 2 - 17 : z - 40; px.part(INK, (p) => p.slab(X, top + 11, 34, 13, 1.6, 0x232b36)); if (stage === 5) px.slab(X, top + 11, 34, 13, 1.6, null, BRASS, 0.7); for (let r = 0; r < 2; r++) { px.rect(X + 3, top + 14 + r * 4.4, 8, 1.6, AMBER); for (let i = 0; i < 4; i++) px.rect(X + 14 + i * 4, top + 14 + r * 4.4, 2.6, 1.6, r ? 0x8fd6a0 : AMBER); } px.rect(X + 6, top + 8, 1.2, 3, steel[1] as Hex); px.rect(X + 27, top + 8, 1.2, 3, steel[1] as Hex); }
  if (stage >= 3 && stage < 5) { const x = z + 2; F.shadow(px, x + 5, G, 7, 1.8); px.part(INK, (p) => { p.slab(x, G - 14, 10, 14, 1.8, 0x5f9a6a); p.slab(x - 0.8, G - 16, 11.6, 3.4, 1.4, 0x82b98c); }); }
  // Mái: tôn xanh, khung thép, kính viền đồng.
  if (stage === 2) px.part(INK, (p) => p.poly([[a - 6, top + 8], [a + 2, top - 3], [z - 2, top - 3], [z + 6, top + 8]], (x, y) => (y > top + 6 ? 0x3f7a62 : Math.floor(x / 4) % 2 ? 0x6fae90 : 0x82bda2)));
  else if (stage === 3) px.part(INK, (p) => p.poly([[a - 6, top + 7], [a - 2, top - 2], [z + 2, top - 2], [z + 6, top + 7]], (x, y) => (y > top + 5 ? (steel[2] as Hex) : y < top ? 0xffffff : Math.floor(x / 9) % 2 ? 0x8fb9d2 : 0xa4c8dc)));
  else { px.part(INK, (p) => p.poly([[a - 7, top + 6], [a - 1, top - 3], [z + 1, top - 3], [z + 7, top + 6]], (x, y) => ((x + y * 1.5) % 30 < 6 ? 0xf6fcfd : 0xbfdfe9))); px.part(INK, (p) => p.slab(a - 8, top + 5, W + 16, 3.4, 1.4, (_, j) => (j < top + 6.2 ? pale(steel[0] as Hex) : (steel[1] as Hex)), undefined, 1, true)); if (stage === 5) px.rect(a - 7, top + 7.4, W + 14, 1, BRASS); }
  if (stage >= 3) for (const x of stage === 5 ? [a + 14, (a + z) / 2 + 14] : [a + 24]) { px.part(INK_SOFT, (p) => p.slab(x, top + 8.6, 24, 2.2, 1, 0xfff6d8));  }
  if (stage === 5) { for (const [x, c] of [[a + 6, 0xe5b33e], [(a + z) / 2 + 4, 0x4180b0]] as const) px.slab(x, G - 0.4, W / 2 - 12, 2, 0.8, c); for (const x of [a - 13, z + 1]) { px.part(INK, (p) => { p.slab(x - 1, G - 9, 13, 10, 1.6, PAL.xanh_than[1] as Hex); }); px.rect(x, G - 7, 11, 0.9, BRASS); for (const [d, h, k] of [[2, 14, 0], [6, 18, 1], [9.4, 13, 0]] as const) px.part(INK_SOFT, (p) => p.ellipse(x + d, G - h, 3.6, 4.6, (PAL.la[k] as Hex))); } }
  return crisp(px);
}
/** Vạch sơn vàng dành cho xe buýt dưới lòng đường, mờ dần theo cấp thấp. 190 × 40. */
export function paintBusBay(stage: number): Px {
  const px = finePx(190, 40), c: Hex = stage === 1 ? 0xb9a878 : stage === 2 ? 0xd9b85c : 0xe5bf52, gap = stage === 1;
  for (let x = 6; x < 178; x += 12) { if (gap && (x / 6) % 5 === 1) continue; px.slab(x, 4, gap ? 7 : 9, 1.6, 0.6, c); px.slab(x - 3, 34, gap ? 7 : 9, 1.6, 0.6, c); }
  if (stage >= 2) { px.line(4, 5, 1, 34, c, 1.4); px.line(184, 5, 181, 34, c, 1.4); }
  return px;
}
