import { bareWall } from '../windows';
import { toiletPlan } from '../../data/toilets';
import { crisp } from '../crisp';
import { finePx, mixHex, type Hex, type Px, type Ramp } from '../px';
import { F, FOOT, INK, INK_SOFT, K, OAK, R, pick, type Interior } from './common';
import { FRESH, LIME, PLAIN, cool } from './skin';

const NAM: Hex = 0x3d7eb8, NU: Hex = 0xd96b6b, BRASS: Hex = 0xd9ae4e, FL = F.FLOOR_LINE;
const COMPACT: Ramp = [0x7f9fb0, 0x628496, 0x4d6b7b, 0x3b5462, 0x2c404c];
const STONE: Ramp = [0xf2ede2, 0xe6dfd1, 0xd2c8b6, 0xb0a48f, 0x8a7f6d];
const DARK: Ramp = [0x7d8790, 0x69737c, 0x565f68, 0x434b53, 0x333a41];

interface StallLook { side: Ramp; door: Ramp; top: number; b: number }
const stallLook = (lv: number): StallLook => ({ side: lv <= 2 ? R.brick : lv <= 5 ? R.white : lv <= 8 ? COMPACT : OAK, door: lv <= 3 ? R.wood : lv <= 5 ? R.metal : lv <= 8 ? COMPACT : lv === 10 ? STONE : OAK, top: FL - (lv >= 6 ? 74 : 66), b: FL + 5 });
/** Một buồng: cửa đóng có biển nam nữ, hoặc cửa mở thấy bệ sứ trắng và cuộn giấy. */
function stall(px: Px, X: number, W: number, lv: number, tag: Hex, ajar: boolean): void {
  const { door, top, b } = stallLook(lv);
  px.slab(X - 0.5, top + 4, W + 1, b - top - 5, 1, (_, j) => (j > b - 7 ? 0x6b625c : ajar ? 0xd9e2e4 : 0x857a72), undefined, 1, true);
  if (ajar) { px.part(INK_SOFT, (p) => { p.slab(X + 5, b - 28, W - 12, 11, 2, 0xfffdf8); p.slab(X + 4, b - 18, W - 9, 6, 2.8, 0xf6f8f8); p.slab(X + 7, b - 13, W - 16, 8, 1.8, 0xe6ecee); }); if (lv >= 5) px.slab(X + W - 6, b - 32, 4, 4, 1.8, 0xfffdf8, 0xa9b4bc, 0.5); }
  const dw = ajar ? W * 0.36 : W - 1;
  px.part(INK, (p) => p.slab(X, top + 5, dw, b - top - 12, 1.2, (a, j) => (lv <= 3 ? (Math.floor((a - X) / 5) % 2 ? (door[1] as Hex) : (door[0] as Hex)) : lv >= 9 && lv < 10 && Math.sin(j / 3 + a / 9) > 0.82 ? (door[2] as Hex) : a < X + 1.6 ? mixHex(door[0] as Hex, 0xffffff, 0.3) : (door[lv >= 6 ? 0 : 1] as Hex)), undefined, 1, true));
  if (!ajar) { px.slab(X + W - 6, top + 32, 2, 5, 1, lv === 10 ? BRASS : lv <= 3 ? R.woodDark[2] : 0xf0f3f5); px.slab(X + W / 2 - 4, top + 11, 8, 8, 1.6, tag, 0xfffaf0, 0.6); figure(px, X + W / 2, top + 12.4, tag === NU); }
  if (lv >= 6) for (const u of [X + 1, X + W - 3]) px.rect(u, b - 6, 1.6, 5, 0xd5dde4);
}
/** Dãy buồng: vách gạch cửa gỗ, vách ốp cửa nhôm, vách compact, vách vân gỗ. Cửa nào cũng đóng, buồng mở là hình rời đặt lên sau. */
function stalls(px: Px, x: number, n: number, w: number, lv: number, tag: (i: number) => Hex): void {
  const { side, top, b } = stallLook(lv);
  px.part(INK, (p) => p.slab(x, top, n * w + 4, b - top, 1.6, lv <= 2 ? F.brickwork(x, top, 9, 5, 0xe0cdb8, (c, r) => ((c + r) % 3 ? 0xc98a6c : 0xd79b7c)) : (i) => (i < x + 2 ? mixHex(side[0] as Hex, 0xfffaf0, 0.3) : (side[1] as Hex)), undefined, 1, true));
  for (let i = 0; i < n; i++) stall(px, x + 4 + i * w, w - 4, lv, tag(i), false);
  px.slab(x - 1, top - 1.5, n * w + 6, 3, 1, lv === 10 ? BRASS : lv >= 6 ? 0xd5dde4 : K.lid(side[0] as Hex, top - 1.5), INK_SOFT, 0.5);
}
const tagOf = (kind: string, i: number): Hex => (kind.endsWith('nam') ? NAM : kind.endsWith('nu') ? NU : i ? NU : NAM);
/** Buồng đang mở cửa, đặt đúng chỗ `at` tính từ góc phòng. */
export function openStall(kind: string, lv: number, i: number): { sprite: Px; x: number; y: number } {
  const { wide } = toiletPlan(kind), x = 31 + i * wide, y = stallLook(lv).top, px = finePx(wide + 6, FL + 12 - y);
  px.at(-x, -y, () => stall(px, x + 4, wide - 4, lv, tagOf(kind, i), true));
  return { sprite: crisp(px, { outline: false, corner: false }), x, y };
}
/** Hình người trên biển: áo vuông hoặc váy xòe. */
function figure(px: Px, cx: number, y: number, nu: boolean): void { px.slab(cx - 1, y, 2, 1.8, 0.9, 0xfffaf0); if (nu) px.poly([[cx - 0.4, y + 2], [cx + 0.6, y + 2], [cx + 2.4, y + 5], [cx - 2.2, y + 5]], 0xfffaf0); else px.rect(cx - 1.4, y + 2, 3, 3, 0xfffaf0); }

function urinals(px: Px, x: number, n: number, step: number, lv: number): void {
  if (lv <= 2) { px.part(INK, (p) => p.slab(x, FL - 30, n * step, 34, 2, (_, j) => (j < FL - 26 ? 0xc9c4b8 : j > FL - 6 ? 0x8f897d : 0xb1ab9e), undefined, 1, true)); for (let i = 1; i < n; i++) px.rect(x + i * step, FL - 28, 1, 24, 0x9a9488); return; }
  for (let i = 0; i < n; i++) {
    const cx = x + (i + 0.5) * step;
    px.part(INK_SOFT, (p) => { p.slab(cx - 5, FL - 40, 10, 28, 4, (a) => (a < cx - 2 ? 0xffffff : 0xe9eff1), undefined, 1, true); }); px.slab(cx - 3, FL - 34, 6, 15, 2.6, 0xcfdce1); px.slab(cx - 1, FL - 16, 2, 1.4, 0.6, 0x8a96a0);
    if (lv >= 8) { px.slab(cx - 3.5, FL - 48, 7, 5, 1.4, lv === 10 ? BRASS : 0x5c6b78); px.slab(cx - 0.8, FL - 46.4, 1.6, 1.6, 0.8, 0xee6b5b); } else px.slab(cx - 0.8, FL - 45, 1.6, 5, 0.8, 0xb9c4cb);
    if (lv >= 5 && i < n - 1) px.part(INK_SOFT, (p) => p.slab(x + (i + 1) * step - 1, FL - 44, 2.4, 28, 1, (lv >= 9 ? OAK : COMPACT)[0] as Hex));
  }
}
function sinks(px: Px, x: number, w: number, n: number, lv: number, art: Parameters<Interior>[3]): void {
  if (lv <= 2) { K.basin(px, x, FL + 8, w, n, R.cement); return; }
  if (lv <= 6) { const step = w / n; for (let i = 0; i < n; i++) { const X = x + i * step + step / 2; px.part(INK_SOFT, (p) => { p.slab(X - 3.5, FL - 12, 7, 18, 2, 0xe9eff1); p.slab(X - 10, FL - 21, 20, 9, 4, (_, j) => (j < FL - 19 ? 0xffffff : 0xf0f4f5), undefined, 1, true); }); px.ellipse(X, FL - 20, 7, 1.6, 0xc9dbe2); px.part(INK_SOFT, (p) => p.curve([[X, FL - 21], [X, FL - 27], [X + 3, FL - 27.6], [X + 4, FL - 25]], lv >= 6 ? 0xe6edf0 : R.metal[1], 1.4)); } return; }
  const stone: Ramp = lv >= 9 ? DARK : STONE; F.block(px, x, FL + 8, w, 26, 8, lv === 10 ? STONE : stone, 0); if (lv === 10) px.rect(x + 1, FL - 14, w - 2, 1.2, BRASS);
  for (let i = 0; i < n; i++) { const cx = x + ((i + 0.5) * w) / n; px.ellipse(cx, FL - 22, 9, 2.4, 0xfffdf8, INK_SOFT); px.ellipse(cx, FL - 21.4, 6, 1.2, 0xc9dbe2); px.part(INK_SOFT, (p) => p.curve([[cx - 7, FL - 24], [cx - 7, FL - 31], [cx - 3, FL - 33], [cx - 1.6, FL - 30]], lv === 10 ? BRASS : 0xe6edf0, 1.4)); if (lv >= 8) px.slab(cx - 7.6, FL - 26, 1.4, 1.4, 0.7, 0xee6b5b); }
  void art;
}

export const toilet: Interior = (px, w, lv, art, look) => {
  const staff = look.startsWith('gv'), kind = look.endsWith('nam') ? 'nam' : look.endsWith('nu') ? 'nu' : 'chung', tone: Hex = kind === 'nam' ? NAM : kind === 'nu' ? NU : 0x5f9a8a;
  const wall: Ramp = lv === 1 ? LIME : lv < 4 ? PLAIN : FRESH, tint = (k: number): Hex => mixHex(0xf4f7f6, tone, k);
  F.roomShell(px, w, wall, lv <= 2 ? R.cement : lv <= 3 ? R.floorGrey : lv <= 7 ? (staff ? R.floorTan : R.floorGrey) : lv === 8 ? STONE : DARK, lv <= 2 ? 'cement' : lv <= 7 ? 'check' : 'marble', lv === 1 && !staff ? 0.8 : 0);
  if (lv >= 3) F.ceramic(px, w, 6, lv >= 4 ? 118 : 62, (c, r) => (lv >= 9 ? ((c + r) % 5 === 0 ? 0xf0e6d6 : 0xf7f1e6) : (lv >= 4 && r === (lv >= 8 ? 3 : 5)) ? tint(0.5) : (c * 3 + r * 5) % 11 === 0 ? tint(0.16) : tint(0.05)), lv >= 9 ? 0xd9c9ac : tint(0.24), lv >= 8 ? 14 : 10);
  // Rêu ẩm chân tường: nhà vệ sinh học sinh rõ hơn.
  if (lv === 1) for (let i = 0; i < (staff ? 5 : 16); i++) { const x = 28 + i * (staff ? 44 : 13), h = staff ? 3 : 4 + ((i * 7) % 8); px.tintPoly([[x, FL - 5], [x + 11, FL - 5], [x + 8, FL - 5 - h], [x + 3, FL - 5 - h * 0.7]], 0x6b8a55, 0.4); }
  if (lv >= 2) { px.poly([[34, FL + 17], [w - 34, FL + 17], [w - 32, FL + 20], [32, FL + 20]], lv >= 8 ? 0xb9c4cb : 0x8a847a, INK_SOFT); for (let x = 36; x < w - 36; x += 4) px.rect(x, FL + 18, 1.6, 1.6, 0x5c564e); }
  if (lv === 1) F.bareBulb(px, 196, 12); else if (lv <= 5) { F.tubeLight(px, 176, 7, 34); if (lv >= 5) F.tubeLight(px, 60, 7, 34); } else F.ceiling(px, w, lv >= 9 ? 0xffedb8 : null);
  bareWall(px);
  const { wide, stalls: n, wash } = toiletPlan(look);
  stalls(px, 31, n, wide, lv, (i) => tagOf(look, i));
  const after = 31 + n * wide + 8, W = w - 34 - wash;
  if (kind === 'nam') urinals(px, after - 1, staff ? 2 : 3, (158 - after) / (staff ? 2 : 3), lv);
  const taps = kind === 'nam' || staff ? 2 : 3; sinks(px, wash, W, taps, lv, art);
  // Gương: gương nhỏ, gương dài có kệ, gương viền nhôm, gương viền sáng mảnh.
  if (lv >= 2) {
    const long = kind !== 'nam' || lv >= 7, off = staff ? 15 : 2, mw = long ? W - off - 2 : 18, my = 58, mh = lv >= 7 ? 30 : 24, rim: Hex = lv === 10 ? BRASS : lv >= 7 ? 0xd5dde4 : R.wood[1];
    if (lv === 10) { const half = (W - off - 5) / 2; for (const X of [wash + off, wash + off + 4 + half]) { F.mirror(px, X, my, half, mh, rim); px.slab(X + 2, my + 2, half - 4, mh - 4, 2, null, 0xfff6d0, 0.8); } }
    else { F.mirror(px, wash + (long ? off : (W - mw) / 2), my, mw, mh, rim); if (lv === 9) px.slab(wash + off + 2, my + 2, mw - 4, mh - 4, 2, null, 0xfff6d0, 0.8); }
    if (kind === 'nu' && lv >= 3) { K.chip(px, wash + off, my + mh + 1, mw, 2.6, lv === 10 ? BRASS : lv >= 7 ? 0xe6edf0 : R.woodPale[1], 1); K.jars(px, wash + off + 6, my + mh + 1, [0xf2a3bd, 0xf6cf6b], 6, 5); }
  }
  K.sign(px, art, 58, lv >= 8 ? 33.5 : 36, staff ? 46 : 44, 13, `${staff ? 'GV' : 'HS'} ${kind === 'nam' ? 'NAM' : kind === 'nu' ? 'NỮ' : 'CHUNG'}`, tone, 0xffffff, staff ? (lv >= 7 ? BRASS : R.wood[1]) : mixHex(tone, INK, 0.3));
  // Quạt hút mùi.
  if (lv >= 4) { px.part(INK_SOFT, (p) => p.slab(173, 33, 13, 12, 2, 0xf0f3f5)); px.ellipse(179.5, 39, 4.6, 4.6, 0x5c6b78); for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.4; px.line(179.5, 39, 179.5 + Math.cos(a) * 3.8, 39 + Math.sin(a) * 3.8, 0xc9d6df, 1.4); } }
  cool(px, w, lv);
  if (lv >= 2) K.bin(px, w - 32, FL + 24, 0x5f9a6a, 12);
  if (lv >= 5) for (let i = 0; i < taps; i++) K.chip(px, wash + ((i + 0.5) * W) / taps + 7, FL - 30, 4, 6, pick(i, [[0, 0x9cc9e4], [1, 0xf2a3bd], [2, 0x9fd3ae]] as const), 1.4);
  if (!staff) {
    if (lv >= 5) K.sign(px, art, kind === 'nam' ? 138 : wash + W / 2 + 4, 46, 54, 10, 'RỬA TAY SẠCH NHÉ', 0xeaf6fa, 0x2f6f9c, 0x9ccbee);
    if (lv >= 2) { const X = 88, b = FL + 62; F.shadow(px, X, b, 9, 2.4); px.part(INK, (p) => p.poly([[X - 5, b - 23], [X + 5, b - 23], [X + 8.5, b - 1], [X - 8.5, b - 1]], (_, j) => (j < b - 20 ? 0xfbe08a : 0xf6c93b))); px.poly([[X, b - 19], [X + 4.4, b - 11], [X - 4.4, b - 11]], 0x4a3a34); px.rect(X - 0.5, b - 16.6, 1, 3, 0xf6c93b); px.rect(X - 5, b - 8, 10, 1, 0x4a3a34); px.rect(X - 4, b - 5.6, 8, 1, 0x4a3a34); }
  } else {
    if (lv >= 2) { px.part(INK_SOFT, (p) => p.slab(124, 48, 26, 2.6, 1.2, lv >= 9 ? BRASS : R.wood[1])); for (let i = 0; i < 3; i++) px.slab(128 + i * 8, 50, 1.6, 5, 0.8, 0x8d97a0); if (lv >= 4) px.part(INK_SOFT, (p) => p.poly([[126, 53], [132, 53], [134, 70], [124, 70]], 0xbcd6e2)); }
    if (lv >= 5) { K.chip(px, wash + W - 14, FL - 27, 11, 5, lv === 10 ? BRASS : 0x9cc9c0, 1); px.poly([[wash + W - 11, FL - 27], [wash + W - 8, FL - 31], [wash + W - 5, FL - 27]], 0xfffdf8); }
    if (lv >= 4) F.plant(px, wash + 5, FL - 22, 0.42, R.white, 3); if (lv >= 9) K.frame(px, 98, 30, 24, 16, 'hoa', lv === 10 ? R.gold : OAK, 2);
  }
  if (lv >= 6) { K.chip(px, after - 7, 78, 6, 9, 0xe6edf0, 1.4); px.poly([[after - 6, 87], [after - 2, 87], [after - 3, 91], [after - 5, 91]], 0xfffdf8); }
  if (lv >= 7) { K.chip(px, w - 44, 84, 12, 11, lv >= 10 ? 0x5c6b78 : 0xf0f3f5, 2.4); px.slab(w - 41, 92, 6, 1.4, 0.7, 0x3a4550); if (lv === 10) px.rect(w - 43, 87, 10, 1, BRASS); F.plant(px, 20, FL + 40, 0.95, lv === 10 ? R.gold : R.white, 4); }
  if (lv === 10) { K.chip(px, 160, 32, 8, 10, 0xfffaf0, 2); art.fixtures.push({ kind: 'mist', x: 164, y: 32, fixed: true }); K.purifier(px, w - 52, FL + 14); }
  if (lv <= 2) { K.bucket(px, 40, FL + 40, R.blue, false); K.broom(px, 28, FL + 40); }
  void FOOT;
};
