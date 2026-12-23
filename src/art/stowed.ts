import { BAG_COLORS } from './bagColors';
import { INK, INK_SOFT, down, dyeRamp, object, shadow } from './library/kit';
import { mixHex, type Hex, type Px } from './px';

export const STOWED = { w: 16, h: 21, kinds: 3 } as const;

/** Ba lô treo ở móc cạnh bàn: vòm tròn, hộp vuông, hoặc nắp gập. `floor` là để tựa xuống sàn. */
export const paintStowedBag = (color: number, kind: number, floor: boolean): Px => object(STOWED.w, STOWED.h, (p) => {
  const c = BAG_COLORS[color] ?? 0x46628f, r = dyeRamp(c), dark = mixHex(c, 0x3b2331, 0.35), top = floor ? 5 : 4;
  if (floor) shadow(p, 8, 19, 7, 1.5);
  else p.path([[6, top + 1], [7, 0.5], [9, 0.5], [10, top + 1]], dark, 1);
  p.path([[3, top + 4], [1.5, top + 9], [3, top + 14]], dark, 1.5); p.path([[13, top + 4], [14.5, top + 9], [13, top + 14]], dark, 1.5);
  p.part(INK, (q) => {
    if (kind === 1) q.poly([[3, top + 1], [13, top + 1], [13.5, top + 14], [2.5, top + 14]], down(r, top, 15));
    else { q.ellipse(8, top + 5, 5.4, 5, down(r, top, 15)); q.rect(2.6, top + 5, 10.8, 10, down(r, top, 15)); }
  });
  if (kind === 2) { p.poly([[3, top + 3], [13, top + 3], [13, top + 7], [8, top + 9], [3, top + 7]], r[1] as Hex, INK_SOFT); p.rect(7.2, top + 7, 1.6, 2, 0xf2d58a); }
  else p.path([[4.5, top + 4.5], [8, top + 3], [11.5, top + 4.5]], r[3] as Hex, 0.6);
  p.part(INK_SOFT, (q) => q.rect(4.5, top + 9.5, 7, 4.5, r[1] as Hex)); p.rect(5, top + 10.6, 6, 0.6, r[4] as Hex); p.rect(9.6, top + 10.6, 0.8, 1.6, 0xf2d58a);
  // Móc khóa nhỏ đung đưa bên khóa kéo.
  if ((color + kind) % 2 === 0) { p.line(12, top + 6, 12.6, top + 8, 0xf4efe2, 0.5); p.ellipse(12.8, top + 9, 1.3, 1.3, [0xf2a3bd, 0xf9cf4a, 0x8fd0ea][kind] as Hex, INK_SOFT); }
}, { line: 0.6 });
