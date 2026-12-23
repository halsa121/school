import { INK, INK_SOFT, R } from './ramps';
import { Px, ditherRamp, foliage, hash2, mixHex, smoothNoise, type Hex, type Pt, type Ramp } from './px';

import { FLOOR_LINE, INSET, ROOM_H } from '../engine/worldLayout';
export { FLOOR_LINE, INSET, ROOM_H };

export type FloorKind = 'tile' | 'wood' | 'cement' | 'check' | 'marble';

/** Điểm trên tường phải (hoặc trái): u = 0 sát tường sau, 1 sát người xem; h = độ cao tính từ sàn. */
export function wallPoint(w: number, side: 'left' | 'right', u: number, h: number): Pt {
  const x = side === 'right' ? w - INSET + INSET * u : INSET - INSET * u;
  return [x, FLOOR_LINE + (ROOM_H - FLOOR_LINE) * u - h * (1 + 0.42 * u)];
}
export const wallQuad = (w: number, side: 'left' | 'right', u0: number, u1: number, h0: number, h1: number): Pt[] =>
  [wallPoint(w, side, u0, h1), wallPoint(w, side, u1, h1), wallPoint(w, side, u1, h0), wallPoint(w, side, u0, h0)];

type Tones = readonly [Hex, Hex, Hex, Hex, Hex];

export function roomShell(px: Px, w: number, wall: Ramp, floor: Ramp, kind: FloorKind, wear = 0): void {
  const dark = mixHex(wall[4] as Hex, INK_SOFT, 0.35);
  // Tường sau: sáng ở giữa, tối dần về góc trần.
  px.rect(0, 0, w, FLOOR_LINE, (x, y) => ditherRamp([wall[0], wall[1], wall[2]] as Hex[], Math.max(0, 0.95 - y / 46) * 0.75 + Math.abs(x / w - 0.45) * 0.55, x, y));
  const left: Pt[] = [[0, 0], [INSET, 0], [INSET, FLOOR_LINE], [0, ROOM_H]];
  const right: Pt[] = [[w, 0], [w - INSET, 0], [w - INSET, FLOOR_LINE], [w, ROOM_H]];
  px.poly(left, (x, y) => ditherRamp([wall[1], wall[2], wall[3]] as Hex[], 0.25 + (1 - x / INSET) * 0.35 + Math.max(0, 0.4 - y / 90), x, y));
  px.poly(right, (x, y) => ditherRamp([wall[0], wall[1], wall[2]] as Hex[], 0.3 + ((x - w + INSET) / INSET) * 0.3 + Math.max(0, 0.4 - y / 90), x, y));
  // Sàn phối cảnh.
  const floorPoly: Pt[] = [[INSET, FLOOR_LINE], [w - INSET, FLOOR_LINE], [w, ROOM_H], [0, ROOM_H]];
  px.poly(floorPoly, (x, y) => ditherRamp([floor[0], floor[1], floor[2]] as Hex[], 0.85 - (y - FLOOR_LINE) / 62 + hash2(x >> 3, y >> 2, 3) * 0.12, x, y));
  const seam = floor[3] as Hex;
  // Ô phối cảnh chứa một điểm trên sàn: dùng cho sàn ô cờ và đá hoa.
  const cell = (x: number, y: number, across: number, depths: readonly number[]): [number, number] => {
    const t = (y - FLOOR_LINE) / (ROOM_H - FLOOR_LINE), side = INSET * (1 - t);
    return [Math.floor(((x - side) / (w - side * 2)) * across), depths.findIndex((d) => y - FLOOR_LINE < d)];
  };
  if (kind === 'check') px.poly(floorPoly, (x, y) => { const [i, j] = cell(x, y, Math.round(w / 22), [8, 18, 30, 44, 60, 90]); return ((i + j) % 2 ? ditherRamp([floor[2], floor[3]] as Hex[], (y - FLOOR_LINE) / 90, x, y) : ditherRamp([floor[0], floor[1]] as Hex[], (y - FLOOR_LINE) / 80, x, y)) as Hex; });
  if (kind === 'marble') {
    px.poly(floorPoly, (x, y) => {
      const [i, j] = cell(x, y, Math.round(w / 38), [13, 31, 53, 90]), slant = x * 0.55 + y * 1.5 + smoothNoise(x / 11, y / 6, 21) * 26 + hash2(i, j, 8) * 90, vein = ((slant % 58) + 58) % 58;
      // Mặt đá bóng: vệt sáng dọc của đèn trần phản chiếu xuống.
      const shine = Math.abs(((x / w) * 4) % 2 - 1) < 0.22;
      return (vein < 1.1 ? floor[3] : vein < 3 || (vein > 24 && vein < 25) ? floor[2] : shine ? mixHex(floor[0] as Hex, 0xffffff, 0.45) : ditherRamp([floor[0], floor[1]] as Hex[], 0.25 + (y - FLOOR_LINE) / 110, x, y)) as Hex;
    });
    for (const d of [13, 31, 53]) { const spread = (INSET * d) / (ROOM_H - FLOOR_LINE); for (let x = INSET - spread; x < w - INSET + spread; x++) px.tint(Math.round(x), FLOOR_LINE + d, 0xb0761f, 0.5); }
    const cols = Math.round(w / 38);
    for (let i = 1; i < cols; i++) for (let y = FLOOR_LINE; y < ROOM_H; y++) { const side = INSET * (1 - (y - FLOOR_LINE) / (ROOM_H - FLOOR_LINE)); px.tint(Math.round(side + ((w - side * 2) * i) / cols), y, 0xb0761f, 0.4); }
  }
  if (kind === 'tile' || kind === 'wood') {
    const rows = kind === 'tile' ? [9, 20, 34, 52] : [6, 13, 21, 30, 40, 50, 61];
    for (const d of rows) {
      const spread = (INSET * d) / (ROOM_H - FLOOR_LINE);
      for (let x = INSET - spread; x < w - INSET + spread; x++) px.tint(Math.round(x), FLOOR_LINE + d, seam, 0.55);
    }
  }
  if (kind === 'tile') {
    const cols = Math.round(w / 26);
    for (let i = 1; i < cols; i++) {
      const top = INSET + ((w - INSET * 2) * i) / cols, bottom = (w * i) / cols;
      for (let y = FLOOR_LINE; y < ROOM_H; y++) px.tint(Math.round(top + ((bottom - top) * (y - FLOOR_LINE)) / (ROOM_H - FLOOR_LINE)), y, seam, 0.55);
    }
  } else if (kind === 'wood') {
    [0, 6, 13, 21, 30, 40, 50, 61].forEach((d, row) => { for (let i = 0; i < w / 40; i++) { const x = Math.round(i * 44 + (row % 2) * 22 + 14); for (let j = 1; j < 7; j++) px.tint(x, FLOOR_LINE + d + j, seam, 0.6); } });
  }
  // Chân tường và nếp góc.
  px.rect(INSET, FLOOR_LINE - 5, w - INSET * 2, 5, wall[3] as Hex);
  px.rect(INSET, FLOOR_LINE - 5, w - INSET * 2, 1, wall[4] as Hex);
  px.poly(wallQuad(w, 'left', 0, 1, 0, 5), wall[3] as Hex);
  px.poly(wallQuad(w, 'right', 0, 1, 0, 5), wall[3] as Hex);
  px.line(INSET, 0, INSET, FLOOR_LINE, dark);
  px.line(w - INSET, 0, w - INSET, FLOOR_LINE, dark);
  px.line(INSET, FLOOR_LINE, w - INSET, FLOOR_LINE, dark);
  px.line(INSET, FLOOR_LINE, 0, ROOM_H, dark);
  px.line(w - INSET, FLOOR_LINE, w, ROOM_H, dark);
  px.grain(0, 0, w, FLOOR_LINE, wall[3] as Hex, 0.12 + wear * 0.3, 14, w + wear * 10);
  if (wear > 0.4) wearMarks(px, w, wall);
}

/** Tường cũ: vết nứt, mảng vữa rơi lộ gạch, vệt ố nước. Chỉ có ở bậc 1, lên bậc 2 là trát lại hết. */
function wearMarks(px: Px, w: number, wall: Ramp): void {
  for (const [x, y] of [[w * 0.2, 12], [w * 0.72, 20], [w * 0.47, 58]] as const) { px.path([[x, y], [x + 4, y + 7], [x + 1, y + 13], [x + 6, y + 20]], wall[4] as Hex); px.line(x + 4, y + 7, x + 10, y + 9, wall[4] as Hex); }
  for (const [cx, cy, rx, ry] of [[w * 0.33, 88, 15, 9], [w - INSET - 14, 60, 9, 13]] as const) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + (smoothNoise(x / 4, y / 4, 9) - 0.5) * 0.9;
      if (d < 0.75 && y < FLOOR_LINE - 5 && x < w - INSET) { const row = Math.floor(y / 5); px.dot(x, y, (y % 5 === 0 || (x + (row % 2) * 5) % 10 === 0 ? R.cement[0] : R.brick[1 + (hash2(Math.floor((x + (row % 2) * 5) / 10), row, 4) > 0.5 ? 1 : 0)]) as Hex); }
      else if (d < 1) px.dot(x, y, wall[3] as Hex);
    }
  }
  for (const [x, len] of [[w * 0.12, 34], [w * 0.6, 26], [w * 0.86, 40]] as const) for (let j = 0; j < len; j++) for (let i = 0; i < 9; i++) if (hash2(i, j >> 2, 5) > j / len) px.tint(Math.round(x + i), j, 0x7a6a4a, 0.2);
}

/** Chân tường ốp cao: sơn hai màu, ốp gạch men, hoặc ốp gỗ. Phủ cả hai tường bên. */
export function wainscot(px: Px, w: number, ramp: Ramp, kind: 'paint' | 'tile' | 'panel', height = 28): void {
  const top = FLOOR_LINE - 5 - height, face = (i: number, j: number): Hex => {
    if (kind === 'paint') return ditherRamp([ramp[0], ramp[1]] as Hex[], 0.3 + j / height * 0.5, i, j);
    if (kind === 'tile') return (j % 9 === 0 || (i + (Math.floor(j / 9) % 2) * 6) % 12 === 0 ? ramp[2] : hash2(Math.floor((i + (Math.floor(j / 9) % 2) * 6) / 12), Math.floor(j / 9), 3) > 0.72 ? ramp[0] : ramp[1]) as Hex;
    const u = i % 26;
    return (u === 0 ? ramp[4] : u === 1 ? ramp[0] : j > 5 && j < height - 4 && u > 4 && u < 23 ? (u === 5 || j === 6 ? ramp[3] : u === 22 || j === height - 5 ? ramp[0] : ramp[2]) : ramp[1]) as Hex;
  };
  px.rect(INSET + 1, top, w - INSET * 2 - 1, height, (x, y) => face(x - INSET, y - top));
  for (const side of ['left', 'right'] as const) px.poly(wallQuad(w, side, 0, 1, 5, 5 + height), (x, y) => mixHex(face(side === 'left' ? INSET - x : x - w + INSET, Math.max(0, y - top)), INK_SOFT, side === 'left' ? 0.16 : 0.08));
  const rail = (kind === 'panel' ? ramp[0] : kind === 'tile' ? 0xffffff : ramp[2]) as Hex;
  px.rect(INSET + 1, top - 2, w - INSET * 2 - 1, 2, rail); px.rect(INSET + 1, top, w - INSET * 2 - 1, 1, ramp[3] as Hex);
  for (const side of ['left', 'right'] as const) { const a = wallPoint(w, side, 0, 7 + height), b = wallPoint(w, side, 1, 7 + height); px.line(a[0], a[1], b[0], b[1], rail, 2); }
}

/** Trần thạch cao có hộp đèn âm; `glow` thêm dải đèn hắt màu dịu dưới mép trần. */
export function ceiling(px: Px, w: number, glow: Hex | null): void {
  px.poly([[0, 0], [w, 0], [w - 12, 11], [12, 11]], 0xf3f5f7);
  for (const u of [0.14, 0.32, 0.62, 0.8]) { const x = Math.round(12 + (w - 24) * u); px.poly([[x - 2, 2], [x + 20, 2], [x + 18, 8], [x, 8]], 0xfffbd8, 0xbcc6d2); for (let y = 12; y < 40; y++) for (let i = -4 - (y >> 2); i < 22 + (y >> 2); i++) if ((x + i + y) % 2) px.tint(x + i, y, 0xfffbd8, 0.34 * (1 - y / 42)); }
  px.rect(12, 11, w - 24, 2, 0xdce2e9); px.rect(12, 13, w - 24, 1, 0x94a0b0);
  if (glow !== null) for (let y = 14; y < 30; y++) for (let x = INSET; x < w - INSET; x++) px.tint(x, y, glow, 0.5 * (1 - (y - 14) / 16));
}

/** Thảm trải giữa phòng theo phối cảnh, viền vàng. */
export function carpet(px: Px, w: number, ramp: Ramp): void {
  const quad = (pad: number): Pt[] => [[w * 0.24 + pad, FLOOR_LINE + 10 + pad * 0.5], [w * 0.76 - pad, FLOOR_LINE + 10 + pad * 0.5], [w * 0.84 - pad, ROOM_H - 5 - pad * 0.6], [w * 0.16 + pad, ROOM_H - 5 - pad * 0.6]];
  px.poly(quad(0), R.gold[2], INK_SOFT);
  px.poly(quad(3), (x, y) => ((x + y * 2) % 14 < 2 || (x - y * 2 + 400) % 14 < 2 ? ramp[2] : ramp[1]) as Hex);
  px.path(quad(6), R.gold[1], 1, true);
}

/** Thảm cao su chống trượt cho phòng ướt. */
export function mat(px: Px, w: number, ramp: Ramp): void {
  px.poly([[w * 0.3, FLOOR_LINE + 18], [w * 0.7, FLOOR_LINE + 18], [w * 0.74, FLOOR_LINE + 36], [w * 0.26, FLOOR_LINE + 36]], (x, y) => (y % 3 === 0 ? ramp[3] : (x >> 1) % 3 === 0 ? ramp[2] : ramp[1]) as Hex, INK_SOFT);
}

/** Đèn chùm nhỏ của bậc cao nhất. */
export function chandelier(px: Px, x: number): void {
  px.rect(x, 0, 1, 12, R.gold[3]);
  px.part(INK, (p) => { p.rect(x - 1, 12, 3, 5, R.gold[1]); p.path([[x - 12, 16], [x - 7, 20], [x, 18], [x + 7, 20], [x + 12, 16]], R.gold[2], 2); for (const dx of [-12, -6, 0, 6, 12]) p.rect(x + dx - 1, 11 + Math.abs(Math.abs(dx) - 6) * 0.3, 3, 4, 0xfff6c8); });
  for (const dx of [-8, 0, 8]) px.dot(x + dx, 23, 0xe0f1f4);
  px.tintEllipse(x, 18, 26, 15, 0xfff2b0, 0.22);
}

/** Bóng đèn tròn treo dây của phòng cũ. */
export function bareBulb(px: Px, x: number, len = 15): void {
  px.rect(x, 0, 1, len, INK); px.rect(x - 1, len, 3, 3, R.plastic[2]);
  px.ellipse(x, len + 6, 3, 4, 0xffe58a, INK_SOFT);
  px.tintEllipse(x, len + 6, 15, 11, 0xffe58a, 0.2);
}

export function curtains(px: Px, w: number, ramp: Ramp): void {
  for (const [u0, u1] of [[0.02, 0.24], [0.76, 0.98]] as const) px.poly(wallQuad(w, 'right', u0, u1, 20, 84), (x) => ramp[(x % 4) === 0 ? 3 : (x % 4) === 1 ? 0 : 1] as Hex, INK);
  px.poly(wallQuad(w, 'right', 0, 1, 80, 87), ramp[2] as Hex, INK);
}

/** Ghế bọc nệm hoặc ghế da nhìn nghiêng, thay cho ghế gỗ ở bậc cao. */
export function armchair(px: Px, x: number, base: number, dir: 1 | -1, ramp: Ramp): void {
  const X = (dx: number, w: number) => (dir === 1 ? x + dx : x + 19 - dx - w);
  shadow(px, x + 10, base, 12, 3);
  for (const dx of [1, 16]) px.box(X(dx, 3), base - 5, 3, 5, R.woodDark[2], INK);
  px.box(X(-1, 7), base - 33, 7, 28, (_, j) => (j < base - 29 ? ramp[0] : ramp[1]) as Hex, INK);
  px.box(X(3, 17), base - 17, 17, 6, ramp[0] as Hex, INK);
  px.box(X(1, 19), base - 11, 19, 7, ramp[2] as Hex, INK);
  px.dot(X(1, 1), base - 25, R.gold[1]); px.dot(X(1, 1), base - 19, R.gold[1]);
}

/** Khối hộp nhìn chếch từ trên: mặt trước, mặt trên và (nếu skew ≠ 0) một mặt bên. */
export function block(px: Px, x: number, base: number, w: number, h: number, d: number, ramp: Ramp, skew = 0, line: Hex = INK): void {
  const top = base - h;
  if (skew > 0) px.poly([[x + w, top], [x + w + skew, top - d], [x + w + skew, base - d], [x + w, base]], ramp[3] as Hex, line);
  if (skew < 0) px.poly([[x, top], [x + skew, top - d], [x + skew, base - d], [x, base]], ramp[3] as Hex, line);
  px.poly([[x, top], [x + w - 1, top], [x + w - 1 + skew, top - d], [x + skew, top - d]], (i, j) => ((i + j * 3) % 13 === 0 ? ramp[1] : ramp[0]) as Hex, line);
  px.box(x, top, w, h, (i, j) => (j > base - 3 ? ramp[3] : (i * 2 + (j >> 1)) % 17 === 0 ? ramp[2] : i > x + w - 4 ? ramp[2] : ramp[1]) as Hex, line);
}

export function shadow(px: Px, cx: number, cy: number, rx: number, ry: number, a = 0.22): void {
  px.tintEllipse(Math.round(cx), Math.round(cy), rx, ry, 0x2b2336, a);
}

export function table(px: Px, x: number, base: number, w: number, h: number, d: number, ramp: Ramp, skew = 0): void {
  shadow(px, x + w / 2, base, w / 2 + 3, 4);
  const top = base - h;
  for (const lx of [x + 2 + skew, x + w - 5 + skew]) px.box(lx, top - d + 4, 3, h - 2, ramp[3] as Hex, INK);
  for (const lx of [x + 1, x + w - 5]) px.box(lx, top + 3, 4, h - 3, ramp[2] as Hex, INK);
  px.box(x, top, w, 5, ramp[2] as Hex, INK);
  px.poly([[x, top], [x + w - 1, top], [x + w - 1 + skew, top - d], [x + skew, top - d]], (i, j) => ((i + j * 5) % 19 === 0 ? ramp[2] : j < top - d + 2 ? ramp[0] : (i * 3 + j) % 23 === 0 ? ramp[1] : ramp[j % 5 === 0 ? 1 : 0]) as Hex, INK);
}

export function chairBack(px: Px, x: number, base: number, w = 18, ramp: Ramp = R.wood): void {
  px.box(x, base - 27, w, 12, (_, j) => (j < base - 24 ? ramp[0] : ramp[1]) as Hex, INK);
  px.rect(x + 2, base - 18, w - 4, 1, ramp[3] as Hex);
  px.box(x + 1, base - 15, 3, 15, ramp[2] as Hex, INK);
  px.box(x + w - 4, base - 15, 3, 15, ramp[2] as Hex, INK);
  px.box(x, base - 13, w, 4, ramp[2] as Hex, INK);
}

/** Ghế gỗ nhìn nghiêng. dir = 1: tựa lưng bên trái, người ngồi nhìn sang phải. */
export function chairSide(px: Px, x: number, base: number, dir: 1 | -1, ramp: Ramp = R.wood): void {
  const X = (dx: number, w: number) => (dir === 1 ? x + dx : x + 17 - dx - w);
  shadow(px, x + 9, base, 10, 3);
  px.box(X(0, 4), base - 32, 4, 32, ramp[2] as Hex, INK);
  px.box(X(0, 17), base - 15, 17, 5, ramp[1] as Hex, INK);
  px.box(X(13, 4), base - 11, 4, 11, ramp[2] as Hex, INK);
  px.box(X(-1, 5), base - 32, 5, 10, ramp[0] as Hex, INK);
}

export function poster(px: Px, x: number, y: number, w: number, h: number, kind: 'calendar' | 'cert' | 'map' | 'art' | 'chart' | 'photo' | 'notice'): void {
  px.tintRect(x + 2, y + 2, w, h, 0x2b2336, 0.18);
  px.box(x, y, w, h, kind === 'cert' ? 0xfff4d3 : 0xfbfaf4, kind === 'cert' || kind === 'photo' ? R.wood[3] : INK_SOFT);
  switch (kind) {
    case 'calendar':
      px.rect(x + 1, y + 1, w - 2, Math.round(h * 0.3), 0xdc4a3a);
      for (let j = Math.round(h * 0.3) + 3; j < h - 2; j += 3) for (let i = 3; i < w - 2; i += 3) px.dot(x + i, y + j, hash2(i, j, 4) > 0.85 ? 0xdc4a3a : 0x7a8794);
      break;
    case 'cert':
      px.box(x + 2, y + 2, w - 4, h - 4, 0xfff8e2, 0xdca02d);
      px.rect(x + 6, y + 5, w - 12, 1, 0xbb342d); px.rect(x + 5, y + 8, w - 10, 1, 0x9aa3ad); px.rect(x + 8, y + 10, w - 16, 1, 0x9aa3ad);
      px.dot(x + w - 6, y + h - 5, 0xdc4a3a); px.dot(x + w - 5, y + h - 5, 0xdc4a3a);
      break;
    case 'map':
      px.rect(x + 1, y + 1, w - 2, h - 2, (i, j) => { const n = smoothNoise((i - x) / 13, (j - y) / 10, w) * 0.75 + smoothNoise(i / 4, j / 4, 3) * 0.25; return n > 0.62 ? 0x669f40 : n > 0.5 ? 0x8fc04f : (j - y) % 10 === 0 || (i - x) % 14 === 0 ? 0x8bb9cb : 0x9cc6d5; });
      break;
    case 'art':
      px.rect(x + 2, y + 2, w - 4, h - 4, 0xbfdfe8);
      px.poly([[x + 2, y + h - 3], [x + w * 0.35, y + h * 0.45], [x + w * 0.6, y + h - 3]], 0x669f40);
      px.poly([[x + w * 0.4, y + h - 3], [x + w * 0.7, y + h * 0.35], [x + w - 3, y + h - 3]], 0x437c36);
      px.ellipse(x + w * 0.72, y + 6, 2, 2, 0xf9c846);
      break;
    case 'chart':
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (4 + i * 6 < w - 5 && 4 + j * 6 < h - 4) px.rect(x + 4 + i * 6, y + 4 + j * 6, 4, 4, [0xf07a5c, 0x7fb2dc, 0xf9c846, 0x8fc04f][(i + j * 3) % 4] as Hex);
      break;
    case 'photo':
      px.rect(x + 2, y + 2, w - 4, h - 4, 0xbfdfe8);
      px.ellipse(x + w / 2, y + h * 0.42, 3, 3, 0xf2bd8b); px.rect(x + w / 2 - 4, y + h * 0.62, 9, h * 0.3, 0xf3f5f7);
      break;
    case 'notice':
      px.rect(x + 1, y + 1, w - 2, h - 2, (i, j) => (hash2(i, j, 7) > 0.8 ? 0xb0743d : 0xc88d52));
      for (let i = 0; i < 6; i++) { const X = x + 4 + (i % 3) * ((w - 6) / 3), Y = y + 4 + (i > 2 ? h / 2 - 1 : 0); px.rect(X, Y, (w - 14) / 3, h / 2 - 6, [0xfff4d3, 0x9cc6d5, 0xf9c846, 0xf6b3bd, 0xfbfaf4, 0xb9d968][i] as Hex); px.rect(X + 1, Y + 3, (w - 14) / 3 - 3, 1, 0x7a8794); px.dot(X + 2, Y, 0xdc4a3a); }
      px.path([[x, y], [x + w - 1, y], [x + w - 1, y + h - 1], [x, y + h - 1]], R.wood[3], 1, true);
      break;
  }
}

export function blackboard(px: Px, x: number, y: number, w: number, h: number, smart = false): void {
  px.tintRect(x + 2, y + 3, w, h, 0x2b2336, 0.2);
  px.box(x - 3, y - 3, w + 6, h + 6, (smart ? R.metal[2] : R.wood[2]), INK);
  px.box(x, y, w, h, (i, j) => (smart ? ditherRamp([0xeaf6fb, 0xcfe8f3, 0xb8dbea], (i - x + j - y) / (w + h), i, j) : ditherRamp([R.board[1], R.board[2], R.board[3]], 0.3 + (j - y) / h * 0.5 + hash2(i >> 2, j >> 1, 5) * 0.12, i, j)), INK);
  const chalk = smart ? 0x4077ab : 0xd9e8dc;
  for (let r = 0; r * 6 < h - 9; r++) for (let i = 0; i < w * (0.42 - (r % 2) * 0.12); i++) if (hash2(i >> 1, r, 11) > 0.3) px.dot(x + 6 + i, y + 6 + r * 6, chalk);
  if (smart) { px.path([[x + w - 40, y + h - 8], [x + w - 30, y + 14], [x + w - 20, y + 20], [x + w - 8, y + 7]], 0xdc4a3a); px.line(x + w - 42, y + h - 7, x + w - 6, y + h - 7, 0x305c89); }
  else { px.path([[x + w - 34, y + h - 9], [x + w - 22, y + 9], [x + w - 10, y + h - 9]], chalk, 1, true); px.rect(x + w - 27, y + h - 7, 8, 1, chalk); px.box(x + 10, y + h, 12, 3, 0xf3f5f7, INK_SOFT); px.box(x + w * 0.6, y + h, 7, 3, 0xf0a24a, INK_SOFT); }
}

/** Cửa sổ có song trên tường bên, nhìn chéo. */
export function sideWindow(px: Px, w: number, side: 'left' | 'right', u0: number, u1: number, h0: number, h1: number, view: 'tree' | 'sky' = 'tree', blinds = false): void {
  const quad = wallQuad(w, side, u0, u1, h0, h1);
  px.poly(quad, (x, y) => (view === 'tree' && hash2(x >> 2, y >> 2, 9) > 0.45 && y > FLOOR_LINE - h1 * 0.7 ? (hash2(x, y, 3) > 0.5 ? R.leaf[1] : R.leaf[2]) : hash2(x >> 3, y >> 3, 2) > 0.5 ? R.glass[0] : R.glass[1]), INK);
  const lerpLine = (u: number, c: Hex, th = 1) => { const a = wallPoint(w, side, u, h1), b = wallPoint(w, side, u, h0); px.line(a[0], a[1], b[0], b[1], c, th); };
  const across = (h: number, c: Hex, th = 1) => { const a = wallPoint(w, side, u0, h), b = wallPoint(w, side, u1, h); px.line(a[0], a[1], b[0], b[1], c, th); };
  if (blinds) for (let h = h0 + 3; h < h1; h += 4) across(h, R.steelBlue[2]);
  across(h0 + (h1 - h0) * 0.7, R.steelBlue[3], 2);
  lerpLine((u0 + u1) / 2, R.steelBlue[3], 2);
  px.path(quad, R.steelBlue[2], 2, true);
  px.path(quad, INK, 1, true);
}

export function backWindow(px: Px, x: number, y: number, w: number, h: number): void {
  px.box(x - 2, y - 2, w + 4, h + 4, R.steelBlue[2], INK);
  px.rect(x, y, w, h, (i, j) => (j > y + h * 0.55 && hash2(i >> 2, j >> 2, 6) > 0.35 ? (hash2(i, j, 1) > 0.5 ? R.leaf[1] : R.leaf[2]) : (i + j) % 17 < 3 ? 0xffffff : R.glass[1]));
  px.rect(x + w / 2 - 1, y, 2, h, R.steelBlue[2]);
  px.rect(x, y + h * 0.3, w, 2, R.steelBlue[2]);
  px.box(x - 4, y + h + 2, w + 8, 3, R.steelBlue[1], INK);
}

export function bookcase(px: Px, x: number, base: number, w: number, h: number, ramp: Ramp, seed = 1, shelves = 4): void {
  shadow(px, x + w / 2, base, w / 2 + 4, 4);
  px.poly([[x, base - h], [x + 4, base - h - 5], [x + w + 3, base - h - 5], [x + w - 1, base - h]], ramp[0] as Hex, INK);
  px.poly([[x + w - 1, base - h], [x + w + 3, base - h - 5], [x + w + 3, base - 4], [x + w - 1, base]], ramp[3] as Hex, INK);
  px.box(x, base - h, w, h, ramp[1] as Hex, INK);
  const colors = [0xbb342d, 0x305c89, 0x437c36, 0xdca02d, 0x7d5f9c, 0x3a8f8a, 0xe4e8e4, 0xc9743c];
  const sh = (h - 6) / shelves;
  for (let s = 0; s < shelves; s++) {
    const y = base - h + 3 + s * sh;
    px.rect(x + 3, y, w - 6, sh - 3, ramp[4] as Hex);
    let bx = x + 4;
    while (bx < x + w - 6) {
      const r = hash2(bx, s, seed);
      const bw = 2 + Math.floor(r * 2), bh = Math.min(sh - 5, sh * (0.55 + hash2(bx, s, seed + 9) * 0.35));
      if (r > 0.08) { const c = colors[Math.floor(hash2(bx, s, seed + 3) * colors.length)] as Hex; px.rect(bx, y + sh - 3 - bh, bw, bh, c); px.rect(bx, y + sh - 3 - bh, 1, bh, mixHex(c, 0xffffff, 0.3)); px.dot(bx + bw - 1, y + sh - 6, mixHex(c, INK, 0.4)); }
      bx += bw + (r > 0.8 ? 1 : 0);
    }
    px.rect(x + 2, y + sh - 3, w - 4, 2, ramp[0] as Hex);
  }
}

export function plant(px: Px, x: number, base: number, size = 1, pot: Ramp = R.red, seed = 3): void {
  shadow(px, x, base, 8 * size, 3);
  const h = Math.round(9 * size);
  px.poly([[x - 6 * size, base - h], [x + 6 * size, base - h], [x + 4 * size, base], [x - 4 * size, base]], (i) => (i > x + 2 ? pot[3] : pot[2]) as Hex, INK);
  px.box(x - 7 * size, base - h - 3, Math.round(14 * size) + 1, 4, pot[1] as Hex, INK);
  px.part(INK, (p) => {
    for (let i = 0; i < 11 * size + 4; i++) {
      const a = -Math.PI * (0.08 + 0.84 * hash2(i, seed, 1)), l = (10 + hash2(i, seed, 2) * 12) * size;
      const tip: Pt = [x + Math.cos(a) * l * 0.8, base - h - 3 + Math.sin(a) * l], mid: Pt = [x + Math.cos(a) * l * 0.45, base - h - 5 + Math.sin(a) * l * 0.75];
      p.path([[x, base - h - 3], mid, tip], R.leafCool[1 + (i % 3)] as Hex, 2);
      p.dot(tip[0], tip[1], R.leafCool[0]);
    }
  });
}

export function bush(px: Px, x: number, base: number, w: number, h: number, seed: number, flowers = false): void {
  const n = Math.max(2, Math.round(w / 16));
  const blobs = Array.from({ length: n }, (_, i) => [x + (w * (i + 0.5)) / n, base - h * 0.5, w / n * 0.75 + 2, h * 0.52] as const);
  foliage(px, blobs, R.leaf, seed, flowers ? { accent: [0xfff2a8, 0xf9c846, 0xdca02d], accentRate: 0.12 } : {});
}

export function trophy(px: Px, x: number, base: number, s = 1): void {
  px.part(INK, (p) => {
    const h = Math.round(15 * s), w = Math.round(5 * s);
    p.poly([[x - w, base - h], [x + w + 1, base - h], [x + w * 0.6, base - h * 0.45], [x - w * 0.5, base - h * 0.45]], (i) => (i < x - 1 ? 0xffe58a : i > x + 2 ? 0xdca02d : 0xf9c846));
    p.rect(x, base - h * 0.45, 2, h * 0.25, 0xdca02d);
    p.rect(x - w * 0.6, base - 3, w * 1.2 + 2, 3, 0x834c28);
    p.line(x - w - 2, base - h + 2, x - w - 1, base - h * 0.6, 0xf9c846); p.line(x + w + 2, base - h + 2, x + w + 1, base - h * 0.6, 0xf9c846);
  });
}

export function lamp(px: Px, x: number, len: number, ramp: Ramp = R.board): void {
  px.rect(x, 0, 1, len, INK);
  px.poly([[x - 2, len], [x + 3, len], [x + 9, len + 9], [x - 8, len + 9]], (i) => (i < x - 1 ? ramp[0] : ramp[1]) as Hex, INK);
  px.rect(x - 4, len + 9, 9, 2, 0xffe9a8);
}

export function tubeLight(px: Px, x: number, y = 7, w = 34): void {
  px.rect(x + 5, 0, 1, y, R.steelBlue[3]); px.rect(x + w - 6, 0, 1, y, R.steelBlue[3]);
  px.poly([[x + 3, y], [x + w - 4, y], [x + w - 1, y + 4], [x, y + 4]], R.steelBlue[2], INK);
  px.rect(x + 1, y + 5, w - 2, 1, 0xfffbe2);
}

export function wallFan(px: Px, x: number, y: number, frame = 0): void {
  px.box(x + 8, y + 2, 4, 14, R.metal[2], INK);
  px.ellipse(x, y, 9, 9, (i, j) => { const a = Math.atan2(j - y, i - x) + frame * 0.5; return (Math.floor((a + 7) / (Math.PI * 2 / 6)) % 2 ? R.metal[1] : R.metal[2]) as Hex; }, INK);
  px.ellipse(x, y, 2, 2, R.metal[4]);
}

export function aircon(px: Px, x: number, y: number, w = 40): void {
  px.tintRect(x + 2, y + 3, w, 12, 0x2b2336, 0.18);
  px.box(x, y, w, 12, (_, j) => (j < y + 4 ? 0xffffff : 0xe4e8ec), INK_SOFT);
  px.rect(x + 3, y + 8, w - 6, 2, R.metal[2]);
  px.dot(x + w - 5, y + 5, 0x55d06a);
}

export function monitor(px: Px, x: number, base: number, on: boolean, big = false): void {
  const [w, h] = big ? [26, 19] : [22, 17];
  px.rect(x + w / 2 - 2, base - 4, 4, 3, R.plastic[3]);
  px.box(x + w / 2 - 6, base - 2, 12, 2, R.plastic[2], INK);
  px.box(x, base - h - 4, w, h, R.plastic[1], INK);
  px.rect(x + 2, base - h - 2, w - 4, h - 5, (i, j) => (on ? ditherRamp(R.screen, (i - x + j - base + h) / (w + h), i, j) : (i + j) % 9 === 0 ? R.plastic[1] : R.plastic[3]));
  if (on) { px.rect(x + 4, base - h + 1, 8, 1, 0xf3f5f7); px.rect(x + 4, base - h + 4, 12, 1, 0xf3f5f7); }
}

export function officeChair(px: Px, x: number, base: number, ramp: Ramp = R.plastic): void {
  shadow(px, x, base, 9, 3);
  px.box(x - 7, base - 30, 15, 14, (_, j) => (j < base - 27 ? ramp[0] : ramp[1]) as Hex, INK);
  px.box(x - 8, base - 15, 17, 5, ramp[2] as Hex, INK);
  px.rect(x, base - 10, 2, 6, ramp[3] as Hex);
  px.line(x - 6, base - 1, x, base - 5, INK, 2); px.line(x + 7, base - 1, x + 1, base - 5, INK, 2);
}

export function stool(px: Px, x: number, base: number, ramp: Ramp): void {
  shadow(px, x, base, 8, 3);
  px.poly([[x - 5, base - 13], [x + 5, base - 13], [x + 7, base], [x - 7, base]], ramp[2] as Hex, INK);
  px.poly([[x - 3, base - 6], [x + 3, base - 6], [x + 4, base], [x - 4, base]], ramp[4] as Hex);
  px.box(x - 6, base - 16, 13, 5, ramp[0] as Hex, INK);
}

export function locker(px: Px, x: number, base: number, w: number, h: number, ramp: Tones = R.metal, glass = false): void {
  shadow(px, x + w / 2, base, w / 2 + 3, 4);
  block(px, x, base, w, h, 5, ramp, 4);
  px.line(x + w / 2, base - h + 2, x + w / 2, base - 3, INK);
  for (const i of [0, 1]) {
    const lx = x + 3 + (i * w) / 2;
    if (glass) px.box(lx, base - h + 4, w / 2 - 6, h * 0.55, (a, b) => ((a - b + 200) % 13 < 3 ? R.glass[0] : R.glass[3]), ramp[4]);
    else for (let k = 0; k < 3; k++) px.rect(lx + 1, base - h + 6 + k * 3, w / 2 - 8, 1, ramp[3] as Hex);
    px.rect(x + w / 2 + (i ? 2 : -4), base - h * 0.35, 2, 5, ramp[4] as Hex);
  }
}

export function bicycle(px: Px, x: number, base: number, color: Hex, flip = false): void {
  const X = (v: number) => x + (flip ? -v : v);
  shadow(px, x, base, 19, 3, 0.28);
  for (const wx of [-11, 11]) {
    const cx = X(wx), cy = base - 8;
    for (let a = 0; a < 40; a++) { const t = (a / 40) * Math.PI * 2; px.dot(cx + Math.cos(t) * 8, cy + Math.sin(t) * 8, INK); px.dot(cx + Math.cos(t) * 7, cy + Math.sin(t) * 7, 0x59636c); }
    for (let k = 0; k < 4; k++) { const t = (k / 4) * Math.PI + 0.4; px.line(cx - Math.cos(t) * 6, cy - Math.sin(t) * 6, cx + Math.cos(t) * 6, cy + Math.sin(t) * 6, 0x9aa7b0); }
    px.dot(cx, cy, INK);
  }
  const fr: Pt[] = [[X(-11), base - 8], [X(-1), base - 8], [X(7), base - 19], [X(-5), base - 19]];
  px.path(fr, INK, 3, true); px.path(fr, color, 2, true);
  px.line(X(-1), base - 8, X(-6), base - 23, color, 2);
  px.line(X(11), base - 8, X(6), base - 24, color, 2);
  px.rect(X(-6) - 4, base - 25, 8, 3, INK); px.line(X(6), base - 25, X(2), base - 27, INK, 2);
  px.poly([[X(8), base - 23], [X(16), base - 23], [X(15), base - 16], [X(9), base - 16]], (i, j) => ((i + j) % 3 ? 0xc3cad4 : 0x87979f), INK);
}

export function scooter(px: Px, x: number, base: number, ramp: Ramp): void {
  shadow(px, x, base, 22, 3, 0.28);
  for (const wx of [-14, 14]) { px.ellipse(x + wx, base - 6, 6, 6, R.plastic[2], INK); px.ellipse(x + wx, base - 6, 2, 2, R.metal[1]); }
  px.part(INK, (p) => {
    p.poly([[x - 20, base - 17], [x - 4, base - 18], [x + 2, base - 7], [x - 10, base - 6], [x - 18, base - 10]], (_, j) => (j < base - 14 ? ramp[0] : ramp[2]) as Hex);
    p.rect(x - 2, base - 8, 11, 3, ramp[3] as Hex);
    p.poly([[x + 8, base - 6], [x + 7, base - 26], [x + 12, base - 25], [x + 17, base - 11], [x + 12, base - 9]], (i) => (i < x + 11 ? ramp[1] : ramp[2]) as Hex);
    p.poly([[x - 21, base - 21], [x - 4, base - 21], [x - 3, base - 17], [x - 20, base - 17]], R.plastic[2]);
    p.line(x + 9, base - 27, x + 4, base - 30, R.plastic[1], 2);
  });
  px.rect(x + 11, base - 24, 3, 3, 0xffe9a8);
}
