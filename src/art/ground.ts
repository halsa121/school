import { at, weather } from './masonry';
import { CREAM, PAL } from './palette';
import { CLASSIC, type Site } from './site';
import { SHED_DOOR, shedDoorX } from '../engine/worldLayout';
import * as F from './furniture';
import { clump, finePx, hash2, mixHex, type Hex, type Px, type Ramp } from './px';
import { INK, INK_SOFT, R } from './ramps';
import { crisp } from './crisp';

const FL = F.FLOOR_LINE, H = F.ROOM_H;

/** Cửa cuốn ở vách sau nhà xe, nhìn ra ngõ có tường gạch và bụi cây. */
export function backDoor(px: Px, wide: number, level: number, lv: number): void {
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
