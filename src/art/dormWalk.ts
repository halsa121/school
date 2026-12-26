import type { DormRank } from '../types';
import { WALKWAY } from '../engine/worldLayout';
import * as F from './furniture';
import { bedding, type Who } from './interior/dorm';
import { crisp } from './crisp';
import { PAL } from './palette';
import { finePx, hash2, mixHex, type Hex, type Px, type Ramp } from './px';
import { INK, INK_SOFT, R } from './ramps';

/** Đoạn hành lang trước mỗi phòng ở, đổi theo hạng phòng: mặt sàn, lan can, cột đèn và đồ đặt ngoài cửa. */
export const PORCH = { w: 264, lift: 26, rail: 46, post: { w: 16, h: 84, y: 34 } } as const;
const BRASS: Hex = 0xd9ae4e, LEDGE: Hex = 0xfbe6a2, EXIT: Hex = 0x74b570;
const lid = (c: Hex, y: number) => (_: number, j: number): Hex => (j < y + 1.3 ? mixHex(c, 0xfffaf0, 0.4) : c);
const chip = (px: Px, x: number, y: number, w: number, h: number, c: Hex, r = 1.4): void => px.part(INK, (p) => p.slab(x, y, w, h, r, lid(c, y), undefined, 1, true));

/** Mặt sàn và đồ đặt sát mép phòng; gốc hình ở (mép trái cột, đáy phòng − `lift`). */
export function paintPorch(rank: DormRank, who: Who): Px {
  const W = PORCH.w, up = PORCH.lift, px = finePx(W, up + WALKWAY), tone: Record<DormRank, readonly [Hex, Hex, Hex]> = { pho_thong: [0xbfb8aa, 0xb3ac9e, 0x9a9386], kha: [0xd9c3a0, 0xccb48e, 0xb0966f], tieu_chuan: [0xdfd3bd, 0xd2c4aa, 0xb8a88c], cao_cap: [0xe6dfd2, 0xd9cfbe, 0xbfb29c], dac_biet: [0xcf9f6c, 0xbd8a58, 0x99693f] };
  const [a, b, line] = tone[rank];
  // Gạch rộng dần ra phía ngoài; xi măng thì chỉ có mạch chia và vài vết loang.
  px.slab(0, up, W, WALKWAY, 0, (x, y) => {
    const d = y - up, row = d < 10 ? 0 : d < 23 ? 1 : 2, slant = (x - W / 2) * (1 - d * 0.0016), step = rank === 'pho_thong' ? 66 : rank === 'dac_biet' ? 44 : 24, col = Math.floor((slant + 480 + (rank === 'dac_biet' ? row * 19 : 0)) / step), u = (((slant + 480 + (rank === 'dac_biet' ? row * 19 : 0)) % step) + step) % step;
    if (u < 0.6 || (rank !== 'pho_thong' && (Math.abs(d - 10) < 0.4 || Math.abs(d - 23) < 0.4))) return line;
    const lit = d < 3 ? mixHex(b, line, 0.55) : (col + row) % 2 ? a : b;
    if (rank === 'pho_thong') return Math.sin(x / 17 + d / 5) + Math.sin(x / 7 - d / 3) * 0.5 > 1.25 ? mixHex(lit, line, 0.35) : lit;
    if (rank === 'kha') return Math.floor(x / 3) % 2 === 0 && Math.floor(d / 3) % 2 === 0 && d > 3 ? mixHex(lit, line, 0.28) : lit;
    return (x + d * 2) % 70 < 5 ? mixHex(lit, 0xfffaf0, 0.45) : lit;
  }, undefined, 1, true);
  px.rect(0, up, W, 0.5, INK_SOFT);
  const base = up + 13, x = 12, cloth = bedding(who);
  if (rank === 'dac_biet') px.rect(9, up + 0.5, W - 10, 1.6, LEDGE);
  if (rank === 'pho_thong' || rank === 'kha') {
    // Giá dép hai tầng.
    px.part(INK, (p) => { for (const dx of [0, 30]) p.slab(x + dx, base - 17, 2.4, 17, 1, rank === 'kha' ? R.metal[1] : R.wood[2]); for (const y of [16, 8]) p.slab(x - 1, base - y + 3, 34, 2.4, 1, rank === 'kha' ? R.metal[0] : R.wood[1]); });
    for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { const c = ([0x3d7eb8, 0xf0f3f5, 0xf2a3bd, 0xf6cf6b, 0x5f9a6a, 0xe0705f] as Hex[])[Math.floor(hash2(i, r, who === 'nu' ? 5 : 2) * 6)] as Hex; px.part(INK_SOFT, (p) => p.slab(x + 2 + i * 7.4, base - 16.4 + r * 8, 6.4, 3, 1.3, lid(c, base - 16.4 + r * 8), undefined, 1, true)); }
  }
  if (rank === 'kha') { chip(px, 236, base - 25, 17, 23, 0xd43b34); px.slab(238.5, base - 19, 12, 14, 1, 0xf2b8ae, 0xa82a2a, 0.5); px.rect(239.5, base - 23, 10, 1.6, 0xfff4e0); px.part(INK_SOFT, (p) => p.slab(242, base - 17, 4.6, 11, 1.8, 0xd43b34)); }
  if (rank === 'tieu_chuan') { chip(px, 240, base - 19, 13, 18, 0xd43b34); px.rect(242.4, base - 16, 8, 1.6, 0xfff4e0); px.slab(242.6, base - 12, 7.6, 8.4, 1, 0xf2b8ae); F.plant(px, x + 8, base, 0.6, R.brick, 5); }
  if (rank === 'cao_cap') {
    // Tủ bưu phẩm: sáu ô, vài ô có chấm báo.
    F.block(px, x, base, 42, 25, 3, R.steelBlue, 0); for (let i = 0; i < 6; i++) { const X = x + 2 + (i % 3) * 13, y = base - 23 + Math.floor(i / 3) * 11; px.slab(X, y, 12, 10, 1, i === 4 ? 0xf2dcae : 0xe9eff2, R.steelBlue[3], 0.5); px.slab(X + 9, y + 2, 1.6, 1.6, 0.8, i % 3 === 1 ? 0xf0a040 : EXIT); }
    chip(px, x + 9, base - 34, 13, 8, 0xd9ae78); px.rect(x + 14.6, base - 34, 2, 8, 0xf2e2c0); F.plant(px, 246, base + 1, 0.72, R.white, 4);
  }
  if (rank === 'dac_biet') { F.plant(px, x + 7, base + 1, 0.8, R.gold, 3); F.plant(px, 248, base + 1, 0.8, R.gold, 7); chip(px, 100, base - 7, 26, 5, 0x8d3f3a, 1); void cloth; }
  return crisp(px, { corner: false, calm: 0.08 });
}
const rail = (p: Px, x: number, y: number, w: number, h: number, c: Ramp): void => p.slab(x, y, w, h, Math.min(w, h) / 2, (i, j) => ((h > w ? i < x + w * 0.45 : j < y + h * 0.42) ? mixHex(c[0] as Hex, 0xfffaf0, 0.35) : (c[1] as Hex)), undefined, 1, true);
/** Bụi dây leo rủ qua lan can, lá buông thành tua so le. */
function trailing(px: Px, x: number, y: number, w: number, seed: number): void {
  px.part(INK, (p) => p.slab(x, y - 4, w, 6, 1.4, lid(PAL.gach_tau[1] as Hex, y - 4), undefined, 1, true));
  for (let i = 0; i < w / 4; i++) { const X = x + 2 + i * 4, long = 5 + hash2(i, seed) * 9; for (let j = 0; j < long; j += 2.4) px.slab(X + Math.sin(j / 3 + i) * 1.2, y - 5 + j, 3, 2.4, 1.1, (R.leaf as Ramp)[(i + Math.floor(j)) % 3] as Hex); }
  for (let i = 0; i < w / 5; i++) px.slab(x + 1 + i * 5, y - 7 - (i % 2), 4.4, 3.6, 1.6, (R.leaf as Ramp)[i % 2] as Hex); for (let i = 0; i < 3; i++) px.slab(x + 5 + i * (w / 3), y - 7.4, 2, 2, 1, 0xf7c1d2);
}
/** Lan can và đồ treo ngoài hiên; đáy hình trùng mép ngoài hành lang. */
export function paintPorchRail(rank: DormRank, who: Who): Px {
  const W = PORCH.w, px = finePx(W, PORCH.rail), H = PORCH.rail, top = H - 23, c = bedding(who);
  const shirt = (p: Px, x: number, y: number, tint: Hex): void => { p.part(INK_SOFT, (q) => { q.poly([[x, y + 1.4], [x + 3.4, y], [x + 8.6, y], [x + 12, y + 1.4], [x + 12.6, y + 5.6], [x + 9.8, y + 5.8], [x + 9.8, y + 13], [x + 2.2, y + 13], [x + 2.2, y + 5.8], [x - 0.6, y + 5.6]], tint); }); p.poly([[x + 4.4, y], [x + 7.6, y], [x + 6, y + 3]], 0x3d7eb8); };
  if (rank === 'pho_thong' || rank === 'kha') {
    // Dây phơi đồng phục hoặc sào inox cố định trên hai cọc.
    const y = 4, [x0, x1] = [150, 246]; px.part(INK, (p) => { for (const x of [x0, x1]) rail(p, x, y - 2, 2.6, H - y - 4, rank === 'kha' ? PAL.inox : PAL.sat_xanh); if (rank === 'kha') { rail(p, x0 - 3, y, x1 - x0 + 9, 2, PAL.inox); } });
    if (rank === 'pho_thong') px.curve([[x0 + 1, y], [(x0 + x1) / 2, y + 2.4], [x1 + 1, y]], 0x6b6460, 0.7);
    for (const [i, x] of [160, 178, 196, 222].entries()) { if (rank === 'kha') px.curve([[x + 6, y + 1.6], [x + 6, y + 3]], 0x8d97a0, 0.8); shirt(px, x, y + 3, i % 2 ? 0xfffdf6 : i ? 0xf4f0e6 : (c[0] as Hex)); }
  }
  const metal: Ramp = rank === 'pho_thong' ? PAL.sat_xanh : PAL.inox, glass = rank === 'cao_cap' || rank === 'dac_biet';
  if (glass) for (let x = 3; x < W - 6; x += 52) { px.slab(x + 5, top + 4, 45, 16, 0.6, null, rank === 'dac_biet' ? BRASS : PAL.inox[2], 0.5); for (let i = x + 5.5; i < x + 49.5; i += 0.5) for (let j = top + 4.5; j < top + 19.5; j += 0.5) { const g = (i + j * 0.8) % 24; px.veil(i, j, g < 3 ? 0xffffff : 0xcfe6ec, g < 3 ? 0.55 : 0.3); } }
  px.part(INK_SOFT, (p) => {
    if (!glass) for (let x = 6; x < W - 2; x += rank === 'pho_thong' ? 9 : 11) rail(p, x, top + 3, 1.8, 17, metal);
    if (rank === 'tieu_chuan') rail(p, -4, top + 9, W + 8, 1.6, metal);
    rail(p, -4, top + 19, W + 8, 2, glass && rank === 'dac_biet' ? PAL.dong_vang : metal);
  });
  px.part(INK, (p) => { for (let x = 2; x < W; x += glass ? 52 : 87) rail(p, x, top + 1, glass ? 2.6 : 4, 21, rank === 'dac_biet' ? PAL.dong_vang : metal); rail(p, -4, top, W + 8, glass ? 2.8 : 3.8, rank === 'dac_biet' ? PAL.dong_vang : metal); });
  if (rank === 'tieu_chuan') for (const x of [40, 126, 212]) { px.part(INK, (p) => p.slab(x - 7, top + 6, 15, 7, 1.6, lid(PAL.gach_tau[0] as Hex, top + 6), undefined, 1, true)); for (const d of [-4, 5]) px.rect(x + d, top + 2, 0.8, 5, 0x6b6460); for (let i = 0; i < 6; i++) px.slab(x - 8 + i * 2.8, top + 2.4 - (i % 2) * 1.6, 4.4, 4.4, 2, (R.leaf as Ramp)[i % 3] as Hex); for (let i = 0; i < 3; i++) px.slab(x - 5 + i * 4.4, top + 1.4, 2.4, 2.4, 1.2, ([0xf08a9a, 0xfbe997, 0xfaf7f0] as Hex[])[i] as Hex); }
  if (rank === 'dac_biet') { trailing(px, 28, top + 4, 34, 3); trailing(px, 200, top + 4, 34, 8); }
  return crisp(px, { corner: false });
}
/** Đồ gắn trên cột giữa hai phòng: đèn, biển EXIT, khóa thẻ từ. */
export function paintPorchPost(rank: DormRank, who: Who): Px {
  const px = finePx(PORCH.post.w, PORCH.post.h), sign: Hex = who === 'nu' ? 0xe29189 : who === 'nam' ? 0x3d7eb8 : 0xc0a878;
  if (rank === 'pho_thong') { px.part(INK, (p) => { p.slab(4, 2, 8, 3, 1.2, R.metal[2]); p.ellipse(8, 9, 4.6, 4.6, 0xf6e2a4); }); px.ellipse(6.6, 7.6, 1.6, 1.6, 0xfffaf0); }
  else if (rank === 'kha') { chip(px, 3, 2, 10, 5, 0xf0f3f5); px.rect(4.4, 6.4, 7, 1, 0xfff3bf); }
  else if (rank === 'tieu_chuan') { chip(px, 1.5, 2, 13, 8, 0x4f9a5c); for (const x of [3.4, 6, 9.6]) px.rect(x, 4.4, 1.4, 3, 0xe9ffe0); px.rect(3.4, 4.4, 9, 0.8, 0xe9ffe0); }
  else { px.part(INK, (p) => p.poly([[4.5, 2], [11.5, 2], [13, 9], [3, 9]], rank === 'dac_biet' ? BRASS : 0x5c6b78)); px.rect(4, 8, 8, 1.4, 0xfff3bf); }
  // Chấm EXIT cho các hạng khác.
  if (rank !== 'tieu_chuan') { chip(px, 4.5, 17, 7, 4, 0x3f7a4c, 1); px.rect(6, 18.4, 4, 1.2, EXIT); }
  chip(px, 3, 34, 10, 7, sign); px.slab(6.8, 35.6, 2.2, 1.8, 0.9, 0xfffaf0); if (who === 'nu') px.poly([[7.4, 37.4], [8.6, 37.4], [10, 40], [6, 40]], 0xfffaf0); else px.rect(6.6, 37.6, 2.8, 2.4, 0xfffaf0);
  if (rank === 'cao_cap' || rank === 'dac_biet') { chip(px, 4, 50, 8, 13, rank === 'dac_biet' ? 0x7a4a32 : 0x4a5560); px.rect(5.4, 52, 5, 4, rank === 'dac_biet' ? BRASS : 0x9fb4c0); px.slab(7, 59, 2, 2, 1, EXIT); }
  return crisp(px, { corner: false });
}
/** Chỗ sáng trên cột: `den` là đèn hành lang, `exit` là chấm xanh lối thoát. */
export const POST_LIGHTS: Record<DormRank, { den: readonly [number, number] | null; exit: readonly [number, number] }> = { pho_thong: { den: [8, 9], exit: [8, 19] }, kha: { den: [8, 6], exit: [8, 19] }, tieu_chuan: { den: null, exit: [8, 6] }, cao_cap: { den: [8, 9], exit: [8, 19] }, dac_biet: { den: [8, 9], exit: [8, 19] } };
