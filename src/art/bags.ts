import type { Accessory } from '../types';
import { BAGS, paintBag, type BagId } from './library/bags';
import { mixHex, type Hex, type Pt, type Px } from './px';

export type { BagId };
/** Cách đeo: sau lưng, quai chéo bên hông, quai trên vai, hay xách tay. */
export type BagWear = 'lung' | 'cheo' | 'vai' | 'tay';
interface BagSpec {
  wear: BagWear;
  /** Điểm quai chạm móc và khung bao thân túi (trái, trên, phải, dưới), theo tọa độ hình trong kho. */
  hang: Pt; body: readonly [number, number, number, number];
  /** Treo lên móc thì nghiêng bao nhiêu độ: ba lô nặng nên gần thẳng, túi quai dài lệch nhiều. */
  tilt: number; strap: Hex;
  /** Hình trong kho vốn đã nghiêng sang trái bao nhiêu độ. */
  lean?: number;
}
const back = (tilt: number, strap: Hex, top = 9, loop = 8): BagSpec => ({ wear: 'lung', hang: [20, loop - 3], body: [5, top, 35, 42], tilt, strap });
const cross = (tilt: number, strap: Hex, top: number, x0 = 5, x1 = 35): BagSpec => ({ wear: 'cheo', hang: [20, 3], body: [x0, top, x1, 41], tilt, strap });
const shoulder = (tilt: number, strap: Hex, top = 17, loop = 3): BagSpec => ({ wear: 'vai', hang: [20, loop], body: [4, top, 36, 42], tilt, strap });

export const BAG_SPECS: Readonly<Record<BagId, BagSpec>> = {
  vom_tron: back(13, 0x35507c), nhieu_ngan: back(12, 0x43404e), vuong: back(8, 0x2f3a3f, 7, 6), nap_hai_mau: back(17, 0x6f4730), vai_bo_co_dien: back(15, 0x525c3c, 6, 7),
  ngan_trong_suot: back(14, 0xa2607a), da_dung_dang: back(10, 0x4a2a1c, 8), in_hinh: back(16, 0x2a2430), the_thao: back(18, 0x24486f), may_tinh: back(9, 0x2a2f36, 6, 5), day_rut: back(20, 0xe6ddca, 8, 9),
  trong_the_thao: cross(23, 0x24405f, 22, 1, 39), dua_thu: cross(25, 0x5a6238, 19), ngang_xanh_than: cross(24, 0x1f2c48, 22, 4, 36), cap_da_khoa: cross(21, 0x6a3d26, 17), ba_kieu: cross(19, 0x3a4a52, 15),
  deo_cheo: { ...cross(30, 0x2a2f36, 15, 8, 32), hang: [32, 4], lean: 32 },
  tui_vai_kem: shoulder(11, 0xb8a98e), tui_vai_khoa: shoulder(22, 0x72836d), tui_da_mem: shoulder(26, 0x4a2f2a), tui_phao: shoulder(28, 0x8f7aa8), tui_nhung_tam: shoulder(27, 0x8f5a32), luoi_liem: shoulder(31, 0x4f6a58, 21, 8),
  tui_di_hoc_them: { wear: 'tay', hang: [20, 15], body: [4, 19, 36, 41], tilt: 29, strap: 0x35608f },
};
const IDS = BAGS.map((b) => b.id as BagId), SHOULDER = IDS.filter((id) => BAG_SPECS[id].wear === 'vai');
/** Ba lô gặp nhiều gấp đôi cặp và túi, nhưng cả hai mươi tư món đều có em dùng. */
const MIX: readonly BagId[] = [...IDS, ...IDS.filter((id) => BAG_SPECS[id].wear === 'lung')];
/** Món của một em: ai có túi vải thì mang một trong các túi quai vai, còn lại theo mã cặp. */
export const bagOf = (code: number, accessories: readonly Accessory[]): BagId => {
  const list = accessories.includes('tui_vai') && !accessories.includes('cap_sach') ? SHOULDER : MIX;
  return list[Math.abs(Math.floor(code)) % list.length] ?? 'vom_tron';
};

const sources = new Map<BagId, Px>();
const sourceOf = (id: BagId): Px => { let s = sources.get(id); if (!s) { s = paintBag(id); sources.set(id, s); } return s; };
/** Số mẫu lấy theo mỗi chiều của một điểm ảnh khi thu nhỏ. */
const TAPS = 4;
/**
 * Thu nhỏ hình trong kho vào khung `w` × `h` (góc trên trái `x`, `y`) của tấm vẽ `p`; `from` đổi một điểm trên tấm vẽ về tọa độ hình gốc.
 * Mỗi điểm ảnh lấy màu trung bình của vùng nó phủ, nên khóa, ngăn và hình in vẫn nằm đúng chỗ.
 */
export function shrinkBag(p: Px, id: BagId, x: number, y: number, w: number, h: number, from: (x: number, y: number) => Pt): void {
  const src = sourceOf(id), step = 1 / p.k;
  for (let j = y; j < y + h; j += step) for (let i = x; i < x + w; i += step) {
    let r = 0, g = 0, b = 0, n = 0;
    for (let t = 0; t < TAPS * TAPS; t++) {
      const [u, v] = from(i + (((t % TAPS) + 0.5) / TAPS) * step, j + ((Math.floor(t / TAPS) + 0.5) / TAPS) * step), X = Math.floor(u * src.k), Y = Math.floor(v * src.k);
      const c = X < 0 || Y < 0 || X >= src.pw || Y >= src.ph ? 0 : src.data[Y * src.pw + X] ?? 0;
      if (c >>> 24 > 127) { r += c & 255; g += (c >>> 8) & 255; b += (c >>> 16) & 255; n++; }
    }
    if (n * 2 >= TAPS * TAPS) p.speck(i, j, (Math.round(r / n) << 16) | (Math.round(g / n) << 8) | Math.round(b / n));
  }
}

/** Thân túi thu vào khung `w` × `h` trên người, viền một nét cùng tông quai. */
export function wornBag(p: Px, id: BagId, x: number, y: number, w: number, h: number, flip = false): void {
  const { body: [x0, y0, x1, y1], strap } = BAG_SPECS[id];
  p.part(mixHex(strap, 0x2a1c24, 0.45), (q) => shrinkBag(q, id, x, y, w, h, (i, j) => { const u = (i - x) / w; return [x0 + (flip ? 1 - u : u) * (x1 - x0), y0 + ((j - y) / h) * (y1 - y0)]; }));
}
