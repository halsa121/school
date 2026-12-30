import { shadow } from './furniture';
import { INK, R } from './ramps';
import { crisp } from './crisp';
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
  return crisp(px, { blend: 30 });
}

/** Xe máy tay ga có chỗ cho hai người, quay mặt sang phải. */
export const MOTO_X = 35;
export const MOTO_BASE = 42;
export function paintMoto(ramp: Ramp, frame: number): Px {
  const px = finePx(72, 46);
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
  return crisp(px);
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
  return crisp(px);
}

export * from './buses';

// --- Đồ chơi giờ ra chơi ----------------------------------------------------

export function paintShuttle(): Px {
  const px = finePx(9, 11);
  px.poly([[1, 0], [4, 1], [7, 0], [5, 6], [3, 6]], (x) => (x < 4 ? 0xffb3bd : 0xf28ba0));
  px.rect(3, 6, 3, 2, 0xf6cf6b); px.rect(2, 8, 5, 1, 0xc98e4a);
  return px;
}
export function paintBirdie(): Px {
  const px = finePx(9, 8);
  px.part(0x8d8490, (p) => p.poly([[1, 1], [7, 1], [5, 5], [3, 5]], (x) => (Math.round(x * 2) % 4 ? 0xffffff : 0xdfe6ee))); px.part(0x8f3d3a, (p) => p.slab(2.5, 4.5, 3.5, 2.5, 1, 0xe0685c));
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
