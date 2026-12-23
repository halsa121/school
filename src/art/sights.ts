import type { SightId } from '../data/sights';
import * as F from './furniture';
import { caption } from './library/glyphs';
import { INK, INK_SOFT, R, down, dyeRamp, lights, object, shadow } from './library/kit';
import { ditherRamp, foliage, hash2, mixHex, smoothNoise, type Hex, type Px, type Pt, type Ramp } from './px';

/** Cảnh trí của trường. Mỗi món vẽ trong khung riêng, chân nằm sát mép dưới khung. */
export interface SightArt { w: number; h: number; frames: number; fps: number; draw: (p: Px, f: number) => void }
const one = (w: number, h: number, draw: (p: Px) => void): SightArt => ({ w, h, frames: 1, fps: 1, draw });
const flower = (p: Px, x: number, y: number, r: number, c: Hex, heart: Hex = 0xf9d34a) => { for (let i = 0; i < 5; i++) p.ellipse(x + Math.cos(i * 1.256 - 1.57) * r * 0.62, y + Math.sin(i * 1.256 - 1.57) * r * 0.62, r * 0.5, r * 0.5, c); p.ellipse(x, y, r * 0.32, r * 0.32, heart); };
const post = (p: Px, x: number, y: number, h: number, ramp: Ramp = R.metal, w = 3) => p.box(x, y, w, h, (i) => (i < x + 1 ? ramp[0] : ramp[2]) as Hex, INK_SOFT);
const slab = (p: Px, x: number, y: number, w: number, h: number, ramp: Ramp = R.stone) => p.box(x, y, w, h, (i, j) => ditherRamp([ramp[0], ramp[1], ramp[2]] as Hex[], (j - y) / h * 0.6 + smoothNoise(i / 5, j / 5, 3) * 0.4, i, j), INK);
const lines = (p: Px, x: number, y: number, w: number, n: number, step: number, c: Hex) => { for (let i = 0; i < n; i++) p.rect(x, y + i * step, w - ((i * 7) % 5), 1, c); };
const cycad = (p: Px, x: number, base: number) => {
  p.part(INK, (q) => { q.poly([[x - 11, base - 17], [x + 11, base - 17], [x + 8, base], [x - 8, base]], down(R.clay, base - 17, 17)); q.rect(x - 12, base - 19, 24, 4, R.clay[0] as Hex); });
  p.rect(x - 8, base - 10, 16, 1, R.clay[3] as Hex);
  p.part(INK, (q) => q.poly([[x - 4, base - 19], [x - 3, base - 31], [x + 3, base - 31], [x + 4, base - 19]], (i, j) => ((Math.floor(j) + Math.floor(i)) % 3 === 0 ? 0x6b4a34 : 0x9a7048)));
  for (let i = 0; i < 13; i++) {
    const a = Math.PI + (i / 12) * Math.PI, r = 17 - Math.abs(i - 6) * 0.4, tip: Pt = [x + Math.cos(a) * r * 1.05, base - 32 + Math.sin(a) * r * 0.95 + Math.abs(Math.cos(a)) * 8], mid: Pt = [x + Math.cos(a) * r * 0.55, base - 33 + Math.sin(a) * r * 0.75];
    p.path([[x, base - 31], mid, tip], (i % 2 ? R.leafCool[2] : R.leafCool[1]) as Hex, 1.6);
    for (let k = 2; k < 8; k++) { const t = k / 8, u = x + (tip[0] - x) * t, v = base - 31 + (tip[1] - base + 31) * t - Math.sin(t * 3.1) * 4; p.line(u - 1.6, v + 1.4, u + 1.6, v - 1.2, (k % 2 ? R.leafCool[3] : R.leafCool[1]) as Hex, 0.6); }
  }
};
const frame = (p: Px, x: number, y: number, w: number, h: number, ramp: Ramp, fill: Hex) => { p.tintRect(x + 1, y + 2, w + 1, h + 1, 0x2b2336, 0.16); p.box(x, y, w, h, ramp[1] as Hex, INK); p.box(x + 2, y + 2, w - 4, h - 4, fill, ramp[3] as Hex); p.rect(x + 1, y + 1, w - 2, 0.5, ramp[0] as Hex); };
const portrait = (p: Px, x: number, y: number, i: number) => { p.box(x, y, 9, 11, 0xd9ecf5, INK_SOFT); p.ellipse(x + 4.5, y + 4.6, 2, 2.2, 0xf3c9a0); p.poly([[x + 1, y + 10], [x + 2.5, y + 7.4], [x + 6.5, y + 7.4], [x + 8, y + 10]], 0xffffff); p.poly([[x + 2.2, y + 4], [x + 2.6, y + 2], [x + 6.4, y + 2], [x + 6.8, y + 4]], ([0x2a211f, 0x4a2f22, 0x1f2f3b] as Hex[])[i % 3] as Hex); };

const ART: Readonly<Record<SightId, SightArt>> = {
  // --- Cổng và mặt tiền ---
  bang_ron_mai: one(244, 44, (p) => {
    for (const x of [18, 76, 164, 222]) { post(p, x, 26, 17); p.line(x + 1, 42, x + 9, 30, R.metal[2] as Hex, 1); }
    p.box(2, 3, 240, 25, down(R.red, 3, 25), INK); p.rect(4, 5, 236, 1, 0xf9c846); p.rect(4, 25, 236, 1, 0xf9c846); p.rect(4, 5, 1, 21, 0xf9c846); p.rect(239, 5, 1, 21, 0xf9c846);
  }),
  bia_chuan: one(64, 54, (p) => {
    shadow(p, 32, 51, 30, 3); slab(p, 3, 43, 58, 9, R.stone);
    p.part(INK, (q) => q.poly([[7, 43], [6, 12], [12, 6], [32, 3], [52, 6], [58, 12], [57, 43]], (x, y) => (hash2(x * 2, y * 2, 4) > 0.86 ? 0x8f8a9a : hash2(x * 2, y * 2, 9) > 0.9 ? 0x3f3a4a : ditherRamp([0x6c6678, 0x5a5466, 0x4b4557], y / 46, x, y))));
    caption(p, 'TRƯỜNG ĐẠT', 9, 13, 46, 8, 0xf9d77a); caption(p, 'CHUẨN QUỐC GIA', 9, 23, 46, 8, 0xf9d77a); p.rect(21, 34, 22, 1, 0xd9b45a); p.rect(25, 37, 14, 1, 0xd9b45a);
  }),
  giay_vom: one(116, 104, (p) => {
    for (const x of [12, 100]) { post(p, x, 34, 68, R.steelBlue); post(p, x + 5, 38, 64, R.steelBlue, 2); }
    const arc: Pt[] = Array.from({ length: 21 }, (_, i) => { const a = Math.PI + (i / 20) * Math.PI; return [58 + Math.cos(a) * 45, 40 + Math.sin(a) * 27]; });
    p.path(arc, R.steelBlue[2] as Hex, 2.4);
    const blobs = arc.map(([x, y], i) => [x, y - 1 + (i % 2) * 2, 9 + (i % 3) * 1.5, 7 + (i % 2)] as const);
    foliage(p, [...blobs, [14, 48, 9, 10], [104, 50, 9, 12], [13, 66, 6, 8], [105, 72, 6, 9]], R.leafCool, 7, { line: 0x3f5f34, accent: [0xf6a3c4, 0xe8629c, 0xc83f80], accentRate: 0.42 });
    for (let i = 0; i < 46; i++) { const [x, y] = arc[i % arc.length] as Pt; flower(p, x + (hash2(i, 1) - 0.5) * 18, y + (hash2(i, 2) - 0.5) * 14, 2.2, ([0xf07ab0, 0xe04c8c, 0xf9b4d2, 0xd63a7c] as Hex[])[i % 4] as Hex, 0xfff3c0); }
    for (let i = 0; i < 9; i++) { const x = 10 + hash2(i, 5) * 96; p.speck(x, 98 + hash2(i, 6) * 5, 0xe8629c); p.speck(x + 1, 98 + hash2(i, 6) * 5, 0xf9b4d2); }
  }),
  cau_canh: one(384, 52, (p) => { for (const x of [28, 356]) { shadow(p, x, 49, 13, 2.5); cycad(p, x, 49); } }),
  bang_led: one(76, 58, (p) => {
    for (const x of [12, 61]) post(p, x, 26, 31, R.plastic);
    p.box(2, 4, 72, 24, R.plastic[2] as Hex, INK); p.rect(4, 6, 68, 20, (x, y) => ((Math.round(x * 2) + Math.round(y * 2)) % 2 ? 0x231c22 : 0x2f2229) as Hex); p.rect(3, 5, 70, 0.5, R.plastic[0] as Hex);
    p.box(30, 1, 16, 4, R.plastic[1] as Hex, INK);
  }),
  dong_ho_lon: { w: 60, h: 66, frames: 144, fps: 0, draw: (p, f) => {
    p.box(6, 58, 48, 7, down(R.wallCream, 58, 7), INK); p.box(10, 24, 40, 35, (x, y) => ditherRamp([R.wallYellow[0], R.wallYellow[1], R.wallYellow[2]] as Hex[], (y - 24) / 40, x, y), INK);
    p.part(INK, (q) => q.poly([[5, 25], [30, 6], [55, 25]], (x, y) => ((Math.floor(x / 5) + Math.floor(y / 4)) % 2 ? R.roofTile[1] : R.roofTile[2]) as Hex));
    p.ellipse(30, 41, 15.5, 15.5, R.woodDark[1] as Hex, INK); p.ellipse(30, 41, 13.2, 13.2, (x, y) => (x + y < 66 ? 0xffffff : 0xf4f1e6), INK_SOFT);
    for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; p.rect(30 + Math.sin(a) * 11 - 0.5, 41 - Math.cos(a) * 11 - 0.5, i % 3 ? 1 : 1.5, i % 3 ? 1 : 1.5, i % 3 ? 0x8a7f78 : 0x2a211f); }
    const m = (f % 12) * (Math.PI / 6), h = (f / 144) * Math.PI * 2;
    p.line(30, 41, 30 + Math.sin(h) * 6.5, 41 - Math.cos(h) * 6.5, 0x2a211f, 2); p.line(30, 41, 30 + Math.sin(m) * 10, 41 - Math.cos(m) * 10, 0x2a211f, 1); p.ellipse(30, 41, 1.4, 1.4, 0xbb342d);
  } },
  // --- Sân trường ---
  tuong_danh_nhan: one(46, 98, (p) => {
    shadow(p, 23, 95, 21, 3); slab(p, 2, 87, 42, 9, R.cement); slab(p, 6, 82, 34, 6, R.stone);
    slab(p, 6, 52, 34, 31, R.stone); p.box(8, 58, 30, 14, R.gold[1] as Hex, R.gold[4] as Hex); caption(p, 'CHU VĂN AN', 9, 60, 28, 7, 0x4a2f14, 1); p.rect(14, 69, 18, 1, R.gold[4] as Hex);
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
    p.part(INK, (q) => q.poly([[1, 13], [10, 2], [78, 2], [87, 13]], (x, y) => ((Math.floor(x / 5) + Math.floor(y / 3)) % 2 ? R.leafCool[1] : R.leafCool[2]) as Hex));
    for (const x of [6, 78]) post(p, x, 13, 43, R.wood, 4);
    p.box(10, 13, 68, 8, R.wood[1] as Hex, INK); caption(p, 'THƯ VIỆN XANH', 12, 14, 64, 6, 0xfff3cf);
    p.box(10, 21, 68, 32, R.wood[3] as Hex, INK);
    for (const y of [35, 50]) { for (let i = 0; i < 21; i++) { const h = 8 + hash2(i, y) * 4, x = 12 + i * 3.1; if (hash2(i, y, 3) > 0.12) p.box(x, y - h, 2.6, h, ([0xbb342d, 0x4077ab, 0xdca02d, 0x55904a, 0xfbfaf4, 0x9a80c4, 0xe58fb0] as Hex[])[Math.floor(hash2(i, y, 7) * 7)] as Hex, INK_SOFT); } p.rect(11, y, 66, 2, R.wood[0] as Hex); }
    F.plant(p, 84, 57, 0.55, R.brick, 4);
    p.ellipse(4, 56, 4, 2, 0xe58fb0, INK_SOFT);
  }),
  vuon_thuoc: one(92, 42, (p) => {
    shadow(p, 46, 39, 42, 3);
    p.part(INK, (q) => q.poly([[7, 20], [85, 20], [90, 37], [2, 37]], (x, y) => ditherRamp([0x9a6c48, 0x84583a, 0x6e472f], smoothNoise(x / 3, y / 2, 3), x, y)));
    for (let i = 0; i < 15; i++) { p.box(1 + i * 6.05, 32, 5.6, 8, (_, y) => (y < 34 ? 0xd6845a : i % 2 ? 0xb8623f : 0xc47049), INK); }
    // Ba luống: tía tô tím, sả lá dài, ngải cứu.
    for (let i = 0; i < 8; i++) for (const [x, y] of [[10 + (i % 4) * 6, 22 + Math.floor(i / 4) * 7]] as const) { p.ellipse(x, y, 3.4, 2.8, i % 2 ? 0x8a4a78 : 0x9f5a88, 0x5a2f50); p.ellipse(x + 1.5, y - 2, 2, 1.6, 0xb272a0); }
    for (let i = 0; i < 9; i++) { const x = 37 + i * 2.5; p.path([[x, 31], [x + (i - 4) * 0.7, 20], [x + (i - 4) * 1.8, 12 + Math.abs(i - 4)]], (i % 2 ? R.leaf[1] : R.leafCool[2]) as Hex, 1.2); }
    foliage(p, [[68, 27, 7, 5], [78, 26, 6, 5], [73, 31, 8, 4]], R.leafCool, 6, { line: 0x3f5f34 });
    for (const [x, t] of [[11, 'TÍA TÔ'], [42, 'SẢ'], [71, 'LÁ LỐT']] as const) { p.rect(x + 5, 8, 1, 11, R.wood[2] as Hex); p.box(x - 5, 1, 21, 8, 0xfff6e0, R.wood[3] as Hex); caption(p, t, x - 4, 2, 19, 6, 0x39703f, 1); }
  }),
  ho_ca: { w: 104, h: 62, frames: 6, fps: 5, draw: (p, f) => {
    shadow(p, 52, 57, 48, 4);
    p.part(INK, (q) => q.ellipse(52, 45, 49, 13, (x, y) => ((Math.floor(x / 6) + Math.floor(y / 4)) % 2 ? R.stone[1] : R.stone[2]) as Hex));
    p.ellipse(52, 43.5, 43, 9.6, (x, y) => ditherRamp([0x8fd6e6, 0x5fb4cf, 0x3f93b4], (y - 34) / 20 + smoothNoise(x / 7 + f * 0.3, y / 3, 5) * 0.35, x, y), INK_SOFT);
    // Hòn non bộ có thác nhỏ và chùa tí hon trên đỉnh.
    p.part(INK, (q) => q.poly([[30, 42], [33, 26], [39, 23], [42, 11], [48, 7], [53, 14], [57, 12], [62, 22], [68, 27], [72, 42]], (x, y) => ditherRamp([0xb9b4ae, 0x98928c, 0x77716c, 0x5a5550], smoothNoise(x / 4, y / 4, 8) * 0.8 + (x - 40) / 80, x, y)));
    foliage(p, [[38, 26, 5, 3], [62, 25, 5, 3], [49, 11, 4, 2.6], [67, 34, 4, 3]], R.leafCool, 9, { line: 0x3f5f34 });
    p.box(56, 6, 6, 5, 0xe8d9b4, INK_SOFT); p.poly([[53.5, 6.5], [59, 1.5], [64.5, 6.5]], R.roofTile[1] as Hex, INK_SOFT);
    for (let i = 0; i < 16; i++) { const y = 16 + ((i * 1.7 + f * 1.4) % 26); p.rect(50 + Math.sin(i) * 1.2, y, 1, 2, i % 3 ? 0xe8f8fd : 0xa8def0); } p.ellipse(51, 43, 5 + (f % 3), 1.4, 0xe8f8fd);
    for (const [i, c] of [0xf08a3c, 0xfbfaf4, 0xe0483a, 0xf6cf4b].entries()) { const a = f / 6 * 1.05 + i * 1.57, x = 52 + Math.cos(a) * (30 - (i % 2) * 5), y = 45.5 + Math.sin(a) * 5; if (y < 44 && x > 32 && x < 70) continue; const d = Math.sin(a) > 0 ? -1 : 1; p.ellipse(x, y, 3, 1.3, c as Hex, 0x3f7a94); p.poly([[x - d * 3, y], [x - d * 5, y - 1.3], [x - d * 5, y + 1.3]], c as Hex); p.dot(x + d * 1.6, y - 0.4, 0x2a211f); if (i === 1) p.rect(x - 1, y - 1, 1.5, 1, 0xe0483a); }
    p.ellipse(20, 46, 4, 1.6, R.leafCool[1] as Hex, 0x3f6b45); p.ellipse(84, 41, 4, 1.6, R.leafCool[0] as Hex, 0x3f6b45); flower(p, 84, 39.5, 2.6, 0xf6b3cf);
  } },
  gian_leo: one(108, 92, (p) => {
    shadow(p, 54, 88, 48, 3);
    for (const x of [8, 95]) { post(p, x, 22, 66, R.wood, 5); post(p, x + (x < 50 ? 8 : -8), 26, 54, R.woodDark, 3); }
    for (let i = 0; i < 8; i++) p.box(3 + i * 13.3, 16, 4, 9, R.wood[1] as Hex, INK_SOFT); p.box(1, 20, 106, 5, down(R.wood, 20, 5), INK);
    // Ghế dài dưới giàn.
    p.box(22, 72, 64, 4, R.woodPale[1] as Hex, INK); p.box(22, 62, 64, 4, R.woodPale[2] as Hex, INK); for (const x of [26, 79]) { p.box(x, 76, 3, 12, R.woodDark[1] as Hex, INK); p.rect(x, 66, 3, 6, R.woodDark[2] as Hex); }
    foliage(p, [[14, 16, 14, 9], [34, 12, 15, 9], [54, 14, 15, 9], [74, 11, 15, 9], [94, 16, 13, 9], [9, 34, 6, 11], [99, 36, 6, 13]], R.leafCool, 4, { line: 0x3f5f34 });
    for (let i = 0; i < 11; i++) { const x = 12 + i * 8.4, n = 8 + Math.floor(hash2(i, 2) * 9); for (let k = 0; k < n; k++) p.rect(x + Math.sin(k * 1.4 + i) * 1.6 - (1 - k / n), 20 + k, 3 - (k / n) * 2, 1, ([0xe6c6f2, 0xc79be0, 0xa878cc] as Hex[])[(k + i) % 3] as Hex); }
  }),
  bon_lop_xe: one(84, 24, (p) => {
    for (const [i, c] of ([0xe0594a, 0xf2b63c, 0x5f9ed0, 0x6fb36a] as Hex[]).entries()) {
      const x = 11 + i * 20.5, r = dyeRamp(c); shadow(p, x, 22, 10, 1.6);
      foliage(p, [[x, 8, 6.5, 4.5]], R.leaf, i + 2, { line: 0x3f5f34 }); for (let k = 0; k < 5; k++) flower(p, x - 5 + k * 2.6, 5.5 + (k % 2) * 3, 2.3, ([0xffffff, 0xf2a3bd, 0xf9cf4a, 0xe8629c] as Hex[])[(k + i) % 4] as Hex, i % 2 ? 0xf9d34a : 0xd8743a);
      p.part(INK, (q) => q.poly([[x - 9, 12], [x + 9, 12], [x + 10, 15], [x + 10, 19], [x + 8, 22], [x - 8, 22], [x - 10, 19], [x - 10, 15]], (u, v) => ((Math.floor(u) + 40) % 4 === 0 && v > 14 ? r[3] : v < 14 ? r[0] : v < 18 ? r[1] : r[2]) as Hex));
      p.ellipse(x, 17.4, 3, 2.4, 0xffffff); p.dot(x - 1, 17, 0x2a211f); p.dot(x + 1, 17, 0x2a211f); p.rect(x - 0.6, 18.4, 1.4, 0.5, 0xd8432f);
    }
  }),
  bien_co: one(76, 32, (p) => {
    p.ellipse(38, 26, 36, 5, (x, y) => ditherRamp([R.leaf[0], R.leaf[1], R.leaf[2]] as Hex[], 0.3 + smoothNoise(x / 4, y / 2, 5) * 0.6, x, y), 0x5a8a3c);
    for (let i = 0; i < 40; i++) { const x = 6 + hash2(i, 1) * 64, y = 23 + hash2(i, 2) * 6; p.line(x, y, x + (hash2(i, 3) - 0.5) * 2, y - 3, (i % 2 ? R.leaf[0] : R.leafCool[2]) as Hex, 0.6); }
    for (let i = 0; i < 6; i++) flower(p, 10 + i * 11.2, 24 + (i % 2) * 3, 1.7, i % 2 ? 0xffffff : 0xf9cf4a);
    p.rect(20, 12, 2, 14, R.wood[2] as Hex); p.rect(54, 12, 2, 14, R.wood[2] as Hex); p.part(INK, (q) => q.poly([[8, 3], [68, 3], [70, 9], [68, 15], [8, 15], [6, 9]], (_, y) => (y < 5 ? R.woodPale[0] : R.woodPale[1]) as Hex)); caption(p, 'ĐỪNG GIẪM LÊN EM', 9, 5, 58, 8, 0x39703f, 1);
  }),
  // Vôi quét thẳng lên hình cây; đây là xô vôi và chổi để lại dưới gốc.
  goc_quet_voi: one(26, 20, (p) => { shadow(p, 12, 18, 10, 1.6); p.part(INK, (q) => q.poly([[4, 7], [18, 7], [16, 18], [6, 18]], down(R.metal, 7, 11))); p.ellipse(11, 7, 7, 1.8, 0xffffff, INK_SOFT); p.rect(6, 8, 2, 6, 0xffffff); p.line(13, 6, 21, 0, R.wood[1] as Hex, 1.6); }),
  // --- Sảnh và hành lang ---
  bang_vang: one(88, 58, (p) => {
    frame(p, 1, 1, 86, 56, R.gold, 0x8f2a26); p.rect(5, 5, 78, 10, 0xb3352d); caption(p, 'BẢNG VÀNG DANH DỰ', 7, 6, 74, 8, 0xf9d77a);
    for (let i = 0; i < 12; i++) { const x = 8 + (i % 6) * 12.4, y = 18 + Math.floor(i / 6) * 18; portrait(p, x, y, i); p.rect(x, y + 12.5, 9, 1, 0xf9d77a); p.rect(x + 1.5, y + 14.5, 6, 0.6, 0xe0b45a); }
    for (let i = 0; i < 26; i++) p.tint(16 + i, 50 - i * 1.6, 0xffffff, 0.22), p.tint(17 + i, 50 - i * 1.6, 0xffffff, 0.22);
  }),
  so_do_truong: one(54, 50, (p) => {
    frame(p, 1, 1, 52, 48, R.wood, 0xf4f0dc); p.rect(4, 4, 46, 7, 0x4077ab); caption(p, 'SƠ ĐỒ TRƯỜNG', 5, 4.5, 44, 6, 0xffffff);
    p.rect(4, 12, 46, 33, 0xd9ecc4); p.box(7, 15, 20, 7, 0xf2c98a, INK_SOFT); p.box(7, 25, 20, 7, 0xf2c98a, INK_SOFT); p.box(30, 15, 17, 17, 0xf3e0b0, INK_SOFT); p.box(10, 36, 14, 6, 0x9fc6e4, INK_SOFT); p.box(31, 36, 8, 6, 0xf0a8a0, INK_SOFT); for (const x of [12, 17, 22]) { p.rect(x, 15, 0.5, 7, INK_SOFT); p.rect(x, 25, 0.5, 7, INK_SOFT); }
    for (const [x, y] of [[43, 39], [34, 20], [42, 26]] as const) p.ellipse(x, y, 2.2, 2.2, R.leaf[2] as Hex, 0x437c36);
    p.path([[38, 43], [28, 34], [28, 23]], 0xe0483a, 0.8); p.ellipse(28, 22, 1.6, 1.6, 0xe0483a, 0xffffff);
  }),
  tranh_tuong: one(344, 31, (p) => {
    p.box(0, 0, 344, 31, (x, y) => ditherRamp([0xbfe6f5, 0xd9f0ee, 0xf6e9b8, 0xb8dc88], y / 31 + Math.sin(x / 30) * 0.06, x, y), INK_SOFT);
    p.ellipse(316, 8, 6, 6, 0xf9cf4a); for (let i = 0; i < 8; i++) { const a = i * 0.785; p.line(316 + Math.cos(a) * 7.5, 8 + Math.sin(a) * 7.5, 316 + Math.cos(a) * 10, 8 + Math.sin(a) * 10, 0xf2a63c, 1); }
    for (let x = 1; x < 343; x++) { const y = 23 - Math.sin(x / 26) * 4 - Math.sin(x / 11) * 1.5; p.rect(x, y, 1, 30 - y, x % 9 < 5 ? 0x8fc463 : 0x7fb556); }
    for (const [x, c] of [[20, 0x669f40], [118, 0x55904a], [208, 0x669f40], [286, 0x55904a]] as const) { p.rect(x - 1, 16, 3, 10, 0x8a5a3a); p.ellipse(x, 12, 9, 8, c, 0x3f6b2e); p.ellipse(x - 3, 9, 3, 2.4, mixHex(c, 0xffffff, 0.3)); }
    // Các bạn nắm tay nhau chạy trên đồi, diều và cầu vồng phía sau.
    for (let k = 0; k < 5; k++) for (let i = 0; i <= 40; i++) { const a = Math.PI + (i / 40) * Math.PI, r = 24 - k * 1.6; p.rect(164 + Math.cos(a) * r * 1.5, 27 + Math.sin(a) * r, 1.6, 1.6, ([0xe0594a, 0xf2a63c, 0xf9d94a, 0x6fb36a, 0x5f9ed0] as Hex[])[k] as Hex); }
    for (let i = 0; i < 12; i++) { const x = 38 + i * 22.5 + (i % 3) * 3, y = 14 + (i % 2) * 1.6, c = ([0x4077ab, 0xe0594a, 0xf2b63c, 0x9a80c4] as Hex[])[i % 4] as Hex; p.ellipse(x, y - 1, 2.8, 2.8, 0xf6c9a2, 0x6b3f2a); p.poly([[x - 3, y - 2], [x - 2, y - 4.6], [x + 2, y - 4.6], [x + 3, y - 2]], ([0x2a211f, 0x5a3422] as Hex[])[i % 2] as Hex); p.box(x - 2.5, y + 2, 5, 6, c, INK_SOFT); p.line(x - 3, y + 3, x - 7, y + 1, 0xf6c9a2, 1); p.line(x + 3, y + 3, x + 7, y + 1, 0xf6c9a2, 1); p.rect(x - 2, y + 8, 1.5, 4, 0x2e4a72); p.rect(x + 1, y + 8, 1.5, 4, 0x2e4a72); }
    for (const [x, c] of [[76, 0xe0483a], [252, 0x9a80c4]] as const) { p.poly([[x, 2], [x + 5, 6], [x, 11], [x - 5, 6]], c, INK_SOFT); p.path([[x, 11], [x + 3, 14], [x + 1, 18]], 0xffffff, 0.6); }
  }),
  gio_hoa: one(24, 30, (p) => {
    p.path([[5, 13], [12, 1], [19, 13]], 0x6a5a50, 0.8); p.path([[12, 1], [12, 12]], 0x6a5a50, 0.8);
    p.part(INK, (q) => q.poly([[4, 13], [20, 13], [17, 21], [7, 21]], (x, y) => ((Math.floor(x) + Math.floor(y)) % 3 === 0 ? 0x8a5a32 : 0xb98249)));
    foliage(p, [[12, 12, 9, 4], [5, 18, 3, 6], [19, 18, 3, 6]], R.leafCool, 5, { line: 0x3f5f34 });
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
    p.poly([[3, 40], [38, 40], [43, 31], [9, 31]], (x, y) => ((Math.floor(x) + Math.floor(y)) % 3 ? 0x8f6a45 : 0x7a5838), INK); caption(p, 'CHÀO BẠN', 10, 32, 28, 7, 0xf3e0b0, 1);
    shadow(p, 53, 39, 8, 1.6);
    for (const [x, c, t] of [[48, 0x4077ab, -2], [52, 0xe0594a, 0], [56, 0xf2b63c, 1], [59, 0x6fb36a, 3]] as const) { p.line(x, 34, x + t, 14, dyeRamp(c)[2] as Hex, 2.6); p.line(x - 0.6, 32, x + t - 0.6, 16, dyeRamp(c)[0] as Hex, 0.6); p.line(x + t, 14, x + t, 9, 0x8a7f78, 0.8); p.path([[x + t, 9], [x + t + 1, 7], [x + t + 2.6, 7.6], [x + t + 2.6, 9.5]], 0x6b3f22, 1.2); }
    p.part(INK, (q) => q.poly([[45, 22], [61, 22], [60, 39], [46, 39]], (x, y) => ((Math.floor(x) + Math.floor(y)) % 4 === 0 || (Math.floor(x) - Math.floor(y) + 80) % 4 === 0 ? R.metal[1] : R.metal[3]) as Hex)); p.rect(45, 22, 16, 1.6, R.metal[0] as Hex);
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
  khau_hieu_the_thao: one(122, 32, (p) => { for (const x of [4, 115]) post(p, x, 3, 28); p.box(7, 4, 108, 17, (x, y) => ditherRamp([R.red[1], R.red[2]] as Hex[], (y - 4) / 17 + Math.sin(x / 9) * 0.25, x, y), INK); caption(p, 'KHỎE ĐỂ HỌC TỐT', 12, 6, 98, 13, 0xf9e07a); }),
  luoi_chan_bong: one(262, 78, (p) => {
    for (let i = 0; i < 5; i++) post(p, 2 + i * 63.7, 2, 74, R.steelBlue);
    for (let k = -80; k < 262; k += 5) for (let i = 0; i < 68; i += 0.5) { const x = k + i, y = 5 + i; if (x > 4 && x < 257) { p.veil(x, y, 0x2f7a55, 0.5); p.veil(261 - x, y, 0x2f7a55, 0.5); } }
    p.rect(3, 4, 255, 1, R.steelBlue[1] as Hex); p.rect(3, 73, 255, 1, R.steelBlue[2] as Hex);
  }),
  bang_lat_so: one(40, 36, (p) => {
    shadow(p, 20, 33, 17, 2); F.table(p, 3, 33, 32, 14, 7, R.wood, 2);
    for (const [x, c, n] of [[6, 0x4077ab, '10'], [21, 0xe0483a, '8']] as const) { p.part(INK, (q) => q.poly([[x, 1], [x + 13, 1], [x + 14, 15], [x - 1, 15]], (_, y) => (y < 4 ? c : 0xfffdf4) as Hex)); caption(p, n, x + 1, 5, 11, 9, 0x2a211f); for (const u of [3, 7, 10]) p.rect(x + u, 0, 0.6, 2, R.metal[2] as Hex); }
  }),
  voi_uong: { w: 40, h: 52, frames: 4, fps: 6, draw: (p, f) => {
    shadow(p, 20, 49, 18, 2.4); p.box(4, 4, 32, 25, (x, y) => ((Math.floor(x) - 4) % 6 === 0 || (Math.floor(y) - 4) % 6 === 0 ? 0xc6dde6 : (Math.floor((x - 4) / 6) + Math.floor((y - 4) / 6)) % 3 === 0 ? 0x8fc4de : 0xeef7fa) as Hex, INK);
    p.box(5, 5, 30, 9, 0xffffff, INK_SOFT); caption(p, 'NƯỚC UỐNG', 6, 6, 28, 7, 0x305c89, 1);
    p.box(2, 28, 36, 6, down(R.metal, 28, 6), INK); p.box(5, 34, 30, 15, (x, y) => ((Math.floor(x) - 5) % 6 === 0 || (Math.floor(y) - 34) % 6 === 0 ? 0xc6dde6 : 0xe2eff4) as Hex, INK);
    for (const x of [12, 26]) { p.path([[x, 24], [x, 20], [x + 4, 20], [x + 4, 22]], R.metal[2] as Hex, 1.6); p.rect(x - 1, 17.6, 3, 1.6, x < 20 ? 0x4077ab : 0xe0483a); }
    p.line(16, 23, 16, 28, 0x9fd6ee, 1.2); p.speck(15 + (f % 3), 27, 0xffffff); p.speck(17 - (f % 2), 26, 0xe4f6fd);
  } },
  bien_khu_xe: one(300, 26, (p) => { for (const [i, c] of ([0x4077ab, 0x55904a, 0xdc4a3a] as Hex[]).entries()) { const x = [6, 58, 246][i] as number; p.rect(x + 8, 0, 0.6, 6, 0x6a5a50); p.rect(x + 38, 0, 0.6, 6, 0x6a5a50); p.box(x, 6, 47, 17, c, INK); p.box(x + 1.5, 7.5, 44, 14, c, 0xffffff); caption(p, `KHỐI ${10 + i}`, x + 4, 9, 39, 11, 0xffffff); } }),
  den_quan_nuoc: { w: 96, h: 86, frames: 2, fps: 0, draw: (p, f) => {
    for (const x of [3, 90]) post(p, x, 6, 78, R.woodDark);
    lights(p, 5, 9, 91, 9, 12, 9, f === 1); lights(p, 5, 20, 91, 16, 10, 8, f === 1);
    shadow(p, 48, 82, 34, 3); for (const x of [20, 72]) F.stool(p, x, 82, x < 40 ? R.red : R.blue);
    F.table(p, 32, 81, 30, 20, 8, R.plastic.map((c) => mixHex(c, 0x5fb0d8, 0.75)) as Ramp, 2);
    p.poly([[38, 50], [43, 50], [42, 58], [39, 58]], 0xc98f4a, INK_SOFT); p.poly([[54, 51], [59, 51], [58, 59], [55, 59]], 0xf4d06a, INK_SOFT); p.box(45, 54, 7, 3, 0xffffff, INK_SOFT); p.rect(46, 52.6, 5, 2, 0xe0a050);
  } },
};
export const sightArt = (id: SightId): SightArt => ART[id];
export const paintSight = (id: SightId, frame = 0): Px => { const { w, h, draw } = ART[id]; return object(w, h, (p) => draw(p, frame), { line: 0.6 }); };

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
