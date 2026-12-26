import { shadow } from './furniture';
import { INK, R } from './ramps';
import { soften } from './soften';
import { Px, ditherRamp, finePx, mixHex, type Hex, type Pt, type Ramp } from './px';

/** Xe đạp nhìn ngang, quay mặt sang phải. Bánh chạm đất ở `BIKE_BASE`, tâm khung ở `BIKE_X`. */
export const BIKE_X = 26;
export const BIKE_BASE = 40;
export const BIKE_COLORS: readonly Hex[] = [0xe0685c, 0x5f93c4, 0x77ad6a, 0xf0c05a, 0x9b82c0, 0x58a7a0, 0xeb9fb0];

export function paintBicycle(color: Hex, frame: number): Px {
  const px = finePx(52, 44);
  const line = mixHex(color, 0x3b2331, 0.6), tyre = 0x4d4a55, rim = 0xb9c2ca;
  shadow(px, BIKE_X, BIKE_BASE, 21, 3, 0.2);
  const y = BIKE_BASE - 9;
  for (const x of [BIKE_X - 13, BIKE_X + 13]) {
    for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2; px.dot(x + Math.cos(a) * 9, y + Math.sin(a) * 9, tyre); px.dot(x + Math.cos(a) * 8, y + Math.sin(a) * 8, rim); }
    for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI + (frame / 8) * Math.PI; px.line(x - Math.cos(a) * 7, y - Math.sin(a) * 7, x + Math.cos(a) * 7, y + Math.sin(a) * 7, 0xd4dade); }
    px.rect(x - 1, y - 1, 3, 3, 0x6b7078);
  }
  const frameOf: Pt[] = [[BIKE_X - 13, y], [BIKE_X + 1, y + 1], [BIKE_X + 10, y - 12], [BIKE_X - 5, y - 12]];
  px.path(frameOf, line, 3, true);
  px.path(frameOf, color, 2, true);
  px.path([[BIKE_X + 1, y + 1], [BIKE_X - 6, y - 15]], color, 2);
  px.path([[BIKE_X + 13, y], [BIKE_X + 9, y - 17]], color, 2);
  px.rect(BIKE_X - 11, y - 17, 9, 3, 0x5b4038); px.rect(BIKE_X - 10, y - 18, 7, 1, 0x7d5b4c);
  px.path([[BIKE_X + 9, y - 17], [BIKE_X + 12, y - 19], [BIKE_X + 13, y - 17]], 0x6b7078, 2);
  // Giỏ trước, yên sau.
  px.box(BIKE_X + 13, y - 17, 8, 7, (i, j) => ((i + j) % 2 ? 0xd9b98a : 0xb8925f), 0x8a6a48);
  px.rect(BIKE_X - 21, y - 11, 11, 2, 0x8e959e); px.line(BIKE_X - 18, y - 9, BIKE_X - 14, y, 0x8e959e);
  // Bàn đạp.
  const a = (frame / 8) * Math.PI * 2;
  px.line(BIKE_X + 1 - Math.cos(a) * 4, y + 2 - Math.sin(a) * 4, BIKE_X + 1 + Math.cos(a) * 4, y + 2 + Math.sin(a) * 4, 0x6b7078, 2);
  return soften(px, { blend: 30, line: 0.7, warmth: 0.04 });
}

/** Xe máy tay ga có chỗ cho hai người, quay mặt sang phải. */
export const MOTO_X = 34;
export const MOTO_BASE = 42;
export function paintMoto(ramp: Ramp, frame: number): Px {
  const px = finePx(70, 46);
  const b = MOTO_BASE, x = MOTO_X;
  shadow(px, x, b, 29, 3, 0.22);
  for (const wx of [-18, 19]) {
    px.ellipse(x + wx, b - 7, 7, 7, 0x4d4a55, 0x36333c);
    px.ellipse(x + wx, b - 7, 3.4, 3.4, R.metal[1]);
    const a = (frame / 4) * Math.PI;
    px.line(x + wx - Math.cos(a) * 3, b - 7 - Math.sin(a) * 3, x + wx + Math.cos(a) * 3, b - 7 + Math.sin(a) * 3, R.metal[3]);
  }
  const body = (u: number, v: number): Hex => ditherRamp([ramp[0] as Hex, ramp[1] as Hex, ramp[2] as Hex], (v - b + 24) / 9 + (u < x - 18 ? 0.4 : 0), u, v);
  px.part(INK, (p) => {
    p.poly([[x - 29, b - 21], [x - 6, b - 21], [x - 1, b - 9], [x - 9, b - 7], [x - 20, b - 12], [x - 28, b - 15]], body);
    p.poly([[x - 3, b - 10], [x + 12, b - 10], [x + 11, b - 6], [x - 6, b - 6]], ramp[2] as Hex);
    p.poly([[x + 9, b - 7], [x + 8, b - 29], [x + 13, b - 29], [x + 20, b - 15], [x + 14, b - 9]], body);
    p.poly([[x - 28, b - 25], [x - 7, b - 25], [x - 5, b - 21], [x - 28, b - 21]], 0x5b4a4c);
    p.rect(x - 33, b - 20, 4, 3, 0xe0685c);
  });
  px.rect(x - 26, b - 25, 17, 1, 0x7d696a);
  px.path([[x + 10, b - 29], [x + 6, b - 33]], 0x6b7078, 2);
  px.path([[x + 11, b - 30], [x + 13, b - 36]], 0x8e959e); px.rect(x + 11, b - 38, 4, 3, 0xb9d3dd);
  px.ellipse(x + 15, b - 25, 2.4, 2.4, 0xfff0b8, 0xc9a873);
  return soften(px, { line: 0.66 });
}

/** Xe máy điện học sinh: thân gọn, một yên, đèn tròn, giỏ trước. */
export const ESCOOTER_X = 28;
export const ESCOOTER_COLORS: readonly Hex[] = [0xf1ede4, 0x8fd0c2, 0xf2a9b6, 0xe5695c, 0x6f9ed6, 0xf2cd6a];
export function paintEScooter(color: Hex, frame: number): Px {
  const px = finePx(58, 46), b = MOTO_BASE, x = ESCOOTER_X;
  const [light, dark] = [mixHex(color, 0xffffff, 0.35), mixHex(color, 0x3b2331, 0.28)];
  shadow(px, x, b, 23, 3, 0.2);
  for (const wx of [-14, 15]) {
    px.ellipse(x + wx, b - 6, 6, 6, 0x4d4a55, 0x36333c);
    px.ellipse(x + wx, b - 6, 3, 3, 0xd4dade);
    const a = (frame / 4) * Math.PI;
    px.line(x + wx - Math.cos(a) * 3, b - 6 - Math.sin(a) * 3, x + wx + Math.cos(a) * 3, b - 6 + Math.sin(a) * 3, 0x8e959e);
  }
  const body = (_: number, v: number): Hex => (v < b - 17 ? light : v > b - 10 ? dark : color);
  px.part(INK, (p) => {
    p.poly([[x - 21, b - 20], [x - 4, b - 21], [x - 1, b - 8], [x - 8, b - 8], [x - 15, b - 13], [x - 21, b - 15]], body);
    p.poly([[x - 3, b - 9], [x + 9, b - 9], [x + 9, b - 6], [x - 4, b - 6]], dark);
    p.poly([[x + 7, b - 7], [x + 6, b - 27], [x + 10, b - 28], [x + 16, b - 14], [x + 11, b - 9]], body);
    p.poly([[x - 20, b - 24], [x - 6, b - 25], [x - 4, b - 21], [x - 20, b - 20]], 0x6a5250);
    p.rect(x - 23, b - 19, 3, 3, 0xe0685c);
  });
  px.rect(x - 18, b - 24, 11, 1, 0x8d7270);
  // Tia chớp trên thân xe cho biết là xe điện.
  px.path([[x - 11, b - 18], [x - 13, b - 15], [x - 10, b - 15], [x - 12, b - 12]], 0xf9c846);
  px.path([[x + 8, b - 27], [x + 4, b - 31]], 0x6b7078, 2);
  px.path([[x + 9, b - 28], [x + 10, b - 34]], 0x8e959e); px.ellipse(x + 10, b - 36, 2, 2, 0xb9d3dd, 0x6b7078);
  px.box(x + 11, b - 27, 8, 7, (i, j) => ((i + j) % 2 ? 0xd9b98a : 0xb8925f), 0x8a6a48);
  px.ellipse(x + 13, b - 17, 2, 2, 0xfff0b8, 0xc9a873);
  return soften(px, { line: 0.66 });
}

/** Xe buýt trường, đầu xe hướng sang trái để chữ trên thân luôn đọc xuôi. */
export const BUS_W = 168;
export const BUS_BASE = 76;
export const BUS_WINDOWS = { x: 30, y: 21, w: 19, h: 17, step: 21, count: 6 } as const;
export function paintBus(frame: number): Px {
  const px = finePx(BUS_W, 82);
  const b = BUS_BASE;
  const paint: Ramp = [0xffe39a, 0xfbd077, 0xf2bb59, 0xdb9c45], line = 0x8a5f3c;
  shadow(px, 84, b, 82, 4, 0.24);
  px.part(line, (p) => {
    p.poly([[6, 30], [10, 14], [16, 9], [158, 9], [163, 14], [163, 64], [160, 67], [6, 67], [3, 62], [3, 44]], (x, y) => ditherRamp(paint, 0.4 + (y - 10) / 26 + (x > 150 ? 0.5 : 0), x, y));
    p.poly([[14, 13], [18, 6], [154, 6], [160, 13]], 0xfff6e2);
  });
  px.rect(18, 7, 134, 1, 0xffffff);
  for (const x of [48, 100]) px.box(x, 3, 24, 4, 0xf3e4c4, line);
  // Sọc trắng xanh dọc thân.
  px.rect(5, 44, 157, 3, 0xfffaf0); px.rect(4, 47, 158, 3, 0x6fa3c7); px.rect(4, 50, 158, 1, 0x4f82a8);
  // Kính lái và cửa sổ.
  const glass = (x: number, y: number, w: number, h: number) => px.box(x, y, w, h, (i, j) => ((i - j + 200) % 17 < 4 ? 0xe4f3f7 : ditherRamp([0xb8dcea, 0x98c6da], (j - y) / h, i, j)), 0x6b5a5e);
  px.part(0x6b5a5e, (p) => p.poly([[8, 38], [12, 17], [25, 17], [25, 38]], (i, j) => ((i + j) % 15 < 4 ? 0xe4f3f7 : 0xa9d2e2)));
  const { x, y, w, h, step, count } = BUS_WINDOWS;
  for (let i = 0; i < count; i++) glass(x + i * step, y - 2, w, h + 2);
  // Đèn, cản, bánh.
  px.ellipse(6, 56, 3, 3, 0xfff6cc, line); px.rect(161, 53, 3, 7, 0xe0685c); px.rect(2, 63, 162, 4, 0x8e8c92);
  for (const wx of [36, 132]) {
    px.ellipse(wx, b - 10, 13, 12, 0x6a5a5c);
    px.ellipse(wx, b - 10, 10, 10, 0x4d4a55, 0x36333c); px.ellipse(wx, b - 10, 5, 5, R.metal[0], R.metal[3]);
    for (let k = 0; k < 3; k++) { const a = (k / 3 + frame / 12) * Math.PI * 2; px.dot(wx + Math.cos(a) * 3, b - 10 + Math.sin(a) * 3, R.metal[4]); }
  }
  return soften(px, { line: 0.7 });
}

/** Cửa lên xuống nằm ở ô cửa sổ thứ hai. `BUS_DOOR` tính từ góc trên trái thân xe. */
export const BUS_DOOR = { x: 49, y: 15, w: 23, h: 52, steps: 6, column: 1 } as const;
/** Cửa xe ở nấc 0 (đóng) – 6 (mở hết): hai cánh gập về hai bên, lộ khoang xe sáng đèn và bậc lên. */
export function paintBusDoor(step: number): Px {
  const { w, h, steps } = BUS_DOOR, px = finePx(w, h + 6), open = step / steps, wing = Math.max(2, Math.round((w - 4) / 2 * (1 - open * 0.78)));
  px.rect(0, 0, w, h, 0x8a5f3c); px.rect(1, 1, w - 2, h - 1, 0xf2bb59);
  px.rect(2, 2, w - 4, h - 3, (_, y) => (y > h - 15 ? 0x7d5a48 : y > h - 17 ? 0xb98a5e : 0x5d4650));
  px.rect(4, 6, w - 8, 3, 0xfff0b8); px.rect(Math.round(w / 2), 10, 1, h - 26, 0xf6cf6b);
  px.rect(4, h - 9, w - 8, 2, 0xd9b27c);
  for (const x of [2, w - 2 - wing]) {
    px.rect(x, 2, wing, h - 3, 0xf6cf7c); px.rect(x, 2, wing, 1, 0xfff0b8);
    if (wing > 3) { px.rect(x + 1, 5, wing - 2, h - 18, (i, j) => ((i - j + 200) % 15 < 3 ? 0xe4f3f7 : 0xa5d0e0)); px.rect(x + 1, h - 10, wing - 2, 6, 0xdb9c45); }
    px.rect(x === 2 ? x + wing - 1 : x, 2, 1, h - 3, 0x8a5f3c);
  }
  return px;
}

/** Biển trạm xe buýt trên vỉa hè. */
export function paintBusStop(): Px {
  const px = finePx(30, 66);
  shadow(px, 15, 61, 10, 3, 0.2);
  px.box(13, 18, 4, 43, R.steelBlue[1], INK); px.box(9, 59, 12, 4, R.stone[1], INK);
  px.part(INK, (p) => { p.rect(4, 2, 22, 20, 0x6fa3c7); p.rect(3, 3, 24, 18, 0x6fa3c7); });
  px.part(0x4f6f86, (p) => p.rect(8, 7, 14, 9, 0xfff3cf));
  px.rect(10, 9, 4, 3, 0x9fc6da); px.rect(16, 9, 4, 3, 0x9fc6da); px.dot(10, 16, 0x4d4a55); px.dot(11, 16, 0x4d4a55); px.dot(18, 16, 0x4d4a55); px.dot(19, 16, 0x4d4a55);
  return soften(px);
}

// --- Đồ chơi giờ ra chơi ----------------------------------------------------

export function paintShuttle(): Px {
  const px = finePx(9, 11);
  px.poly([[1, 0], [4, 1], [7, 0], [5, 6], [3, 6]], (x) => (x < 4 ? 0xffb3bd : 0xf28ba0));
  px.rect(3, 6, 3, 2, 0xf6cf6b); px.rect(2, 8, 5, 1, 0xc98e4a);
  return px;
}
export function paintBirdie(): Px {
  const px = finePx(7, 7);
  px.poly([[0, 0], [6, 0], [4, 4], [2, 4]], 0xffffff); px.rect(2, 4, 3, 2, 0xe0685c);
  return px;
}
export function paintBall(frame: number): Px {
  const px = finePx(12, 12);
  px.ellipse(5, 5, 4.6, 4.6, 0xfffdf6, 0x8d8490);
  const a = (frame / 4) * Math.PI * 2;
  px.rect(4 + Math.cos(a) * 2, 4 + Math.sin(a) * 2, 3, 3, 0x6a6472); px.dot(5 - Math.cos(a) * 3, 5 - Math.sin(a) * 3, 0x6a6472);
  return px;
}
export function paintPlane(): Px {
  const px = finePx(16, 10);
  px.part(0x8fa2b5, (p) => { p.poly([[1, 2], [14, 5], [5, 6]], 0xffffff); p.poly([[5, 6], [14, 5], [6, 9]], 0xd5e0ea); });
  return px;
}
/** Bàn ô ăn quan vẽ phấn trên sân: mười ô dân, hai ô quan và mấy viên sỏi. */
export function paintSquares(): Px {
  const px = finePx(48, 22);
  const chalk = 0xfffaf0;
  px.path([[10, 4], [40, 4], [36, 17], [6, 17]], chalk, 1, true); px.line(8, 11, 38, 11, chalk);
  for (let i = 1; i < 5; i++) px.line(10 + i * 6, 4, 6 + i * 6, 17, chalk);
  px.path([[10, 4], [4, 6], [2, 11], [6, 17]], chalk); px.path([[40, 4], [45, 6], [43, 14], [36, 17]], chalk);
  for (const [x, y, c] of [[13, 7, 0], [15, 8, 1], [20, 7, 2], [27, 8, 0], [33, 7, 1], [11, 14, 2], [17, 13, 0], [18, 14, 1], [30, 14, 2], [5, 10, 0], [41, 10, 1]] as const) px.rect(x, y, 2, 2, ([0xe0685c, 0x5f93c4, 0x8a7a72] as Hex[])[c] as Hex);
  return px;
}
