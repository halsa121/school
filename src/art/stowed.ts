import { BAG_TILT, TOTE_MARKS, bagColorOf, isBackpack, type BagKind } from './bagColors';
import { INK, INK_SOFT, dyeRamp, object, shadow } from './library/kit';
import { ditherRamp, mixHex, type Hex, type Pt, type Px, type Ramp } from './px';

/** Cỡ hình và chỗ móc: mọi món đều treo từ điểm này xuống. */
export const STOWED = { w: 32, h: 27, hook: { x: 16, y: 3 } } as const;

/** Ba lô, cặp, túi treo ở móc bên hông bàn. Mỗi loại một kiểu quai, một độ nghiêng; `side` là phía đáy bị kéo lệch ra (−1 trái, 1 phải). */
export const paintStowedBag = (color: number, kind: BagKind, side: 1 | -1): Px => object(STOWED.w, STOWED.h, (p) => {
  const c = bagColorOf(color, kind);
  const r = dyeRamp(c), strap = mixHex(c, 0x3b2331, 0.4), deep = mixHex(c, 0x3b2331, 0.55), a = (BAG_TILT[kind] * Math.PI) / 180 * side, cos = Math.cos(a), sin = Math.sin(a), { x: hx, y: hy } = STOWED.hook;
  // Mọi nét vẽ tính từ móc, trục y chạy dọc theo quai, rồi xoay cả món theo độ nghiêng.
  const at = (x: number, y: number): Pt => [hx + x * cos + y * sin, hy + y * cos - x * sin];
  const turn = (pts: readonly Pt[]): Pt[] => pts.map(([x, y]) => at(x, y));
  const shade = (ramp: Ramp, top: number, tall: number) => (x: number, y: number): Hex => { const u = (x - hx) * cos - (y - hy) * sin, v = (x - hx) * sin + (y - hy) * cos; return ditherRamp([ramp[0] as Hex, ramp[1] as Hex, ramp[2] as Hex, ramp[3] as Hex], (v - top) / tall + (u * side < -3 ? 0.3 : 0), x, y); };
  const body = (pts: readonly Pt[], top: number, tall: number, ramp: Ramp = r) => p.part(INK, (q) => q.poly(turn(pts), shade(ramp, top, tall)));
  const patch = (pts: readonly Pt[], fill: Hex, line: Hex = INK_SOFT) => p.poly(turn(pts), fill, line);
  const draw = (pts: readonly Pt[], ink: Hex, th = 0.5) => p.path(turn(pts), ink, th);
  const box = (x: number, y: number, w: number, h: number): Pt[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const stud = (x: number, y: number, ink: Hex = 0xf2d58a, s = 1) => p.poly(turn(box(x - s / 2, y - s / 2, s, s)), ink);

  // Bóng đổ nằm lệch theo đáy, tách hẳn khỏi món đang treo.
  shadow(p, hx + sin * 16, 24.6, isBackpack(kind) ? 5 : 4.4, 1);
  switch (kind) {
    case 'ba_lo_vom': {
      draw([[-2, 5], [-1, 0.6], [1, 0.6], [2, 5]], strap, 1.2);
      body([[-4.8, 9], [-4.2, 6.2], [-2.2, 4.4], [2.2, 4.4], [4.2, 6.2], [4.8, 9], [5, 16], [4, 17], [-4, 17], [-5, 16]], 4, 13);
      draw([[-3.6, 9.2], [-2.6, 7], [0, 6.2], [2.6, 7], [3.6, 9.2]], deep); stud(3.6, 9.4);
      patch([[-3.2, 10.8], [3.2, 10.8], [3.4, 15.2], [-3.4, 15.2]], r[1] as Hex); draw([[-2.6, 12], [2.6, 12]], deep); stud(1.6, 12.6);
      break;
    }
    case 'ba_lo_hop': {
      draw([[-2.4, 4.8], [-1.6, 0.6], [1.6, 0.6], [2.4, 4.8]], strap, 1.4);
      body([[-5, 5], [-4.2, 4.2], [4.2, 4.2], [5, 5], [5.2, 17], [-5.2, 17]], 4, 13);
      draw([[-4.4, 7], [4.4, 7]], deep); patch(box(-1.8, 8, 3.6, 2), 0xf4efe2);
      patch(box(-4, 11.4, 8, 4.4), r[3] as Hex); draw([[0, 11.6], [0, 15.6]], deep); stud(-1.6, 12.6); stud(1.6, 12.6);
      break;
    }
    case 'ba_lo_nap': {
      const flap = mixHex(c, 0xf4e2bc, 0.55);
      draw([[-1.8, 5], [0, 0.4], [1.8, 5]], strap, 1.2);
      body([[-4.6, 6], [4.6, 6], [5.2, 12], [5, 17.4], [-5, 17.4], [-5.2, 12]], 5, 13);
      patch([[-4.8, 6.4], [-3, 4.4], [3, 4.4], [4.8, 6.4], [5, 10.6], [0, 12.2], [-5, 10.6]], flap, INK);
      for (const x of [-2.4, 2.4]) { draw([[x, 9.6], [x, 14]], 0x7a4a34, 1); stud(x, 13.6); }
      break;
    }
    case 'cap_quai_ngang': {
      // Quai đeo dài vắt qua móc, hai đầu dài ngắn nên cặp chúi hẳn về một bên.
      draw([[-5.6, 9.4], [-0.6, 0.4], [0.6, 0.4], [5.6, 9.4]], strap, 1.2);
      body([[-6.2, 9.4], [6.2, 9.4], [6.4, 17.4], [-6.4, 17.4]], 9, 9);
      patch([[-6, 9.6], [6, 9.6], [5.8, 13.4], [-5.8, 13.4]], r[1] as Hex); draw([[-1.8, 9.4], [-1.4, 8], [1.4, 8], [1.8, 9.4]], deep, 1);
      patch(box(-1.2, 12.6, 2.4, 1.8), 0xe2b95c, 0x7a5a2c); draw([[-5, 16], [5, 16]], deep);
      break;
    }
    case 'cap_da': {
      // Cặp da chỉ có tay xách ngắn nên treo cao, khóa cài hai bên.
      draw([[-2.6, 4.4], [-2.2, 0.8], [2.2, 0.8], [2.6, 4.4]], deep, 1.4);
      body([[-6, 4.8], [-5.4, 4.2], [5.4, 4.2], [6, 4.8], [6.2, 14.6], [-6.2, 14.6]], 4, 11);
      patch([[-5.8, 4.8], [5.8, 4.8], [5.8, 8.6], [3.6, 10], [-3.6, 10], [-5.8, 8.6]], r[1] as Hex, INK);
      for (const x of [-3, 3]) { draw([[x, 8], [x, 12]], deep, 1); stud(x, 11.6, 0xe2b95c, 1.4); }
      draw([[-5.2, 13.4], [5.2, 13.4]], r[3] as Hex);
      break;
    }
    case 'tui_vai': {
      // Túi vải mềm, hai quai chụm vào móc, đáy trĩu xuống, vở thò ra miệng túi.
      patch([[-2.4, 6.4], [1.6, 5.8], [2, 10], [-2, 10]], 0x7fb2dc); draw([[-1.8, 7.2], [1.2, 6.8]], 0xffffff);
      draw([[-3.4, 8.4], [-0.6, 0.4], [2.6, 8.4]], strap, 1);
      body([[-4.6, 8.4], [4.6, 8.4], [5.4, 15], [4.8, 17.4], [1.4, 18.2], [-3, 17.8], [-5, 16.6], [-5.2, 13]], 8, 11);
      draw([[-4.4, 9.6], [4.4, 9.6]], r[3] as Hex); draw([[-3.4, 8.4], [0, 2], [3.4, 8.4]], strap, 1);
      patch([[0, 11.4], [2, 13.2], [0, 15.6], [-2, 13.2]], TOTE_MARKS[color] as Hex, r[3] as Hex);
      break;
    }
    case 'tui_cheo': {
      // Một quai dài vắt lệch, túi nhỏ buông nghiêng nhiều nhất.
      draw([[-3.8, 11], [0, 0.4], [4, 9.6]], strap, 1.2);
      body([[-4.4, 10.6], [-3.4, 9.6], [3.8, 9.2], [4.6, 10.2], [4.8, 15.6], [3.8, 16.8], [-3.8, 16.8], [-4.8, 15.8]], 9, 8);
      draw([[-3.8, 11.4], [3.8, 11]], deep, 1); stud(3, 11.4, 0xe8eef2);
      patch(box(-2.8, 12.6, 5.2, 2.8), r[1] as Hex); break;
    }
  }
  // Quai đeo thứ hai của ba lô buông thẳng xuống, vì chẳng có gì giữ.
  if (isBackpack(kind)) { const [x, y] = at(4.4 * side, 7), [u, v] = at(4.2 * side, 15.6); p.path([[x, y], [x + side * 2, y + 3.4], [u + side * 1.2, v - 1.4], [u, v]], strap, 1); }
  // Móc sắt đóng vào hông bàn, vẽ sau cùng để quai nằm trong móc.
  p.part(INK, (q) => q.rect(hx - 1.4, hy - 2.4, 2.8, 1.6, 0xb9c4cc)); p.path([[hx, hy - 1], [hx, hy + 0.8], [hx + side, hy + 0.6]], 0x7c8890, 0.6); p.rect(hx - 0.8, hy - 2, 1.4, 0.5, 0xf2f6f8);
}, { line: 0.6 });
