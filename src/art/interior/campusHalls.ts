import { mixHex, type Hex, type Px, type Ramp } from '../px';
import { prop, type RoomArt } from '../rooms';
import { F, FOOT, INK, INK_SOFT, K, OAK, PAL_NAVY, R, air, divider, greens, pick, rug, sill, timber, type Interior } from './common';
import { heater } from './dorm';
import { FRESH, LIME, PLAIN, skin, windowAt } from './skin';

/** Khu dùng chung trong nhà của Ký túc xá, mỗi khu mười cấp. Phòng rộng 256, chỗ người đứng ngồi giữ nguyên. */
const FL = F.FLOOR_LINE, BRASS: Hex = 0xd9ae4e, NAM: Hex = 0x3d7eb8, NU: Hex = 0xe29189, LAMP: Hex = 0xfbe6a2;
const COMPACT: Ramp = [0x8fb6cc, 0x6d9ab4, 0x557f98, 0x40637a, 0x2f4a5c], STONE: Ramp = [0xf2ede2, 0xe6dfd1, 0xd2c8b6, 0xb0a48f, 0x8a7f6d], DARK: Ramp = [0x87919b, 0x727c86, 0x5d666f, 0x484f58, 0x363c44];
const lift = (c: Hex, k: number): Hex => mixHex(c, 0xfffaf0, k);

// --- Phòng tắm và vệ sinh chung ------------------------------------------------

function mark(px: Px, cx: number, y: number, kind: 'tam' | 'nam' | 'nu'): void {
  if (kind === 'tam') { px.poly([[cx, y], [cx + 2.6, y + 4], [cx - 2.6, y + 4]], 0xfffaf0); px.ellipse(cx, y + 4.4, 2.6, 2, 0xfffaf0); return; }
  px.slab(cx - 1, y, 2, 1.8, 0.9, 0xfffaf0); if (kind === 'nu') px.poly([[cx - 0.4, y + 2], [cx + 0.6, y + 2], [cx + 2.6, y + 6], [cx - 2.4, y + 6]], 0xfffaf0); else px.rect(cx - 1.5, y + 2.2, 3, 3.6, 0xfffaf0);
}
/** Một buồng: `tam` là buồng vòi sen, `wc` là buồng vệ sinh; `open` hé cửa thấy đồ bên trong, không có người. */
function booth(px: Px, x: number, w: number, lv: number, kind: 'tam' | 'wc', nu: boolean, open: boolean): void {
  const top = FL - (lv >= 6 ? 70 : 66), b = FL + 4, tone: Hex = nu ? NU : NAM;
  const side: Ramp = lv === 1 ? R.woodDark : lv <= 3 ? R.wood : lv <= 5 ? R.white : lv <= 8 ? COMPACT : lv === 9 ? OAK : STONE, door: Ramp = lv <= 3 ? R.wood : lv <= 5 ? R.metal : side;
  px.part(INK, (p) => p.slab(x, top, w, b - top, 1.6, (i) => (i < x + 2 ? lift(side[0] as Hex, 0.3) : (side[1] as Hex)), undefined, 1, true));
  const X = x + 2.5, W = w - 5, glass = lv === 10 && kind === 'tam';
  px.slab(X, top + 3, W, b - top - 4, 1, (i, j) => (j > b - 6 ? 0x8d989c : (i - X) % 7 < 0.6 || (j - top) % 6 < 0.6 ? 0xc3d3d6 : lv <= 2 ? 0xb9b2a4 : 0xdfeaeb), undefined, 1, true);
  if (open || glass) {
    if (kind === 'tam') {
      if (lv <= 2) { K.bucket(px, X + 2, b - 4, R.blue, false); px.part(INK_SOFT, (p) => { p.slab(X + 8, b - 24, 6, 5, 1.6, 0xf08a74); p.slab(X + 13, b - 23, 6, 1.6, 0.8, 0xf08a74); }); }
      else { const big = lv >= 8, m: Hex = lv === 10 ? BRASS : 0x8d97a0; px.curve([[X + 3, b - 26], [X + 3, top + 10], [X + 8, top + 8.4], [X + 9, top + 11]], m, 1.3); px.part(INK_SOFT, (p) => p.slab(X + (big ? 4 : 6), top + 11, big ? 11 : 6, 2.4, 1.2, big ? 0xe6edf0 : m)); for (let k = 0; k < (big ? 4 : 3); k++) for (let j = top + 15 + (k % 2); j < b - 10; j += 5) px.rect(X + 5 + k * 2.4, j, 0.7, 2.6, 0x9fd0e2); px.slab(X + 1.4, b - 30, 4, 3, 1, m); }
    } else px.part(INK_SOFT, (p) => { p.slab(X + 3, b - 26, W - 7, 10, 2, 0xfffdf8); p.slab(X + 2, b - 17, W - 5, 5.6, 2.6, 0xf6f8f8); p.slab(X + 5, b - 12, W - 11, 7, 1.6, 0xe6ecee); });
  }
  if (glass) { px.slab(X, top + 3, W, b - top - 9, 0.6, null, BRASS, 0.9); for (let i = X + 1; i < X + W - 1; i += 0.5) for (let j = top + 24; j < b - 12; j += 0.5) px.tint(i, j, (i + j * 0.6) % 20 < 3 ? 0xffffff : 0xd9ecef, 0.38); px.slab(X + W - 4, top + 34, 1.6, 8, 0.8, BRASS); }
  else {
    const dw = open ? W * 0.34 : W;
    px.part(INK, (p) => p.slab(X, top + 4, dw, b - top - 11, 1.2, (i, j) => (lv <= 3 ? (Math.floor((i - X) / 4.6) % 2 ? (door[1] as Hex) : (door[0] as Hex)) : lv === 9 && Math.sin(j / 3 + i / 8) > 0.8 ? (door[2] as Hex) : i < X + 1.4 ? lift(door[0] as Hex, 0.35) : (door[0] as Hex)), undefined, 1, true));
    if (!open) { px.slab(X + W / 2 - 4.4, top + 10, 9, 9, 1.6, kind === 'tam' ? 0x6fb3cc : tone, 0xfffaf0, 0.6); mark(px, X + W / 2, top + 11.6, kind === 'tam' ? 'tam' : nu ? 'nu' : 'nam'); px.slab(X + W - 5, top + 32, 1.8, 5, 0.9, lv === 10 ? BRASS : lv <= 3 ? R.woodDark[2] : 0xf0f3f5); if (lv >= 4) for (let k = 0; k < 3; k++) px.rect(X + 4, b - 20 + k * 2.2, W - 8, 0.8, door[2] as Hex); }
    if (lv === 1) for (const y of [top + 12, b - 20]) px.rect(X, y, dw, 1.6, R.woodDark[2]);
  }
  px.slab(x - 0.5, top - 1, w + 1, 2.4, 1, lv === 10 ? BRASS : lv >= 6 ? 0xd5dde4 : (side[0] as Hex), INK_SOFT, 0.5);
}
function urinal(px: Px, cx: number, lv: number): void {
  if (lv <= 2) { px.part(INK, (p) => p.slab(cx - 7, FL - 28, 14, 32, 2, (_, j) => (j < FL - 25 ? 0xc9c4b8 : 0xb1ab9e), undefined, 1, true)); px.slab(cx - 4, FL - 24, 8, 22, 2, 0x9a9488); return; }
  px.part(INK_SOFT, (p) => p.slab(cx - 5, FL - 38, 10, 28, 4, (i) => (i < cx - 2 ? 0xffffff : 0xe9eff1), undefined, 1, true)); px.slab(cx - 3, FL - 32, 6, 15, 2.6, 0xcfdce1);
  if (lv >= 7) { px.slab(cx - 3, FL - 46, 6, 5, 1.4, lv === 10 ? BRASS : 0x5c6b78); px.slab(cx - 0.8, FL - 44.4, 1.6, 1.6, 0.8, 0xee6b5b); } else px.slab(cx - 0.8, FL - 43, 1.6, 5, 0.8, 0xb9c4cb);
}
/** Dãy lavabo đặt giữa phòng, gương dựng ở mép sau; người rửa mặt đứng quay lưng. */
function washIsland(art: RoomArt, x: number, w: number, lv: number, nu: boolean): void {
  const b = 180, body: Ramp = lv <= 2 ? R.cement : lv <= 6 ? R.white : lv <= 8 ? STONE : lv === 9 ? DARK : STONE, t = b - 25, n = 2, mh = lv === 1 ? 0 : lv <= 3 ? 11 : nu ? 20 : 16, long = lv >= 4 && (nu || lv >= 7), rim: Hex = lv === 10 ? BRASS : lv >= 7 ? 0xd5dde4 : R.wood[1];
  prop(art, x - 5, t - 34, w + 12, b - t + 40, 176, (p) => {
    F.block(p, x, b, w, 24, 9, body, 0); const back = t - 9;
    if (mh) { const glassOf = (X: number, W: number): void => { p.part(INK, (q) => q.slab(X, back - mh, W, mh + 1, 2, rim)); p.slab(X + 1.4, back - mh + 1.4, W - 2.8, mh - 2, 1.2, (i, j) => ((i - X + (j - back)) % 23 < 4 ? 0xf6fcfd : 0xbfdde6), undefined, 1, true); if (lv >= 9) p.slab(X + 1.4, back - mh + 1.4, W - 2.8, mh - 2, 1.2, null, 0xfff6d0, 0.8); }; if (long) glassOf(x + 3, w - 6); else for (let i = 0; i < n; i++) glassOf(x + ((i + 0.5) * w) / n - 8, 16); }
    if (lv <= 2) { p.slab(x + 3, t - 5, w - 6, 5, 2, 0x8fa9ad); p.rect(x + 5, t - 4, w - 12, 1, 0xc3dde2); }
    for (let i = 0; i < n; i++) {
      const cx = x + ((i + 0.5) * w) / n; if (lv > 2) { p.ellipse(cx, t - 3.6, 10, 3, 0xffffff, INK_SOFT); p.ellipse(cx, t - 3, 7, 1.7, 0xc3dbe3); }
      p.part(INK_SOFT, (q) => q.curve([[cx, t - 6], [cx, t - 11], [cx + 3.4, t - 11.6], [cx + 4, t - 8.6]], lv === 10 ? BRASS : lv <= 2 ? 0xb98a4a : 0xe6edf0, 1.4)); if (lv >= 6) for (const [d, c] of [[-2.4, 0xee6b5b], [-0.6, 0x4a8fc4]] as const) p.slab(cx + d, t - 13, 1.4, 1.4, 0.7, c);
      if (lv >= 5) K.chip(p, cx + 11, t - 9, 4, 6, i ? 0xf2a3bd : 0x9fd3ae, 1.4);
    }
    if (lv === 10) p.rect(x + 1, b - 22, w - 2, 1.1, BRASS); else if (lv >= 7) p.rect(x + 1, b - 22, w - 2, 0.8, body[3] as Hex);
    if (lv >= 3 && lv < 7) for (let k = 0; k < Math.floor(w / 9); k++) p.rect(x + 4 + k * 9, b - 20, 0.7, 18, mixHex(body[1] as Hex, nu ? NU : NAM, 0.35));
  });
}
export const phongTam: Interior = (px, w, lv, art, look) => {
  const wall: Ramp = lv === 1 ? LIME : lv < 4 ? PLAIN : FRESH, halves: readonly (readonly [number, boolean])[] = look === 'nam' ? [[30, false]] : look === 'nu' ? [[30, true]] : [[30, false], [133, true]], full = halves.length === 1;
  F.roomShell(px, w, wall, lv <= 2 ? R.cement : lv <= 3 ? R.floorGrey : lv <= 7 ? R.floorTeal : lv === 8 ? STONE : lv === 9 ? DARK : STONE, lv <= 2 ? 'cement' : lv <= 7 ? 'check' : 'marble', lv === 1 ? 0.8 : 0);
  if (lv >= 3) F.ceramic(px, w, 6, lv >= 4 ? 118 : 58, (c, r) => { const tone: Hex = lv >= 9 ? 0xd9bd94 : 0x7fb4c4; return r === (lv >= 8 ? 4 : 6) && lv >= 4 ? mixHex(0xf4f7f6, tone, 0.55) : (c * 3 + r * 5) % 11 === 0 ? mixHex(0xf4f7f6, tone, 0.2) : mixHex(0xf4f7f6, tone, 0.06); }, lv >= 9 ? 0xd9c9ac : 0xc6d9de, lv >= 8 ? 14 : 10);
  if (lv === 1) for (let i = 0; i < 15; i++) { const x = 28 + i * 13, h = 5 + ((i * 7) % 9); px.tintPoly([[x, FL - 4], [x + 11, FL - 4], [x + 8, FL - 4 - h], [x + 3, FL - 4 - h * 0.7]], 0x6b8a55, 0.4); }
  if (lv === 1) F.bareBulb(px, 200, 12); else if (lv <= 5) { F.tubeLight(px, 34, 7, 32); F.tubeLight(px, 190, 7, 32); } else F.ceiling(px, w, lv >= 9 ? 0xffedb8 : null);
  // Ô thoáng vách phải, quạt hút mùi.
  F.onSide(px, w, 'right', 0.2, 0.78, 48, 82, (a, b, W, H) => { const e = Math.min(a, W - a, b, H - b); return e < 0.7 ? INK_SOFT : e < 2.2 ? (lv >= 4 ? 0xe6edf0 : R.wood[1]) : lv >= 4 ? (b % 6 < 1.4 ? 0xe6edf0 : 0xcfe8ee) : a % 4 < 1 ? 0x8a7a6a : 0xc4e6f0; });
  for (const [x0, nu] of halves) {
    const bw = full ? 26 : 23, types: ('tam' | 'wc')[] = full ? (nu ? ['tam', 'tam', 'tam', 'tam', 'wc', 'wc', 'wc'] : ['tam', 'tam', 'tam', 'wc', 'wc']) : nu ? ['tam', 'tam', 'wc', 'wc'] : ['tam', 'tam', 'wc'];
    types.forEach((kind, i) => { const x = x0 + i * bw + (kind === 'wc' ? 2 : 0); booth(px, x, bw, lv, kind, nu, i === 0 || (kind === 'wc' && types[i - 1] === 'tam' && lv <= 4)); if (kind === 'tam' && lv >= 6 && (lv >= 7 || i % 2 === 0)) { heater(px, x + bw / 2 - 10, 35, 20); art.fixtures.push({ kind: 'heat', x: x + bw / 2, y: 46, fixed: true }); } });
    if (!nu) { const from = x0 + types.length * bw + 11, n = full ? 4 : 2; for (let i = 0; i < n; i++) { urinal(px, from + i * 14, lv); if (lv >= 5 && i < n - 1) px.part(INK_SOFT, (p) => p.slab(from + 6 + i * 14, FL - 42, 2.2, 28, 1, (lv >= 9 ? OAK : COMPACT)[0] as Hex)); } }
    K.sign(px, art, nu && !full ? 210 : 46, 14, 32, 13, nu ? 'NỮ' : 'NAM', nu ? NU : NAM, 0xffffff, mixHex(nu ? NU : NAM, INK, 0.3));
  }
  if (!full) { const c: Ramp = lv <= 2 ? R.cement : lv <= 5 ? R.white : lv <= 8 ? COMPACT : lv === 9 ? OAK : STONE; px.part(INK, (p) => { p.poly([[127, FOOT - 1], [131.6, FOOT - 1], [135, 194], [124, 194]], (x) => (x < 129 ? lift(c[0] as Hex, 0.3) : (c[1] as Hex))); p.slab(127, 32, 4.6, FOOT - 32, 1.4, (x) => (x < 128.6 ? lift(c[0] as Hex, 0.3) : (c[1] as Hex)), undefined, 1, true); }); if (lv === 10) px.rect(127, 32, 4.6, 1.4, BRASS); }
  // Rãnh nước, gờ ngăn nước trước dãy buồng.
  if (lv >= 2) { px.poly([[24, FL + 10], [w - 24, FL + 10], [w - 22, FL + 13], [22, FL + 13]], lv >= 8 ? 0xb9c4cb : 0x8a847a, INK_SOFT); for (let x = 26; x < w - 26; x += 4) px.rect(x, FL + 11, 1.6, 1.4, 0x5c564e); }
  if (lv >= 5) for (const [x0] of halves) px.part(INK_SOFT, (p) => p.slab(x0 + 1, FL + 4, full ? 100 : 46, 3, 1.2, lv >= 8 ? 0xe6dfd1 : 0xcfdadd));
  if (lv === 1) { for (const [x, y, rx] of [[96, 186, 12], [212, 140, 14]] as const) { px.tintEllipse(x, y, rx, 3.6, 0x7fb4d8, 0.4); px.tintEllipse(x - 3, y - 0.6, rx * 0.5, 1.3, 0xffffff, 0.45); } K.bucket(px, 16, FL + 58, R.blue, false); K.bucket(px, 226, FL + 40, R.red, false); }
  for (const [x, nu] of full ? ([[36, look === 'nu'], [146, look === 'nu']] as const) : ([[36, false], [146, true]] as const)) washIsland(art, x, 74, lv, nu);
  // Đồ sắm thêm: móc áo, kệ dầu gội, giá dép tắm, máy sấy tay, thanh khăn, đèn sưởi, ghế thay đồ, xịt thơm.
  if (lv >= 2) for (const x of [16, 238]) { const y = 74; px.part(INK_SOFT, (p) => p.slab(x - 4, y, 9, 2.2, 1, R.wood[1])); for (const d of [-2, 2]) px.rect(x + d, y + 2, 1, 4, 0x8d97a0); }
  if (lv >= 4) { px.part(INK_SOFT, (p) => p.slab(106, 32, 14, 14, 2, 0xf0f3f5)); px.ellipse(113, 39, 5, 5, 0x5c6b78); for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.4; px.line(113, 39, 113 + Math.cos(a) * 4, 39 + Math.sin(a) * 4, 0xc9d6df, 1.3); } }
  if (lv >= 5) for (const x of [8, 228]) { px.part(INK, (p) => { p.slab(x, 156, 20, 2.2, 1, lv >= 9 ? OAK[1] : 0xd5dde4); p.slab(x, 165, 20, 2.2, 1, lv >= 9 ? OAK[1] : 0xd5dde4); p.slab(x, 152, 2, 18, 1, 0x8d97a0); p.slab(x + 18, 152, 2, 18, 1, 0x8d97a0); }); for (let i = 0; i < 4; i++) K.chip(px, x + 2.4 + (i % 2) * 8, 152.4 + Math.floor(i / 2) * 9, 6.4, 3.2, x < 99 ? 0x5b9fd0 : 0xf2a3bd, 1.4); }
  if (lv >= 7) for (const x of full ? [208] : [118, 226]) { K.chip(px, x - 5, 58, 11, 10, lv === 10 ? 0x5c6b78 : 0xf0f3f5, 2.2); px.slab(x - 3, 65.4, 6, 1.3, 0.6, 0x3a4550); }
  if (lv >= 8) for (const x of full ? [44, 72, 98] : [42, 146]) { px.part(INK_SOFT, (p) => p.slab(x - 7, 29, 14, 4, 1.4, 0xf0f3f5)); for (let k = 0; k < 3; k++) px.slab(x - 5 + k * 4, 30.2, 3, 2, 1, 0xffb36b); }
  if (lv >= 9) prop(art, 104, 176, 50, 18, 191, (p) => { p.part(INK, (q) => { for (const d of [0, 34]) q.slab(110 + d, 184, 3, 8, 1, OAK[2]); q.slab(107, 180, 43, 5, 1.6, K.lid(OAK[0], 180), undefined, 1, true); }); K.chip(p, 118, 175, 14, 5, 0xfffdf6); p.rect(119, 177, 12, 0.8, 0x9ccbee); });
  if (lv === 10) { K.chip(px, 120, 52, 7, 9, 0xfffaf0, 2); art.fixtures.push({ kind: 'mist', x: 123, y: 52, fixed: true }); F.plant(px, 14, FL + 66, 0.7, R.gold, 4); } else if (lv >= 7) F.plant(px, 14, FL + 66, 0.7, R.white, 4);
};

// --- Phòng tự học ---------------------------------------------------------------

const STUDY = [[36, 160, [46, 66, 86], 168], [136, 162, [146, 166, 186], 170], [60, 188, [70, 90, 110], 195], [160, 190, [170, 190, 210], 197]] as const;
export const tuHoc: Interior = (px, w, lv, art) => {
  skin(px, w, lv, { dado: R.leafCool, tile: R.floorTan, gloss: R.floorTan, slats: [[30, 86], [170, 226]] });
  windowAt(px, w, lv, 'tree', lv >= 6 && lv < 8 ? R.steelBlue : undefined);
  // Bảng nhóm ở giữa: em trực viết bảng đứng ở (118, 138).
  if (lv < 5) { K.board(px, 92, 42, 66, 38, lv < 3 ? 'den' : 'xanh'); K.notes(px, 98, 48, 34, 4, 0xf1f7ee, 4, 6); px.path([[140, 72], [146, 56], [153, 72]], 0xf1f7ee, 0.6, true); }
  else if (lv < 9) { K.board(px, 92, 42, 66, 38, 'trang'); K.notes(px, 98, 48, 34, 4, 0x4a78b4, 4, 6); px.curve([[138, 70], [142, 58], [148, 66], [154, 52]], 0xd96b6b, 1); }
  else { K.board(px, 90, 40, 70, 42, 'kinh'); K.notes(px, 97, 47, 36, 4, 0x3d7eb8, 4, 7); px.ring(146, 61, 8, 8, 1, 0x5f9a6a); if (lv === 10) px.slab(88, 38, 74, 46, 1.6, null, BRASS, 1); }
  // Kệ sách và đề ôn.
  if (lv >= 2) K.rack(px, 34, FOOT, 46, lv >= 9 ? 86 : lv >= 4 ? 66 : 50, timber(lv), lv >= 9 ? 5 : lv >= 4 ? 4 : 3, (p, X, B, W, H, r) => (lv >= 4 && r === 1 ? K.binders()(p, X, B, W, H, r) : K.reading(3)(p, X, B, W, H, r)), lv === 10);
  if (lv >= 4) K.rack(px, 176, FOOT, 48, lv >= 9 ? 86 : 52, timber(lv), lv >= 9 ? 5 : 3, (p, X, B, W, H, r) => (r % 2 ? K.reading(9) : K.binders([0xf2c152, 0x5f9a6a, 0x4a78b4]))(p, X, B, W, H, r), lv === 10);
  if (lv >= 2) { K.sign(px, art, lv >= 9 ? 126 : 200, lv >= 9 ? 31 : 34, 50, lv >= 9 ? 7 : 11, 'GIỮ YÊN TĨNH', 0xeaf6e4, 0x2f6a3c, R.green[1] as Hex); if (lv < 9) K.clock(px, 166, 40, 6); }
  if (lv === 3) K.frame(px, 186, 50, 28, 20, 'chu', R.wood, 2); if (lv >= 7 && lv < 9) K.frame(px, 188, 50, 26, 18, 'canh', lv === 8 ? OAK : R.wood, 3);
  if (lv === 4 || lv === 5) K.jug(px, 84, FOOT + 3); if (lv >= 6) K.cooler(px, 84, FOOT + 3);
  if (lv >= 4 && lv < 9) F.tubeLight(px, 110, 7, 34); if (lv >= 9) { px.part(INK_SOFT, (p) => p.slab(98, 4, 58, 5, 1.6, 0xffffff)); px.rect(100, 6, 54, 2, 0xfff6d0); }
  if (lv >= 7) { px.part(INK, (p) => { p.ellipse(154, FOOT + 10, 14, 4, OAK[2]); p.ellipse(154, FOOT + 8, 14, 4, OAK[0]); p.slab(152, FOOT + 11, 4, 10, 1.4, OAK[2]); }); K.openBook(px, 146, FOOT + 9); K.chip(px, 158, FOOT + 2, 5, 5, 0x9ccbee); }
  if (lv === 10) { F.block(px, 160, FOOT, 14, 24, 4, OAK, 0); K.tea(px, 168, FOOT - 27, 0x9cc9c0, 0); K.purifier(px, 6, FL + 54); }
  air(px, w, lv, art, 236, [70, 186]);
  // Bốn dãy bàn: cấp 1–2 ghép thành hai bàn dài có băng gỗ; từ cấp 8 mỗi ô một vách lửng và một đèn đọc.
  const wood = pick<Ramp>(lv, [[1, R.woodDark], [2, R.wood], [3, R.woodPale], [8, OAK]]);
  STUDY.forEach(([x, b, xs, sy], n) => {
    const joined = lv <= 2, W = joined ? (n % 2 ? 64 : 100) : 64;
    prop(art, x - 6, b - 60, W + 14, 64, b - 2 - (joined && n % 2 === 0 ? 0.4 : 0), (p) => {
      F.table(p, x, b, W, 20, 10, wood, 0); const t = b - 21;
      if (lv >= 8) { p.part(INK_SOFT, (q) => q.slab(x + 1, t - 24, 62, 15, 1.6, (_, j) => (j < t - 22.6 ? lift(OAK[0], 0.3) : lv === 10 ? 0xe4d2b0 : 0xf3e8d2), undefined, 1, true)); if (lv === 10) p.rect(x + 2, t - 23.4, 60, 0.9, BRASS); for (const d of [21, 42]) divider(p, x + d, t + 1, 2, 23, lv === 10 ? 0xe4d2b0 : 0xf3e8d2); for (const d of [1, 61]) divider(p, x + d, t + 1, 2, 23, lv === 10 ? 0xe4d2b0 : 0xf3e8d2); }
      xs.forEach((sx, i) => {
        const u = sx - 8, k = (i + n * 2) % 4;
        p.part(INK_SOFT, (q) => q.slab(u, t - 6, 10, 5, 1, k === 1 ? 0xfdf3d9 : 0xfbfaf4)); for (let r = 0; r < 2; r++) p.rect(u + 1.5, t - 4.6 + r * 1.8, 6.4 - r * 2, 0.6, 0x9fb4c8);
        if (lv >= 8) { p.tintPoly([[sx - 5, t - 19], [sx + 5, t - 19], [sx + 9, t - 1], [sx - 9, t - 1]], LAMP, 0.42); p.part(INK_SOFT, (q) => q.slab(sx - 5, t - 21, 10, 2.4, 1, lv === 10 ? BRASS : 0xe6edf0)); p.rect(sx - 4, t - 19, 8, 0.8, 0xfff6d0); }
        else if (k % 2 === 0) K.pile(p, u + 11, t - 2, 2, [0x7fb2dc, 0xf6b3bd, 0xfbd266], 8);
        if (lv >= 6 && k === 1) K.laptop(p, u - 1, t - 1, 13);
      });
      if (lv >= 5 && lv < 8) for (const d of [21, 42]) K.deskLamp(p, x + d, t - 2, d < 30 ? 1 : -1, lv === 7 ? R.navy : R.leafCool);
      if (lv >= 6) for (const d of [10.5, 31.5, 52.5]) { p.slab(x + d - 2.4, t + 3, 5, 3, 0.8, 0xfffdf6, 0x8d97a0, 0.4); p.rect(x + d - 0.8, t + 4, 0.6, 1.2, 0x4a5560); p.rect(x + d + 0.6, t + 4, 0.6, 1.2, 0x4a5560); }
    });
    if (lv <= 2) prop(art, x - 2, sy - 16, 70, 22, sy - 0.6, (p) => { p.part(INK, (q) => { for (const d of [3, 58]) q.slab(x + d, sy - 8, 3, 9, 1, wood[2] as Hex); q.slab(x, sy - 11, 64, 4.4, 1.6, K.lid(wood[1] as Hex, sy - 11), undefined, 1, true); }); });
    else for (const sx of xs) prop(art, sx - 12, sy - 44, 24, 50, sy + 0.8, (p) => { const c: Ramp = lv >= 9 ? PAL_NAVY : lv >= 7 ? R.steelBlue : wood; F.chairBack(p, sx - 8, sy + 1, 16, c); if (lv >= 9) for (let j = 0; j < 3; j++) p.rect(sx - 5, sy - 21 + j * 2.4, 10, 0.9, 0x7f9dc2); });
  });
  if (lv >= 8) for (const [x, b] of STUDY) for (const d of [10, 54]) art.fixtures.push({ kind: 'lamp', x: x + d, y: b - 39, fixed: true });
  if (lv >= 7) greens(px, w, lv, 7, false); if (lv === 4 || lv === 5) sill(px, w, 2);
};

// --- Phòng sinh hoạt -------------------------------------------------------------

export const sinhHoat: Interior = (px, w, lv, art) => {
  const SOFA: Ramp = pick<Ramp>(lv, [[1, R.clay], [5, R.blue], [8, [0xb7d9cf, 0x93c2b5, 0x74a597, 0x567f74, 0x3f5f57]], [10, [0xefd9b8, 0xdcc09a, 0xc0a27a, 0x967b58, 0x6d583e]]]);
  skin(px, w, lv, { dado: R.clay, tile: R.floorTan, gloss: R.floorTan, slats: [[72, 144], [186, 226]] }); windowAt(px, w, lv, 'tree', lv >= 4 && lv < 8 ? R.pinkCloth : undefined);
  // Truyền hình giữa tường: thùng cũ, phẳng nhỏ, lớn, máy chiếu phim.
  const unit = timber(lv);
  F.block(px, 78, FOOT, lv >= 6 ? 62 : 48, 19, 6, unit, 3); for (const d of [3, lv >= 6 ? 33 : 26]) px.slab(78 + d, FOOT - 16, lv >= 6 ? 26 : 19, 12, 1.4, lift(unit[0] as Hex, 0.1), unit[2] as Hex, 0.5);
  if (lv <= 2) { K.crt(px, 88, FOOT - 21, true); px.line(97, FOOT - 42, 91, FOOT - 54, 0x8d97a0, 0.8); px.line(99, FOOT - 42, 106, FOOT - 55, 0x8d97a0, 0.8); K.thermos(px, 118, FOOT - 21); }
  else if (lv <= 5) { K.lcd(px, 82, FOOT - 22, 38, 23, true); }
  else if (lv < 9) K.tv(px, 80, 42, 58, 34, 'anh');
  else { px.part(INK, (p) => p.slab(73, 32, 72, 4, 1.8, lv === 10 ? BRASS : R.metal[0])); px.slab(76, 36, 66, 40, 0.6, 0x3a4a6e, 0xfffdf8, 1.2); px.ellipse(124, 47, 4.4, 4.4, 0xfbe6a2); px.poly([[78, 75], [94, 58], [106, 66], [118, 54], [140, 75]], 0x55719c); px.poly([[78, 75], [100, 68], [140, 75]], 0x7f9dc2); for (const [x, y] of [[84, 43], [98, 48], [110, 42], [136, 44]] as const) px.speck(x, y, 0xfffaf0); px.part(INK, (p) => p.slab(102, 9, 14, 7, 2, 0xf0f3f5)); px.slab(107, 15, 4, 1.4, 0.7, 0x9fd0ff); px.tintPoly([[106, 16], [112, 16], [142, 36], [76, 36]], 0xdfeeff, 0.16); }
  // Ảnh kỷ niệm: bảng ảnh, rồi dây ảnh kẹp gỗ.
  const shots: readonly Hex[] = [0xfff0d0, 0xbfe3f0, 0xf9c3cd, 0xd3ecb4, 0xffe9a0, 0xe6dcee];
  if (lv >= 2 && lv < 5) K.cork(px, 152, 36, 50, 34, 3); else if (lv >= 5 && lv < 9) { px.curve([[148, 36], [174, 40], [204, 36]], 0x8a7a70, 0.7); for (let i = 0; i < 6; i++) { const x = 151 + i * 8.6, y = 38 + Math.sin((i / 5) * Math.PI) * 3; px.slab(x, y, 7.4, 9, 0.8, 0xfffdf8, 0xc9b7a4, 0.5); px.rect(x + 1, y + 1, 5.4, 5, shots[i] as Hex); px.rect(x + 3.2, y - 1.4, 1.2, 2.6, 0xc08a4c); } }
  else if (lv === 1) F.poster(px, 156, 42, 20, 26, 'calendar');
  // Góc phải: giá cây đàn, kệ truyện, tủ trò chơi; cấp 9 là góc đàn hát có đèn dây.
  if (lv >= 3) K.rack(px, 148, FOOT, 34, lv >= 7 ? 58 : 44, timber(lv), lv >= 7 ? 4 : 3, (p, X, B, W, H, r) => (lv >= 7 && r < 2 ? K.boxes([0xf08a74, 0x5b9fd0, 0xfbd266, 0x8fc97a])(p, X, B, W, H, r) : K.reading(5)(p, X, B, W, H, r)), lv === 10);
  if (lv >= 2) { if (lv >= 9) { F.guitar(px, 196, 76, R.clay); F.guitar(px, 211, 78, R.wood); K.chip(px, 218, FOOT - 2, 9, 3, OAK[0]); px.part(INK, (p) => { p.slab(217, 99, 11, 4, 1.8, R.red[1]); p.line(219, 103, 216, FOOT, 0x5c6b78, 1.3); p.line(226, 103, 229, FOOT, 0x5c6b78, 1.3); }); px.curve([[186, 34], [196, 40], [206, 36], [216, 41], [228, 35]], 0x7a6a50, 0.6); for (let i = 0; i < 9; i++) px.slab(187 + i * 4.8, 36 + Math.sin(i * 1.3) * 2.4 + 1, 2, 2.4, 1, i % 2 ? 0xffe9a0 : 0xfbd266); } else F.guitar(px, lv >= 3 ? 196 : 164, 80, R.clay); }
  if (lv === 1) { px.part(INK, (p) => p.slab(152, FOOT - 20, 30, 3, 1.4, R.wood[1])); K.pile(px, 156, FOOT - 20, 2, [0xf08a74, 0x7fb2dc], 12); }
  if (lv === 4 || lv === 5) K.jug(px, 206, FOOT + 3); if (lv >= 6) { if (lv < 9) K.cooler(px, 208, FOOT + 3); F.block(px, 40, FOOT, 34, 28, 5, timber(lv), 0); px.part(INK, (p) => p.slab(46, FOOT - 43, 9, 12, 3, (i) => (i < 48.6 ? 0xffffff : 0xd5dde4), undefined, 1, true)); K.chip(px, 58, FOOT - 38, 5, 5, 0xf08a74); K.chip(px, 65, FOOT - 38, 5, 5, 0x9ccbee); K.steam(art, 51, FOOT - 45); if (lv === 10) { px.rect(41, FOOT - 26, 32, 0.9, BRASS); K.rack(px, 40, 78, 34, 16, OAK, 1, (p, X, B) => K.jars(p, X, B, [0xc98a5a, 0x9fcf9a, 0xf6cf6b, 0xf08a74], 6, 7), true); } }
  if (lv === 10) { px.rect(148, 62, 34, 1, BRASS); }
  air(px, w, lv, art, 236, [70, 190]);
  // Ghế ngồi trước truyền hình: hai ghế nhựa, băng nệm, sofa; người ngồi ở (56, 168) và (82, 168).
  if (lv >= 5) rug(px, 76, 150, 192, lv >= 8 ? 58 : 42, lv >= 8 ? 0xf3ead8 : 0xcfe0e8, lv >= 8 ? 0xdcc9a4 : 0x9fbccc);
  if (lv <= 2) for (const [x, d, c] of [[56, 1, R.red], [82, -1, R.blue]] as const) K.sideSeat(art, x, 171, d, 'nhua', c);
  else if (lv <= 4) prop(art, 32, 138, 80, 40, 162, (p) => { p.part(INK, (q) => { for (const d of [0, 64]) q.slab(38 + d, 160, 4, 13, 1.4, R.woodPale[2]); q.slab(34, 157, 74, 5, 1.8, R.woodPale[1]); q.slab(34, 141, 74, 10, 2.4, K.lid(R.woodPale[0], 141), undefined, 1, true); }); p.part(INK_SOFT, (q) => { for (const d of [0, 24.4, 48.8]) q.slab(35 + d, 153, 23.6, 5.4, 2, K.lid(R.clay[1], 153), undefined, 1, true); }); });
  else prop(art, 24, 128, 92, 48, 166, (p) => { F.sofa(p, 34, 173, 70, SOFA); if (lv >= 8) { p.part(INK, (q) => q.slab(27, 160, 20, 14, 4, K.lid(SOFA[0] as Hex, 160), undefined, 1, true)); } if (lv === 10) p.rect(36, 137.6, 66, 0.9, BRASS); });
  // Bàn bóng: bàn gỗ căng dây lưới, rồi bàn bóng bàn gấp; bên cạnh là bi lắc nhỏ.
  prop(art, 124, 124, 104, 52, 166, (p) => {
    const real = lv >= 7, c: Ramp = real ? [0x5aa58a, 0x3f8f74, 0x2f7560, 0x235b4a, 0x1a4437] : lv >= 3 ? R.woodPale : R.wood; F.table(p, 132, 170, 82, 25, 15, c, 4);
    if (real) { p.path([[136, 143], [209, 143], [213, 131.6], [140, 131.6]], 0xffffff, 0.6, true); p.line(138, 137.4, 211, 137.4, 0xffffff, 0.6); for (const x of [140, 206]) p.ellipse(x, 168.4, 2, 2, 0x4a5560); }
    p.part(INK_SOFT, (q) => q.polyFine([[172.6, 144.4], [176.4, 130], [177.4, 122], [173.4, 136.6]], (i, j) => ((i * 2 + j * 2) % 3 < 0.8 ? 0xb9c6ce : 0xffffff)));
    for (const [x, y, k] of [[150, 138, 0xe2553f], [196, 134, 0x3a4550]] as const) p.part(INK_SOFT, (q) => { q.ellipse(x, y, 3.6, 2.4, k); q.slab(x + 3, y - 0.8, 4, 1.8, 0.9, 0xd9ab6b); }); p.ellipse(164, 135, 1.4, 1.4, 0xffffff, INK_SOFT);
  });
  // Bàn trò chơi phía trước: cờ vua, cờ tướng, Uno, cá ngựa, khay trà; người cổ vũ đứng ở (106, 190).
  if (lv >= 2) prop(art, 40, 158, 52, 36, 189, (p) => {
    if (lv >= 4) { p.part(INK, (q) => { q.slab(63, 180, 5, 10, 1.4, unit[2] as Hex); q.ellipse(65.5, 190.4, 9, 2, unit[2] as Hex); }); p.part(INK, (q) => { q.ellipse(65.5, 178.6, 20, 5.4, unit[2] as Hex); q.ellipse(65.5, 176.8, 20, 5.4, unit[0] as Hex); }); if (lv === 10) p.ring(65.5, 176.8, 19, 4.8, 0.8, BRASS); for (const [x, y, c] of [[54, 175, 0xe2553f], [58, 178, 0xfbd266], [62, 175, 0x5b9fd0], [66, 177.6, 0x8fc97a]] as const) p.part(INK_SOFT, (q) => q.slab(x, y - 1.6, 4, 2.6, 0.6, c)); if (lv >= 7) { p.poly([[71, 179], [81, 178], [79, 174], [70, 175]], 0xfbf0cf, INK_SOFT); for (const [x, c] of [[73, 0xe2553f], [76, 0x3d7eb8], [78, 0x5f9a6a]] as const) p.rect(x, 175.6, 1.4, 1.6, c); } else K.chip(p, 74, 172, 5, 5, 0x9ccbee); }
    else { F.table(p, 46, 191, 38, 14, 8, R.wood, 0); p.poly([[53, 175], [73, 175], [75, 169.6], [55, 169.6]], 0xf1d9a8, INK_SOFT); for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) p.rect(55 + i * 3.2 + (1 - j) * 1, 170.4 + j * 2.2, 3, 2, 0x8a5a3a); for (const [x, c] of [[58, 0x3a3230], [64, 0xfffdf6], [70, 0xd43b34]] as const) p.part(INK_SOFT, (q) => q.slab(x, 167.6, 2, 4, 1, c)); }
  });
  if (lv >= 7) prop(art, 226, 146, 30, 44, 186, (p) => { // Bi lắc nhỏ sát vách phải.
    F.table(p, 230, 188, 22, 20, 12, OAK, 0); p.slab(231, 158, 20, 10, 1, 0x5f9a6a, INK_SOFT, 0.6); for (let i = 0; i < 3; i++) { p.rect(229, 160 + i * 3, 24, 0.7, 0xd5dde4); for (const d of [4, 10, 16]) p.rect(230 + d, 159 + i * 3, 1.6, 2.4, i % 2 ? 0x3d7eb8 : 0xe2553f); }
  });
  if (lv >= 8 && lv < 10) prop(art, 4, 160, 30, 32, 189, (p) => { p.part(INK, (q) => q.poly([[8, 189], [30, 189], [28, 176], [22, 166], [13, 168], [8, 178]], (_, j) => (j < 174 ? 0xf6c98a : 0xe9ab63))); p.curve([[13, 176], [19, 173], [26, 177]], 0xc9843f, 0.8); });
  if (lv >= 4 && lv < 8) sill(px, w, 3); if (lv >= 7) greens(px, w, lv, 10, true);
};

