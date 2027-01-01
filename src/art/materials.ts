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
export const HAIR: Record<Appearance['hairColor'], Ramp> = {
  den: [0x17131a, 0x211b22, 0x2c252d, 0x393039, 0x483d47, 0x5a4d57, 0x72636b, 0x8d7d82],
  nau_dam: [0x1e1214, 0x2c1a19, 0x3b2420, 0x4b3029, 0x5d3f34, 0x715041, 0x896552, 0xa27e68],
  nau_sang: [0x231417, 0x351d19, 0x482820, 0x5c392e, 0x714636, 0x865640, 0xa06d54, 0xbb8c6a],
  // Tóc người đứng tuổi: hạt dẻ, điểm bạc hai bên, muối tiêu, bạc trắng.
  hat_de: [0x2a140e, 0x43210f, 0x5c3018, 0x743f22, 0x8c5030, 0xa36440, 0xbd8058, 0xd49e78],
  diem_bac: [0x17131a, 0x211b22, 0x2c252d, 0x393039, 0x483d47, 0x5a4d57, 0x72636b, 0x8d7d82],
  muoi_tieu: [0x2a282d, 0x3a383e, 0x504e55, 0x6a686f, 0x85838a, 0xa2a1a7, 0xbfbfc4, 0xdcdce0],
  bac_trang: [0x6f7280, 0x8e919e, 0xa9acb8, 0xc0c3cc, 0xd3d6dd, 0xe3e5ea, 0xf0f1f4, 0xfcfcfd],
  xanh_than: [0x141828, 0x1e2438, 0x293149, 0x36405c, 0x455172, 0x586689, 0x7382a3, 0x94a2bd],
  // Hai màu nhuộm theo phong trào.
  do_ruou: shades(0xb9606c, 0x7a2d3c, 0x521826, 0x2e0f1a, 8),
  xanh_reu: shades(0x8ba07c, 0x4a5f46, 0x2f4031, 0x18231c, 8),
};
export interface Skin { line: Hex; deep: Hex; shade: Hex; base: Hex; light: Hex; blush: Hex; lid: Hex; mouth: Hex }
export const SKIN: Record<Appearance['skin'], Skin> = {
  sang: { line: 0x9a5a3d, deep: 0xd58a60, shade: 0xecb48c, base: 0xfcdcbd, light: 0xffe8d0, blush: 0xf8a896, lid: 0xf3b39c, mouth: 0xc9705c },
  vang: { line: 0x8b4d32, deep: 0xc87a4f, shade: 0xe6a273, base: 0xfad2ae, light: 0xfde0c2, blush: 0xf5937f, lid: 0xeb9f83, mouth: 0xb9604a },
  ngam: { line: 0x6f3c28, deep: 0xa7643f, shade: 0xc78557, base: 0xe3b083, light: 0xefc398, blush: 0xdf8468, lid: 0xcd8763, mouth: 0x9c4b38 },
};
/** Nét mí mắt và lòng trắng. */
export const EYE = 0x120c10, GLINT = 0xfff4ea;
export const WHITE: Ramp = [0x6f7686, 0x9ea5b4, 0xb9bfcb, 0xcfd4dc, 0xe0e3e9, 0xeff1f4, 0xfcfcfb];
export const DENIM: Ramp = [0x22303f, 0x42586f, 0x5b7189, 0x758fa8, 0x8fa9c2, 0xa6bcd2, 0xc3d6e5];
export const SCHOOL: Ramp = [0x1a2336, 0x28354f, 0x34456a, 0x42567f, 0x536a94, 0x6a82aa, 0x8a9fc1];
export const CHARCOAL: Ramp = [0x141417, 0x1e1e22, 0x29292e, 0x35353b, 0x434349, 0x55555c, 0x6d6d74];
export const SHOES_DARK: Ramp = [0x0f0f12, 0x17171b, 0x222226, 0x2f2f34, 0x403f45, 0x555358, 0x6f6c72];
export const SHOES_WHITE: Ramp = [0x59606e, 0x8f97a5, 0xb4bbc7, 0xd0d5dc, 0xe4e7eb, 0xf4f5f6, 0xffffff];
export const LEATHER: Ramp = [0x2a1a14, 0x3c261c, 0x513426, 0x684532, 0x825941, 0x9d7155, 0xb98d70];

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
