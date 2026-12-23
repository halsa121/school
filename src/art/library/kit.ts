import type { AnyHair, Fringe } from '../../data/looks';
import type { Appearance, FaceExpression } from '../../types';
import { FOOT_Y, MID_X, paintCharacter, type Costume, type Pose } from '../character';
import { shadow } from '../furniture';
import { INK, INK_SOFT, R } from '../ramps';
import { Px, ditherRamp, finePx, mixHex, smoothDouble, type Hex, type Pt, type Ramp } from '../px';
import { soften, type SoftenOptions } from '../soften';
import { caption } from './glyphs';
import { wear, type WornId } from './worn';

/** Một món trong kho đồ họa: gọi `paint(khung)` là có hình, dùng được ngay với `asset()` của game. */
export interface LibraryItem { id: string; label: string; frames: number; fps: number; paint: (frame: number) => Px }
export interface LibrarySection { id: string; label: string; items: readonly LibraryItem[] }
export const still = (id: string, label: string, paint: () => Px): LibraryItem => ({ id, label, frames: 1, fps: 1, paint });
export const clip = (id: string, label: string, frames: number, fps: number, paint: (frame: number) => Px): LibraryItem => ({ id, label, frames, fps, paint });

const base: Appearance = { gender: 'nam', hairStyle: 'nam_hoc_sinh', fringe: 'mai_nam_tia', hairColor: 'den', skin: 'vang', outfit: 'so_mi_quan_tay', outfitColor: 'blue', accessories: [] };
export const look = (gender: 'nam' | 'nu', hairStyle: AnyHair, fringe: Fringe, more: Partial<Appearance> = {}): Appearance => ({ ...base, gender, hairStyle, fringe, ...more });
/** Nhóm học sinh và thầy cô mẫu. */
export const CAST = {
  an: look('nam', 'nam_hoc_sinh', 'mai_nam_tia'), binh: look('nam', 'nam_two_block', 'mai_nam_bang', { hairColor: 'nau_dam', skin: 'ngam' }), cuong: look('nam', 'nam_ngoi_7_3', 'mai_nam_cheo', { skin: 'sang', accessories: ['kinh'] }), dung: look('nam', 'nam_dinh', 'mai_nam_vuot'),
  hoa: look('nu', 'nu_duoi_ngua_cao', 'mai_bay', { hairColor: 'nau_dam', accessories: ['day_chun_vai'] }), lan: look('nu', 'nu_ngang_vai_thang', 'mai_thua', { skin: 'sang', accessories: ['kep_toc'] }), mai: look('nu', 'nu_hai_bim_toc', 'ngoi_giua'), thu: look('nu', 'nu_dai_thang', 'mai_cheo', { hairColor: 'nau_sang' }),
  co: look('nu', 'gvn_bui_gay', 'ngoi_giua', { hairColor: 'nau_dam' }), coTre: look('nu', 'gvn_nua_kep', 'mai_bay', { hairColor: 'nau_sang', skin: 'sang', accessories: ['kep_cang_cua'] }), thay: look('nam', 'gvm_re_chuan', 'mai_nam_cheo'), thayGia: look('nam', 'gvm_muoi_tieu', 'mai_nam_cheo', { hairColor: 'muoi_tieu' }), thayThe: look('nam', 'gvm_hui_cao', 'mai_nam_khong', { skin: 'ngam' }),
  me: look('nu', 'gvn_duoi_thap', 'ngoi_giua', { hairColor: 'nau_dam' }), bo: look('nam', 'gvm_vien_gon', 'mai_nam_khong'),
} as const satisfies Record<string, Appearance>;

/** Một người ở mật độ cao, kèm phụ kiện đeo trên người. */
export function person(who: Appearance, costume: Costume, pose: Pose = 'idle', frame = 0, worn: readonly WornId[] = [], mood: FaceExpression = 'binh_thuong'): Px {
  const px = paintCharacter(who, costume, mood, pose, frame);
  const adult = !costume.startsWith('ak_') && /^(co|th|bh)_|^gv_/.test(costume);
  for (const id of worn) wear(px, id, { head: 29 - (adult ? 3 : 0), neck: 36 - (adult ? 3 : 0), hip: 50 - (adult ? 3 : 0) });
  return smoothDouble(px);
}

/** Tấm cảnh nhỏ: đồ vật được làm mềm từng lớp, người dán vào giữa nên vẫn giữ nét riêng. */
export class Stage {
  readonly px: Px;
  constructor(w: number, h: number) { this.px = finePx(w, h); }
  prop(draw: (p: Px) => void, options?: SoftenOptions): this {
    const p = finePx(this.px.w, this.px.h);
    draw(p);
    this.px.overlay(soften(p, options));
    return this;
  }
  /** Chân đặt tại (x, y); `flip` là quay mặt sang trái. */
  who(x: number, y: number, who: Appearance, costume: Costume, pose: Pose = 'idle', frame = 0, flip = false, more: { worn?: readonly WornId[]; mood?: FaceExpression; noShadow?: boolean } = {}): this {
    const sprite = person(who, costume, pose, frame, more.worn, more.mood ?? 'vui');
    if (!more.noShadow) { const p = finePx(this.px.w, this.px.h); for (let i = -11; i <= 11; i += 0.5) for (let j = -1; j <= 1; j += 0.5) if ((i / 11) ** 2 + j * j < 1.1) p.veil(x + i, y + j, 0x62464c, 0.24); this.px.overlay(p); }
    this.px.blit(sprite, flip ? x - (sprite.w - 1 - MID_X) : x - MID_X, y - FOOT_Y, flip);
    return this;
  }
}
export const object = (w: number, h: number, draw: (p: Px) => void, options?: SoftenOptions): Px => { const px = finePx(w, h); draw(px); return soften(px, options); };

/** Tô chuyển sắc dọc theo dải màu. */
export type Paint = (x: number, y: number) => Hex | null;
export const down = (ramp: Ramp, y0: number, h: number, bias = 0): Paint => (x, y) => ditherRamp([ramp[0] as Hex, ramp[1] as Hex, ramp[2] as Hex, ramp[3] ?? (ramp[2] as Hex)], bias + (y - y0) / h, x, y);
export const dyeRamp = (c: Hex): Ramp => [mixHex(c, 0xffffff, 0.42), mixHex(c, 0xffffff, 0.16), c, mixHex(c, 0x4a2f40, 0.24), mixHex(c, 0x3b2331, 0.46)];
export const COLORS: readonly Hex[] = [0xe0594a, 0xf2b63c, 0x5f9ed0, 0x6fb36a, 0xe58fb0, 0x9a80c4, 0xf08a4b, 0x58b0a8];

export function wheel(px: Px, x: number, base: number, r: number, spokes = true): void {
  px.ellipse(x, base - r, r, r, 0x4d4a55, 0x36333c);
  px.ellipse(x, base - r, r - 2, r - 2, spokes ? 0xf0ead9 : R.metal[1]);
  if (spokes) for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI + 0.3; px.line(x - Math.cos(a) * (r - 2.5), base - r - Math.sin(a) * (r - 2.5), x + Math.cos(a) * (r - 2.5), base - r + Math.sin(a) * (r - 2.5), 0x9aa1aa); }
  px.ellipse(x, base - r, 1.4, 1.4, 0x6b7078);
}
/** Ô che lớn, hai màu xen kẽ, viền rủ. */
export function parasol(px: Px, x: number, top: number, w: number, a: Hex, b: Hex, foot: number): void {
  px.box(x - 1, top + 4, 3, foot - top - 4, R.metal[1], INK_SOFT);
  const n = 7, h = w * 0.24;
  px.part(INK, (p) => {
    p.ellipse(x, top + h, w / 2, h, (i, j) => (j > top + h ? null : Math.floor(((i - x) / Math.max(4, Math.sqrt(Math.max(0, 1 - ((j - top - h) / h) ** 2)) * w / 2) + 1) * n / 2) % 2 ? mixHex(a, 0xffffff, j < top + h * 0.5 ? 0.12 : 0) : b));
    for (let i = 0; i < n; i++) { const u = x - w / 2 + (i * w) / n; p.poly([[u, top + h - 1], [u + w / n, top + h - 1], [u + w / n - 1, top + h + 4], [u + w / n / 2, top + h + 6], [u + 1, top + h + 4]], i % 2 ? mixHex(a, 0x3b2331, 0.1) : mixHex(b, 0x3b2331, 0.08)); }
  });
  px.ellipse(x, top - 1, 1.6, 1.6, R.gold[1], INK);
}
/** Biển chữ: chữ thật, đủ dấu, tự co để nằm gọn trong khung. */
export function sign(px: Px, text: string, x: number, y: number, w: number, h: number, paper: Hex = 0xfff3cf, ink: Hex = 0xc0392f): void {
  px.box(x, y, w, h, paper, INK_SOFT);
  caption(px, text, x + 1.5, y + 1, w - 3, h - 2, ink);
}
/** Đèn dây: bóng tròn vàng treo theo đường võng. */
export function lights(px: Px, x0: number, y0: number, x1: number, y1: number, sag: number, n: number, lit = true): void {
  const at = (t: number): Pt => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag];
  for (let t = 0; t < 1; t += 1 / ((x1 - x0) * 2)) { const [x, y] = at(t); px.speck(x, y, 0x4a372c); }
  for (let i = 0; i < n; i++) { const [x, y] = at((i + 0.5) / n); px.ellipse(x, y + 2.5, 1.6, 2, lit ? 0xffe28a : 0xf3ead6, 0xc98f3a); }
}
export { R, INK, INK_SOFT, shadow };
