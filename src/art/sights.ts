import type { SightId } from '../data/sights';
import * as F from './furniture';
import { caption } from './library/glyphs';
import { INK, INK_SOFT, R, down, dyeRamp, lights, object, shadow } from './library/kit';
import { clump, ditherRamp, hash2, mixHex, smoothNoise, type Hex, type Px, type Pt, type Ramp } from './px';

/** Cảnh trí của trường. Mỗi món vẽ trong khung riêng, chân nằm sát mép dưới khung. */
export interface SightArt { w: number; h: number; frames: number; fps: number; draw: (p: Px, f: number) => void }
const one = (w: number, h: number, draw: (p: Px) => void): SightArt => ({ w, h, frames: 1, fps: 1, draw });
const flower = (p: Px, x: number, y: number, r: number, c: Hex, heart: Hex = 0xf9d34a) => { for (let i = 0; i < 5; i++) p.ellipse(x + Math.cos(i * 1.256 - 1.57) * r * 0.62, y + Math.sin(i * 1.256 - 1.57) * r * 0.62, r * 0.5, r * 0.5, c); p.ellipse(x, y, r * 0.32, r * 0.32, heart); };
const post = (p: Px, x: number, y: number, h: number, ramp: Ramp = R.metal, w = 3) => p.part(INK_SOFT, (q) => q.slab(x + 0.5, y, w - 0.5, h, w / 2, (i) => (i < x + w * 0.45 ? mixHex(ramp[0] as Hex, 0xffffff, 0.35) : (ramp[1] as Hex)), undefined, 1, true));
const slab = (p: Px, x: number, y: number, w: number, h: number, ramp: Ramp = R.stone) => p.part(INK, (q) => q.slab(x + 0.5, y + 0.5, w - 1, h - 1, 2.4, (i, j) => (j < y + 2 ? mixHex(ramp[0] as Hex, 0xffffff, 0.5) : i > x + w - 4 ? mixHex(ramp[0] as Hex, ramp[1] as Hex, 0.8) : (ramp[0] as Hex)), undefined, 1, true));
const lines = (p: Px, x: number, y: number, w: number, n: number, step: number, c: Hex) => { for (let i = 0; i < n; i++) p.rect(x, y + i * step, w - ((i * 7) % 5), 1, c); };
/** Ngói vảy cá hai màu xếp so le. */
const scales = (x: number, y: number, light: Hex, dark: Hex): Hex => { const row = Math.floor(y / 3.6), u = ((((x + row * 2.5) % 5) + 5) % 5) - 2.5, v = y - row * 3.6; return v > 1.8 + Math.sqrt(Math.max(0, 6.25 - u * u)) * 0.55 ? dark : v < 0.8 ? mixHex(light, 0xffffff, 0.25) : light; };
const cycad = (p: Px, x: number, base: number) => {
  p.part(INK, (q) => { q.poly([[x - 11, base - 17], [x + 11, base - 17], [x + 8, base], [x - 8, base]], down(R.clay, base - 17, 17)); q.rect(x - 12, base - 19, 24, 4, R.clay[0] as Hex); });
  p.rect(x - 8, base - 10, 16, 1, R.clay[3] as Hex);
  p.part(INK, (q) => { for (let k = 0; k < 4; k++) q.slab(x - 4.5 + (k % 2) * 0.5, base - 22 - k * 3, 9, 4, 1.8, k % 2 ? 0xb98a5e : 0xa87a50); });
  // Tàu lá cong võng, hai hàng lá chét mềm.
  for (const layer of [0, 1]) p.part(INK_SOFT, (q) => { for (let i = layer; i < 13; i += 2) {
    const a = Math.PI + (i / 12) * Math.PI, r = 17 - Math.abs(i - 6) * 0.4, tip: Pt = [x + Math.cos(a) * r * 1.05, base - 32 + Math.sin(a) * r * 0.95 + Math.abs(Math.cos(a)) * 8], mid: Pt = [x + Math.cos(a) * r * 0.55, base - 33 + Math.sin(a) * r * 0.75];
    q.curve([[x, base - 31], mid, tip], (layer ? R.leafCool[0] : R.leafCool[1]) as Hex, 3.4);
  } });
  for (let i = 0; i < 13; i++) { const a = Math.PI + (i / 12) * Math.PI, r = 15 - Math.abs(i - 6) * 0.4; p.curve([[x, base - 31], [x + Math.cos(a) * r * 0.55, base - 33 + Math.sin(a) * r * 0.75], [x + Math.cos(a) * r, base - 32 + Math.sin(a) * r * 0.95 + Math.abs(Math.cos(a)) * 7]], mixHex(R.leafCool[i % 2 ? 0 : 1] as Hex, 0xffffff, 0.3), 0.5); }
};
const frame = (p: Px, x: number, y: number, w: number, h: number, ramp: Ramp, fill: Hex) => { p.tintRect(x + 1, y + 2, w + 1, h + 1, 0x2b2336, 0.16); p.part(INK, (q) => q.slab(x + 0.5, y + 0.5, w - 1, h - 1, 3, (_, j) => (j < y + 1.6 ? mixHex(ramp[0] as Hex, 0xffffff, 0.35) : (ramp[1] as Hex)), undefined, 1, true)); p.slab(x + 2.5, y + 2.5, w - 5, h - 5, 1.8, fill, ramp[2] as Hex, 0.5); };
const portrait = (p: Px, x: number, y: number, i: number) => { p.slab(x, y, 9, 11, 1.8, 0xd9ecf5, 0xfff3d8, 0.5); F.face(p, x + 4.2, y + 4.8, 1.9, ([0x6e4d42, 0x8a5d44, 0x5f5a66] as Hex[])[i % 3] as Hex, 0xffffff, i % 3 === 1); };

const ART: Readonly<Record<SightId, SightArt>> = {
  // --- Cổng và mặt tiền ---
  bang_ron_mai: one(244, 44, (p) => {
    for (const x of [18, 76, 164, 222]) { post(p, x, 26, 17); p.line(x + 1, 42, x + 9, 30, R.metal[2] as Hex, 1); }
    p.part(INK, (q) => q.slab(2, 3, 240, 25, 4, (x, y) => { const s = Math.sin(x / 15 + y / 22); return s > 0.75 ? 0xf0705a : s < -0.75 ? 0xd24535 : 0xe2523f; }, undefined, 1, true)); p.slab(4.5, 5.5, 235, 20, 2.6, null, 0xfbd266, 1);
  }),
  bia_chuan: one(64, 54, (p) => {
    shadow(p, 32, 51, 30, 3); slab(p, 3, 43, 58, 9, R.stone);
    p.part(INK, (q) => q.poly([[7, 43], [6, 12], [12, 6], [32, 3], [52, 6], [58, 12], [57, 43]], (x, y) => (x < 11 ? 0xa49eb4 : hash2(Math.floor(x / 1.5), Math.floor(y / 1.5), 4) > 0.93 ? 0xa8a2b6 : F.wash([0x8a849a, 0x7c768c, 0x716b82], y / 46, x, y))));
    caption(p, 'TRƯỜNG ĐẠT', 9, 13, 46, 8, 0xf9d77a); caption(p, 'CHUẨN QUỐC GIA', 9, 23, 46, 8, 0xf9d77a); p.rect(21, 34, 22, 1, 0xd9b45a); p.rect(25, 37, 14, 1, 0xd9b45a);
  }),
  giay_vom: one(116, 104, (p) => {
    for (const x of [12, 100]) { post(p, x, 34, 68, R.steelBlue); post(p, x + 5, 38, 64, R.steelBlue, 2); }
    const arc: Pt[] = Array.from({ length: 21 }, (_, i) => { const a = Math.PI + (i / 20) * Math.PI; return [58 + Math.cos(a) * 45, 40 + Math.sin(a) * 27]; });
    p.path(arc, R.steelBlue[2] as Hex, 2.4);
    const blobs = arc.map(([x, y], i) => [x, y - 1 + (i % 2) * 2, 9 + (i % 3) * 1.5, 7 + (i % 2)] as const);
    clump(p, [...blobs, [14, 47, 9, 9], [104, 47, 9, 9], [14, 57, 8, 8], [104, 58, 8, 8], [15, 67, 7, 7], [104, 69, 7, 7], [14, 76, 5, 6], [104, 78, 5, 6]], R.leaf, 7, { accent: [0xffcad8, 0xf9a3bf, 0xec7fa4], accentRate: 0.62 });
    for (let i = 0; i < 46; i++) { const [x, y] = arc[i % arc.length] as Pt; flower(p, x + (hash2(i, 1) - 0.5) * 18, y + (hash2(i, 2) - 0.5) * 14, 2.2, ([0xf07ab0, 0xe04c8c, 0xf9b4d2, 0xd63a7c] as Hex[])[i % 4] as Hex, 0xfff3c0); }
    // Hoa bò dọc hai cột cho liền với vòm; cánh rụng nằm sát chân cột.
    for (let i = 0; i < 22; i++) flower(p, (i % 2 ? 104 : 14) + (hash2(i, 3) - 0.5) * 13, 46 + Math.floor(i / 2) * 3.2, 2.2, ([0xf07ab0, 0xe04c8c, 0xf9b4d2, 0xd63a7c] as Hex[])[i % 4] as Hex, 0xfff3c0);
    p.part(INK, (q) => { for (const x of [9, 97]) q.slab(x, 99.5, 14, 3, 1.2, R.steelBlue[1] as Hex); });
    for (const [x, y] of [[5, 101], [25, 102], [93, 102], [112, 101]] as const) p.rect(x, y, 2, 1, 0xf28ab4);
  }),
  cau_canh: one(384, 52, (p) => { for (const x of [28, 356]) { shadow(p, x, 49, 13, 2.5); cycad(p, x, 49); } }),
  bang_led: one(76, 58, (p) => {
    for (const x of [12, 61]) post(p, x, 26, 31, R.plastic);
    p.part(INK, (q) => { q.slab(30, 1, 16, 6, 2.6, R.plastic[0]); q.slab(2, 4, 72, 24, 4, (_, y) => (y < 5.6 ? 0x9aa5af : R.plastic[0]), undefined, 1, true); }); p.slab(4.5, 6.5, 67, 19, 2.4, 0x4a3f4c);
  }),
  dong_ho_lon: { w: 60, h: 66, frames: 144, fps: 0, draw: (p, f) => {
    p.part(INK, (q) => { q.slab(10, 24, 40, 36, 2.4, (x) => (x < 13 ? 0xfff3cf : x > 45 ? R.wallYellow[1] : R.wallYellow[0]), undefined, 1, true); q.slab(6, 58, 48, 7, 3, (_, y) => (y < 59.6 ? 0xffffff : R.wallCream[0]), undefined, 1, true); });
    p.part(INK, (q) => q.poly([[5, 25], [30, 6], [55, 25]], (x, y) => scales(x, y, 0xf09a78, 0xd9704e)));
    p.ellipse(30, 41, 15.5, 15.5, R.woodDark[1] as Hex, INK); p.ellipse(30, 41, 13.2, 13.2, (x, y) => (x + y < 66 ? 0xffffff : 0xfaf5ea), 0xd9b98c); F.heart(p, 30, 47.5, 2, 0xf5a3b4);
    for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; p.rect(30 + Math.sin(a) * 11 - 0.5, 41 - Math.cos(a) * 11 - 0.5, i % 3 ? 1 : 1.5, i % 3 ? 1 : 1.5, i % 3 ? 0x8a7f78 : 0x2a211f); }
    const m = (f % 12) * (Math.PI / 6), h = (f / 144) * Math.PI * 2;
    p.line(30, 41, 30 + Math.sin(h) * 6.5, 41 - Math.cos(h) * 6.5, 0x2a211f, 2); p.line(30, 41, 30 + Math.sin(m) * 10, 41 - Math.cos(m) * 10, 0x2a211f, 1); p.ellipse(30, 41, 1.4, 1.4, 0xbb342d);
  } },
  // --- Sân trường ---
  tuong_danh_nhan: one(46, 98, (p) => {
    shadow(p, 23, 95, 21, 3); slab(p, 2, 87, 42, 9, R.cement); slab(p, 6, 82, 34, 6, R.stone);
    slab(p, 6, 52, 34, 31, R.stone); p.slab(8, 58, 30, 14, 3, R.gold[1] as Hex, R.gold[3] as Hex); caption(p, 'CHU VĂN AN', 9, 60, 28, 7, 0x4a2f14, 1); p.rect(14, 69, 18, 1, R.gold[4] as Hex);
    const s: Ramp = [0xf6f3ea, 0xe6e1d5, 0xcfc8ba, 0xaaa294, 0x857d72], tone = (x: number, y: number) => ditherRamp([s[0], s[1], s[2], s[3]] as Hex[], 0.2 + (x - 12) / 30 + smoothNoise(x / 3, y / 5, 2) * 0.25, x, y);
    // Áo dài, khăn xếp, tay cầm quyển sách.
    p.part(INK_SOFT, (q) => { q.poly([[17, 22], [29, 22], [33, 30], [34, 52], [12, 52], [13, 30]], tone); q.ellipse(23, 15, 5.4, 6.4, tone); });
    p.part(INK_SOFT, (q) => q.poly([[17.4, 12], [18, 8], [23, 6.4], [28, 8], [28.6, 12], [23, 10.6]], s[2] as Hex));
    p.rect(20, 14.5, 2, 0.8, s[4] as Hex); p.rect(24.4, 14.5, 2, 0.8, s[4] as Hex); p.poly([[20.6, 19], [25.4, 19], [23, 26]], s[1] as Hex, s[3] as Hex);
    p.path([[23, 26], [23, 51]], s[3] as Hex, 0.6); p.path([[14, 34], [19, 39], [24, 37]], s[3] as Hex, 1); p.box(23, 32, 9, 8, s[0] as Hex, INK_SOFT); p.rect(24.5, 34.5, 6, 0.6, s[3] as Hex); p.rect(24.5, 36.5, 5, 0.6, s[3] as Hex);
    for (const [x, c] of [[14, 0xf2a3bd], [19, 0xffffff], [30, 0xf9cf4a]] as const) flower(p, x, 80.5, 2.4, c);
  }),
  thu_vien_xanh: one(88, 60, (p) => {
    shadow(p, 44, 57, 40, 3);
    p.part(INK, (q) => q.poly([[1, 13], [10, 2], [78, 2], [87, 13]], (x, y) => scales(x, y, 0xb5dc84, 0x86bd62)));
    for (const x of [6, 78]) post(p, x, 13, 43, R.wood, 4);
    p.part(INK, (q) => { q.slab(10, 20, 68, 33, 2.4, R.wood[1] as Hex); q.slab(9, 13, 70, 9, 3.4, R.wood[1] as Hex); }); caption(p, 'THƯ VIỆN XANH', 12, 14, 64, 7, 0xfff3cf); p.slab(12, 23, 64, 12, 1.6, 0x9a6a4a); p.slab(12, 38, 64, 12, 1.6, 0x9a6a4a);
    for (const y of [35, 50]) { F.books(p, 13, y, 62, 11, y); p.slab(11, y - 0.5, 66, 2, 1, mixHex(R.wood[0], 0xffffff, 0.2)); }
    F.plant(p, 84, 57, 0.55, R.brick, 4);
    p.ellipse(4, 56, 4, 2, 0xe58fb0, INK_SOFT);
  }),
  vuon_thuoc: one(92, 42, (p) => {
    shadow(p, 46, 39, 42, 3);
    p.part(INK, (q) => q.poly([[7, 20], [85, 20], [90, 37], [2, 37]], (x, y) => (Math.sin(x / 4) * 2 + y > 31 ? 0xa57850 : 0xb98a60)));
    for (let i = 0; i < 15; i++) p.part(INK_SOFT, (q) => q.slab(1 + i * 6.05, 32, 5.6, 8, 2, (_, y) => (y < 34 ? 0xf2b694 : i % 2 ? 0xe09a78 : 0xd98f6c), undefined, 1, true));
    // Ba luống: tía tô tím, sả lá dài, ngải cứu.
    for (let i = 0; i < 8; i++) for (const [x, y] of [[10 + (i % 4) * 6, 22 + Math.floor(i / 4) * 7]] as const) { p.part(0x7a4a74, (q) => q.ellipse(x, y, 3, 2.6, i % 2 ? 0xb07aa8 : 0xc08ab6)); p.ellipse(x + 0.6, y - 1, 1.6, 1.2, 0xdcb0d4); }
    for (let i = 0; i < 9; i++) { const x = 37 + i * 2.5; p.path([[x, 31], [x + (i - 4) * 0.7, 20], [x + (i - 4) * 1.8, 12 + Math.abs(i - 4)]], (i % 2 ? R.leaf[1] : R.leafCool[2]) as Hex, 1.2); }
    clump(p, [[68, 27, 7, 5], [78, 26, 6, 5], [73, 31, 8, 4]], R.leaf, 6);
    for (const [x, t] of [[11, 'TÍA TÔ'], [42, 'SẢ'], [71, 'LÁ LỐT']] as const) { p.rect(x + 5, 8, 1, 11, R.wood[2] as Hex); p.box(x - 5, 1, 21, 8, 0xfff6e0, R.wood[3] as Hex); caption(p, t, x - 4, 2, 19, 6, 0x39703f, 1); }
  }),
  ho_ca: { w: 104, h: 62, frames: 6, fps: 5, draw: (p, f) => {
    shadow(p, 52, 57, 48, 4);
    p.part(INK, (q) => q.ellipse(52, 45, 49, 13, F.brickwork(0, 32, 11, 5.4, 0xb5aea2, (c, k) => mixHex(R.stone[0], R.stone[1], hash2(c, k, 3)))));
    p.ellipse(52, 43.5, 43, 9.6, (x, y) => { const w = Math.sin(x / 5 + f * 1.05) * 1.2 + y; return Math.abs((w % 6) - 3) < 0.4 ? 0xd3f0f7 : F.wash([0xa9e0ee, 0x86cbe0, 0x6db6d2], (y - 34) / 20, x, y); }, 0x7a9aa6);
    // Hòn non bộ có thác nhỏ và chùa tí hon trên đỉnh.
    p.part(INK, (q) => q.poly([[30, 42], [33, 26], [39, 23], [42, 11], [48, 7], [53, 14], [57, 12], [62, 22], [68, 27], [72, 42]], (x, y) => F.wash([0xd9d4cc, 0xbdb7ae, 0xa39c93], smoothNoise(x / 9, y / 7, 8) * 0.7 + (x - 36) / 70, x, y)));
    clump(p, [[38, 26, 5, 3], [62, 25, 5, 3], [49, 11, 4, 2.6], [67, 34, 4, 3]], R.leaf, 9);
    p.part(INK_SOFT, (q) => { q.slab(56, 6, 6, 5, 1, 0xfff3d8); q.poly([[53.5, 7], [59, 1.5], [64.5, 7]], 0xf09a78); });
    for (let i = 0; i < 16; i++) { const y = 16 + ((i * 1.7 + f * 1.4) % 26); p.rect(50 + Math.sin(i) * 1.2, y, 1, 2, i % 3 ? 0xe8f8fd : 0xa8def0); } p.ellipse(51, 43, 5 + (f % 3), 1.4, 0xe8f8fd);
    for (const [i, c] of [0xf08a3c, 0xfbfaf4, 0xe0483a, 0xf6cf4b].entries()) { const a = f / 6 * 1.05 + i * 1.57, x = 52 + Math.cos(a) * (30 - (i % 2) * 5), y = 45.5 + Math.sin(a) * 5; if (y < 44 && x > 32 && x < 70) continue; const d = Math.sin(a) > 0 ? -1 : 1; p.ellipse(x, y, 3, 1.3, c as Hex, 0x3f7a94); p.poly([[x - d * 3, y], [x - d * 5, y - 1.3], [x - d * 5, y + 1.3]], c as Hex); p.dot(x + d * 1.6, y - 0.4, 0x2a211f); if (i === 1) p.rect(x - 1, y - 1, 1.5, 1, 0xe0483a); }
    p.ellipse(20, 46, 4, 1.6, R.leafCool[1] as Hex, 0x3f6b45); p.ellipse(84, 41, 4, 1.6, R.leafCool[0] as Hex, 0x3f6b45); flower(p, 84, 39.5, 2.6, 0xf6b3cf);
  } },
  gian_leo: one(108, 92, (p) => {
    shadow(p, 54, 88, 48, 3);
    for (const x of [8, 95]) { post(p, x, 22, 66, R.wood, 5); post(p, x + (x < 50 ? 8 : -8), 26, 54, R.woodPale, 3); }
    p.part(INK, (q) => { for (let i = 0; i < 8; i++) q.slab(3 + i * 13.3, 16, 4, 9, 1.8, R.wood[1] as Hex); q.slab(1, 20, 106, 5, 2.4, (_, y) => (y < 21.4 ? mixHex(R.wood[0], 0xffffff, 0.3) : R.wood[1]), undefined, 1, true); });
    // Ghế dài dưới giàn.
    p.part(INK, (q) => { for (const x of [26, 79]) q.slab(x, 63, 3.5, 25, 1.7, R.wood[2] as Hex); }); p.part(INK, (q) => { for (const y of [61, 71]) q.slab(22, y, 64, 5, 2.4, (_, j) => (j < y + 1.4 ? mixHex(R.woodPale[0], 0xffffff, 0.35) : R.woodPale[0]), undefined, 1, true); });
    clump(p, [[14, 16, 14, 9], [34, 12, 15, 9], [54, 14, 15, 9], [74, 11, 15, 9], [94, 16, 13, 9], [9, 34, 6, 11], [99, 36, 6, 13]], R.leaf, 4);
    // Chùm tử đằng rủ xuống, búi to ở trên thon dần xuống dưới.
    for (let i = 0; i < 11; i++) { const x = 12 + i * 8.4, n = 4 + Math.floor(hash2(i, 2) * 3); for (let k = 0; k < n; k++) p.ellipse(x + Math.sin(k * 1.4 + i) * 0.8, 21 + k * 2.6, 2.3 - (k / n) * 1.5, 1.8, ([0xeed6f8, 0xd9b3ec, 0xc398de] as Hex[])[k % 3] as Hex); }
  }),
  bon_lop_xe: one(84, 24, (p) => {
    for (const [i, c] of ([0xe0594a, 0xf2b63c, 0x5f9ed0, 0x6fb36a] as Hex[]).entries()) {
      const x = 11 + i * 20.5, r = dyeRamp(c); shadow(p, x, 22, 10, 1.6);
      clump(p, [[x, 8, 6.5, 4.5]], R.leaf, i + 2); for (let k = 0; k < 5; k++) flower(p, x - 5 + k * 2.6, 5.5 + (k % 2) * 3, 2.3, ([0xffffff, 0xf2a3bd, 0xf9cf4a, 0xe8629c] as Hex[])[(k + i) % 4] as Hex, i % 2 ? 0xf9d34a : 0xd8743a);
      p.part(INK, (q) => q.poly([[x - 9, 12], [x + 9, 12], [x + 10, 15], [x + 10, 19], [x + 8, 22], [x - 8, 22], [x - 10, 19], [x - 10, 15]], (_, v) => (v < 14 ? mixHex(r[0] as Hex, 0xffffff, 0.25) : v > 19.5 ? r[1] : r[0]) as Hex));
      p.ellipse(x, 17.4, 3, 2.4, 0xffffff); p.dot(x - 1, 17, 0x2a211f); p.dot(x + 1, 17, 0x2a211f); p.rect(x - 0.6, 18.4, 1.4, 0.5, 0xd8432f);
    }
  }),
  bien_co: one(76, 32, (p) => {
    p.ellipse(38, 26, 36, 5, (x, y) => F.wash([R.leaf[0], R.leaf[1]] as Hex[], 0.2 + smoothNoise(x / 9, y / 3, 5) * 0.6, x, y), 0x7aa552);
    for (let i = 0; i < 40; i++) { const x = 6 + hash2(i, 1) * 64, y = 23 + hash2(i, 2) * 6; p.line(x, y, x + (hash2(i, 3) - 0.5) * 2, y - 3, (i % 2 ? R.leaf[0] : R.leafCool[2]) as Hex, 0.6); }
    for (let i = 0; i < 6; i++) flower(p, 10 + i * 11.2, 24 + (i % 2) * 3, 1.7, i % 2 ? 0xffffff : 0xf9cf4a);
    p.part(INK, (q) => { for (const x of [20, 54]) q.slab(x, 12, 3, 14, 1.4, R.wood[1] as Hex); }); p.part(INK, (q) => q.poly([[8, 3], [68, 3], [70, 9], [68, 15], [8, 15], [6, 9]], (_, y) => (y < 5 ? R.woodPale[0] : R.woodPale[1]) as Hex)); caption(p, 'ĐỪNG GIẪM LÊN EM', 9, 5, 58, 8, 0x39703f, 1);
  }),
  // Vôi quét thẳng lên hình cây; đây là xô vôi và chổi để lại dưới gốc.
  goc_quet_voi: one(26, 20, (p) => { shadow(p, 12, 18, 10, 1.6); p.part(INK, (q) => q.poly([[4, 7], [18, 7], [16, 18], [6, 18]], down(R.metal, 7, 11))); p.ellipse(11, 7, 7, 1.8, 0xffffff, INK_SOFT); p.rect(6, 8, 2, 6, 0xffffff); p.line(13, 6, 21, 0, R.wood[1] as Hex, 1.6); }),
  // --- Sảnh và hành lang ---
  bang_vang: one(88, 58, (p) => {
    frame(p, 1, 1, 86, 56, R.gold, 0x8f2a26); p.rect(5, 5, 78, 10, 0xb3352d); caption(p, 'BẢNG VÀNG DANH DỰ', 7, 6, 74, 8, 0xf9d77a);
    for (let i = 0; i < 12; i++) { const x = 8 + (i % 6) * 12.4, y = 18 + Math.floor(i / 6) * 18; portrait(p, x, y, i); p.rect(x, y + 12.5, 9, 1, 0xf9d77a); p.rect(x + 1.5, y + 14.5, 6, 0.6, 0xe0b45a); }
    p.tintPoly([[14, 54], [20, 54], [44, 16], [38, 16]], 0xffffff, 0.14); p.tintPoly([[24, 54], [26, 54], [50, 16], [48, 16]], 0xffffff, 0.14);
  }),
  so_do_truong: one(54, 50, (p) => {
    frame(p, 1, 1, 52, 48, R.wood, 0xf4f0dc); p.rect(4, 4, 46, 7, 0x4077ab); caption(p, 'SƠ ĐỒ TRƯỜNG', 5, 4.5, 44, 6, 0xffffff);
    p.rect(4, 12, 46, 33, 0xd9ecc4); p.box(7, 15, 20, 7, 0xf2c98a, INK_SOFT); p.box(7, 25, 20, 7, 0xf2c98a, INK_SOFT); p.box(30, 15, 17, 17, 0xf3e0b0, INK_SOFT); p.box(10, 36, 14, 6, 0x9fc6e4, INK_SOFT); p.box(31, 36, 8, 6, 0xf0a8a0, INK_SOFT); for (const x of [12, 17, 22]) { p.rect(x, 15, 0.5, 7, INK_SOFT); p.rect(x, 25, 0.5, 7, INK_SOFT); }
    for (const [x, y] of [[43, 39], [34, 20], [42, 26]] as const) p.ellipse(x, y, 2.2, 2.2, R.leaf[2] as Hex, 0x437c36);
    p.path([[38, 43], [28, 34], [28, 23]], 0xe0483a, 0.8); p.ellipse(28, 22, 1.6, 1.6, 0xe0483a, 0xffffff);
  }),
  tranh_tuong: one(344, 31, (p) => {
    p.box(0, 0, 344, 31, (x, y) => F.wash([0xb5e2f3, 0xd3eef4, 0xfbf3d2], y / 26 + Math.sin(x / 30) * 0.06, x, y), INK_SOFT); for (const [x, y] of [[60, 7], [146, 5], [234, 8]] as const) for (const [dx, dy, r] of [[0, 0, 3.4], [-4, 1, 2.4], [4, 1, 2.6]] as const) p.ellipse(x + dx, y + dy, r, r * 0.8, 0xffffff);
    p.ellipse(316, 8, 6, 6, 0xf9cf4a); for (let i = 0; i < 8; i++) { const a = i * 0.785; p.line(316 + Math.cos(a) * 7.5, 8 + Math.sin(a) * 7.5, 316 + Math.cos(a) * 10, 8 + Math.sin(a) * 10, 0xf2a63c, 1); }
    for (let x = 1; x < 343; x += 0.5) { const y = 23 - Math.sin(x / 26) * 4 - Math.sin(x / 11) * 1.5, z = 26 - Math.sin(x / 19 + 2) * 2.4; p.rect(x, y, 0.5, 30 - y, 0xaedb84); p.rect(x, z, 0.5, 30 - z, 0x93cc6c); }
    for (const [x, c] of [[20, 0x669f40], [118, 0x55904a], [208, 0x669f40], [286, 0x55904a]] as const) { p.rect(x - 1, 16, 3, 10, 0x8a5a3a); p.ellipse(x, 12, 9, 8, c, 0x3f6b2e); p.ellipse(x - 3, 9, 3, 2.4, mixHex(c, 0xffffff, 0.3)); }
    // Các bạn nắm tay nhau chạy trên đồi, diều và cầu vồng phía sau.
    for (let k = 0; k < 5; k++) p.curve(Array.from({ length: 17 }, (_, i): Pt => { const a = Math.PI + (i / 16) * Math.PI, r = 24 - k * 1.6; return [164 + Math.cos(a) * r * 1.5, 27 + Math.sin(a) * r]; }), ([0xf5a08c, 0xfdc98a, 0xfbe89a, 0xb5dc94, 0xa3cbea] as Hex[])[k] as Hex, 1.8);
    for (let i = 0; i < 12; i++) { const x = 38 + i * 22.5 + (i % 3) * 3, y = 14 + (i % 2) * 1.6, c = ([0x4077ab, 0xe0594a, 0xf2b63c, 0x9a80c4] as Hex[])[i % 4] as Hex; p.curve([[x - 6.5, y + 1.5], [x, y + 3.6], [x + 6.5, y + 1.5]], 0xf8d3ae, 1.4); for (const d of [-1.4, 1.2]) p.slab(x + d - 0.6, y + 6.5, 1.7, 5, 0.8, 0x7f97c9); p.slab(x - 2.6, y + 2, 5.4, 6, 2.2, c); F.face(p, x, y - 0.6, 2.5, ([0x6e4d42, 0x8a5d44] as Hex[])[i % 2] as Hex, c, i % 3 === 0); }
    for (const [x, c] of [[76, 0xe0483a], [252, 0x9a80c4]] as const) { p.poly([[x, 2], [x + 5, 6], [x, 11], [x - 5, 6]], c, INK_SOFT); p.path([[x, 11], [x + 3, 14], [x + 1, 18]], 0xffffff, 0.6); }
  }),
  gio_hoa: one(24, 30, (p) => {
    p.curve([[5, 13], [9, 5], [12, 1]], 0x9a8270, 0.8); p.curve([[19, 13], [15, 5], [12, 1]], 0x9a8270, 0.8);
    p.part(INK, (q) => q.poly([[4, 13], [20, 13], [17, 21], [7, 21]], (x, y) => (Math.sin(x * 1.6) * 0.8 + y > 17.5 ? 0xc9935a : 0xdca86e)));
    clump(p, [[12, 12, 9, 4], [5, 18, 3, 6], [19, 18, 3, 6]], R.leaf, 5);
    for (let i = 0; i < 10; i++) flower(p, 4 + (i % 5) * 4, 9 + Math.floor(i / 5) * 4 + (i % 2) * 1.5, 2.1, ([0xe8629c, 0xf9b4d2, 0xffffff, 0xd6488a] as Hex[])[i % 4] as Hex);
  }),
  trong_dong: one(56, 56, (p) => {
    const c: Ramp = [0xe6c987, 0xc9a25a, 0xa07a3c, 0x7a5a2c, 0x573f22]; p.tintEllipse(30, 31, 26, 26, 0x2b2336, 0.18);
    p.ellipse(28, 28, 26, 26, (x, y) => ditherRamp([c[0], c[1], c[2]] as Hex[], (x + y) / 80, x, y), INK);
    for (const r of [23, 20, 14.5, 11, 7]) for (let i = 0; i < 150; i++) { const a = (i / 150) * Math.PI * 2; p.rect(28 + Math.cos(a) * r, 28 + Math.sin(a) * r, 0.6, 0.6, c[3] as Hex); }
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; p.poly([[28 + Math.cos(a - 0.2) * 2.4, 28 + Math.sin(a - 0.2) * 2.4], [28 + Math.cos(a) * 6.4, 28 + Math.sin(a) * 6.4], [28 + Math.cos(a + 0.2) * 2.4, 28 + Math.sin(a + 0.2) * 2.4]], c[4] as Hex); } p.ellipse(28, 28, 2, 2, c[0] as Hex, c[4] as Hex);
    // Đàn chim Lạc bay ngược chiều kim đồng hồ.
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, x = 28 + Math.cos(a) * 17.2, y = 28 + Math.sin(a) * 17.2, u = Math.sin(a), v = -Math.cos(a); p.line(x - u * 3, y - v * 3, x + u * 3.6, y + v * 3.6, c[4] as Hex, 0.8); p.line(x, y, x - u * 1.6 + Math.cos(a) * 2.4, y - v * 1.6 + Math.sin(a) * 2.4, c[4] as Hex, 0.8); p.line(x, y, x - u * 1.6 - Math.cos(a) * 2, y - v * 1.6 - Math.sin(a) * 2, c[4] as Hex, 0.8); }
    for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; p.line(28 + Math.cos(a) * 11.4, 28 + Math.sin(a) * 11.4, 28 + Math.cos(a) * 14, 28 + Math.sin(a) * 14, c[2] as Hex, 0.5); }
  }),
  gia_o: one(62, 42, (p) => {
    p.poly([[3, 40], [38, 40], [43, 31], [9, 31]], (_, y) => (y < 32.5 ? 0xd9ab78 : 0xb98a5c), INK); caption(p, 'CHÀO BẠN', 10, 32, 28, 7, 0xf3e0b0, 1);
    shadow(p, 53, 39, 8, 1.6);
    for (const [x, c, t] of [[48, 0x4077ab, -2], [52, 0xe0594a, 0], [56, 0xf2b63c, 1], [59, 0x6fb36a, 3]] as const) { p.line(x, 34, x + t, 14, dyeRamp(c)[2] as Hex, 2.6); p.line(x - 0.6, 32, x + t - 0.6, 16, dyeRamp(c)[0] as Hex, 0.6); p.line(x + t, 14, x + t, 9, 0x8a7f78, 0.8); p.path([[x + t, 9], [x + t + 1, 7], [x + t + 2.6, 7.6], [x + t + 2.6, 9.5]], 0x6b3f22, 1.2); }
    p.part(INK, (q) => q.poly([[45, 22], [61, 22], [60, 39], [46, 39]], (x, y) => ((x + y) % 5 < 1 || (x - y + 80) % 5 < 1 ? 0xe6ecef : 0xa9bcc8) as Hex)); p.part(INK, (q) => q.slab(44, 21, 18, 3, 1.5, 0xe6ecef));
  }),
  anh_truyen_thong: one(56, 52, (p) => {
    for (const [x, y, w, h, s] of [[1, 2, 26, 19, 1], [30, 0, 24, 17, 2], [3, 25, 19, 24, 3], [26, 21, 28, 20, 4]] as const) {
      frame(p, x, y, w, h, s % 2 ? R.woodDark : R.gold, 0xf3ead2); const sep: Ramp = [0xe9d8b4, 0xcdb288, 0xa3855c, 0x7a5f40];
      p.rect(x + 4, y + 4, w - 8, h - 8, (i, j) => ditherRamp([sep[0], sep[1]] as Hex[], (j - y) / h, i, j));
      if (s === 1 || s === 4) { p.box(x + 6, y + h - 12, w - 12, 7, sep[1] as Hex, sep[3] as Hex); p.poly([[x + 5, y + h - 12], [x + w / 2, y + h - 16], [x + w - 5, y + h - 12]], sep[2] as Hex, sep[3] as Hex); for (let i = 0; i < 4; i++) p.rect(x + 7 + i * 3.6, y + h - 10, 1.6, 3, sep[3] as Hex); }
      else for (let i = 0; i < 5; i++) { const u = x + 5.5 + i * ((w - 11) / 4.6), v = y + h - 9 - (i % 2) * 3; p.ellipse(u, v, 1.4, 1.4, sep[0] as Hex, sep[3] as Hex); p.rect(u - 1.4, v + 1.6, 3, 4, (i % 2 ? sep[3] : 0xf6ecd4) as Hex); }
    }
    p.rect(30, 46, 22, 4, R.gold[1] as Hex); lines(p, 32, 47, 17, 1, 1, R.gold[4] as Hex);
  }),
  // --- Thể thao, nhà xe, góc nghỉ ---
  khau_hieu_the_thao: one(122, 32, (p) => { for (const x of [4, 115]) post(p, x, 3, 28); p.part(INK, (q) => q.slab(7, 4, 108, 17, 3, (x, y) => { const v = Math.sin(x / 9 + y / 14); return v > 0.7 ? 0xf0705a : v < -0.7 ? 0xd24535 : 0xe2523f; }, undefined, 1, true)); caption(p, 'KHỎE ĐỂ HỌC TỐT', 12, 6, 98, 13, 0xf9e07a); }),
  luoi_chan_bong: one(146, 78, (p) => {
    for (let i = 0; i < 4; i++) post(p, 2 + i * 46.3, 2, 74, R.steelBlue);
    for (let k = -80; k < 146; k += 5) for (let i = 0; i < 68; i += 0.5) { const x = k + i, y = 5 + i; if (x > 4 && x < 141) { p.veil(x, y, 0x2f7a55, 0.5); p.veil(145 - x, y, 0x2f7a55, 0.5); } }
    p.rect(3, 4, 139, 1, R.steelBlue[1] as Hex); p.rect(3, 73, 139, 1, R.steelBlue[2] as Hex);
  }),
  bang_lat_so: one(40, 36, (p) => {
    shadow(p, 20, 33, 17, 2); F.table(p, 3, 33, 32, 14, 7, R.wood, 2);
    for (const [x, c, n] of [[6, 0x4077ab, '10'], [21, 0xe0483a, '8']] as const) { p.part(INK, (q) => q.poly([[x, 1], [x + 13, 1], [x + 14, 15], [x - 1, 15]], (_, y) => (y < 4 ? c : 0xfffdf4) as Hex)); caption(p, n, x + 1, 5, 11, 9, 0x2a211f); for (const u of [3, 7, 10]) p.rect(x + u, 0, 0.6, 2, R.metal[2] as Hex); }
  }),
  voi_uong: { w: 40, h: 52, frames: 4, fps: 6, draw: (p, f) => {
    shadow(p, 20, 49, 18, 2.4); p.box(4, 4, 32, 25, 0xeef7fa, INK); p.slab(5, 5, 30, 23, 1.6, F.brickwork(5, 15, 6, 6, 0xd9e9ee, (c, k) => ((c + k) % 2 ? 0xb9dff0 : 0xf6fbfc), 0), undefined, 1, true);
    p.box(5, 5, 30, 9, 0xffffff, INK_SOFT); caption(p, 'NƯỚC UỐNG', 6, 6, 28, 7, 0x305c89, 1);
    p.part(INK, (q) => q.slab(5, 33, 30, 16, 2.4, F.brickwork(5, 34, 7.5, 7, 0xc9dde4, (c) => (c % 2 ? 0xe2f0f5 : 0xf3f9fa), 0), undefined, 1, true)); p.part(INK, (q) => q.slab(1.5, 28, 37, 6.5, 3, (_, y) => (y < 29.6 ? 0xffffff : 0xd9e2e8), undefined, 1, true));
    for (const x of [12, 26]) { p.path([[x, 24], [x, 20], [x + 4, 20], [x + 4, 22]], R.metal[2] as Hex, 1.6); p.rect(x - 1, 17.6, 3, 1.6, x < 20 ? 0x4077ab : 0xe0483a); }
    p.line(16, 23, 16, 28, 0x9fd6ee, 1.2); p.speck(15 + (f % 3), 27, 0xffffff); p.speck(17 - (f % 2), 26, 0xe4f6fd);
  } },
  bien_khu_xe: one(300, 26, (p) => { for (const [i, c] of ([0x4077ab, 0x55904a, 0xdc4a3a] as Hex[]).entries()) { const x = [6, 58, 246][i] as number; p.rect(x + 8, 0, 0.6, 6, 0x6a5a50); p.rect(x + 38, 0, 0.6, 6, 0x6a5a50); p.part(INK, (q) => q.slab(x + 0.5, 6.5, 46, 16, 5, mixHex(c, 0xffffff, 0.15))); p.slab(x + 2, 8, 43, 13, 3.6, null, 0xffffff, 0.75); caption(p, `KHỐI ${10 + i}`, x + 4, 9, 39, 11, 0xffffff); } }),
  den_quan_nuoc: { w: 96, h: 86, frames: 2, fps: 0, draw: (p, f) => {
    for (const x of [3, 90]) post(p, x, 6, 78, R.wood);
    lights(p, 5, 9, 91, 9, 12, 9, f === 1); lights(p, 5, 20, 91, 16, 10, 8, f === 1);
    shadow(p, 48, 82, 34, 3); for (const x of [20, 72]) F.stool(p, x, 82, x < 40 ? R.red : R.blue);
    F.table(p, 32, 81, 30, 20, 8, R.plastic.map((c) => mixHex(c, 0x5fb0d8, 0.75)) as Ramp, 2);
    p.poly([[38, 50], [43, 50], [42, 58], [39, 58]], 0xc98f4a, INK_SOFT); p.poly([[54, 51], [59, 51], [58, 59], [55, 59]], 0xf4d06a, INK_SOFT); p.box(45, 54, 7, 3, 0xffffff, INK_SOFT); p.rect(46, 52.6, 5, 2, 0xe0a050);
  } },
};
export const sightArt = (id: SightId): SightArt => ART[id];
export const paintSight = (id: SightId, frame = 0): Px => { const { w, h, draw } = ART[id]; return object(w, h, (p) => draw(p, frame)); };

/** Quét vôi trắng một khoảng thân cây sát gốc: chỉ đổi màu những điểm ảnh vỏ cây. */
export function whitewash(px: Px, foot: number, tall: number): Px {
  for (let y = Math.round((foot - tall) * px.k); y < foot * px.k; y++) for (let x = 0; x < px.pw; x++) {
    const i = y * px.pw + x, v = px.data[i] ?? 0; if (!(v >>> 24)) continue;
    const r = v & 255, g = (v >> 8) & 255, b = (v >> 16) & 255; if (r <= g + 6 || g < b || r - b < 18) continue;
    const light = Math.min(1, 0.62 + ((r + g + b) / 765) * 0.62), at = (c: number) => Math.min(255, Math.round(c * light));
    px.data[i] = ((v >>> 24) << 24 | at(238) << 16 | at(246) << 8 | at(250)) >>> 0;
  }
  return px;
}

/** Lá theo mùa: xuân xanh non, thu đông ngả vàng cam; chỉ đổi những điểm ảnh lá xanh, giữ nguyên thân và hoa. */
export function seasonLeaves(px: Px, ramp: Ramp, amount: number): Px {
  for (let i = 0; i < px.data.length; i++) {
    const v = px.data[i] ?? 0; if (!(v >>> 24)) continue;
    const r = v & 255, g = (v >> 8) & 255, b = (v >> 16) & 255; if (g < r + 6 || g < b + 6) continue;
    const light = (r * 0.3 + g * 0.6 + b * 0.1) / 255, to = ramp[light > 0.56 ? 0 : light > 0.42 ? 1 : light > 0.3 ? 2 : 3] as Hex, c = mixHex((r << 16) | (g << 8) | b, to, amount);
    px.data[i] = (((v >>> 24) << 24) | ((c & 255) << 16) | (((c >> 8) & 255) << 8) | ((c >> 16) & 255)) >>> 0;
  }
  return px;
}
