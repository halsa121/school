import type { Appearance } from '../types';
import { PIXEL_PALETTE } from '../config/gameConfig';
import { hash2, mixHex, smoothNoise, type Fill, type Hex, type Px, type Ramp } from './px';

// ---------------------------------------------------------------------------
// Bảng màu: mỗi chất liệu là một dải 7–9 sắc từ tối đến sáng. Sắc đầu tiên dùng làm viền,
// nên tóc có viền nâu, quần có viền lam, da có viền cam — không có nét đen cứng.
// ---------------------------------------------------------------------------

/** Dải màu từ bốn sắc chuẩn: sáng, nền, tối, viền; `n` bậc xếp từ tối đến sáng, sắc nền ở bậc áp chót thứ hai. */
export function shades(light: Hex, base: Hex, dark: Hex, line: Hex, n: 7 | 8 = 7): Ramp {
  const seven = [line, mixHex(line, dark, 0.55), dark, mixHex(dark, base, 0.55), base, mixHex(base, light, 0.5), light];
  return n === 7 ? seven : [line, mixHex(line, dark, 0.45), dark, mixHex(dark, base, 0.5), base, mixHex(base, light, 0.4), mixHex(base, light, 0.75), light];
}
const NATURAL = shades(0x6b728e, 0x3b3e54, 0x26283b, 0x181826, 8);
export const HAIR: Record<Appearance['hairColor'], Ramp> = {
  den: NATURAL,
  nau_dam: shades(0x876654, 0x573e35, 0x3b2826, 0x241718, 8),
  nau_sang: shades(0xab7d5e, 0x734c3a, 0x4e3029, 0x2f1b1b, 8),
  // Tóc người đứng tuổi: hạt dẻ, điểm bạc hai bên, muối tiêu, bạc trắng.
  hat_de: shades(0xc08d64, 0x84553a, 0x5a3526, 0x331b18, 8),
  diem_bac: [...NATURAL],
  muoi_tieu: shades(0xc4c7ce, 0x8e93a1, 0x5f6475, 0x383b4a, 8),
  bac_trang: shades(0xf2f1ee, 0xcfd2d9, 0x9a9fb0, 0x646a7e, 8),
  // Hai màu nhuộm theo phong trào.
  do_ruou: shades(0xb9606c, 0x7a2d3c, 0x521826, 0x2e0f1a, 8),
  xanh_reu: shades(0x8ba07c, 0x4a5f46, 0x2f4031, 0x18231c, 8),
  xanh_than: shades(0x7f8fb4, 0x455275, 0x2c3654, 0x171c30, 8),
};
export interface Skin { line: Hex; deep: Hex; shade: Hex; base: Hex; light: Hex; blush: Hex; lid: Hex; mouth: Hex }
const BLUSH = 0xe8928c;
const skinOf = (light: Hex, base: Hex, shade: Hex, line: Hex): Skin => ({ line, deep: mixHex(shade, line, 0.35), shade, base, light, blush: mixHex(base, BLUSH, 0.8), lid: mixHex(base, shade, 0.45), mouth: mixHex(line, BLUSH, 0.35) });
export const SKIN: Record<Appearance['skin'], Skin> = {
  sang: skinOf(0xfce3c9, 0xf0c19c, 0xcf9374, 0x784a3c),
  vang: skinOf(0xf5d2b0, 0xe2ae85, 0xbc8263, 0x6b4234),
  ngam: skinOf(0xecc29b, 0xd49e72, 0xa87053, 0x5e3a2d),
};
/** Mắt hạt đậu và chấm sáng trong mắt. */
export const EYE = 0x1f2033, GLINT = 0xfaf7f0;
export const WHITE: Ramp = shades(0xfaf7f0, 0xeae8e1, 0xbbc3d4, 0x65708a);
export const DENIM: Ramp = shades(0xb3cbdf, 0x7b99b5, 0x55708b, 0x26374c);
export const SCHOOL: Ramp = shades(0x4f628a, 0x334163, 0x222b47, 0x151a2e);
export const CHARCOAL: Ramp = shades(0x6a7385, 0x444c5e, 0x2b3142, 0x191d29);
export const SHOES_DARK: Ramp = shades(0x62657a, 0x383a4c, 0x242637, 0x151622);
export const SHOES_WHITE: Ramp = shades(0xfaf7f0, 0xe4e4e2, 0xaeb7c8, 0x5d6780);
export const LEATHER: Ramp = shades(0xb98d70, 0x7d553f, 0x523528, 0x2b1a16);

/** Dải vải 7 sắc từ một màu gốc: bóng ngả lam tím, sáng ngả kem. */
export const cloth = (hex: Hex): Ramp => [mixHex(hex, 0x1d1530, 0.68), mixHex(hex, 0x2a2140, 0.46), mixHex(hex, 0x3a2c50, 0.28), mixHex(hex, 0x4a3a58, 0.12), hex, mixHex(hex, 0xfff0dc, 0.26), mixHex(hex, 0xfff6e8, 0.48)];
export const paletteHex = (name: Appearance['outfitColor']): Hex => parseInt(PIXEL_PALETTE[name].slice(1), 16);
export const tone = (ramp: Ramp, t: number): Hex => ramp[Math.max(0, Math.min(ramp.length - 1, Math.round(t)))] as Hex;

/**
 * Tô vải kiểu mảng nhỏ: sắc nền theo hướng sáng, cộng các cụm 1–2 pixel lệch một bậc.
 * Tọa độ nhiễu gắn vào thân người nên khi đi lại, nếp vải không trôi.
 */
export const weave = (ramp: Ramp, ox: number, oy: number, seed: number, light: (x: number, y: number) => number): Fill => (x, y) => {
  const u = Math.round(x - ox), v = Math.round(y - oy);
  const soft = ramp === WHITE ? 0.62 : 1;
  const n = ((smoothNoise(u / 1.9, v / 2.6, seed) - 0.5) * 2.1 + (hash2(u, v >> 1, seed + 9) - 0.5) * 0.7) * soft;
  return tone(ramp, Math.max(1, light(x, y) + n));
};

/** Vải may sẵn, là phẳng: đúng ba mảng sáng, nền, tối, mép gọn, không có hạt. */
export const flat = (ramp: Ramp, light: (x: number, y: number) => number): Fill => (x, y) => { const v = light(x, y); return tone(ramp, v >= 5.4 ? 6 : v >= 3.3 ? (ramp === WHITE ? 5 : 4) : 2); };

/** Ống vải mềm giữa hai điểm, rộng `w0` ở đầu và `w1` ở cuối. */
export function tube(p: Px, x0: number, y0: number, w0: number, x1: number, y1: number, w1: number, fill: Fill): void {
  const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, w = w0 + (w1 - w0) * t;
    const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
    const steep = Math.abs(y1 - y0) >= Math.abs(x1 - x0);
    if (steep) p.rect(x - w / 2, y, w, 1, fill);
    else p.rect(x, y - w / 2, 1, w, fill);
  }
}
