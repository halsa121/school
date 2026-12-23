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
    const d = depth(x, y);
    return d === 0 ? LINE : d === 1 ? (x + y < 30 ? GOLD_LIGHT : GOLD) : d === 2 ? GOLD_DARK : fill(x, y);
  });
  MOTIF[id](px);
  return px;
}
