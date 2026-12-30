import { chairSide } from './furniture';
import { PROPS } from './props';
import type { ToolId } from '../data/activities';
import { caption } from './library/glyphs';
import { INK, INK_SOFT, R, clip, down, dyeRamp, object, shadow, still, type LibraryItem } from './library/kit';
import { hash2, type Hex, type Px } from './px';

/** Đồ dùng sinh hoạt vẽ rời: cầm trên tay, đặt cạnh người, hoặc dựng cố định ngoài sân. */
const moving = (id: string, label: string, w: number, h: number, frames: number, fps: number, draw: (p: Px, f: number) => void): LibraryItem => clip(id, label, frames, fps, (f) => object(w, h, (p) => draw(p, f)));

const FALLEN: readonly Hex[] = [0xe8b04c, 0xd98a3a, 0xc0653a, 0xb8a24a, 0x8fae4a];
/** Một chiếc lá khô nhỏ. */
const leaf = (p: Px, x: number, y: number, n: number): void => { const c = FALLEN[n % FALLEN.length] as Hex; p.poly(n % 2 ? [[x, y + 1], [x + 1.5, y - 0.5], [x + 3, y + 0.5], [x + 1.5, y + 2]] : [[x, y], [x + 2, y - 1], [x + 2.5, y + 1], [x + 0.5, y + 1.5]], c); };

export const TOOLS: Readonly<Record<ToolId, LibraryItem>> = {
  ...PROPS,
  // Nhịp chổi trùng với nhịp tay của dáng quét.
  choi: moving('choi', 'Chổi đót', 38, 44, 4, 4, (p, f) => {
    const s = [0, 2, 4, 2][f] ?? 0;
    p.line(6 + s, 1, 16 + s * 1.7, 26, 0xb98a52, 2);
    p.part(INK, (q) => q.poly([[13 + s * 1.7, 24], [20 + s * 1.7, 24], [25 + s * 1.9, 36], [11 + s * 1.9, 36]], (x, y) => (y < 27 ? 0xc0483a : x % 2 ? 0xe0c878 : 0xbf9f4c)));
    for (let i = 0; i < 6; i++) p.rect(28 + s + hash2(i, 1) * 7, 32 + hash2(i, 2) * 5, 1.5, 1, i % 2 ? 0xf4efe2 : 0xc9b48a);
  }),
  sot_rac: still('sot_rac', 'Sọt rác nhựa', () => object(22, 24, (p) => {
    for (const [x, y, c] of [[5, 3, 0xfdfbf4], [11, 1, 0xf2d6a0], [15, 4, 0xfdfbf4]] as const) p.poly([[x - 3, y + 3], [x, y], [x + 4, y + 2], [x + 2, y + 6]], c as Hex, INK_SOFT);
    p.part(INK, (q) => q.poly([[1, 6], [20, 6], [17, 22], [4, 22]], (x, y) => (x % 4 < 1 || y % 4 < 1 ? 0x3f76ac : 0x6aa5d6)));
    p.rect(1, 6, 19, 2, 0x8fc0e6);
  })),
  gie_lau: moving('gie_lau', 'Giẻ lau bảng', 22, 26, 4, 4, (p, f) => {
    const y = 6 + ([0, 1, 3, 1][f] ?? 0);
    p.box(6, y, 10, 5, (_, j) => (j < y + 2 ? 0xf0d3a4 : 0xd8b07c) as Hex, INK_SOFT);
    for (let i = 0; i < 9; i++) p.speck(5 + hash2(i, 3) * 12, y + 6 + ((hash2(i, 4) * 12 + f * 3) % 12), 0xfdfdf8);
  }),
  nuoc_rua: moving('nuoc_rua', 'Nước bắn khi rửa tay', 20, 18, 4, 7, (p, f) => {
    p.line(10, 0, 10, 9, 0xbfe6f6, 2);
    for (let i = 0; i < 10; i++) { const t = (i / 10 + f / 4) % 1, d = (i % 2 ? 1 : -1) * (2 + hash2(i, 5) * 6); p.speck(10 + d * t, 9 - Math.sin(t * 3.1) * 5 + t * 6, i % 3 ? 0x9fd6ee : 0xffffff); }
  }),
  ghe_nhua: still('ghe_nhua', 'Ghế nhựa thấp và cốc trà đá', () => object(42, 22, (p) => {
    const ramp = dyeRamp(0xe0594a);
    shadow(p, 16, 20, 11, 2);
    p.part(INK, (q) => { q.poly([[8, 8], [24, 8], [27, 20], [5, 20]], ramp[2] as Hex); q.poly([[12, 13], [20, 13], [21, 20], [11, 20]], ramp[4] as Hex); q.rect(7, 5, 18, 4, ramp[0] as Hex); });
    p.poly([[32, 11], [38, 11], [37, 20], [33, 20]], 0xc98f4a, INK_SOFT); p.rect(33, 12, 4, 2, 0xf4f9fb); p.line(36, 11, 38, 6, 0x4f9ad0, 1);
  })),
  // Tờ bài nằm ngay dưới tay cầm bút, chồng bài đã chấm xếp phía trong bàn.
  bai_cham: moving('bai_cham', 'Tập bài thi đang chấm', 26, 18, 4, 3, (p, f) => {
    for (let i = 0; i < 5; i++) p.rect(15 + (i % 2), 10 - i * 1.5, 9, 1.5, i % 2 ? 0xfdfbf4 : 0xd9cdb8);
    p.poly([[4, 9], [14, 9], [12, 16], [1, 16]], 0xfdfbf4, 0xb8a890);
    for (const y of [10.5, 12, 13.5]) p.rect(5 - (y - 10) * 0.4, y, 6, 0.5, 0x8fa3b0);
    if (f > 1) p.path([[8, 11], [9, 13], [12, 10]], 0xe0382f);
  }),
  // Ấm chén đã có sẵn trên bàn, đây chỉ là hơi nóng bốc lên.
  hoi_tra: clip('hoi_tra', 'Hơi trà nóng', 6, 4, (f) => object(16, 24, (p) => {
    for (let i = 0; i < 44; i++) { const t = (i / 44 + f / 6) % 1, x = 7 + Math.sin(t * 6 - f) * 1.6; for (const d of [0, 0.5, 1]) p.veil(x + d, 23 - t * 21, 0xffffff, 0.7 * (1 - t)); }
  }, { outline: false })),
  giao_an: still('giao_an', 'Cặp giáo án', () => object(16, 20, (p) => { p.box(1, 4, 13, 15, 0x3f6fb0, INK); p.rect(4, 7, 7, 4, 0xfdfbf4); p.box(2, 1, 12, 3, 0xe9c46a, INK); })),
  dong_ho: moving('dong_ho', 'Đồng hồ bấm giờ', 12, 14, 8, 6, (p, f) => { p.rect(5, 0, 2, 2, 0xd9483e); p.ellipse(6, 7.5, 4.6, 4.6, 0xfdfaf0, INK); const a = f * 0.785; p.line(6, 7.5, 6 + Math.cos(a) * 3, 7.5 + Math.sin(a) * 3, 0xd9483e); }),
  binh_tuoi: moving('binh_tuoi', 'Bình tưới cây', 34, 30, 4, 5, (p, f) => {
    p.part(INK, (q) => { q.rect(4, 8, 11, 10, down(dyeRamp(0x4fa07a), 8, 10)); q.poly([[15, 14], [24, 8], [25, 10], [15, 17]], 0x3f8a68); q.poly([[23, 6], [27, 9], [25, 12], [22, 9]], 0x63b890); });
    p.path([[5, 8], [8, 3], [13, 4], [14, 8]], 0x2f6d52, 1.4);
    for (let i = 0; i < 12; i++) { const t = (i / 12 + f / 4) % 1; p.speck(26 + t * 5 + (i % 3), 11 + t * t * 17, i % 2 ? 0x9fd6ee : 0xe4f6fd); }
  }),
  vun_banh: moving('vun_banh', 'Vụn bánh thả cho cá', 20, 40, 4, 4, (p, f) => {
    p.box(1, 3, 5, 4, 0xe0b070, 0x8a5a2c); for (let i = 0; i < 7; i++) { const t = (i / 7 + f / 4) % 1; p.rect(5 + t * 11, 5 + t * t * 32, 1, 1, i % 2 ? 0xf0cf94 : 0xc98f4a); }
  }),
  // --- Đồ nghề của nhân viên ---
  choi_tre: moving('choi_tre', 'Chổi tre quét sân', 46, 50, 4, 4, (p, f) => {
    const s = [0, 2, 4, 2][f] ?? 0, x = 18 + s * 1.7;
    p.line(6 + s, 1, x, 30, 0x8a6a34, 2.4); p.line(6.5 + s, 1, x + 0.5, 30, 0xc9a45c, 1.2);
    for (let i = 0; i < 15; i++) { const u = i / 14 - 0.4; p.line(x + 1, 29, x + 3 + u * 17 + s * 0.3, 41 + (i % 3) - Math.abs(u) * 3, i % 3 ? 0xa8843f : 0x6f5426, 1); }
    p.rect(x - 1, 28, 5, 1.5, 0xb8463c);
    for (let i = 0; i < 6; i++) p.poly([[31 + s + hash2(i, 1) * 9, 42 + hash2(i, 2) * 5], [33 + s + hash2(i, 1) * 9, 41 + hash2(i, 2) * 5], [34 + s + hash2(i, 1) * 9, 43 + hash2(i, 2) * 5]], ([0xd98a3a, 0x8fae4a, 0xc0653a][i % 3]) as Hex);
  }),
  cay_lau: moving('cay_lau', 'Cây lau nhà và xô nước', 58, 48, 4, 4, (p, f) => {
    const s = [0, 2, 4, 2][f] ?? 0, x = 18 + s * 1.7;
    p.line(6 + s, 1, x, 32, 0x5f7f9c, 2); p.line(6.4 + s, 1, x + 0.4, 32, 0xa9c4d8, 0.8);
    for (let i = 0; i < 9; i++) p.line(x + 1, 31, x - 5 + i * 1.8 + s * 0.4, 41 + (i % 2), i % 2 ? 0xf4f1ea : 0xc9d2d8, 1.6);
    p.rect(x - 2, 30, 6, 2, 0xe0594a);
    for (let i = 0; i < 5; i++) p.veil(x - 8 + i * 5, 43 + (i % 2), 0xdff2fa, 0.6);
    shadow(p, 47, 44, 10, 2);
    p.part(INK, (q) => q.poly([[39, 28], [55, 28], [52, 44], [42, 44]], (u) => (u < 43 ? 0x7fb6e0 : u > 50 ? 0x3f7cb0 : 0x5f9ed0))); p.ellipse(47, 28.5, 7, 1.8, 0xbfe2f2, INK_SOFT);
    p.path([[40, 28], [42, 21], [52, 21], [54, 28]], 0x8e959e, 1);
  }),
  chum_chia_khoa: moving('chum_chia_khoa', 'Chùm chìa khóa đồng', 16, 18, 4, 5, (p, f) => {
    const s = [-1, 0, 1, 0][f] ?? 0;
    p.path([[5, 4], [6, 1.5], [8, 0.8], [10, 1.5], [11, 4], [10, 6.5], [8, 7.2], [6, 6.5], [5, 4]], 0xd8a53c, 1.2);
    for (const [k, c] of [[-3.4, 0xc9963a], [0, 0xe9c05a], [3.4, 0xb8b8c0]] as const) { const x = 8 + k + s; p.line(8 + k * 0.4, 7, x, 15, c as Hex, 1.6); p.rect(x, 12.5, 2, 1, c as Hex); p.rect(x, 14.5, 2, 1, c as Hex); }
  }),
  gay_chi_duong: moving('gay_chi_duong', 'Gậy chỉ đường phát sáng', 18, 34, 4, 3, (p, f) => {
    const on = f % 2 === 0;
    if (on) for (let j = 0; j < 22; j += 0.5) for (let i = 2; i < 16; i += 0.5) { const d = Math.abs(i - 9) / 6; if (d < 1) p.veil(i, j + 1, 0xff8a5a, 0.35 * (1 - d)); }
    p.part(0x7a2320, (q) => q.rect(7, 2, 4, 19, (_, y) => (y % 5 < 1 ? 0xfdf1dc : on ? 0xff6a4a : 0xc8402f))); p.box(7, 21, 4, 10, 0x2c2c36, INK);
  }),
  khay_com: moving('khay_com', 'Khay inox và kẹp gắp bánh', 32, 26, 4, 2, (p, f) => {
    p.part(INK, (q) => q.poly([[2, 14], [27, 14], [24, 20], [5, 20]], (_, y) => (y < 15.5 ? 0xf2f6f8 : y < 18 ? 0xc3ccd3 : 0x98a3ad)));
    for (const [x, c] of [[6, 0xd9964a], [13, 0xe8b05e], [20, 0xd18a40]] as const) { p.ellipse(x + 1, 11.5, 4, 2.6, c as Hex, 0x7a4a20); p.line(x - 1, 10.5, x + 2, 10, 0xf9dca0, 0.6); }
    const k = f === 1 ? 1 : 0; p.line(27, 2 + k, 21, 9, 0xd5dde0, 1.2); p.line(30, 4 + k, 23, 10, 0x9aa4ae, 1.2);
    for (let i = 0; i < 8; i++) p.veil(9 + i * 1.6, 7 - ((f + i) % 4) * 1.6, 0xffffff, 0.45);
  }),
  hop_com: moving('hop_com', 'Hộp cơm trưa', 24, 22, 4, 2, (p, f) => {
    p.box(2, 12, 19, 7.5, down([0x9fd3c8, 0x7dbdb0, 0x5fa396, 0x47857a], 12, 7.5), INK); p.rect(2.8, 11, 17.4, 2, 0xf4f8f6);
    p.ellipse(8, 11, 5, 2.4, 0xfffdf6, INK_SOFT); p.ellipse(15.6, 11, 3.6, 2, 0xc7773c, INK_SOFT); p.rect(17.6, 10, 2, 1.4, 0x6fae52); p.rect(13, 9.4, 1.6, 1, 0xf2c14a);
    p.line(19, 3, 11, 10, 0x9a6234, 1); p.line(21, 4.4, 12.6, 10.4, 0xc08a50, 1);
    for (let i = 0; i < 5; i++) p.veil(6 + i * 1.7, 7.4 - ((f + i) % 4) * 1.6, 0xffffff, 0.45);
  }),
  hop_cuu_thuong: still('hop_cuu_thuong', 'Hộp cứu thương', () => object(24, 20, (p) => {
    p.path([[8, 5], [9, 1.5], [15, 1.5], [16, 5]], 0x8a2f2a, 1.6); p.box(2, 5, 20, 13, down([0xffffff, 0xf4f4f2, 0xe2e4e6, 0xc9ced4], 5, 13), INK);
    p.rect(2.5, 10.5, 19, 0.5, 0xb4bcc4); p.rect(10.5, 7.5, 3, 8, 0xe0382f); p.rect(8, 10, 8, 3, 0xe0382f);
  })),
  con_dau: moving('con_dau', 'Đóng dấu sách thư viện', 30, 26, 4, 2.4, (p, f) => {
    const y = [0, 4, 7, 3][f] ?? 0;
    p.part(INK, (q) => q.poly([[3, 18], [26, 18], [24, 24], [1, 24]], 0xb8544a)); p.poly([[4, 16.5], [14, 17.5], [13, 22.5], [2, 22]], 0xfdf8ea, INK_SOFT); p.poly([[14, 17.5], [25, 16.5], [23.5, 22], [13, 22.5]], 0xf4eeda, INK_SOFT);
    if (f > 1) p.ellipse(19, 19.5, 2.6, 1.4, 0xd9685c);
    p.rect(17, 2 + y, 4, 5, 0x9a6234); p.ellipse(19, 2 + y, 2.6, 2, 0xb87a44, INK_SOFT); p.box(15.5, 7 + y, 7, 3, 0x5a3a24, INK); p.rect(16, 10 + y, 6, 0.8, 0xc8402f);
  }),
  hop_do_nghe: moving('hop_do_nghe', 'Hộp đồ nghề và cờ lê', 50, 44, 4, 4, (p, f) => {
    const a = -0.5 + ([0, 0.25, 0.5, 0.25][f] ?? 0), x = 10, y = 10, dx = Math.cos(a) * 11, dy = Math.sin(a) * 11;
    p.line(x, y, x + dx, y + dy, 0x5a626c, 3); p.line(x, y, x + dx, y + dy, 0xc6d0d8, 1.6); p.ellipse(x + dx, y + dy, 3, 3, 0xaeb8c2, 0x5a626c); p.rect(x + dx, y + dy - 1, 3, 2, 0x5a626c);
    shadow(p, 36, 41, 13, 2);
    p.path([[30, 27], [32, 22], [41, 22], [43, 27]], 0x3a3a42, 1.6); p.box(24, 27, 25, 14, down([0xf07a5a, 0xe0553f, 0xc8402f, 0xa03024], 27, 14), INK); p.rect(24.5, 32, 24, 1, 0x7a2320); p.box(34, 31, 5, 4, 0xe9c46a, INK_SOFT);
  }),
  // --- Buổi lao động ---
  bao_la: moving('bao_la', 'Bao đựng lá khô', 34, 34, 4, 3, (p, f) => {
    const jute = dyeRamp(0xd9b678), w = f % 2;
    shadow(p, 17, 31, 13, 2);
    p.part(INK, (q) => { q.poly([[5, 6], [27, 6], [30 + w, 20], [27, 31], [6, 31], [3 - w, 20]], (x, y) => (x < 9 ? jute[1] : x > 24 ? jute[4] : (Math.floor(x) + Math.floor(y / 2)) % 5 ? jute[2] : jute[3]) as Hex); });
    p.ellipse(16, 6, 11, 3, 0x7a5a34, INK_SOFT); p.rect(9, 18, 14, 0.8, jute[4] as Hex); p.rect(8, 24, 16, 0.8, jute[4] as Hex);
    for (let i = 0; i < 7; i++) leaf(p, 8 + i * 2.6, 4 + hash2(i, 1) * 3, i);
  }),
  ky_hot: moving('ky_hot', 'Kỳ hốt lá', 44, 46, 4, 4, (p, f) => {
    const s = [0, 2, 4, 2][f] ?? 0, x = 16 + s * 1.7;
    p.line(6 + s, 1, x, 28, 0x5f7f9c, 2.2); p.line(6.4 + s, 1, x + 0.4, 28, 0xa9c4d8, 0.8);
    p.part(INK, (q) => q.poly([[x - 5, 27], [x + 8, 27], [x + 15, 40], [x - 3, 40]], (_, y) => (y < 29 ? 0x8fc99a : y < 36 ? 0x5fa873 : 0x458a5c)));
    for (let i = 0; i < 6; i++) leaf(p, x + hash2(i, 1) * 10, 33 + hash2(i, 2) * 5, i);
    for (let i = 0; i < 4; i++) leaf(p, x + 14 + ((i * 3 + f * 2) % 9), 26 - ((i * 4 + f * 3) % 11), i + 2);
  }),
  keo_tia: moving('keo_tia', 'Kéo tỉa cây', 26, 24, 4, 5, (p, f) => {
    const open = [4, 2, 0, 2][f] ?? 0;
    p.line(3, 13 - open, 13, 12, 0xd9574a, 2.4); p.line(3, 13 + open, 13, 12, 0xa83a34, 2.4);
    p.poly([[12, 11], [24, 9 - open], [24, 11 - open], [13, 13]], 0xe6edf1, INK_SOFT); p.poly([[12, 13], [24, 13 + open], [24, 15 + open], [13, 11]], 0xb9c6d0, INK_SOFT); p.ellipse(13, 12, 1.4, 1.4, 0x5a626c);
    for (let i = 0; i < 3; i++) p.rect(18 + i * 2.4, 14 + ((i * 3 + f * 2) % 9), 1.5, 1, i % 2 ? 0x8fc86a : 0x5f9f4a);
  }),
  khan_lau: moving('khan_lau', 'Khăn lau và bọt xà phòng', 24, 14, 4, 4, (p, f) => {
    const x = 5 + ([0, 2, 5, 3][f] ?? 0), blue = dyeRamp(0x5f9fd8);
    p.part(INK_SOFT, (q) => q.poly([[x - 3, 6], [x + 5, 4], [x + 9, 7], [x + 6, 10], [x - 2, 10]], (_, y) => (y < 6 ? blue[0] : y < 8 ? blue[2] : blue[3]) as Hex));
    for (let i = 0; i < 5; i++) p.speck(2 + hash2(i, 6) * 19, 9 + hash2(i, 7) * 3, (i + f) % 3 ? 0xeaf6fc : 0xbfe2f2);
    if (f % 2) { p.rect(21, 3, 1, 3, 0xfffbe6); p.rect(20, 4, 3, 1, 0xfffbe6); }
  }),
  // Cán dài: bông lau ở trên cùng, tay cầm gần cuối cán.
  cay_lau_kinh: moving('cay_lau_kinh', 'Cây lau kính cán dài', 26, 78, 4, 3, (p, f) => {
    const s = [-3, 0, 3, 0][f] ?? 0, x = 11 + s;
    p.line(10, 77, x, 9, 0x5a6f84, 2.2); p.line(10.4, 77, x + 0.4, 9, 0xc6d6e2, 0.8);
    p.part(INK, (q) => { q.rect(x - 8, 5, 17, 4, 0x3f7cb0); q.rect(x - 8, 2, 17, 3.5, 0xf4efe2); }); p.rect(x - 8, 3.5, 17, 1, 0xd9d2c0);
    for (let i = 0; i < 6; i++) p.speck(x - 9 + hash2(i, 3) * 19, 10 + ((hash2(i, 4) * 16 + f * 4) % 16), i % 2 ? 0xeaf6fc : 0xa9d6ec);
  }),
  coc_nuoc: still('coc_nuoc', 'Cốc nước', () => object(9, 11, (p) => { p.poly([[1, 1], [7, 1], [6, 9], [2, 9]], 0xd8f0f8, INK_SOFT); p.rect(2, 4, 4, 4, 0x8fd0ea); p.rect(2.5, 2, 1, 6, 0xffffff); })),
  ong_nghiem: moving('ong_nghiem', 'Ống nghiệm đổi màu', 12, 22, 4, 3, (p, f) => {
    p.poly([[3, 3], [8, 3], [8, 16], [5.5, 19], [3, 16]], (_, y) => (y < 9 ? 0xeaf6fa : ([0x8fd070, 0x9ad478, 0xa8d880, 0x9ad478][f] ?? 0x8fd070)) as Hex, INK_SOFT);
    for (let i = 0; i < 3; i++) p.speck(4 + i * 1.4, 15 - ((f * 1.6 + i * 2) % 6), 0xffffff);
  }),
};
/** Đống lá quét dồn, cao dần theo `size` 1–4. */
export const paintLeafPile = (size: number): Px => object(58, 34, (p) => {
  const w = 9 + size * 4.6, h = 4 + size * 5, hill = (t: number): number => h * Math.pow(Math.max(0, 1 - t * t), 0.8);
  shadow(p, 29, 30, w + 2, 3);
  // Gò lá tròn, mép lô nhô vì từng cụm lá đè lên nhau.
  p.part(INK_SOFT, (q) => { for (let t = -1; t <= 1.001; t += 1.6 / w) { const x = 29 + t * w, top = hill(t) + hash2(Math.round(t * 40) + 60, 9) * 2; q.ellipse(x, 29 - top / 2, 2.6, Math.max(1.6, top / 2 + 0.8), (_, y) => (y < 30 - hill((x - 26) / w) * 0.72 && x < 33 ? 0xe9b257 : y > 26.5 ? 0x9a5a2c : x > 29 + w * 0.42 ? 0xb56a30 : 0xd08a3c) as Hex); } });
  for (let i = 0; i < size * 16; i++) { const t = (hash2(i, 11) * 2 - 1) * 0.92; leaf(p, 28 + t * w, 28 - hash2(i, 12) * hill(t) * 0.94, i); }
  for (let i = 0; i < 4; i++) leaf(p, 29 + (i % 2 ? 1 : -1) * (w + 1 + hash2(i, 13) * 3) - 1, 29 + hash2(i, 14) * 2, i);
});
/** Vài chiếc lá rụng rải rác, chưa ai quét tới. */
export const paintLeafLitter = (kind: number): Px => object(22, 10, (p) => { for (let i = 0; i < 4; i++) leaf(p, 3 + hash2(i, kind + 20) * 15, 3 + hash2(i, kind + 30) * 5, i + kind); }, { outline: false });
/** Bao lá đã buộc miệng, xếp cạnh cổng chờ xe rác. */
export const paintTiedSack = (): Px => object(24, 30, (p) => {
  const jute = dyeRamp(0xd9b678);
  shadow(p, 12, 27, 10, 2);
  p.part(INK, (q) => { q.poly([[9, 8], [15, 8], [21, 16], [20, 27], [4, 27], [3, 16]], (x, y) => (x < 7 ? jute[1] : x > 17 ? jute[4] : (Math.floor(x) + Math.floor(y / 2)) % 5 ? jute[2] : jute[3]) as Hex); q.poly([[8, 2], [16, 2], [14, 7], [10, 7]], jute[1] as Hex); });
  p.rect(9, 7, 6, 1.5, 0xb8463c); p.rect(6, 20, 12, 0.8, jute[4] as Hex);
});

/** Phần chìm xuống dưới người: ghế vẽ trước, người ngồi lên trên. */
export const UNDER: ReadonlySet<ToolId> = new Set(['ghe_nhua', 'bai_cham', 'sap_truyen', 'xe_di', 'hinh_bang', 'xe_khoa']);

/** Bảng tin có mái ngói cạnh cột cờ. */
export const paintNoticeBoard = (): Px => object(76, 92, (p) => {
  shadow(p, 38, 88, 32, 3);
  for (const x of [10, 62]) p.box(x, 8, 4, 80, down(R.wood, 8, 80), INK);
  p.box(5, 15, 66, 44, down([0x5f9f7c, 0x4f8a6f, 0x457c63, 0x3a6a55], 15, 44), INK);
  p.part(INK, (q) => q.poly([[1, 12], [11, 3], [65, 3], [75, 12]], (x, y) => (y > 10 ? 0x9c4636 : (Math.floor(x / 4) + Math.floor(y / 3)) % 2 ? 0xd06a50 : 0xc0573f)));
  p.box(11, 17, 54, 13, 0xfff3cf, 0x8a6a48); caption(p, 'BẢNG TIN', 12, 16.5, 52, 12, 0xb8342b);
  for (const [x, v, w, h, c, pin] of [[9, 28, 15, 19, 0xfdfbf4, 0xe0483a], [27, 29, 21, 13, 0xfdf0b8, 0x3f76ac], [51, 28, 16, 17, 0xd6ebf5, 0xe0483a], [28, 44, 12, 9, 0xf9d5de, 0x5f9f4a], [43, 45, 9, 8, 0xfdfbf4, 0xe0a030], [10, 49, 12, 5, 0xd9efc9, 0xe0483a]] as const) {
    const y = v + 3.5; p.box(x, y, w, h, c as Hex, 0xa89c88);
    for (let j = 3; j < h - 1; j += 2) p.rect(x + 2, y + j, w - 4 - (j % 4), 0.5, 0x7f93a0);
    p.ellipse(x + w / 2, y + 0.8, 0.9, 0.9, pin as Hex);
  }
});
/** Bồn rửa tay ốp gạch, hai vòi. */
export const paintWashTrough = (): Px => object(74, 34, (p) => {
  shadow(p, 37, 31, 34, 2);
  p.part(INK, (q) => q.rect(4, 12, 66, 19, (x, y) => (x % 6 < 0.6 || y % 6 < 0.6 ? 0xbfd6e1 : (Math.floor(x / 6) + Math.floor(y / 6)) % 5 === 0 ? 0x9fcbe0 : 0xeaf4f8)));
  p.box(2, 8, 70, 5, 0xc6d0d8, INK); p.rect(5, 9, 64, 2, 0x8fd0ea); p.rect(10, 9, 14, 0.5, 0xffffff); p.rect(44, 10, 12, 0.5, 0xffffff);
  p.ellipse(37, 7, 3, 1.6, 0xf2a9bd, 0xb8657c);
  for (const x of [20, 54]) p.part(INK_SOFT, (q) => { q.rect(x - 1, 3, 2.5, 6, 0xb4bdc6); q.rect(x - 1, 3, 6.5, 2, 0xcfd6dc); q.rect(x + 4, 4, 1.5, 2.5, 0xb4bdc6); q.rect(x - 2, 1.5, 4.5, 1.5, 0xd9483e); });
});
/** Cột bóng rổ di động, rổ quay sang phải. */
export const paintHoop = (): Px => object(46, 92, (p) => {
  shadow(p, 14, 88, 14, 3);
  p.box(3, 80, 24, 8, down(dyeRamp(0x4f86b8), 80, 8), INK);
  p.box(12, 22, 4, 60, R.metal[1], INK_SOFT); p.line(14, 26, 22, 22, 0x8e959e, 2);
  p.box(21, 4, 5, 28, 0xfdfcf8, INK); p.rect(22, 14, 3, 10, 0xe0453a);
  p.rect(26, 24, 15, 2, 0xe0552f);
  for (let i = 0; i < 5; i++) p.line(27 + i * 3.4, 26, 29 + i * 2.4, 37, 0xf7f8fa); for (const y of [30, 34]) p.rect(28, y, 11, 0.5, 0xf7f8fa);
});
/** Bóng rổ cam, bốn khung lăn. */
export const paintBasketball = (f: number): Px => object(9, 9, (p) => { p.ellipse(4.5, 4.5, 3.8, 3.8, (x, y) => (x + y < 7 ? 0xf59a4e : 0xdc7430) as Hex, 0x5a3022); const a = f * 0.785; p.line(4.5 - Math.cos(a) * 3, 4.5 - Math.sin(a) * 3, 4.5 + Math.cos(a) * 3, 4.5 + Math.sin(a) * 3, 0x6a3420, 0.5); p.line(4.5 + Math.sin(a) * 3, 4.5 - Math.cos(a) * 3, 4.5 - Math.sin(a) * 3, 4.5 + Math.cos(a) * 3, 0x6a3420, 0.5); }, { outline: false });
/** Ba kiểu tay của trò oẳn tù tì: búa, bao, kéo. */
export const paintHandSign = (kind: number): Px => object(20, 20, (p) => {
  const skin: Hex = 0xf3bf92, line: Hex = 0x8a4a34;
  p.ellipse(10, 9, 9, 8, 0xfffdf6, INK_SOFT); p.poly([[8, 16], [13, 16], [10, 19]], 0xfffdf6);
  if (kind === 0) p.ellipse(10, 9, 4.6, 4, skin, line);
  else if (kind === 1) { p.box(6, 7, 8, 7, skin, line); for (let i = 0; i < 4; i++) p.box(6 + i * 2.1, 3, 1.6, 5, skin, line); }
  else { p.line(9, 9, 6, 3, line, 3); p.line(11, 9, 14, 3, line, 3); p.line(9, 9, 6, 3, skin, 1.6); p.line(11, 9, 14, 3, skin, 1.6); p.ellipse(10, 11, 4, 3, skin, line); }
});

/** Ghế nhựa của trường: mỗi lớp một màu cho khỏi lẫn. */
export const STOOL_COLORS: readonly Hex[] = [0x4a8fd6, 0xe0594a, 0x46a874, 0xe9a93c];
export const STOOL = { w: 20, h: 18, seat: 13 } as const;
function stoolAt(p: Px, cx: number, base: number, color: Hex): void {
  const ramp = dyeRamp(color), top = base - STOOL.seat;
  // Bốn chân choãi, ở giữa khoét rỗng; mặt ghế bo tròn có lỗ thoát nước.
  p.part(INK, (q) => { q.poly([[cx - 6, top + 2], [cx + 6, top + 2], [cx + 8, base], [cx + 4, base], [cx + 3, top + 7], [cx - 3, top + 7], [cx - 4, base], [cx - 8, base]], (x) => (x < cx - 3 ? ramp[1] : x > cx + 3 ? ramp[3] : ramp[2]) as Hex); });
  p.part(INK, (q) => q.poly([[cx - 7, top], [cx - 5, top - 2], [cx + 5, top - 2], [cx + 7, top], [cx + 7, top + 2], [cx - 7, top + 2]], (_, y) => (y < top + 0.6 ? ramp[0] : ramp[1]) as Hex));
  p.rect(cx - 2, top - 1, 4, 1, ramp[2] as Hex); p.rect(cx - 6, top + 1.5, 12, 0.5, ramp[3] as Hex);
}
export const paintStool = (color: number): Px => object(STOOL.w, STOOL.h, (p) => { shadow(p, 10, 16, 9, 1.5); stoolAt(p, 10, 16, STOOL_COLORS[color] ?? 0x4a8fd6); });
/** Chồng ghế úp vào nhau ở cuối lớp. */
export const STACK_MAX = 12;
export const paintStoolStack = (color: number, count: number): Px => object(STOOL.w, STOOL.h + STACK_MAX * 3, (p) => {
  const base = STOOL.h + STACK_MAX * 3 - 2; shadow(p, 10, base, 9, 1.5);
  for (let i = 0; i < count; i++) stoolAt(p, 10, base - i * 3, STOOL_COLORS[color] ?? 0x4a8fd6);
});
/** Ghế gỗ của thầy cô, nhìn nghiêng; cất thì lồng chồng lên nhau. */
export const WOOD_CHAIR = { w: 28, h: 38, step: 4 } as const;
export const paintWoodChair = (dir: 1 | -1, count = 1): Px => object(WOOD_CHAIR.w, WOOD_CHAIR.h + (count - 1) * WOOD_CHAIR.step, (p) => { for (let i = 0; i < count; i++) chairSide(p, 5, WOOD_CHAIR.h - 3 + (count - 1 - i) * WOOD_CHAIR.step, dir, R.wood); });
/** Biển lớp: tấm gỗ viền đỏ gắn trên cán tre, chữ viết sau bằng phông VT323. */
export const CLASS_SIGN = { w: 32, h: 66, board: 17 } as const;
export const paintClassSign = (): Px => object(CLASS_SIGN.w, CLASS_SIGN.h, (p) => {
  p.box(15, 16, 2, 49, 0xc69a5c, INK_SOFT); for (const y of [28, 40, 52]) p.rect(15, y, 2, 1, 0x9a7340);
  p.box(1, 1, 29, CLASS_SIGN.board, (_, y) => (y < 3 ? 0xe2574a : 0xc8402f) as Hex, INK); p.rect(3, 3, 25, CLASS_SIGN.board - 4, (x, y) => (x + y > 38 ? 0xfaf0d6 : 0xfffaea) as Hex);
});
/** Trống báo giờ của trường: tang gỗ mít sơn đỏ đã bạc màu, mặt da quay về phía người đánh. */
export const paintSchoolDrum = (): Px => object(66, 62, (p) => {
  const r = dyeRamp(0xa8402f);
  shadow(p, 35, 57, 24, 3);
  for (const x of [22, 50]) { p.path([[x - 6, 57], [x + 4, 40]], 0x6a4a2e, 3); p.path([[x + 6, 57], [x - 4, 40]], 0x7a5a36, 3); }
  p.path([[18, 52], [54, 52]], 0x6a4a2e, 2);
  p.part(INK, (q) => q.poly([[12, 9], [34, 5], [57, 9], [60, 26], [57, 43], [34, 47], [12, 43]], (x, y) => { const v = (y - 26) / 21; return (Math.abs(x - 12) % 7 === 0 ? r[3] : hash2(Math.round(x), Math.round(y / 2)) > 0.93 ? 0xc99a6a : v < -0.45 ? r[0] : v < 0.25 ? r[1] : r[2]) as Hex; }));
  p.ellipse(12, 26, 6, 17, 0xf6e6c2, INK); p.ellipse(12, 26, 3, 8, 0xdcc08a);
  for (let i = 0; i < 9; i++) { const v = -0.92 + i * 0.23; p.dot(18.5 + (1 - v * v) * 1.5, 26 + v * 18, 0xe0b84a); p.dot(55 + (1 - v * v) * 2, 26 + v * 18, 0xe0b84a); }
  p.ellipse(38, 24, 3, 4, 0x3a3a42, INK_SOFT); p.ellipse(38, 24, 1.4, 2.4, r[1] as Hex);
});
