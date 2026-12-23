import type { SnackId } from '../data/vendors';
import { finePx, mixHex, type Hex, type Px } from './px';
import { INK_SOFT } from './ramps';
import { soften } from './soften';

/** Chỗ tay nắm trên hình món quà. */
export const SNACK_GRIP: Record<SnackId, readonly [number, number]> = { banh_mi: [8, 9], xien: [8, 14], ly: [8, 12], goi: [8, 11], banh: [8, 10], kem: [8, 14], keo_bong: [10, 26], bong_bay: [9, 44], trai_cay: [8, 12], ngo: [8, 13], bim_bim: [8, 12], tui: [8, 4], ca_vang: [8, 4] };
const BALLOONS: readonly Hex[] = [0xe0594a, 0x5f9ed0, 0xf2b63c, 0x6fb36a, 0xe58fb0];
/** Món quà vừa mua, cầm gọn trong tay nhân vật. `hue` đổi màu bóng bay, kẹo bông, túi. */
export function paintSnack(id: SnackId, hue: number): Px {
  const tall = id === 'bong_bay' ? 48 : id === 'keo_bong' ? 30 : 18, px = finePx(20, tall);
  const c = BALLOONS[hue % BALLOONS.length] as Hex, dark = mixHex(c, 0x3b2331, 0.45);
  const bag = (body: Hex, top = 4) => px.part(INK_SOFT, (p) => p.poly([[4, top], [12, top], [13, 15], [3, 15]], (x, y) => (x < 6 ? mixHex(body, 0xffffff, 0.35) : y > 13 ? mixHex(body, 0x3b2331, 0.18) : body)));
  switch (id) {
    case 'banh_mi': px.part(0x7d4a22, (p) => p.ellipse(9, 7, 7, 3, (_, y) => (y < 7 ? 0xf0b45c : 0xd38c4b))); for (const x of [6, 9, 12]) px.line(x - 0.6, 5, x + 0.6, 7, 0xffe6b0); px.poly([[2, 6], [9, 6], [9, 11], [3, 11]], 0xf6f1e4, 0xb8a890); break;
    case 'xien': px.line(8, 1, 8, 16, 0xd9b27a); for (let i = 0; i < 3; i++) px.ellipse(8, 3 + i * 3.4, 2.4, 2, [0xe9a25a, 0xd9684a, 0xf2d9a8][(i + hue) % 3] as Hex, 0x8a4a22); break;
    case 'ly': px.line(9, 4, 11, 0, 0xe0594a); px.poly([[4, 4], [12, 4], [11, 15], [5, 15]], (_, y) => (y < 6 ? 0xf4f8fa : hue % 2 ? 0xc99a6a : 0xe6d27a), INK_SOFT); px.rect(6, 8, 1, 4, 0xffffff); break;
    case 'goi': bag(0xe6d3a8, 5); for (let i = 0; i < 5; i++) px.rect(5 + i * 1.5, 3 + (i % 2), 1.5, 2, [0xe0594a, 0x6fb36a, 0xf2b63c][i % 3] as Hex); break;
    case 'banh': px.part(0x8a5a2a, (p) => p.ellipse(8, 6, 4, 3.4, (x, y) => (x + y < 13 ? 0xf6deb0 : 0xe0a85a))); px.poly([[3, 8], [13, 8], [11, 14], [5, 14]], 0xfdf8ee, 0xb8a890); break;
    case 'kem': px.poly([[5, 8], [11, 8], [8, 16]], (x, y) => ((x * 2 + y * 2) % 5 < 1 ? 0xb0763a : 0xe0ae66), 0x8a5a2a); px.ellipse(8, 5, 4, 4, (x, y) => (x + y < 11 ? 0xffffff : hue % 2 ? 0xf6b8cc : 0xd9ecc0), 0xb07a8a); break;
    case 'keo_bong': px.line(10, 14, 10, 28, 0xe3c08a); for (const [x, y, r] of [[10, 9, 7], [5.5, 11, 4], [14.5, 11, 4], [10, 5, 5]] as const) px.ellipse(x, y, r, r * 0.9, hue % 2 ? 0xfbd0e0 : 0xcfe6f6); for (let i = 0; i < 9; i++) px.rect(5 + ((i * 7) % 11), 3 + ((i * 5) % 10), 2, 1, 0xffffff); break;
    case 'bong_bay': px.path([[9, 18], [8, 28], [10, 36], [9, 44]], 0x9a8f88); px.ellipse(9, 9, 6.4, 7.6, (x, y) => (x < 7.5 && y < 7 ? mixHex(c, 0xffffff, 0.4) : y > 13 ? mixHex(c, 0x3b2331, 0.16) : c), dark); px.poly([[8, 17], [10, 17], [11, 19], [7, 19]], dark); break;
    case 'trai_cay': bag(0xe8f2ea); for (let i = 0; i < 8; i++) px.rect(5 + (i % 3) * 2.4, 6 + Math.floor(i / 3) * 3, 2, 2, [0xb7cf5a, 0xf2a93c, 0xe0594a][(i + hue) % 3] as Hex); px.line(10, 5, 13, 0, 0xd9b27a); break;
    case 'ngo': px.line(8, 9, 8, 16, 0xe3c08a); px.ellipse(8, 6, 2.8, 5.6, (x, y) => ((Math.floor(x) + Math.floor(y)) % 2 ? 0xf6cf4a : 0xe0a83a), 0x8a5a1c); px.poly([[5, 9], [11, 9], [8, 13]], 0x7fae5a); break;
    case 'bim_bim': bag(c, 3); px.rect(4, 3, 8, 1.5, 0xf6f1e4); px.rect(6, 8, 5, 3, 0xfff3cf); break;
    case 'tui': px.path([[5, 6], [6, 3], [10, 3], [11, 6]], dark); px.part(dark, (p) => p.rect(4, 6, 8, 9, (x) => (x < 6 ? mixHex(c, 0xffffff, 0.4) : c))); px.rect(6, 9, 4, 2, 0xfff3cf); break;
    case 'ca_vang': px.line(8, 1, 8, 5, 0xe0594a); px.part(0x6fa3c7, (p) => p.poly([[7, 4], [9, 4], [13, 10], [11, 16], [5, 16], [3, 10]], (_, y) => (y < 7 ? 0xeaf6fb : 0xa8d8ee))); px.ellipse(8, 11, 2.4, 1.5, 0xf08a3a); px.poly([[5.6, 11], [4, 9.4], [4, 12.6]], 0xe0594a); break;
  }
  return soften(px, { warmth: 0.02 });
}
