import type { RoomLevel } from '../../types';
import * as F from '../furniture';
import { mixHex, type Hex, type Px, type Ramp } from '../px';
import { R } from '../ramps';

/**
 * Vỏ phòng theo mười cấp dùng chung cho mọi phòng chức năng:
 * 1 vôi cũ loang, xi măng · 2 tường sạch · 3 gạch men, chân tường sơn · 4 vàng kem, chân tường ốp · 5 gạch ô, đủ đèn ·
 * 6 trần phẳng, gạch bóng, điều hòa · 7 ốp cao hơn · 8 trắng kem, chân gỗ, lam gỗ · 9 sàn gỗ, hai mảng lam · 10 lam gỗ chỉ đồng.
 */
export interface Tone {
  /** Chân tường cấp 3–7. */
  dado: Ramp;
  /** Gạch men cấp 3–5, gạch bóng cấp 6–8. */
  tile: Ramp; gloss: Ramp;
  /** Tường chuẩn cấp 4–7 và tường cấp 8–10; bỏ trống là vàng kem, trắng kem. */
  wall?: Ramp; fresh?: Ramp;
  /** Sàn cấp 9–10 thay cho gỗ ấm. */
  top?: { ramp: Ramp; kind: F.FloorKind };
  /** Gỗ của lam và chân tường cấp cao. */
  wood?: Ramp;
  /** Vị trí hai mảng lam gỗ trên tường sau. */
  slats?: readonly (readonly [number, number])[];
  /** Tường cấp 1–2 khác màu vôi. */
  bare?: Ramp;
  /** Không vẽ đèn trần sẵn. */
  dark?: boolean;
}
export const LIME: Ramp = [0xe3d8bd, 0xd3c6a8, 0xbdae8d, 0x9c8c6e, 0x786a53];
export const PLAIN: Ramp = [0xf4eddb, 0xe9dfc8, 0xd9ccb0, 0xb9a986, 0x93835f];
export const FRESH: Ramp = [0xfaf6ec, 0xf0eadc, 0xdfd6c4, 0xbfb39c, 0x978a74];
export const OAK = [0xdcb489, 0xc99567, 0xa8764c, 0x7f553a, 0x573a29] as const satisfies Ramp;
const SMOOTH: Ramp = [0xc6c2b8, 0xb7b2a7, 0xa19c91, 0x837e75, 0x645f59];
const HONEY: Ramp = [0xe4bd8c, 0xd2a470, 0xb88655, 0x91653f, 0x6b4a31];

export function skin(px: Px, w: number, level: RoomLevel, t: Tone): void {
  const wood = t.wood ?? OAK, FL = F.FLOOR_LINE;
  const wall = level === 1 ? (t.bare ?? LIME) : level <= 3 ? (level === 2 && t.bare ? t.bare : PLAIN) : level <= 7 ? (t.wall ?? R.wallCream) : (t.fresh ?? FRESH);
  if (level <= 2) F.roomShell(px, w, wall, level === 1 ? R.cement : SMOOTH, 'cement', level === 1 ? 0.8 : 0);
  else if (level <= 4) F.roomShell(px, w, wall, t.tile, 'tile');
  else if (level <= 8) F.roomShell(px, w, wall, level === 5 ? t.tile : t.gloss, level >= 7 ? 'marble' : 'check');
  else F.roomShell(px, w, wall, t.top?.ramp ?? HONEY, t.top?.kind ?? 'wood');
  if (level === 2) F.stripe(px, w, 20, 22, t.dado);
  if (level === 3) F.wainscot(px, w, t.dado, 'paint', 26);
  if (level >= 4 && level <= 7) F.wainscot(px, w, t.dado, 'tile', level === 7 ? 35 : 27);
  if (level >= 8) F.wainscot(px, w, wood, 'panel', 27);
  if (level >= 8) { const bands = t.slats ?? [[F.INSET + 4, F.INSET + 34], [w - F.INSET - 34, w - F.INSET - 4]]; for (const [i, [a, b]] of bands.entries()) if (i === 0 || level >= 9) F.slats(px, a, b, 14, FL - 36, wood, level === 10); }
  if (level >= 6) F.ceiling(px, w, level >= 8 ? 0xffedb8 : null);
  else if (t.dark) return;
  else if (level === 1) F.bareBulb(px, Math.round(w * 0.3), 12);
  else if (level === 2) F.tubeLight(px, Math.round(w * 0.24) - 17);
  else for (const u of level === 5 ? [0.18, 0.82] : [0.2, 0.8]) F.tubeLight(px, Math.round(w * u) - 17);
  if (level === 10) { px.rect(F.INSET, 14, w - F.INSET * 2, 1.4, 0xf7e192); px.rect(F.INSET, FL - 36, w - F.INSET * 2, 1.4, 0xe0b85a); }
}
/** Điều hòa đặt đúng chỗ luồng gió mát của cảnh tỏa ra. */
export const cool = (px: Px, w: number, level: number, x = w - 66): void => { if (level >= 6) F.aircon(px, x, 17, 38); };
/** Cửa sổ vách phải: chớp gỗ cũ, chớp xanh, kính kín gió; rèm từ cấp 4. */
export function windowAt(px: Px, w: number, level: number, view: 'tree' | 'sky' = 'tree', cloth?: Ramp): void {
  F.sideWindow(px, w, 'right', 0.14, 0.82, 30, 76, view, level === 1 || level === 3);
  if (level >= 4) F.curtains(px, w, cloth ?? (level >= 8 ? ([0xf0e2c4, 0xe0cda6, 0xc4ab7e, 0x9a8056, 0x6e5a3c] as Ramp) : R.leafCool));
}
export const mixRamp = (a: Ramp, b: Hex, k: number): Ramp => a.map((c) => mixHex(c, b, k));
