import { SHED_DOOR, shedDoorX } from '../../engine/worldLayout';
import type { RoomLevel } from '../../types';
import { backDoor } from '../ground';
import { hash2, mixHex, roundCorners, smoothNoise, type Hex, type Px, type Ramp } from '../px';
import type { RoomArt } from '../rooms';
import { F, FOOT, INK, INK_SOFT, K, PAL_NAVY, R, type Interior } from './common';
import { FRESH, LIME, PLAIN } from './skin';

const FL = F.FLOOR_LINE, H = F.ROOM_H, NAM: Hex = 0x3d7eb8, NU: Hex = 0xe29189, BRASS: Hex = 0xd9ae4e;
const SLAB: Ramp = [0xc9c5bb, 0xb6b1a6, 0x9c968b, 0x7a756c, 0x5b5751];

/** Nền: đất sỏi, xi măng, bê tông kẻ vạch, gạch khối có rãnh nước, sơn xám, epoxy bóng. */
function ground(px: Px, w: number, lv: number): void {
  const pts = [[F.INSET, FL], [w - F.INSET, FL], [w, H], [0, H]] as const;
  if (lv === 1) {
    px.polyFine(pts, (x, y) => { const n = smoothNoise(x / 26, y / 9, 4); return hash2(Math.floor(x), Math.floor(y), 5) > 0.965 ? 0x8d7860 : n > 0.62 ? 0xd2b78f : n > 0.36 ? 0xc6a97f : 0xb9996f; });
    for (let i = 0; i < 40; i++) { const x = 16 + hash2(i, 1) * (w - 32), y = FL + 6 + hash2(i, 2) * (H - FL - 10); px.slab(x, y, 2 + hash2(i, 3) * 2, 1.6, 0.8, i % 3 ? 0xa9a192 : 0xd9d0bf); }
  } else if (lv >= 7) {
    const c: readonly Hex[] = lv === 10 ? [0xa9bccb, 0x93a9bb, 0x7f97ab] : [0xb9bfc4, 0xa7aeb4, 0x959da4];
    px.polyFine(pts, (x, y) => { const g = Math.abs((((x + (y - FL) * 0.4) / w) * 5) % 1 - 0.5); return lv === 10 && g < 0.09 ? 0xcfdde7 : lv === 10 && g < 0.14 ? 0xbccedb : F.wash(c, 0.1 + (y - FL) / 90, x, y); });
  } else if (lv >= 5) {
    const brick = F.brickwork(0, FL, 16, 7, 0x9a9489, (c, r) => ([0xc9c2b4, 0xbdb5a6, 0xd2ccc0] as const)[Math.floor(hash2(c, r, 5) * 3)] as Hex);
    px.polyFine(pts, (x, y) => brick(x, y));
    px.rect(14, FL + 37, w - 28, 2.4, 0x6b665e); for (let x = 16; x < w - 16; x += 4) px.rect(x, FL + 37.6, 2, 1.2, 0x8d877d);
  }
}
/** Để thoáng: mái tôn, mái vòm, mái lấy sáng, pin mặt trời. */
function roof(px: Px, w: number, lv: number): void {
  if (lv >= 10) {
    px.slab(0, 0, w, 17, 0, (x, y) => { const a = x % 24, b = y % 8.5; return a < 1 || b < 0.8 ? 0xc9d6df : a < 1.8 || b < 1.6 ? 0x5b86b4 : (a * 0.7 + b) % 12 < 2.4 ? 0x4f7fb4 : 0x2f5688; }, undefined, 1, true);
    px.slab(-1, 16.5, w + 2, 4, 1, K.lid(PAL_NAVY[1], 16.5)); px.rect(0, 20.6, w, 1, BRASS);
  } else if (lv >= 8) {
    px.slab(0, 0, w, 17, 0, (x, y) => ((x + y * 0.9) % 33 < 5 ? 0xf7fcfd : F.outdoors(x % 99, y, 99, 40, 'sky')), undefined, 1, true);
    for (let x = 0; x < w; x += 32) px.slab(x, 0, 3, 17, 1, K.lid(PAL_NAVY[1], 0)); px.slab(-1, 16.5, w + 2, 4, 1, K.lid(PAL_NAVY[0], 16.5));
  } else {
    const tin: Ramp = lv === 1 ? R.brick : lv < 5 ? R.steelBlue : R.leafCool, deep = lv >= 5 ? 14 : 10;
    px.slab(0, 0, w, deep + 4, 0, (x, y) => {
      const n = Math.sin((x / 8) * Math.PI * 2), arch = lv >= 5 ? -4 * Math.sin((x / w) * Math.PI) : 0, end = deep + n * 1.2 + arch + (lv >= 5 ? 3 : 0); if (y > end) return null;
      const base = lv === 1 && smoothNoise(x / 19, y / 8, 7) > 0.56 ? R.steelBlue : tin;
      return y > end - 0.8 ? mixHex(tin[3] as Hex, INK, 0.2) : n > 0.4 ? mixHex(base[0] as Hex, 0xfffaf0, 0.15) : n > -0.4 ? (base[1] as Hex) : mixHex(base[1] as Hex, base[2] as Hex, 0.7);
    }, undefined, 1, true);
  }
}
/** Có phòng Tầng 2 đè lên: dầm sàn liền khối, dầm phụ gối đúng lưới cột, không còn mái. */
function pilotis(px: Px, w: number, lv: number): void {
  const c: Ramp = lv >= 8 ? PAL_NAVY : lv === 1 ? SLAB : lv < 4 ? PLAIN : FRESH;
  px.slab(0, 0, w, 11, 0, (x, y) => (y < 1 ? (c[3] as Hex) : y > 9.4 ? (c[3] as Hex) : lv === 1 && smoothNoise(x / 14, y / 5, 3) > 0.66 ? (c[2] as Hex) : y < 4 ? (c[0] as Hex) : (c[1] as Hex)), undefined, 1, true);
  for (let x = 32; x < w - 16; x += 32) px.slab(x - 3, 10, 6, 5.5, 0, (i, y) => (y > 14.4 ? (c[4] as Hex) : i < x - 1 ? (c[1] as Hex) : (c[2] as Hex)), undefined, 1, true);
  for (const [d, a] of [[2, 0.14], [5, 0.1], [9, 0.06]] as const) px.tintRect(F.INSET, 11, w - F.INSET * 2, d, 0x3b3550, a);
  if (lv >= 10) { px.rect(0, 9.4, w, 1.4, BRASS); for (let x = 36; x < w - 40; x += 32) { px.slab(x + 2, 11.2, 24, 1.6, 0.8, 0xfff3c4); px.tintPoly([[x + 2, 13], [x + 26, 13], [x + 32, 27], [x - 4, 27]], 0xffeeb8, 0.18); } }
}
const column = (px: Px, x: number, lv: number): void => {
  const c: Ramp = lv === 1 ? R.brick : lv === 2 ? R.metal : lv >= 8 ? PAL_NAVY : R.navy, W = lv === 1 ? 5 : 8, X = x < 20 ? x : x + 8 - W;
  px.part(INK, (p) => p.slab(X, 8, W, H - 11, 1, (i, j) => (lv === 1 && smoothNoise(i / 3, j / 7, 9) > 0.62 ? 0xb58a62 : i < X + 2 ? mixHex(c[0] as Hex, 0xfffaf0, 0.25) : i > X + W - 2 ? (c[2] as Hex) : (c[1] as Hex)), undefined, 1, true));
  if (lv >= 3) { px.part(INK, (p) => p.slab(X - 1.5, H - 9, W + 3, 7, 1.4, lv >= 7 ? 0xf9c846 : R.cement[1])); if (lv >= 7) for (let i = 0; i < 3; i++) px.poly([[X + i * 4 - 1, H - 3.4], [X + i * 4 + 1, H - 3.4], [X + i * 4 + 3, H - 8], [X + i * 4 + 1, H - 8]], 0x4a4a55); }
  if (lv === 10) px.rect(X, 30, W, 1.4, BRASS);
};
/** Ô tô con của thầy cô đỗ sát vách sau. */
function car(px: Px, x: number, b: number, c: Ramp, w = 56): void {
  F.shadow(px, x + w / 2, b, w / 2 + 3, 3);
  for (const u of [0.2, 0.79]) { px.part(INK, (p) => p.ellipse(x + w * u, b - 5, 5.6, 5.6, 0x4a4550)); px.ellipse(x + w * u, b - 5, 2.8, 2.8, 0xd5dde4); }
  px.part(INK, (p) => { p.poly(roundCorners([[x + 9, b - 16], [x + 17, b - 28], [x + w - 16, b - 28], [x + w - 6, b - 16]], 3.4), c[1] as Hex); p.slab(x, b - 18, w, 12.5, 4, (_, j) => (j < b - 16.4 ? mixHex(c[0] as Hex, 0xfffaf0, 0.35) : j > b - 9 ? (c[2] as Hex) : (c[1] as Hex)), undefined, 1, true); });
  px.poly(roundCorners([[x + 13, b - 17.5], [x + 19, b - 26], [x + w * 0.49, b - 26], [x + w * 0.49, b - 17.5]], 1.4), (i, j) => ((i + j) % 14 < 3 ? 0xf4fbfd : 0xbfdfe9)); px.poly(roundCorners([[x + w * 0.53, b - 17.5], [x + w * 0.53, b - 26], [x + w - 18, b - 26], [x + w - 11, b - 17.5]], 1.4), 0xbfdfe9);
  px.slab(x + 0.8, b - 14.5, 4, 3, 1.2, 0xfff0b0); px.slab(x + w - 4, b - 14.5, 3.2, 3, 1.2, 0xe2553f); px.rect(x + w * 0.51, b - 17, 0.7, 9, c[3] as Hex); px.slab(x + w * 0.4, b - 14, 4, 1, 0.5, c[3] as Hex);
}
const charger = (px: Px, x: number, b: number, fast: boolean): void => { px.part(INK, (p) => { p.slab(x, b - (fast ? 42 : 36), 12, fast ? 41 : 35, 2.4, (i) => (i < x + 3 ? 0xfffaf0 : fast ? 0x2f4a6b : 0xe6edf0), undefined, 1, true); p.curve([[x + 12, b - 22], [x + 17, b - 16], [x + 13, b - 5]], 0x5f9a6a, 1); }); px.slab(x + 2.4, b - (fast ? 38 : 32), 7, 8, 1.4, 0x7fdc98); const y = b - (fast ? 38 : 32); px.poly([[x + 7, y + 1], [x + 3.6, y + 4.6], [x + 5.8, y + 4.6], [x + 5, y + 7.4], [x + 8.4, y + 3.6], [x + 6, y + 3.6]], 0xffffff); if (fast) px.rect(x + 3, b - 12, 7, 1.2, BRASS); };
const helmet = (px: Px, cx: number, b: number, c: Hex): void => px.part(INK, (p) => p.slab(cx - 4.6, b - 7, 9.4, 7, 4.2, (a, j) => (j > b - 2 ? 0x6b5a60 : a < cx - 1.4 && j < b - 4.4 ? mixHex(c, 0xffffff, 0.5) : c), undefined, 1, true));
const raincoats = (px: Px, x: number, y: number, n: number): void => { px.part(INK, (p) => p.slab(x, y, n * 11 + 2, 3, 1.4, R.wood[1])); for (let i = 0; i < n; i++) { const c = ([0xf6cf4b, 0x7fb2dc, 0x8fc97a, 0xf2a3bd] as Hex[])[i % 4] as Hex, cx = x + 7 + i * 11; px.part(INK_SOFT, (p) => p.poly(roundCorners([[cx - 3, y + 3], [cx + 3, y + 3], [cx + 4.6, y + 21], [cx - 4.6, y + 21]], 1.2), (i2) => (i2 < cx - 1 ? mixHex(c, 0xffffff, 0.35) : c))); } };

const shed = (staff: boolean): Interior => (px, w, lv: RoomLevel, art: RoomArt, look) => {
  const over = look === 'gam', c = shedDoorX(w), near = c - SHED_DOOR.w / 2 - 12, era = lv >= 7 ? 3 : lv >= 4 ? 2 : 1;
  const wall: Ramp = lv === 1 ? LIME : lv < 4 ? PLAIN : lv < 8 ? (staff ? R.wallCream : R.wallMint) : FRESH;
  F.roomShell(px, w, wall, lv <= 2 ? R.cement : SLAB, 'cement', lv === 1 ? 0.8 : 0); ground(px, w, lv);
  // Chân tường: vách chắn mưa từ cấp 4, ốp xanh than từ cấp 8.
  if (lv >= 4) F.wainscot(px, w, lv >= 8 ? R.steelBlue : staff ? R.clay : R.steelBlue, lv >= 7 ? 'tile' : 'paint', 30);
  if (lv < 7) { const n = staff ? 2 : 3; for (const side of [0, 1]) for (let k = 0; k < n; k++) { const x = side ? w - 50 - k * 19 : 32 + k * 19; px.slab(x, 50, 16, 13, 1.4, mixHex(wall[1] as Hex, 0xffffff, 0.25), wall[3] as Hex, 0.5); for (let i = 0; i < 3; i++) px.slab(x + 2, 52.4 + i * 3.4, 12, 2, 0.8, mixHex(wall[3] as Hex, INK_SOFT, 0.35)); } }
  else for (const x of [32, w - 32 - (staff ? 40 : 96)]) for (let k = 0; k < 4; k++) px.slab(x, 50 + k * 4.2, staff ? 40 : 96, 3, 1.2, K.lid(R.metal[0], 50 + k * 4.2, 1), R.metal[2], 0.4);
  backDoor(px, w, lv, era);
  if (over) pilotis(px, w, lv); else roof(px, w, lv);
  // Vách lưới, vách kính bên phải.
  const rim = (lv === 1 ? R.brick[1] : lv >= 8 ? PAL_NAVY[0] : R.steelBlue[0]) as Hex;
  F.onSide(px, w, 'right', 0.08, 0.9, 20, 90, (a, b, W, HH) => {
    const e = Math.min(a, W - a, b, HH - b); if (e < 0.6) return mixHex(R.steelBlue[3], INK, 0.3); if (e < 2.2) return rim;
    const o = F.outdoors(a, b, W, HH, 'tree'); if (lv >= 7) return (a * 2 + b * 0.6) % 24 < 3 ? 0xf7fcfd : mixHex(o, 0xffffff, 0.2);
    const p = (((a * 1.6 + b) % 7) + 7) % 7, q = (((a * 1.6 - b) % 7) + 7) % 7; return p < 0.8 || q < 0.8 ? (lv === 1 ? 0xb58a6e : R.steelBlue[0]) : mixHex(o, 0xffffff, 0.18);
  });
  // Đèn: bóng tròn, chụp tôn, ống dài áp trần hoặc áp dầm.
  const ly = over ? 14 : 20;
  if (lv === 1) F.bareBulb(px, near - 26, 16); else if (lv < 4) for (const x of [near - 26, w - near + 26]) F.lamp(px, x, 14, R.steelBlue); else if (lv < 10 || !over) for (const x of lv >= 9 ? [34, w - 34 - 62] : [44, w - 78]) F.tubeLight(px, x, ly, lv >= 9 ? (staff ? 44 : 62) : 34);
  // Vạch chia hai nửa Nam, Nữ và ba hàng chỗ dựng xe.
  const paint: Hex = lv === 1 ? 0xe6d9bf : 0xfaf6ea, count = staff ? 5 : 8;
  for (const side of [0, 1]) { const u = (x: number, d: number) => (side ? w - x : x) + (side ? -d : d); if (lv >= 3) px.tintPoly([[u(30, 0), FL + 12], [u(near - 8, 0), FL + 12], [u(near - 14, 0), H - 2], [u(10, 0), H - 2]], side ? NU : NAM, 0.17); }
  for (const side of [0, 1]) for (let i = 0; i <= count; i++) { const u = i / count, top = 34 + u * (near - 40), low = 14 + u * (near - 26); if (lv === 1 && i % 3 === 1) continue; px.line(side ? w - low : low, H - 2, side ? w - top : top, FL + 14, paint, lv > 2 ? 1.4 : 0.6); }
  if (lv >= 7) { px.tintPoly([[c - 26, FL + 10], [c + 26, FL + 10], [c + 40, H], [c - 40, H]], 0xffffff, 0.22); for (const y of [FL + 26, FL + 48]) px.poly([[c - 3, y + 12], [c - 3, y + 5], [c - 8, y + 5], [c, y - 3], [c + 8, y + 5], [c + 3, y + 5], [c + 3, y + 12]], 0xfaf6ea); }
  if (lv === 10) for (const s of [-1, 1]) px.line(c + s * 27, FL + 10, c + s * 41, H, BRASS, 1.2);
  // Giá dựng xe: thanh ngang rồi thanh cài bánh.
  const long = near - 32;
  for (const x of [28, w - 28 - long]) {
    if (staff && lv >= 7 && x === 28) continue;
    if (lv < 5) px.part(INK_SOFT, (p) => p.slab(x, FL + 11, long, 2.4, 1.2, (lv === 1 ? R.wood[2] : R.metal[1]) as Hex));
    else px.part(INK_SOFT, (p) => { for (let k = 5; k < long - 8; k += 12) p.curve([[x + k, FL + 14], [x + k, FL + 5], [x + k + 3.2, FL + 1.6], [x + k + 6.4, FL + 5], [x + k + 6.4, FL + 14]], (lv >= 8 ? PAL_NAVY[0] : R.metal[0]) as Hex, 1.5); p.slab(x + 2, FL + 12, long - 4, 3, 1.4, R.metal[0]); });
  }
  if (lv >= 2) { const sign = near - (w < 300 ? 37 : 34); K.sign(px, art, sign, over ? 30 : 29, 28, 13, 'NAM', NAM, 0xffffff, 0x2f5f8c); K.sign(px, art, w - sign, over ? 30 : 29, 28, 13, 'NỮ', NU, 0x5a2430, 0xb8655f); }
  if (staff) {
    if (lv === 2 || lv === 3) raincoats(px, 34, 72, 4);
    if (lv >= 4 && lv < 6) { px.part(INK, (p) => p.slab(30, 84, near - 42, 3, 1.4, R.wood[1])); for (let i = 0; i < 4; i++) helmet(px, 36 + i * 10.4, 84, ([0xee6b5b, 0x7fb2dc, 0xfffdf6, 0xfbd266] as Hex[])[i % 4] as Hex); }
    if (lv >= 6) { K.rack(px, w - 76, FOOT, 46, 42, lv >= 8 ? PAL_NAVY : R.metal, 3, (p, X, B, W, _h, r) => { for (let i = 0; i < 4; i++) helmet(p, X + 5 + (i * W) / 4, B, ([0xee6b5b, 0x7fb2dc, 0xfffdf6, 0xfbd266] as Hex[])[(i + r) % 4] as Hex); }); }
    if (lv >= 5) px.slab(170, FL + 1, 2, 10, 1, 0xf9c846);
    if (lv >= 7) { px.poly([[28, FL + 14], [88, FL + 14], [84, FL + 1], [30, FL + 1]], mixHex(0xb9bfc4, 0xffffff, 0.3), 0xfaf6ea); car(px, 28, FL + 11, lv >= 9 ? PAL_NAVY : R.red); K.sign(px, art, 56, 76, 34, 12, 'Ô TÔ', 0xfffaf0, 0x7a2230, 0x8a2b36); }
  } else {
    // Học sinh: bàn vé, nội quy, móc áo mưa, sọt vé, quầy trực, biển khối.
    if (lv >= 2 && lv < 6) { F.table(px, w - 88, FL + 8, 32, 19, 6, R.wood); K.pile(px, w - 84, FL - 13, 2, [0xf6b3bd, 0xbfe3f0], 9); K.chip(px, w - 68, FL - 18, 8, 5, 0xf2c152, 1); }
    if (lv >= 3 && lv < 6) raincoats(px, 88, 74, 4);
    if (lv >= 4) { K.frame(px, 38, 72, 30, 22, 'chu', R.wood, 1); if (lv < 6) K.bin(px, w - 50, FL + 6, 0xd9a860, 11); }
    if (lv >= 6) { F.block(px, w - 100, FL + 8, 54, 25, 7, lv >= 8 ? PAL_NAVY : R.woodPale, 0); K.lcd(px, w - 94, FL - 19, 18, 12, lv >= 8); K.chip(px, w - 70, FL - 24, 9, 5, 0xf2c152, 1); if (lv < 10) for (const [i, t] of (['KHỐI 10', 'KHỐI 11', 'KHỐI 12'] as const).entries()) K.sign(px, art, 42 + i * 34 + (i === 2 ? 0 : 0), over ? 46 : 45, 31, 10, t, [0xe3f1d6, 0xfbeab0, 0xf9d8d2][i] as Hex, 0x4a3a34, R.woodPale[2]); if (lv < 8) raincoats(px, 88, 76, 3); }
  }
  if (lv >= 7) { const mx = staff ? w - 38 : w - 40; px.part(INK, (p) => p.ellipse(mx, 60, 7.6, 7.6, 0xf5794f)); px.ellipse(mx, 60, 5.8, 5.8, 0xd3eef6); px.line(mx - 4, 62, mx + 1, 56.5, 0xffffff, 1); K.camera(px, over ? 86 : 30, over ? 16 : 24); }
  if (lv >= 8) { charger(px, staff ? w - 27 : 118, staff ? FL + 20 : FL + 8, lv === 10); if (!staff) charger(px, 100, FL + 8, lv === 10); }
  if (lv >= 9) {
    // Trụ thẻ từ và cần chắn đang nâng cạnh lối vào.
    const x = c + SHED_DOOR.w / 2 + 6; px.part(INK, (p) => { p.slab(x, FL - 20, 8, 28, 2, K.lid(0xf9c846, FL - 20)); }); px.slab(x + 1.8, FL - 17, 4.4, 5, 1, 0x3a4550); px.slab(x + 3, FL - 15.4, 2, 1.6, 0.6, 0x7fe08e);
    px.part(INK_SOFT, (p) => { for (let k = 0; k < 6; k++) p.poly([[x + 3 + k * 1.6, FL - 20 - k * 7], [x + 6 + k * 1.6, FL - 20 - k * 7], [x + 7.6 + k * 1.6, FL - 27 - k * 7], [x + 4.6 + k * 1.6, FL - 27 - k * 7]], k % 2 ? 0xfffaf0 : 0xd43b34); }); K.extinguisher(px, staff ? 14 : c - SHED_DOOR.w / 2 - 15, staff ? FL + 36 : FL + 7);
  }
  if (lv === 10) K.sign(px, art, staff ? 53 : 74, 47, staff ? 44 : 74, 13, staff ? 'CÒN CHỖ' : 'CÒN CHỖ TRỐNG', 0x27303a, 0x7dffa0, 0x3a4550);
  column(px, 0, lv); column(px, w - 8, lv);
  if (lv === 10 && !over) for (const x of [14, w - 40]) { px.part(INK, (p) => p.slab(x, H - 14, 26, 12, 2, K.lid(PAL_NAVY[1], H - 14))); px.rect(x + 1, H - 11, 24, 1.2, BRASS); F.bush(px, x + 1, H - 12, 24, 13, 4, true); }
};
export const studentShed = shed(false), staffShed = shed(true);
