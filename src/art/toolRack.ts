import type { RackTool } from '../engine/toolHome';
import { INK, INK_SOFT, R, down, dyeRamp, object, shadow } from './library/kit';
import type { Hex, Px } from './px';

/** Bốn món dài vẽ dựng đứng, cán ở trên; `x` là tâm cán, `y` là đầu cán. */
function broom(p: Px, x: number, y: number): void {
  p.line(x, y, x, y + 26, 0x8a5c30, 2.4); p.line(x - 0.4, y, x - 0.4, y + 26, 0xc79458, 1);
  p.part(INK, (q) => q.poly([[x - 3, y + 24], [x + 3, y + 24], [x + 6, y + 38], [x - 6, y + 38]], (i, j) => (j < y + 28 ? 0xc0483a : Math.round(i) % 2 ? 0xe0c878 : 0xbf9f4c)));
}
function bamboo(p: Px, x: number, y: number): void {
  p.line(x, y, x, y + 25, 0x7a5a2c, 2.4); p.line(x - 0.4, y, x - 0.4, y + 25, 0xc9a45c, 1);
  p.part(INK, (q) => q.poly([[x - 2, y + 23], [x + 2, y + 23], [x + 7, y + 39], [x - 7, y + 39]], (i) => (Math.round(i) % 3 ? 0xa8843f : 0x7d6030)));
  p.rect(x - 2.5, y + 24, 5, 1.6, 0xb8463c);
}
function mop(p: Px, x: number, y: number): void {
  p.line(x, y, x, y + 28, 0x4f6f8c, 2.4); p.line(x - 0.4, y, x - 0.4, y + 28, 0xa9c4d8, 1);
  p.part(INK_SOFT, (q) => q.poly([[x - 3, y + 27], [x + 3, y + 27], [x + 6, y + 39], [x - 6, y + 39]], (i) => (Math.round(i) % 2 ? 0xf4f1ea : 0xc9d2d8)));
  p.rect(x - 3, y + 25.5, 6, 2.4, 0xe0594a);
}
function can(p: Px, x: number, y: number): void {
  p.part(INK, (q) => { q.rect(x - 7, y + 6, 11, 10, down(dyeRamp(0x4fa07a), y + 6, 10)); q.poly([[x + 4, y + 12], [x + 11, y + 5], [x + 12, y + 7], [x + 4, y + 15]], 0x3f8a68); });
  p.path([[x - 6, y + 6], [x - 3, y + 1], [x + 2, y + 2], [x + 3, y + 6]], 0x2f6d52, 1.6);
}
function box(p: Px, x: number, y: number): void {
  p.path([[x - 5, y + 4], [x - 4, y], [x + 4, y], [x + 5, y + 4]], 0x3a3a42, 1.6);
  p.box(x - 10, y + 4, 20, 11, down([0xf07a5a, 0xe0553f, 0xc8402f, 0xa03024], y + 4, 11), INK); p.rect(x - 9.5, y + 8, 19, 1, 0x7a2320); p.box(x - 2, y + 7, 4, 3.4, 0xe9c46a, INK_SOFT);
}
const DRAW: Readonly<Record<RackTool, (p: Px, x: number, y: number) => void>> = { choi: broom, choi_tre: bamboo, cay_lau: mop, binh_tuoi: can, hop_do_nghe: box };

/** Món đồ lúc xách đi đường: chổi và cây lau dựng đứng, bình và hộp xách quai. `grip` là chỗ tay nắm. */
export const CARRIED: Readonly<Record<RackTool | 'bat_khong', { w: number; h: number; grip: readonly [number, number]; hand: readonly [number, number]; paint: () => Px }>> = {
  choi: { w: 18, h: 42, grip: [9, 13], hand: [9, -25], paint: () => object(18, 42, (p) => broom(p, 9, 1)) },
  choi_tre: { w: 20, h: 43, grip: [10, 13], hand: [9, -25], paint: () => object(20, 43, (p) => bamboo(p, 10, 1)) },
  cay_lau: { w: 18, h: 43, grip: [9, 13], hand: [9, -25], paint: () => object(18, 43, (p) => mop(p, 9, 1)) },
  binh_tuoi: { w: 24, h: 20, grip: [8, 3], hand: [10, -20], paint: () => object(24, 20, (p) => can(p, 9, 1)) },
  hop_do_nghe: { w: 24, h: 19, grip: [12, 2], hand: [10, -20], paint: () => object(24, 19, (p) => box(p, 12, 1)) },
  bat_khong: { w: 20, h: 13, grip: [4, 9], hand: [8, -22], paint: () => object(20, 13, (p) => {
    p.box(1, 8, 17, 3.4, down(R.wood, 8, 4), INK);
    p.part(INK_SOFT, (q) => q.poly([[4, 3], [12, 3], [10.5, 8], [5.5, 8]], (_, y) => (y < 4.4 ? 0xf7f3e8 : 0xdfe6ea) as Hex)); p.rect(4.6, 5, 7, 0.9, 0x5f8fc0);
    p.line(13, 7, 17, 1, 0x9a6234, 1);
  }) },
};

/** Giá treo đồ dưới gầm Cầu thang 1: thanh gỗ năm móc, dưới là kệ nhỏ. `there` là những món đang ở trên giá. */
export const paintToolRack = (there: ReadonlySet<RackTool>): Px => object(68, 62, (p) => {
  shadow(p, 50, 59, 15, 2);
  p.box(1, 6, 40, 4, down(R.wood, 6, 4), INK);
  for (const x of [8, 21, 34]) { p.rect(x - 1, 9, 2, 3, 0x6f7a86); p.rect(x - 1, 9, 1, 3, 0xb9c4cc); }
  for (const [x, id] of [[8, 'choi_tre'], [21, 'cay_lau'], [34, 'choi']] as const) if (there.has(id)) DRAW[id](p, x, 9);
  for (const x of [44, 64]) p.rect(x - 1, 24, 2.4, 35, 0x8a5c30);
  for (const y of [38, 56]) p.box(42, y, 25, 3, down(R.wood, y, 3), INK_SOFT);
  if (there.has('binh_tuoi')) DRAW.binh_tuoi(p, 53, 21.5);
  if (there.has('hop_do_nghe')) DRAW.hop_do_nghe(p, 54.5, 40.5);
});
