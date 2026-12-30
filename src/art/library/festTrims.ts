import { hash2, mixHex, type Hex, type Px, type Pt } from '../px';
import { COLORS, INK, INK_SOFT, R, dyeRamp, shadow, type LibraryItem } from './kit';
import { caption } from './glyphs';
import { blossom, drape, envelope, flower, item, stagePlatform, star } from './festivals';
import { bunch } from './street';

/**
 * Đồ trang trí treo đúng điểm neo: đầu cột hành lang, lan can, trần và bảng lớp, vách cầu thang, cột sảnh, phòng câu lạc bộ.
 * Món treo chỉ chiếm phần trên của cột hoặc phần thấp của lan can để không che cửa, biển phòng và mặt người.
 */
const RED = 0xd23a30, DEEP = 0x9c2a28, GOLD = 0xf9cf4a, CREAM = 0xfdf8ee, LINE = 0x7a1f1c, BAMBOO = 0xd9bf6a, BAMBOO_DARK = 0x7a5c2a, CORD = 0x6a4a34;
const PINKS: readonly Hex[] = [0xf2a3bd, CREAM, 0xe0567a, 0xf9cf4a, 0xc3a8e0];

/** Dây võng xuống giữa hai điểm. */
const sag = (a: Pt, b: Pt, drop: number, n = 10): Pt[] => Array.from({ length: n + 1 }, (_, i): Pt => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * drop]; });
/** Đèn lồng vải đỏ: thân bầu có nan, hai nắp vàng, tua rua. */
const redLantern = (p: Px, x: number, y: number, r: number, sway = 0, top = 0) => {
  const X = x + sway;
  p.line(x, top, X, y - r, CORD);
  p.part(LINE, (q) => { q.ellipse(X, y, r + 1, r, (i, j) => { const u = Math.abs(i - X) / r; return j < y - r * 0.35 && i < X ? 0xf06a4e : u > 0.72 ? DEEP : Math.abs(u - 0.4) < 0.1 ? 0xb8302a : 0xe0452f; }); q.rect(X - r * 0.5, y - r - 1.5, r, 2, GOLD); q.rect(X - r * 0.5, y + r - 0.5, r, 2, GOLD); });
  p.ellipse(X, y + 0.5, r * 0.34, r * 0.42, 0xffd98a);
  for (const d of [-1.5, 0, 1.5]) p.line(X + d * 0.6, y + r + 1.5, X + d + sway * 0.5, y + r + 7, d ? 0xe0452f : GOLD);
};
/** Đèn giấy bóng kính: khung nan vàng, giấy màu trong. */
const paperGlow = (c: Hex) => (i: number, j: number): Hex => ((i + j) % 7 < 1.4 ? mixHex(c, 0xffffff, 0.5) : mixHex(c, 0xffe9a8, 0.18));
const fishLantern = (p: Px, x: number, y: number, s: number) => { p.line(x, 0, x, y - 6, CORD); p.part(0xb07a24, (q) => { q.poly([[x + 8, y], [x + 16, y - 6 + s], [x + 14, y], [x + 16, y + 6 + s]], paperGlow(0xf2a744)); q.ellipse(x, y, 10, 6.4, paperGlow(0xf0705f)); q.poly([[x - 2, y - 6], [x + 5, y - 10], [x + 6, y - 5]], paperGlow(0xf2a744)); }); for (let k = 0; k < 3; k++) p.path([[x - 2 + k * 4, y - 4], [x + k * 4, y], [x - 2 + k * 4, y + 4]], GOLD, 0.8); p.ellipse(x - 6, y - 1, 1.6, 1.6, CREAM, INK); };
const rabbitLantern = (p: Px, x: number, y: number, s: number) => { p.line(x, 0, x, y - 8, CORD); p.part(0xb07a24, (q) => { q.ellipse(x - 5, y - 9 + s * 0.4, 2, 6, paperGlow(0xf6cfd9)); q.ellipse(x - 1, y - 9 - s * 0.4, 2, 6, paperGlow(0xf6cfd9)); q.ellipse(x + 3, y + 3, 9, 7, paperGlow(0xfdf0d8)); q.ellipse(x - 4, y, 6, 5.4, paperGlow(0xfdf0d8)); q.ellipse(x + 12, y + 2, 2.4, 2.4, CREAM); }); p.ellipse(x - 6, y - 1, 1, 1.4, 0xc0392f); p.path([[x, y + 7], [x + 8, y + 7]], GOLD, 1); };
const starLantern = (p: Px, x: number, y: number, r: number, f: number, top = 0) => { p.line(x, top, x, y - r, CORD); p.ellipse(x, y, r + 1.4, r + 1.4, (i, j) => (Math.hypot(i - x, j - y) > r + 0.1 ? GOLD : null), 0xb07a24); star(p, x, y, r + 0.2, f % 2 ? 0xf0523f : 0xe0452f, GOLD); star(p, x, y, r * 0.42, 0xffe9a8); for (const d of [-2, 0, 2]) p.line(x + d, y + r + 1.5, x + d * 1.4, y + r + 7, d ? RED : GOLD); };

export const TRIM_TET: readonly LibraryItem[] = [
  item('day_den_long', 'Dây đèn lồng đỏ', 64, 46, (p, f) => { const s = Math.sin(f * 1.571) * 0.8; p.path(sag([2, 2], [62, 2], 5), CORD, 1); redLantern(p, 13, 19, 6, s); redLantern(p, 32, 25, 8, -s * 0.7); redLantern(p, 51, 19, 6, s); }, 4, 3),
  blossom('chau_dao_nho', 'Đào thế điểm lì xì', 72, 84, 0xf28ba8, 0xf9e08a, false), blossom('chau_mai_nho', 'Mai vàng điểm lì xì', 72, 84, 0xf9cf3c, 0xd9702c, true),
  item('cay_neu', 'Cây nêu tre', 62, 184, (p, f) => {
    const s = Math.sin(f * 1.571) * 1.2; shadow(p, 22, 180, 12, 3);
    const stem: Pt[] = [[20, 180], [20, 60], [22, 34], [28, 18], [39, 9], [50, 12]]; p.path(stem, BAMBOO_DARK, 4.6); p.path(stem, BAMBOO, 3.2); for (let y = 66; y < 176; y += 14) p.rect(18, y, 4.6, 1.2, 0x8a6a34);
    // Ngọn còn lá, treo vòng khánh, đèn lồng và dải lụa năm màu.
    for (const [x, y, a] of [[24, 28, -2.6], [30, 15, -2.2], [40, 8, -1.2], [47, 9, -0.6], [27, 21, 2.7]] as const) p.part(0x3f5f34, (q) => q.poly([[x, y], [x + Math.cos(a) * 6 - 1, y + Math.sin(a) * 6 + 2], [x + Math.cos(a) * 13, y + Math.sin(a) * 13], [x + Math.cos(a) * 7 + 2, y + Math.sin(a) * 7 - 1]], 0x86b85c));
    p.line(50, 12, 50 + s, 24, CORD); p.ellipse(50 + s, 27, 7, 4, (i, j) => (Math.hypot((i - 50 - s) / 7, (j - 27) / 4) > 0.62 ? 0xc9824a : null), 0x7a4a2a);
    [0xe0594a, GOLD, 0x6fb36a, 0x5f9ed0, 0xe58fb0].forEach((c, i) => p.path([[45 + i * 2.6 + s, 31], [45 + i * 2.7 + s * 1.8, 42], [44 + i * 2.9 + s * 0.6, 54 - (i % 2) * 5]], c, 1.8));
    p.line(23, 40, 31, 44, CORD); p.part(LINE, (q) => { q.ellipse(32 + s * 0.4, 53, 6, 7, (i, j) => (j < 50 && i < 32 ? 0xf06a4e : i > 35 ? DEEP : 0xe0452f)); q.rect(29 + s * 0.4, 44.5, 6, 2, GOLD); q.rect(29 + s * 0.4, 59, 6, 2, GOLD); }); p.line(32 + s * 0.4, 61, 32 + s, 69, GOLD);
    for (const y of [92, 106]) p.part(LINE, (q) => q.poly([[22, y], [36, y - 2 + s * 0.5], [33, y + 3], [36, y + 8 + s * 0.5], [22, y + 7]], y < 100 ? RED : GOLD));
    p.part(INK, (q) => { q.ellipse(20, 178, 13, 4, 0xb9a184); q.ellipse(14, 176, 5, 3.4, 0xd0bca0); q.ellipse(26, 177, 5, 3, 0xa08a70); });
  }, 4, 3),
  item('phong_tet', 'Phông ảnh Tết trên lễ đài', 150, 96, (p) => {
    for (const x of [6, 141]) p.box(x, 5, 4, 84, R.metal[1], INK_SOFT);
    p.part(INK, (q) => drape(q, 10, 7, 130, 70, RED)); p.rect(10, 7, 130, 4, GOLD); p.rect(10, 73, 130, 3, GOLD);
    p.ellipse(75, 41, 29, 29, 0xf9dc7a, 0xc98a2c); p.ellipse(75, 41, 26, 26, 0xfdeeb4);
    caption(p, 'XUÂN', 52, 21, 46, 22, RED); caption(p, 'SUM VẦY', 54, 45, 42, 12, DEEP);
    for (const [x, d] of [[12, 1], [138, -1]] as const) { p.path([[x, 72], [x + d * 10, 52], [x + d * 24, 42]], 0x6a4636, 2); p.path([[x + d * 10, 52], [x + d * 12, 36]], 0x6a4636, 1.4); for (let i = 0; i < 9; i++) flower(p, x + d * (6 + hash2(i, 4) * 22), 34 + hash2(i, 5) * 26, 3.4, d > 0 ? 0xf28ba8 : GOLD, d > 0 ? 0xf9e08a : 0xd9702c); }
    for (const x of [38, 112]) { redLantern(p, x, 21, 5, 0, 10); } envelope(p, 20, 60); envelope(p, 122, 60, 1); stagePlatform(p, 150, 78, 14);
  }),
  item('phao_giay', 'Dây pháo giấy đỏ', 22, 66, (p, f) => {
    const s = Math.sin(f * 1.571) * 0.7; p.line(11, 0, 11 + s, 58, CORD); p.part(LINE, (q) => q.ellipse(11, 5, 5, 3.4, GOLD));
    for (let i = 0; i < 9; i++) for (const d of [-1, 1]) { const y = 11 + i * 5, x = 11 + s * (i / 9); p.part(LINE, (q) => q.poly([[x + d, y - 1], [x + d * 7, y + 2], [x + d * 6, y + 6], [x + d * 0.5, y + 3]], i % 3 === 1 ? 0xf0604a : RED)); p.rect(x + d * 5 - 0.5, y + 2.5, 1.4, 1.4, GOLD); }
    for (const d of [-2, 0, 2]) p.line(11 + s, 56, 11 + s + d, 64, d ? RED : GOLD);
  }, 4, 3),
  item('day_cau_doi', 'Dây câu đối thư pháp đỏ', 140, 40, (p, f) => {
    const s = Math.sin(f * 1.571) * 0.6; p.path(sag([2, 3], [138, 3], 7, 14), CORD, 1);
    ['PHÚC', 'LỘC', 'THỌ', 'AN', 'KHANG'].forEach((t, i) => { const x = 14 + i * 28, y = 4 + Math.sin(((x - 2) / 136) * Math.PI) * 7; p.part(LINE, (q) => { q.rect(x - 11 + s, y, 22, 2, GOLD); q.rect(x - 10 + s, y + 2, 20, 20, i % 2 ? 0xe0452f : RED); q.rect(x - 11 + s, y + 22, 22, 2, GOLD); }); caption(p, t, x - 9 + s, y + 5, 18, 13, 0xffe07a, 1); p.line(x + s, y + 24, x + s * 1.6, y + 29, GOLD); });
  }, 4, 3),
];

/** Tranh phấn màu phủ kín bảng lớp. */
const boardArt = (id: string, label: string, big: string, small: string, c: Hex, drawing: (p: Px) => void): LibraryItem => item(id, label, 164, 42, (p) => {
  p.rect(1, 1, 162, 40, (x, y) => (hash2(Math.round(x / 3), Math.round(y / 2)) > 0.82 ? 0x47776a : 0x3d6b5f));
  p.path([[5, 5], [159, 5], [159, 37], [5, 37], [5, 5]], 0xa9cdbf, 0.8); caption(p, big, 44, 6.5, 76, 17, c, 1.4); caption(p, small, 40, 24, 84, 11, CREAM, 1);
  for (const [x, y, k] of [[10, 9, 0], [154, 9, 1], [10, 33, 2], [154, 33, 3]] as const) flower(p, x, y, 3.6, PINKS[k] as Hex); drawing(p);
});
const chalkBook = (p: Px, x: number, y: number) => { p.poly([[x, y], [x - 12, y - 3], [x - 12, y + 7], [x, y + 10]], 0x9fd0ea, CREAM); p.poly([[x, y], [x + 12, y - 3], [x + 12, y + 7], [x, y + 10]], 0xcfe9f5, CREAM); for (let i = 0; i < 2; i++) { p.line(x - 9, y + 1 + i * 3, x - 3, y + 2.4 + i * 3, 0x3d6b5f); p.line(x + 9, y + 1 + i * 3, x + 3, y + 2.4 + i * 3, 0x3d6b5f); } };
const chalkRose = (p: Px, x: number, y: number, c: Hex) => { p.path([[x, y + 4], [x + 1, y + 16]], 0x9ccf7a, 1.4); p.ellipse(x + 4, y + 10, 3, 1.4, 0x9ccf7a); flower(p, x, y, 5.4, c); };
export const TRIM_THANKS: readonly LibraryItem[] = [
  item('cong_hoa', 'Cổng hoa vòm sảnh chính', 336, 164, (p) => {
    // Hai chân đứng cạnh cột, vòm ôm sát trần nên biển sảnh và bảng tin vẫn thoáng.
    const curve: Pt[] = Array.from({ length: 41 }, (_, i): Pt => { const a = Math.PI + (i / 40) * Math.PI; return [168 + Math.cos(a) * 154, 34 + Math.sin(a) * 25]; }), frame: Pt[] = [[14, 160], ...curve, [322, 160]];
    for (const x of [14, 322]) shadow(p, x, 160, 13, 3); p.path(frame, 0x8f979f, 3); p.path(frame, CREAM, 1.4);
    const at = (t: number): Pt => { const n = frame.length - 1, k = Math.min(n - 1, Math.floor(t * n)), u = t * n - k, a = frame[k] as Pt, b = frame[k + 1] as Pt; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; };
    const bed = (x: number, y: number, i: number) => { p.part(0x3f5f34, (q) => q.ellipse(x, y, 5.6, 4.6, i % 3 ? 0x7fb55a : 0x5f9a4a)); };
    const spots: Pt[] = []; for (let y = 146; y >= 38; y -= 9) for (const x of [14, 322]) spots.push([x + (hash2(y, x) - 0.5) * 5, y]); for (let i = 0; i <= 44; i++) { const [x, y] = at((i / 44) * 0.9 + 0.05); if (y < 40) spots.push([x, y + (hash2(i, 9) - 0.5) * 4]); }
    spots.forEach(([x, y], i) => bed(x, y, i)); spots.forEach(([x, y], i) => flower(p, x + (hash2(i, 3) - 0.5) * 4, y + (hash2(i, 6) - 0.5) * 3, i % 4 === 0 ? 4.6 : 3.6, PINKS[i % PINKS.length] as Hex));
    for (const x of [14, 322]) p.part(INK, (q) => q.poly([[x - 11, 148], [x + 11, 148], [x + 8, 161], [x - 8, 161]], (i) => (i < x - 3 ? 0xfdf0d8 : 0xe6cfa8)));
  }),
  boardArt('tranh_bang_nha_giao', 'Tranh phấn màu 20/11', 'MỪNG 20-11', 'CON CẢM ƠN THẦY CÔ', 0xfdf0a8, (p) => { chalkBook(p, 27, 18); chalkRose(p, 137, 14, 0xf2a3bd); }),
  boardArt('tranh_bang_phu_nu', 'Tranh phấn màu 8/3', 'MỪNG 8-3', 'TẶNG CÔ VÀ CÁC BẠN NỮ', 0xf6cfd9, (p) => { chalkRose(p, 25, 14, 0xf2a3bd); chalkRose(p, 34, 17, GOLD); chalkRose(p, 137, 14, 0xe58fb0); }),
  boardArt('tranh_bang_phu_nu_vn', 'Tranh phấn màu 20/10', 'MỪNG 20-10', 'GỬI NGHÌN LỜI YÊU THƯƠNG', 0xf6cfd9, (p) => { chalkRose(p, 27, 14, 0xf2a3bd); chalkRose(p, 137, 14, 0xc3a8e0); }),
  item('tru_bong', 'Trụ bóng bay sân khấu', 34, 104, (p) => {
    shadow(p, 17, 100, 12, 3); p.part(INK, (q) => q.poly([[8, 92], [26, 92], [29, 101], [5, 101]], (x) => (x < 14 ? CREAM : 0xe0cfb0)));
    const ball = (x: number, y: number, r: number, c: Hex) => p.ellipse(x, y, r, r * 1.08, (i, j) => (i < x - r * 0.2 && j < y - r * 0.25 ? mixHex(c, 0xffffff, 0.45) : i + j > x + y + r * 0.7 ? mixHex(c, 0x4a2f40, 0.22) : c), mixHex(c, 0x3b2331, 0.45));
    for (let k = 0; k < 9; k++) { const y = 90 - k * 8.4, turn = k % 2; for (const [i, x] of [9, 25, 17].entries()) ball(x + (i === 2 ? 0 : turn ? 1 : -1), y + (i === 2 ? 1 : 0), 5.4, [[0xe58fb0, 0xf9e08a, CREAM], [0xf9e08a, 0xe58fb0, 0x9fd0ea]][turn]?.[i] as Hex); } ball(17, 11, 8.4, 0xe0567a); star(p, 17, 11, 4, GOLD);
  }),
  item('gia_bao_tuong', 'Giá chữ A trưng báo tường', 54, 66, (p) => {
    shadow(p, 27, 62, 22, 3); for (const [a, b] of [[14, 6], [40, 48]] as const) p.path([[a, 4], [b, 62]], 0x7a4a2e, 3); p.line(27, 4, 27, 58, 0x5a3a24, 2);
    p.part(INK, (q) => q.rect(6, 9, 42, 42, 0xc98d55)); p.rect(8, 11, 38, 38, 0xfdf3da); p.rect(8, 11, 38, 9, 0xe0705f); caption(p, 'BÁO TƯỜNG', 10, 11, 34, 9, CREAM, 1);
    ([[10, 23, 0xcfe6f2], [28, 22, 0xfbe0b8], [11, 36, 0xd9ecc8], [28, 36, 0xf6cfd9]] as const).forEach(([x, y, c], i) => { p.box(x, y, 15, 11, c, 0xb9a184); if (i % 3 === 0) flower(p, x + 5, y + 5, 3, 0xe0567a); else for (let k = 0; k < 3; k++) p.rect(x + 2, y + 2 + k * 3, 10 - k * 2, 1, 0x8a7a94); }); p.rect(7, 51, 40, 3, 0x8a5230);
  }),
  item('gio_hoa_qua', 'Giỏ hoa và hộp quà trên bàn giáo viên', 50, 30, (p) => {
    p.ring(14, 13, 9, 10, 1.4, 0xa8703c); p.part(INK, (q) => q.poly([[4, 17], [24, 17], [21, 27], [7, 27]], (x, y) => ((Math.floor(x / 2.4) + Math.floor(y / 2.4)) % 2 ? 0xe0b06a : 0xc08a4a))); for (let i = 0; i < 7; i++) flower(p, 5 + i * 3.1, 14 - (i % 2) * 4 - (i === 3 ? 2 : 0), 3.6, PINKS[i % 5] as Hex);
    const gift = (x: number, y: number, w: number, h: number, c: Hex, rib: Hex) => { p.part(INK, (q) => q.rect(x, y, w, h, (i) => (i < x + w * 0.4 ? mixHex(c, 0xffffff, 0.24) : c))); p.rect(x + w / 2 - 1, y, 2, h, rib); p.rect(x, y + 3, w, 1.6, rib); for (const d of [-1, 1]) p.ellipse(x + w / 2 + d * 2.6, y - 1.6, 2.4, 1.6, rib, mixHex(rib, 0x3b2331, 0.4)); };
    gift(28, 15, 13, 12, 0x5f9ed0, GOLD); gift(38, 19, 10, 8, 0xe0705f, CREAM);
  }),
  item('tuong_giay_nho', 'Tường giấy nhớ hình trái tim', 52, 46, (p) => {
    const inHeart = (x: number, y: number) => { const u = (x - 26) / 21, v = (24 - y) / 19; return (u * u + v * v - 0.62) ** 3 - u * u * v * v * v < 0; };
    let n = 0; for (let r = 0; r < 8; r++) for (let c = 0; c < 9; c++) { const x = 1 + c * 5.6 + (r % 2) * 1.4, y = 2 + r * 5.4; if (!inHeart(x + 2.5, y + 2.5)) continue; const k = COLORS.length, tone = [0xf6a9c0, 0xfbe08a, 0xf28ba8, 0xcfe6f2, 0xf7c4d2, 0xfdf0d8][(n * 5 + r) % 6] as Hex; p.box(x, y, 5.4, 5.2, tone, mixHex(tone, 0x7a3a50, 0.4)); p.rect(x + 1.4, y + 2 + (n % 2), 2.6, 0.8, 0x9a6a80); n += k > 0 ? 1 : 0; }
  }),
];

export const TRIM_MOON: readonly LibraryItem[] = [
  item('den_bong_kinh', 'Đèn giấy bóng kính cá, sao, thỏ', 78, 48, (p, f) => { const s = Math.sin(f * 1.571) * 0.9; p.path(sag([2, 2], [76, 2], 5), CORD, 1); fishLantern(p, 15, 20, s); starLantern(p, 39, 24, 9, f); rabbitLantern(p, 61, 22, s); }, 4, 3),
  item('phong_trung_thu', 'Phông trăng rằm và cây đa', 142, 100, (p) => {
    shadow(p, 71, 96, 62, 3); for (const x of [8, 130]) { p.box(x, 5, 4, 90, R.metal[1], INK_SOFT); p.path([[x - 4, 96], [x + 2, 84], [x + 8, 96]], 0x8f979f, 2); }
    p.part(INK, (q) => q.rect(12, 6, 118, 78, (_, y) => (y < 26 ? 0x39508e : y < 50 ? 0x4a66a8 : y < 68 ? 0x5f7fbe : 0x7a98cc)));
    p.ellipse(78, 42, 30, 30, 0xfbe08a, 0xd9a03c); p.ellipse(76, 40, 25, 25, 0xfdf0b8); for (const [x, y, r] of [[88, 32, 4], [66, 28, 3], [92, 50, 5]] as const) p.ellipse(x, y, r, r * 0.8, 0xf6dc8a);
    // Cây đa, chú Cuội ngồi gốc và chị Hằng trên cung trăng chỉ là bóng giấy cắt.
    p.path([[34, 82], [36, 60], [44, 40]], 0x6a4636, 6); p.path([[37, 60], [26, 44]], 0x6a4636, 4); for (const x of [30, 41, 47]) p.path([[x, 50], [x - 1, 80]], 0x7a5646, 1);
    p.part(0x24483a, (q) => { for (const [x, y, a, b] of [[24, 34, 13, 9], [40, 26, 16, 11], [54, 36, 12, 8], [36, 40, 14, 7]] as const) q.ellipse(x, y, a, b, (i, j) => (i + j < x + y - 6 ? 0x74b06a : 0x4f8a55)); });
    p.part(INK, (q) => { q.ellipse(56, 66, 3.6, 3.6, 0xf2c79a); q.poly([[52, 70], [61, 70], [63, 81], [50, 81]], 0x8a5a3a); }); p.rect(52, 62, 8, 2, 0x3a2a30);
    p.part(INK, (q) => { q.ellipse(94, 58, 3.6, 3.6, 0xf6d2ac); q.poly([[91, 62], [98, 62], [104, 80], [87, 80]], 0xf2a3bd); q.path([[90, 64], [82, 72], [88, 78]], 0xcfe6f2, 2); }); p.path([[91, 55], [94, 52], [98, 55], [98, 62]], 0x3a2a30, 2);
    for (let i = 0; i < 9; i++) p.rect(16 + hash2(i, 1) * 110, 9 + hash2(i, 2) * 22, 1.4, 1.4, 0xfdf0b8); p.part(LINE, (q) => q.rect(20, 83, 102, 12, RED)); caption(p, 'VUI HỘI TRĂNG RẰM', 23, 83, 96, 12, 0xfff0a8, 1); for (const x of [18, 124]) starLantern(p, x, 18, 5, 0, 7);
  }),
  item('ban_ngu_qua', 'Bàn mâm ngũ quả trải khăn đỏ', 92, 74, (p) => {
    shadow(p, 46, 70, 38, 3); p.part(INK, (q) => { drape(q, 8, 42, 76, 27, RED); q.poly([[4, 38], [88, 38], [86, 45], [6, 45]], 0xe8604a); }); p.rect(8, 66, 76, 2.4, GOLD); for (let i = 0; i < 9; i++) p.poly([[8 + i * 8.5, 45], [16.5 + i * 8.5, 45], [12.2 + i * 8.5, 50]], GOLD);
    p.ellipse(46, 38, 25, 4.6, 0xc98a3a, INK); p.ellipse(46, 36.6, 22, 3.2, 0xf2c98a);
    p.part(0x5a7a30, (q) => { for (let i = 0; i < 6; i++) q.path([[33 + i * 5, 35], [30 + i * 6.4, 27], [31 + i * 6, 20]], i % 2 ? 0xc9d45a : 0x9ac04f, 4); });
    p.part(0x3f5f34, (q) => q.ellipse(46, 25, 9, 9, (x) => (Math.floor(x / 3) % 2 ? 0x4f8a45 : 0x7fb55a))); p.part(INK, (q) => { q.ellipse(46, 15, 6, 7, (x, y) => ((x + y) % 4 < 1.4 ? 0xb8742a : 0xe8a83c)); q.poly([[41, 9], [46, 0], [51, 9]], 0x5f9a4a); });
    for (const [x, y, r, c] of [[29, 31, 5, 0xf08a3c], [63, 31, 5.4, 0xe0567a], [36, 34, 4, 0xe0452f], [56, 34, 4, 0xf9cf4a], [22, 35, 3.6, 0xe0452f], [70, 35, 3.6, 0x8f5fa8]] as const) p.ellipse(x, y, r, r, (i, j) => (i + j < x + y - r * 0.6 ? mixHex(c, 0xffffff, 0.4) : c), mixHex(c, 0x3b2331, 0.45));
    for (const x of [13, 79]) { p.part(INK, (q) => q.ellipse(x, 38, 6, 2.6, CREAM)); for (const d of [-3, 1]) p.box(x + d - 1, 33, 5, 4, 0xd99a4a, 0x7a4a2a); }
  }),
  item('tua_rua_tran', 'Tua rua và cờ sao trần lớp', 124, 20, (p, f) => { const s = Math.sin(f * 1.571) * 0.6; p.path(sag([1, 2], [123, 2], 5, 14), CORD, 1); for (let i = 0; i < 13; i++) { const x = 6 + i * 9.3, y = 2 + Math.sin((x / 124) * Math.PI) * 5; if (i % 2) { p.part(LINE, (q) => q.rect(x - 4 + s, y + 1, 8, 6.4, RED)); star(p, x + s, y + 4.2, 2.4, GOLD); } else for (let k = 0; k < 4; k++) p.line(x - 3 + k * 2, y, x - 3 + k * 2 + s, y + 9 - (k % 2) * 2, [0xe58fb0, GOLD, 0x5f9ed0, 0x6fb36a][(k + i) % 4] as Hex, 1.2); } }, 4, 3),
];

export const TRIM_CAMP: readonly LibraryItem[] = [
  item('co_nheo', 'Cờ đuôi nheo', 11, 14, (p, f) => { const c = COLORS[f] as Hex; p.poly([[1, 1], [10, 1], [5.6, 13]], c, mixHex(c, 0x3b2331, 0.4)); p.rect(2, 1.6, 7, 1.4, mixHex(c, 0xffffff, 0.4)); }, COLORS.length, 0),
  item('cong_trai_vom', 'Cổng trại tre uốn vòm', 76, 94, (p) => {
    shadow(p, 38, 90, 34, 3); const arch = (r: number, top: number): Pt[] => [[38 - r, 90], [38 - r, 40], ...Array.from({ length: 13 }, (_, i): Pt => { const a = Math.PI + (i / 12) * Math.PI; return [38 + Math.cos(a) * r, 40 + Math.sin(a) * top]; }), [38 + r, 40], [38 + r, 90]];
    for (const [r, t] of [[32, 34], [24, 25]] as const) { p.path(arch(r, t), BAMBOO_DARK, 4.4); p.path(arch(r, t), BAMBOO, 3); }
    for (let i = 0; i < 9; i++) { const a = Math.PI + ((i + 0.5) / 9) * Math.PI; p.line(38 + Math.cos(a) * 24, 40 + Math.sin(a) * 25, 38 + Math.cos(a) * 32, 40 + Math.sin(a) * 34, BAMBOO_DARK, 1.6); } for (const x of [6, 62]) for (let y = 48; y < 88; y += 12) { p.line(x, y, x + 8, y + 9, BAMBOO_DARK, 1.6); p.line(x + 8, y, x, y + 9, BAMBOO_DARK, 1.6); }
    p.part(LINE, (q) => q.poly([[15, 25], [61, 25], [59, 38], [17, 38]], RED)); caption(p, 'TRẠI XUÂN', 18, 25.5, 40, 12, 0xfff0a8); for (let i = 0; i < 7; i++) { const a = Math.PI + (i / 6) * Math.PI; flower(p, 38 + Math.cos(a) * 32, 40 + Math.sin(a) * 34, 4, PINKS[i % 5] as Hex); } for (const [x, c] of [[6, 0x5f9ed0], [70, 0x6fb36a]] as const) p.poly([[x, 56], [x + (x < 38 ? 11 : -11), 60], [x, 65]], c, mixHex(c, 0x3b2331, 0.4));
  }),
  item('co_phuon', 'Hàng cờ phướn dọc tường rào', 134, 80, (p, f) => { for (let i = 0; i < 5; i++) { const x = 8 + i * 27, c = [RED, 0x3f7fc0, GOLD, 0x5fa86a, 0xe58fb0][i] as Hex, r = dyeRamp(c); p.line(x, 4, x, 78, 0x7a5c2a, 2.4); p.line(x - 0.4, 4, x - 0.4, 78, BAMBOO, 1.2); p.ellipse(x, 3, 2, 2, GOLD, 0x8a6a2c); const w = (y: number) => Math.sin(y / 9 - f * 1.571 + i) * 1.4; p.part(mixHex(c, 0x3b2331, 0.45), (q) => { for (let y = 7; y < 52; y++) q.rect(x + 1.4, y, 12 + w(y), 1, (u) => (u > x + 9 + w(y) ? r[3] as Hex : u < x + 4 ? r[1] as Hex : c)); q.poly([[x + 1.4, 52], [x + 13 + w(52), 52], [x + 7, 60 + w(56) * 0.6]], r[3] as Hex); }); star(p, x + 7.4, 17, 4, i === 2 ? RED : GOLD); for (let k = 0; k < 3; k++) p.rect(x + 5.4, 26 + k * 7, 4, 4, i === 2 ? RED : 0xfff0a8); } }, 4, 5),
  item('vai_xep_ly', 'Vải xếp ly đỏ trắng phủ lễ đài', 148, 17, (p) => { for (let i = 0; i < 24; i++) { const x = 2 + i * 6, c = Math.floor(i / 2) % 2 ? CREAM : RED; p.part(LINE, (q) => q.poly([[x, 2], [x + 6, 2], [x + 6, 14], [x + 3, 15.6], [x, 14]], (u) => (u < x + 2 ? mixHex(c, 0xffffff, 0.2) : u > x + 4.4 ? mixHex(c, 0x4a2f40, 0.24) : c))); } p.rect(2, 1.4, 144, 2.4, GOLD); }),
  item('ban_dai_bieu', 'Bàn đại biểu phủ vải xếp ly', 96, 52, (p) => {
    shadow(p, 48, 48, 42, 3); p.part(INK, (q) => q.poly([[4, 18], [92, 18], [90, 25], [6, 25]], CREAM)); for (let i = 0; i < 14; i++) { const x = 6 + i * 6, c = Math.floor(i / 2) % 2 ? CREAM : RED; p.part(LINE, (q) => q.poly([[x, 25], [x + 6, 25], [x + 6, 46], [x, 46]], (u) => (u < x + 2 ? mixHex(c, 0xffffff, 0.2) : u > x + 4.4 ? mixHex(c, 0x4a2f40, 0.24) : c))); } p.rect(6, 25, 84, 2, GOLD);
    for (const x of [22, 74]) { p.part(INK_SOFT, (q) => q.rect(x - 3, 14, 6, 7, 0x9fd0ea)); for (let i = 0; i < 5; i++) flower(p, x - 7 + i * 3.5, 10 - (i % 2) * 4, 3.4, PINKS[i] as Hex); } for (const x of [38, 58]) { p.box(x - 2, 13, 4, 8, 0xcfe9f5, 0x7a98a8); p.rect(x - 1.5, 11.6, 3, 2, 0x5f9ed0); } p.poly([[42, 22], [54, 22], [52, 13], [44, 13]], CREAM, INK_SOFT); p.rect(45, 16, 6, 1, RED);
  }),
  item('bong_heli', 'Chùm bóng bay góc lễ đài', 50, 96, (p, f) => { shadow(p, 25, 92, 9, 2); bunch(p, 25, 27, 11, 25, 84, f, 6.2); p.part(INK, (q) => q.poly([[19, 84], [31, 84], [33, 92], [17, 92]], (x) => (x < 24 ? 0xf0705e : RED))); p.path([[21, 82], [25, 86], [29, 82]], GOLD, 2); }, 4, 3),
  item('khung_phuong', 'Khung ảnh tốt nghiệp hoa phượng', 92, 104, (p) => {
    shadow(p, 46, 100, 38, 3); for (const x of [12, 76]) p.path([[x - 4, 100], [x + 2, 84], [x + 8, 100]], 0x7a4a2e, 3); p.part(INK, (q) => q.rect(6, 8, 80, 80, 0xb07c4a)); p.rect(8, 10, 76, 76, 0xfdf3da); p.part(0x8a5a3a, (q) => q.rect(16, 24, 60, 44, 0xbfe0ee)); p.rect(17, 25, 58, 42, (x, y) => (y < 44 + Math.sin(x / 9) * 3 ? 0xbfe0ee : 0xa9d6a0));
    caption(p, 'TỐT NGHIỆP', 24, 12, 48, 11, 0xc0392f); caption(p, 'HẸN GẶP LẠI', 18, 71, 56, 11, 0x5f86b8);
    const petals = (x: number, y: number, n: number, r: number) => { for (let i = 0; i < 4; i++) p.path([[x, y], [x + Math.cos(i * 1.7) * r, y + Math.sin(i * 1.7) * r * 0.7]], 0x6f9f4a, 2.6); for (let i = 0; i < n; i++) flower(p, x + Math.cos(i * 2.4) * Math.sqrt(i / n) * r, y + Math.sin(i * 2.4) * Math.sqrt(i / n) * r * 0.8, 4, i % 3 ? 0xe0452f : 0xf0703c, 0xfbe08a); }; petals(10, 14, 11, 10); petals(80, 82, 12, 12); petals(84, 13, 5, 6); petals(10, 84, 6, 7);
    p.part(INK, (q) => { q.poly([[46, 30], [62, 36], [46, 42], [30, 36]], 0x3f4f7a); q.poly([[37, 40], [55, 40], [55, 47], [37, 47]], 0x334163); }); p.path([[46, 36], [60, 38], [60, 48]], GOLD, 1.4);
  }),
];

const panel = (id: string, words: string, c: Hex, art: (p: Px) => void): LibraryItem => item(id, `Pa-nô cổ động: ${words}`, 46, 66, (p) => { shadow(p, 23, 62, 17, 3); for (const x of [9, 34]) p.box(x, 46, 3, 16, 0x8f979f, INK_SOFT); p.part(INK, (q) => q.rect(3, 4, 40, 45, 0xfdf3da)); p.rect(5, 6, 36, 41, (_, y) => (y < 20 ? mixHex(c, 0xffffff, 0.2) : c)); art(p); p.rect(5, 36, 36, 11, RED); caption(p, words, 6, 36, 34, 11, 0xfff0a8, 1); });
export const TRIM_NATION: readonly LibraryItem[] = [
  item('co_lan_can', 'Cờ Tổ quốc cắm nghiêng lan can', 26, 32, (p, f) => {
    // Cán cờ cắm vào đế ở chân lan can, ngả ra ngoài; lá cờ chỉ phủ lên thanh lan can.
    const w = (u: number) => Math.sin(u / 4 - f * 0.7854) * 1.1; p.line(5, 29, 13, 3, 0x7a5c2a, 2); p.line(4.6, 29, 12.6, 3, BAMBOO, 1); p.ellipse(13, 2.6, 1.6, 1.6, GOLD); p.box(2.6, 27, 5, 4, 0x8f979f, INK_SOFT);
    p.poly([[12.4, 5], [18, 6 + w(6)], [24.6, 7 + w(12)], [22, 17 + w(12)], [15.4, 16 + w(6)], [9.4, 15]], (x, y) => (y > 14 + w(x - 12) * 0.6 ? 0xb8302a : x > 21 ? 0xc4342c : RED), 0x8a2320); star(p, 16.6, 11 + w(6), 3.4, GOLD);
  }, 8, 8),
  item('hoa_ngoi_sao', 'Cụm hoa xếp hình ngôi sao', 112, 58, (p) => {
    // Chậu hoa đỏ xếp nền bầu dục, hoa vàng xếp ngôi sao năm cánh nhìn chếch từ trên xuống.
    const cx = 56, cy = 27, tips = Array.from({ length: 10 }, (_, i): Pt => { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? 0.42 : 1; return [cx + Math.cos(a) * 40 * q, cy + 1 + Math.sin(a) * 22 * q]; });
    const inside = (x: number, y: number) => tips.reduce((on, [ax, ay], i) => { const [bx, by] = tips[(i + 9) % 10] as Pt; return (ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !on : on; }, false);
    shadow(p, cx, 33, 53, 20); p.part(0x3f5f34, (q) => q.ellipse(cx, cy, 53, 25, 0x5f9a4a));
    for (let r = 0; r < 18; r++) for (let c = 0; c < 38; c++) { const x = 1 + c * 3 + (r % 2) * 1.5, y = 4 + r * 2.7; if (Math.hypot((x - cx) / 50, (y - cy) / 22.5) > 0.98) continue; const gold = inside(x, y), k = hash2(r, c); p.ellipse(x, y, 1.6, 1.4, gold ? (k > 0.55 ? 0xfdeb9a : GOLD) : k > 0.6 ? 0xf0604a : k > 0.3 ? RED : 0xb8302a); }
    p.path([...tips, tips[0] as Pt], 0xb07a24, 0.8);
    for (let i = 0; i < 9; i++) { const a = Math.PI * (0.1 + i * 0.1), x = cx + Math.cos(a) * 51, y = cy + Math.sin(a) * 24; p.part(INK, (q) => q.poly([[x - 3.4, y], [x + 3.4, y], [x + 2.6, y + 5], [x - 2.6, y + 5]], 0xc9824a)); }
  }),
  panel('pa_no_co', 'TỰ HÀO', 0xf2b63c, (p) => { p.line(15, 9, 15, 35, 0x7a5c2a, 1.6); p.poly([[16, 10], [34, 11], [34, 23], [16, 22]], RED, 0x8a2320); star(p, 25, 16.5, 4, GOLD); }),
  panel('pa_no_chim', 'HÒA BÌNH', 0x7ab6d9, (p) => { p.part(0x6a8aa0, (q) => { q.ellipse(23, 22, 7, 4.4, CREAM); q.ellipse(30, 18, 3, 3, CREAM); q.poly([[18, 21], [12, 10], [26, 18]], 0xe6eef2); q.poly([[17, 23], [9, 27], [16, 27]], CREAM); }); p.path([[33, 19], [37, 22]], 0x5f9a4a, 1.6); p.ellipse(37, 23, 2, 1.2, 0x6fb36a); }),
  panel('pa_no_sach', 'HỌC TỐT', 0x8fc08a, (p) => { p.poly([[23, 20], [10, 16], [10, 29], [23, 33]], CREAM, INK_SOFT); p.poly([[23, 20], [36, 16], [36, 29], [23, 33]], 0xf0e4cc, INK_SOFT); star(p, 23, 11, 4.4, RED); for (let i = 0; i < 2; i++) { p.line(13, 21 + i * 4, 20, 23 + i * 4, 0x9a8f88); p.line(33, 21 + i * 4, 26, 23 + i * 4, 0x9a8f88); } }),
];

export const TRIM_CLUB: readonly LibraryItem[] = [
  item('kim_tuyen', 'Kim tuyến quấn lan can', 120, 18, (p, f) => { const line = [...sag([0, 4], [60, 4], 9, 12), ...sag([60, 4], [120, 4], 9, 12)]; for (const [i, [x, y]] of line.entries()) for (let k = 0; k < 7; k++) { const a = k * 0.9 + i * 0.7; p.line(x, y, x + Math.cos(a) * 3.4, y + Math.sin(a) * 3, [0x4f8a45, 0x6fb36a, 0x3f7a4a][(i + k) % 3] as Hex, 1); } for (const [i, [x, y]] of line.entries()) if (i % 3 === 1) { const c = [0xe0452f, GOLD, 0x5f9ed0, CREAM][(i >> 1) % 4] as Hex, on = (i + f) % 2 === 0; p.ellipse(x, y + 1.6, 1.9, 1.9, on ? mixHex(c, 0xffffff, 0.35) : c, mixHex(c, 0x3b2331, 0.45)); } for (const x of [0, 60, 120]) { p.poly([[x, 4], [x - 6, 0], [x - 6, 8]], RED, LINE); p.poly([[x, 4], [x + 6, 0], [x + 6, 8]], 0xe0452f, LINE); p.ellipse(x, 4, 1.8, 1.8, GOLD); } }, 2, 1.5),
  item('hinh_dan_kinh', 'Hình dán kính Giáng sinh', 18, 54, (p) => {
    p.part(0x8a3a3a, (q) => { q.poly([[3, 10], [14, 10], [12, 4], [8, 2]], RED); q.rect(2, 9, 13, 3, CREAM); q.ellipse(15, 5, 1.7, 1.7, CREAM); });
    p.part(0x7a5230, (q) => { q.ellipse(9, 27, 4.4, 5, 0xc98a5a); q.path([[6, 23], [4, 19], [2, 20]], 0x8a5a3a, 1.3); q.path([[12, 23], [14, 19], [16, 20]], 0x8a5a3a, 1.3); }); p.ellipse(9, 30, 1.7, 1.4, 0xe0452f); for (const x of [7, 11]) p.ellipse(x, 26, 0.8, 1, INK);
    p.part(0x8a6a2c, (q) => q.poly([[4, 49], [5, 44], [9, 41], [13, 44], [14, 49]], GOLD)); p.ellipse(9, 50, 1.3, 1.3, 0xb07a24); p.path([[5, 40], [9, 42], [13, 40]], 0x4f8a45, 1.6);
  }),
  item('hop_qua', 'Hộp quà góc sảnh', 58, 38, (p) => { shadow(p, 29, 34, 25, 3); const gift = (x: number, y: number, w: number, h: number, c: Hex, rib: Hex) => { p.part(INK, (q) => { q.rect(x, y, w, h, (i) => (i < x + w * 0.36 ? mixHex(c, 0xffffff, 0.24) : i > x + w * 0.8 ? mixHex(c, 0x4a2f40, 0.2) : c)); q.rect(x - 1, y, w + 2, 4, mixHex(c, 0xffffff, 0.12)); }); p.rect(x + w / 2 - 1.5, y, 3, h, rib); for (const d of [-1, 1]) p.ellipse(x + w / 2 + d * 3.4, y - 2, 3.2, 2.2, rib, mixHex(rib, 0x3b2331, 0.4)); }; gift(18, 6, 20, 14, 0x5f9ed0, CREAM); gift(5, 18, 20, 16, RED, GOLD); gift(28, 19, 24, 15, 0x5fa86a, 0xf6cfd9); }),
  item('rem_den_led', 'Rèm đèn vàng ấm', 150, 48, (p, f) => { p.path([[1, 3], [149, 3]], 0x6a7a5a, 1); for (let i = 0; i < 19; i++) { const x = 5 + i * 7.8, n = 4 + ((i * 5) % 4); p.line(x, 3, x, 6 + n * 5, 0x9aa08a, 0.6); for (let k = 0; k < n; k++) { const y = 8 + k * 5, glow = (Math.sin((f / 8) * Math.PI * 2 + i * 0.9 + k * 1.7) + 1) / 2; if (glow > 0.5) p.ellipse(x, y, 2, 2, 0xffe3a0); p.ellipse(x, y, 1.1, 1.1, mixHex(0xf2b04a, 0xfff6d8, glow)); } } }, 8, 4),
  item('day_doi_giay', 'Dây dơi giấy', 150, 34, (p, f) => { const s = Math.sin(f * 1.571) * 0.8; p.path(sag([1, 2], [149, 2], 8, 16), 0x5a4a60, 1); for (let i = 0; i < 6; i++) { const x = 14 + i * 24.4, y = 9 + Math.sin((x / 150) * Math.PI) * 8 + (i % 2) * 4, w = i % 2 ? 8 : 10; p.line(x, y - 6, x, y - 1, 0x5a4a60); p.part(INK, (q) => { q.poly([[x, y], [x - w * 0.5, y - 3 + s], [x - w, y - 2 + s], [x - w * 0.8, y + 4 + s], [x - w * 0.45, y + 2], [x, y + 5], [x + w * 0.45, y + 2], [x + w * 0.8, y + 4 - s], [x + w, y - 2 - s], [x + w * 0.5, y - 3 - s]], 0x5f4a7a); q.ellipse(x, y, 2.6, 3, 0x6f5a8a); }); p.rect(x - 1.5, y - 1, 1, 1, GOLD); p.rect(x + 0.6, y - 1, 1, 1, GOLD); } }, 4, 3),
  item('bi_ngo', 'Bí ngô cười', 56, 32, (p, f) => { shadow(p, 28, 28, 24, 3); const gourd = (x: number, y: number, r: number, lit: Hex) => { p.part(INK, (q) => { q.ellipse(x, y, r * 1.2, r, (i) => { const u = Math.abs(((i - x) / r) * 2.2) % 1; return u < 0.2 ? 0xc9641f : i < x - r * 0.4 ? 0xf6a04a : 0xec862c; }); q.rect(x - 1.4, y - r - 3, 3, 4, 0x5f8a3f); }); for (const d of [-1, 1]) p.poly([[x + d * r * 0.45, y - r * 0.4], [x + d * r * 0.72, y], [x + d * r * 0.18, y]], lit); p.poly([[x - r * 0.6, y + r * 0.2], [x - r * 0.2, y + r * 0.36], [x, y + r * 0.2], [x + r * 0.2, y + r * 0.36], [x + r * 0.6, y + r * 0.2], [x + r * 0.3, y + r * 0.66], [x - r * 0.3, y + r * 0.66]], lit); }; const g: Hex = f ? 0xfff0a8 : 0xffd97a; gourd(40, 20, 8.4, g); gourd(17, 18, 11, g); }, 2, 2),
];
export const FEST_TRIMS: readonly LibraryItem[] = [...TRIM_TET, ...TRIM_THANKS, ...TRIM_MOON, ...TRIM_CAMP, ...TRIM_NATION, ...TRIM_CLUB];
