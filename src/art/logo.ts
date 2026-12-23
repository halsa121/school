import type { LogoId } from '../data/logos';
import { Px, mixHex, type Hex, type Pt } from './px';

/** Huy hiệu vẽ trên ô 32×32: đặt nguyên cỡ lên cổng, phóng nguyên số trên giao diện. */
export const LOGO_SIZE = 32;
const GOLD: Hex = 0xf6c94c, GOLD_LIGHT: Hex = 0xffe79a, GOLD_DARK: Hex = 0xb87a22, CREAM: Hex = 0xfff6df, LINE: Hex = 0x4a3038;

type Shape = 'tron' | 'khien' | 'luc_giac';
const FIELD: Record<LogoId, { shape: Shape; color: Hex }> = {
  mat_troi: { shape: 'tron', color: 0x2f6fae }, ngon_duoc: { shape: 'khien', color: 0xb8403a }, ngoi_but: { shape: 'khien', color: 0x2f4f86 },
  hoa_sen: { shape: 'tron', color: 0x2b7f79 }, hoa_phuong: { shape: 'khien', color: 0xf3dfae }, bo_cau: { shape: 'tron', color: 0x4b93cf },
  mu_tot_nghiep: { shape: 'khien', color: 0x2f7a55 }, sao_lua: { shape: 'tron', color: 0xc23a32 }, trong_dong: { shape: 'tron', color: 0x8a5a2c },
  khue_van_cac: { shape: 'khien', color: 0x7c2f40 }, mam_cay: { shape: 'tron', color: 0xe9f0cf }, nguyen_tu: { shape: 'luc_giac', color: 0x5b4a94 },
  trong_truong: { shape: 'tron', color: 0x2f6a54 }, chim_lac: { shape: 'khien', color: 0x9c3b2e }, dia_cau: { shape: 'luc_giac', color: 0x274c7a }, thuyen_buom: { shape: 'tron', color: 0x7fc3e0 },
  nui_song: { shape: 'khien', color: 0xf0c987 }, con_cu: { shape: 'luc_giac', color: 0x3c5a78 }, hoa_dao: { shape: 'tron', color: 0x3f6f64 }, hoa_mai: { shape: 'khien', color: 0x9e2f3a },
  tre_xanh: { shape: 'tron', color: 0xf2ecd2 }, la_ban: { shape: 'tron', color: 0x24445e }, but_long: { shape: 'luc_giac', color: 0x6d2f4c }, goc_bang: { shape: 'khien', color: 0xbfe0ea },
};

const SHAPES: Record<Exclude<Shape, 'tron'>, readonly Pt[]> = {
  khien: [[2, 3], [16, 1], [31, 3], [31, 18], [26, 26], [16.5, 32], [7, 26], [2, 18]],
  luc_giac: [[16.5, 0], [31, 8], [31, 25], [16.5, 32], [2, 25], [2, 8]],
};

function star(px: Px, cx: number, cy: number, r: number, c: Hex): void {
  px.poly(Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.42 : r; return [cx + 0.5 + Math.cos(a) * q, cy + 0.5 + Math.sin(a) * q] as Pt; }), c);
}
function book(px: Px, y: number): void {
  px.poly([[7, y], [15, y + 2], [15, y + 7], [7, y + 5]], CREAM); px.poly([[25, y], [17, y + 2], [17, y + 7], [25, y + 5]], 0xf3dfb8);
  px.rect(15, y + 2, 2, 6, GOLD_DARK); px.path([[7, y + 6], [15, y + 8], [17, y + 8], [24, y + 6]], GOLD_DARK);
  px.path([[9, y + 2], [13, y + 3]], 0xb9a98c); px.path([[19, y + 3], [23, y + 2]], 0xb9a98c); px.path([[9, y + 4], [13, y + 5]], 0xb9a98c); px.path([[19, y + 5], [23, y + 4]], 0xb9a98c);
}

/** Bông hoa năm cánh tròn, dùng cho hoa đào và hoa mai. */
function bloom(px: Px, cx: number, cy: number, size: number, petal: Hex, light: Hex, heart: Hex): void {
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * Math.PI * 2) / 5, x = cx + Math.cos(a) * 4.8 * size, y = cy + Math.sin(a) * 4.8 * size; px.ellipse(x, y, 3.6 * size, 3.6 * size, (u, v) => (u + v < x + y ? light : petal), size === 1 ? mixHex(petal, 0x7a2a3a, 0.35) : undefined); }
  px.ellipse(cx, cy, 1.8 * size, 1.8 * size, heart);
  if (size === 1) for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + 0.63 + (i * Math.PI * 2) / 5; px.dot(cx + Math.cos(a) * 3, cy + Math.sin(a) * 3, heart); }
}

const MOTIF: Record<LogoId, (px: Px) => void> = {
  mat_troi(px) {
    for (let i = 0; i <= 8; i++) { const a = Math.PI + (i * Math.PI) / 8; px.line(16 + Math.cos(a) * 8, 17 + Math.sin(a) * 8, 16 + Math.cos(a) * 11, 17 + Math.sin(a) * 11, i % 2 ? GOLD : GOLD_LIGHT); }
    px.ellipse(16, 17, 6, 6, (x, y) => (y > 17 ? null : x + y < 30 ? GOLD_LIGHT : GOLD));
    book(px, 18);
  },
  ngon_duoc(px) {
    px.poly([[16, 4], [20, 10], [20, 14], [17, 16], [14, 16], [11, 13], [12, 9], [14, 10]], 0xf08a34); px.poly([[16, 8], [18, 12], [17, 15], [14, 15], [13, 12]], GOLD_LIGHT);
    px.rect(11, 16, 10, 2, GOLD); px.rect(11, 18, 10, 1, GOLD_DARK); px.poly([[13, 19], [19, 19], [17, 27], [15, 27]], GOLD); px.path([[17, 19], [16, 26]], GOLD_DARK);
    for (const s of [-1, 1]) px.path([[16 + s * 5, 23], [16 + s * 8, 20], [16 + s * 9, 16]], CREAM);
  },
  ngoi_but(px) {
    px.poly([[16, 27], [10, 16], [13, 7], [20, 7], [23, 16]], CREAM); px.poly([[17, 26], [17, 7], [20, 7], [23, 16]], 0xe7d3a6);
    px.rect(12, 5, 9, 3, GOLD); px.rect(12, 7, 9, 1, GOLD_DARK); px.path([[16, 16], [16, 26]], LINE); px.ellipse(16, 14.5, 1.4, 1.4, LINE);
    star(px, 7, 9, 2.4, GOLD); star(px, 25, 9, 2.4, GOLD);
  },
  hoa_sen(px) {
    const petal = (a: number, len: number, w: number, c: Hex) => { const [dx, dy] = [Math.cos(a), Math.sin(a)]; px.poly([[16, 21], [16 + dx * len * 0.55 - dy * w, 21 + dy * len * 0.55 + dx * w], [16 + dx * len, 21 + dy * len], [16 + dx * len * 0.55 + dy * w, 21 + dy * len * 0.55 - dx * w]], c, 0xa94a6b); };
    for (const s of [-1, 1]) petal(-Math.PI / 2 + s * 1.25, 11, 2.8, 0xe88fae);
    for (const s of [-1, 1]) petal(-Math.PI / 2 + s * 0.68, 13, 3.2, 0xf5b3c8);
    petal(-Math.PI / 2, 15, 3.8, 0xffdbe5); px.path([[16, 10], [16, 18]], 0xf5b3c8);
    px.ellipse(16, 23.6, 9, 2, 0x8fcf8a, 0x3f7f57); px.path([[10, 27], [14, 26], [18, 27], [22, 26]], 0xa9e0da);
  },
  hoa_phuong(px) {
    px.path([[16, 17], [18, 23], [16, 27]], 0x4f8a45, 2); for (let i = 0; i < 3; i++) { px.dot(20 + i, 25 - i, 0x6aa95a); px.dot(13 - i, 26 - i, 0x6aa95a); }
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * Math.PI * 2) / 5; px.ellipse(16 + Math.cos(a) * 5.6, 14 + Math.sin(a) * 5.6, 3.4, 3.4, (x, y) => (i === 0 ? ((x + y) % 2 ? 0xffe0a3 : 0xee5a3f) : x + y < 28 ? 0xf0603f : 0xd8402f), 0x9c2a26); }
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + 0.6 + (i * Math.PI * 2) / 5; px.line(16, 14, 16 + Math.cos(a) * 6, 14 + Math.sin(a) * 6, GOLD_LIGHT); }
    px.ellipse(16, 14, 1.6, 1.6, GOLD);
  },
  bo_cau(px) {
    px.poly([[6, 17], [11, 15], [9, 7], [16, 13], [20, 5], [22, 14], [25, 13], [27, 15], [24, 17], [20, 23], [13, 23], [10, 20]], CREAM);
    px.poly([[13, 23], [20, 23], [23, 18], [15, 20]], 0xd6e3ef); px.path([[10, 9], [14, 15]], 0xc2d4e4); px.path([[20, 7], [20, 14]], 0xc2d4e4);
    px.dot(24, 15, LINE); px.rect(27, 15, 2, 1, GOLD); px.path([[23, 20], [26, 23], [25, 26]], 0x5a9a4e); for (const [x, y] of [[26, 21], [27, 24], [23, 25]] as const) px.ellipse(x, y, 1, 0.8, 0x7cc06a);
  },
  mu_tot_nghiep(px) {
    px.poly([[16, 7], [27, 12], [16, 17], [5, 12]], 0x34323f, 0x1f1d28); px.path([[7, 12], [16, 8], [25, 12]], 0x5d5a6c);
    px.poly([[9, 15], [16, 18], [23, 15], [23, 20], [16, 22], [9, 20]], 0x2a2834); px.path([[16, 12], [25, 14], [25, 20]], GOLD); px.rect(24, 20, 3, 4, GOLD); px.rect(24, 23, 3, 1, GOLD_DARK);
    px.path([[9, 24], [13, 26], [16, 26], [19, 26], [23, 24]], GOLD_LIGHT);
  },
  sao_lua(px) {
    star(px, 16, 13, 8, GOLD); star(px, 16, 13, 4, GOLD_LIGHT);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = Math.PI / 2 + s * (0.3 + i * 0.33); const x = 16 + Math.cos(a) * 11, y = 15 + Math.sin(a) * 11; px.ellipse(x, y, 1.4, 1, i % 2 ? GOLD_LIGHT : GOLD); }
    px.rect(14, 26, 5, 2, CREAM);
  },
  trong_dong(px) {
    for (const [r, c] of [[12, 0xe2b368], [10, 0x9c6a34], [9, 0xd7a355], [6.6, 0x8a5a2c]] as const) px.ellipse(16, 16, r, r, c);
    for (let i = 0; i < 24; i++) { const a = (i * Math.PI) / 12; px.dot(16 + Math.cos(a) * 11, 16 + Math.sin(a) * 11, 0x7a4c22); }
    for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; const [x, y] = [16 + Math.cos(a) * 7.8, 16 + Math.sin(a) * 7.8]; px.line(x - Math.sin(a) * 1.6, y + Math.cos(a) * 1.6, x + Math.sin(a) * 1.4 + Math.cos(a), y - Math.cos(a) * 1.4 + Math.sin(a), 0x6b431d); }
    px.poly(Array.from({ length: 24 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 12, q = i % 2 ? 2.4 : 6.2; return [16.5 + Math.cos(a) * q, 16.5 + Math.sin(a) * q] as Pt; }), GOLD_LIGHT);
    px.ellipse(16, 16, 1.4, 1.4, 0xb8772c);
  },
  khue_van_cac(px) {
    px.poly([[16, 4], [21, 8], [25, 9], [23, 11], [9, 11], [7, 9], [11, 8]], GOLD); px.path([[9, 11], [23, 11]], GOLD_DARK); px.rect(15, 3, 2, 2, GOLD_LIGHT);
    px.rect(10, 12, 12, 7, 0xc9553f); px.ellipse(16, 15, 2.6, 2.6, GOLD_LIGHT, GOLD_DARK); px.rect(16, 13, 1, 5, GOLD_DARK); px.rect(14, 15, 5, 1, GOLD_DARK);
    px.rect(8, 19, 16, 2, GOLD); for (const x of [9, 21]) { px.rect(x, 21, 3, 6, CREAM); px.rect(x + 2, 21, 1, 6, 0xd9c08e); } px.rect(8, 26, 16, 1, GOLD_DARK);
  },
  mam_cay(px) {
    px.path([[16, 25], [16, 13]], 0x4d8240, 2);
    px.poly([[16, 16], [9, 15], [6, 10], [12, 9], [16, 13]], 0x6cb04f, 0x3b7038); px.poly([[17, 14], [18, 9], [25, 7], [24, 13], [20, 15]], 0x8fcb5e, 0x3b7038);
    px.path([[8, 11], [14, 14]], 0xb8e08a); px.path([[23, 9], [18, 13]], 0xcdeb9e);
    px.ellipse(16, 25.5, 7, 2.2, 0x9a6640, 0x6b432b); px.path([[12, 25], [15, 24]], 0xc08a5a);
  },
  nguyen_tu(px) {
    for (let k = 0; k < 3; k++) { const tilt = (k * Math.PI) / 3; for (let i = 0; i < 60; i++) { const a = (i * Math.PI) / 30, u = Math.cos(a) * 11, v = Math.sin(a) * 4; px.dot(16 + u * Math.cos(tilt) - v * Math.sin(tilt), 16 + u * Math.sin(tilt) + v * Math.cos(tilt), [0x9fd8ee, 0xf3a9c0, GOLD_LIGHT][k] as Hex); } }
    px.ellipse(16, 16, 2.4, 2.4, GOLD, GOLD_DARK); for (const [x, y, c] of [[26, 16, 0x9fd8ee], [21, 25, 0xf3a9c0], [21, 7, GOLD_LIGHT]] as const) px.ellipse(x, y, 1.2, 1.2, c);
  },
  trong_truong(px) {
    // Trống cái nhìn nghiêng: tang gỗ đỏ, mặt da, hai dùi bắt chéo phía sau.
    for (const k of [-1, 1]) { px.line(16 + k, 12, 16 + k * 6, 6, 0xe9c98f); px.line(17 + k, 12, 17 + k * 6, 6, 0xb98a4e); px.ellipse(16.5 + k * 6, 6, 1.4, 1.4, 0xf0705c); }
    px.poly([[8, 14], [25, 14], [26, 19], [24, 24], [9, 24], [7, 19]], (x) => (x < 9 ? 0x8a2a28 : x < 13 ? 0xc8463f : x < 17 ? 0xe06a55 : x < 22 ? 0xc8463f : 0x9a3230));
    px.ellipse(16.5, 13.5, 8.8, 2.8, (x, y) => (x + y < 28 ? 0xfdf1d4 : 0xeed9ac), 0x7a4a26); px.ellipse(16.5, 13.4, 3, 1, 0xc8463f);
    for (let x = 7; x <= 25; x += 3) px.dot(x, 17 + (Math.abs(x - 16) < 6 ? 1 : 0), GOLD_LIGHT);
    px.path([[9, 24], [24, 24]], GOLD); px.path([[11, 26], [14, 25], [19, 25], [22, 26]], GOLD_DARK);
  },
  chim_lac(px) {
    // Chim Lạc bay nghiêng: mỏ dài, mào vút sau gáy, hai cánh xòe, đuôi rẽ quạt.
    px.poly([[4, 15], [9, 13], [13, 15], [12, 17], [9, 16]], GOLD_LIGHT); px.dot(10, 14, LINE); px.path([[11, 13], [14, 11], [17, 11]], GOLD);
    px.poly([[12, 15], [18, 15], [22, 18], [18, 20], [13, 18]], GOLD_LIGHT);
    px.poly([[14, 15], [15, 7], [18, 5], [18, 9], [21, 7], [20, 11], [23, 11], [19, 16]], GOLD); px.path([[15, 14], [17, 7]], GOLD_DARK); px.path([[17, 15], [20, 9]], GOLD_DARK);
    px.poly([[14, 18], [18, 19], [18, 23], [15, 27], [15, 23], [13, 24]], GOLD); px.path([[16, 20], [16, 24]], GOLD_DARK);
    px.path([[21, 18], [26, 17]], GOLD_LIGHT); px.path([[21, 19], [26, 20]], GOLD); px.path([[20, 20], [24, 23]], GOLD_LIGHT);
  },
  dia_cau(px) {
    px.ellipse(16, 13, 8, 8, (x, y) => (x + y < 25 ? 0x9fdcf2 : x + y > 34 ? 0x3f86b8 : 0x62b2d9), 0x1c3a58);
    px.poly([[10, 8], [14, 6], [16, 9], [14, 12], [15, 15], [12, 17], [10, 13]], 0x7cc06a); px.poly([[18, 11], [22, 9], [23, 14], [20, 18], [18, 15]], 0x5aa552); px.rect(16, 19, 3, 1, 0x5aa552);
    px.path([[9, 5], [6, 10], [7, 17], [12, 22], [19, 23]], GOLD, 2); px.rect(15, 22, 3, 4, GOLD); px.rect(17, 22, 1, 4, GOLD_DARK); px.poly([[10, 28], [12, 26], [21, 26], [23, 28]], GOLD); px.rect(10, 28, 13, 1, GOLD_DARK);
  },
  thuyen_buom(px) {
    px.ellipse(23, 9, 3, 3, GOLD_LIGHT, GOLD); px.rect(15, 5, 1, 17, 0x6b432b);
    px.poly([[14, 6], [14, 19], [6, 19]], CREAM); px.poly([[17, 8], [25, 19], [17, 19]], 0xe06a55); px.path([[17, 13], [21, 13]], 0xf6b7a4); px.path([[11, 13], [14, 13]], 0xd9c9a4);
    px.poly([[5, 21], [27, 21], [23, 25], [9, 25]], 0x9a6640, 0x5c3a26); px.path([[7, 22], [25, 22]], 0xd2a071);
    px.path([[3, 26], [7, 25], [11, 27], [15, 26], [19, 27], [23, 26], [28, 26]], 0xf4fbff); px.path([[7, 29], [12, 28], [17, 29], [22, 28], [25, 29]], 0x2f7fae);
  },
  nui_song(px) {
    px.ellipse(22, 9, 3.4, 3.4, 0xe0533c); px.poly([[3, 19], [11, 7], [17, 16], [21, 11], [30, 20]], 0x3f7d6a); px.poly([[11, 7], [14, 11], [12, 12], [11, 11], [9, 12], [8, 11]], CREAM); px.poly([[17, 16], [21, 11], [30, 20], [19, 20]], 0x5b9c7c);
    px.poly([[3, 19], [30, 19], [27, 25], [16, 31], [6, 25]], 0x4b93cf); px.path([[7, 22], [12, 21], [17, 23], [23, 21], [27, 22]], 0xd4eefb); px.path([[10, 26], [15, 25], [20, 27]], 0xd4eefb);
  },
  con_cu(px) {
    px.poly([[8, 6], [12, 8], [20, 8], [24, 6], [25, 14], [23, 22], [16, 25], [9, 22], [7, 14]], (x, y) => (x + y < 25 ? 0xb98558 : x > 21 ? 0x7d5232 : 0x9a6640), 0x4d3020);
    px.ellipse(12.4, 12.5, 3.4, 3.4, CREAM, 0xe3b04b); px.ellipse(20, 12.5, 3.4, 3.4, CREAM, 0xe3b04b); px.ellipse(13, 12.6, 1.4, 1.4, 0x231c28); px.ellipse(19.4, 12.6, 1.4, 1.4, 0x231c28); px.dot(13, 12, 0xffffff); px.dot(19, 12, 0xffffff);
    px.poly([[15, 14], [18, 14], [16, 17]], GOLD); for (const [x, y] of [[13, 18], [16, 19], [19, 18]] as const) px.rect(x, y, 2, 1, 0xd9b184);
    book(px, 20);
  },
  hoa_dao(px) { px.path([[6, 27], [12, 22], [14, 17]], 0x6b432b, 2); px.path([[12, 22], [22, 25], [26, 23]], 0x6b432b); bloom(px, 17, 12, 1, 0xf7a9bf, 0xffd3de, 0xd9577f); bloom(px, 24, 21, 0.55, 0xf7a9bf, 0xffd3de, 0xd9577f); px.ellipse(8, 21, 1.6, 1.6, 0xf07f9f); px.poly([[9, 26], [14, 26], [12, 28]], 0x7cc06a); },
  hoa_mai(px) { px.path([[7, 26], [13, 23], [15, 17]], 0x5c3a26, 2); px.path([[13, 23], [23, 26]], 0x5c3a26); bloom(px, 17, 12, 1, 0xf6c94c, 0xffe99c, 0xc77a24); bloom(px, 23, 21, 0.55, 0xf6c94c, 0xffe99c, 0xc77a24); px.ellipse(9, 20, 1.6, 1.6, 0x9ecb5e); px.poly([[16, 26], [20, 28], [15, 29]], 0x7cc06a); },
  tre_xanh(px) {
    for (const [x, top, w, c] of [[9, 9, 2, 0x5f9f49], [14, 4, 3, 0x7dbb55], [20, 7, 2, 0x4f8f42]] as const) { px.rect(x, top, w, 24 - top + 2, c); px.rect(x + w - 1, top, 1, 24 - top + 2, 0x3b7038); for (let y = top + 4; y < 26; y += 5) { px.rect(x - 1, y, w + 2, 1, 0xd9ecaa); px.rect(x - 1, y + 1, w + 2, 1, 0x3b7038); } }
    for (const [x, y, k] of [[17, 8, 1], [22, 12, 1], [8, 12, -1], [13, 15, -1], [22, 18, 1]] as const) px.poly([[x, y], [x + k * 4, y - 2], [x + k * 7, y + 1], [x + k * 3, y + 1]], 0x8fcb5e, 0x3b7038);
    px.path([[7, 27], [12, 26], [17, 27], [24, 26]], 0x8a6346);
  },
  la_ban(px) {
    px.ellipse(16, 16, 10.6, 10.6, CREAM, GOLD); px.ellipse(16, 16, 8, 8, 0xf3e3bb); for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; px.dot(16 + Math.cos(a) * 9.4, 16 + Math.sin(a) * 9.4, i % 3 ? 0xb9a98c : LINE); }
    px.poly([[22, 7], [18, 18], [14, 14]], 0xd0463c); px.poly([[10, 25], [18, 18], [14, 14]], 0x3f6fa8); px.path([[22, 7], [16, 16]], 0xf08a74); px.path([[16, 16], [10, 25]], 0x7fa8d8); px.ellipse(16, 16, 1.6, 1.6, GOLD, GOLD_DARK);
  },
  but_long(px) {
    // Bút lông gác trên nghiên mực, vệt chữ vừa viết phía sau.
    px.path([[7, 11], [10, 9], [13, 10]], GOLD, 2); px.path([[10, 7], [10, 15]], GOLD, 2); px.path([[7, 15], [13, 15]], GOLD);
    px.line(25, 5, 17, 18, 0xe0b070); px.line(26, 5, 18, 18, 0xb07a40); px.line(24, 5, 16, 18, 0xf6d9a4); px.poly([[15, 17], [19, 19], [14, 25]], 0x2a2230); px.path([[16, 18], [14, 24]], 0x6d6274);
    px.poly([[7, 24], [24, 24], [22, 28], [9, 28]], 0x3b3444, 0x1f1a28); px.ellipse(15.5, 24.5, 6, 1.2, 0x15111c); px.path([[8, 27], [22, 27]], 0x6a6076);
  },
  goc_bang(px) {
    px.poly([[14, 28], [15, 17], [18, 17], [19, 28], [22, 29], [11, 29]], 0x7a5236, 0x4a3020); px.path([[16, 27], [16, 18]], 0xa87a52);
    for (const [y, w, c] of [[16, 11, 0x4f8f42], [12, 9, 0x67ab4e], [8, 6.4, 0x86c65f]] as const) px.ellipse(16.5, y, w, 3, c, 0x33622f);
    for (const [x, y] of [[9, 15], [21, 16], [13, 11], [20, 11], [16, 7]] as const) px.dot(x, y, 0xc5e88f); px.dot(24, 15, 0xe0533c); px.dot(11, 13, 0xe0533c); px.path([[7, 29], [25, 29]], 0x6aa552);
  },
};

export function paintLogo(id: LogoId): Px {
  const px = new Px(LOGO_SIZE, LOGO_SIZE), { shape, color } = FIELD[id];
  const dark = mixHex(color, 0x2a1a35, 0.32), light = mixHex(color, 0xffffff, 0.16);
  const fill = (x: number, y: number): Hex => (x + y < 22 ? light : x + y > 42 ? dark : color);
  const mask = new Px(LOGO_SIZE, LOGO_SIZE);
  if (shape === 'tron') mask.ellipse(16, 16, 15.4, 15.4, LINE); else mask.poly(SHAPES[shape], LINE);
  /** Số lớp tính từ mép vào: viền nâu, hai nấc vàng, rồi tới nền. */
  const depth = (x: number, y: number): number => {
    for (let d = 0; d < 3; d++) for (let i = -d - 1; i <= d + 1; i++) for (const [u, v] of [[i, d + 1 - Math.abs(i)], [i, Math.abs(i) - d - 1]] as const) if (!mask.alphaAt(x + u, y + v)) return d;
    return 3;
  };
  px.rect(0, 0, LOGO_SIZE, LOGO_SIZE, (x, y) => {
    if (!mask.alphaAt(x, y)) return null;
    return fill(x, y);
  });
  MOTIF[id](px);
  // Viền vẽ sau cùng nên hình bên trong không bao giờ lấn ra ngoài khung.
  for (let y = 0; y < LOGO_SIZE; y++) for (let x = 0; x < LOGO_SIZE; x++) {
    if (!mask.alphaAt(x, y)) { px.data[y * LOGO_SIZE + x] = 0; continue; }
    const d = depth(x, y);
    if (d < 3) px.dot(x, y, d === 0 ? LINE : d === 1 ? (x + y < 30 ? GOLD_LIGHT : GOLD) : GOLD_DARK);
  }
  return px;
}
