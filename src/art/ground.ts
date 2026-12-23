import { SHED_DOOR, WORLD, shedDoorX } from '../engine/worldLayout';
import * as F from './furniture';
import { ditherRamp, finePx, foliage, hash2, mixHex, smoothNoise, type Hex, type Px, type Ramp } from './px';
import { INK, INK_SOFT, R } from './ramps';
import type { Painter } from './rooms';
import { soften } from './soften';

const FL = F.FLOOR_LINE, H = F.ROOM_H;
const faded = (ramp: Ramp): Ramp => ramp.map((c) => mixHex(c, 0x9b8a6c, 0.24)) as unknown as Ramp;

/** Cửa cuốn ở vách sau nhà xe, nhìn ra ngõ có tường gạch và bụi cây. */
function backDoor(px: Px, wide: number, level: number, lv: number): void {
  const { w, top, sill } = SHED_DOOR, left = shedDoorX(wide) - w / 2, frame = (lv === 1 ? (level === 1 ? R.brick : R.steelBlue) : lv === 2 ? R.leafCool : R.white) as Ramp;
  px.box(left - 4, top - 8, w + 8, sill - top + 8, frame[2] as Hex, INK);
  px.rect(left, top, w, sill - top, (i, j) => (j < top + 16 ? ditherRamp([0xcfe8f0, 0xdff0f2, 0xeaf5f2], (j - top) / 16, i, j) : j < sill - 12 ? ((Math.floor(j) % 6 === 0 || (Math.floor(i) + (Math.floor(j / 6) % 2) * 6) % 12 === 0) ? 0xc99a7c : hash2(Math.floor(i / 12), Math.floor(j / 6), 4) > 0.6 ? 0xd9a988 : 0xe2b796) : ditherRamp([0xcfc6b8, 0xbdb3a6], (j - sill + 12) / 12, i, j)) as Hex);
  px.rect(left, top + 15, w, 2, 0xb5735a);
  foliage(px, [[left + 9, top + 18, 9, 7], [left + w - 8, top + 22, 8, 9]], R.leaf, 12, { line: 0x3f6b45 });
  px.rect(left, sill - 12, w, 1, 0x8a7f78);
  px.box(left - 4, top - 10, w + 8, 9, frame[1] as Hex, INK);
  for (let i = 0; i < 3; i++) px.rect(left, top - 1 + i * 2, w, 1, i % 2 ? R.metal[2] : R.metal[1]);
  for (const side of [left - 4, left + w]) px.box(side, top - 1, 4, sill - top + 1, frame[1] as Hex, INK);
  px.rect(left, sill, w, 2, R.metal[2]);
}

/** Nhà xe: mái tôn gỉ, mái tôn mới rồi mái kính; giá dựng xe hai bên, lối dắt ở giữa. */
const shed = (staff: boolean): Painter => (px, w, lv, art, level) => {
  const wall = level === 1 ? faded(R.wallYellow) : lv === 1 ? R.wallYellow : lv === 2 ? R.wallMint : R.wallWhite, c = shedDoorX(w), near = c - SHED_DOOR.w / 2 - 12;
  F.roomShell(px, w, wall, level >= 9 ? (level === 10 ? R.blue : R.green) : R.cement, 'cement', level === 1 ? 0.8 : 0);
  if (level >= 3) F.wainscot(px, w, lv === 1 ? R.clay : lv === 2 ? R.steelBlue : R.blue, level >= 7 ? 'tile' : 'paint', 28);
  if (lv < 3) {
    const tin: Ramp = level === 1 ? R.brick : level < 6 ? R.steelBlue : R.leafCool;
    for (let i = 0; i < w; i++) px.rect(i, 0, 1, level >= 6 ? 12 : 9, (_, j) => (level === 1 && hash2(i >> 2, j >> 1, 7) > 0.45 ? R.steelBlue[2 + (i % 2)] : i % 6 < 2 ? tin[3] : i % 6 < 4 ? tin[2] : tin[1]) as Hex);
    if (level === 1) for (const x of [38, 121, w - 60]) px.rect(x, 0, 7, 5, 0xd6eaf0);
    px.rect(0, level >= 6 ? 12 : 9, w, 2, INK);
  } else {
    px.rect(0, 0, w, 17, (x, y) => ((x + y * 2) % 34 < 6 ? 0xffffff : ditherRamp([R.glass[0], R.glass[1], R.glass[2]], y / 20, x, y)) as Hex);
    for (let x = 0; x < w; x += 33) px.rect(x, 0, 3, 17, (i) => (i === x ? R.white[0] : R.steelBlue[2]) as Hex);
    px.rect(0, 17, w, 3, R.steelBlue[2]); px.rect(0, 20, w, 1, INK);
    for (let y = 21; y < FL - 4; y++) for (let x = F.INSET; x < w - F.INSET; x++) if ((x + y) % 66 < 26) px.tint(x, y, 0xffffff, 0.2);
  }
  // Gạch thông gió, sau thay bằng lam nhôm.
  const vents = [32, 50, ...(staff ? [] : [68, 86]), w - 50, w - 68, ...(staff ? [] : [w - 86, w - 104])];
  if (level < 7) for (const x of vents) { px.box(x, 46, 18, 14, wall[3] as Hex, INK_SOFT); for (let j = 0; j < 12; j += 4) for (let i = 0; i < 16; i += 4) px.rect(x + 1 + i + ((j / 4) % 2) * 2, 47 + j, 2, 2, R.board[3]); }
  else for (const x of [34, w - 78]) for (let k = 0; k < 4; k++) px.box(x, 46 + k * 5, 44, 3, R.metal[k % 2] as Hex, R.metal[3]);
  backDoor(px, w, level, lv);
  px.poly(F.wallQuad(w, 'right', 0.08, 0.9, 20, 88), (x, y) => (level >= 7 ? ((x + y) % 19 < 4 ? 0xffffff : R.glass[1]) : (x + y) % 5 === 0 || (x - y + 500) % 5 === 0 ? (level === 1 ? R.brick[1] : R.metal[1]) : R.leafCool[level >= 4 ? 1 : 3]) as Hex, INK);
  if (level >= 2) px.path(F.wallQuad(w, 'right', 0.08, 0.9, 20, 88), level >= 7 ? R.white[1] : R.steelBlue[1], 2, true);
  if (level === 1) F.bareBulb(px, near - 26, 14); else if (level < 5) { F.lamp(px, near - 26, 12, R.steelBlue); F.lamp(px, w - near + 26, 12, R.steelBlue); } else for (const x of [52, w - 86]) F.tubeLight(px, x, lv === 3 ? 22 : 15);
  if (level === 8) {
    px.poly([[c - 34, H - 2], [c + 34, H - 2], [c + 21, FL + 22], [c - 21, FL + 22]], (x, y) => ((x + y) % 9 < 2 ? 0x8fcfae : 0x79bf9c) as Hex, 0x5a9a7c); px.poly([[c - 6, H - 14], [c, H - 26], [c + 6, H - 14]], 0xffffff);
    for (const x of [30, w - 70]) { px.box(x, FL - 4, 40, 5, R.plastic[3], INK_SOFT); for (let i = 0; i < 3; i++) px.rect(x + 5 + i * 12, FL - 3, 5, 3, i === 1 && x > c ? 0xdc4a3a : 0x55d06a); }
  }
  // Từ bậc có đèn sáng, lối dắt giữa được sơn riêng cho dễ thấy.
  if (level >= 5) px.tintPoly([[c - 30, FL + 8], [c + 30, FL + 8], [c + 46, H], [c - 46, H]], lv === 3 ? 0xffffff : 0x6f8f9e, 0.3);
  // Vạch kẻ ô và ba hàng giá dựng xe hai bên.
  const paint: Hex = level === 1 ? 0xb9b2a4 : level >= 9 ? 0xffffff : lv === 1 ? 0xf0ead8 : 0xf9c846, count = staff ? 5 : 8;
  for (const side of [0, 1]) for (let i = 0; i <= count; i++) { const u = i / count, top = 34 + u * (near - 40), low = 14 + u * (near - 26); if (level === 1 && i % 3 === 1) continue; px.line(side ? w - low : low, H - 2, side ? w - top : top, FL + 14, paint); if (level > 1) px.line((side ? w - low : low) + 1, H - 2, (side ? w - top : top) + 1, FL + 14, paint); }
  if (level >= 6) for (const side of [0, 1]) for (let i = 0; i < count; i++) { const u = (i + 0.5) / count, low = 14 + u * (near - 26), x = Math.round(side ? w - low : low) - 4; px.box(x, H - 10, 9, 7, 0xffffff, INK_SOFT); px.rect(x + 2 + (i % 3), H - 8, 2, 3, 0x305c89); }
  const long = near - 32;
  for (const x of [28, w - 28 - long]) {
    if (level < 3) { px.rect(x, FL + 13, long, 2, level === 1 ? R.brick[2] : R.metal[2]); px.rect(x, FL + 15, long, 1, INK); }
    else { for (let k = 6; k < long - 8; k += 13) px.path([[x + k, FL + 16], [x + k, FL + 3], [x + k + 6, FL + 3], [x + k + 6, FL + 16]], lv === 1 ? R.metal[2] : lv === 2 ? R.steelBlue[1] : R.gold[1], 2); px.rect(x + 2, FL + 14, long - 4, 3, R.metal[1]); px.rect(x + 2, FL + 17, long - 4, 1, INK); }
  }
  if (level >= 4) for (const x of [near - 16, w - near + 3]) { px.box(x, 86, 13, 18, 0xd8332a, INK); px.rect(x + 4, 90, 5, 10, 0xfff0e0); }
  if (level >= 5) { px.ellipse(w - 44, 34, 8, 8, R.glass[0], 0xf9693a); px.line(w - 49, 37, w - 42, 29, 0xffffff); }
  if (level >= 6) { px.box(28, 22, 11, 6, R.white[1], INK); px.ellipse(38, 25, 2, 2, R.plastic[3]); }
  if (level >= 7) for (const x of level >= 9 ? [36, 62, w - 50] : [62, w - 50]) { px.box(x, 86, 14, 38, R.white[0], INK); px.rect(x + 3, 90, 8, 8, 0x55d06a); px.poly([[x + 8, 90], [x + 4, 95], [x + 7, 95], [x + 5, 98], [x + 10, 93], [x + 7, 93]], 0xffffff); px.path([[x + 13, 102], [x + 18, 106], [x + 17, 118]], INK, 1); }
  // Nhà xe thầy cô có kệ để mũ bảo hiểm; nhà xe học sinh có bơm tay và bảng ghi chỗ mượn khóa.
  if (staff) {
    px.rect(30, 78, near - 48, 3, R.wood[1]); px.rect(30, 81, near - 48, 1, INK);
    for (let i = 0; i < Math.floor((near - 52) / 12); i++) { const x = 37 + i * 12; px.ellipse(x, 74, 5, 4, ([0xdc4a3a, 0x4077ab, 0xf3f5f7, 0xf6cf4b] as Hex[])[i % 4] as Hex, INK); px.rect(x - 4, 75, 9, 2, INK_SOFT); }
  } else {
    px.box(36, 70, 34, 24, 0xfff6e0, R.wood[3]); for (let i = 0; i < 4; i++) { px.rect(40, 75 + i * 4, 14, 1, INK_SOFT); px.box(58, 74 + i * 4, 3, 3, i % 2 ? 0xffffff : 0x8fd08a, INK_SOFT); }
    px.part(INK, (p) => { p.rect(w - 62, 98, 4, 24, R.red[1]); p.rect(w - 67, 94, 14, 3, R.wood[2]); p.rect(w - 66, 121, 12, 3, R.metal[3]); p.path([[w - 58, 116], [w - 52, 118], [w - 50, 108]], INK, 1); });
  }
  if (level >= 9) F.plant(px, 14, FL + 28, 0.9, R.white, 5);
  if (level >= 10) { px.rect(F.INSET, 21, w - F.INSET * 2, 2, R.gold[1]); F.plant(px, w - 12, FL + 28, 0.95, R.gold, 8); for (let x = 30; x < w - 30; x++) px.tint(x, 24, 0xa6e3f5, 0.9); }
  if (level === 5 || level === 6) art.fixtures.push({ kind: 'wall_fan', x: 48, y: 34 });
};
export const studentShed = shed(false), staffShed = shed(true);

/** Nền gạch chạy suốt tầng trệt, thẳng hàng giữa các gian. */
function openFloor(px: Px, w: number): void {
  px.rect(0, FL, w, H - FL, (x, y) => ditherRamp([R.floorGrey[0], R.floorGrey[1], R.floorGrey[2]], 0.72 - (y - FL) / 100 + smoothNoise(x / 26, y / 9, 7) * 0.12, x, y));
  for (const d of [9, 21, 36, 54]) for (let x = 0; x < w; x++) px.tint(x, FL + d, R.floorGrey[4], 0.45);
  for (let i = -3; i * 32 < w + 40; i++) for (let y = FL; y < H; y++) px.tint(Math.round(i * 32 + (y - FL) * 0.35), y, R.floorGrey[4], 0.35);
  px.rect(0, FL, w, 1, INK_SOFT);
  for (let y = 1; y < 7; y++) for (let x = 0; x < w; x++) px.tint(x, FL + y, 0x4a4456, 0.26 - y * 0.035);
}
/** Dầm trần và cột vuông của tầng trệt. */
function beams(px: Px, w: number, columns: readonly number[]): void {
  px.rect(0, 0, w, 8, (x, y) => ditherRamp([R.wallCream[0], R.wallCream[1], R.wallCream[2]], y / 9, x, y)); px.rect(0, 8, w, 1, INK_SOFT);
  for (const x of columns) {
    px.box(x, 8, 13, FL - 2, (i) => (i - x < 4 ? R.wallCream[0] : i - x < 9 ? R.wallCream[1] : R.wallCream[3]) as Hex, INK);
    px.box(x - 2, 8, 17, 6, R.green[1], INK); px.box(x - 2, FL - 2, 17, 10, R.green[2], INK); px.rect(x - 1, FL - 1, 15, 2, R.green[0]);
  }
}
/** Hành lang trống của Tầng 1: một bên là hàng cột, phía sau là vườn cây sát tường rào. */
export function paintArcade(w: number, seed: number): Px {
  const px = finePx(w, H);
  px.rect(0, 0, w, FL, (x, y) => (y < 74 ? ditherRamp([0xcfe8f0, 0xdff0f2, 0xeef7f2], y / 74, x, y) : ditherRamp([R.leaf[1], R.leaf[2], R.leaf[3]], (y - 74) / 60 + smoothNoise(x / 22, y / 8, seed) * 0.5, x, y)));
  for (let i = 0; i * 34 < w + 30; i++) F.bush(px, i * 34 - 12, 104, 52, 34 + ((i + seed) % 3) * 8, i * 3 + seed, (i + seed) % 2 === 0);
  // Tường rào sau thấp, rồi lan can hoa sắt sát mép hành lang.
  px.box(-2, 98, w + 4, 14, (x, y) => ((y - 98) % 5 === 0 || (Math.floor(x) + (Math.floor((y - 98) / 5) % 2) * 6) % 12 === 0 ? 0xc99a7c : 0xdeb493) as Hex, INK_SOFT);
  px.rect(0, FL - 24, w, 3, R.steelBlue[1]); px.rect(0, FL - 21, w, 1, INK); for (let x = 4; x < w; x += 9) { px.rect(x, FL - 20, 2, 18, R.steelBlue[2]); px.rect(x + 2, FL - 20, 1, 18, INK_SOFT); } px.rect(0, FL - 3, w, 2, R.steelBlue[2]);
  openFloor(px, w);
  beams(px, w, w > 300 ? [4, 186, w - 17] : [4, w - 17]);
  F.lamp(px, Math.round(w * 0.3), 14, R.steelBlue); F.lamp(px, Math.round(w * 0.72), 14, R.steelBlue);
  F.plant(px, w > 300 ? 98 : 60, FL + 14, 1, R.brick, 3 + seed); F.plant(px, w - 70, FL + 14, 0.9, R.steelBlue, 5 + seed);
  return soften(px, { round: false });
}
/** Sảnh chính: tường lớn để treo bảng, nền gạch bóng, mở thông hai bên. */
export function paintLobby(w: number): Px {
  const px = finePx(w, H);
  px.rect(0, 0, w, FL, (x, y) => ditherRamp([R.wallCream[0], R.wallCream[1], R.wallCream[2]], Math.max(0, 0.8 - y / 60) * 0.6 + Math.abs(x / w - 0.5) * 0.5, x, y));
  px.grain(0, 0, w, FL, R.wallCream[3] as Hex, 0.14, 14, 5);
  px.rect(0, FL - 34, w, 34, (x, y) => ((y - FL + 34) % 11 === 0 || (x + (Math.floor((y - FL + 34) / 11) % 2) * 11) % 22 === 0 ? 0xffffff : hash2(Math.floor((x + (Math.floor((y - FL + 34) / 11) % 2) * 11) / 22), Math.floor((y - FL) / 11), 3) > 0.7 ? R.leafCool[0] : R.leafCool[1]) as Hex);
  px.rect(0, FL - 37, w, 3, 0xffffff); px.rect(0, FL - 34, w, 1, R.leafCool[3]); px.rect(0, FL - 5, w, 5, R.leafCool[3]);
  openFloor(px, w);
  // Gạch ghép hình hoa giữa sảnh.
  const m = w / 2, y = FL + 40;
  px.ellipse(m, y, 78, 21, R.clay[1], R.clay[3]); px.ellipse(m, y, 66, 17, R.floorTan[0], R.clay[2]);
  for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; px.poly([[m, y], [m + Math.cos(a - 0.24) * 40, y + Math.sin(a - 0.24) * 10.5], [m + Math.cos(a) * 60, y + Math.sin(a) * 15.5], [m + Math.cos(a + 0.24) * 40, y + Math.sin(a + 0.24) * 10.5]], (k % 2 ? R.leafCool[1] : R.clay[2]) as Hex); }
  px.ellipse(m, y, 7, 3, R.gold[1], R.gold[3]);
  beams(px, w, [4, w - 17]);
  for (const x of [0.25, 0.5, 0.75]) F.tubeLight(px, Math.round(w * x) - 17, 11);
  // Ghế dài gỗ hai bên cho người chờ.
  for (const x of [26, w - 92]) { px.box(x, FL + 2, 66, 5, R.wood[1], INK); px.box(x + 1, FL - 14, 64, 4, R.wood[1], INK); px.box(x + 1, FL - 7, 64, 4, R.wood[2], INK); for (const d of [4, 58]) px.box(x + d, FL + 7, 4, 9, R.wood[3], INK); }
  return soften(px, { round: false });
}
/** Chỗ ngồi chờ trên hai ghế dài ở sảnh, tính từ góc ô. */
export const LOBBY_BENCHES = { y: FL + 14, xs: [42, 76, 318, 350] } as const;
export const GROUND = WORLD.groundY;
