import { bricks, pale, railing } from '../masonry';
import { PAL } from '../palette';
import { clump, hash2, mixHex, roundCorners, type Fill, type Hex, type Px, type Ramp } from '../px';
import { prop } from '../rooms';
import { F, FOOT, INK, INK_SOFT, K, OAK, PAL_NAVY, R, desk, pick, timber, type Interior } from './common';

const FL = F.FLOOR_LINE, IN = F.INSET, BRASS: Hex = 0xd9ae4e, IRON: Hex = 0x4f8f5c;
type Season = 'xuan' | 'he' | 'thu' | 'dong';
const mix = (a: Ramp, b: Ramp, k: number): Ramp => a.map((c, i) => mixHex(c, (b[Math.min(i, b.length - 1)] ?? c) as Hex, k));
const LEAF: Readonly<Record<Season, Ramp>> = { xuan: mix(R.leaf, PAL.la_non, 0.55), he: R.leaf, thu: mix(R.leaf, PAL.la_thu, 0.3), dong: mix(R.leaf, R.metal, 0.3) };
const BLOOM: Readonly<Record<Season, Ramp>> = { xuan: [0xffd9e4, 0xf7a3bd, 0xfbd266], he: [0xf7917f, 0xe2553f, 0xffd9a0], thu: [0xfbe08a, 0xf2b33c, 0xf08a64], dong: [0xfffdf6, 0xd9c7ea, 0xf6e6b0] };
const SKY: Readonly<Record<Season, readonly Hex[]>> = { xuan: [0xbfe0ee, 0xd8edf2, 0xeef6f0], he: [0x9fd6ef, 0xc3e8f5, 0xe8f7f6], thu: [0xb3dcec, 0xd9ecec, 0xf8eed8], dong: [0xc3d3dc, 0xd8e2e6, 0xe9ecea] };

/** Vườn sinh học trên sân thượng: thấy trời, cây đổi sắc theo bốn mùa. */
export const vuon: Interior = (px, w, lv, art, look) => {
  const season: Season = look === 'xuan' || look === 'thu' || look === 'dong' ? look : 'he', leaf = LEAF[season], bloom = BLOOM[season];
  const green = (p: Px, x: number, b: number, W: number, H: number, seed: number, flower = 0): void => clump(p, [[x + W * 0.24, b - H * 0.38, W * 0.28, H * 0.42], [x + W * 0.52, b - H * 0.52, W * 0.32, H * 0.5], [x + W * 0.8, b - H * 0.36, W * 0.24, H * 0.4]], leaf, seed, flower ? { accent: bloom, accentRate: flower } : {});
  // Nền sân thượng trước, trời phủ lên phần tường.
  const floor = pick<Ramp>(lv, [[1, R.cement], [2, R.floorGrey], [3, R.brick], [4, R.floorTan], [7, R.pave], [9, R.pave]]); F.roomShell(px, w, R.wallBlue, lv >= 8 ? [0xb9d694, 0xa3c67e, 0x8bb06a, 0x6a8f52, 0x4f6f40] : floor, lv < 3 ? 'cement' : lv >= 8 ? 'cement' : 'check', lv === 1 ? 0.7 : 0);
  const sky: Fill = (x, y) => (Math.hypot(((x + 14) % 74) - 37, (y - 116) * 1.25) < 32 ? mixHex(leaf[0] as Hex, SKY[season][1] as Hex, 0.62) : Math.hypot(((x + 40) % 97) - 48, (y - 122) * 1.1) < 46 ? mixHex(leaf[0] as Hex, SKY[season][1] as Hex, 0.76) : F.wash(SKY[season], y / 104, x, y));
  px.poly([[0, 0], [w, 0], [w, 196], [w - IN, FL], [IN, FL], [0, 196]], sky);
  for (const [x, y, s] of [[70, 34, 1], [214, 26, 1.2], [318, 44, 0.9]] as const) for (const [a, b, r] of [[0, 0, 7], [9, -3, 9], [19, 1, 6]] as const) px.ellipse(x + a * s, y + b * s, r * s, r * 0.72 * s, 0xffffff);
  // Tường chắn mái và lan can chạy sát ba mặt.
  const wall: Ramp = lv === 1 ? R.cement : lv < 8 ? R.wallCream : R.white, rail: Ramp = lv === 1 ? R.brick : lv < 8 ? R.steelBlue : R.navy;
  for (const s of [0, 1]) { const X = (v: number) => (s ? w - v : v); px.part(INK_SOFT, (p) => p.poly([[X(IN), FL - 16], [X(IN), FL + 1], [X(0), 196], [X(0), 162]], wall[2] as Hex)); px.line(X(IN), FL - 34, X(0), 118, INK_SOFT, 3); px.line(X(IN), FL - 34, X(0), 118, rail[1] as Hex, 1.8); for (let i = 1; i < 4; i++) { const v = IN - i * 6.5, t = i / 4; px.line(X(v), FL - 34 + t * 30, X(v), FL - 16 + t * 56, rail[2] as Hex, 1.4); } }
  px.part(INK_SOFT, (p) => p.slab(IN, FL - 16, w - IN * 2, 18, 0, lv >= 2 && lv < 8 ? bricks(0, FL - 13, wall, 12, 5) : (_, y) => (y < FL - 13 ? (wall[0] as Hex) : (wall[1] as Hex)))); px.rect(IN, FL - 16, w - IN * 2, 2.6, pale(wall[0] as Hex, 0.4)); if (lv === 10) px.rect(IN, FL - 13.4, w - IN * 2, 1, BRASS);
  railing(px, IN + 4, FL - 36, w - IN * 2 - 8, 22, 9, rail, lv >= 8);
  // Lối gạch chống trơn, đá bước dạo.
  if (lv >= 8) for (let i = 0; i < 9; i++) { const x = 112 + (i % 2) * 10 + i * 17, y = 160 + ((i * 7) % 3) * 5; px.ellipse(x, y, 9, 3.4, 0xe9e2d2, 0x9a937f); px.ellipse(x - 2, y - 1, 4, 1.2, 0xf8f4ea); }
  // Vòi nước ở góc.
  px.part(INK, (p) => { p.slab(30, FOOT - 24, 3, 28, 1.2, R.metal[1]); p.slab(30, FOOT - 25, 10, 3, 1.2, R.metal[1]); p.slab(38, FOOT - 25, 3, 6, 1, R.metal[2]); p.slab(33, FOOT - 29, 6, 2.4, 1, 0x3d7eb8); }); K.bucket(px, 34, FOOT + 6, R.blue, false);

  // Luống đất: cấp 1 là thùng xốp, rồi viền gạch, rồi gỗ và đá sáng.
  const bed = (x: number, b: number, W: number, seed: number, flowers: number): void => prop(art, x - 4, b - 46, W + 14, 50, b - 1, (p) => {
    F.shadow(p, x + W / 2, b, W / 2 + 3, 3);
    if (lv === 1) for (let i = 0; i * 25 < W - 18; i++) { const X = x + i * 25; green(p, X + 1, b - 11, 21, 17, seed + i, i % 2 ? 0.25 : 0); p.part(INK, (q) => q.slab(X, b - 13, 22, 13, 1.4, (_, y) => (y < b - 10.6 ? 0xffffff : 0xe6ebee))); p.rect(X + 3, b - 6, 16, 0.8, 0xc9d3d8); }
    else {
      const edge: Fill = lv < 8 ? bricks(x, b - 9, R.brick, 9, 4.5) : (_, y) => (y < b - 8 ? 0xffffff : (R.stone[0] as Hex)); p.part(INK, (q) => { q.poly(roundCorners([[x, b - 10], [x + 6, b - 21], [x + W - 4, b - 21], [x + W, b - 10]], 1.4), lv < 8 ? R.brick[0] : R.white[1]); q.slab(x, b - 10, W, 10, 1.4, edge, undefined, 1, true); }); p.poly([[x + 4, b - 11], [x + 9, b - 19], [x + W - 7, b - 19], [x + W - 4, b - 11]], 0x7a5340);
      for (let r = 0; r < 2; r++) for (let i = 0; i * 15 < W - 14; i++) { const X = x + 4 + i * 15 + r * 3, H = 13 + hash2(i, seed, r) * 7 + (lv > 5 ? 2 : 0); green(p, X, b - 11 - (1 - r) * 6, 15, H, seed * 5 + i + r * 9, (i + r) % 2 ? flowers : 0); }
      if (lv >= 6) { p.line(x + 5, b - 13, x + W - 5, b - 13, 0x3a4550, 1.1); for (let X = x + 10; X < x + W - 6; X += 12) p.slab(X, b - 12.4, 1.4, 2.6, 0.6, 0x7dc4ea); }
      if (lv >= 3) for (const u of [0.16, 0.7]) { const X = x + W * u; p.part(INK, (q) => { q.slab(X + 5, b - 14, 2, 9, 0.6, R.wood[2]); q.slab(X, b - 20, 13, 7, 1.4, OAK[0]); }); p.rect(X + 2, b - 18, 8, 0.8, 0x7a5340); p.rect(X + 2, b - 16, 5, 0.8, 0x7a5340); }
    }
  });
  // Kệ gỗ chậu cảnh, góc xẻng và bao đất.
  if (lv >= 2 && lv < 6) { K.rack(px, 296, FOOT, 48, 40, timber(lv), 2, (p, X, B, W) => { for (let i = 0; i * 14 < W - 10; i++) { green(p, X + i * 14, B - 6, 13, 9, i * 3 + B, 0.25); p.part(INK_SOFT, (q) => q.poly([[X + 2 + i * 14, B - 7], [X + 11 + i * 14, B - 7], [X + 9.6 + i * 14, B], [X + 3.4 + i * 14, B]], R.brick[1])); } }); }
  if (lv >= 2 && lv < 8) { px.part(INK, (p) => { p.line(52, FOOT + 4, 57, 84, R.wood[1], 2); p.slab(48, FOOT - 6, 8, 12, 3, 0x9aa7b2); p.slab(60, FOOT - 9, 18, 14, 4, 0xd9b98a); }); px.slab(64, FOOT - 5, 9, 4, 1, 0x8a5a3c); }
  // Giàn tre, từ cấp 5 là giàn thép phủ xanh.
  if (lv >= 3 && lv < 9) {
    const steel = lv >= 5, a = 88, b = 176, y = steel ? 48 : 60, c: Hex = steel ? IRON : (PAL.tre[1] as Hex); px.part(INK, (p) => { for (const x of [a, (a + b) / 2, b]) p.slab(x, y, 3, FOOT + 3 - y, 1, c); if (steel) p.curve([[a - 2, y + 6], [a + 14, y - 8], [(a + b) / 2, y - 14], [b - 12, y - 8], [b + 4, y + 6]], c, 2.6); else for (const v of [0, 16, 32]) p.slab(a - 5, y + v, b - a + 13, 2.4, 1, c); });
    for (let i = 0; i < 9; i++) { const u = i / 8, x = a - 8 + u * (b - a), yy = steel ? y + 6 - Math.sin(Math.PI * u) * 18 : y + 5; green(px, x, yy + 7, 20, 15, 31 + i, i % 2 ? 0.35 : 0); if (i % 2 === 0) for (let k = 0; k < 4; k++) px.ellipse(x + 9 + Math.sin(k * 1.7) * 2, yy + 11 + k * 6, 2.6, 2.2, leaf[k % 2] as Hex, leaf[2] as Hex); }
  }
  // Lưới lan đen che nửa vườn.
  if (lv === 4 || lv === 5) { px.part(INK_SOFT, (p) => { for (const x of [206, 352]) p.slab(x, 24, 3, FOOT - 22, 1, R.metal[1]); p.slab(202, 24, 158, 3, 1, R.metal[1]); }); px.tintPoly([[198, 27], [362, 27], [380, 50], [182, 50]], 0x2e4239, 0.45); for (let x = 186; x < 378; x += 6) px.tintPoly([[x + 12 - (x - 186) * 0.12, 27], [x + 13 - (x - 186) * 0.12, 27], [x + 1, 50], [x, 50]], 0x2e4239, 0.35); }

  // Nhà kính: nửa vườn khung trắng, rồi xanh than, rồi mái vòm bậc thang chỉ đồng.
  if (lv >= 6) {
    const x0 = 198, x1 = 352, top = 52, frame: Hex = lv < 8 ? 0xf6f8f8 : (PAL_NAVY[1] as Hex), dome = lv === 10;
    if (dome) { for (const [k, u] of [30, 18, 8, 0].entries()) { px.part(INK, (p) => p.slab(x0 + u, 18 + [0, 9, 18, 28][k]!, x1 - x0 - u * 2, 11, 1, (x, y) => ((x + y) % 30 < 5 ? 0xf3fbfd : 0xc3dfea))); px.rect(x0 + u, 18 + [0, 9, 18, 28][k]!, x1 - x0 - u * 2, 1.6, BRASS); } }
    else px.part(INK, (p) => p.poly([[x0 - 4, top], [(x0 + x1) / 2, 22], [x1 + 4, top]], (x, y) => ((x + y * 2) % 44 < 6 ? 0xf3fbfd : 0xbfdce8)));
    px.part(INK, (p) => p.slab(x0, top, x1 - x0, FOOT + 4 - top, 0.6, (x, y) => ((x * 0.8 + y) % 52 < 6 ? 0xf3fbfd : 0xcfe5ec)));
    px.tintRect(x0 + 1, top, x1 - x0 - 2, FOOT + 3 - top, 0x7daac2, 0.18);
    // Cây trong nhà kính: kệ thường, rồi giàn thủy canh ống trắng xếp tầng.
    if (lv >= 7) { const rows = dome ? 4 : 3; for (let r = 0; r < rows; r++) { const y = 74 + r * (dome ? 13 : 17); for (let i = 0; i < 8; i++) green(px, x0 + 13 + i * 13, y + 1, 12, 9, r * 9 + i, 0); px.part(INK_SOFT, (p) => p.slab(x0 + 10, y, 112, 5, 2.4, (_, v) => (v < y + 1.8 ? 0xffffff : 0xdfe6ea))); } px.part(INK_SOFT, (p) => { for (const x of [x0 + 11, x0 + 118]) p.slab(x, 74, 2.6, 48, 1, 0xc9d3da); }); }
    else for (const y of [92, FOOT]) { for (let i = 0; i < 8; i++) { green(px, x0 + 8 + i * 17, y - 8, 17, 15, i + y, i % 2 ? 0.3 : 0); px.part(INK_SOFT, (p) => p.poly([[x0 + 11 + i * 17, y - 9], [x0 + 22 + i * 17, y - 9], [x0 + 20 + i * 17, y], [x0 + 13 + i * 17, y]], R.brick[1])); } px.part(INK_SOFT, (p) => p.slab(x0 + 4, y, x1 - x0 - 8, 2.6, 1, frame)); }
    for (let i = 0; i <= 4; i++) { const x = x0 + (i * (x1 - x0 - 3)) / 4; px.part(INK_SOFT, (p) => p.slab(x, top, 3, FOOT + 4 - top, 0.5, frame)); if (dome) px.rect(x + 1, top, 1, FOOT + 3 - top, BRASS); }
    for (const y of [top, FOOT + 2]) px.part(INK_SOFT, (p) => p.slab(x0 - 3, y, x1 - x0 + 6, 3, 1, frame)); if (!dome) px.part(INK_SOFT, (p) => { p.line(x0 - 4, top + 1, (x0 + x1) / 2, 23, frame, 2.6); p.line((x0 + x1) / 2, 23, x1 + 4, top + 1, frame, 2.6); });
    if (lv >= 9) { px.part(INK_SOFT, (p) => p.slab(x0 + 14, 60, 108, 3.4, 1.6, 0xffe9ae)); px.tintPoly([[x0 + 16, 64], [x0 + 120, 64], [x0 + 128, FOOT], [x0 + 8, FOOT]], 0xffd98a, 0.2); for (const x of [x0 + 36, x0 + 72, x0 + 106]) art.fixtures.push({ kind: 'glow', x, y: 66, fixed: true }); }
    // Trạm đo nhiệt, ẩm.
    if (lv >= 7) { px.part(INK, (p) => p.slab(x1 - 27, 74, 21, 16, 2, 0x3a4550)); px.slab(x1 - 24, 77, 12, 3, 0.8, 0x7fe08e); px.slab(x1 - 24, 83, 8, 3, 0.8, 0x8fd2ec); art.fixtures.push({ kind: 'led', x: x1 - 11, y: 86, fixed: true }); }
  }
  // Bảng sao trời và kính thiên văn ở góc thoáng bên trái.
  if (lv >= 5) {
    const X = lv >= 9 ? 96 : 32; px.part(INK, (p) => { p.poly([[X - 3, 58], [X + 44, 58], [X + 38, 50], [X + 3, 50]], lv >= 8 ? PAL_NAVY[0] : R.woodPale[0]); p.slab(X + 3, 84, 2.6, FOOT - 82, 1, R.wood[2]); p.slab(X + 35, 84, 2.6, FOOT - 82, 1, R.wood[2]); p.slab(X, 58, 41, 28, 1.4, 0x27395e); }); for (let i = 0; i < 15; i++) px.speck(X + 4 + hash2(i, 3) * 33, 61 + hash2(i, 8) * 21, i % 3 ? 0xfff3c8 : 0xffffff); px.path([[X + 8, 66], [X + 14, 63], [X + 20, 67], [X + 27, 65], [X + 32, 73]], 0x9fc0ea, 0.6); px.ellipse(X + 33, 63.6, 3, 3, 0xffeeb8);
    const big = lv >= 9, cx = 46, base = 146; prop(art, 14, base - 62, 70, 66, base - 1, (p) => {
      F.shadow(p, cx, base, big ? 20 : 13, 3.4);
      if (big) { p.part(INK, (q) => { q.slab(cx - 15, base - 7, 30, 8, 2, R.stone[0]); q.slab(cx - 5, base - 28, 10, 22, 2, R.navy[1]); q.poly([[cx - 26, base - 26], [cx - 21, base - 19], [cx + 26, base - 46], [cx + 19, base - 57]], (x) => (x > cx + 14 ? (lv === 10 ? BRASS : R.navy[1] as Hex) : 0xf6f8f8)); q.ellipse(cx, base - 32, 6, 6, R.metal[1]); q.slab(cx - 30, base - 22, 8, 5, 1.6, 0x3a4550); }); p.line(cx - 18, base - 24.6, cx + 17, base - 49, 0xffffff, 1.6); }
      else { p.part(INK, (q) => { q.line(cx, base - 24, cx - 10, base, R.wood[1], 2); q.line(cx, base - 24, cx + 10, base, R.wood[1], 2); q.line(cx, base - 24, cx + 1, base + 1, R.wood[2], 2); q.poly([[cx - 16, base - 24], [cx - 13, base - 19], [cx + 17, base - 38], [cx + 13, base - 44]], (x) => (x > cx + 9 ? 0x3d6ea5 : 0xf3f6f8)); q.ellipse(cx, base - 26, 3.4, 3.4, 0x8d97a0); }); p.line(cx - 10, base - 23, cx + 10, base - 36, 0xffffff, 1); }
    });
  }
  // Trạm khí tượng mini.
  if (lv === 10) { px.part(INK, (p) => { p.slab(364, 54, 2.6, FOOT - 48, 1, 0xf3f6f8); p.slab(355, 53, 21, 2, 1, 0xc9d3da); for (const x of [354, 375]) p.ellipse(x, 53, 3, 3, 0xd43b34); p.slab(358, 72, 14, 14, 2, 0xffffff); p.poly([[364, 46], [376, 43], [376, 49]], BRASS); }); for (let i = 0; i < 3; i++) px.rect(360, 75 + i * 3.4, 10, 1.2, 0xa9b4bc); }
  // Luống chính, bàn, ghế: chừa các chỗ người đứng.
  bed(88, 146, 88, 3, 0.3); bed(18, 189, 92, 8, lv >= 9 ? 0.6 : 0.35); if (lv >= 2) bed(278, 188, lv >= 7 ? 48 : 86, 14, lv === 10 ? 0.15 : 0.3); if (lv === 1) bed(286, 152, 76, 21, 0.3);
  if (lv >= 4) desk(art, 268, 154, 40, timber(lv), (p, t) => { K.openBook(p, 272, t - 1); p.line(286, t - 2, 291, t - 7, 0xd43b34, 1); if (lv >= 8) { p.part(INK_SOFT, (q) => q.poly([[295, t - 6], [304, t - 6], [302.6, t - 1], [296.4, t - 1]], R.brick[1])); green(p, 293, t - 5, 13, 11, 4, 0); } else K.vase(p, 300, t - 1, bloom[1] as Hex); }, { h: 19, tall: 22 });
  if (lv >= 4 && lv < 8) K.bin(px, 354, FL + 34, 0x6f9a56, 16);
  if (lv >= 7) prop(art, 330, 160, 46, 32, 186, (p) => { F.shadow(p, 353, 188, 20, 3); p.part(INK, (q) => { for (const x of [336, 367]) q.slab(x, 176, 3, 12, 1, OAK[2]); q.slab(333, 172, 40, 5, 2, OAK[0]); q.slab(334, 163, 38, 4, 1.6, OAK[1]); }); });
  if (lv < 7) prop(art, 182, 136, 34, 26, 156, (p) => F.wateringCan(p, 186, 158));
  if (lv >= 8) for (const x of [186, 372]) { px.part(INK, (p) => { p.slab(x, FL + 6, 2.4, 20, 1, lv === 10 ? BRASS : PAL_NAVY[1]); p.slab(x - 3, FL - 2, 8.4, 9, 2.4, 0xffeeb8); }); art.fixtures.push({ kind: 'glow', x: x + 1, y: FL + 2, fixed: true }); }
};
