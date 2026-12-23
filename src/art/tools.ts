import type { ToolId } from '../data/activities';
import { caption } from './library/glyphs';
import { INK, INK_SOFT, R, clip, down, dyeRamp, object, shadow, still, type LibraryItem } from './library/kit';
import { hash2, type Hex, type Px } from './px';

/** Đồ dùng sinh hoạt vẽ rời: cầm trên tay, đặt cạnh người, hoặc dựng cố định ngoài sân. */
const moving = (id: string, label: string, w: number, h: number, frames: number, fps: number, draw: (p: Px, f: number) => void): LibraryItem => clip(id, label, frames, fps, (f) => object(w, h, (p) => draw(p, f), { line: 0.6 }));

export const TOOLS: Readonly<Record<ToolId, LibraryItem>> = {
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
  }, { line: 0.6 })),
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
  }, { line: 0.6 })),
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
  }, { line: 0 })),
  giao_an: still('giao_an', 'Cặp giáo án', () => object(16, 20, (p) => { p.box(1, 4, 13, 15, 0x3f6fb0, INK); p.rect(4, 7, 7, 4, 0xfdfbf4); p.box(2, 1, 12, 3, 0xe9c46a, INK); }, { line: 0.6 })),
  dong_ho: moving('dong_ho', 'Đồng hồ bấm giờ', 12, 14, 8, 6, (p, f) => { p.rect(5, 0, 2, 2, 0xd9483e); p.ellipse(6, 7.5, 4.6, 4.6, 0xfdfaf0, INK); const a = f * 0.785; p.line(6, 7.5, 6 + Math.cos(a) * 3, 7.5 + Math.sin(a) * 3, 0xd9483e); }),
  binh_tuoi: moving('binh_tuoi', 'Bình tưới cây', 34, 30, 4, 5, (p, f) => {
    p.part(INK, (q) => { q.rect(4, 8, 11, 10, down(dyeRamp(0x4fa07a), 8, 10)); q.poly([[15, 14], [24, 8], [25, 10], [15, 17]], 0x3f8a68); q.poly([[23, 6], [27, 9], [25, 12], [22, 9]], 0x63b890); });
    p.path([[5, 8], [8, 3], [13, 4], [14, 8]], 0x2f6d52, 1.4);
    for (let i = 0; i < 12; i++) { const t = (i / 12 + f / 4) % 1; p.speck(26 + t * 5 + (i % 3), 11 + t * t * 17, i % 2 ? 0x9fd6ee : 0xe4f6fd); }
  }),
  vun_banh: moving('vun_banh', 'Vụn bánh thả cho cá', 20, 40, 4, 4, (p, f) => {
    p.box(1, 3, 5, 4, 0xe0b070, 0x8a5a2c); for (let i = 0; i < 7; i++) { const t = (i / 7 + f / 4) % 1; p.rect(5 + t * 11, 5 + t * t * 32, 1, 1, i % 2 ? 0xf0cf94 : 0xc98f4a); }
  }),
  coc_nuoc: still('coc_nuoc', 'Cốc nước', () => object(9, 11, (p) => { p.poly([[1, 1], [7, 1], [6, 9], [2, 9]], 0xd8f0f8, INK_SOFT); p.rect(2, 4, 4, 4, 0x8fd0ea); p.rect(2.5, 2, 1, 6, 0xffffff); }, { line: 0.6 })),
  ong_nghiem: moving('ong_nghiem', 'Ống nghiệm đổi màu', 12, 22, 4, 3, (p, f) => {
    p.poly([[3, 3], [8, 3], [8, 16], [5.5, 19], [3, 16]], (_, y) => (y < 9 ? 0xeaf6fa : ([0x8fd070, 0x9ad478, 0xa8d880, 0x9ad478][f] ?? 0x8fd070)) as Hex, INK_SOFT);
    for (let i = 0; i < 3; i++) p.speck(4 + i * 1.4, 15 - ((f * 1.6 + i * 2) % 6), 0xffffff);
  }),
};
/** Phần chìm xuống dưới người: ghế vẽ trước, người ngồi lên trên. */
export const UNDER: ReadonlySet<ToolId> = new Set(['ghe_nhua', 'bai_cham']);

/** Bảng tin có mái ngói cạnh cột cờ. */
export const paintNoticeBoard = (): Px => object(76, 92, (p) => {
  shadow(p, 38, 88, 32, 3);
  for (const x of [10, 62]) p.box(x, 14, 4, 74, down(R.wood, 14, 74), INK);
  p.box(5, 16, 66, 40, down([0x5f9f7c, 0x4f8a6f, 0x457c63, 0x3a6a55], 16, 40), INK);
  p.part(INK, (q) => q.poly([[1, 12], [11, 3], [65, 3], [75, 12]], (x, y) => (y > 10 ? 0x9c4636 : (Math.floor(x / 4) + Math.floor(y / 3)) % 2 ? 0xd06a50 : 0xc0573f)));
  p.rect(20, 17, 36, 9, 0xfff3cf); caption(p, 'BẢNG TIN', 21, 17, 34, 9, 0xb8342b);
  for (const [x, y, w, h, c, pin] of [[9, 28, 15, 19, 0xfdfbf4, 0xe0483a], [27, 29, 21, 13, 0xfdf0b8, 0x3f76ac], [51, 28, 16, 17, 0xd6ebf5, 0xe0483a], [28, 44, 12, 9, 0xf9d5de, 0x5f9f4a], [43, 45, 9, 8, 0xfdfbf4, 0xe0a030], [10, 49, 12, 5, 0xd9efc9, 0xe0483a]] as const) {
    p.box(x, y, w, h, c as Hex, 0xa89c88);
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
  for (const x of [20, 54]) { p.line(x, 9, x, 2, 0x8e959e, 2); p.line(x, 2, x + 4, 2, 0x8e959e, 2); p.rect(x - 1.5, 0, 3, 1, 0xd9483e); }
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
export const paintBasketball = (f: number): Px => object(9, 9, (p) => { p.ellipse(4.5, 4.5, 3.8, 3.8, (x, y) => (x + y < 7 ? 0xf59a4e : 0xdc7430) as Hex, 0x5a3022); const a = f * 0.785; p.line(4.5 - Math.cos(a) * 3, 4.5 - Math.sin(a) * 3, 4.5 + Math.cos(a) * 3, 4.5 + Math.sin(a) * 3, 0x6a3420, 0.5); p.line(4.5 + Math.sin(a) * 3, 4.5 - Math.cos(a) * 3, 4.5 - Math.sin(a) * 3, 4.5 + Math.cos(a) * 3, 0x6a3420, 0.5); }, { line: 0 });
/** Ba kiểu tay của trò oẳn tù tì: búa, bao, kéo. */
export const paintHandSign = (kind: number): Px => object(20, 20, (p) => {
  const skin: Hex = 0xf3bf92, line: Hex = 0x8a4a34;
  p.ellipse(10, 9, 9, 8, 0xfffdf6, INK_SOFT); p.poly([[8, 16], [13, 16], [10, 19]], 0xfffdf6);
  if (kind === 0) p.ellipse(10, 9, 4.6, 4, skin, line);
  else if (kind === 1) { p.box(6, 7, 8, 7, skin, line); for (let i = 0; i < 4; i++) p.box(6 + i * 2.1, 3, 1.6, 5, skin, line); }
  else { p.line(9, 9, 6, 3, line, 3); p.line(11, 9, 14, 3, line, 3); p.line(9, 9, 6, 3, skin, 1.6); p.line(11, 9, 14, 3, skin, 1.6); p.ellipse(10, 11, 4, 3, skin, line); }
}, { line: 0.6 });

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
export const paintStool = (color: number): Px => object(STOOL.w, STOOL.h, (p) => { shadow(p, 10, 16, 9, 1.5); stoolAt(p, 10, 16, STOOL_COLORS[color] ?? 0x4a8fd6); }, { line: 0.6 });
/** Chồng ghế úp vào nhau ở cuối lớp. */
export const STACK_MAX = 12;
export const paintStoolStack = (color: number, count: number): Px => object(STOOL.w, STOOL.h + STACK_MAX * 3, (p) => {
  const base = STOOL.h + STACK_MAX * 3 - 2; shadow(p, 10, base, 9, 1.5);
  for (let i = 0; i < count; i++) stoolAt(p, 10, base - i * 3, STOOL_COLORS[color] ?? 0x4a8fd6);
}, { line: 0.6 });
/** Biển lớp: tấm gỗ viền đỏ gắn trên cán tre, chữ viết sau bằng phông VT323. */
export const CLASS_SIGN = { w: 32, h: 66, board: 17 } as const;
export const paintClassSign = (): Px => object(CLASS_SIGN.w, CLASS_SIGN.h, (p) => {
  p.box(15, 16, 2, 49, 0xc69a5c, INK_SOFT); for (const y of [28, 40, 52]) p.rect(15, y, 2, 1, 0x9a7340);
  p.box(1, 1, 29, CLASS_SIGN.board, (_, y) => (y < 3 ? 0xe2574a : 0xc8402f) as Hex, INK); p.rect(3, 3, 25, CLASS_SIGN.board - 4, (x, y) => (x + y > 38 ? 0xfaf0d6 : 0xfffaea) as Hex);
}, { line: 0.6 });
