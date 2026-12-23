import { BAG_SPECS, shrinkBag, type BagId } from './bags';
import { INK, object } from './library/brush';
import { shadow } from './furniture';
import type { Px } from './px';

/** Cỡ hình và chỗ móc: mọi món đều treo từ điểm này xuống. */
export const STOWED = { w: 34, h: 27, hook: { x: 17, y: 3 } } as const;
/** Tỉ lệ so với hình trong kho đồ họa. */
const SCALE = 0.45;

/** Một món trong kho đồ họa, thu nhỏ rồi treo ở móc bên hông bàn; `side` là phía đáy bị kéo lệch ra (−1 trái, 1 phải). */
export const paintStowedBag = (id: BagId, side: 1 | -1): Px => object(STOWED.w, STOWED.h, (p) => {
  const { hang: [gx, gy], tilt, wear, strap, lean = 0 } = BAG_SPECS[id], a = ((tilt - lean) * Math.PI) / 180 * side, cos = Math.cos(a), sin = Math.sin(a), { x: hx, y: hy } = STOWED.hook, flip = lean > 0 && side > 0 ? -1 : 1;
  // Bóng đổ nằm lệch theo đáy, tách hẳn khỏi món đang treo.
  shadow(p, hx + Math.sin((tilt * Math.PI) / 180) * 16 * side, 24.6, 5, 1);
  // Ba lô móc bằng quai xách ngắn trên đỉnh.
  if (wear === 'lung') p.path([[-1.8, 2.4], [0, 0], [1.8, 2.4]].map(([x = 0, y = 0]) => [hx + x * cos + y * sin, hy + y * cos - x * sin] as const), strap, 1);
  shrinkBag(p, id, 0, 0, STOWED.w, 23.5, (x, y) => { const u = (x - hx) / SCALE, v = (y - hy) / SCALE; return [gx + (u * cos - v * sin) * flip, gy + u * sin + v * cos]; });
  // Móc sắt đóng vào hông bàn, vẽ sau cùng để quai nằm trong móc.
  p.part(INK, (q) => q.rect(hx - 1.4, hy - 2.4, 2.8, 1.6, 0xb9c4cc)); p.path([[hx, hy - 1], [hx, hy + 0.8], [hx + side, hy + 0.6]], 0x7c8890, 0.6); p.rect(hx - 0.8, hy - 2, 1.4, 0.5, 0xf2f6f8);
}, { line: 0.6 });
