import type { AcademyCut, AcademyDye, AcademyUniform, AcademyWear, Appearance } from '../../types';
import { bow } from '../hair';
import { SHOES_WHITE, WHITE, cloth, tone, weave } from '../materials';
import type { Look, Torso } from '../outfits';
import { mixHex, type Hex, type Px, type Ramp } from '../px';

/** Đồng phục Học viện Tinh Hoa: áo vét viền chỉ vàng, huy hiệu trên ngực, cà vạt sọc, váy ca rô. */
export type AcademyCostume = `hv_${AcademyWear}`;
const WEARS: ReadonlySet<string> = new Set<AcademyCostume>(['hv_chinh', 'hv_he', 'hv_dong', 'hv_the_thao']);
export const academyWearOf = (costume: string): AcademyWear | null => (WEARS.has(costume) ? (costume.slice(3) as AcademyWear) : null);
export const DEFAULT_ACADEMY_UNIFORM: AcademyUniform = { cut: 'hoang_gia', dye: 'do_ruou' };
/** Màu áo, màu ca rô đi cùng và màu cà vạt của từng tông. */
export const ACADEMY_DYES: Readonly<Record<AcademyDye, { name: string; coat: Hex; base: Hex; lines: readonly [Hex, Hex]; tie: Hex }>> = {
  do_ruou: { name: 'Đỏ rượu vang', coat: 0x8a2c3c, base: 0x7a3a44, lines: [0x3d2437, 0xe8c27c], tie: 0x2f3b5e },
  xanh_rung: { name: 'Xanh rừng thông', coat: 0x2f5b49, base: 0x3f6353, lines: [0x1f3d35, 0xe3c987], tie: 0x8a2c3c },
  xanh_dem: { name: 'Xanh dạ hội', coat: 0x2b3a68, base: 0x43537f, lines: [0x232c4e, 0xd9b46a], tie: 0xa83a44 },
  tim_than: { name: 'Tím hoàng gia', coat: 0x553a72, base: 0x665082, lines: [0x3a2951, 0xe3c987], tie: 0x2d6a6a },
};
export const ACADEMY_CUTS: Readonly<Record<AcademyCut, string>> = { hoang_gia: 'Vét hai hàng khuy', hoc_gia: 'Vét đơn, gi lê len', hai_quan: 'Vét cổ đứng, ngù vai' };
const GOLD: Hex = 0xe9c46a, GOLD_D: Hex = 0xb0843a;
const ramps = new Map<Hex, Ramp>(), dye = (h: Hex): Ramp => { let r = ramps.get(h); if (!r) ramps.set(h, (r = cloth(h))); return r; };
const GREY = cloth(0x8b90a2), CREAM = cloth(0xf2e6cd), SOCKS = cloth(0xf6f1e6);

export function academyLook(base: Look, a: Appearance, wear: AcademyWear): Look {
  const u = a.academy ?? DEFAULT_ACADEMY_UNIFORM, d = ACADEMY_DYES[u.dye], girl = a.gender === 'nu', coat = dye(d.coat);
  const below: Partial<Look> = girl ? { legs: 'vay', bottom: dye(d.base), plaid: d.lines, border: GOLD, socks: u.cut === 'hai_quan' ? dye(mixHex(d.coat, 0x1d1530, 0.35)) : SOCKS } : { legs: 'quan', bottom: u.cut === 'hai_quan' ? CREAM : GREY, flare: 0.5 };
  if (wear === 'the_thao') return { ...base, legs: 'quan', bottom: coat, stripe: GOLD, top: CREAM, sleeve: coat, longSleeve: true, outer: true, loose: 0.8, cuff: GOLD, shoes: SHOES_WHITE };
  if (wear === 'he') return { ...base, ...below, top: u.cut === 'hoc_gia' ? CREAM : coat, sleeve: WHITE, outer: true, cuff: d.coat };
  if (wear === 'dong') return { ...base, ...below, top: coat, sleeve: coat, longSleeve: true, outer: true, loose: 0.8, coat: 11, cuff: GOLD, ...(girl ? { tights: cloth(0x3b3446) } : {}) };
  return { ...base, ...below, top: coat, sleeve: coat, longSleeve: true, outer: true, cuff: GOLD };
}

export function academyDetails(px: Px, wear: AcademyWear, t: Torso): void {
  const { a, look, hx, neckY, hipY, x0, x1, back } = t, u = a.academy ?? DEFAULT_ACADEMY_UNIFORM, d = ACADEMY_DYES[u.dye], c = look.top, wide = x1 - x0 + 1, dark = tone(c, 1.5), light = tone(c, 5.2), girl = a.gender === 'nu';
  const crest = (x: number, y: number): void => { px.poly([[x, y], [x + 4, y], [x + 4, y + 3], [x + 2, y + 5], [x, y + 3]], GOLD); px.rect(x + 1, y + 1, 1, 2, d.tie); px.rect(x + 2.5, y + 1, 1, 2, mixHex(d.coat, 0x1d1530, 0.2)); };
  const shirt = (depth: number): void => px.poly([[hx - 2.4, neckY], [hx + 5, neckY], [hx + 1.4, neckY + depth]], (x, y) => tone(WHITE, 5.4 - ((x + y) % 3 === 0 ? 1 : 0)));
  // Cà vạt sọc chéo cho nam, nơ lụa cho nữ.
  const tie = (length: number): void => { if (girl) { bow(px, hx + 1, neckY + 3, d.tie); px.dot(hx + 1, neckY + 3, GOLD); } else { px.poly([[hx, neckY + 1], [hx + 3, neckY + 1], [hx + 3, neckY + length], [hx + 1.5, neckY + length + 2], [hx, neckY + length]], (x, y) => (Math.floor(x + y) % 3 === 0 ? GOLD : d.tie)); } };
  if (look.coat && t.standing) { const end = hipY + 1 + look.coat; px.part(c[0] as Hex, (p) => p.poly([[x0 - 0.6, hipY - 3], [x1 + 0.6, hipY - 3], [x1 + 2.2, end], [x0 - 2, end]], weave(c, hx, hipY, 5, (x) => 3.5 + (x - hx) * 0.1))); px.rect(x0 - 1.6, end - 1, wide + 3, 1, GOLD_D); if (!back) px.path([[hx + 1, hipY - 2], [hx + 1, end - 1]], dark); }
  if (wear === 'the_thao') {
    px.rect(x0, neckY + 1, wide, 4, weave(dye(d.coat), hx, neckY, 3, (x) => 4 + (x - hx) * 0.1)); px.rect(x0, neckY + 5, wide, 1, GOLD); px.rect(x0, hipY + 1, wide, 1, d.coat);
    if (!back) { px.rect(hx - 2, neckY - 1, 7, 2, tone(dye(d.coat), 2.4)); px.path([[hx + 1, neckY + 1], [hx + 1, hipY]], tone(c, 2)); crest(hx + 3, neckY + 7); }
    return;
  }
  px.rect(x0, hipY + 1, wide, 1, wear === 'dong' ? dark : GOLD_D);
  if (back) { if (wear !== 'he') px.path([[hx, hipY - 4], [hx, hipY + 1]], dark); return; }
  if (wear === 'he') { shirt(8); tie(6); px.path([[hx - 3, neckY], [hx + 1, neckY + 8], [hx + 5.4, neckY]], u.cut === 'hoc_gia' ? d.coat : GOLD); if (u.cut !== 'hoc_gia') for (const y of [10, 13]) px.dot(hx + 1, neckY + y, GOLD); else px.rect(x0, hipY - 1, wide, 1, d.coat); crest(hx + 4, neckY + 7); return; }
  if (u.cut === 'hai_quan') {
    // Cổ đứng, hàng khuy giữa nẹp vàng, hai ngù vai.
    px.rect(hx - 3, neckY - 2, 9, 3, tone(c, 4)); px.rect(hx - 3, neckY, 9, 1, GOLD); px.rect(hx + 1, neckY + 1, 1, hipY - neckY - 1, GOLD_D); for (let y = 3; y < hipY - neckY; y += 3) { px.dot(hx - 1, neckY + y, GOLD); px.dot(hx + 3, neckY + y, GOLD); }
    for (const x of [x0, x1 - 3]) { px.rect(x, neckY + 1, 4, 1, GOLD); px.rect(x, neckY + 2, 4, 1, GOLD_D); px.dot(x + 1, neckY + 3, GOLD); } crest(hx + 4, neckY + 6); return;
  }
  const depth = u.cut === 'hoang_gia' ? 7 : 9; shirt(depth); if (u.cut === 'hoc_gia') px.poly([[hx - 1.4, neckY + 3], [hx + 4, neckY + 3], [hx + 1.4, neckY + 9]], tone(CREAM, 4)); tie(5);
  // Ve áo viền chỉ vàng.
  for (const [s, m] of [[-3, -2], [5.6, 4.6]] as const) { px.path([[hx + s, neckY], [hx + m, neckY + 4], [hx + 1, neckY + depth + 1]], light); px.path([[hx + s + (s < 0 ? -1 : 1), neckY + 1], [hx + m + (s < 0 ? -1 : 1), neckY + 4], [hx + (s < 0 ? 0 : 2), neckY + depth + 1]], GOLD); }
  px.path([[hx + 1, neckY + depth + 2], [hx + 1, hipY + 1]], dark);
  if (u.cut === 'hoang_gia') for (const y of [9, 12]) { px.dot(hx - 1, neckY + y, GOLD); px.dot(hx + 3, neckY + y, GOLD); } else px.dot(hx + 2, neckY + 11, GOLD);
  px.rect(x0 + 1, hipY - 2, 4, 1, dark); px.rect(x1 - 4, hipY - 2, 4, 1, dark); crest(hx + 5, neckY + 5);
}
