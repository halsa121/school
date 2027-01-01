import type { Appearance, BoyBottom, GirlBottom, Outfit, SportBottom } from '../types';
import type { ActivityOutfit, DailyOutfit, SchoolOutfit, WinterOutfit } from '../data/looks';
import { tailoredOf, type TailoredId } from '../data/tailored';
import { DEFAULT_UNIFORMS, uniformHex } from '../data/uniforms';
import { academyDetails, academyLook, academyWearOf, type AcademyCostume } from './academy/wear';
import { bow } from './hair';
import { gloveOf } from './staffGear';
import { tailoredDetails, tailoredLook } from './tailoredArt';
import { CHARCOAL, DENIM, HAIR, LEATHER, SCHOOL, SHOES_DARK, SHOES_WHITE, SKIN, WHITE, cloth, paletteHex, shades, tone, tube, weave, type Skin } from './materials';
import { mixHex, type Fill, type Hex, type Px, type Ramp } from './px';

/** Trang phục có thể mặc lên người: đồng phục, đồ theo hoạt động và đồ của nhân viên. */
export type Costume = Outfit | ActivityOutfit | WinterOutfit | SchoolOutfit | TailoredId | AcademyCostume | 'bao_ve' | 'co_can_tin' | 'ngu_ktx';
/** Áo mưa trùm cả người, vẽ thành một tấm cánh dơi. */
export const isRaincoat = (costume: Costume): boolean => costume === 'bh_ao_mua' || costume === 'bv_ao_mua';

export interface Look {
  skin: Skin; hair: Ramp; top: Ramp; sleeve: Ramp; bottom: Ramp; shoes: Ramp;
  dress: boolean; tall: number; longSleeve: boolean; flare: number;
  /** Quần dài, chân váy tới gối hoặc quần đùi. */
  legs: 'quan' | 'vay' | 'dui';
  /** Váy dài quá gối chừng này điểm ảnh. */
  hem?: number;
  plaid?: readonly [Hex, Hex];
  /** Áo khoác, áo len phủ ngoài cạp; không có thì áo bỏ trong váy. */
  outer: boolean;
  /** Áo rộng thêm mỗi bên. */
  loose: number;
  /** Viền cổ tay hoặc viền tay áo. */
  cuff?: Hex;
  /** Sọc dọc ống quần. */
  stripe?: Hex;
  /** Sọc mảnh chạy dọc thân và tay áo. */
  pin?: Hex;
  /** Sọc viền quanh gấu váy. */
  border?: Hex;
  /** Yếm liền váy: mảnh trước ngực và hai dây vai. */
  bib?: true;
  /** Vạt áo khoác dài quá hông chừng này điểm ảnh. */
  coat?: number;
  socks: Ramp;
  /** Quần tất dày dưới chân váy. */
  tights?: Ramp;
  gloves?: Ramp;
  /** Đi ủng cao su. */
  boots?: true;
  /** Vai người lớn rộng thêm mỗi bên. */
  broad: number;
  /** Dép lê: chân trần, quai màu. */
  slippers?: Hex;
  /** Băng đỏ trên bắp tay trái của Đội Xung kích. */
  band?: true;
}

/** Kiểu may của cả bộ, tính sau khi đã biết đang mặc gì. */
export function lookOf(a: Appearance, costume: Costume, seed: number): Look {
  const drawn = dress(a, costume, seed), rain = isRaincoat(costume) ? (RAINCOATS[costume === 'bv_ao_mua' ? 0 : seed % 3] as Ramp) : null, look: Look = rain ? { ...drawn, top: rain, sleeve: rain, longSleeve: true, loose: 0.4, outer: true } : drawn;
  return { ...look, ...(look.tall > 0 ? { broad: 0.5 } : {}), ...(a.gear?.includes('bang_xung_kich') ? { band: true as const } : {}), ...(a.gear?.includes('ung') ? { boots: true as const, shoes: BOOT } : {}) };
}

export const RAINCOATS: readonly Ramp[] = [shades(0x84b8de, 0x3d7eb8, 0x2a5a8a, 0x19385c), shades(0xf6bdb4, 0xe29189, 0xb26468, 0x6b3340), shades(0xfbe08e, 0xe5b742, 0xb3853a, 0x634420)];
const PAJAMAS: readonly (readonly [Ramp, Hex])[] = [[shades(0xb9d3e0, 0x89adc4, 0x64859f, 0x3b5268), 0xfaf7f0], [shades(0xf7d6d9, 0xe8b5bd, 0xbd8593, 0x744a5a), 0xfaf7f0], [shades(0xf8f2e2, 0xeae0ca, 0xbfae95, 0x746352), 0xb38354]];
const NAVY_KNIT = cloth(0x3f5688), BEIGE_KNIT = cloth(0xd8b88e), NAVY_WOOL = cloth(0x33466f), WINE = cloth(0x8f3445), GREY_WOOL = cloth(0x8d93a3);
const SKY = cloth(0xa9cdee), HUE_PURPLE = cloth(0x9a74bd), WIND_BLUE = cloth(0x3d74bd), BOMBER = cloth(0x3a5a4e), CREAM = cloth(0xf0e4cc);
const OLIVE = cloth(0x7c8852), UNION = cloth(0x3a6cc0), CLASS_TEE = cloth(0x4fae9d), JERSEY = cloth(0xd9534a), VOVINAM = cloth(0x4a8fd0), PE_BLUE = cloth(0x4a83c4), PE_PANTS = cloth(0x35528a);
const FLEECE = cloth(0x2f5fa3), GREY_VEST = cloth(0x55617d), PUFFER = cloth(0x34507f), PUFFER_RED = cloth(0xb0413f), PUFFER_MINT = cloth(0x5fa99a), PUFFER_CAMEL = cloth(0xc89a62), TURTLENECK = cloth(0xeadfc8), WOOL_SKIRT = cloth(0x4a5670), TIGHTS = cloth(0x3b3a49);
const PUFFERS: readonly Ramp[] = [PUFFER, PUFFER_RED, PUFFER_MINT, PUFFER_CAMEL];
const WOOLS: readonly Ramp[] = [0xc8463f, 0x3f6fb0, 0xe3b04b, 0x4f8f74, 0xe9e2d2, 0x8a5f9c].map(cloth);
/** Màu len của khăn, mũ, găng: một người dùng cả bộ cùng màu. */
export const woolOf = (seed: number): Ramp => WOOLS[seed % WOOLS.length] as Ramp;
const GUARD = shades(0x5c7da6, 0x35527a, 0x223657, 0x142138);
const BOOT = cloth(0x2f7454);
const SOCKS_NAVY = cloth(0x3a4a70);
const HOODIES: readonly Ramp[] = [0xc9b3e0, 0xf0b9c2, 0xa9cfd8, 0xd9d4c8, 0x9fb4d6].map(cloth);
export const hoodieOf = (seed: number): Ramp => HOODIES[seed % HOODIES.length] as Ramp;

/** Vải theo màu đã chọn cho đồng phục; mỗi màu chỉ pha một lần. */
const DYES = new Map<Hex, Ramp>();
const dye = (hex: Hex): Ramp => { let ramp = DYES.get(hex); if (!ramp) DYES.set(hex, (ramp = hex === uniformHex('trang') ? WHITE : hex === uniformHex('xanh_than') ? SCHOOL : cloth(hex))); return ramp; };

/** Quần hoặc váy đã chọn, tính ra dáng và vải. */
function bottomLook(kind: BoyBottom | GirlBottom | SportBottom, hex: Hex): Partial<Look> {
  const ramp = dye(hex);
  switch (kind) {
    case 'vay_xep_ly': return { legs: 'vay', bottom: ramp };
    case 'vay_vien': return { legs: 'vay', bottom: ramp, border: mixHex(hex, hex === uniformHex('trang') || hex === uniformHex('kem') ? 0x34456a : 0xfaf7f0, 0.82) };
    case 'vay_yem': return { legs: 'vay', bottom: ramp, bib: true };
    case 'vay_dai': return { legs: 'vay', bottom: ramp, hem: 5 };
    case 'vay_caro': case 'quan_ke': return { ...(kind === 'vay_caro' ? { legs: 'vay' as const } : {}), bottom: ramp, plaid: [mixHex(hex, 0x1d2338, 0.45), mixHex(hex, 0xfaf7f0, 0.5)] };
    case 'quan_lung': return { legs: 'dui', bottom: ramp };
    case 'quan_suong': return { bottom: ramp, flare: 2.2 };
    case 'quan_soc': return { bottom: ramp, flare: 0.5, stripe: hex === uniformHex('trang') ? 0x9aa6b8 : 0xe4e7eb };
    case 'quan_tay': case 'quan_tron': return { bottom: ramp, flare: 0.5 };
  }
}

function dress(a: Appearance, costume: Costume, seed: number): Look {
  const girl = a.gender === 'nu', rubber = gloveOf(a.gear);
  const base: Look = {
    skin: SKIN[a.skin], hair: HAIR[a.hairColor], top: WHITE, sleeve: WHITE, bottom: SCHOOL,
    shoes: a.accessories.includes('giay_trang') ? SHOES_WHITE : SHOES_DARK, dress: false, tall: 0, broad: 0, longSleeve: false, flare: 0.5,
    legs: 'quan', outer: false, loose: 0, socks: WHITE, ...(rubber ? { gloves: cloth(rubber) } : a.accessories.includes('gang_tay') ? { gloves: woolOf(seed) } : {}),
  };
  const color = cloth(paletteHex(a.outfitColor));
  const skirt = (ramp: Ramp, plaid?: readonly [Hex, Hex]): Partial<Look> => (girl ? { legs: 'vay', bottom: ramp, ...(plaid ? { plaid } : {}) } : {});
  const wear = a.uniform ?? DEFAULT_UNIFORMS;
  const tailored = tailoredOf(costume);
  if (tailored) return tailoredLook({ ...base, ...bottomLook(girl ? wear.main.girl : wear.main.boy, uniformHex(wear.main.bottom)) }, tailored);
  const elite = academyWearOf(costume);
  if (elite) return academyLook(base, a, elite);
  switch (costume as Exclude<Costume, TailoredId | AcademyCostume>) {
    case 'dp_chinh_khoa': {
      const m = wear.main, top = dye(uniformHex(m.color)), worn = { ...base, ...bottomLook(girl ? m.girl : m.boy, uniformHex(m.bottom)) };
      if (m.top === 'gile' || m.top === 'vet_coc') return { ...worn, top, outer: true };
      if (m.top === 'ke_soc') return { ...worn, top, sleeve: top, pin: mixHex(uniformHex(m.tie), uniformHex(m.color), 0.35), cuff: uniformHex(m.tie) };
      return { ...worn, top, sleeve: top, ...(m.top === 'so_mi' ? {} : { cuff: uniformHex(m.tie) }) };
    }
    case 'dp_the_duc': case 'dp_the_duc_dong': {
      const s = wear.sport, color = dye(uniformHex(s.color)), warm = costume === 'dp_the_duc_dong', kind = girl ? s.girl : s.boy;
      const plain = (s.top === 'co_tron' || s.top === 'vat_cheo') && !warm;
      // Trời lạnh thì quần lửng đổi sang quần dài.
      return { ...base, ...bottomLook(warm && kind === 'quan_lung' ? 'quan_tron' : kind, uniformHex(s.bottom)), top: plain ? WHITE : color, sleeve: color, longSleeve: warm, shoes: SHOES_WHITE, cuff: 0xe0e3e9, outer: true, loose: warm ? 1 : 0 };
    }
    case 'dp_mua_dong': {
      const w = wear.winter, coat = dye(uniformHex(w.color)), second = uniformHex(w.second);
      const worn: Look = { ...base, ...bottomLook(girl ? w.girl : w.boy, uniformHex(w.bottom)), tights: TIGHTS, top: coat, longSleeve: true, outer: true };
      if (w.top === 'gile_len') return { ...worn, sleeve: wear.main.top === 'gile' ? WHITE : dye(uniformHex(wear.main.color)) };
      return { ...worn, sleeve: coat, ...(w.top === 'phi_cong' ? { sleeve: dye(second) } : {}), ...(w.top === 'mang_to' ? { coat: 8 } : {}), loose: { ao_gio: 1, vest_mong: 0, ao_phao: 1.6, ao_len: 0.6, phi_cong: 1, len_khoac: 0.6, mang_to: 0.8 }[w.top], cuff: w.top === 'vest_mong' ? 0xe0e3e9 : w.top === 'phi_cong' ? uniformHex(w.color) : w.top === 'mang_to' ? tone(coat, 1.6) : second };
    }
    case 'ao_dai_trang': { const silk = dye(uniformHex(wear.main.aoDai)); return { ...base, top: silk, sleeve: silk, bottom: WHITE, dress: true, longSleeve: true }; }
    case 'ao_dai_tim': return { ...base, top: HUE_PURPLE, sleeve: HUE_PURPLE, bottom: WHITE, dress: true, longSleeve: true };
    case 'so_mi_quan_tay': return { ...base, longSleeve: girl || seed % 3 === 0 };
    case 'so_mi_vay_xanh': return { ...base, ...skirt(SCHOOL) };
    case 'so_mi_vay_caro': return { ...base, ...skirt(cloth(0x5b6d86), [0x2f4365, 0xd98a7a]) };
    case 'blazer_xanh': return { ...base, top: NAVY_WOOL, sleeve: NAVY_WOOL, longSleeve: true, outer: true, cuff: 0xe0e3e9, bottom: GREY_WOOL, ...skirt(GREY_WOOL), socks: SOCKS_NAVY };
    case 'blazer_do': return { ...base, top: WINE, sleeve: WINE, longSleeve: true, outer: true, cuff: 0xe0e3e9, ...skirt(cloth(0x9c4350), [0x4a2438, 0xe8c79a]), socks: SOCKS_NAVY };
    case 'gile_len': return { ...base, top: NAVY_KNIT, outer: true, ...skirt(cloth(0x7a8296), [0x3f4c6e, 0xe6e9ee]) };
    case 'polo': return { ...base, cuff: 0x3f7cc0 };
    case 'so_mi_xanh': return { ...base, top: SKY, sleeve: SKY, ...skirt(SCHOOL) };
    case 'thuy_thu': return { ...base, cuff: 0x3f5688, ...skirt(NAVY_WOOL), socks: SOCKS_NAVY };
    case 'ao_khoac_gio': return { ...base, top: WIND_BLUE, sleeve: WIND_BLUE, longSleeve: true, outer: true, loose: 1, cuff: 0xe0e3e9 };
    case 'cardigan': return { ...base, top: BEIGE_KNIT, sleeve: BEIGE_KNIT, longSleeve: true, outer: true, cuff: 0xb08a60, ...skirt(SCHOOL) };
    case 'bomber': return { ...base, top: BOMBER, sleeve: CREAM, longSleeve: true, outer: true, loose: 1, cuff: 0x3a5a4e };
    case 'the_duc': return { ...base, sleeve: PE_BLUE, bottom: PE_PANTS, shoes: SHOES_WHITE, flare: 0.5, cuff: 0xe0e3e9, stripe: 0xe4e7eb, outer: true };
    case 'the_duc_dong': return { ...base, top: PE_PANTS, sleeve: PE_BLUE, longSleeve: true, bottom: PE_PANTS, shoes: SHOES_WHITE, flare: 0.5, cuff: 0xe0e3e9, stripe: 0xe4e7eb, outer: true, loose: 1 };
    case 'dong_gio': return { ...base, top: FLEECE, sleeve: FLEECE, longSleeve: true, outer: true, loose: 1, cuff: 0x24406e };
    case 'dong_gile': return { ...base, top: WINE, longSleeve: true, outer: true, ...skirt(WOOL_SKIRT), tights: TIGHTS };
    case 'dong_vest': return { ...base, top: GREY_VEST, sleeve: GREY_VEST, longSleeve: true, outer: true, cuff: 0xe0e3e9, bottom: CHARCOAL, ...skirt(cloth(0x5b6d86), [0x36456a, 0xd9c7a0]), tights: TIGHTS };
    case 'dong_phao': { const puff = PUFFERS[seed % PUFFERS.length] as Ramp; return { ...base, top: puff, sleeve: puff, longSleeve: true, outer: true, loose: 1.6 }; }
    case 'dong_len': return { ...base, top: TURTLENECK, sleeve: TURTLENECK, longSleeve: true, outer: true, loose: 0.6, cuff: 0xc9b68f, ...skirt(cloth(0x7d4a4a), [0x4a2a38, 0xe2b98a]), tights: TIGHTS };
    case 'quoc_phong': return { ...base, top: OLIVE, sleeve: OLIVE, bottom: OLIVE, longSleeve: true, flare: 0.7 };
    case 'ao_doan': return { ...base, top: UNION, sleeve: UNION, longSleeve: true, bottom: CHARCOAL, flare: 0.7 };
    case 'ao_lop': return { ...base, top: CLASS_TEE, sleeve: CLASS_TEE, outer: true, loose: 1, bottom: DENIM, shoes: SHOES_WHITE };
    case 'ao_clb': return { ...base, top: JERSEY, sleeve: JERSEY, cuff: 0xfcfcfb, outer: true, legs: 'dui', bottom: WHITE, socks: JERSEY, shoes: SHOES_WHITE };
    case 'vo_phuc': return { ...base, top: VOVINAM, sleeve: VOVINAM, longSleeve: true, outer: true, loose: 0.8, bottom: VOVINAM, flare: 1.4 };
    case 'gv_so_mi': return { ...base, top: color, sleeve: color, bottom: CHARCOAL, shoes: LEATHER, tall: 3, longSleeve: true, flare: 0.6 };
    case 'gv_ao_dai': return { ...base, top: color, sleeve: color, bottom: WHITE, shoes: LEATHER, dress: true, tall: 3, longSleeve: true };
    case 'gv_vest': return { ...base, top: CHARCOAL, sleeve: CHARCOAL, bottom: CHARCOAL, shoes: LEATHER, tall: 3, longSleeve: true, flare: 0.6, outer: true };
    case 'gv_the_thao': return { ...base, top: color, sleeve: color, bottom: DENIM, shoes: SHOES_WHITE, tall: 3, longSleeve: true, flare: 0.8, outer: true };
    case 'ngu_ktx': { const [suit, trim] = PAJAMAS[seed % PAJAMAS.length] as readonly [Ramp, Hex]; return { ...base, top: suit, sleeve: suit, bottom: suit, longSleeve: seed % 2 === 0, outer: true, loose: 0.6, flare: 1, cuff: trim, slippers: [0x82bda2, 0xe29189, 0x6da5d9][seed % 3] as Hex }; }
    case 'bao_ve': return { ...base, top: GUARD, sleeve: GUARD, tall: 3, flare: 0.6 };
    case 'co_can_tin': return { ...base, top: cloth(0xe78c9d), sleeve: cloth(0xe78c9d), bottom: DENIM };
  }
}

export function arm(px: Px, look: Look, sx: number, sy: number, hx: number, hy: number, bend: number, far: boolean): void {
  const ex = (sx + hx) / 2 + bend, ey = (sy + hy) / 2 + 1;
  const { skin, sleeve, cuff } = look;
  const vai = weave(sleeve, sx, sy, 3, (x) => (far ? 2.4 : 3.6) - (x > (sx + hx) / 2 + 1 ? 0.8 : 0) + (sleeve === WHITE ? 0.9 : 0)) as (x: number, y: number) => Hex | null, { pin } = look;
  const fill: Fill = pin === undefined ? vai : (x, y) => (Math.round(x - sx) % 3 === 0 ? pin : vai(x, y));
  // Bàn tay và cẳng tay.
  px.part(skin.line, (p) => {
    if (!look.longSleeve) tube(p, ex, ey - 1, 2, hx, hy, 2, (x) => (x > hx ? skin.shade : skin.base));
    const glove = look.gloves;
    p.rect(hx - 1, hy - 1, 3, 3, (x, y) => (glove ? tone(glove, y > hy ? 3 : x > hx ? 4 : 5) : y > hy ? skin.shade : x > hx ? skin.base : skin.light));
  });
  px.part(sleeve[0] as Hex, (p) => {
    if (look.longSleeve) {
      // Cổ tay lùi vào theo hướng cẳng tay, nên giơ lên, duỗi ngang hay buông xuống thì bàn tay vẫn ló ra khỏi ống tay áo.
      const reach = Math.hypot(hx - ex, hy - ey) || 1, back = Math.min(hy < ey + 2 ? 3.4 : 1.8, reach * 0.8);
      const [wx, wy] = [hx - ((hx - ex) / reach) * back, hy - ((hy - ey) / reach) * back];
      tube(p, sx, sy, 4 + look.loose, ex, ey, 4 + look.loose, fill);
      tube(p, ex, ey, 4 + look.loose, wx, wy, 5, fill);
      if (cuff !== undefined) tube(p, wx - (wx - ex) * 0.12, wy - (wy - ey) * 0.12, 4, wx, wy, 4, cuff);
    } else {
      const [wx, wy] = [sx + (ex - sx) * 0.85, sy + (ey - sy) * 0.85];
      tube(p, sx, sy, 4, wx, wy, 5 + look.loose, fill);
      if (cuff !== undefined) tube(p, wx, wy, 5, wx, wy + 0.5, 5, cuff);
    }
  });
  if (look.band && far) {
    const [bx, by] = [sx + (ex - sx) * 0.62, sy + (ey - sy) * 0.62];
    px.rect(bx - 2, by - 1, 5, 3, 0xd43b34); px.rect(bx - 2, by - 1, 5, 1, 0xf26e57); px.rect(bx - 2, by + 2, 5, 1, 0x99212b); px.dot(bx + 1, by, 0xfbe997);
  }
}

export function shoe(px: Px, look: Look, x: number, y: number, w: number): void {
  const { shoes } = look;
  if (look.slippers !== undefined) {
    px.part(look.skin.line, (p) => { p.rect(x + 1, y - 2, w - 2, 2, look.skin.base); p.rect(x, y, w, 1, mixHex(look.slippers as Hex, 0x2a2140, 0.35)); });
    px.rect(x + 2, y - 2, 3, 2, look.slippers);
    return;
  }
  px.part(shoes[0] as Hex, (p) => {
    p.rect(x, y - 2, w, 2, (u, v) => tone(shoes, (v < y - 1 ? 3.4 : 2.4) + (u > x + 2 && u < x + w - 1 ? 1.6 : 0)));
    p.rect(x, y, w, 1, tone(shoes, shoes === SHOES_WHITE ? 3 : 1));
  });
  if (shoes === SHOES_WHITE) px.dot(x + w - 3, y - 1, 0x8fb4dc);
}

const flesh = (skin: Skin, x: number): Fill => (u) => (u > x + 0.6 ? skin.shade : skin.base);

export function leg(px: Px, look: Look, hipX: number, hipY: number, footX: number, footY: number, ground: number, back: boolean, seed: number, far: boolean): void {
  const lift = Math.max(0, ground - footY);
  const kneeX = (hipX + footX) / 2 + lift * 0.5, kneeY = (hipY + footY) / 2;
  const { bottom, flare, socks, skin, stripe } = look;
  shoe(px, look, footX - 3, footY, back ? 6 : 7);
  // Sáng dồn vào giữa ống quần, tối ở mép trong và dưới gối.
  const fill = weave(bottom, hipX, hipY, seed, (x, y) => {
    const k = (y - hipY) / Math.max(1, footY - hipY);
    const mid = hipX + (footX - hipX) * k;
    return (far ? 2.9 : 3.5) + (x - mid) * 0.38 + (k > 0.55 && k < 0.8 ? -0.9 : 0) + (k > 0.88 ? 0.9 : 0) - (k < 0.12 ? 1.2 : 0) + (bottom === WHITE ? 0.8 : 0);
  });
  if (look.legs === 'quan') {
    const cloth = look.plaid ? skirtFill(look, hipX, hipY, seed) : fill;
    px.part(bottom[0] as Hex, (p) => {
      tube(p, hipX, hipY, 5, kneeX, kneeY, 5, cloth);
      tube(p, kneeX, kneeY, 5, footX - 0.4, footY - 4, 5 + flare * 1.6, cloth);
    });
    // Ống ủng trùm ngoài gấu quần.
    if (look.boots) { const x = footX - 3; px.part(0x1f4a3a, (p) => p.rect(x, footY - 8, 6, 6, (u) => (u < x + 1 ? 0x3f8f68 : 0x2f7454))); }
    if (stripe !== undefined && !far) px.path([[hipX - 2, hipY + 2], [kneeX - 2, kneeY], [footX - 2.6, footY - 4]], stripe);
    return;
  }
  if (look.tights) {
    const { tights } = look, knit: Fill = (x) => tone(tights, (far ? 2.6 : 3.4) + (x > kneeX ? -0.8 : 0.4));
    px.part(tights[0] as Hex, (p) => { tube(p, hipX, hipY, 4, kneeX, kneeY, 4, knit); tube(p, kneeX, kneeY, 4, footX - 0.4, footY - 4, 3, knit); });
    return;
  }
  // Chân trần, tất tới nửa bắp chân.
  px.part(skin.line, (p) => { tube(p, hipX, hipY, 4, kneeX, kneeY, 4, flesh(skin, kneeX)); tube(p, kneeX, kneeY, 4, footX - 0.4, footY - 4, 3, flesh(skin, footX)); });
  const sock = look.legs === 'dui' || socks !== WHITE ? 0.3 : 0.62;
  px.part(socks[0] as Hex, (p) => tube(p, kneeX + (footX - kneeX) * sock, kneeY + (footY - 4 - kneeY) * sock, 3.4, footX - 0.4, footY - 4, 3.4, (x) => tone(socks, x > footX ? 3 : 4.6)));
  if (look.legs === 'dui') px.part(bottom[0] as Hex, (p) => tube(p, hipX, hipY, 6, hipX + (kneeX - hipX) * 0.8, hipY + (kneeY - hipY) * 0.8, 7, fill));
}

/** Nếp váy hoặc ô caro, bám theo hông để không trôi khi bước. */
export function skirtFill(look: Look, x0: number, y0: number, seed: number): Fill {
  const { bottom, plaid } = look;
  const pleat = weave(bottom, x0, y0, seed, (x) => 3.7 + (((Math.round(x - x0) % 3) + 3) % 3 === 0 ? -1.5 : 0.3));
  if (!plaid) return pleat;
  const [dark, bright] = plaid;
  return (x, y) => {
    const u = ((Math.round(x - x0) % 4) + 4) % 4, v = ((Math.round(y - y0) % 4) + 4) % 4;
    if (u === 0 && v === 0) return dark;
    if (u === 2 && v !== 2) return bright;
    if (v === 2 && u !== 2) return bright;
    return u === 0 || v === 0 ? (bottom[2] as Hex) : (bottom[4] as Hex);
  };
}

export function standingSkirt(px: Px, look: Look, hx: number, hipY: number, swing: number, seed: number): void {
  const sw = swing * 1.6, wide = 7.6 + Math.abs(swing) * 1.4, hem = hipY + 8 + (look.hem ?? 0);
  px.part(look.bottom[0] as Hex, (p) => p.poly([[hx - 4.6, hipY - 3], [hx + 5.6, hipY - 3], [hx + 6.6, hipY], [hx + wide + 0.6 + sw, hem], [hx + 3 + sw, hem + 1], [hx - 3 + sw, hem + 1], [hx - wide + sw, hem], [hx - 5.6, hipY]], skirtFill(look, hx, hipY, seed)));
  px.rect(hx - 4, hipY - 3, 10, 1, look.bottom[1] as Hex);
  if (look.border !== undefined) { const half = Math.round(wide); px.rect(hx - half + 1 + Math.round(sw), hem - 2, half * 2, 1, look.border); }
}

export interface Torso {
  a: Appearance; costume: Costume; look: Look; seed: number; back: boolean;
  hx: number; neckY: number; hipY: number; x0: number; x1: number;
  /** Đang đứng, nên tà áo và vạt áo khoác buông hết cỡ. */
  standing: boolean;
}

/** Trang phục có cổ sơ mi, đeo được nơ hoặc cà vạt. */
const COLLARED: ReadonlySet<Costume> = new Set<Costume>(['so_mi_quan_tay', 'so_mi_vay_xanh', 'so_mi_vay_caro', 'blazer_xanh', 'blazer_do', 'gile_len', 'so_mi_xanh', 'cardigan', 'gv_so_mi', 'dong_vest']);
const DAILY: ReadonlySet<Costume> = new Set<DailyOutfit>(['ao_dai_trang', 'ao_dai_tim', 'so_mi_quan_tay', 'so_mi_vay_xanh', 'so_mi_vay_caro', 'blazer_xanh', 'blazer_do', 'gile_len', 'polo', 'so_mi_xanh', 'thuy_thu', 'ao_khoac_gio', 'cardigan', 'bomber']);
export const isDaily = (costume: Costume): boolean => DAILY.has(costume) || costume === 'dp_chinh_khoa';

function vNeck(px: Px, t: Torso, depth: number, trim?: Hex): void {
  const { hx, neckY } = t;
  px.poly([[hx - 2, neckY], [hx + 4.6, neckY], [hx + 1.4, neckY + depth]], (x, y) => tone(WHITE, 5.4 - ((x + y) % 3 === 0 ? 1 : 0)));
  if (trim !== undefined) px.path([[hx - 3, neckY], [hx + 1, neckY + depth], [hx + 5, neckY]], trim);
}

/** Cổ áo, cúc, viền, huy hiệu: phần nhận diện của từng bộ. */
export function garmentDetails(px: Px, t: Torso): void {
  const tailored = tailoredOf(t.costume);
  if (tailored) { tailoredDetails(px, tailored, t); return; }
  const elite = academyWearOf(t.costume);
  if (elite) { academyDetails(px, elite, t); return; }
  const { a, costume, look, hx, neckY, hipY, x0, x1, back, seed } = t;
  const c = look.top, dark = tone(c, 1.6), wide = x1 - x0 + 1;
  const wear = a.uniform ?? DEFAULT_UNIFORMS, winter = costume === 'dp_mua_dong' ? wear.winter.top : null, school = costume === 'dp_chinh_khoa' ? wear.main.top : null;
  const trim = uniformHex(wear.main.tie);
  const second = uniformHex(wear.winter.second);
  if (look.coat && t.standing) {
    const end = hipY + 1 + look.coat;
    px.part(c[0] as Hex, (p) => p.poly([[x0 - 0.4, hipY - 3], [x1 + 0.4, hipY - 3], [x1 + 1.6, end], [x0 - 1.4, end]], weave(c, hx, hipY, 5, (x) => 3.5 + (x - hx) * 0.1)));
    if (!back) px.path([[hx + 1, hipY - 2], [hx + 1, end]], dark);
  }
  if (look.pin !== undefined) for (let x = x0 + 1; x < x1; x += 3) px.rect(x, neckY + 1, 1, hipY - neckY + (look.legs === 'vay' ? -3 : 1), look.pin);
  if (school === 'phoi_vai') { px.rect(x0, neckY + 1, wide, 4, weave(dye(trim), hx, neckY, seed, (x) => 4 + (x - hx) * 0.1)); px.rect(x0, neckY + 5, wide, 1, mixHex(trim, 0x1d1530, 0.35)); }
  if (school === 'vet_coc') {
    // Áo vét cộc tay: vai liền tay áo trắng, gấu lơ vê, hai túi.
    px.rect(x0, hipY + 1, wide, 1, dark); for (const x of [x0 + 1, x1 - 4]) px.rect(x, hipY - 3, 4, 1, dark);
  }
  if (winter === 'phi_cong') { px.rect(x0, hipY, wide, 2, second); px.rect(x0, hipY + 1, wide, 1, mixHex(second, 0x1d1530, 0.3)); }
  if (winter === 'len_khoac') { for (let y = neckY + 3; y < hipY; y += 3) px.rect(x0 + 1, y, wide - 2, 1, tone(c, 3.1)); px.rect(x0, hipY + 1, wide, 1, second); }
  if (costume === 'dp_the_duc' && wear.sport.top === 'vat_cheo') for (let y = neckY + 1; y <= hipY + 1; y++) { const u = Math.round(((y - neckY) / (hipY - neckY + 1)) * (wide - 1)); px.rect(x0, y, Math.max(1, wide - u), 1, tone(look.sleeve, y < neckY + 4 ? 4.6 : 4)); px.dot(x0 + Math.max(1, wide - u), y, tone(look.sleeve, 1.8)); }
  if (winter === 'ao_gio') {
    // Mảng phối màu thứ hai ở vai và gấu, ngăn bằng một sọc trắng mảnh.
    px.rect(x0, neckY + 1, wide, 5, weave(dye(second), hx, neckY, seed, (x) => 4.2 + (x - hx) * 0.1));
    px.rect(x0, neckY + 6, wide, 1, 0xf4f6f8); px.rect(x0, hipY + 1, wide, 1, second);
  }
  if (winter === 'gile_len' || winter === 'ao_len') px.rect(x0, hipY + 1, wide, 1, second);
  if (school === 'gile') px.rect(x0, hipY + 1, wide, 1, trim);
  if (look.bib && !look.outer) {
    // Yếm: hai dây vai, mảnh vải trước ngực nối xuống chân váy.
    const w = look.bottom; px.rect(hx - 4, neckY, 2, 6, tone(w, 3.6)); px.rect(hx + 4, neckY, 2, 6, tone(w, 3));
    px.part(w[0] as Hex, (p) => p.rect(hx - 4, neckY + (back ? 7 : 6), 10, hipY - neckY - 7, weave(w, hx, neckY, seed, () => 3.7)));
    if (!back) { px.dot(hx - 3, neckY + 7, 0xf2d58a); px.dot(hx + 4, neckY + 7, 0xf2d58a); }
  }
  if (costume === 'dp_the_duc' && wear.sport.top === 'phoi_vai') {
    px.rect(x0, neckY + 1, wide, 4, weave(WHITE, hx, neckY, seed, () => 4.8)); px.rect(x0, neckY + 5, wide, 1, tone(c, 1.8));
  }
  if (costume === 'dp_the_duc' && wear.sport.top === 'co_tron') {
    px.poly([[x0, neckY], [x0 + 4, neckY], [x0 + 1, neckY + 11], [x0, neckY + 11]], tone(look.sleeve, 4));
    px.poly([[x1 - 3, neckY], [x1 + 1, neckY], [x1 + 1, neckY + 11], [x1, neckY + 11]], tone(look.sleeve, 3));
  }
  if (costume === 'dp_the_duc_dong') { px.rect(x0, neckY + 5, wide, 2, 0xe4e7eb); px.rect(x0, neckY + 7, wide, 1, tone(look.bottom, 4)); }
  if (costume === 'ao_khoac_gio') {
    // Phối trắng ở nửa dưới, sọc đỏ ngăn hai màu.
    px.rect(x0, neckY + 7, wide, hipY - neckY - 4, weave(WHITE, hx, neckY, seed, (x) => 4.4 + (x - hx) * 0.1));
    px.rect(x0, neckY + 6, wide, 1, 0xdc5a4c);
  }
  if (costume === 'bomber' || costume === 'cardigan' || costume === 'gile_len') px.rect(x0, hipY + 1, wide, 1, costume === 'bomber' ? 0xd9a24a : tone(c, 2));
  if (costume === 'the_duc') {
    px.poly([[x0, neckY], [x0 + 4, neckY], [x0 + 1, neckY + 11], [x0, neckY + 11]], tone(PE_BLUE, 4));
    px.poly([[x1 - 3, neckY], [x1 + 1, neckY], [x1 + 1, neckY + 11], [x1, neckY + 11]], tone(PE_BLUE, 3));
  }
  if (costume === 'dong_gio') {
    // Phối trời và trắng ở vai, viền phản quang mảnh.
    px.rect(x0, neckY + 1, wide, 5, weave(cloth(0x8fc0e6), hx, neckY, seed, () => 4.2));
    px.rect(x0, neckY + 6, wide, 1, 0xf4f6f8); px.rect(x0, hipY + 1, wide, 1, 0x24406e);
  }
  if (costume === 'dong_phao' || winter === 'ao_phao') {
    // Đường trần chia áo thành từng khúc phồng.
    for (let y = neckY + 4; y <= hipY + 1; y += 4) { px.rect(x0, y, wide, 1, tone(c, 1.6)); px.rect(x0 + 1, y + 1, wide - 3, 1, tone(c, 5.4)); }
  }
  if (costume === 'dong_len' || winter === 'ao_len') {
    for (let x = x0 + 1; x <= x1 - 1; x += 3) for (let y = neckY + 3; y < hipY; y += 2) px.dot(x + ((y >> 1) % 2), y, tone(c, 2.8));
    px.rect(x0, hipY + 1, wide, 1, winter ? second : tone(c, 2.4));
  }
  if (costume === 'dong_gile') {
    // Hàng quả trám trên nền len.
    for (const x of [hx - 3, hx + 4]) for (const [d, w] of [[0, 1], [1, 3], [2, 1]] as const) px.rect(x - (w >> 1), neckY + 8 + d, w, 1, 0xe8c98f);
    px.dot(hx + 1, neckY + 11, 0xe8c98f); px.rect(x0, hipY + 1, wide, 1, tone(c, 2));
  }
  if (costume === 'the_duc_dong') { px.rect(x0, neckY + 5, wide, 2, 0xe4e7eb); px.rect(x0, neckY + 7, wide, 1, 0xdc5a4c); }
  if (back) {
    if (costume === 'thuy_thu' || school === 'thuy_thu') { px.poly([[hx - 5, neckY], [hx + 6, neckY], [hx + 5, neckY + 6], [hx - 4, neckY + 6]], school ? trim : tone(NAVY_KNIT, 4)); px.path([[hx - 4, neckY + 1], [hx - 3, neckY + 5], [hx + 4, neckY + 5], [hx + 5, neckY + 1]], 0xf2f4f6); }
    else if (costume === 'ao_clb') { px.rect(hx - 2, neckY + 4, 1, 6, 0xfcfcfb); px.box(hx, neckY + 4, 4, 6, tone(c, 4), 0xfcfcfb); }
    else if (['the_duc', 'ao_khoac_gio', 'ao_lop', 'bomber', 'dong_gio', 'the_duc_dong', 'dp_the_duc', 'dp_the_duc_dong'].includes(costume) || winter === 'ao_gio') { px.rect(hx - 3, neckY + 4, 7, 1, costume === 'the_duc' ? 0x6f9bd0 : 0xf4f1ea); if (costume !== 'the_duc') px.rect(hx - 2, neckY + 2, 5, 1, 0xf4f1ea); }
    else px.path([[hx, neckY + 4], [hx, neckY + 11]], tone(c, 2.6));
    return;
  }
  const collar = (color: Hex, open = true) => {
    if (open) px.poly([[hx - 1, neckY], [hx + 3, neckY], [hx + 1, neckY + 2.6]], look.skin.shade);
    px.path([[hx - 2, neckY], [hx + 1, neckY + 3], [hx + 4, neckY]], color);
  };
  const buttons = (n: number, from = 5, gap = 3, color = dark) => { for (let i = 0; i < n; i++) px.dot(hx + 1, neckY + from + i * gap, color); };
  const lapels = (trim: Hex) => {
    vNeck(px, t, 7);
    px.path([[hx - 3, neckY], [hx - 2, neckY + 4], [hx + 1, neckY + 8]], trim); px.path([[hx + 5, neckY], [hx + 4, neckY + 4], [hx + 1, neckY + 8]], trim);
    px.path([[hx + 1, neckY + 9], [hx + 1, hipY + 1]], dark); for (const y of [9, 12]) px.dot(hx + 2, neckY + y, 0xe9d6a6);
  };
  /** Cà vạt của nam hoặc nơ của nữ theo màu trường chọn. */
  const tie = (length: number) => {
    const color = trim;
    if (a.gender === 'nu') bow(px, hx + 1, neckY + 2, color);
    else { px.rect(hx + 1, neckY + 1, 1, length, color); px.dot(hx + 1, neckY + 1, mixHex(color, 0xfaf7f0, 0.3)); if (length > 6) px.rect(hx + 1, neckY + length - 1, 2, 2, mixHex(color, 0x2a2140, 0.3)); }
  };
  /** Cổ vuông thủy thủ viền trắng. */
  const sailor = (color: Hex) => {
    px.poly([[hx - 5, neckY], [hx - 1, neckY], [hx + 1, neckY + 6], [hx - 4, neckY + 5]], color); px.poly([[hx + 7, neckY], [hx + 3, neckY], [hx + 1, neckY + 6], [hx + 6, neckY + 5]], color);
    px.path([[hx - 4, neckY + 1], [hx - 3, neckY + 4], [hx, neckY + 5]], 0xf2f4f6); px.path([[hx + 6, neckY + 1], [hx + 5, neckY + 4], [hx + 2, neckY + 5]], 0xf2f4f6);
  };
  const poloCollar = (color: Hex) => { px.poly([[hx - 3, neckY], [hx + 5, neckY], [hx + 1, neckY + 4]], color); px.poly([[hx - 1, neckY], [hx + 3, neckY], [hx + 1, neckY + 2.6]], look.skin.shade); };
  const badge = (x: number, y: number) => { px.rect(x, y, 2, 3, uniformHex(wear.main.badge)); px.dot(x, y, 0xf7e2a0); };
  switch (costume) {
    case 'ngu_ktx': {
      // Cổ bẻ mềm, hàng cúc, túi ngực và vài chấm hoa nhỏ.
      const trim = look.cuff as Hex; buttons(3); collar(tone(c, 6)); px.rect(hx + 3, neckY + 5, 3, 1, trim);
      for (const [x, y] of [[-3, 6], [-2, 10], [4, 9]] as const) px.dot(hx + x, neckY + y, trim);
      break;
    }
    case 'dp_chinh_khoa':
      if (school === 'vien_co') { collar(trim); tie(9); }
      else if (school === 'thuy_thu') { sailor(trim); if (a.gender === 'nu') bow(px, hx + 1, neckY + 7, mixHex(trim, 0xfaf7f0, 0.25)); else px.rect(hx + 1, neckY + 6, 1, 5, trim); }
      else if (school === 'polo') { poloCollar(trim); px.rect(hx + 1, neckY + 3, 1, 3, trim); }
      else if (school === 'gile') { vNeck(px, t, 6, trim); if (a.gender === 'nu') bow(px, hx + 1, neckY + 2, trim); else px.rect(hx + 1, neckY + 1, 1, 5, trim); }
      else if (school === 'co_tau') { px.rect(hx - 1, neckY - 1, 5, 2, tone(c, 5.6)); px.rect(hx - 1, neckY + 1, 5, 1, trim); px.dot(hx + 1, neckY, trim); px.path([[hx + 1, neckY + 2], [hx + 1, hipY]], tone(c, 3)); buttons(3, 4, 3, trim); }
      else if (school === 'phoi_caro') {
        const check = (x: number, y: number) => ((Math.round(x) + Math.round(y)) % 2 ? trim : mixHex(trim, 0xfaf7f0, 0.5));
        px.poly([[hx - 3, neckY], [hx + 5, neckY], [hx + 1, neckY + 4]], check); px.poly([[hx - 1, neckY], [hx + 3, neckY], [hx + 1, neckY + 2.6]], look.skin.shade);
        px.rect(hx + 3, neckY + 6, 3, 3, check); buttons(3);
      }
      else if (school === 'vet_coc') { lapels(trim); if (a.gender === 'nu') bow(px, hx + 1, neckY + 2, trim); else px.rect(hx + 1, neckY + 1, 1, 5, trim); }
      else if (school === 'phoi_vai') { collar(0xf6f7f9); buttons(3, 7, 3); }
      else { collar(c === WHITE ? tone(c, 6) : 0xf6f7f9); buttons(3); }
      if (school === 'vet_coc') badge(hx - 4, neckY + 7); else if (school !== 'phoi_caro' && !look.bib) badge(hx + 4, neckY + (school === 'thuy_thu' ? 8 : school === 'phoi_vai' ? 7 : 5));
      break;
    case 'dp_the_duc':
      if (wear.sport.top === 'polo') { collar(0xfcfcfb); px.rect(hx + 1, neckY + 3, 1, 3, 0xfcfcfb); px.rect(hx - 3, neckY + 7, 9, 1, 0xf4f6f8); }
      else if (wear.sport.top === 'khoa_keo') { px.rect(hx - 2, neckY - 1, 7, 2, tone(c, 5)); px.rect(hx - 2, neckY + 1, 7, 1, 0xf4f6f8); px.rect(hx + 1, neckY + 1, 1, 5, 0xf4f6f8); px.dot(hx + 1, neckY + 6, 0xe3b04b); for (const x of [x0, x1]) px.rect(x, neckY + 3, 1, hipY - neckY - 2, 0xf4f6f8); }
      else { px.rect(hx - 1, neckY, 4, 1, look.skin.shade); px.path([[hx - 2, neckY], [hx + 1, neckY + 2], [hx + 4, neckY]], wear.sport.top === 'phoi_vai' ? tone(look.sleeve, 2.6) : tone(look.sleeve, 4)); }
      badge(hx + 4, neckY + (wear.sport.top === 'phoi_vai' ? 7 : 4));
      break;
    case 'dp_the_duc_dong': px.rect(hx - 2, neckY - 1, 7, 2, tone(c, 5)); px.path([[hx + 1, neckY + 1], [hx + 1, hipY + 1]], 0xe4e7eb); break;
    case 'dp_mua_dong':
      if (winter === 'ao_gio') { px.rect(hx - 3, neckY - 1, 9, 2, tone(c, 3)); px.path([[hx + 1, neckY + 1], [hx + 1, hipY + 1]], 0xe6ebf0); badge(hx + 4, neckY + 9); }
      else if (winter === 'gile_len') { vNeck(px, t, 6, second); if (wear.main.top === 'vien_co') tie(5); badge(hx + 4, neckY + 7); }
      else if (winter === 'ao_phao') { px.rect(hx - 4, neckY - 1, 11, 3, tone(c, 5)); px.rect(hx - 4, neckY + 1, 11, 1, tone(c, 2)); px.path([[hx + 1, neckY], [hx + 1, hipY + 1]], second); badge(hx + 4, neckY + 6); }
      else if (winter === 'ao_len') { px.rect(hx - 3, neckY - 2, 8, 3, (x) => tone(c, x % 2 ? 5 : 3.4)); px.rect(hx - 3, neckY + 1, 8, 1, second); badge(hx + 4, neckY + 6); }
      else if (winter === 'phi_cong') { px.rect(hx - 3, neckY - 1, 9, 2, second); px.path([[hx + 1, neckY + 1], [hx + 1, hipY - 1]], tone(c, 1.4)); for (const y of [4, 7, 10]) px.dot(hx + 2, neckY + y, 0xf4f1ea); badge(hx - 4, neckY + 5); }
      else if (winter === 'len_khoac') { vNeck(px, t, 6, second); px.path([[hx + 1, neckY + 7], [hx + 1, hipY + 1]], second); for (const y of [8, 11]) px.dot(hx + 2, neckY + y, 0xf2d58a); if (wear.main.top === 'vien_co') tie(5); badge(hx - 4, neckY + 7); }
      else if (winter === 'mang_to') {
        vNeck(px, t, 5); px.path([[hx - 4, neckY], [hx - 3, neckY + 4], [hx, neckY + 6]], tone(c, 1.6)); px.path([[hx + 6, neckY], [hx + 5, neckY + 4], [hx + 2, neckY + 6]], tone(c, 1.6));
        for (const y of [8, 11]) { px.dot(hx - 1, neckY + y, second); px.dot(hx + 3, neckY + y, second); } px.rect(x0, hipY - 2, wide, 1, tone(c, 1.6)); badge(hx + 5, neckY + 7);
      }
      else { lapels(second); if (wear.main.top === 'vien_co') tie(5); badge(hx - 4, neckY + 6); }
      break;
    case 'so_mi_quan_tay': case 'so_mi_vay_xanh': case 'so_mi_vay_caro': case 'so_mi_xanh': case 'gv_so_mi': case 'bao_ve': case 'co_can_tin':
      collar(tone(c, 6)); buttons(3);
      break;
    case 'blazer_xanh': case 'blazer_do': {
      vNeck(px, t, 7);
      px.path([[hx - 3, neckY], [hx - 2, neckY + 4], [hx + 1, neckY + 8]], tone(c, 5)); px.path([[hx + 5, neckY], [hx + 4, neckY + 4], [hx + 1, neckY + 8]], tone(c, 5));
      px.path([[hx + 1, neckY + 9], [hx + 1, hipY + 1]], dark);
      px.dot(hx + 2, neckY + 9, 0xf2cf7a); px.dot(hx + 2, neckY + 12, 0xf2cf7a);
      px.rect(hx + 4, neckY + 6, 2, 2, 0xe9c46a); px.dot(hx + 4, neckY + 7, 0xb4483e);
      break;
    }
    case 'gile_len': vNeck(px, t, 6, 0xf0e4cc); px.rect(x0, hipY, wide, 1, 0xf0e4cc); break;
    case 'cardigan':
      px.poly([[hx - 1, neckY], [hx + 4, neckY], [hx + 3, hipY + 2], [hx, hipY + 2]], (x, y) => tone(WHITE, 5.4 - ((x + y) % 4 === 0 ? 1 : 0)));
      px.path([[hx - 2, neckY], [hx - 1, hipY + 2]], tone(c, 2)); px.path([[hx + 5, neckY], [hx + 4, hipY + 2]], tone(c, 2));
      for (let i = 0; i < 3; i++) px.dot(hx - 2, neckY + 4 + i * 4, 0x7a5638);
      px.rect(hx - 4, hipY - 3, 2, 1, tone(c, 2));
      break;
    case 'polo':
      poloCollar(0x3f7cc0);
      px.rect(hx + 1, neckY + 3, 1, 3, 0x3f7cc0); px.rect(hx + 3, neckY + 5, 2, 1, 0xdc5a4c);
      break;
    case 'thuy_thu':
      sailor(tone(NAVY_KNIT, 4));
      if (a.gender === 'nu') bow(px, hx + 1, neckY + 7, 0xd9584a); else px.rect(hx + 1, neckY + 6, 1, 5, 0xd9584a);
      break;
    case 'ao_khoac_gio': px.path([[hx + 1, neckY + 1], [hx + 1, hipY + 1]], 0x9ea5b4); px.rect(hx - 2, neckY, 7, 1, tone(c, 2)); px.rect(hx + 3, neckY + 3, 2, 1, 0xf4f1ea); break;
    case 'bomber':
      px.rect(hx - 3, neckY, 8, 1, 0xd9a24a); px.path([[hx + 1, neckY + 1], [hx + 1, hipY]], tone(c, 1));
      px.path([[hx - 2, neckY + 7], [hx - 3, neckY + 4], [hx - 1, neckY + 4]], 0xf6d488); px.dot(hx - 2, neckY + 5, 0xf6d488);
      for (const y of [4, 8, 12]) px.dot(hx + 2, neckY + y, 0xf0e4cc);
      break;
    case 'the_duc': collar(0x4a83c4); px.rect(hx - 1, neckY + 5, 4, 1, 0x6f9bd0); px.rect(hx, neckY + 7, 3, 1, 0x9dbbe0); break;
    case 'dong_gio':
      px.rect(hx - 3, neckY - 1, 9, 2, tone(c, 3)); px.rect(hx - 2, neckY - 1, 7, 1, 0xf0e9da);
      px.path([[hx + 1, neckY + 1], [hx + 1, hipY + 1]], 0xe6ebf0); px.rect(hx + 4, neckY + 9, 1, 3, tone(c, 1.6)); px.rect(hx - 3, neckY + 9, 1, 3, tone(c, 1.6));
      break;
    case 'dong_phao':
      px.rect(hx - 4, neckY - 1, 11, 3, tone(c, 5)); px.rect(hx - 4, neckY + 1, 11, 1, tone(c, 2));
      px.path([[hx + 1, neckY], [hx + 1, hipY + 1]], 0xe9e4d8);
      break;
    case 'dong_len': px.rect(hx - 3, neckY - 2, 8, 3, (x) => tone(c, x % 2 ? 5 : 3.4)); px.rect(hx - 3, neckY + 1, 8, 1, tone(c, 2.4)); break;
    case 'dong_gile': vNeck(px, t, 6, 0xe8c98f); px.rect(hx + 1, neckY + 1, 1, 5, 0x34456a); break;
    case 'dong_vest':
      vNeck(px, t, 7);
      px.path([[hx - 3, neckY], [hx - 2, neckY + 4], [hx + 1, neckY + 8]], tone(c, 5.4)); px.path([[hx + 5, neckY], [hx + 4, neckY + 4], [hx + 1, neckY + 8]], tone(c, 5.4));
      px.path([[hx + 1, neckY + 9], [hx + 1, hipY + 1]], dark); for (const y of [9, 12]) px.dot(hx + 2, neckY + y, 0xe9d6a6);
      px.rect(hx - 4, neckY + 10, 3, 1, dark); px.rect(hx + 4, neckY + 10, 2, 1, dark);
      break;
    case 'the_duc_dong': px.rect(hx - 2, neckY - 1, 7, 2, tone(PE_BLUE, 4)); px.path([[hx + 1, neckY + 1], [hx + 1, hipY + 1]], 0xe4e7eb); break;
    case 'quoc_phong':
      collar(tone(c, 6)); buttons(2);
      for (const x of [hx - 3, hx + 3]) { px.rect(x, neckY + 5, 3, 3, tone(c, 2.6)); px.rect(x, neckY + 5, 3, 1, tone(c, 5.4)); }
      px.rect(hx - 3, neckY, 1, 1, 0xd9483e); px.rect(hx + 5, neckY, 1, 1, 0xd9483e);
      px.rect(x0, hipY - 1, wide, 2, 0x6d4a30); px.rect(hx, hipY - 1, 3, 2, 0xe2b95c);
      break;
    case 'ao_doan':
      collar(tone(c, 6)); buttons(3, 5, 3, 0xcfe0f6);
      px.rect(hx - 3, neckY + 5, 3, 1, tone(c, 6)); px.rect(hx + 3, neckY + 5, 3, 1, tone(c, 6));
      px.rect(hx + 4, neckY + 3, 2, 2, 0xf2cf5c); px.dot(hx + 4, neckY + 3, 0xd9483e);
      px.rect(x0 + 1, hipY + 1, wide - 2, 1, 0x26242c);
      break;
    case 'ao_lop':
      px.rect(hx - 1, neckY, 4, 1, look.skin.shade); px.path([[hx - 2, neckY + 1], [hx + 1, neckY + 2], [hx + 4, neckY + 1]], tone(c, 6));
      // Hình in: ngôi sao cười.
      px.poly([[hx + 1, neckY + 3], [hx + 5, neckY + 7], [hx + 1, neckY + 11], [hx - 2, neckY + 7]], 0xffd96a); px.dot(hx, neckY + 6, 0x7a4a2c); px.dot(hx + 3, neckY + 6, 0x7a4a2c); px.rect(hx + 1, neckY + 8, 2, 1, 0xd9584a);
      break;
    case 'vo_phuc': px.path([[hx - 3, neckY], [hx, neckY + 6], [hx + 1, hipY - 2]], tone(c, 6), 1); px.path([[hx + 4, neckY], [hx + 1, neckY + 5]], tone(c, 6), 1); px.rect(hx - 6, hipY - 2, 13, 2, 0xf2c14a); px.rect(hx, hipY, 1, 5, 0xe0a52c); px.rect(hx + 2, hipY, 1, 4, 0xf2c14a); break;
    case 'ao_clb': collar(0xfcfcfb); px.rect(hx - 2, neckY + 5, 1, 5, 0xfcfcfb); px.box(hx, neckY + 5, 4, 5, tone(c, 4), 0xfcfcfb); break;
    case 'gv_vest':
      px.poly([[hx - 1, neckY], [hx + 4, neckY], [hx + 1.5, neckY + 7]], (x, y) => tone(WHITE, 5.6 - (x + y) % 2));
      if (a.gender === 'nam') px.rect(hx + 1, neckY + 1, 1, 5, 0xb4483e);
      px.dot(hx + 1, neckY + 9, 0xd8b36a);
      break;
    case 'gv_the_thao': px.path([[hx + 1, neckY + 1], [hx + 1, neckY + 13]], tone(c, 6)); px.path([[x0, neckY + 3], [x0, neckY + 12]], 0xf4f1ea); break;
    default: break;
  }
  if (costume === 'co_can_tin') {
    const apron = cloth(0xf4e3c0);
    px.poly([[hx - 3, neckY + 4], [hx + 5, neckY + 4], [hx + 6, hipY + 6], [hx - 4, hipY + 6]], weave(apron, hx, neckY, 7, () => 4.4));
    px.rect(hx - 1, hipY - 2, 4, 3, tone(apron, 2.6));
  }
  if (costume === 'bao_ve') { px.rect(hx - 3, neckY + 4, 2, 1, 0xf2c95c); px.rect(hx + 4, neckY + 4, 1, 2, 0xf2c95c); px.rect(x0 + 1, hipY, wide - 2, 1, 0x27262c); px.dot(hx + 1, hipY, 0xd8b36a); }
  if (COLLARED.has(costume)) {
    const covered = costume !== 'gv_so_mi' && look.outer;
    if (a.accessories.includes('ca_vat')) { const n = covered ? 5 : 9; px.rect(hx + 1, neckY + 1, 1, n, 0xb4483e); px.dot(hx + 1, neckY + 1, 0xd9705f); if (!covered) px.rect(hx + 1, neckY + 8, 2, 2, 0x96362f); }
    else if (a.accessories.includes('no')) bow(px, hx + 1, neckY + 2, 0xd9584a);
  }
}

/** Đồ đeo trên ngực áo: huy hiệu, bảng tên, thẻ học sinh. */
export function chestItems(px: Px, { a, costume, hx, neckY, back }: Torso): void {
  if (back || !isDaily(costume)) return;
  const has = (id: Appearance['accessories'][number]) => a.accessories.includes(id);
  if (has('huy_hieu_doan')) { px.rect(hx + 3, neckY + 4, 2, 2, 0xf4f6f8); px.dot(hx + 3, neckY + 4, 0xd9483e); px.dot(hx + 4, neckY + 5, 0x3f7cc0); }
  if (has('bang_ten')) { px.rect(hx - 4, neckY + 5, 4, 2, 0x3f6fb4); px.rect(hx - 4, neckY + 5, 4, 1, 0xf6f8fa); }
  if (has('the_hoc_sinh')) {
    px.path([[hx - 2, neckY], [hx + 1, neckY + 8]], 0x3f7cc0); px.path([[hx + 4, neckY], [hx + 1, neckY + 8]], 0x5b95d6);
    px.box(hx - 1, neckY + 8, 5, 5, 0xfbfcfd, 0x6f8fb8); px.rect(hx, neckY + 9, 1, 2, 0xe6a273); px.rect(hx + 2, neckY + 10, 1, 1, 0x9ea5b4);
  }
}

/** Áo chống nắng khoác ngoài, mũ trùm gập sau gáy. */
export function sunHoodie(px: Px, { look, hx, neckY, hipY, x0, x1, back, seed }: Torso): void {
  const c = look.sleeve;
  px.part(c[0] as Hex, (p) => {
    p.poly([[x0, neckY], [x1, neckY], [x1 + 1, neckY + 3], [x1 + 1, hipY + 2], [x0 - 1, hipY + 2], [x0 - 1, neckY + 3]], weave(c, hx, neckY, seed, (x) => 4 + (x - hx) * 0.16));
    p.ellipse(hx, neckY + 0.6, 6, back ? 3.4 : 1.6, (_, y) => tone(c, y > neckY + 1 ? 2.6 : 5));
  });
  if (back) return;
  px.path([[hx + 1, neckY + 2], [hx + 1, hipY + 2]], tone(c, 1.6));
  px.path([[hx - 1, neckY + 2], [hx - 1, neckY + 6]], 0xfaf7f0); px.path([[hx + 3, neckY + 2], [hx + 3, neckY + 5]], 0xfaf7f0);
  px.path([[hx - 4, hipY - 2], [hx - 2, hipY - 4]], tone(c, 2)); px.path([[hx + 6, hipY - 2], [hx + 4, hipY - 4]], tone(c, 2));
}

/** Khăn len quấn cổ, một đầu buông trước ngực. */
export function scarf(px: Px, { hx, neckY, back, seed }: Torso, sway: number): void {
  const c = woolOf(seed), knit: Fill = (x, y) => tone(c, (Math.round(x + y) % 3 === 0 ? 3 : 4.6) - (y > neckY + 1 ? 0.6 : 0));
  px.part(c[0] as Hex, (p) => {
    if (!back) { p.rect(hx - 3 + sway * 0.4, neckY + 2, 3, 8, knit); for (let i = 0; i < 3; i += 2) p.dot(hx - 3 + i + sway * 0.4, neckY + 10, c[5] as Hex); }
    p.rect(hx - 4, neckY - 2, 10, 4, knit); p.rect(hx - 5, neckY - 1, 12, 2, knit);
  });
  if (!back) { px.rect(hx - 3 + sway * 0.4, neckY + 7, 3, 1, c[6] as Hex); px.path([[hx - 4, neckY], [hx + 1, neckY + 1], [hx + 6, neckY]], c[2] as Hex); }
}

/** Mũ len có quả bông, phủ chỏm đầu và lật gấu trước trán. */
export function woolHat(px: Px, cx: number, cy: number, seed: number): void {
  const c = woolOf(seed);
  px.part(c[0] as Hex, (p) => {
    p.ellipse(cx - 0.4, cy - 5, 9.6, 7.4, (x, y) => (y > cy - 5 ? null : tone(c, (Math.round(x - cx) % 3 === 0 ? 3 : 4.6) + (x > cx + 2 ? 0.5 : 0) - (y < cy - 10 ? 0 : 0.3))));
    p.rect(cx - 10, cy - 6, 20, 3, (x) => tone(c, Math.abs(Math.round(x - cx)) % 2 ? 5.4 : 4));
    p.ellipse(cx, cy - 13.6, 2.6, 2.4, (x, y) => ((x + y) % 2 ? 0xfdf8ee : 0xe6dccb));
  });
}
