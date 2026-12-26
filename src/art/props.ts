import type { PropId } from '../data/moments';
import { caption } from './library/glyphs';
import { BIKE_COLORS, paintBicycle } from './vehicles';
import { INK, INK_SOFT, R, clip, down, dyeRamp, object, shadow, still, type LibraryItem } from './library/kit';
import { hash2, type Hex, type Px } from './px';

/** Đồ dùng trong các cảnh sinh hoạt: cầm trên tay, đặt trước mặt hoặc cạnh người. */
const one = (id: PropId, label: string, w: number, h: number, draw: (p: Px) => void): LibraryItem => still(id, label, () => object(w, h, draw));
const many = (id: PropId, label: string, w: number, h: number, frames: number, fps: number, draw: (p: Px, f: number) => void): LibraryItem => clip(id, label, frames, fps, (f) => object(w, h, (p) => draw(p, f)));
const book = (p: Px, x: number, y: number, w: number, c: Hex): void => { p.box(x, y, w, 2.5, c, INK_SOFT); p.rect(x + 1, y + 1, w - 2, 0.5, 0xfdf8ea); };
const sheet = (p: Px, x: number, y: number, w: number, h: number): void => { p.box(x, y, w, h, 0xfdfbf4, 0xa89c88); for (let j = 2; j < h - 1; j += 1.5) p.rect(x + 1.5, y + j, w - 3 - (j % 3), 0.5, 0x8fa3b0); };

export const PROPS: Readonly<Record<PropId, LibraryItem>> = {
  dien_thoai: many('dien_thoai', 'Điện thoại', 12, 16, 4, 2, (p, f) => { p.box(3, 2, 6, 11, 0x2c2c36, INK); p.rect(2, 3, 1, 9, 0xcfe9f5); p.rect(9, 3, 1, 9, 0xcfe9f5); p.rect(3.5, 3, 5, 9, [0x9fd6ee, 0xb8e4f4, 0xffffff, 0x9fd6ee][f] as Hex); p.rect(4.5, 6, 3, 3, 0xf2a3bd); }),
  tai_nghe_day: many('tai_nghe_day', 'Tai nghe dây chia đôi', 22, 36, 4, 2, (p, f) => {
    p.path([[3, 13], [5, 21], [10, 25], [16, 21], [18, 13]], 0xfdfbf4, 1); p.path([[10, 25], [10, 30]], 0xfdfbf4, 1); p.box(8, 29, 5, 6, 0x2c2c36, INK); p.rect(2, 11, 2, 2.5, 0xf4f1ea); p.rect(17, 11, 2, 2.5, 0xf4f1ea);
    const y = 6 - f; p.rect(11, y, 1, 4, 0x4a7fb8); p.ellipse(10.5, y + 4, 1.5, 1.1, 0x4a7fb8);
  }),
  hop_sua: one('hop_sua', 'Hộp sữa và mẩu giấy', 16, 14, (p) => { p.box(2, 3, 6, 9, down([0xffffff, 0xeaf4fb, 0xcfe4f2, 0xa9cbe0], 3, 9), INK); p.rect(2.5, 6, 5, 2.5, 0x4a8fd6); p.line(6.5, 3, 8.5, 0, 0xe0594a, 0.8); p.poly([[9, 7], [14, 6], [15, 11], [10, 12]], 0xfff0a8, 0xb89a4a); p.rect(11, 8.5, 2, 1, 0xe2607a); }),
  chong_vo: one('chong_vo', 'Chồng vở cao', 18, 26, (p) => { p.part(INK_SOFT, (q) => { for (let i = 0; i < 9; i++) { const x = 2 + hash2(i, 3) * 2, y = 22 - i * 2.5; q.rect(x, y, 13, 2.5, 0xfdf8ea); q.rect(x, y, 13, 1.5, [0x5f9ed0, 0xe0705f, 0x6fb36a, 0xf2c14a, 0x9a80c4][i % 5] as Hex); } }); }),
  giay_but: many('giay_but', 'Tờ kiểm điểm và bút', 18, 18, 4, 3, (p, f) => { sheet(p, 2, 5, 11, 11); p.rect(4, 6, 6, 0.8, 0xc0392f); const x = 5 + ([0, 1.5, 3, 1][f] ?? 0); p.line(x, 11, x + 4, 5, 0x2f6fb0, 1.2); }),
  to_giay: one('to_giay', 'Tờ đề thi', 14, 16, (p) => sheet(p, 2, 2, 10, 12)),
  phieu_to: many('phieu_to', 'Phiếu trắc nghiệm và bút chì', 20, 14, 4, 3, (p, f) => { p.box(2, 4, 13, 8, 0xfff0f2, 0xb8707c); for (let i = 0; i < 15; i++) p.rect(3.5 + (i % 5) * 2.3, 5.5 + Math.floor(i / 5) * 2, 1, 1, hash2(i, 7) < 0.5 ? 0x3a3a42 : 0xf2b8c0); const x = 7 + ([0, 1, 2, 1][f] ?? 0); p.line(x, 8, x + 5, 2, 0xe8a93a, 1.3); p.rect(x + 4.5, 1, 1.5, 1.5, 0xf2a3bd); }),
  tui_bong: one('tui_bong', 'Túi lưới đựng bóng', 26, 28, (p) => { p.path([[12, 1], [8, 8], [5, 14]], 0x3a6a55, 1.2); p.path([[12, 1], [17, 8], [21, 14]], 0x3a6a55, 1.2); for (const [x, y, c] of [[9, 13, 0xf59a4e], [17, 13, 0xfdfbf4], [8, 20, 0xfdfbf4], [16, 21, 0xf59a4e]] as const) { p.ellipse(x, y, 4.6, 4.6, c as Hex, INK_SOFT); p.rect(x - 1.5, y - 1.5, 2.5, 2.5, c === 0xfdfbf4 ? 0x3a3a42 : 0xc8642c); } p.path([[5, 13], [3, 19], [6, 26], [19, 26], [22, 19], [21, 13]], 0x3a6a55, 0.8); for (const [a, b, c, d] of [[5, 13, 17, 26], [10, 10, 21, 22], [21, 13, 9, 26], [16, 10, 4, 22]] as const) p.line(a, b, c, d, 0x3f7f64, 0.5); }),
  co_dai: many('co_dai', 'Nhổ cỏ dại', 28, 14, 4, 3, (p, f) => { for (let i = 0; i < 9; i++) { const x = 2 + i * 2.6; p.line(x, 12, x + hash2(i, 1) * 3 - 1.5, 6 + hash2(i, 2) * 3, i % 2 ? 0x5f9a4a : 0x7fb85a, 1); } const y = [8, 6, 3, 5][f] ?? 8; p.path([[4, y], [6, y - 3], [8, y]], 0x6fae52, 1.2); p.rect(5, y, 2, 2, 0x8a6238); p.poly([[20, 12], [26, 12], [24, 9], [21, 9]], 0x8fae5a, INK_SOFT); }),
  cuon_bang: many('cuon_bang', 'Cuộn băng gạc', 18, 14, 4, 2, (p, f) => { p.ellipse(5, 7, 3.6, 3.6, 0xfdfbf4, 0xa8a49c); p.ellipse(5, 7, 1.2, 1.2, 0xd9d4c8); p.path([[7, 9], [11, 10 + (f % 2)], [16, 9]], 0xfdfbf4, 2); p.rect(13, 9, 2, 1, 0xe0594a); }),
  binh_nuoc: many('binh_nuoc', 'Bình nước đang hứng', 12, 22, 4, 5, (p, f) => { p.rect(5.5, 0, 1, 9, 0xbfe6f6); p.box(2, 8, 7, 12, 0xd8f0f8, INK_SOFT); const h = 3 + f * 1.6; p.rect(3, 19 - h, 5, h, 0x7fc4e6); p.rect(3, 9, 1, 9, 0xffffff); p.speck(7, 7, 0xe4f6fd); }),
  but_thuoc: one('but_thuoc', 'Bút và thước kẻ', 16, 8, (p) => { p.line(1, 5, 14, 2, 0xf2c14a, 2); for (let i = 0; i < 6; i++) p.rect(2 + i * 2.2, 4.5 - i * 0.5, 0.5, 1, 0x6a4a1a); p.line(3, 7, 11, 6, 0x2f6fb0, 1.2); }),
  gap_giay: many('gap_giay', 'Hũ sao giấy và máy bay giấy', 26, 16, 4, 2, (p, f) => { p.box(2, 5, 8, 9, 0xe0f2f8, INK_SOFT); for (let i = 0; i < 9; i++) p.ellipse(3.8 + (i % 3) * 2.2, 12.5 - Math.floor(i / 3) * 2, 1, 1, [0xf2a3bd, 0xf2c14a, 0x7fc4e6, 0x9fd070][i % 4] as Hex); p.box(3, 3, 6, 2, 0xe0705f, INK_SOFT); const y = f % 2; p.poly([[13, 10 - y], [25, 6 - y], [18, 13 - y]], 0xfdfbf4, INK_SOFT); p.line(17, 10 - y, 25, 6 - y, 0xb8c4cc, 0.8); }),
  vo_ve: many('vo_ve', 'Vở vẽ hình nguệch ngoạc', 20, 14, 4, 3, (p, f) => { p.box(1, 3, 16, 10, 0xfdfbf4, 0xa89c88); p.line(9, 3, 9, 13, 0xd9cdb8, 0.6); p.ellipse(13, 7, 2.2, 2, 0xfdfbf4, 0x3a5a8a); p.dot(12, 7, 0x3a5a8a); p.dot(14, 7, 0x3a5a8a); p.path([[3, 10], [5, 6], [7, 10]], 0xe0594a, 0.8); if (f > 1) p.path([[11, 11], [13, 12], [15, 11]], 0x3a5a8a, 0.8); p.line(14 + (f % 2), 11, 18, 5, 0x3a3a42, 1); }),
  xe_dap: still('xe_dap', 'Xe đạp dắt bộ', () => paintBicycle(BIKE_COLORS[1] ?? 0x5f93c4, 0)),
  chan_khan: one('chan_khan', 'Chăn mỏng và khăn chườm', 62, 34, (p) => {
    p.part(INK, (q) => q.poly([[2, 9], [33, 8], [35, 14], [34, 27], [1, 28], [0, 18]], (x, y) => (x > 30 ? 0xf4f8fa : [0xa9d3ec, 0x96c6e4, 0x7fb4d8][Math.min(2, Math.floor((y - 8) / 7))] as Hex)));
    p.box(44, 12, 4, 11, 0xffffff, 0x9fb8c8); p.rect(45, 14, 1, 7, 0xd8e8f0);
    p.path([[8, 11], [10, 18], [8, 26]], 0x6fa3c8, 0.8); p.path([[20, 10], [18, 18], [21, 26]], 0x6fa3c8, 0.8);
  }),
  ba_lo_mo: many('ba_lo_mo', 'Ba lô mở tung', 32, 24, 4, 3, (p, f) => { shadow(p, 13, 22, 11, 1.5); p.part(INK, (q) => q.poly([[4, 8], [21, 8], [23, 21], [3, 21]], down(dyeRamp(0x4a7fb8), 8, 13))); p.ellipse(12.5, 8, 8.5, 2.6, 0x22344e, INK); book(p, 6, 4 - (f % 2), 9, 0xe0705f); p.rect(8, 14, 9, 5, 0x3a6699); p.box(24, 17, 7, 4, 0xf2c14a, INK_SOFT); p.poly([[25, 14], [31, 13], [31, 16], [26, 17]], 0xfdfbf4, INK_SOFT); }),
  vo_roi: one('vo_roi', 'Vở rơi tung tóe', 44, 14, (p) => { for (const [x, y, c, s] of [[2, 8, 0x5f9ed0, 1], [13, 3, 0xe0705f, -1], [22, 9, 0xfdfbf4, 1], [32, 5, 0x6fb36a, -1]] as const) p.poly([[x, y + s], [x + 9, y - s], [x + 10, y + 3 - s], [x + 1, y + 3 + s]], c as Hex, INK_SOFT); p.poly([[17, 9], [22, 7], [23, 10]], 0xfdfbf4, INK_SOFT); }),
  co_ve: many('co_ve', 'Cọ vẽ và bảng pha màu', 24, 26, 4, 3, (p, f) => { const y = [0, 2, 4, 2][f] ?? 0; p.line(12, 13, 20, 3 + y, 0x9a6234, 1.6); p.rect(19, 2 + y, 3, 2.5, 0xe0594a); }),
  not_nhac: many('not_nhac', 'Nốt nhạc bay lên', 26, 30, 6, 5, (p, f) => { for (const [i, c] of [0x4a7fb8, 0xe0705f, 0x6fae52].entries()) { const t = (i / 3 + f / 6) % 1, x = 6 + i * 6 + Math.sin(t * 6) * 2, y = 26 - t * 22; p.ellipse(x, y, 1.7, 1.3, c as Hex); p.rect(x + 1, y - 5, 0.8, 5, c as Hex); p.rect(x + 1, y - 5, 3, 1, c as Hex); } }),
  giay_mau: many('giay_mau', 'Hoa giấy dán bảng', 34, 22, 4, 2, (p, f) => { for (const [i, c] of [0xf2a3bd, 0xf2c14a, 0x7fc4e6, 0x9fd070].entries()) { if (i > f) break; const x = 5 + i * 8, y = 8 + (i % 2) * 5; for (let k = 0; k < 5; k++) p.ellipse(x + Math.cos(k * 1.26) * 2.4, y + Math.sin(k * 1.26) * 2.4, 1.6, 1.6, c as Hex); p.ellipse(x, y, 1.2, 1.2, 0xfff6dc); } }),
  gia_dien_thoai: many('gia_dien_thoai', 'Điện thoại gắn giá quay', 18, 38, 2, 2, (p, f) => { shadow(p, 9, 35, 7, 1.5); p.line(9, 14, 3, 35, 0x3a3a42, 1.4); p.line(9, 14, 15, 35, 0x3a3a42, 1.4); p.line(9, 12, 9, 34, 0x5a5a66, 1.2); p.box(5, 1, 8, 12, 0x2c2c36, INK); p.rect(6, 2, 6, 10, 0xb8e4f4); if (f) p.rect(10.5, 3, 1, 1, 0xe0382f); }),
  but_long: many('but_long', 'Bút dạ viết lên áo', 16, 14, 4, 3, (p, f) => { const x = [0, 1.5, 3, 1.5][f] ?? 0; p.line(2 + x, 8, 9 + x, 4, 0x2f4fa0, 2); p.rect(1 + x, 8, 1.5, 1, 0x1f2f70); p.path([[2, 11], [5, 10], [7, 12], [10, 10]], 0x3f5fc0, 0.8); }),
  la_bai: many('la_bai', 'Bộ bài nhiều màu', 34, 16, 4, 2, (p, f) => { shadow(p, 17, 13, 14, 2); for (const [i, c] of [0xe0483a, 0xf2c14a, 0x4a9f5a, 0x4a7fc8].entries()) p.poly([[6 + i * 5, 6 + (i % 2) * 2], [11 + i * 5, 5 + (i % 2) * 2], [13 + i * 5, 10 + (i % 2) * 2], [8 + i * 5, 11 + (i % 2) * 2]], c as Hex, 0xfdfbf4); const k = f % 4; p.poly([[14 + k, 2], [19 + k, 1], [20 + k, 5], [15 + k, 6]], [0xe0483a, 0x4a7fc8, 0xf2c14a, 0x4a9f5a][k] as Hex, 0xfdfbf4); }),
  ban_co: many('ban_co', 'Bàn cờ vua', 40, 26, 2, 0.6, (p, f) => { p.box(17, 14, 6, 10, 0xb4aca0, INK); p.part(INK, (q) => q.poly([[8, 7], [33, 7], [37, 14], [4, 14]], (x, y) => ((Math.floor((x - 4) / 4) + Math.floor((y - 7) / 2)) % 2 ? 0x7a5a40 : 0xf0dfba))); for (const [x, y, c] of [[11, 6, 0xfdfbf4], [16, 5, 0xfdfbf4], [25 - f * 3, 7, 0x3a3a42], [30, 6, 0x3a3a42]] as const) { p.rect(x, y - 1, 2, 4, c as Hex); p.ellipse(x + 1, y - 1.5, 1.3, 1.3, c as Hex, INK_SOFT); } }),
  ao_khoac_cam: one('ao_khoac_cam', 'Áo khoác cho mượn', 20, 24, (p) => { p.part(INK, (q) => { q.poly([[4, 3], [15, 3], [17, 8], [15, 21], [4, 21], [2, 8]], down(dyeRamp(0x3f6fb0), 3, 18)); }); p.line(9.5, 4, 9.5, 20, 0xe6ebf0, 1); p.rect(5, 2, 9, 2, 0xe9e2d2); p.rect(4, 14, 11, 1, 0x2f5488); }),
  de_cuong: many('de_cuong', 'Đề cương mở vội', 18, 14, 4, 6, (p, f) => { p.poly([[1, 4], [8, 6], [8, 12], [1, 10]], 0xfdfbf4, INK_SOFT); p.poly([[8, 6], [16, 4], [16, 10], [8, 12]], 0xf4eeda, INK_SOFT); p.rect(3, 6, 4, 0.6, 0xf2c14a); p.rect(3, 8, 3, 0.6, 0x8fa3b0); p.rect(10, 7, 4, 0.6, 0xe0594a); if (f % 2) p.poly([[8, 6], [12, 2], [14, 5], [8, 10]], 0xfdf8ea, INK_SOFT); }),
  tap_de: many('tap_de', 'Bài tập nhóm trải ra', 34, 14, 2, 1, (p, f) => { sheet(p, 2, 3, 12, 9); p.box(16, 4, 15, 8, 0xd8ecc8, 0x7a9a5a); p.path([[18, 10], [21, 6], [25, 9 - f], [29, 6]], 0xc0453a, 1); }),
  hinh_bang: many('hinh_bang', 'Xoá hình vẽ bậy trên bảng', 50, 44, 6, 3, (p, f) => {
    // Mặt mèo vẽ phấn mất dần từ phía tay cầm giẻ sang, mỗi nét lau lại để lọt bụi phấn.
    const gone = 11 + f * 5, chalk = (x: number, y: number, c: Hex) => { if (x > gone) p.rect(x, y, 1, 1, c); };
    for (let a = 0; a < 44; a++) chalk(Math.round(28 + Math.cos(a / 7) * 12), Math.round(14 + Math.sin(a / 7) * 9), 0xfdfbf4);
    for (const [x, y] of [[18, 6], [18, 4], [19, 2], [21, 3], [23, 5], [33, 5], [35, 3], [37, 2], [38, 4], [38, 6]] as const) chalk(x, y, 0xfdfbf4);
    for (const [x, y] of [[23, 11], [23, 12], [24, 11], [32, 11], [32, 12], [33, 11]] as const) chalk(x, y, 0xf9cf4a);
    for (const [x, y] of [[25, 16], [26, 17], [27, 17], [28, 16], [29, 17], [30, 17], [31, 16]] as const) chalk(x, y, 0xf2a3bd);
    for (const y of [14, 17]) for (const x of [42, 43, 44, 45]) chalk(x, y, 0xfdfbf4);
    const at = 3 + f * 1.4; p.box(at, 12, 9, 5, 0x9a6a3c, INK_SOFT); p.rect(at + 0.5, 15, 8, 1.5, 0xe8e2d4);
    for (let i = 0; i < 8; i++) { const t = (hash2(i, 5) + f / 6) % 1; p.rect(at + hash2(i, 1) * 12, 18 + t * 22, 1, 1, t > 0.6 ? 0xd9d9cc : 0xfdfbf4); }
  }),
  xe_khoa: clip('xe_khoa', 'Xe đạp đang mở khoá', 4, 2, (f) => { const p = paintBicycle(BIKE_COLORS[3] ?? 0xe0685c, 0), y = 31 + (f > 1 ? 2 : 0); p.path([[8, 33], [6, 28], [11, 26], [14, y]], 0x5f9ed0, 1.4); p.box(12, y, 5, 4, 0xf2c14a, INK_SOFT); p.rect(14, y + 1.5, 1, 1, INK); if (f % 2) p.line(10, y + 2, 13, y + 2, 0xc9ccd4, 1); return p; }),
  co_tay: many('co_tay', 'Cờ cổ vũ cầm tay', 26, 28, 4, 7, (p, f) => { p.line(4, 3, 4, 26, 0xc9a06a, 1.4); const w = [0, 1, 2, 1][f] ?? 0; p.part(0x8a2a24, (q) => q.poly([[5, 3], [13, 4 + w], [23 - w, 2 + w], [22 - w, 8], [23 - w, 14 - w], [13, 15 - w], [5, 14]], (x, y) => (x < 11 ? 0xf0705c : y > 11 ? 0xb8382f : 0xe0483a))); p.rect(12, 7 + (f % 2), 4, 4, 0xfbe08e); p.dot(4, 2, 0xfbe08e); }),
  luu_but: many('luu_but', 'Sổ lưu bút', 24, 16, 4, 3, (p, f) => { p.poly([[1, 5], [9, 7], [9, 14], [1, 12]], 0xfff0d8, INK_SOFT); p.poly([[9, 7], [18, 5], [18, 12], [9, 14]], 0xfdfbf4, INK_SOFT); p.rect(3, 7, 2, 2, 0xe2607a); p.dot(4, 9, 0xe2607a); p.rect(3, 11, 4, 0.6, 0x8fa3b0); for (let i = 0; i <= f; i++) p.rect(11, 8 + i * 1.3, 5 - (i % 2), 0.6, 0x5f79b8); const x = 13 + (f % 2) * 2; p.line(x, 8 + f, x + 5, 1 + f, 0xf2a3bd, 1.6); }),
  bong_bay: many('bong_bay', 'Chùm bóng bay thả lên trời', 60, 150, 16, 4, (p, f) => {
    // Ba nhịp đầu còn nắm trong tay, sau đó cả chùm vút lên và tản dần ra.
    const up = f < 3 ? 0 : ((f - 2) / 13) ** 1.3 * 116, wide = 1 + up / 90;
    for (const [i, [dx, dy, c, l]] of ([[-9, -30, 0xe0594a, 0xf79a86], [0, -36, 0xf9cf4a, 0xfdeeb0], [10, -31, 0x5f9ed0, 0xa9d3ec], [-4, -23, 0x7fc06a, 0xc4e6ac], [6, -24, 0xf2a3bd, 0xfbd5e0], [14, -22, 0x9a80c4, 0xcbb8e6]] as const).entries()) {
      const x = 26 + dx * wide + Math.sin(f * 0.8 + i) * 1.2, y = 146 + dy - up - hash2(i, 9) * up * 0.12;
      if (y < 7) continue;
      p.path([[x, y + 5], [26 + dx * (up > 0 ? wide * 0.8 : 0.2), y + 13], up > 0 ? [x + 1, y + 18] : [26, 146]], 0xb8b0a4, 0.6);
      p.ellipse(x, y, 4.6, 5.4, c, INK_SOFT); p.rect(x - 2.4, y - 3, 1.4, 2.4, l); p.rect(x - 0.6, y + 5, 1.4, 1, c);
    }
  }),
  xe_di: clip('xe_di', 'Xe đạp đang chạy', 8, 10, (f) => paintBicycle(BIKE_COLORS[2] ?? 0x5f93c4, f)),
  loa_keo: many('loa_keo', 'Loa kéo', 44, 50, 4, 5, (p, f) => {
    shadow(p, 16, 47, 12, 2); p.path([[9, 16], [9, 4], [23, 4], [23, 16]], 0x8a94a4, 1.4);
    p.box(5, 14, 22, 32, down([0x5a6072, 0x474c5e, 0x363a4a, 0x282b38], 14, 32), INK); p.rect(7, 16, 18, 3, 0x282b38); p.rect(8, 17, 2 + ((f * 5) % 13), 1, 0x7fd0a0); p.rect(21, 17, 3, 1, 0xf2705c);
    const g = f % 2; p.ellipse(16, 25, 4.4, 4.4, 0x20222c, 0x7a8294); p.ellipse(16, 25, 1.6 + g * 0.6, 1.6 + g * 0.6, 0x8a94a4); p.ellipse(16, 36.5, 7 + g * 0.4, 7 + g * 0.4, 0x20222c, 0xe0705f); p.ellipse(16, 36.5, 3 + g, 3 + g, 0x6a7284); p.dot(15, 35, 0xb8c0cc);
    p.box(5, 44, 4, 4, 0x282b38, INK); p.box(23, 44, 4, 4, 0x282b38, INK);
    for (const [i, c] of [0xf2a3bd, 0x7fc4e6].entries()) { const t = (i / 2 + f / 4) % 1, x = 30 + i * 6, y = 28 - t * 20; p.ellipse(x, y, 1.7, 1.3, c as Hex); p.rect(x + 1, y - 5, 0.9, 5, c as Hex); p.rect(x + 1, y - 5, 3, 1, c as Hex); }
  }),
  kich_ban: one('kich_ban', 'Kịch bản', 16, 16, (p) => { p.poly([[4, 3], [13, 2], [14, 12], [5, 14]], 0xe8dcc0, INK_SOFT); sheet(p, 2, 2, 10, 12); p.rect(4, 4, 6, 1, 0xc0453a); }),
  giay_a0: many('giay_a0', 'Áp phích khổ lớn đang vẽ', 66, 26, 4, 2, (p, f) => {
    p.part(0xa89c88, (q) => q.poly([[12, 4], [54, 4], [61, 21], [4, 21]], (_, y) => (y > 18 ? 0xe9e2d2 : 0xfdfbf4)));
    p.poly([[16, 6], [49, 6], [50, 9], [15, 9]], 0xe0594a); for (let i = 0; i < 7; i++) p.rect(19 + i * 4.2, 7, 2.4, 1, 0xfff3cf);
    p.ellipse(22, 14, 5, 3, 0xf9cf4a); p.ellipse(22, 14, 2.4, 1.4, 0xf59a4e); p.poly([[33, 17], [38, 11], [43, 17]], 0x7fc06a); if (f > 0) p.poly([[41, 17], [47, 12], [52, 17]], 0x5f9ed0); if (f > 1) p.rect(14, 18.5, 30 + f * 4, 0.8, 0x8fa3b0);
    for (const [x, c] of [[2, 0xe0594a], [6, 0x5f9ed0], [58, 0xf2c14a]] as const) p.line(x, 24, x + 5, 22.5, c, 1.6); p.line(46 + f, 14, 52 + f, 7, 0x7fc06a, 1.8);
  }),
  sach_mo: many('sach_mo', 'Sách đang đọc', 20, 14, 6, 1.2, (p, f) => { p.poly([[1, 4], [9, 6], [9, 13], [1, 11]], 0x5f9ed0, INK_SOFT); p.poly([[9, 6], [18, 4], [18, 11], [9, 13]], 0x4a86b8, INK_SOFT); p.poly([[2, 3], [9, 5], [9, 11], [2, 9]], 0xfdfbf4); p.poly([[9, 5], [17, 3], [17, 9], [9, 11]], 0xf4eeda); for (const y of [5, 7]) { p.rect(3.5, y, 4, 0.6, 0x8fa3b0); p.rect(11, y, 4, 0.6, 0x8fa3b0); } if (f === 5) p.poly([[9, 5], [12, 0], [15, 2], [9, 11]], 0xfffaf0, INK_SOFT); }),
  may_tinh: many('may_tinh', 'Máy tính xách tay', 30, 20, 4, 1, (p, f) => { p.part(INK, (q) => { q.poly([[7, 2], [24, 2], [22, 13], [5, 13]], 0x5a6072); q.poly([[5, 13], [22, 13], [26, 17], [3, 17]], 0xaab4c4); }); p.poly([[8.5, 3.5], [22.5, 3.5], [20.8, 11.5], [6.8, 11.5]], 0xcfe9f5); p.rect(9, 5, 8, 1.2, 0xe0705f); for (let i = 0; i <= f; i++) p.rect(9 - i * 0.3, 7 + i, 9 - (i % 2) * 3, 0.6, 0x5f79b8); p.rect(7, 14, 13, 1, 0x7a8496); p.rect(11, 15.7, 5, 0.8, 0xd9e0ea); }),
  sap_truyen: one('sap_truyen', 'Sạp truyện tranh, văn phòng phẩm', 104, 78, (p) => {
    shadow(p, 52, 75, 48, 3); for (const x of [7, 95]) p.box(x, 14, 3, 60, R.metal[1], INK_SOFT);
    p.part(INK, (q) => q.poly([[2, 16], [12, 3], [92, 3], [102, 16], [102, 20], [2, 20]], (x, y) => (y > 16 ? 0xf6efdc : Math.floor((x + 3) / 10) % 2 ? 0x4a8fc0 : 0xf6efdc)));
    p.box(24, 21, 56, 10, 0xc8402f, INK); caption(p, 'TRUYỆN, VỞ, BÚT', 27, 21.5, 50, 9, 0xfff3cf);
    for (let r = 0; r < 2; r++) { p.box(12, 34 + r * 14, 80, 13, 0x9a6a3c, INK); for (let i = 0; i < 13; i++) p.box(14 + i * 6, 35 + r * 14, 5, 10, [0xe0705f, 0x5f9ed0, 0xf2c14a, 0x9a80c4, 0x6fb36a, 0xf2a3bd][Math.floor(hash2(i, r) * 6)] as Hex, INK_SOFT); }
    p.box(8, 62, 88, 12, down(R.wood, 62, 12), INK); for (let i = 0; i < 8; i++) { p.box(12 + i * 10, 58, 6, 5, i % 2 ? 0xe4eef4 : 0xf6e0c0, INK_SOFT); p.line(14 + i * 10, 58, 13 + i * 10, 53, [0xe0483a, 0x2f6fb0, 0x4a9f5a][i % 3] as Hex, 1); p.line(16 + i * 10, 58, 17 + i * 10, 54, 0xf2c14a, 1); }
  }),
};
/** Hố cát nhảy xa. */
export const paintSandpit = (): Px => object(92, 26, (p) => { p.part(INK_SOFT, (q) => q.poly([[8, 4], [84, 4], [90, 23], [2, 23]], 0xb8865a)); p.poly([[11, 6], [81, 6], [86, 21], [6, 21]], (x, y) => (hash2(Math.round(x), Math.round(y * 2)) > 0.82 ? 0xd9b878 : hash2(Math.round(x), Math.round(y)) < 0.1 ? 0xf8e8bc : 0xecd29a)); p.path([[30, 13], [36, 14], [43, 12]], 0xc9a462, 1); p.rect(6, 23, 80, 0.5, 0xfdfbf4); });
