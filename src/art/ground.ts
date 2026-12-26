import { at, weather } from './masonry';
import { CREAM, PAL } from './palette';
import { CLASSIC, type Site } from './site';
import { SHED_DOOR, shedDoorX } from '../engine/worldLayout';
import * as F from './furniture';
import { clump, finePx, hash2, mixHex, smoothNoise, type Hex, type Px, type Ramp } from './px';
import { INK, INK_SOFT, R } from './ramps';
import type { Painter } from './rooms';
import { crisp } from './crisp';

const FL = F.FLOOR_LINE, H = F.ROOM_H;
const faded = (ramp: Ramp): Ramp => ramp.map((c) => mixHex(c, 0x9b8a6c, 0.24)) as unknown as Ramp;

/** Cửa cuốn ở vách sau nhà xe, nhìn ra ngõ có tường gạch và bụi cây. */
function backDoor(px: Px, wide: number, level: number, lv: number): void {
  const { w, top, sill } = SHED_DOOR, left = shedDoorX(wide) - w / 2, frame = (lv === 1 ? (level === 1 ? R.brick : R.steelBlue) : lv === 2 ? R.leafCool : R.white) as Ramp;
  const brick = F.brickwork(left, top + 16, 13, 6.6, 0xf0dcc8, (c, r) => mixHex(0xe9bd9d, 0xd9a081, hash2(c, r, 4) * 0.8));
  px.slab(left, top, w, sill - top, 0, (x, y) => (y < top + 16 ? F.outdoors(x - left, y - top + 4, w, 40, 'sky') : y < top + 18.5 ? (y < top + 17 ? 0xe8937a : 0xc96f58) : y < sill - 12 ? brick(x, y) : F.wash([0xe3d8c6, 0xcfc3b1], (y - sill + 12) / 12, x, y)), undefined, 1, true);
  clump(px, [[left + 9, top + 19, 10, 7], [left + w - 8, top + 23, 9, 9]], R.leaf, 12, { accent: [0xffc3cf, 0xf79db2, 0xfff3d6], accentRate: 0.3 });
  // Khung cửa tròn góc, hộp cuốn phía trên còn thò ra vài nan tôn.
  for (let i = 0; i < 2; i++) px.slab(left, top - 1 + i * 2.5, w, 2.5, 1, i ? R.metal[1] : R.metal[0]);
  const post = (p: Px, x: number) => p.slab(x, top - 4, 4, sill - top + 4, 1.6, (i) => (i < x + 1.4 ? mixHex(frame[0] as Hex, 0xffffff, 0.3) : (frame[1] as Hex)), undefined, 1, true);
  px.part(INK, (p) => { post(p, left - 4); post(p, left + w); });
  px.part(INK, (p) => p.slab(left - 5, top - 10, w + 10, 9, 4, (_, y) => (y < top - 7.6 ? mixHex(frame[0] as Hex, 0xffffff, 0.4) : y > top - 3.4 ? (frame[2] as Hex) : (frame[1] as Hex)), undefined, 1, true));
  px.slab(left, sill - 0.5, w, 2, 1, R.metal[1]);
}

/** Nhà xe: mái tôn gỉ, mái tôn mới rồi mái kính; giá dựng xe hai bên, lối dắt ở giữa. */
const shed = (staff: boolean): Painter => (px, w, lv, art, level) => {
  const wall = level === 1 ? faded(R.wallYellow) : lv === 1 ? R.wallYellow : lv === 2 ? R.wallMint : R.wallWhite, c = shedDoorX(w), near = c - SHED_DOOR.w / 2 - 12;
  F.roomShell(px, w, wall, level >= 9 ? (level === 10 ? R.blue : R.green) : R.cement, 'cement', level === 1 ? 0.8 : 0);
  if (level >= 3) F.wainscot(px, w, lv === 1 ? R.clay : lv === 2 ? R.steelBlue : R.blue, level >= 7 ? 'tile' : 'paint', 28);
  if (lv < 3) {
    const tin: Ramp = level === 1 ? R.brick : level < 6 ? R.steelBlue : R.leafCool;
    // Mái tôn: sóng tròn đều, mép dưới lượn; mái cũ loang vài mảng gỉ mềm.
    const deep = level >= 6 ? 13 : 10;
    px.slab(0, 0, w, deep + 3, 0, (x, y) => {
      const n = Math.sin((x / 8) * Math.PI * 2), end = deep + n * 1.2;
      if (y > end) return null;
      const rust = level === 1 && smoothNoise(x / 19, y / 8, 7) > 0.56, base = rust ? R.steelBlue : tin;
      return y > end - 0.8 ? mixHex(tin[3] as Hex, INK, 0.2) : n > 0.4 ? mixHex(base[0] as Hex, 0xffffff, 0.15) : n > -0.4 ? (base[1] as Hex) : mixHex(base[1] as Hex, base[2] as Hex, 0.7);
    }, undefined, 1, true);
    if (level === 1) for (const x of [38, 121, w - 60]) px.slab(x, 1, 8, 5, 2.2, 0xd6eef5, R.brick[2], 0.5);
  } else {
    px.slab(0, 0, w, 18, 0, (x, y) => ((x + y * 0.9) % 33 < 5 ? 0xffffff : F.outdoors(x % 99, y, 99, 40, 'sky')), undefined, 1, true);
    for (let x = 0; x < w; x += 33) px.slab(x, 0, 3, 18, 1, (i) => (i < x + 1 ? 0xffffff : R.steelBlue[1]), undefined, 1, true);
    px.slab(-2, 17, w + 4, 3.5, 1.5, (_, y) => (y < 18 ? 0xffffff : R.steelBlue[1]), undefined, 1, true); px.rect(0, 20.5, w, 0.5, R.steelBlue[3]);
    for (let k = -1; k * 66 < w; k++) px.tintPoly([[k * 66 + 40, 21], [k * 66 + 62, 21], [k * 66 + 4, FL - 6], [k * 66 - 18, FL - 6]].filter(([x]) => (x as number) > -200) as unknown as Parameters<Px['tintPoly']>[0], 0xffffff, 0.14);
  }
  // Gạch thông gió, sau thay bằng lam nhôm.
  const vents = [32, 50, ...(staff ? [] : [68, 86]), w - 50, w - 68, ...(staff ? [] : [w - 86, w - 104])];
  if (level < 7) for (const x of vents) { px.slab(x + 0.5, 46, 17, 15, 2.5, mixHex(wall[1] as Hex, 0xffffff, 0.25), wall[3] as Hex, 0.5); for (const [cx, cy] of [[5, 5], [13, 5], [5, 11], [13, 11]] as const) for (const [dx, dy] of [[0, -1.7], [1.7, 0], [0, 1.7], [-1.7, 0]] as const) px.ellipse(x + cx - 0.5 + dx, 45.5 + cy + dy, 1, 1, mixHex(R.board[1], wall[3] as Hex, 0.4)); }
  else for (const x of [34, w - 78]) for (let k = 0; k < 4; k++) px.slab(x, 46 + k * 4.5, 44, 3.5, 1.7, (_, y) => (y < 47 + k * 4.5 ? 0xffffff : R.metal[0]), R.metal[2], 0.5, true);
  backDoor(px, w, level, lv);
  // Vách lưới mắt cáo hoặc vách kính bên phải, khung bo góc.
  const rim = (level === 1 ? R.brick[1] : level >= 7 ? 0xffffff : R.steelBlue[0]) as Hex;
  F.onSide(px, w, 'right', 0.08, 0.9, 20, 90, (a, b, W, H) => {
    const x = Math.min(a, W - a), y = Math.min(b, H - b), e = x < 2.6 && y < 2.6 ? 2.6 - Math.hypot(2.6 - x, 2.6 - y) : Math.min(x, y);
    if (e < 0) return null;
    if (e < 0.6) return mixHex(R.steelBlue[3], INK, 0.3);
    if (e < 2.2) return rim;
    const c = F.outdoors(a, b, W, H, 'tree');
    if (level >= 7) return (a * 2 + b * 0.6) % 24 < 3 ? 0xffffff : mixHex(c, 0xffffff, 0.2);
    const p = (((a * 1.6 + b) % 7) + 7) % 7, q = (((a * 1.6 - b) % 7) + 7) % 7;
    return p < 0.8 || q < 0.8 ? (level === 1 ? 0xb58a6e : R.steelBlue[0]) : mixHex(c, 0xffffff, 0.18);
  });
  if (level === 1) F.bareBulb(px, near - 26, 14); else if (level < 5) { F.lamp(px, near - 26, 12, R.steelBlue); F.lamp(px, w - near + 26, 12, R.steelBlue); } else for (const x of [52, w - 86]) F.tubeLight(px, x, lv === 3 ? 22 : 15);
  if (level === 8) {
    px.poly([[c - 34, H - 2], [c + 34, H - 2], [c + 21, FL + 22], [c - 21, FL + 22]], 0x93d1b1, 0x6bab8c); px.part(0x93d1b1, (p) => p.poly([[c - 6, H - 13], [c, H - 26], [c + 6, H - 13]], 0xffffff));
    for (const x of [30, w - 70]) { px.part(INK_SOFT, (p) => p.slab(x, FL - 4, 40, 5, 2.4, R.plastic[0])); for (let i = 0; i < 3; i++) px.slab(x + 5 + i * 12, FL - 3, 5, 3, 1.4, i === 1 && x > c ? 0xee6b5b : 0x7fdc98); }
  }
  // Từ bậc có đèn sáng, lối dắt giữa được sơn riêng cho dễ thấy.
  if (level >= 5) px.tintPoly([[c - 30, FL + 8], [c + 30, FL + 8], [c + 46, H], [c - 46, H]], lv === 3 ? 0xffffff : 0x6f8f9e, 0.3);
  // Vạch kẻ ô và ba hàng giá dựng xe hai bên.
  const paint: Hex = level === 1 ? 0xb9b2a4 : level >= 9 ? 0xffffff : lv === 1 ? 0xf0ead8 : 0xf9c846, count = staff ? 5 : 8;
  for (const side of [0, 1]) for (let i = 0; i <= count; i++) { const u = i / count, top = 34 + u * (near - 40), low = 14 + u * (near - 26); if (level === 1 && i % 3 === 1) continue; px.line(side ? w - low : low, H - 2, side ? w - top : top, FL + 16, mixHex(paint, 0xffffff, 0.25), level > 1 ? 1.5 : 0.5); }
  if (level >= 6) for (const side of [0, 1]) for (let i = 0; i < count; i++) { const u = (i + 0.5) / count, low = 14 + u * (near - 26), x = Math.round(side ? w - low : low) - 4; px.slab(x, H - 10, 9, 7, 2.4, 0xffffff, 0xa9b9c4, 0.5); px.slab(x + 3.2 + (i % 3) * 0.6, H - 8.5, 1.6, 4, 0.8, 0x5b8fc4); }
  const long = near - 32;
  for (const x of [28, w - 28 - long]) {
    if (level < 3) px.part(INK_SOFT, (p) => p.slab(x, FL + 13, long, 2.5, 1.2, (level === 1 ? R.brick[1] : R.metal[1]) as Hex));
    else px.part(INK_SOFT, (p) => { for (let k = 6; k < long - 8; k += 13) p.curve([[x + k, FL + 16], [x + k, FL + 7], [x + k + 3.2, FL + 3], [x + k + 6.4, FL + 7], [x + k + 6.4, FL + 16]], (lv === 1 ? R.metal[0] : lv === 2 ? R.steelBlue[0] : R.gold[1]) as Hex, 1.6); p.slab(x + 2, FL + 14, long - 4, 3, 1.4, R.metal[0]); });
  }
  if (level >= 4) for (const x of [near - 16, w - near + 3]) { px.part(INK, (p) => p.slab(x + 1, 87, 11, 16, 3, (_, y) => (y < 88.6 ? 0xf7917f : 0xe2553f), undefined, 1, true)); px.slab(x + 4, 91, 5, 8, 2, 0xfff3e6); }
  if (level >= 5) { px.part(INK, (p) => p.ellipse(w - 44, 34, 7.4, 7.4, 0xf5794f)); px.ellipse(w - 44, 34, 5.6, 5.6, 0xd3eef6); px.line(w - 48, 36, w - 43, 30.5, 0xffffff, 1); }
  if (level >= 6) { px.part(INK_SOFT, (p) => { p.slab(28, 22, 11, 6, 2.6, 0xffffff); p.ellipse(39, 24.5, 2, 2, R.plastic[0]); }); px.slab(38.6, 24, 1, 1, 0.5, 0xee6b5b); }
  if (level >= 7) for (const x of staff ? (level >= 9 ? [28, 43, w - 42] : [42, w - 42]) : level >= 9 ? [76, 98, w - 50] : [76, w - 50]) { px.part(INK, (p) => { p.slab(x + 1, 86, 12, 38, 4, (i) => (i < x + 3 ? 0xffffff : 0xeef3f3), undefined, 1, true); p.curve([[x + 13, 102], [x + 18, 107], [x + 14, 118]], 0x6fae84, 1); }); px.slab(x + 3, 90, 8, 9, 2.4, 0x7fdc98); px.poly([[x + 8, 91], [x + 4.5, 95], [x + 7, 95], [x + 6, 98], [x + 9.6, 94], [x + 7, 94]], 0xffffff); }
  // Nhà xe thầy cô có kệ để mũ bảo hiểm; nhà xe học sinh có bơm tay và bảng ghi chỗ mượn khóa.
  if (staff) {
    px.part(INK, (p) => p.slab(30, 78, near - 48, 3, 1.4, R.wood[1]));
    for (let i = 0; i < Math.floor((near - 52) / 12); i++) { const x = 37 + i * 12; const c = ([0xee6b5b, 0x7fb2dc, 0xfffdf6, 0xfbd266] as Hex[])[i % 4] as Hex; px.part(INK, (p) => p.slab(x - 5, 70, 10.5, 7.5, 4.6, (a, b) => (b > 75.4 ? 0x6b5a60 : a < x - 1.5 && b < 73 ? mixHex(c, 0xffffff, 0.5) : c), undefined, 1, true)); }
  } else {
    px.slab(36, 70, 34, 25, 2.6, 0xfff9ea, R.wood[1], 1); for (let i = 0; i < 4; i++) { px.slab(41, 75 + i * 4.4, 14, 1.2, 0.6, 0xcbb9a6); px.slab(59, 74 + i * 4.4, 3, 3, 1.2, i % 2 ? 0xe9dfd2 : 0x8fd08a); }
    px.part(INK, (p) => { p.curve([[w - 78, 118], [w - 72, 119], [w - 70, 108]], 0x6b5a60, 1.2); p.slab(w - 82, 98, 4.5, 24, 2, 0xee6b5b); p.slab(w - 87, 94, 14.5, 3.5, 1.7, R.wood[1]); p.slab(w - 86, 121, 12.5, 3, 1.4, R.metal[1]); });
  }
  if (level >= 9) F.plant(px, 14, FL + 28, 0.9, R.white, 5);
  if (level >= 10) { px.slab(F.INSET, 19.5, w - F.INSET * 2, 1.5, 0.7, R.gold[1]); F.plant(px, w - 12, FL + 28, 0.95, R.gold, 8); px.slab(30, 24, w - 60, 1, 0.5, 0xc6effa); }
  if (level === 5 || level === 6) art.fixtures.push({ kind: 'wall_fan', x: 62, y: 30 });
};
export const studentShed = shed(false), staffShed = shed(true);

/** Nền gạch bo góc chạy suốt tầng trệt, thẳng hàng giữa các gian. */
function openFloor(px: Px, w: number, s: Site = CLASSIC): void {
  F.paving(px, 0, FL, w, H - FL, [0, 9, 21, 36, 54, H - FL + 1], 32, 0.35, s.level === 0 || s.level >= 5 ? (s.level === 0 ? R.floorGrey : s.floor) : R.floorGrey.map((c, i) => mixHex(c, s.floor[i] as Hex, 0.6)));
  for (const [deep, a] of [[2, 0.12], [4.5, 0.1], [8, 0.07]] as const) px.tintRect(0, FL, w, deep, 0x4a4456, a);
}
/** Cột tròn có đế và mũ sơn xanh; dầm trần sáng. */
function beams(px: Px, w: number, columns: readonly number[], s: Site = CLASSIC): void {
  const { wall, beam } = s;
  px.slab(-2, -2, w + 4, 10.5, 0, (x, y) => (y > 7.4 ? 0xb99a62 : y > 6 ? 0xfff6dc : F.wash([wall[0], wall[1]] as Hex[], y / 8, x, y)), undefined, 1, true);
  for (const x of columns) {
    px.part(INK, (p) => p.slab(x, 9, 13, FL - 4, 2, (i) => (i < x + 3 ? s.gloss : i < x + 8.5 ? (wall[0] as Hex) : i < x + 11 ? (wall[1] as Hex) : (wall[2] as Hex)), undefined, 1, true));
    const cap = (p: Px, y: number, h: number) => p.slab(x - 2, y, 17, h, 2.6, (_, j) => (j < y + 1.6 ? mixHex(beam[0] as Hex, CREAM, 0.4) : j > y + h - 1.6 ? (beam[2] as Hex) : (beam[1] as Hex)), undefined, 1, true);
    px.part(INK, (p) => { cap(p, 8, 6); cap(p, FL - 2, 10); });
  }
}
/** Lan can hoa sắt sát mép hành lang: tay vịn tròn, song cách đều, mỗi nhịp một vòng tròn. */
function lowRail(px: Px, w: number, iron: Ramp = R.steelBlue): void {
  px.part(iron[2] as Hex, (p) => { for (let x = 5; x < w; x += 10) p.slab(x, FL - 20, 2, 19, 1, iron[0] as Hex); p.slab(-3, FL - 4, w + 6, 2, 1, iron[1] as Hex); });
  px.part(INK_SOFT, (p) => p.slab(-3, FL - 24, w + 6, 3.5, 1.7, (_, y) => (y < FL - 22.8 ? CREAM : (iron[0] as Hex)), undefined, 1, true));
}
/** Hành lang trống của Tầng 1: một bên là hàng cột, phía sau là vườn cây sát tường rào. */
export function paintArcade(w: number, seed: number, s: Site = CLASSIC): Px {
  const px = finePx(w, H);
  px.slab(0, 0, w, FL, 0, (x, y) => (y < 78 ? F.outdoors(x, y, w, 150, 'sky') : F.wash([R.leaf[0], R.leaf[1]] as Hex[], (y - 74) / 60, x, y)), undefined, 1, true);
  for (let i = 0; i * 34 < w + 30; i++) F.bush(px, i * 34 - 12, 104, 52, 34 + ((i + seed) % 3) * 8, i * 3 + seed, (i + seed) % 2 === 0);
  px.slab(-3, 97, w + 6, 15, 0, F.brickwork(-3, 99, 13, 6, 0xf0dcc8, (c, r) => mixHex(0xe9bd9d, 0xdaa386, hash2(c, r, 4) * 0.8)), undefined, 1, true); px.slab(-3, 95.5, w + 6, 3, 1.4, 0xe8937a, 0xb8654f, 0.5);
  lowRail(px, w, s.rail.iron);
  openFloor(px, w, s);
  beams(px, w, w > 300 ? [4, 186, w - 17] : [4, w - 17], s);
  F.lamp(px, Math.round(w * 0.3), 14, R.steelBlue); F.lamp(px, Math.round(w * 0.72), 14, R.steelBlue);
  F.plant(px, w > 300 ? 98 : 60, FL + 14, 1, R.brick, 3 + seed); F.plant(px, w - 70, FL + 14, 0.9, R.steelBlue, 5 + seed);
  return crisp(px, { corner: false });
}
/** Sảnh chính: tường lớn để treo bảng, nền gạch bóng, mở thông hai bên. */
/** Sảnh chính: tường, chân tường và cột theo cùng chất liệu với mặt tiền từng cấp. */
export function paintLobby(w: number, s: Site = CLASSIC): Px {
  const { wall } = s, dado: readonly [Hex, Hex, Hex] = s.level === 0 || (s.level >= 5 && s.level < 9) ? [0xb7dd9a, 0x98cb7d, 0xe4f3dc] : s.level < 5 ? [at(PAL.chop_xanh, 0), mixHex(at(PAL.chop_xanh, 0), at(PAL.chop_xanh, 1), 0.35), mixHex(at(PAL.chop_xanh, 0), CREAM, 0.3)] : s.level < 13 ? [at(PAL.hoa_cuong, 0), at(PAL.hoa_cuong, 1), CREAM] : s.level < 17 ? [at(PAL.granite, 0), at(PAL.granite, 1), CREAM] : [at(PAL.granite, 0), mixHex(at(PAL.granite, 0), at(PAL.granite, 1), 0.6), at(PAL.dong_vang, 0)], fresh = s.level === 0 || (s.level >= 5 && s.level < 9);
  const px = finePx(w, H);
  px.slab(0, 0, w, FL, 0, (x, y) => F.wash([mixHex(wall[0] as Hex, CREAM, 0.2), wall[0] as Hex, wall[1] as Hex], Math.max(0, 0.7 - y / 60) * 0.6 + Math.abs(x / w - 0.5) * 0.45, x, y), undefined, 1, true);
  // Chân tường ốp gạch xanh bo góc, chỉ trắng phía trên.
  px.slab(0, FL - 36, w, 31, 0, s.level > 0 && s.level < 4 ? (_, y) => (y < FL - 33 ? dado[2] : y > FL - 9 ? dado[1] : dado[0]) : F.brickwork(0, FL - 36, 18, 10.3, dado[2], (c, r) => mixHex(dado[0], dado[1], hash2(c, r, 3))), undefined, 1, true);
  px.slab(-3, FL - 39, w + 6, 4, 1.8, (_, y) => (y < FL - 37.4 ? CREAM : 0xf3efe2), fresh ? 0xa9bf93 : dado[1], 0.5, true); px.slab(-3, FL - 6, w + 6, 6, 1.6, (_, y) => (y < FL - 4.6 ? (fresh ? 0xa9d58c : dado[0]) : fresh ? 0x7db868 : dado[1]), undefined, 1, true);
  openFloor(px, w, s);
  if (s.level === 1 || s.level === 2) weather(px, 10, 24, w - 20, FL - 66, 19, s.level === 1 ? 1 : 2);
  // Gạch ghép hình bông hoa giữa sảnh, cánh tròn đều.
  const m = w / 2, y = FL + 40, disc = (r: number, c: Hex) => px.ellipse(m, y, r, r * 0.27, c);
  disc(79, R.clay[2]); disc(77.5, 0xf0b983); disc(69, 0xfff3d8); disc(66.5, 0xf6dba8);
  for (const [n, long, wide, c, off] of [[8, 60, 9, 0x8cc873, Math.PI / 8], [8, 48, 9, 0xe99a63, 0]] as const) for (let k = 0; k < n; k++) {
    const a = off + (k * Math.PI * 2) / n, u = [Math.cos(a), Math.sin(a)] as const;
    px.polyFine(Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * Math.PI * 2, r = long / 2 + Math.cos(t) * (long / 2 - 3), s = Math.sin(t) * wide; return [m + u[0] * r - u[1] * s, y + (u[1] * r + u[0] * s) * 0.27] as const; }), (x, j) => (Math.hypot(x - m, (j - y) / 0.27) > long - 9 ? mixHex(c, 0xffffff, 0.3) : c));
  }
  disc(11, 0xc98a2c); disc(9.6, 0xfbd266); disc(4.4, 0xfff3c4);
  beams(px, w, [4, w - 17], s);
  for (const x of [0.25, 0.5, 0.75]) F.tubeLight(px, Math.round(w * x) - 17, 11);
  // Ghế dài gỗ hai bên cho người chờ.
  for (const x of [26, w - 92]) bench(px, x, FL + 16, 66);
  return crisp(px, { corner: false });
}
/** Ghế dài nan gỗ, tay vịn cong. */
function bench(px: Px, x: number, base: number, w: number): void {
  F.shadow(px, x + w / 2, base, w / 2 + 2, 3);
  px.part(INK, (p) => { for (const d of [4, w - 7]) { p.slab(x + d, base - 30, 3, 29, 1.4, R.wood[2]); } });
  px.part(INK, (p) => { for (const [y, h] of [[base - 30, 4.5], [base - 23, 4.5], [base - 14, 5]] as const) p.slab(x + 1, y, w - 2, h, 2.2, (_, j) => (j < y + 1.3 ? mixHex(R.wood[0], 0xffffff, 0.3) : R.wood[1]), undefined, 1, true); });
}
