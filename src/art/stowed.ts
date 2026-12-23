import { BAG_COLORS } from './bagColors';
import { INK, INK_SOFT, down, dyeRamp, object, shadow } from './library/kit';
import { mixHex, type Hex, type Px } from './px';

export const STOWED = { w: 16, h: 26, kinds: 3 } as const;

/** Ba lô treo ở móc bên hông bàn, nhìn hơi nghiêng nên thon hơn lúc đeo: vòm tròn, hộp vuông, hoặc nắp gập. `swing` là quai buông bên nào. */
export const paintStowedBag = (color: number, kind: number, swing: number): Px => object(STOWED.w, STOWED.h, (p) => {
  const c = BAG_COLORS[color] ?? 0x46628f, r = dyeRamp(c), dark = mixHex(c, 0x3b2331, 0.35), top = 7, x0 = 3, x1 = 13;
  // Ba lô lơ lửng nên bóng đổ xuống sàn, tách hẳn khỏi đáy.
  shadow(p, 8, 24, 5, 1.2);
  // Quai xách dài ngoắc lên móc sắt đóng vào hông bàn.
  p.path([[5.2, top + 1.4], [6.8, 2.6], [9.2, 2.6], [10.8, top + 1.4]], dark, 1.4);
  p.part(INK, (q) => q.rect(6.4, 0.6, 3.2, 2.6, 0xb9c4cc)); p.rect(7, 1, 1.6, 0.6, 0xf2f6f8);
  // Một quai đeo buông thõng.
  if (swing) p.path([[12.4, top + 3], [14.4, top + 8], [13.2, top + 11.2]], dark, 1.3); else p.path([[3.6, top + 3], [1.6, top + 8], [2.8, top + 11.2]], dark, 1.3);
  p.part(INK, (q) => {
    if (kind === 1) q.poly([[x0 + 0.8, top + 0.6], [x1 - 0.8, top + 0.6], [x1, top + 11.6], [x0, top + 11.6]], down(r, top, 12));
    else { q.ellipse(8, top + 4.6, 4.8, 4.6, down(r, top, 12)); q.rect(x0 + 0.2, top + 4.6, x1 - x0 - 0.4, 7, down(r, top, 12)); }
  });
  // Mé bên khuất sáng cho ba lô có bề dày.
  p.tintRect(swing ? x1 - 2.4 : x0 + 0.4, top + 4, 2, 7, 0x2a2033, 0.22);
  if (kind === 2) { p.poly([[x0 + 0.6, top + 2.6], [x1 - 0.6, top + 2.6], [x1 - 0.6, top + 6], [8, top + 7.8], [x0 + 0.6, top + 6]], r[1] as Hex, INK_SOFT); p.rect(7.4, top + 6.2, 1.4, 1.8, 0xf2d58a); }
  else p.path([[4.8, top + 4.2], [8, top + 2.8], [11.2, top + 4.2]], r[3] as Hex, 0.6);
  p.part(INK_SOFT, (q) => q.rect(5, top + 7.4, 6, 3.4, r[1] as Hex)); p.rect(5.5, top + 8.4, 5, 0.6, r[4] as Hex); p.rect(9, top + 8.4, 0.8, 1.6, 0xf2d58a);
  // Móc khóa nhỏ đung đưa bên khóa kéo.
  if ((color + kind) % 2 === 0) { p.line(11.4, top + 5.6, 11.9, top + 7.2, 0xf4efe2, 0.5); p.ellipse(12, top + 8.2, 1.3, 1.3, [0xf2a3bd, 0xf9cf4a, 0x8fd0ea][kind] as Hex, INK_SOFT); }
}, { line: 0.6 });
