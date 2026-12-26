import { FLOOR_LINE, INSET, ROOM_H } from '../engine/worldLayout';
import { R } from './ramps';
import { hash2, mixHex, roundCorners, smoothNoise, type Hex, type Pt, type Px, type Ramp } from './px';

/**
 * Vỏ phòng: tường, sàn, chân tường, trần, thảm, cửa sổ.
 * Mọi mặt đều dựng trên lưới mịn: gạch bo góc, dải trang trí chạy liền quanh ba bức tường, chuyển sắc thành mảng mềm chứ không chấm nhiễu.
 */
export { FLOOR_LINE, INSET, ROOM_H };
export type FloorKind = 'tile' | 'wood' | 'cement' | 'check' | 'marble';

const DEEP = ROOM_H - FLOOR_LINE;
/** Bề dài thật của tường bên khi duỗi thẳng, để gạch hai mặt tường đều nhau. */
const LEN = 62;

/** Đồ kê sát vách phải đứng trọn trên sàn: kéo chỗ đặt vào trong mép sàn ở độ sâu ấy. Đồ trên kệ, trên bàn thì giữ nguyên. */
export function onFloor(px: Px, x: number, base: number, half: number): number {
  if (px.h !== ROOM_H || px.w < 200 || px.oy !== 0 || base <= FLOOR_LINE + 3) return x;
  const edge = INSET * Math.max(0, 1 - (base - FLOOR_LINE) / DEEP) + half;
  return Math.round(Math.max(edge, Math.min(px.w - edge, x)));
}
/** Điểm trên tường phải (hoặc trái): u = 0 sát tường sau, 1 sát người xem; h = độ cao tính từ sàn. */
export function wallPoint(w: number, side: 'left' | 'right', u: number, h: number): Pt {
  const x = side === 'right' ? w - INSET + INSET * u : INSET - INSET * u;
  return [x, FLOOR_LINE + DEEP * u - h * (1 + 0.42 * u)];
}
export const wallQuad = (w: number, side: 'left' | 'right', u0: number, u1: number, h0: number, h1: number): Pt[] =>
  [wallPoint(w, side, u0, h1), wallPoint(w, side, u1, h1), wallPoint(w, side, u1, h0), wallPoint(w, side, u0, h0)];

/** Bảng màu chuyển sắc tính sẵn: mỗi bậc của dải chia năm nấc. */
const steps = new Map<string, readonly Hex[]>();
let lastRamp: readonly Hex[] = [], lastSteps: readonly Hex[] = [];
function shades(ramp: readonly Hex[]): readonly Hex[] {
  // Cả mảng tường, mảng sân tô cùng một dải màu: so thẳng với dải vừa dùng, khỏi phải tra bảng cho từng điểm ảnh.
  if (ramp.length === lastRamp.length) {
    let i = 0;
    while (i < ramp.length && ramp[i] === lastRamp[i]) i++;
    if (i > 0 && i === ramp.length) return lastSteps;
  }
  const key = ramp.join();
  let list = steps.get(key);
  if (!list) steps.set(key, (list = Array.from({ length: (ramp.length - 1) * 5 + 1 }, (_, i) => mixHex(ramp[Math.floor(i / 5)] as Hex, ramp[Math.min(ramp.length - 1, Math.floor(i / 5) + 1)] as Hex, (i % 5) / 5))));
  lastRamp = ramp; lastSteps = list;
  return list;
}
/** Chọn màu theo độ đậm t (0 sáng, 1 tối). */
export function wash(ramp: readonly Hex[], t: number, ..._at: readonly number[]): Hex {
  const list = shades(ramp);
  return list[Math.max(0, Math.min(list.length - 1, Math.round(t * (list.length - 1))))] as Hex;
}

type Side = 'back' | 'left' | 'right';
/** Quét cả ba bức tường trong khoảng độ cao h0–h1. `s` là khoảng cách dọc theo chân tường, liền mạch qua hai góc phòng. */
function overWalls(px: Px, w: number, h0: number, h1: number, paint: (s: number, h: number, side: Side, u: number) => Hex | null): void {
  const q = 1 / px.k;
  for (let y = Math.max(0, FLOOR_LINE - h1); y < FLOOR_LINE - h0; y += q) for (let x = INSET; x < w - INSET; x += q) {
    const c = paint(x - INSET, FLOOR_LINE - y - q / 2, 'back', 0);
    if (c !== null) px.speck(x, y, c);
  }
  for (const side of ['left', 'right'] as const) for (let i = q / 2; i < INSET; i += q) {
    const u = i / INSET, x = side === 'left' ? INSET - i - q / 2 : w - INSET + i - q / 2, s = side === 'left' ? -u * LEN : w - INSET * 2 + u * LEN, scale = 1 + 0.42 * u, foot = FLOOR_LINE + DEEP * u;
    for (let y = Math.max(0, Math.ceil((foot - h1 * scale) * px.k) * q); y < foot - h0 * scale; y += q) {
      const c = paint(s, (foot - y - q / 2) / scale, side, u);
      if (c !== null) px.speck(x, y, c);
    }
  }
}
const dim = (c: Hex, side: Side): Hex => (side === 'back' ? c : mixHex(c, 0x7a5a5c, side === 'left' ? 0.13 : 0.06));
/** Viên gạch bo góc: trả về khoảng cách tới mép viên, âm là nằm ở mạch vữa. */
function brickEdge(a: number, b: number, w: number, h: number, r: number, joint: number): number {
  const x = Math.min(a, w - a) - joint / 2, y = Math.min(b, h - b) - joint / 2;
  return x < r && y < r ? r - Math.hypot(r - x, r - y) : Math.min(x, y);
}
const mod = (n: number, m: number): number => ((n % m) + m) % m;

// ---------------------------------------------------------------------------
// Tường và sàn
// ---------------------------------------------------------------------------

export function roomShell(px: Px, w: number, wall: Ramp, floor: Ramp, kind: FloorKind, wear = 0): void {
  const face = [wall[0], wall[1], wall[2]] as Hex[], side = [wall[1], wall[2], mixHex(wall[2] as Hex, wall[3] as Hex, 0.6)] as Hex[];
  // Tường: sáng ở giữa, dịu dần về góc trần. Hai tường bên ngả bóng hơn một chút.
  overWalls(px, w, 0, ROOM_H * 1.2, (s, h, at, u) => {
    const y = FLOOR_LINE - h;
    if (at === 'back') return wash(face, 0.06 + Math.max(Math.max(0, 0.9 - y / 48) * 0.5, Math.max(0, Math.abs(s / (w - INSET * 2) - 0.45) - 0.3) * 1.1), s, y);
    return wash(at === 'left' ? side : face, (at === 'left' ? 0.3 : 0.38) + (1 - u) * 0.3 + Math.max(0, 0.35 - y / 100) * 0.7, s, y);
  });
  floorOf(px, w, floor, kind, wear > 0.4);
  // Chân tường liền một dải quanh phòng, mép trên bắt sáng.
  const skirt = wall[3] as Hex, top = mixHex(wall[2] as Hex, 0xffffff, 0.35), line = mixHex(wall[4] as Hex, 0x5a4048, 0.35);
  overWalls(px, w, 0, 6, (_, h, at) => dim(h < 0.6 ? line : h > 4.8 ? top : h > 4.2 ? mixHex(skirt, wall[4] as Hex, 0.35) : skirt, at));
  // Nếp gấp hai góc phòng: một vệt bóng mảnh chứ không kẻ đen.
  const fold = mixHex(wall[3] as Hex, wall[4] as Hex, 0.3);
  for (const x of [INSET, w - INSET - 0.5]) px.rect(x, 0, 0.5, FLOOR_LINE - 6, fold);
  if (wear > 0.4) wearMarks(px, w, wall);
}

/** Mép các hàng gạch, tính từ chân tường ra phía người xem. */
const ROWS: Record<Exclude<FloorKind, 'cement'>, readonly number[]> = { check: [0, 8, 18, 30, 44, 60, DEEP + 12], tile: [0, 9, 20, 34, 52, DEEP + 1], wood: [0, 7, 15, 24, 34.5, 46, 59, DEEP + 1], marble: [0, 14, 32, 54, DEEP + 4] };

function floorOf(px: Px, w: number, floor: Ramp, kind: FloorKind, worn = false): void {
  const outline: Pt[] = [[INSET, FLOOR_LINE], [w - INSET, FLOOR_LINE], [w, ROOM_H], [0, ROOM_H]];
  const light = [mixHex(floor[0] as Hex, 0xffffff, 0.12), floor[0], floor[1]] as Hex[];
  if (kind === 'cement') {
    px.polyFine(outline, (x, y) => wash([floor[0], floor[1], floor[2]] as Hex[], 0.2 + smoothNoise(x / 38, y / 13, 8) * 0.55 + Math.max(0, 0.3 - (y - FLOOR_LINE) / 40), x, y));
    if (worn) for (const [a, b] of [[0.3, 14], [0.68, 34]] as const) px.curve([[w * a, FLOOR_LINE + b], [w * a + 12, FLOOR_LINE + b + 5], [w * a + 20, FLOOR_LINE + b + 4], [w * a + 31, FLOOR_LINE + b + 11]], mixHex(floor[2] as Hex, floor[3] as Hex, 0.6), 0.5);
    return;
  }
  const rows = ROWS[kind], across = Math.round(w / (kind === 'check' ? 26 : kind === 'tile' ? 28 : kind === 'wood' ? 58 : 48)), joint = kind === 'check' ? 0.5 : 0.7;
  const seam = kind === 'marble' ? mixHex(floor[1] as Hex, 0xc9973f, 0.42) : mixHex(floor[1] as Hex, floor[3] as Hex, kind === 'check' ? 0.42 : 0.62), deep = mixHex(floor[1] as Hex, floor[2] as Hex, 0.62);
  px.polyFine(outline, (x, y) => {
    const v = y - FLOOR_LINE, spill = INSET * (1 - v / DEEP), span = w - spill * 2;
    let row = 0;
    while (row < rows.length - 2 && v >= (rows[row + 1] as number)) row++;
    const top = rows[row] as number, high = (rows[row + 1] as number) - top, wide = span / across;
    const along = ((x - spill) / span) * across + (kind === 'wood' ? hash2(row, 4, 3) : 0), col = Math.floor(along), a = (along - col) * wide, b = v - top;
    const edge = brickEdge(a, b, wide, high, Math.min(2.4, high * 0.3), joint);
    if (edge < 0) return seam;
    const near = v / DEEP, shine = b < 1.4 && edge < 1.4;
    if (kind === 'check') { const c = mod(col + row, 2) === 0 ? wash(light, 0.1 + near * 0.5, x, y) : wash([floor[1], deep] as Hex[], 0.2 + near * 0.6, x, y); return shine ? mixHex(c, 0xffffff, 0.16) : c; }
    if (kind === 'tile') { const c = wash(light, 0.25 + hash2(col, row, 6) * 0.35 + near * 0.3, x, y); return shine ? mixHex(c, 0xffffff, 0.22) : c; }
    if (kind === 'wood') {
      const base = mixHex(floor[0] as Hex, floor[1] as Hex, 0.25 + hash2(col, row, 9) * 0.6 + near * 0.1), flow = mod(b / 2.6 + smoothNoise(a / 17 + col * 3, row * 5, 12) * 2.4, 1);
      return flow < 0.17 ? mixHex(base, floor[2] as Hex, 0.4) : shine ? mixHex(base, 0xffffff, 0.14) : base;
    }
    // Đá hoa: vân mây nhạt chảy liền qua nhiều viên, vệt sáng dọc phản chiếu đèn trần.
    const vein = Math.abs(smoothNoise(x / 34 + y / 60, y / 13, 21) - 0.5), glow = Math.abs(mod((x / w) * 4, 2) - 1), c = wash([floor[0], floor[1]] as Hex[], 0.2 + near * 0.5, x, y);
    return mixHex(vein < 0.01 ? mixHex(c, floor[2] as Hex, 0.55) : vein < 0.03 ? mixHex(c, floor[2] as Hex, 0.2) : c, 0xffffff, glow < 0.16 ? 0.32 : glow < 0.26 ? 0.2 : glow < 0.36 ? 0.09 : 0);
  });
}

/** Tường cũ: vết nứt mảnh, mảng vữa rơi lộ gạch, vệt ố nước. Chỉ có ở bậc 1, lên bậc 2 là trát lại hết. */
function wearMarks(px: Px, w: number, wall: Ramp): void {
  const crack = mixHex(wall[3] as Hex, wall[4] as Hex, 0.75);
  for (const [x, y] of [[w * 0.2, 13], [w * 0.72, 21], [w * 0.47, 58]] as const) { px.curve([[x, y], [x + 4, y + 6], [x + 2, y + 12], [x + 6, y + 19]], crack, 0.5); px.curve([[x + 4, y + 6], [x + 7, y + 8], [x + 11, y + 8]], crack, 0.5); }
  for (const [cx, cy, rx, ry] of [[w * 0.33, 88, 15, 9], [w - INSET - 15, 60, 10, 12]] as const) for (let y = cy - ry - 2; y <= cy + ry + 2; y += 0.5) for (let x = cx - rx - 2; x <= cx + rx + 2; x += 0.5) {
    const a = Math.atan2(y - cy, x - cx), d = Math.hypot((x - cx) / rx, (y - cy) / ry) + Math.sin(a * 3 + cx) * 0.08 + Math.sin(a * 5) * 0.05;
    if (d > 1 || x > w - INSET - 1 || y > FLOOR_LINE - 7) continue;
    if (d > 0.86) { px.speck(x, y, mixHex(wall[0] as Hex, 0xffffff, 0.3)); continue; }
    const row = Math.floor(y / 5.5), at = x + (row % 2) * 5.5, edge = brickEdge(mod(at, 11), mod(y, 5.5), 11, 5.5, 1, 0.9);
    px.speck(x, y, edge < 0 ? mixHex(R.cement[0], 0xffffff, 0.1) : mixHex(R.brick[0], R.brick[1], 0.2 + hash2(Math.floor(at / 11), row, 4) * 0.7));
  }
  for (const [x, len, half] of [[w * 0.13, 32, 5], [w * 0.6, 24, 4], [w * 0.87, 38, 5]] as const) for (let y = 0; y < len; y += 0.5) { const r = half * Math.sqrt(1 - y / len); for (let i = -r; i <= r; i += 0.5) px.tintPoly([[x + i, y], [x + i + 0.5, y], [x + i + 0.5, y + 0.5], [x + i, y + 0.5]], 0x8f7748, 0.16 * (1 - y / len)); }
}

/** Chân tường ốp cao: sơn một màu, ốp gạch bo góc, hoặc ốp gỗ vòm. Chạy liền qua cả ba bức tường. */
export function wainscot(px: Px, w: number, ramp: Ramp, kind: 'paint' | 'tile' | 'panel', height = 28): void {
  const from = 6, to = from + height, pale = (c: Hex, t: number) => mixHex(c, 0xfff6e6, t), joint = pale(ramp[0] as Hex, 0.42);
  const base = [pale(ramp[0] as Hex, 0.26), pale(mixHex(ramp[0] as Hex, ramp[1] as Hex, 0.5), 0.2), pale(ramp[1] as Hex, 0.14)] as Hex[];
  const face = (s: number, h: number): Hex => {
    if (kind === 'paint') return wash(base, 0.35 + ((to - h) / height) * 0.45, s, h);
    if (kind === 'tile') {
      const row = Math.floor((h - from) / 8.6), at = s + (mod(row, 2) * 15) / 2, col = Math.floor(at / 15), b = h - from - row * 8.6, edge = brickEdge(at - col * 15, b, 15, 8.6, 1.9, 0.9);
      if (edge < 0) return joint;
      const c = base[Math.floor(hash2(col, row, 3) * 2.6)] as Hex;
      return b > 6.4 && edge < 1.4 ? mixHex(c, 0xffffff, 0.35) : b < 1.8 && edge < 1.2 ? mixHex(c, ramp[2] as Hex, 0.4) : c;
    }
    // Ô gỗ có đầu vòm.
    const a = mod(s, 28), b = h - from, wood = mixHex(ramp[0] as Hex, ramp[1] as Hex, 0.5), half = 9, up = height - 7, x = Math.abs(a - 14), arch = up - half, inside = x < half && b > 4 && (b < arch || Math.hypot(x, b - arch) < half);
    if (a < 0.7) return ramp[2] as Hex;
    if (a < 1.4) return mixHex(ramp[0] as Hex, 0xffffff, 0.3);
    if (!inside) return wood;
    const rim = Math.min(half - (b < arch ? x : Math.hypot(x, b - arch)), b - 4);
    return rim < 0.9 ? (a < 14 || b > arch ? (ramp[2] as Hex) : mixHex(ramp[0] as Hex, 0xffffff, 0.35)) : mixHex(ramp[1] as Hex, ramp[2] as Hex, 0.3);
  };
  const rail = kind === 'panel' ? mixHex(ramp[0] as Hex, 0xffffff, 0.15) : 0xfffaf0;
  overWalls(px, w, from, to + 3.4, (s, h, side) => dim(h > to ? (h > to + 2.7 ? mixHex(rail, 0xffffff, 0.6) : h < to + 0.7 ? mixHex(rail, ramp[2] as Hex, 0.55) : rail) : face(s, h), side));
}

/** Dải hoa chạy quanh tường: nền màu, mép dưới lượn sóng, mỗi nhịp một bông hoa năm cánh. */
export function frieze(px: Px, w: number, accent: Ramp): void {
  const low = 89, high = 97, band = mixHex(accent[1] as Hex, 0xfff6e6, 0.2), edge = mixHex(accent[2] as Hex, accent[3] as Hex, 0.3);
  overWalls(px, w, low - 3, high, (s, h, side) => {
    const wave = low - 1 + Math.abs(Math.sin((s / 9) * Math.PI)) * -1.8 + 0.6;
    if (h < wave) return null;
    const a = mod(s, 18) - 9, b = h - (low + 4), r = Math.hypot(a, b), petal = 2.3 + Math.cos(Math.atan2(b, a) * 5) * 0.8;
    const c = r < 0.9 ? 0xf6b93b : r < petal ? 0xfffaf0 : Math.hypot(mod(s + 9, 18) - 9, b) < 0.8 ? 0xfff0cf : h > high - 0.8 || h < wave + 0.7 ? edge : h > high - 1.6 ? mixHex(band, 0xffffff, 0.4) : band;
    return dim(c, side);
  });
}
/** Giấy dán tường hoa nhí của bậc cao. */
export function wallpaper(px: Px, w: number, from: number, wall: Ramp, accent: Ramp): void {
  const petal = mixHex(wall[1] as Hex, accent[1] as Hex, 0.42), leaf = mixHex(wall[1] as Hex, accent[2] as Hex, 0.3);
  overWalls(px, w, from, 86, (s, h, side) => {
    const row = Math.floor(h / 15), a = mod(s + mod(row, 2) * 10, 20) - 10, b = mod(h, 15) - 7.5, r = Math.hypot(a, b);
    return r < 0.7 ? dim(0xf3cf7a, side) : r < 1.9 + Math.cos(Math.atan2(b, a) * 5) * 0.7 ? dim(petal, side) : (Math.hypot((a - 3.2) / 1.6, (b + 2.6) / 0.8) < 1 || Math.hypot((a + 3.2) / 1.6, (b + 2.6) / 0.8) < 1) ? dim(leaf, side) : null;
  });
}

// ---------------------------------------------------------------------------
// Trần, thảm
// ---------------------------------------------------------------------------

/** Trần thạch cao có hộp đèn âm; `glow` thêm dải đèn hắt màu dịu dưới mép trần. */
export function ceiling(px: Px, w: number, glow: Hex | null): void {
  px.polyFine([[0, 0], [w, 0], [w - 12, 11], [12, 11]], (x, y) => wash([0xfdfbf6, 0xf1efec, 0xe4e2e4], 0.1 + (y / 11) * 0.6, x, y));
  for (const u of [0.14, 0.32, 0.62, 0.8]) {
    const x = Math.round(12 + (w - 24) * u);
    px.poly([[x - 2, 2], [x + 20, 2], [x + 18, 8], [x, 8]], 0xfffbe2, 0xd9cfc4);
    // Quầng sáng ba lớp, càng xuống càng loang.
    for (const [spread, long] of [[3, 14], [8, 22], [14, 32]] as const) px.tintPoly(roundCorners([[x - 1, 12], [x + 19, 12], [x + 19 + spread, 12 + long], [x - 1 - spread, 12 + long]], 6), 0xfffbdc, 0.13);
  }
  px.rect(12, 11, w - 24, 2, 0xefece8); px.rect(12, 13, w - 24, 0.5, 0xc9bfc0);
  if (glow !== null) for (let y = 13.5; y < 30; y += 2) px.tintPoly([[INSET, y], [w - INSET, y], [w - INSET, y + 2], [INSET, y + 2]], glow, 0.42 * (1 - (y - 13.5) / 17));
}

/** Thảm trải giữa phòng theo phối cảnh: viền vàng, hoa văn hoa nhí, tua rua hai đầu. */
export function carpet(px: Px, w: number, ramp: Ramp): void {
  const top = FLOOR_LINE + 10, bottom = ROOM_H - 5, l = (b: number) => w * (0.24 - 0.08 * b), wide = (b: number) => w - l(b) * 2;
  const quad = roundCorners([[l(0), top], [w - l(0), top], [w - l(1), bottom], [l(1), bottom]], 5), body = mixHex(ramp[1] as Hex, 0xfff0e0, 0.14), dark = mixHex(ramp[1] as Hex, ramp[2] as Hex, 0.55);
  px.poly(quad.map(([x, y]) => [x, y + 1] as Pt), mixHex(ramp[3] as Hex, R.gold[3], 0.5));
  px.polyFine(quad, (x, y) => {
    const b = (y - top) / (bottom - top), a = (x - l(b)) / wide(b), ex = Math.min(a, 1 - a) * wide(b), ey = Math.min(y - top, bottom - y) * 1.4, e = Math.min(ex, ey);
    if (e < 2.4) return R.gold[1]; if (e < 3) return R.gold[3]; if (e > 6 && e < 7) return R.gold[1];
    const row = Math.floor(b * 5), u = mod(a * 11 + mod(row, 2) * 0.5, 1) - 0.5, v = mod(b * 5, 1) - 0.5, r = Math.hypot(u * 1.5, v * 1.1);
    return e < 7 ? dark : r < 0.09 ? R.gold[0] : r < 0.24 + Math.cos(Math.atan2(v, u) * 4) * 0.07 ? mixHex(body, 0xfff4dc, 0.45) : body;
  });
}
/** Thảm cao su chống trượt cho phòng ướt. */
export function mat(px: Px, w: number, ramp: Ramp): void {
  const quad = roundCorners([[w * 0.3, FLOOR_LINE + 18], [w * 0.7, FLOOR_LINE + 18], [w * 0.74, FLOOR_LINE + 37], [w * 0.26, FLOOR_LINE + 37]], 4);
  px.poly(quad.map(([x, y]) => [x, y + 1.5] as Pt), ramp[3] as Hex);
  px.polyFine(quad, (_, y) => (mod(y - FLOOR_LINE, 4.5) < 1 ? (ramp[2] as Hex) : Math.min(y - FLOOR_LINE - 18, FLOOR_LINE + 37 - y) < 1.5 ? (ramp[0] as Hex) : (ramp[1] as Hex)));
}

// ---------------------------------------------------------------------------
// Cửa sổ, rèm
// ---------------------------------------------------------------------------

/** Cảnh ngoài cửa sổ: trời chuyển sắc, mây bông, lùm cây tròn. Tọa độ tính từ góc trên trái ô kính. */
export function outdoors(x: number, y: number, w: number, h: number, view: 'tree' | 'sky'): Hex {
  if (view === 'tree') {
    let best = -1;
    for (let i = -1; i * 7.5 < w + 8; i++) for (let row = 0; row < 3; row++) {
      const cx = i * 7.5 + (row % 2) * 3.6 + hash2(i, row, 5) * 2, cy = h * (0.56 + row * 0.2) + hash2(row, i, 8) * 3, r = 5.4 + hash2(i, row, 2) * 1.6, d = Math.hypot(x - cx, y - cy);
      if (d < r) best = (y - cy) / r + (x - cx) / r * 0.4 + 2;
    }
    if (best < 0 && y > h * 0.6) best = 2.6;
    if (best >= 0) return best < 1.45 ? R.leaf[0] : best < 2.25 ? R.leaf[1] : mixHex(R.leaf[1], R.leaf[2], 0.7);
  }
  for (const [cx, cy, s] of [[w * 0.3, h * 0.24, 1], [w * 0.82, h * 0.42, 0.8]] as const) for (const [dx, dy, r] of [[0, 0, 4], [-4, 1.4, 2.7], [4.2, 1.2, 3]] as const) if (Math.hypot(x - cx - dx * s, (y - cy - dy * s) * 1.15) < r * s) return 0xffffff;
  return wash([0xa9dcf0, 0xc4e8f4, 0xe6f6f4], 0.1 + (y / h) * 0.8, x, y);
}
/** Khung cửa có đố dọc đố ngang; trả về màu khung, hoặc `null` nếu là ô kính. */
function sash(a: number, b: number, w: number, h: number, frame: Ramp): Hex | null {
  const x = Math.min(a, w - a), y = Math.min(b, h - b), edge = x < 2.4 && y < 2.4 ? 2.4 - Math.hypot(2.4 - x, 2.4 - y) : Math.min(x, y);
  if (edge < 0) return -1;
  if (edge < 0.7) return mixHex(frame[3] as Hex, 0x5a4048, 0.4);
  if (edge < 2.6) return (a < 2.6 || b < 2.6 ? mixHex(frame[0] as Hex, 0xffffff, 0.25) : frame[1]) as Hex;
  if (edge < 3.1) return frame[2] as Hex;
  const mid = Math.abs(a - w / 2), bar = Math.abs(b - h * 0.32);
  return mid < 0.8 || bar < 0.8 ? (frame[1] as Hex) : mid < 1.2 || bar < 1.2 ? (frame[2] as Hex) : null;
}
/** Quét một ô trên tường bên theo tọa độ điểm ảnh thật: `a` dọc theo tường, `b` từ mép trên xuống. */
export function onSide(px: Px, w: number, side: 'left' | 'right', u0: number, u1: number, h0: number, h1: number, paint: (a: number, b: number, wide: number, high: number) => Hex | null): void {
  const q = 1 / px.k, wide = (u1 - u0) * INSET;
  for (let i = u0 * INSET + q / 2; i < u1 * INSET; i += q) {
    const u = i / INSET, scale = 1 + 0.42 * u, foot = FLOOR_LINE + DEEP * u, x = side === 'left' ? INSET - i - q / 2 : w - INSET + i - q / 2;
    for (let y = Math.ceil((foot - h1 * scale) / q) * q; y < foot - h0 * scale; y += q) { const c = paint(i - u0 * INSET, h1 - (foot - y - q / 2) / scale, wide, h1 - h0); if (c !== null) px.speck(x, y, c); }
  }
}
export function sideWindow(px: Px, w: number, side: 'left' | 'right', u0: number, u1: number, h0: number, h1: number, view: 'tree' | 'sky' = 'tree', blinds = false): void {
  onSide(px, w, side, u0, u1, h0, h1, (a, b, W, H) => {
    const f = sash(a, b, W, H, R.steelBlue);
    if (f === -1) return null;
    if (f !== null) return f;
    if (blinds && mod(b, 5) < 1.6) return mod(b, 5) < 0.7 ? 0xf3f5f7 : R.steelBlue[1];
    const glint = mod(a * 2.4 + b * 0.5, 26) < 3.2, c = outdoors(a, b, W, H, view);
    return glint ? mixHex(c, 0xffffff, 0.45) : c;
  });
  // Bậu cửa nhô ra, đỡ phía dưới khung.
  onSide(px, w, side, Math.max(0, u0 - 0.03), Math.min(1, u1 + 0.03), h0 - 3.5, h0, (_, b) => (b < 0.8 ? 0xffffff : b < 2.6 ? R.steelBlue[0] : R.steelBlue[3]));
}
export function backWindow(px: Px, x: number, y: number, w: number, h: number): void {
  px.slab(x - 3, y - 3, w + 6, h + 6, 2.6, (i, j) => { const f = sash(i - x + 3, j - y + 3, w + 6, h + 6, R.steelBlue); if (f !== null) return f === -1 ? null : f; const c = outdoors(i - x, j - y, w, h, 'tree'); return mod((i - x) * 1.1 + (j - y), 44) < 5 ? mixHex(c, 0xffffff, 0.4) : c; }, undefined, 1, true);
  px.slab(x - 5, y + h + 3, w + 10, 4, 1.5, R.steelBlue[0], mixHex(R.steelBlue[3], 0x5a4048, 0.3), 0.5);
}

/** Tấm rèm trên tường bên: nếp gấp mềm, gấu lượn sóng. */
export function drape(px: Px, w: number, side: 'left' | 'right', u0: number, u1: number, h0: number, h1: number, ramp: Ramp): void {
  onSide(px, w, side, u0, u1, h0, h1, (a, b, W, H) => {
    const fold = Math.sin((a / W) * Math.PI * 5 + b / 26), hem = H - 1.4 + Math.sin((a / W) * Math.PI * 5) * 1.2;
    if (b > hem) return null;
    return a < 0.5 || a > W - 0.5 || b > hem - 0.6 ? (ramp[3] as Hex) : fold > 0.45 ? mixHex(ramp[0] as Hex, 0xffffff, 0.12) : fold > -0.4 ? (ramp[1] as Hex) : mixHex(ramp[1] as Hex, ramp[2] as Hex, 0.75);
  });
}
export function curtains(px: Px, w: number, ramp: Ramp): void {
  drape(px, w, 'right', 0.02, 0.24, 19, 84, ramp); drape(px, w, 'right', 0.76, 0.98, 19, 84, ramp);
  // Diềm rèm vỏ sò phía trên.
  onSide(px, w, 'right', 0, 1, 77, 88, (a, b, W) => { const n = Math.abs(Math.sin((a / W) * Math.PI * 4)), end = 7 + n * 3.6; return b > end ? null : b > end - 0.7 ? (ramp[3] as Hex) : b < 1 ? mixHex(ramp[0] as Hex, 0xffffff, 0.35) : b < 2.2 ? (ramp[2] as Hex) : n > 0.55 ? (ramp[0] as Hex) : (ramp[1] as Hex); });
}

/** Một dải màu trơn chạy liền quanh ba bức tường. */
export function stripe(px: Px, w: number, h0: number, h1: number, accent: Ramp): void {
  overWalls(px, w, h0, h1, (_, h, side) => dim(h > h1 - 0.7 ? mixHex(accent[1] as Hex, 0xffffff, 0.3) : mixHex(accent[1] as Hex, accent[2] as Hex, 0.4), side));
}

/** Hàm màu cho mảng tường gạch bo góc xây so le; `tone` chọn màu từng viên theo cột và hàng. */
export const brickwork = (x0: number, y0: number, wide: number, high: number, joint: Hex, tone: (col: number, row: number) => Hex, stagger = 0.5): ((x: number, y: number) => Hex) => (x, y) => {
  const row = Math.floor((y - y0) / high), at = x - x0 + mod(row, 2) * wide * stagger, col = Math.floor(at / wide), b = y - y0 - row * high, edge = brickEdge(at - col * wide, b, wide, high, Math.min(1.8, high * 0.28), Math.min(1, high * 0.14));
  if (edge < 0) return joint;
  const c = tone(col, row);
  return b < 1.3 && edge < 1.2 ? mixHex(c, 0xffffff, 0.28) : high - b < 1.2 && edge < 1 ? mixHex(c, 0x7a5a5c, 0.14) : c;
};
/** Gạch men vuông bo góc ốp quanh ba bức tường; `skip` là viên đã rụng. */
export function ceramic(px: Px, w: number, h0: number, h1: number, tone: (col: number, row: number) => Hex | null, joint: Hex, size = 10): void {
  overWalls(px, w, h0, h1, (s, h, side) => {
    const col = Math.floor(s / size), row = Math.floor((h1 - h) / size), c = tone(col, row), b = h1 - h - row * size, edge = brickEdge(s - col * size, b, size, size, 1.8, 0.8);
    if (c === null) return null;
    return dim(edge < 0 ? joint : b < 1.7 && edge < 1.5 ? mixHex(c, 0xffffff, 0.5) : c, side);
  });
}
/** Nền gạch vuông bo góc của tầng trệt, mạch nghiêng theo phối cảnh; các gian cạnh nhau khớp hàng. */
export function paving(px: Px, x0: number, y0: number, w: number, h: number, rows: readonly number[], size: number, slant: number, ramp: Ramp, seed = 0, wrap = 0): void {
  const joint = mixHex(ramp[1] as Hex, ramp[3] as Hex, 0.5), tones = [mixHex(ramp[0] as Hex, 0xffffff, 0.12), ramp[0], ramp[1]] as Hex[];
  px.slab(x0, y0, w, h, 0, (x, y) => {
    const v = y - y0;
    let row = 0;
    while (row < rows.length - 2 && v >= (rows[row + 1] as number)) row++;
    const top = rows[row] as number, high = (rows[row + 1] as number) - top, at = x - v * slant, col = Math.floor(at / size), edge = brickEdge(at - col * size, v - top, size, high, Math.min(2.4, high * 0.28), 0.8);
    if (edge < 0) return joint;
    const c = wash(tones, 0.15 + hash2((wrap ? mod(col, wrap) : col) + seed, row, 6) * 0.4 + (v / h) * 0.3, 0, y);
    return v - top < 1.4 && edge < 1.3 ? mixHex(c, 0xffffff, 0.22) : c;
  }, undefined, 1, true);
}

/** Mảng lam gỗ đứng trên tường sau: nan sáng, khe tối, viền chỉ đồng nếu có. */
export function slats(px: Px, x0: number, x1: number, top: number, low: number, ramp: Ramp, brass = false): void {
  px.slab(x0, top, x1 - x0, low - top, 0, (x, y) => { const a = mod(x - x0, 5); return a < 1 ? mixHex(ramp[2] as Hex, ramp[3] as Hex, 0.55) : a < 2 ? mixHex(ramp[0] as Hex, 0xffffff, 0.25) : a > 4 ? (ramp[1] as Hex) : y < top + 3 ? mixHex(ramp[1] as Hex, ramp[2] as Hex, 0.5) : (ramp[0] as Hex); }, undefined, 1, true);
  if (brass) { for (const x of [x0 - 1, x1 - 0.5]) px.rect(x, top, 1.5, low - top, 0xe9c66a); px.rect(x0 - 1, top, x1 - x0 + 2, 1.5, 0xf7e192); }
}
