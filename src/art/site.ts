import { CREAM, PAL } from './palette';
import { mixHex, type Hex, type Ramp } from './px';
import { R } from './ramps';

/**
 * Hồ sơ kiến trúc của trường theo cấp: khung nhà, hành lang, cổng, rào và mặt sân cùng đọc một chỗ nên luôn đồng bộ.
 * `level` 0 là khung nhà nội trú, không theo cấp trường.
 */
export interface Site {
  level: number;
  /** Tường chính và vệt nắng trên tường. */
  wall: Ramp; gloss: Hex;
  /** Gờ sàn, gờ mái, cột góc. */
  beam: Ramp; beamLine: Hex;
  /** Bệ móng Tầng 1. */
  base: Ramp; baseKind: 'gach_moc' | 'xi_mang' | 'gach_the' | 'da';
  floor: Ramp; floorKind: 'nut' | 'va' | 'tron' | 'ke' | 'gach' | 'hoa_van' | 'da';
  rail: { kind: 'ri' | 'sat' | 'inox' | 'kinh'; iron: Ramp; top: Hex };
  /** Mái và mũ trụ. */
  tile: Ramp; roof: 'co_dien' | 'ngoi' | 'phang' | 'giat_cap';
  /** Nét điểm: đinh, chóp, vòng rào. */
  trim: Ramp;
  /** Biển tên trên cổng và màu chữ. */
  board: readonly [Hex, Hex, Hex]; ink: string;
  yard: Ramp;
}

const MODERN_BOARD = [0xf5f2ea, 0xe8e5dc, 0xd3d5d8] as const, WOOD_BOARD = [0xb58a5e, 0x9b6f48, 0x835a3c] as const, BLUE_BOARD = [0x5f86a4, 0x466f92, 0x365a7c] as const, GOLD_BOARD = [0xfff0b8, 0xfbdd85, 0xf3c962] as const;
export const CLASSIC: Site = { level: 0, wall: R.wallCream, gloss: 0xfffaea, beam: R.green, beamLine: 0x5a7f66, base: R.stone, baseKind: 'da', floor: R.floorGrey, floorKind: 'gach', rail: { kind: 'sat', iron: R.steelBlue, top: CREAM }, tile: R.roofTile, roof: 'co_dien', trim: R.gold, board: [0x7fb0dc, 0x5f95c9, 0x4d82b8], ink: '#fff8dc', yard: R.pave };

const step = <T>(level: number, ...list: readonly (readonly [number, T])[]): T => { let out = (list[0] as readonly [number, T])[1]; for (const [from, value] of list) if (level >= from) out = value; return out; };
const cache = new Map<number, Site>();
/** Hồ sơ của một cấp, 1–20. */
export function siteOf(level: number): Site {
  let s = cache.get(level);
  if (!s) cache.set(level, (s = build(Math.max(1, Math.min(20, Math.round(level))))));
  return s;
}
function build(n: number): Site {
  const cleaned = PAL.voi_cu.map((c, i) => mixHex(c, PAL.tuong_vang[i] as Hex, 0.4)), kem = PAL.voi_cu.map((c, i) => mixHex(c, PAL.tuong_vang[i] as Hex, 0.8));
  const wall = step<Ramp>(n, [1, PAL.voi_cu], [2, cleaned], [4, kem], [5, PAL.tuong_vang], [9, PAL.tuong_vang.map((c, i) => mixHex(c, PAL.hoa_cuong[i] as Hex, 0.18))], [13, PAL.hien_dai]);
  const beam = step<Ramp>(n, [1, PAL.xi_mang], [4, PAL.hanh_lang.map((c, i) => mixHex(c, PAL.tuong_vang[i] as Hex, 0.4))], [5, PAL.hanh_lang.map((c, i) => mixHex(c, PAL.tuong_vang[i] as Hex, 0.3))], [9, PAL.hoa_cuong], [13, PAL.granite], [15, PAL.xanh_than]);
  const iron = step<Ramp>(n, [1, PAL.ri_sat], [2, PAL.chop_xanh.map((c, i) => mixHex(c, PAL.ri_sat[i] as Hex, 0.25))], [3, PAL.chop_xanh], [6, PAL.sat_xanh], [10, PAL.inox], [17, PAL.dong_vang]);
  return {
    level: n, wall, gloss: mixHex(wall[0] as Hex, CREAM, n < 4 ? 0.25 : 0.6), beam, beamLine: mixHex(beam[3] as Hex, beam[4] as Hex, 0.5),
    base: step<Ramp>(n, [1, PAL.gach_tau], [2, PAL.xi_mang], [8, PAL.gach_tau], [9, PAL.hoa_cuong], [13, PAL.granite]), baseKind: step(n, [1, 'gach_moc'], [2, 'xi_mang'], [8, 'gach_the'], [9, 'da']),
    floor: step<Ramp>(n, [1, PAL.xi_mang], [5, PAL.hanh_lang], [13, PAL.granite.map((c) => mixHex(c, CREAM, 0.25))]), floorKind: step(n, [1, 'nut'], [2, 'va'], [3, 'tron'], [4, 'ke'], [5, 'gach'], [12, 'hoa_van'], [13, 'da']),
    rail: { kind: step(n, [1, 'ri'], [3, 'sat'], [10, 'inox'], [14, 'kinh']), iron: step(n, [1, iron], [14, PAL.inox], [17, PAL.dong_vang]), top: step(n, [1, 0x9b7a5a], [2, 0x8fa89a], [3, 0xa9cbb9], [6, CREAM], [17, 0xf7e192]) },
    tile: step<Ramp>(n, [1, PAL.ngoi_do.map((c) => mixHex(c, 0x788565, 0.35))], [2, PAL.ngoi_do.map((c) => mixHex(c, 0x877f6e, 0.2))], [3, PAL.ngoi_do], [13, PAL.granite], [15, PAL.xanh_than]),
    roof: step(n, [1, 'ngoi'], [13, 'phang'], [15, 'giat_cap']),
    trim: step<Ramp>(n, [1, PAL.ri_sat], [2, iron], [5, PAL.dong_vang], [13, PAL.inox], [17, PAL.dong_vang]),
    board: step<readonly [Hex, Hex, Hex]>(n, [1, WOOD_BOARD], [4, BLUE_BOARD], [13, MODERN_BOARD], [17, GOLD_BOARD]), ink: step(n, [1, '#faf0d4'], [13, '#3a4c62'], [17, '#5a3617']),
    yard: step<Ramp>(n, [1, PAL.dat_nen], [3, PAL.xi_mang.map((c) => mixHex(c, 0xefe5d2, 0.3))], [5, PAL.gach_block.map((c) => mixHex(c, 0xf2e8d6, 0.3))], [11, PAL.hoa_cuong.map((c) => mixHex(c, CREAM, 0.25))], [13, PAL.granite.map((c) => mixHex(c, 0xf4efe4, 0.35))]),
  };
}
/** Cánh cổng dùng chung màu với rào. */
export const gateIron = (s: Site): Ramp => (s.level === 0 ? R.steelBlue : s.level < 3 ? (s.level === 1 ? PAL.ri_sat : PAL.chop_xanh) : s.level < 6 ? PAL.chop_xanh : s.level < 10 ? PAL.sat_xanh : s.level < 13 ? PAL.inox : s.level < 17 ? PAL.xanh_than : PAL.dong_vang);
