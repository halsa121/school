import { TIED_HAIR, type AnyHair, type Fringe, type HairStyle } from '../data/looks';
import { isAdultHair } from '../data/looksAdult';
import { ADULT_CUTS } from './hairAdult';
import type { Appearance } from '../types';
import { HAIR, cloth, tone, type Skin } from './materials';
import { hash2, mixHex, smoothNoise, type Hex, type Pt, type Px, type Ramp } from './px';

/**
 * Mỗi kiểu tóc là một dòng dữ liệu trong `CUTS`: khối chỏm, hai bên, phần tóc rủ sau lưng, lọn trước vai,
 * bím, đuôi và búi. Mái là phần độc lập (`HAIRLINE`), nên kiểu nào cũng ghép được với mái hợp với nó.
 * Mọi tọa độ tính từ tâm đầu; nhân vật nhìn chếch sang phải, gáy ở phía bên trái.
 */

type Texture = 'thang' | 'gon' | 'xoan' | 'cua';
/**
 * Tóc hai bên: `om` ôm má, `tai` phủ nửa tai, `gon` vén gọn để buộc, `ngan` cắt ngắn, `noi` hớt bằng quanh đầu,
 * `la` xòe ra ngoài, `duoi` cạo sát dưới lớp tóc trên, còn lại là các mức fade.
 */
type Sides = 'om' | 'tai' | 'gon' | 'ngan' | 'noi' | 'la' | 'duoi' | 'fade_thap' | 'fade_giua' | 'fade_cao';
/** Dáng phần tóc rủ: thẳng, chữ U, tỉa tầng, gợn, cụp vào, nhọn dần, phồng. */
type Hem = 'thang' | 'u' | 'tang' | 'gon' | 'cup' | 'nhon' | 'phong';
type TailKind = 'duoi' | 'bim' | 'xuong_ca' | 'bong';
interface Tail {
  kind: TailKind;
  /** Chỗ buộc khi nhìn chếch và khi nhìn từ sau lưng. */
  at: Pt;
  rear: Pt;
  length: number;
  width?: number;
  /** Độ vung ra xa đầu ở chỗ buộc. */
  out?: number;
  /** Vắt ra trước vai. */
  front?: boolean;
}
export interface Cut {
  cap?: readonly [rx: number, ry: number];
  sides: Sides;
  texture?: Texture;
  /** Khối phồng thêm: [x, y, rx, ry]. */
  bumps?: readonly (readonly [number, number, number, number])[];
  /** Lọn nhọn: [chân trái, chân phải, đỉnh x, đỉnh y, chân y]. */
  spikes?: readonly (readonly [number, number, number, number, number])[];
  sheet?: { length: number; hem: Hem; width?: number };
  /** Độ dài lọn trước vai, tính từ tâm đầu. */
  locks?: number;
  tails?: readonly Tail[];
  bun?: { at: Pt; rear: Pt; r: number; messy?: boolean };
  /** Nửa đầu: nhúm tóc buộc sau đỉnh đầu. */
  half?: 'buoc' | 'no' | 'cang_cua' | 'tet';
  claw?: boolean;
  /** Bím chạy dọc da đầu; Hà Lan nổi hẳn lên. */
  scalp?: 'phap' | 'ha_lan';
  /** Đường ngôi khắc rõ, tính theo x. */
  line?: number;
  /** Chải ngược ra sau. */
  slick?: boolean;
  /** Tóc rụng: hói trán, hói đỉnh, thưa đỉnh, cạo trọc. */
  bald?: 'tran' | 'dinh' | 'thua' | 'troc';
}

const cutOf = (id: AnyHair): Cut => (isAdultHair(id) ? ADULT_CUTS[id] : CUTS[id]);
const CUTS: Record<HairStyle, Cut> = {
  // --- Nữ: thả -------------------------------------------------------------
  nu_dai_thang: { sides: 'om', sheet: { length: 14, hem: 'thang' }, locks: 9 },
  nu_dai_ngang_eo: { sides: 'om', sheet: { length: 21, hem: 'thang', width: 9.6 }, locks: 16 },
  nu_dai_tang: { sides: 'om', sheet: { length: 15, hem: 'tang' }, locks: 8, bumps: [[-1, -9, 6, 3]] },
  nu_dai_chu_u: { sides: 'om', sheet: { length: 13, hem: 'u' }, locks: 7 },
  nu_hush: { sides: 'om', cap: [9.6, 9.8], sheet: { length: 13, hem: 'tang', width: 8.4 }, locks: 6, spikes: [[-10, -7, -12, 5, 1], [6, 9, 11, 4, 1]] },
  nu_gon_nhe: { sides: 'om', cap: [9.2, 9.4], texture: 'gon', sheet: { length: 14, hem: 'gon', width: 10.4 }, locks: 9 },
  nu_ngang_xuong_don: { sides: 'om', sheet: { length: 10.5, hem: 'nhon', width: 9.6 }, locks: 8 },
  nu_ngang_vai_thang: { sides: 'om', sheet: { length: 9, hem: 'thang' }, locks: 6 },
  nu_ngang_vai_tang: { sides: 'om', cap: [9.2, 9.4], sheet: { length: 9, hem: 'tang' }, locks: 5 },
  nu_lo_cup_c: { sides: 'om', cap: [9, 9.4], sheet: { length: 9, hem: 'cup', width: 10.4 }, locks: 7 },
  // --- Nữ: ngắn --------------------------------------------------------------
  nu_bob_co_dien: { sides: 'om', sheet: { length: 5, hem: 'u' }, locks: 3 },
  nu_bob_bang: { sides: 'om', sheet: { length: 5.5, hem: 'thang', width: 10.2 }, locks: 5 },
  nu_bob_cup: { sides: 'om', cap: [9.4, 9.6], sheet: { length: 6, hem: 'cup', width: 11 }, locks: 4 },
  nu_bob_tang: { sides: 'om', cap: [9.4, 9.6], sheet: { length: 4, hem: 'tang', width: 9.4 }, locks: 2, spikes: [[-10, -7, -12, 3, 0]] },
  nu_bob_dai: { sides: 'om', sheet: { length: 7.5, hem: 'nhon', width: 10 }, locks: 7 },
  nu_nam: { sides: 'noi', cap: [10, 9.8], bumps: [[-1, -1, 10, 4]] },
  nu_wolf: { sides: 'om', cap: [9.4, 9.8], sheet: { length: 7, hem: 'tang', width: 7.6 }, locks: 2, spikes: [[-10, -7, -13, 3, -1], [6, 9, 11, 4, -1]] },
  nu_tomboy: { sides: 'tai', bumps: [[2, -9, 5, 3]], spikes: [[-9, -5, -11, 1, -3]] },
  nu_pixie: { sides: 'ngan', cap: [8.6, 9], bumps: [[2, -8.6, 6, 3]], spikes: [[-9, -6, -10, 3, -1]] },
  // --- Nữ: buộc, búi -----------------------------------------------------------
  nu_duoi_ngua_cao: { sides: 'gon', tails: [{ kind: 'duoi', at: [-6, -10], rear: [0, -8], length: 19, width: 6, out: 6 }] },
  nu_duoi_ngua_vua: { sides: 'gon', tails: [{ kind: 'duoi', at: [-9, -3], rear: [0, -2], length: 16, width: 5, out: 4 }] },
  nu_duoi_ngua_thap: { sides: 'gon', tails: [{ kind: 'duoi', at: [-8, 4], rear: [0, 5], length: 13, width: 4, out: 2 }] },
  nu_nua_dau: { sides: 'om', sheet: { length: 14, hem: 'thang' }, locks: 8, half: 'buoc' },
  nu_nua_dau_no: { sides: 'om', sheet: { length: 14, hem: 'u' }, locks: 8, half: 'no' },
  nu_bui_cang_cua: { sides: 'gon', claw: true, bun: { at: [-8.6, 0.4], rear: [0, 0], r: 4.6 }, spikes: [[-10, -6, -10.6, -11.6, -5], [-8, -4, -7.4, -13, -7]] },
  nu_nua_dau_cang_cua: { sides: 'om', sheet: { length: 14, hem: 'gon' }, locks: 8, half: 'cang_cua', claw: true },
  nu_bui_cao_roi: { sides: 'gon', bun: { at: [-2, -13], rear: [0, -12], r: 4.4, messy: true } },
  nu_bui_thap: { sides: 'gon', cap: [8.6, 9], bun: { at: [-9, 4], rear: [0, 5], r: 3.6 } },
  nu_hai_chum_cao: { sides: 'gon', tails: [{ kind: 'duoi', at: [-8, -8], rear: [-7, -7], length: 16, width: 5, out: 5 }, { kind: 'duoi', at: [7, -8], rear: [7, -7], length: 16, width: 5, out: 4 }] },
  nu_hai_chum_thap: { sides: 'gon', tails: [{ kind: 'duoi', at: [-4, 6], rear: [-6, 5], length: 11, width: 4, out: 1, front: true }, { kind: 'duoi', at: [7, 5], rear: [6, 5], length: 11, width: 4, out: 1, front: true }] },
  nu_duoi_ngua_lech: { sides: 'gon', tails: [{ kind: 'duoi', at: [-5, 5], rear: [-7, 3], length: 14, width: 5, out: 0, front: true }] },
  // --- Nữ: tết -----------------------------------------------------------------
  nu_hai_bim_toc: { sides: 'gon', tails: [{ kind: 'bim', at: [-4, 6], rear: [-6, 5], length: 13, front: true }, { kind: 'bim', at: [7, 5], rear: [6, 5], length: 13, front: true }] },
  nu_bim_sau: { sides: 'gon', tails: [{ kind: 'bim', at: [-8, 3], rear: [0, 3], length: 18, width: 4, out: 3 }] },
  nu_bim_lech: { sides: 'gon', tails: [{ kind: 'bim', at: [-4, 6], rear: [-7, 4], length: 15, width: 4, front: true }] },
  nu_nua_dau_tet: { sides: 'om', sheet: { length: 14, hem: 'gon' }, locks: 7, half: 'tet' },
  nu_tet_phap: { sides: 'gon', scalp: 'phap', tails: [{ kind: 'bim', at: [-4, 6], rear: [-5, 5], length: 10, front: true }, { kind: 'bim', at: [7, 5], rear: [5, 5], length: 10, front: true }] },
  nu_tet_ha_lan: { sides: 'gon', cap: [8.4, 8.8], scalp: 'ha_lan', tails: [{ kind: 'bim', at: [-4, 6], rear: [-5, 5], length: 15, width: 4, front: true }, { kind: 'bim', at: [7, 5], rear: [5, 5], length: 15, width: 4, front: true }] },
  nu_tet_xuong_ca: { sides: 'gon', tails: [{ kind: 'xuong_ca', at: [-4, 6], rear: [0, 3], length: 17, width: 5, front: true }] },
  nu_tet_bong: { sides: 'gon', tails: [{ kind: 'bong', at: [-7, -9], rear: [0, -7], length: 21, width: 5, out: 5 }] },
  // --- Nam: rất ngắn --------------------------------------------------------------
  nam_cua: { sides: 'fade_cao', cap: [7.9, 8], texture: 'cua' },
  nam_crew: { sides: 'fade_giua', cap: [8.2, 8.6], bumps: [[1, -8.4, 5.6, 2.2]] },
  nam_crop: { sides: 'ngan', cap: [8.5, 8.8] },
  nam_crop_tia: { sides: 'fade_thap', cap: [8.5, 8.8], spikes: [[-6, -3, -5, -12, -9], [-2, 1, 0, -12.6, -9], [2, 5, 4, -12, -9]] },
  nam_french_crop: { sides: 'fade_giua', cap: [8.5, 9], bumps: [[2, -7.6, 6.4, 3]] },
  nam_ivy: { sides: 'fade_thap', cap: [8.4, 8.8], bumps: [[3, -8.6, 4.4, 2.8]], line: -3 },
  nam_re_gon: { sides: 'ngan', cap: [8.6, 8.8], bumps: [[2, -8, 6, 2.6]], line: -4 },
  nam_chai_lech: { sides: 'fade_thap', cap: [8.6, 9], bumps: [[-1, -8.6, 7, 2.8]], line: 4, slick: true },
  nam_dinh: { sides: 'ngan', spikes: [[-8, -4, -8, -13, -7], [-5, -1, -4, -15, -9], [-2, 2, 1, -15.4, -9], [1, 5, 5, -14.4, -9], [4, 7, 9, -11.6, -6]] },
  nam_noi_up: { sides: 'noi', cap: [9.6, 9.6] },
  // --- Nam: học sinh ------------------------------------------------------------
  nam_hoc_sinh: { sides: 'ngan', bumps: [[1, -9, 5, 2.4]] },
  nam_tang_ngan: { sides: 'ngan', spikes: [[-9, -5, -11, -1, -5], [-5, 4, 0, -12, -9]] },
  nam_two_block: { sides: 'duoi', cap: [9.6, 9.6] },
  nam_dandy: { sides: 'ngan', cap: [8.8, 9.2], bumps: [[3, -9, 5.4, 3.2], [-4, -8, 4, 2.4]] },
  nam_rem: { sides: 'tai', cap: [9.4, 9.6] },
  nam_ngoi_6_4: { sides: 'ngan', bumps: [[-3, -9, 5.4, 2.8], [5, -7.6, 3, 2.6]], line: 2 },
  nam_ngoi_7_3: { sides: 'ngan', bumps: [[-2, -9.2, 7, 2.8]], line: 5 },
  nam_dau_phay: { sides: 'duoi', cap: [9.2, 9.4], bumps: [[2, -9, 5, 2.6]] },
  nam_mai_roi: { sides: 'tai', spikes: [[-9, -5, -11, -6, -4], [-6, 3, -3, -12.4, -8], [5, 8, 10, -7, -5]] },
  nam_mai_xeo: { sides: 'tai', cap: [9.2, 9.4], bumps: [[-2, -8.6, 6, 2.6]] },
  nam_uon_bong: { sides: 'duoi', texture: 'gon', cap: [9.4, 9.4], bumps: [[-5, -8, 4, 3], [1, -10, 4.4, 3], [6, -7, 3.4, 3]] },
  nam_xoan_mem: { sides: 'tai', texture: 'xoan', bumps: [[-8, -5, 2.6, 2.4], [-5, -9, 2.8, 2.4], [0, -11, 2.8, 2.4], [5, -9, 2.8, 2.4], [7.4, -5, 2.4, 2.4], [-9, 0, 2, 2.2]] },
  // --- Nam: fade, vuốt -------------------------------------------------------------
  nam_undercut: { sides: 'duoi', cap: [8.4, 9], bumps: [[0, -9.4, 7, 3]], slick: true },
  nam_taper: { sides: 'fade_thap', bumps: [[2, -9, 5, 2.4]] },
  nam_low_fade: { sides: 'fade_thap', cap: [8.4, 9], bumps: [[-2, -9, 6, 2.6]] },
  nam_mid_fade: { sides: 'fade_giua', cap: [8.4, 9], bumps: [[0, -9.2, 6.4, 2.4]] },
  nam_quiff: { sides: 'fade_thap', bumps: [[4, -10.6, 4.6, 3.6], [-2, -9, 5, 2.4]] },
  nam_quiff_tia: { sides: 'fade_giua', bumps: [[3, -10, 5, 3]], spikes: [[-3, 1, 0, -14.6, -10], [1, 5, 5, -15.6, -10], [4, 8, 9.4, -13, -8]] },
  nam_mao_ga: { sides: 'fade_cao', cap: [8, 8.8], spikes: [[-5, -1, -4, -13.6, -9], [-3, 2, 0, -15.8, -9], [0, 5, 4, -14.4, -9]] },
  nam_vuot_nguoc: { sides: 'ngan', cap: [8.6, 9], slick: true, sheet: { length: 3, hem: 'nhon', width: 8 } },
  // --- Nam: dài -----------------------------------------------------------------------
  nam_mullet: { sides: 'ngan', sheet: { length: 8, hem: 'nhon', width: 8.6 } },
  nam_mullet_tang: { sides: 'tai', cap: [9.2, 9.6], sheet: { length: 10, hem: 'tang', width: 7.8 }, spikes: [[-4, 2, 1, -12.6, -9]] },
  nam_wolf: { sides: 'tai', cap: [9.6, 9.8], sheet: { length: 7, hem: 'tang', width: 8.2 }, spikes: [[-3, 3, 2, -13, -9], [-10, -7, -13, 3, 0], [7, 9, 11, 3, -1]] },
  nam_leaf: { sides: 'la', cap: [9.4, 9.6] },
  nam_mai_xoan: { sides: 'duoi', cap: [9, 9.2], bumps: [[-4, -6, 2.6, 2.4], [0, -5.6, 2.6, 2.6], [4, -6, 2.6, 2.4], [2, -9.6, 3.4, 2.4], [-3, -10, 3, 2.2]], texture: 'xoan' },
  nam_gon_ngan: { sides: 'ngan', texture: 'gon', bumps: [[-5, -8.4, 3.6, 2.2], [2, -10, 4.4, 2.2]] },
  nam_moi_ngu_day: { sides: 'tai', cap: [9.2, 9.4], spikes: [[-10, -6, -12, -4, -2], [-7, -1, -6, -12.4, -8], [-1, 5, 3, -13, -9], [6, 8, 10, -6, -4]] },
};

/** Chân mái theo x tính từ giữa mặt (−4…6), trả về y so với tâm đầu. Trán ở −7, mắt ở −1. */
const HAIRLINE: Record<Fringe, (d: number) => number> = {
  mai_thua: (d) => ([-5.8, -2.6, -5.4, -3, -5.8, -2.4, -5.4, -2.8, -5.6, -2.8, -4][d + 4] ?? -4),
  mai_bang: (d) => (d % 4 === 0 ? -3.2 : -2.6),
  mai_bay: (d) => -8.6 + Math.abs(d - 1) * 1.55,
  mai_cheo: (d) => -7.4 + Math.max(0, 6 - d) * 0.62,
  ngoi_giua: (d) => -8 + Math.abs(d - 1) * 0.62,
  ngoi_lech: (d) => (d > 4 ? -7.4 + (d - 4) * 1.5 : -7.6 + (4 - d) * 0.34),
  mai_kep: () => -6.6,
  mai_nam_bang: (d) => -3.9 + ((d + 12) % 4 < 2 ? 0.9 : 0),
  mai_nam_tia: (d) => ([-3, -5, -2.4, -3.6, -6, -3, -2.2, -5, -3.4, -5.6, -4.4][d + 4] ?? -4),
  mai_nam_cheo: (d) => -7.4 + Math.max(0, 6 - d) * 0.46,
  mai_nam_hai_ben: (d) => -8 + Math.abs(d - 1) * 1.15,
  mai_nam_phay: (d) => ([-5.4, -6, -6.6, -7, -6.4, -5.6, -4.6, -3.4, -2, -1.6, -5.4][d + 4] ?? -6),
  mai_nam_vuot: (d) => -6.6 + (Math.abs(d - 1) > 4 ? 0.8 : 0),
  mai_nam_khong: (d) => -5.8 - (Math.abs(d - 1) < 4 ? 0.6 : 0),
};

const RIBBONS: readonly Hex[] = [0xe0685c, 0x5f8fd0, 0xf0a3b4, 0x8a6fc0, 0x4f9f86, 0xe9b44c];
export const accent = (seed: number): Hex => RIBBONS[seed % RIBBONS.length] as Hex;

/** Dải sáng vắt ngang chỏm, gãy khúc như bậc thang và đứt quãng giữa các lọn; cách đỉnh đầu hai, ba điểm ảnh. */
function gloss(dx: number, dy: number): boolean {
  const d = Math.round(dx);
  if (d < -7 || d > 5 || d === -2 || d === 3) return false;
  const y = Math.round(dy - (d < -5 ? -5.6 : d < -2 ? -6.6 : d < 1 ? -7.6 : d < 3 ? -6.6 : -5.6));
  return y === 0 || (y === -1 && (d === -4 || d === -3 || d === 0 || d === 1));
}

/** Sợi tóc: nhiễu kéo dài theo chiều rủ, gom thành từng lọn hai ba tông; nắng trên trái để lại một vệt loáng ngang đứt đoạn. */
function strands(hair: Ramp, cx: number, cy: number, seed: number, dim = 0, texture: Texture = 'thang', slick = false): (x: number, y: number) => Hex {
  return (x, y) => {
    const dx = x - cx, dy = y - cy;
    if (texture === 'cua') return tone(hair, 3 + (hash2(x - cx + 30, y - cy + 30, seed) - 0.5) * 2.2);
    const wave = texture === 'gon' ? Math.sin((dy + seed) * 0.9) * 1.7 : Math.sin((dy + seed) * 0.55) * 0.9;
    // Trên chỏm, sợi tóc tỏa ra từ đường ngôi; xuống dưới thì rủ thẳng, hơi gợn.
    const along = slick && dy < 0 ? dy * 1.6 + dx * 0.35 : dy < -3 ? dx * 1.1 - (dy + 11) * (dx < 1 ? -0.5 : 0.5) + (texture === 'gon' ? wave : 0) : dx + wave;
    const across = slick && dy < 0 ? dx : dy;
    const lock = smoothNoise(along / 2.3 + 40, across / 13 + 40, seed);
    const glint = smoothNoise(along / 1.1 + 9, across / 3.2 + 9, seed + 4);
    const curl = texture === 'xoan' ? (smoothNoise(dx / 1.4 + 20, dy / 1.4 + 20, seed + 2) - 0.5) * 3.2 : 0;
    const aged = hair === HAIR.muoi_tieu ? (hash2(Math.round(along * 1.4) + 60, Math.round(across / 2.4) + 40, seed + 6) - 0.45) * 5.4 : 0;
    // Ba mảng màu phẳng theo lọn; nắng trên trái nên lọn bên phải và phần dưới sẫm hơn một bậc.
    const band = lock > 0.58 ? 3.9 : lock < 0.36 ? 2 : 3, side = dx > 4.5 ? 0.8 : dx < -3 && dy < -2 ? -0.5 : 0;
    if (texture !== 'xoan' && gloss(dx, dy)) return tone(hair, 6 - dim);
    return tone(hair, Math.max(1, band + (glint > 0.74 && lock > 0.4 ? 0.8 : 0) + curl + aged - side - (dy > 8 ? 0.4 : 0) - dim));
  };
}

type Paint = (x: number, y: number) => Hex;

/** Phần tóc rủ: tô từng hàng với bề rộng theo dáng, ngọn tóc theo từng cột. */
function sheet(p: Px, { length, hem, width = 10 }: NonNullable<Cut['sheet']>, cx: number, cy: number, sway: number, seed: number, fill: Paint): void {
  const reach = length + 3;
  const half = (t: number, y: number, side: number): number => {
    switch (hem) {
      case 'thang': return width + (t > 0.9 ? -0.4 : 0.2);
      case 'u': return width + 0.3 - t * t * 1.4;
      case 'tang': { const step = t * 2.4 + side * 0.35; return width - 1 + (step - Math.floor(step)) * 2.6; }
      case 'gon': return width + Math.sin((y + side * 2) * 0.85) * 1.3;
      case 'cup': return width + Math.sin(Math.min(1, t) * Math.PI) * 1.2 - (t > 0.75 ? (t - 0.75) * 10 : 0);
      case 'nhon': return width - t * width * 0.22;
      case 'phong': return width + 1;
    }
  };
  const tip = (d: number): number => {
    const k = Math.abs(d) / width;
    switch (hem) {
      case 'thang': return length + (hash2(Math.round(d) + 20, 3, seed) > 0.82 ? 0.8 : 0);
      case 'u': return length + 2.4 - k * k * 4.6;
      case 'tang': return length + 1.6 - ((Math.round(d) + 20) % 4) * 1.15;
      case 'gon': return length + Math.sin(d * 1.3) * 1.2;
      case 'cup': return length - (k > 0.85 ? 0.6 : 0);
      case 'nhon': return length + 1 - k * 1.8;
      case 'phong': return length;
    }
  };
  for (let r = -3; r <= reach; r++) {
    const t = Math.max(0, r / length), shift = sway * Math.min(1, t) * Math.min(1, length / 12);
    const [l, w] = [half(t, r, 0), half(t, r, 1) - 0.8];
    for (let x = Math.round(cx - l + shift); x <= Math.round(cx + w + shift); x++) if (r <= tip(x - cx - shift)) p.dot(x, cy + r, fill(x, cy + r));
  }
}

/** Màu dây buộc và kẹp tóc: hồng phấn, kem, xanh bơ, xanh da trời nhạt. */
const PASTEL: readonly Hex[] = [0xf2b3bf, 0xf4e6c4, 0xbfd9a4, 0xb4d3ea];
function tieAt(px: Px, a: Appearance, x: number, y: number, seed: number, wide: boolean): void {
  const has = (id: Appearance['accessories'][number]) => a.accessories.includes(id);
  if (has('no_toc')) bow(px, x, y, accent(seed));
  else if (has('day_chun_vai')) {
    const c = cloth(accent(seed));
    px.part(c[1] as Hex, (p) => p.rect(x - 1, y - 1, wide ? 4 : 3, 2, (u, v) => tone(c, (u + v) % 2 ? 5 : 4)));
  } else if (has('thun_den')) px.rect(x - 1, y - 1, wide ? 3 : 2, 2, 0x1b181f);
  else { const c = PASTEL[seed % PASTEL.length] as Hex; px.rect(x - 1, y - 1, wide ? 3 : 2, 2, c); px.dot(x + (wide ? 1 : 0), y, mixHex(c, 0x6e4a58, 0.35)); }
}

export function bow(px: Px, x: number, y: number, color: Hex): void {
  const c = cloth(color);
  px.part(c[1] as Hex, (p) => {
    p.poly([[x - 3, y - 2], [x, y], [x - 3, y + 2]], c[4] as Hex); p.poly([[x + 4, y - 2], [x + 1, y], [x + 4, y + 2]], c[5] as Hex);
    p.rect(x, y - 1, 1, 2, c[2] as Hex); p.dot(x - 1, y + 2, c[3] as Hex); p.dot(x + 1, y + 2, c[3] as Hex);
  });
}

/** Kẹp càng cua: hai hàm kẹp cong, răng cài vào tóc. Nhìn chếch thì kẹp nằm sau gáy và dựng đứng, nhìn từ sau thì nằm ngang. */
function claw(px: Px, a: Appearance, x: number, y: number, seed: number, rear: boolean): void {
  const c: Hex = a.accessories.includes('kep_cang_cua') ? accent(seed + 2) : (PASTEL[(seed + 1) % PASTEL.length] as Hex), dark = mixHex(c, 0x6b4650, 0.45), line = mixHex(c, 0x4a2f3c, 0.72);
  px.part(line, (p) => {
    if (rear) { p.rect(x - 3, y - 1, 7, 1, mixHex(c, 0xfffaf0, 0.5)); p.rect(x - 4, y, 9, 2, c); for (let i = 0; i < 9; i += 2) p.dot(x - 4 + i, y + 2, dark); }
    else { p.rect(x - 1, y - 3, 2, 6, c); p.rect(x - 1, y - 3, 1, 4, mixHex(c, 0xfffaf0, 0.5)); for (const d of [-3, -1, 1, 3]) p.dot(x + 1, y + d, dark); }
  });
}

/** Đuôi tóc, bím thường, xương cá hoặc bong bóng, treo từ chỗ buộc. */
function tail(px: Px, a: Appearance, hair: Ramp, spec: Tail, x0: number, y0: number, sway: number, seed: number, rear: boolean): void {
  const line = hair[0] as Hex, { kind, length } = spec, width = spec.width ?? 3.4;
  const side = Math.sign(rear ? spec.rear[0] : spec.at[0]) || 1;
  const out = rear && spec.rear[0] === 0 ? 0 : (spec.out ?? 0) * side;
  /** Trục đuôi tóc: vung ra ngoài rồi rủ thẳng. */
  const axis = (k: number) => x0 + out * Math.sin(Math.min(1, k * 2.2) * Math.PI / 2) + sway * k;
  if (kind === 'duoi') {
    const fill = strands(hair, x0 + out, y0 + 3, seed + 3, -0.5);
    px.part(line, (p) => {
      for (let i = 0; i <= length; i++) {
        const k = i / length, w = width * (k < 0.16 ? 0.55 + k * 2.8 : k > 0.6 ? 1 - (k - 0.6) * 1.9 : 1) + 0.6;
        const rise = out !== 0 && k < 0.2 ? Math.sin(k * 5 * Math.PI) * 1.4 : 0;
        p.rect(axis(k) - w / 2, y0 + i - rise, w, 1, fill);
      }
    });
  } else {
    const count = kind === 'bong' ? 4 : Math.round(length / 3);
    const step = length / count;
    px.part(line, (p) => {
      for (let i = 0; i < count; i++) {
        const k = (i + 0.5) / count, x = axis(k), y = y0 + i * step + step / 2;
        if (kind === 'bong') p.ellipse(x, y, width / 2 + 0.4 - i * 0.25, step / 2 - 0.5, (u, v) => tone(hair, 3.4 + (x - u < 0 ? 1.2 : 0) - (v > y ? 1 : 0) + (hash2(u - Math.round(x), v, seed) - 0.5)));
        else if (kind === 'xuong_ca') p.rect(x - width / 2, y - step / 2, width, step, (u, v) => tone(hair, (Math.round(Math.abs(u - x) + v - y0) % 3 === 0 ? 1.4 : 4.4) + (u > x ? 0.7 : -0.3)));
        else {
          // Mỗi đốt bím là hai múi chéo nhau, xen sáng tối.
          const shift = i % 2 ? 0.6 : -0.6;
          p.ellipse(x + shift, y, width / 2, step / 2 + 0.2, (u, v) => tone(hair, (u < x + shift === (i % 2 === 0) ? 4.8 : 3) - (v > y + 0.6 ? 1.2 : 0) - i * 0.12));
        }
      }
      p.poly([[axis(1) - 1.4, y0 + length + 1], [axis(1) + 1.4, y0 + length + 1], [axis(1) + 0.6, y0 + length + 4], [axis(1) - 1, y0 + length + 3.4]], hair[3] as Hex);
    });
    if (kind === 'bong') for (let i = 1; i < count; i++) px.rect(axis(i / count) - 1, y0 + i * step - 0.5, 3, 1, a.accessories.includes('day_chun_vai') ? accent(seed) : 0x1b181f);
    tieAt(px, a, Math.round(axis(1)), Math.round(y0 + length), seed, false);
  }
  if (kind === 'duoi' || kind === 'bong') tieAt(px, a, x0, y0, seed, rear || width > 4);
}

function bun(px: Px, a: Appearance, hair: Ramp, spec: NonNullable<Cut['bun']>, at: Pt, cx: number, cy: number, seed: number): void {
  const [x, y] = [cx + at[0], cy + at[1]], r = spec.r;
  px.part(hair[0] as Hex, (p) => {
    p.ellipse(x, y, r, r * 0.86, (u, v) => {
      const angle = Math.atan2(v - y, u - x), radius = Math.hypot(u - x, v - y);
      return tone(hair, 3.6 + Math.sin(angle * 2 + radius * 1.6 + seed) * 1.5 + (u > x && v < y ? 1 : 0) - (v > y + r * 0.4 ? 1 : 0));
    });
    if (spec.messy) for (const [dx, dy] of [[-r - 1, -1], [-r + 1, -r], [r, -r + 1], [r + 1, 1], [0, -r - 1]] as const) p.dot(x + dx, y + dy, hair[3] as Hex);
  });
  if ((isAdultHair(a.hairStyle) || TIED_HAIR.includes(a.hairStyle))) tieAt(px, a, Math.round(x + (at[0] < -5 ? 3 : 0)), Math.round(y + (at[0] < -5 ? 0 : r - 0.4)), seed, true);
}

/** Lớp nằm sau lưng khi nhìn chếch: phần tóc rủ, búi, đuôi. */
export function hairBehind(px: Px, a: Appearance, hair: Ramp, cx: number, cy: number, sway: number, seed: number): void {
  const cut = cutOf(a.hairStyle), line = hair[0] as Hex;
  if (cut.sheet) {
    const spec = cut.sheet;
    px.part(line, (p) => sheet(p, spec, cx - 0.4, cy, sway, seed, strands(hair, cx, cy, seed, 1, cut.texture)));
    if (spec.length > 8 && spec.hem !== 'cup') {
      // Vài sợi bay ra ngoài cho mái tóc bớt cứng.
      const w = spec.length > 12 ? 6 : 1;
      px.path([[cx - 11, cy + w], [cx - 12 + sway, cy + w + 3], [cx - 13 + sway, cy + w + 5]], line);
      px.path([[cx + 9, cy + w], [cx + 10 + sway * 0.5, cy + w + 2], [cx + 11 + sway * 0.5, cy + w + 4]], line);
    }
  }
  for (const t of cut.tails ?? []) if (!t.front) tail(px, a, hair, t, cx + t.at[0], cy + t.at[1], sway, seed, false);
  if (cut.bun) bun(px, a, hair, cut.bun, cut.bun.at, cx, cy, seed);
}

const FADES: Partial<Record<Sides, number>> = { fade_thap: -1.5, fade_giua: -4, fade_cao: -7 };

/** Khối phồng và lọn nhọn làm nên bóng dáng riêng của kiểu tóc. */
function crown(p: Px, cut: Cut, cx: number, cy: number, fill: (x: number, y: number) => Hex | null): void {
  for (const [x, y, rx, ry] of cut.bumps ?? []) p.ellipse(cx + x, cy + y, rx, ry, fill);
  for (const [l, r, tx, ty, base] of cut.spikes ?? []) p.poly([[cx + l, cy + base], [cx + tx, cy + ty], [cx + tx + 1, cy + ty], [cx + r + 1, cy + base]], fill);
}

/** Chỗ da đầu lộ ra khi nhìn từ phía trước. */
function bare(kind: NonNullable<Cut['bald']>, d: number, v: number): boolean {
  if (kind === 'troc') return true;
  if (kind === 'dinh') return v < -3.4 - Math.max(0, Math.abs(d - 0.6) - 6) * 2.4;
  if (kind === 'tran') return v > -9 + Math.abs(d - 1) * 0.1 && v < -2 && Math.abs(d - 1) < 6 - Math.max(0, -v - 6.4) * 1.6;
  return v < -6.4 && Math.abs(d) < 5.4;
}

/** Tóc phía trước khi nhìn chếch: chỏm, mái, tóc mai, lọn trước vai. */
export function hairFront(px: Px, a: Appearance, hair: Ramp, skin: Skin, cx: number, cy: number, sway: number, seed: number): void {
  const cut = cutOf(a.hairStyle), line = (cut.bald === 'troc' ? skin.line : hair[0]) as Hex;
  const [rx, ry] = cut.cap ?? [8.8, 9.2];
  const shade = strands(hair, cx, cy, seed, 0, cut.texture, cut.slick);
  const hairline = HAIRLINE[a.fringe];
  const [left, right] = ({ om: [5, 4], tai: [1.4, 1], gon: [-0.6, -1.4], noi: [-0.8, -0.8], la: [2.4, 1.4] } as Partial<Record<Sides, Pt>>)[cut.sides] ?? [0, -1];
  const girl = a.gender === 'nu';
  const edge = (x: number): number => {
    const d = Math.round(x - cx);
    if (cut.sides === 'noi') return cy + (d <= -5 || d >= 7 ? -0.6 : -2.8);
    if (d <= -5) return cy + left - (d < -7 && !girl ? 1 : 0);
    if (d >= 7) return cy + right;
    return cy + hairline(d);
  };
  const fade = FADES[cut.sides];
  const shaved = cut.sides === 'duoi';
  const cap = (x: number, y: number): Hex | null => {
    const limit = edge(x), d = x - cx, v = y - cy;
    if (y > limit) return null;
    const base = shade(x, y);
    if (cut.bald && bare(cut.bald, d, v)) return v < -7.4 ? skin.light : cut.bald === 'thua' ? mixHex(base, skin.shade, 0.55) : Math.abs(d - 1) > 6 ? skin.shade : skin.base;
    if (hair === HAIR.diem_bac && (d <= -4 || d >= 6) && v > -6) return mixHex(base, 0xc9ccd2, 0.3 + hash2(Math.round(x), Math.round(y), 4) * 0.45);
    if (cut.texture === 'cua') return mixHex(base, skin.shade, 0.3 + Math.max(0, (v + 6) * 0.07));
    const flank = d <= -5 || d >= 7;
    if (flank && shaved && v > -4) return v < -3 ? (hair[1] as Hex) : mixHex(hair[2] as Hex, skin.shade, 0.42);
    if (flank && fade !== undefined && v > fade) return mixHex(hair[2] as Hex, skin.shade, Math.min(0.72, 0.2 + (v - fade) * 0.13));
    if (cut.line !== undefined && Math.round(d) === cut.line && v < -4 && v > -9.4) return mixHex(hair[1] as Hex, skin.shade, 0.3);
    // Hàng tóc sát mặt tối hơn hai bậc nên mặt nổi lên mà không cần nét viền.
    if (y > limit - 1 || (cut.sides === 'om' && Math.abs(d - 1) > 5 && Math.abs(d - 1) < 7 && v > -4)) return hair[1] as Hex;
    return base;
  };
  // Viền chỉ vẽ phía ngoài: lớp tạm được viền rồi mới khoét khuôn mặt.
  px.part(line, (p) => {
    p.ellipse(cx - 0.8, cy - 1.4, rx, ry, (x, y) => (y < cy - 2 && y <= edge(x) ? cap(x, y) : null));
    crown(p, cut, cx, cy, (x, y) => (y <= edge(x) + (cut.sides === 'noi' ? 1 : 0) ? shade(x, y) : null));
  });
  px.ellipse(cx - 0.8, cy - 1.4, rx, ry, cap);
  if (cut.texture === 'xoan') for (const [x, y, r] of cut.bumps ?? []) { px.dot(cx + x + 0.6, cy + y - r * 0.4, tone(hair, 6)); px.dot(cx + x - 1, cy + y + r * 0.5, hair[1] as Hex); }
  if (cut.sides === 'la') {
    px.poly([[cx - 9, cy - 3], [cx - 5, cy - 1], [cx - 6, cy + 2], [cx - 11, cy + 4]], shade);
    px.poly([[cx + 6.6, cy - 3], [cx + 8.6, cy - 2], [cx + 11, cy + 2.4], [cx + 7, cy + 1]], shade);
  }
  if (cut.sides === 'gon') {
    // Vài sợi tóc mai thả trước tai.
    px.path([[cx - 5, cy - 2], [cx - 6, cy + 1], [cx - 6, cy + 4]], hair[2] as Hex);
    px.path([[cx + 7, cy - 2], [cx + 7, cy + 3]], hair[2] as Hex);
  }
  if (cut.locks !== undefined) {
    const drop = cut.locks, curl = cut.sheet?.hem;
    const bend = (y: number) => (curl === 'gon' ? Math.sin(y * 0.85) * 0.9 : curl === 'cup' && y > drop - 3 ? 1.4 : curl === 'tang' && y > drop - 2 ? -1 : 0) + (y > 4 ? sway * 0.25 : 0);
    for (let y = -2; y <= drop; y++) {
      const k = Math.max(0, y) / Math.max(1, drop), w = y < 3 ? 3.6 : 3.6 - k * 1.4;
      px.rect(cx - 9 + bend(y) + (y < 3 ? 0 : k * 1.6), cy + y, w, 1, shade);
      if (y <= drop - 2) px.rect(cx + 6.8 + bend(y + 2) * 0.6, cy + y, 2, 1, shade);
    }
    if (drop > 6) for (let y = 7; y <= drop; y++) px.dot(cx - 5 + bend(y) + Math.min(1, y / drop) * 1.6 - (y > drop - 2 ? 1 : 0), cy + y, hair[1] as Hex);
  }
  if (cut.scalp) {
    // Bím nằm sát da đầu, chạy từ trán vòng ra sau tai.
    const raised = cut.scalp === 'ha_lan';
    for (const path of [[[-4, -8], [-6, -6.6], [-7.4, -4], [-7.6, -1], [-7, 3]], [[5, -8], [6.4, -6.6], [7.4, -4], [7.2, 0]]] as const) {
      const draw = (p: Px) => path.forEach(([x, y], i) => { p.ellipse(cx + x, cy + y, raised ? 1.8 : 1.3, raised ? 1.7 : 1.3, (u) => tone(hair, (u < cx + x ? 5.6 : 3.2) - (i % 2))); });
      px.part(raised ? line : (hair[1] as Hex), draw);
    }
  }
  if (cut.half) {
    if (cut.half === 'tet') px.part(hair[1] as Hex, (p) => { for (let i = 0; i < 6; i++) p.ellipse(cx - 7 + i * 1.1, cy - 2 - i * 1.4, 1.2, 1.1, tone(hair, i % 2 ? 5.4 : 3.4)); });
    else px.path([[cx - 8, cy - 4], [cx - 5, cy - 7], [cx - 2, cy - 9]], hair[1] as Hex);
    if (cut.half === 'no') bow(px, cx - 6, cy - 8, accent(seed));
    if (cut.half === 'buoc') { px.part(line, (p) => p.ellipse(cx - 8, cy - 8, 2.8, 2.4, strands(hair, cx - 8, cy - 4, seed))); tieAt(px, a, cx - 6, cy - 7, seed, false); }
    if (cut.half === 'cang_cua') claw(px, a, cx - 7, cy - 4, seed, false);
  } else if (cut.claw) claw(px, a, cx - 8, cy, seed, false);
  if (a.fringe === 'mai_kep') { px.line(cx - 4, cy - 8, cx - 1, cy - 9, 0xf1d9a0); px.line(cx + 3, cy - 9, cx + 6, cy - 8, 0xf1d9a0); }
  for (const t of cut.tails ?? []) if (t.front) tail(px, a, hair, t, cx + t.at[0], cy + t.at[1], sway * 0.5, seed, false);
}

/** Nhìn từ sau lưng. */
export function hairBack(px: Px, a: Appearance, hair: Ramp, skin: Skin, cx: number, cy: number, sway: number, seed: number): void {
  const cut = cutOf(a.hairStyle), line = (cut.bald === 'troc' ? skin.line : hair[0]) as Hex;
  const [rx, ry] = cut.cap ?? [8.8, 9.2];
  const strand = strands(hair, cx, cy, seed, 0, cut.texture, cut.slick);
  const shade = (x: number, y: number): Hex => {
    const v = y - cy, bald = cut.bald;
    if (bald === 'troc' || (bald === 'dinh' && v < -1 - Math.max(0, Math.abs(x - cx) - 5) * 2) || (bald === 'thua' && v < -5)) return bald === 'thua' ? mixHex(strand(x, y), skin.shade, 0.5) : v < -7 ? skin.light : v > 2 ? skin.shade : skin.base;
    return strand(x, y);
  };
  const fade = FADES[cut.sides], shaved = cut.sides === 'duoi';
  const man = a.gender === 'nam';
  const bottom = cut.sides === 'noi' ? 2.4 : man && !cut.sheet ? (cut.sides === 'tai' || cut.sides === 'la' ? 6.6 : 5.4) : 9;
  px.part(line, (p) => {
    p.ellipse(cx, cy - 1.4, rx + 0.2, ry, (x, y) => {
      const v = y - cy;
      if (v > bottom) return null;
      if (cut.texture === 'cua') return mixHex(shade(x, y), skin.shade, 0.3 + Math.max(0, v + 3) * 0.05);
      if (shaved && v > 2.6) return v < 3.6 ? line : mixHex(hair[2] as Hex, skin.shade, 0.36);
      if (fade !== undefined && v > fade + 3) return mixHex(hair[2] as Hex, skin.shade, Math.min(0.7, 0.15 + (v - fade - 3) * 0.12));
      return shade(x, y);
    });
    if (cut.sheet) sheet(p, cut.sheet, cx + 0.4, cy, sway, seed, shade);
    crown(p, cut, cx, cy, shade);
  });
  if (cut.scalp) for (const s of [-1, 1]) px.part(cut.scalp === 'ha_lan' ? line : (hair[1] as Hex), (p) => { for (let i = 0; i < 5; i++) p.ellipse(cx + s * (3 + Math.sin(i * 0.8) * 1.6), cy - 8 + i * 3, 1.6, 1.5, (u) => tone(hair, (u < cx + s * 4 ? 5.4 : 3.2) - (i % 2))); });
  if (cut.half) {
    if (cut.half === 'tet') px.part(hair[1] as Hex, (p) => { for (let i = -6; i <= 6; i += 2) p.ellipse(cx + i, cy - 2 - Math.abs(i) * 0.4 + 2, 1.4, 1.2, tone(hair, i % 4 ? 5.4 : 3.4)); });
    else px.path([[cx - 8, cy - 4], [cx - 3, cy - 2], [cx + 3, cy - 2], [cx + 8, cy - 4]], hair[1] as Hex);
    if (cut.half === 'no') bow(px, cx, cy - 2, accent(seed));
    if (cut.half === 'buoc' || cut.half === 'tet') { px.part(line, (p) => p.poly([[cx - 1.5, cy - 1], [cx + 2, cy - 1], [cx + 2.4, cy + 6], [cx, cy + 9], [cx - 2, cy + 6]], strands(hair, cx, cy + 2, seed + 3, -1))); tieAt(px, a, cx, cy - 1, seed, true); }
  }
  if (cut.bun) bun(px, a, hair, cut.bun, cut.bun.rear, cx, cy, seed);
  if (cut.claw) claw(px, a, cx, cy - 2, seed, true);
  for (const t of cut.tails ?? []) tail(px, a, hair, t, cx + t.rear[0], cy + t.rear[1], sway, seed, true);
}
