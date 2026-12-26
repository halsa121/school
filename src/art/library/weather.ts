import { finePx, hash2, mixHex, smoothNoise, type Hex, type Px } from '../px';
import { CAST, INK, INK_SOFT, R, Stage, clip, down, dyeRamp, object, type LibraryItem } from './kit';

/**
 * Thời tiết là lớp phủ trong suốt 160 × 100, lặp liền mạch theo khung hình: đặt chồng lên cảnh nào cũng được.
 * Lớp phủ dùng `veil` nên giữ độ trong thật, không cần tô sẵn nền.
 */
export const SKY_W = 160, SKY_H = 100;
type Shade = (x: number, y: number) => readonly [Hex, number] | null;
/** Phủ màu trong suốt khắp tấm, độ đậm đi từng nấc rõ. */
const notch = (a: number, by = 0.05): number => Math.round(a / by) * by;
const wash = (p: Px, shade: Shade) => { for (let y = 0; y < p.h; y += 0.5) for (let x = 0; x < p.w; x += 0.5) { const v = shade(x, y); if (v && v[1] > 0.01) p.veil(x, y, v[0], notch(v[1])); } };
const sky = (id: string, label: string, frames: number, fps: number, draw: (p: Px, f: number) => void): LibraryItem => clip(id, label, frames, fps, (f) => { const p = finePx(SKY_W, SKY_H); draw(p, f); return p; });
/** Mưa rơi: mỗi hạt đi đúng một vòng chiều cao sau `frames` khung nên lặp không giật. */
const rain = (p: Px, f: number, frames: number, n: number, len: number, slant: number, c: Hex, a: number, laps = 2) => { for (let i = 0; i < n; i++) { const y0 = (hash2(i, 5) * SKY_H + (f / frames) * SKY_H * laps) % SKY_H, x0 = hash2(i, 9) * (SKY_W + 30) + (y0 - SKY_H / 2) * slant - 15, long = len * (0.6 + hash2(i, 11) * 0.7); for (let k = 0; k < long; k += 0.5) p.veil(x0 + k * slant, y0 + k, c, a * (0.35 + 0.65 * (k / long))); } };
const splashes = (p: Px, f: number, n: number, c: Hex) => { for (let i = 0; i < n; i++) { const t = (f + i) % 4, x = hash2(i, f >> 2) * SKY_W, y = SKY_H - 3 - hash2(i, 3) * 10; for (const s of [-1, 1]) for (const d of [0, 0.5]) p.veil(x + s * (1 + t) + d, y - Math.max(0, 2 - Math.abs(t - 1.5) * 1.4), c, 0.7 - t * 0.14); } };
const beams = (p: Px, x: number, spread: number, c: Hex, a: number, f: number) => { for (let y = 0; y < SKY_H; y += 0.5) for (let u = 0; u < SKY_W; u += 0.5) { const angle = Math.atan2(u - x, y + 24), n = smoothNoise(angle * spread + 40, f * 0.24 + 3, 5); if (n > 0.52) p.veil(u, y, c, notch(a * (n - 0.52) * 3 * (1 - y / 130), 0.09)); } };
const cloud = (p: Px, x: number, y: number, s: number, c: Hex, a: number) => { for (let j = -8 * s; j < 5 * s; j += 0.5) for (let i = -20 * s; i < 20 * s; i += 0.5) { let d = 0; for (const [u, v, r] of [[-10, 0, 7], [0, -3, 9], [10, 0, 7], [16, 2, 4], [-16, 2, 4]] as const) d = Math.max(d, 1 - Math.hypot(i / s - u, (j / s - v) * 1.4) / r); if (d > 0.05 && j < 3 * s) p.veil(x + i, y + j, mixHex(c, 0xffffff, j < -3 * s ? 0.4 : 0), d > 0.08 ? a : 0); } };
/** Cánh hoa hoặc lá bay: quay đều, trôi hết bề ngang sau một vòng. */
const drift = (p: Px, f: number, frames: number, n: number, colors: readonly Hex[], size: number, fall: number, w = SKY_W, h = SKY_H) => { for (let i = 0; i < n; i++) { const t = f / frames, x = (hash2(i, 1) * w + t * w) % w, y = (hash2(i, 2) * h + t * h * fall + Math.sin(t * 6.283 + i) * 5 + h) % h, a = t * 12.566 + i, c = colors[i % colors.length] as Hex; p.poly([[x + Math.cos(a) * size, y + Math.sin(a) * size * 0.7], [x + Math.cos(a + 1.9) * size * 0.5, y + Math.sin(a + 1.9) * size * 0.5], [x - Math.cos(a) * size, y - Math.sin(a) * size * 0.7], [x + Math.cos(a - 1.9) * size * 0.5, y + Math.sin(a - 1.9) * size * 0.5]], c); p.line(x - Math.cos(a) * size * 0.8, y - Math.sin(a) * size * 0.5, x + Math.cos(a) * size * 0.8, y + Math.sin(a) * size * 0.5, mixHex(c, 0x4a2a1c, 0.35)); } };
const gusts = (p: Px, f: number, frames: number, n: number, c: Hex, a: number) => { for (let i = 0; i < n; i++) { const y = 8 + hash2(i, 4) * (SKY_H - 20), len = 34 + hash2(i, 6) * 34, x0 = ((hash2(i, 7) + f / frames) % 1) * (SKY_W + len) - len; for (let k = 0; k < len; k += 0.5) { const v = Math.sin((k / len) * Math.PI); p.veil(x0 + k, y + Math.sin(k / 9 + i) * 1.8, c, a * v); if (k > len * 0.7) p.veil(x0 + k, y - (k - len * 0.7) * 0.35 + Math.sin(k / 9 + i) * 1.8, c, a * v * 0.8); } } };
const fog = (p: Px, f: number, frames: number, c: Hex, a: number, low = 0) => wash(p, (x, y) => {
  // Hai lớp nhiễu trộn dần sang nhau theo bề ngang, nên mép phải nối liền với mép trái.
  const u = (x + (f / frames) * SKY_W) % SKY_W, at = (k: number) => 0.62 * smoothNoise(k / 24 + 30, y / 13 + k / 90, 12) + 0.38 * smoothNoise(k / 9 + 60, y / 6, 4), t = u / SKY_W, n = at(u) * (1 - t) + at(u - SKY_W) * t;
  return [c, Math.max(0, a * (0.3 + n * 1.1) * (1 - low + low * (y / SKY_H) * 1.4))];
});
const arc = (p: Px, x: number, y: number, r: number, a: number) => { const bands = [0xe0594a, 0xf08a4b, 0xf6cf4a, 0x6fb36a, 0x5f9ed0, 0x6a6fc4, 0x9a80c4]; for (let j = 0; j < p.h; j += 0.5) for (let i = 0; i < p.w; i += 0.5) { const d = r - Math.hypot(i - x, (j - y) * 1.1), k = Math.floor(d / 1.9); if (k >= 0 && k < 7 && j < y) p.veil(i, j, bands[k] as Hex, a * Math.min(1, Math.ceil(((y - j) / 24) * 3) / 3)); } };

export const SKY_LIGHT: readonly LibraryItem[] = [
  sky('nang_som', 'Nắng sớm trong lành', 8, 3, (p, f) => { wash(p, (x, y) => [0xfff3c4, 0.2 * (1 - (x + y) / 270)]); beams(p, 14, 9, 0xfff6d0, 0.5, f / 2); }),
  sky('nang_gat', 'Nắng gắt giữa trưa hè', 8, 4, (p, f) => { wash(p, (_, y) => [0xfff6dc, 0.3 - y * 0.0014]); for (let i = 0; i < 5; i++) for (let x = 0; x < SKY_W; x += 0.5) { const y = 70 + i * 6 + Math.sin(x / 7 + (f / 8) * 6.283 + i) * 1.2; p.veil(x, y, 0xffffff, 0.34); } for (let r = 0; r < 12; r += 0.5) for (let a = 0; a < 6.28; a += 0.03) p.veil(130 + Math.cos(a) * r, 13 + Math.sin(a) * r, 0xfffbe6, 0.3 * (1 - (r / 12) ** 2)); }),
  sky('chieu_thu', 'Chiều thu vàng ấm', 8, 3, (p, f) => { wash(p, (x) => [0xf2b85a, 0.18 + (x / SKY_W) * 0.1]); beams(p, 150, 7, 0xffd98a, 0.45, f / 2); for (let i = 0; i < 26; i++) { const t = (hash2(i, 3) + f / 8) % 1; for (const d of [0, 0.5]) p.veil(hash2(i, 1) * SKY_W + d, SKY_H * (1 - t), 0xfff3c4, 0.8 * Math.sin(t * 3.14)); } }),
  sky('hoang_hon', 'Hoàng hôn cam ấm', 1, 1, (p) => { wash(p, (_, y) => { const v = Math.floor(y / 7) * 7 + 3; return v < 50 ? [mixHex(0x7a5fae, 0xf08a6a, v / 50), 0.45] : [mixHex(0xf08a6a, 0xf9c46a, (v - 50) / 50), 0.4]; }); for (let r = 0; r < 11; r += 0.5) for (let a = 0; a < 6.28; a += 0.03) p.veil(120 + Math.cos(a) * r, 74 + Math.sin(a) * r, 0xffe09a, 0.95); for (let i = 0; i < 4; i++) for (let x = 0; x < 60; x += 0.5) p.veil(10 + i * 24 + x, 30 + i * 11 + Math.sin(x / 8) * 1.2, 0xf9b58a, 0.6 * Math.sin((x / 60) * 3.14)); }),
  sky('nhieu_may', 'Trời nhiều mây dịu', 8, 2, (p, f) => { wash(p, () => [0xb9c3ce, 0.22]); for (let i = 0; i < 5; i++) cloud(p, ((i * 41 + (f / 8) * 20) % 205) - 20, 16 + (i % 3) * 9, 1 + (i % 2) * 0.3, 0xd5dce4, 0.85); }),
];
export const SKY_RAIN: readonly LibraryItem[] = [
  sky('mua_phun', 'Mưa phùn mùa xuân', 8, 8, (p, f) => { fog(p, f, 8, 0xdfe8ee, 0.2); rain(p, f, 8, 150, 2.4, -0.15, 0xe9f3f8, 0.6, 1); }),
  sky('mua_rao', 'Mưa rào mùa hạ', 6, 14, (p, f) => { wash(p, () => [0x5f7a94, 0.24]); rain(p, f, 6, 190, 12, -0.22, 0xe3f1f9, 0.75, 2); splashes(p, f, 26, 0xf4fafd); }),
  sky('mua_dong', 'Mưa dông có sấm chớp', 12, 10, (p, f) => { const flash = f === 2 || f === 4; wash(p, () => (flash ? [0xf0f4ff, 0.5] : [0x323a5a, 0.42])); if (f >= 2 && f <= 5) for (const branch of [[[96, 0], [88, 18], [97, 24], [84, 46], [92, 52], [80, 78]], [[88, 34], [74, 44], [70, 56]]] as [number, number][][]) { p.path(branch, 0xbfcaf8, 3); p.path(branch, 0xffffff, 1.5); } rain(p, f, 12, 200, 12, -0.3, 0xcfdcf0, 0.7, 4); splashes(p, f, 24, 0xdfe9f6); }),
  sky('mua_nang', 'Mưa bóng mây, cầu vồng nhạt', 8, 9, (p, f) => { wash(p, (x) => [0xfff0b8, 0.2 * (1 - x / 220)]); arc(p, 84, 88, 78, 0.34); rain(p, f, 8, 70, 6, -0.18, 0xffffff, 0.7, 1); }),
  sky('mua_dam', 'Mưa dầm nhiều ngày', 8, 9, (p, f) => { wash(p, () => [0x7f8d9a, 0.34]); rain(p, f, 8, 150, 7, -0.06, 0xdbe6ee, 0.6, 2); splashes(p, f, 16, 0xe9f1f6); fog(p, f, 8, 0xc3cdd6, 0.1, 1); }),
];
export const SKY_WIND: readonly LibraryItem[] = [
  sky('suong_som', 'Sương mù sáng sớm', 12, 3, (p, f) => fog(p, f, 12, 0xf6fafc, 0.62, 0.55)),
  sky('gio_dong_bac', 'Gió mùa đông bắc', 8, 9, (p, f) => { wash(p, () => [0x9fb3c9, 0.26]); gusts(p, f, 8, 9, 0xffffff, 0.75); drift(p, f, 8, 7, [0xb08a5a, 0x8a6a48], 1.8, 1); }),
  sky('hoa_phuong_bay', 'Gió nhẹ, cánh phượng rơi', 16, 7, (p, f) => { drift(p, f, 16, 26, [0xe0452f, 0xf0663a, 0xf28a4a], 2, 1); gusts(p, f, 16, 2, 0xffffff, 0.35); }),
  sky('la_bang_bay', 'Gió thu, lá bàng rơi', 16, 7, (p, f) => { wash(p, () => [0xf2c98a, 0.08]); drift(p, f, 16, 16, [0xb8452f, 0xd98a3a, 0x9a5a2c, 0xc9a23a], 3.6, 1); gusts(p, f, 16, 3, 0xfff3dc, 0.4); }),
  sky('nom_am', 'Trời nồm ẩm ướt', 8, 3, (p, f) => { fog(p, f, 8, 0xe3ece6, 0.36); for (let i = 0; i < 60; i++) { const x = hash2(i, 1) * SKY_W, y = hash2(i, 2) * SKY_H, run = i % 6 === 0 ? 4 + ((f + i) % 8) * 1.6 : 0; for (let k = 0; k <= run; k += 0.5) p.veil(x, y + k, 0xffffff, k >= run ? 0.95 : 0.4); p.veil(x + 0.5, y + run, 0xffffff, 0.85); p.veil(x + 0.5, y + run + 0.5, 0x9fb8bd, 0.7); } }),
  sky('gio_bao', 'Gió giật mưa bão', 8, 14, (p, f) => { wash(p, () => [0x46536a, 0.4]); rain(p, f, 8, 220, 13, -1.05, 0xdce8f2, 0.7, 3); gusts(p, f, 8, 7, 0xffffff, 0.6); drift(p, f, 8, 12, [0x5f8a4a, 0x8a9a4a, 0x7a5a3a], 2.6, 2); }),
];

const LED = 0xffe9a8;
const umbrella = (p: Px, x: number, y: number, c: Hex) => { p.line(x, y, x, y + 27, 0x6b7078); p.part(mixHex(c, 0x3b2331, 0.55), (q) => { q.ellipse(x, y + 6, 19, 13, (i, j) => (j > y + 6 ? null : Math.floor((i - x + 40) / 7) % 2 ? c : mixHex(c, 0xffffff, 0.2))); for (let i = 0; i < 5; i++) q.poly([[x - 19 + i * 7.6, y + 5], [x - 11.4 + i * 7.6, y + 5], [x - 15.2 + i * 7.6, y + 9]], mixHex(c, 0x3b2331, 0.12)); }); p.line(x, y - 7, x, y - 10, 0x6b7078); };
/** Lá xoáy còn dùng trên cảnh. */
export const LA_XOAY: LibraryItem = clip('la_xoay', 'Lá khô xoáy trên sân', 24, 12, (f) => object(104, 74, (p) => {
  // Bụi mờ cuộn sát đất.
  for (let i = 0; i < 260; i++) { const a = hash2(i, 5) * 6.283 + (f / 24) * 6.283, r = 10 + hash2(i, 7) * 26; p.veil(52 + Math.cos(a) * r, 67 + Math.sin(a) * r * 0.2, 0xfff6e2, 0.4 * (1 - (r - 10) / 30)); }
  const leaves = Array.from({ length: 26 }, (_, i) => {
    // Lá bốc từ mặt đất lên theo đường xoắn ốc rồi tản ra, mỗi chiếc lật một kiểu.
    const t = (i / 26 + f / 24) % 1, a = hash2(i, 3) * 6.283 + (f / 24) * 12.566, r = (6 + t * 30) * (0.6 + hash2(i, 8) * 0.55);
    return { i, a, t, x: 52 + Math.cos(a) * r, y: 67 - t ** 0.85 * 56 + Math.sin(a) * r * 0.26, near: Math.sin(a) };
  }).sort((u, v) => u.near - v.near);
  for (const { i, a, t, x, y, near } of leaves) {
    const base = [0xb8452f, 0xd98a3a, 0xa4642f, 0xd0a83c, 0x8a9a4a][i % 5] as Hex, c = near < 0 ? mixHex(base, 0x7a5a48, 0.25) : base;
    const long = (3 + hash2(i, 9) * 1.6) * Math.min(1, t * 7, (1 - t) * 6) * (near < 0 ? 0.85 : 1), wide = long * (0.2 + 0.42 * Math.abs(Math.sin(a * 1.5 + i))), turn = a + 1.57 + (hash2(i, 4) - 0.5) * 1.6, cs = Math.cos(turn), sn = Math.sin(turn);
    if (long < 1) continue;
    const at = (u: number, v: number): [number, number] => [x + u * cs - v * sn, y + u * sn + v * cs];
    p.poly([at(-long, 0), at(-long * 0.45, wide), at(long * 0.25, wide * 0.85), at(long * 1.1, 0), at(long * 0.25, -wide * 0.85), at(-long * 0.45, -wide)], (u, v) => ((u - x) * -sn + (v - y) * cs < 0 ? mixHex(c, 0xffe9b8, 0.28) : c), mixHex(c, 0x3b2331, 0.45));
    p.path([at(-long * 1.6, 0), at(long * 0.7, 0)], mixHex(c, 0x3b2331, 0.38), 0.5);
  }
}));
export const SKY_DETAILS: readonly LibraryItem[] = [
  clip('vung_nuoc', 'Vũng nước mưa gợn sóng', 6, 7, (f) => object(90, 26, (p) => { p.poly([[4, 13], [14, 6], [34, 4], [58, 6], [80, 9], [86, 14], [74, 21], [46, 23], [18, 21]], (x, y) => (smoothNoise(x / 9, y / 3, 5) > 0.56 ? 0xcfe6f0 : y < 11 ? 0xa3c9dc : 0x87b3cc), 0x6f93a8); for (let i = 0; i < 4; i++) { const t = ((f + i * 2) % 6) / 6, x = 18 + i * 18, y = 10 + (i % 2) * 6; for (let a = 0; a < 6.28; a += 0.08) p.speck(x + Math.cos(a) * t * 8, y + Math.sin(a) * t * 3, 0xf4fbfd); if (t < 0.2) p.line(x, y - 5, x, y, 0xffffff); } })),
  clip('mai_nho_giot', 'Mưa nhỏ giọt từ mái hiên', 8, 10, (f) => object(100, 60, (p) => { p.part(INK, (q) => { for (let i = 0; i < 13; i++) q.rect(i * 8 - 2, 2, 8, 12, down(dyeRamp(0xc9603c), 0, 14)); q.rect(0, 13, 100, 3, 0x8a4630); }); for (let i = 0; i < 12; i++) { p.ellipse(4 + i * 8, 14, 3.4, 3, 0xd9774c, 0x8a4630); const t = ((f + i * 3) % 8) / 8, y = 17 + t * 40; p.rect(4 + i * 8, y, 1, 3, 0xbfe0f0); p.dot(4 + i * 8, y + 3, 0xffffff); if (t > 0.86) { p.dot(2 + i * 8, 56, 0xe3f1f7); p.dot(6 + i * 8, 56, 0xe3f1f7); } } })),
  clip('den_lop_mua', 'Đèn lớp sáng trong mưa tối', 6, 10, (f) => object(110, 70, (p) => { p.rect(0, 0, 110, 70, (x, y) => (smoothNoise(x / 8, y / 8, 3) > 0.5 ? 0x4a5068 : 0x434960)); for (const x of [10, 60]) { p.box(x, 14, 40, 34, (u, v) => mixHex(0xffe39a, 0xf2b85a, Math.min(1, Math.hypot(u - x - 20, v - 26) / 26)), 0x2f2a3a); p.rect(x + 19, 14, 2, 34, 0x5a4638); p.rect(x, 30, 40, 1, 0x5a4638); p.ellipse(x + 10, 43, 4, 5, 0x5a4048); p.rect(x + 5, 46, 11, 2, 0x5a4048); p.ellipse(x + 30, 42, 4, 5, 0x5a4048); p.rect(x + 25, 46, 11, 2, 0x5a4048); for (let r = 0; r < 60; r++) p.dot(x + hash2(r, 1) * 40, 51 + hash2(r, 2) * 16, r % 2 ? 0x8a7a5f : 0x6f6560); } for (let i = 0; i < 60; i++) { const y = (hash2(i, 5) * 70 + (f / 6) * 140) % 70, x = hash2(i, 6) * 116; p.line(x, y, x - 1.4, y + 7, 0x9fb0c8); } })),
  clip('nang_cua_chop', 'Nắng xiên qua cửa chớp', 8, 3, (f) => { const p = finePx(110, 70); p.rect(4, 4, 34, 46, 0x6f4a34); for (let i = 0; i < 9; i++) { p.rect(6, 6 + i * 4.8, 30, 3, 0x9a6a48); p.rect(6, 9 + i * 4.8, 30, 1.8, LED); } p.rect(20, 4, 2, 46, 0x5a3a28); for (let i = 0; i < 9; i++) for (let k = 0; k < 70; k += 0.5) for (let d = 0; d < 2.4; d += 0.5) p.veil(38 + k, 9 + i * 4.8 + k * 0.42 + d, 0xffeeb0, 0.42 * (1 - k / 76)); for (let i = 0; i < 24; i++) { const t = (hash2(i, 1) + f / 8) % 1, x = 42 + hash2(i, 2) * 60; for (const d of [0, 0.5]) p.veil(x + d, 66 - t * 56, 0xfffbe6, 0.85 * Math.sin(t * 3.14)); } return p; }),
  clip('o_va_ao_mua', 'Học sinh che ô, mặc áo mưa', 8, 8, (f) => new Stage(134, 90).who(24, 85, CAST.lan, 'dp_chinh_khoa', 'walk', f).prop((p) => umbrella(p, 32, 18 + (f % 4 > 1 ? 1 : 0), 0xe58fb0)).who(66, 85, CAST.an, 'bh_ao_mua', 'walk', (f + 3) % 8).who(100, 85, CAST.cuong, 'dp_chinh_khoa', 'walk', (f + 5) % 8).prop((p) => umbrella(p, 108, 18 + ((f + 5) % 4 > 1 ? 1 : 0), 0x5f9ed0)).px),
  LA_XOAY,
  clip('co_bay_manh', 'Cờ trường bay mạnh trong gió', 8, 12, (f) => object(74, 66, (p) => { p.box(6, 4, 3, 61, down(R.metal, 0, 66), INK_SOFT); p.ellipse(7.5, 4, 2.6, 2.6, 0xf2c14a, INK); for (let x = 0; x < 58; x += 0.5) { const q = (x / 58) * 6.283 * 1.4 - (f / 8) * 6.283, dy = Math.sin(q) * (1 + x / 11), light = Math.cos(q); for (let y = 0; y < 34; y += 0.5) p.speck(10 + x, 9 + y + dy, y < 0.8 || y > 33 || x > 57 ? 0x8a2320 : light > 0.45 ? 0xf0604c : light < -0.45 ? 0xb8302a : 0xdb4438); } const pts = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 4 : 10, x = 28 + Math.cos(a) * r, q = (x / 58) * 6.283 * 1.4 - (f / 8) * 6.283; return [10 + x, 26 + Math.sin(a) * r + Math.sin(q) * (1 + x / 11)] as const; }); p.poly(pts, 0xf9d34a, 0xd99a2c); })),
  clip('hoi_tho', 'Hơi thở lạnh mùa đông', 6, 4, (f) => { const s = new Stage(74, 80).who(22, 75, CAST.hoa, 'ak_gio_ni', 'idle', 0, false, { worn: ['khan_caro'] }), t = f / 6; for (let i = 0; i < 260; i++) { const a = hash2(i, 1) * 6.283, r = Math.sqrt(hash2(i, 2)) * (2 + t * 7); s.px.veil(34 + t * 16 + Math.cos(a) * r, 42 - t * 6 + Math.sin(a) * r * 0.7, 0xffffff, 0.75 * (1 - t)); } return s.px; }),
  clip('cau_vong', 'Cầu vồng sau dãy nhà', 1, 1, () => { const p = finePx(SKY_W, 80); arc(p, 80, 78, 76, 0.7); return p; }),
];
