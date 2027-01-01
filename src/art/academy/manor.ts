import { MANOR, MANOR_STRIDE, colX, hallX, manorRight } from '../../engine/academyPlan';
import { ROOM_H, WORLD } from '../../engine/worldLayout';
import { crisp } from '../crisp';
import { finePx, mixHex, type Hex, type Pt, type Px } from '../px';
import { shadow } from '../furniture';

/** Mặt ngoài Học viện Tinh Hoa: tường đá vôi, phào chỉ, mái đá phiến dốc hai tầng, sân vườn kiểu Pháp và đường xe lát đá. */
const STONE: Hex = 0xe9dfc8, STONE_L: Hex = 0xf8f2e2, STONE_D: Hex = 0xc7b895, STONE_K: Hex = 0x8f8069, SLATE: Hex = 0x5d6f8c, SLATE_D: Hex = 0x43526d, SLATE_L: Hex = 0x8496b2, GOLD: Hex = 0xe2b95c, GOLD_D: Hex = 0xa87a32, IRON: Hex = 0x2b2f3a, BOX: Hex = 0x4f8a54, BOX_L: Hex = 0x7fb56c, BOX_D: Hex = 0x35663f, ROSES: readonly Hex[] = [0xd9485a, 0xf2a3ae, 0xfbf1e4];
const lift = (c: Hex, t: number): Hex => mixHex(c, 0xfffaee, t), sink = (c: Hex, t: number): Hex => mixHex(c, 0x1d1426, t);
const noise = (x: number, y: number): number => { const v = Math.sin(Math.floor(x) * 12.9898 + Math.floor(y) * 78.233) * 43758.5453; return v - Math.floor(v); };

// --- Nền trời xa, bãi cỏ, tường rào và đường xe -------------------------------
/** Một lát nền rộng `GROUND_W`, từ rặng cây xa tới hàng rào cắt tỉa trước mặt. */
export const GROUND_W = 320, GROUND_TOP = 430, GROUND_H = WORLD.height + MANOR.lawn - GROUND_TOP;
export function paintGround(index: number): Px {
  const px = finePx(GROUND_W, GROUND_H), X = index * GROUND_W, y = (v: number): number => v - GROUND_TOP, wave = (x: number, a: number, b: number): number => Math.sin((x + X) / a) * b;
  // Rặng đồi, rặng cây thưa và thông nhọn phía xa.
  px.rect(0, y(500), GROUND_W, 130, (i, j) => (j > y(540) + wave(i, 120, 16) + wave(i, 47, 5) ? 0xa9c8b0 : null)); px.rect(0, y(540), GROUND_W, 90, (i, j) => (j > y(574) + wave(i + 90, 84, 12) + wave(i, 21, 3) ? 0x8db893 : null));
  for (let k = 0; k < 7; k++) { const x = 20 + k * 47 + noise(X + k, 3) * 22, h = 44 + noise(X + k, 5) * 34, b = y(624); px.part(0x3f6c50, (p) => p.ellipse(x, b - h * 0.46, 7, h * 0.52, (i, j) => (i < x - 2 && j < b - h * 0.3 ? 0x82b07c : i > x + 3 ? 0x4f8460 : 0x659b6b))); px.rect(x - 1, b - 5, 2, 6, 0x6b4a35); }
  // Tường rào đá thấp, song sắt mũi giáo, trụ có quả cầu.
  const wall = y(618); px.rect(0, wall, GROUND_W, 22, (i, j) => { const r = Math.floor((j - wall) / 7), c = Math.floor((i + X + r * 11) / 22); return (j - wall) % 7 < 0.8 || (i + X + r * 11) % 22 < 0.8 ? STONE_D : noise(c, r) > 0.66 ? STONE_L : STONE; }); px.rect(0, wall - 3, GROUND_W, 4, STONE_L); px.rect(0, wall + 1, GROUND_W, 1, STONE_D);
  for (let i = (8 - (X % 8)) % 8; i < GROUND_W; i += 8) { px.rect(i, wall - 30, 1, 28, IRON); px.poly([[i - 1.4, wall - 29], [i + 0.5, wall - 35], [i + 2.4, wall - 29]], GOLD); } px.rect(0, wall - 25, GROUND_W, 1, IRON); px.rect(0, wall - 9, GROUND_W, 1, IRON);
  for (const i of [40, 200]) { px.part(STONE_K, (p) => { p.slab(i - 7, wall - 34, 14, 56, 1, STONE); p.slab(i - 9, wall - 37, 18, 4, 1, STONE_L); p.ellipse(i, wall - 43, 5, 5.4, STONE_L); }); px.rect(i - 5, wall - 30, 1, 48, STONE_L); }
  // Bãi cỏ cắt sọc.
  px.rect(0, y(640), GROUND_W, 72, (i, j) => { const u = i + X + (j - y(640)) * 0.9, band = Math.floor(u / 36) % 2; return noise(i * 1.3 + X, j) > 0.965 ? 0xc3e09a : band ? 0x9cca7d : 0x8dbf70; });
  px.rect(0, y(700), GROUND_W, 1, 0x6f9f5c);
  // Lối dạo trải sỏi trước thềm.
  px.rect(0, y(701), GROUND_W, 11, (i, j) => (noise(i + X, j) > 0.8 ? 0xf3e6c6 : noise(i + X + 7, j) > 0.84 ? 0xcbb58c : 0xe3d1a8)); px.rect(0, y(701), GROUND_W, 1, STONE_D);
  // Bó vỉa rồi đường xe lát đá hình quạt.
  const curb = y(MANOR.curb - 2); px.rect(0, curb, GROUND_W, 6, STONE_L); px.rect(0, curb + 4, GROUND_W, 3, STONE_K); for (let i = (40 - (X % 40)) % 40; i < GROUND_W; i += 40) px.rect(i, curb, 1, 6, STONE_D);
  const road = curb + 7, tones: readonly Hex[] = [0xb9afa6, 0xaba198, 0xc4bbb1, 0xa0968f];
  px.rect(0, road, GROUND_W, y(MANOR.hedge) - road, (i, j) => { const row = Math.floor((j - road) / 6), u = i + X + (row % 2) * 7, arc = Math.sin(((u % 14) / 14) * Math.PI) * 2.6, v = (j - road + arc) % 6; return v < 1 ? 0x857c78 : u % 14 < 0.9 ? 0x8f8580 : tones[Math.floor(noise(Math.floor(u / 14), Math.floor((j - road + arc) / 6)) * 4)] as Hex; });
  px.tintRect(0, road, GROUND_W, 3, 0x2b2030, 0.16);
  // Hàng rào hoàng dương và hồng bụi trước mặt.
  const hedge = y(MANOR.hedge); px.rect(0, hedge - 3, GROUND_W, 4, STONE_L); px.rect(0, hedge, GROUND_W, 2, STONE_K);
  px.rect(0, hedge + 2, GROUND_W, 50, (i, j) => { const n = noise((i + X) / 2, j / 2), d = j - hedge; return d < 6 ? (n > 0.5 ? BOX_L : lift(BOX, 0.12)) : n > 0.8 ? BOX_L : n < 0.24 ? BOX_D : BOX; }); px.rect(0, hedge + 2, GROUND_W, 1, lift(BOX_L, 0.4));
  for (let k = 0; k < 16; k++) { const x = (k * 21 + 9) % GROUND_W, v = hedge + 12 + noise(X + k, 9) * 26, c = ROSES[(k + index) % 3 < 0 ? 0 : (((k + index) % 3) + 3) % 3] as Hex; px.ellipse(x, v, 3.4, 3.2, sink(c, 0.2)); px.ellipse(x - 0.5, v - 0.6, 2.6, 2.4, c); px.ellipse(x - 1, v - 1, 1, 1, lift(c, 0.5)); px.ellipse(x + 4, v + 2, 2, 1.2, BOX_L); }
  // Thảm cỏ trước hàng rào: cỏ cắt sọc, viền sỏi, hoàng dương cắt tròn.
  const lawn = y(WORLD.height), end = GROUND_H - lawn;
  px.rect(0, lawn, GROUND_W, end, (i, j) => { const u = i + X + (j - lawn) * 0.9, band = Math.floor(u / 36) % 2; return noise(i * 1.3 + X, j) > 0.965 ? 0xc3e09a : band ? 0x9cca7d : 0x8dbf70; }); px.rect(0, lawn - 2, GROUND_W, 4, 0x5f8a50); px.rect(0, lawn + 2, GROUND_W, 7, (i, j) => (noise(i + X, j) > 0.8 ? 0xf3e6c6 : 0xe3d1a8)); px.rect(0, lawn + 9, GROUND_W, 1, 0x6f9f5c);
  for (const x of [80, 240]) { px.tintEllipse(x, lawn + 44, 15, 4, 0x2b4a2c, 0.3); px.part(0x2c5a3a, (p) => p.ellipse(x, lawn + 32, 13, 13, (i, j) => { const n = noise((i + X) / 2, j / 2), d = i - x + (j - lawn - 32); return d < -9 ? (n > 0.4 ? lift(BOX_L, 0.15) : BOX_L) : d > 8 ? (n > 0.6 ? BOX : BOX_D) : n > 0.7 ? BOX_L : BOX; })); }
  return crisp(px, { blend: 20, outline: false });
}

// --- Tòa lâu đài ---------------------------------------------------------------
/** Đầu hồi đá ở hai đầu nhà, một tầng. */
export function paintQuoin(): Px {
  const px = finePx(MANOR.wall + 10, MANOR_STRIDE);
  px.rect(4, 0, MANOR.wall + 2, MANOR_STRIDE, (i, j) => { const r = Math.floor(j / 14), long = r % 2 === 0; return j % 14 < 1 ? STONE_K : long || (i > 6 && i < MANOR.wall + 3) ? (i < 6 ? STONE_L : noise(r, 4) > 0.6 ? STONE_L : STONE) : STONE_D; }); px.rect(4, 0, 1, MANOR_STRIDE, STONE_K); px.rect(MANOR.wall + 5, 0, 1, MANOR_STRIDE, STONE_K);
  return px;
}
/** Trụ bổ tường giữa hai gian, đầu trụ hoa lá thếp vàng. */
export function paintPilaster(): Px {
  const px = finePx(MANOR.gap, ROOM_H), w = MANOR.gap;
  px.rect(0, 0, w, ROOM_H, (i) => (i < 1 || i >= w - 1 ? STONE_K : i < 2.5 ? STONE_L : i > w - 3 ? STONE_D : Math.floor(i) % 2 ? STONE : STONE_L)); px.rect(0, 0, w, 12, STONE_L); px.rect(0, 11, w, 1, STONE_D); for (const i of [1, 4, 7]) px.ellipse(i + 1, 6, 1.4, 3, GOLD, GOLD_D); px.rect(0, ROOM_H - 12, w, 12, STONE_L); px.rect(0, ROOM_H - 12, w, 1, STONE_K);
  return px;
}
/** Đai đá ngăn tầng: gờ nước, răng cưa, chỉ vàng. */
export function paintCornice(w: number, ground = false): Px {
  const px = finePx(w, MANOR.slab);
  px.rect(0, 0, w, MANOR.slab, STONE); px.rect(0, 0, w, 2, STONE_L); px.rect(0, 2, w, 1, STONE_K); px.rect(0, 3, w, 5, STONE_L); px.rect(0, 8, w, 1, STONE_D);
  for (let i = 2; i < w; i += 8) { px.rect(i, 10, 5, 5, STONE_L); px.rect(i, 14, 5, 1, STONE_K); px.rect(i + 4, 10, 1, 5, STONE_D); } px.rect(0, 17, w, 1, GOLD); px.rect(0, 18, w, 1, GOLD_D); px.rect(0, 20, w, 4, STONE_L); px.rect(0, MANOR.slab - 2, w, 2, ground ? STONE_K : STONE_D);
  return px;
}
/** Thềm đá trước nhà cùng bậc tam cấp rộng trước Đại sảnh. */
export const TERRACE = { x: MANOR.x - 16, w: manorRight - MANOR.x + 32, h: 54 } as const;
export function paintTerrace(): Px {
  const px = finePx(TERRACE.w, TERRACE.h), cx = hallX - TERRACE.x;
  px.rect(0, 0, TERRACE.w, 20, (i, j) => { const r = Math.floor(j / 5); return j % 5 < 0.6 || (i + r * 20) % 40 < 0.7 ? STONE_D : (Math.floor((i + r * 20) / 40) + r) % 2 ? STONE_L : 0xf1e8d4; }); px.rect(0, 20, TERRACE.w, 2, STONE_L); px.rect(0, 22, TERRACE.w, 14, (i, j) => (j < 23 ? STONE_K : Math.floor(i / 24) % 2 ? STONE : mixHex(STONE, STONE_D, 0.25))); px.rect(0, 36, TERRACE.w, 2, STONE_K);
  for (let k = 0; k < 6; k++) { const half = 78 + k * 9, y = 18 + k * 6; px.rect(cx - half, y, half * 2, 6, STONE_L); px.rect(cx - half, y, half * 2, 1, 0xffffff); px.rect(cx - half, y + 5, half * 2, 1, STONE_K); const c = 30 + k * 2; px.rect(cx - c, y, c * 2, 6, 0xb0343f); px.rect(cx - c, y + 5, c * 2, 1, 0x7d1f2c); px.rect(cx - c, y, 2, 6, GOLD); px.rect(cx + c - 2, y, 2, 6, GOLD); }
  return crisp(px, { blend: 18, outline: false });
}
/** Lan can tiện và chậu hoa đặt trên mép thềm, chừa lối bậc tam cấp. */
export function paintBalustrade(w: number): Px {
  const px = finePx(w, 30);
  px.rect(0, 6, w, 4, STONE_L); px.rect(0, 9, w, 1, STONE_K); px.rect(0, 25, w, 4, STONE_L); px.rect(0, 28, w, 1, STONE_K); for (let i = 5; i < w - 4; i += 8) { px.part(STONE_K, (p) => { p.ellipse(i + 1, 19, 2.3, 4, STONE_L); p.rect(i, 10, 2, 15, STONE); }); }
  for (const i of [0, w - 9]) { px.part(STONE_K, (p) => { p.slab(i + 0.5, 3, 8, 26, 0.6, STONE_L); }); px.rect(i - 0, 2, 9, 2, STONE_L); }
  return px;
}
export function paintUrn(seed: number): Px {
  const px = finePx(30, 40), c = ROSES[seed % 3] as Hex;
  px.part(STONE_K, (p) => { p.poly([[7, 20], [23, 20], [19, 32], [11, 32]], STONE_L); p.rect(5, 18, 20, 3, 0xffffff); p.rect(12, 32, 6, 3, STONE); p.rect(8, 35, 14, 4, STONE_L); }); px.rect(9, 24, 12, 1, GOLD);
  for (let i = 0; i < 18; i++) { const a = i * 2.4, r = Math.sqrt(i / 18) * 11; px.ellipse(15 + Math.cos(a) * r, 11 + Math.sin(a) * r * 0.72, 2.6, 2.4, i % 3 === 0 ? BOX : i % 3 === 1 ? c : lift(c, 0.35)); }
  return crisp(px, { blend: 20 });
}
/** Mái đá phiến hai tầng dốc, cửa sổ mái vòm, diềm sắt uốn, ống khói; giữa là vòm đồng hồ. */
export const ROOF_H = 150;
export function paintRoof(): Px {
  const left = MANOR.x - 8, w = manorRight - MANOR.x + 16, px = finePx(w, ROOF_H), base = ROOF_H, cx = hallX - left;
  const tile = (i: number, j: number): Hex => { const r = Math.floor(j / 6), u = i + (r % 2) * 5; return j % 6 < 1 ? SLATE_D : u % 10 < 0.8 ? mixHex(SLATE, SLATE_D, 0.6) : noise(Math.floor(u / 10), r) > 0.72 ? SLATE_L : noise(Math.floor(u / 10) + 9, r) > 0.8 ? mixHex(SLATE, 0x8d7fa6, 0.4) : SLATE; };
  // Ống khói gạch đứng sau mái.
  for (const x of [120, 430, w - 430, w - 120]) { px.part(0x6b3b30, (p) => p.slab(x - 11, base - 128, 22, 50, 1, (i, j) => (j % 5 < 0.8 || (i + Math.floor(j / 5) * 4) % 8 < 0.8 ? 0xd9b090 : 0xb5654c))); px.rect(x - 14, base - 132, 28, 5, STONE_L); px.rect(x - 14, base - 128, 28, 1, STONE_K); for (const d of [-7, 1]) px.rect(x + d, base - 139, 6, 8, 0xc4785a); }
  px.part(0x2d3850, (p) => { p.poly([[6, base - 16], [34, base - 92], [w - 34, base - 92], [w - 6, base - 16]], tile); }); px.rect(32, base - 94, w - 64, 4, 0x6b7c98); px.rect(32, base - 94, w - 64, 1, SLATE_L);
  for (let i = 40; i < w - 40; i += 10) { px.rect(i, base - 104, 1, 10, IRON); px.curve([[i, base - 98], [i + 5, base - 102], [i + 10, base - 98]], IRON, 1); px.dot(i, base - 105, GOLD); }
  // Gờ mái và phào đỡ.
  px.rect(0, base - 18, w, 18, STONE); px.rect(0, base - 18, w, 3, STONE_L); px.rect(0, base - 15, w, 1, STONE_K); px.rect(0, base - 8, w, 1, GOLD); px.rect(0, base - 2, w, 2, STONE_D); for (let i = 4; i < w; i += 10) { px.rect(i, base - 14, 6, 5, STONE_L); px.rect(i, base - 10, 6, 1, STONE_K); }
  // Cửa sổ mái xen kẽ vòm cao và mắt tròn.
  for (let col = 0; col < 5; col++) {
    if (col === 2) continue;
    for (const [d, round] of [[62, false], [125, true], [188, false]] as const) {
      const x = colX(col) - left + d, b = base - 20;
      if (round) { px.part(STONE_K, (p) => p.ellipse(x, b - 32, 12, 12, STONE_L)); px.ellipse(x, b - 32, 8.6, 8.6, 0x4a6177); px.rect(x - 0.5, b - 41, 1, 18, STONE_L); px.rect(x - 9, b - 32.5, 18, 1, STONE_L); px.ellipse(x - 3, b - 36, 2, 2, 0x9cc4d8); continue; }
      px.part(STONE_K, (p) => { p.slab(x - 15, b - 46, 30, 46, 1, STONE_L); p.poly([[x - 19, b - 45], [x, b - 60], [x + 19, b - 45]], STONE); }); px.poly([[x - 11, b - 47], [x, b - 55], [x + 11, b - 47]], STONE_D); px.ellipse(x, b - 50, 2.4, 2.4, GOLD); px.slab(x - 9, b - 40, 18, 40, 8, 0x4a6177); px.rect(x - 0.5, b - 40, 1, 40, STONE_L); for (const v of [30, 18, 6]) px.rect(x - 9, b - v, 18, 1, STONE_L); px.poly([[x - 8, b - 18], [x - 2, b - 30], [x + 1, b - 30], [x - 6, b - 14]], 0x86aec4);
    }
  }
  // Gian giữa nhô cao: đầu hồi tam giác và vòm đồng hồ lợp đồng.
  px.part(STONE_K, (p) => { p.slab(cx - 84, base - 64, 168, 48, 1, STONE); p.poly([[cx - 96, base - 62], [cx, base - 104], [cx + 96, base - 62]], STONE_L); }); px.poly([[cx - 74, base - 65], [cx, base - 97], [cx + 74, base - 65]], STONE); for (const d of [-76, -46, 40, 70]) { px.rect(cx + d, base - 62, 7, 44, STONE_L); px.rect(cx + d + 6, base - 62, 1, 44, STONE_D); px.rect(cx + d - 1, base - 62, 9, 3, GOLD); }
  px.part(0x3a5b55, (p) => { p.slab(cx - 24, base - 128, 48, 30, 1, STONE_L); p.ellipse(cx, base - 128, 24, 17, (i, j) => (j > base - 127 ? null : Math.floor((i - cx) / 5) % 2 ? 0x6fa79a : 0x84baac)); }); px.rect(cx - 26, base - 129, 52, 3, GOLD); px.ellipse(cx, base - 112, 12, 12, STONE_K); px.ellipse(cx, base - 112, 10.6, 10.6, 0xfffdf4); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; px.dot(cx + Math.cos(a) * 9, base - 112 + Math.sin(a) * 9, 0x3a2c30); } px.ellipse(cx, base - 112, 1.2, 1.2, GOLD_D);
  // Bảng đá khắc tên Học viện; chữ do cảnh viết lên.
  px.part(GOLD_D, (p) => p.slab(cx - 80, base - 57, 160, 30, 1, 0xfff6e2));
  px.rect(cx - 1, base - 150, 2, 8, GOLD); px.ellipse(cx, base - 145, 2.4, 2.4, GOLD, GOLD_D);
  return crisp(px, { blend: 20, outline: false });
}
/** Tâm mặt đồng hồ trên vòm, tính từ đáy mái. */
export const CLOCK = { x: hallX, up: 112, r: 9 } as const;
/** Cờ huy hiệu treo dọc hai bên cửa chính. */
export function paintBanner(c: Hex): Px {
  const px = finePx(20, 70); px.rect(1, 0, 18, 2, GOLD_D); px.ellipse(1, 1, 1.4, 1.4, GOLD); px.ellipse(19, 1, 1.4, 1.4, GOLD); px.part(sink(c, 0.5), (p) => p.poly([[3, 2], [17, 2], [17, 60], [10, 68], [3, 60]], (i) => (i < 5 ? lift(c, 0.2) : i > 15 ? sink(c, 0.18) : c))); px.rect(4, 4, 12, 1, GOLD); px.part(GOLD_D, (p) => p.poly([[5.5, 22], [14.5, 22], [14.5, 32], [10, 38], [5.5, 32]], GOLD)); px.poly([[7, 24], [10, 24], [10, 36], [7, 31.5]], c); px.ellipse(12, 28, 1.2, 1.2, c);
  return px;
}

// --- Vườn và cổng ----------------------------------------------------------------
/** Cổng sắt uốn hai trụ đá, trụ sau vẽ sau xe, trụ trước che xe. */
export const GATE_H = 190;
export function paintGate(part: 'sau' | 'truoc'): Px {
  const px = finePx(150, GATE_H), pier = (x: number, b: number, h: number): void => { shadow(px, x, b, 18, 4); px.part(STONE_K, (p) => { p.slab(x - 14, b - h, 28, h, 1, (i, j) => ((b - j) % 13 < 1 ? STONE_D : i < x - 9 ? STONE_L : i > x + 9 ? STONE_D : STONE)); p.slab(x - 18, b - h - 5, 36, 6, 1, STONE_L); p.slab(x - 18, b - 9, 36, 9, 1, STONE_L); }); px.rect(x - 8, b - h + 12, 16, 34, sink(STONE, 0.08)); px.part(GOLD_D, (p) => p.poly([[x - 6, b - h + 17], [x + 6, b - h + 17], [x + 6, b - h + 30], [x, b - h + 38], [x - 6, b - h + 30]], GOLD)); px.part(STONE_K, (p) => { p.ellipse(x, b - h - 15, 10, 10, STONE_L); p.rect(x - 3, b - h - 7, 6, 3, STONE); }); px.ellipse(x - 3, b - h - 18, 3, 3, 0xffffff); };
  if (part === 'truoc') { pier(40, 188, 122); return crisp(px, { blend: 20 }); }
  // Cánh cổng mở nép vào trong, hoa văn xoắn và mũi giáo vàng.
  pier(40, 150, 108);
  px.part(0x14161c, (p) => { p.path([[56, 146], [56, 54], [70, 44], [92, 40], [118, 46], [132, 60], [132, 146]], IRON, 2.4); for (let i = 63; i < 132; i += 7) p.rect(i, 52 + Math.abs(i - 94) * 0.14, 1.4, 94, IRON); p.rect(56, 88, 77, 2, IRON); p.rect(56, 140, 77, 2, IRON); for (const x of [70, 94, 118]) { p.ring(x, 104, 7, 7, 1.6, IRON); p.ring(x, 74, 6, 6, 1.4, IRON); } });
  for (let i = 63; i < 132; i += 7) px.poly([[i - 1, 51], [i + 0.7, 44], [i + 2.4, 51]], GOLD); px.part(GOLD_D, (p) => p.ellipse(94, 104, 9, 10, GOLD)); px.ellipse(94, 104, 6, 7, 0x8c2f3a); px.poly([[91, 100], [97, 100], [94, 109]], GOLD);
  return crisp(px, { blend: 20, outline: false });
}
/** Đài phun nước ba tầng; `frame` 0–3 cho tia nước chạy. */
export function paintFountain(frame: number): Px {
  const px = finePx(150, 130), cx = 75, b = 122;
  shadow(px, cx, b, 62, 7); px.part(STONE_K, (p) => { p.ellipse(cx, b - 10, 60, 11, STONE); p.rect(cx - 60, b - 20, 120, 10, STONE); p.ellipse(cx, b - 20, 60, 10, STONE_L); }); px.ellipse(cx, b - 20, 54, 7.6, 0x5fb4c8); for (let i = 0; i < 26; i++) { const a = i * 2.4 + frame * 0.8, r = Math.sqrt(i / 26); px.ellipse(cx + Math.cos(a) * r * 50, b - 20 + Math.sin(a) * r * 6, 2.6, 0.8, i % 2 ? 0xd5f3f6 : 0x8fd3dd); }
  for (let i = -54; i < 54; i += 12) px.rect(cx + i, b - 12, 7, 5, STONE_D);
  px.part(STONE_K, (p) => { p.poly([[cx - 7, b - 20], [cx + 7, b - 20], [cx + 4, b - 48], [cx - 4, b - 48]], STONE_L); p.ellipse(cx, b - 50, 30, 6, STONE); p.ellipse(cx, b - 52, 30, 5, STONE_L); p.rect(cx - 3, b - 76, 6, 24, STONE_L); p.ellipse(cx, b - 76, 16, 4, STONE_L); p.ellipse(cx, b - 86, 4, 7, STONE_L); }); px.ellipse(cx, b - 53, 26, 3.4, 0x7cc7d6); px.ellipse(cx, b - 77, 13, 2.4, 0x7cc7d6); px.ellipse(cx, b - 95, 3, 3, GOLD, GOLD_D);
  // Nước rơi từng hạt theo bốn nhịp.
  const drop = (x0: number, y0: number, x1: number, y1: number, rise: number): void => { for (let k = 0; k < 9; k++) { const t = (k + frame / 4) / 9, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t * t - Math.sin(t * Math.PI) * rise; px.rect(x - 0.6, y, 1.4, 3.4, k % 2 ? 0xf2fdff : 0xa9e2ec); } };
  for (const d of [-1, 1]) { drop(cx, b - 98, cx + d * 13, b - 78, 12); drop(cx + d * 15, b - 76, cx + d * 27, b - 54, 4); drop(cx + d * 29, b - 51, cx + d * 46, b - 21, 5); drop(cx + d * 8, b - 52, cx + d * 22, b - 20, 2); }
  return crisp(px, { blend: 20, outline: false });
}
/** Cây cắt tỉa: hình nón, hình xoắn, hình cầu ba tầng. */
export function paintTopiary(kind: 0 | 1 | 2): Px {
  const px = finePx(52, 104), cx = 26, b = 98, leaf = (i: number, j: number): Hex => { const n = noise(i / 1.6, j / 1.6); return i < cx - 4 && n > 0.35 ? BOX_L : i > cx + 7 || n < 0.2 ? BOX_D : n > 0.82 ? BOX_L : BOX; };
  shadow(px, cx, b, 15, 4); px.part(STONE_K, (p) => { p.slab(cx - 12, b - 17, 24, 17, 1, STONE); p.slab(cx - 14, b - 20, 28, 4, 1, STONE_L); }); px.rect(cx - 8, b - 13, 16, 9, STONE_L); px.rect(cx - 2, b - 30, 4, 12, 0x6b4a35);
  px.part(0x24482f, (p) => { if (kind === 0) p.poly([[cx - 19, b - 22], [cx, b - 92], [cx + 19, b - 22]], leaf); else if (kind === 1) for (let k = 0; k < 5; k++) p.ellipse(cx + (k % 2 ? 3 : -3), b - 30 - k * 13, 17 - k * 2.8, 9, leaf); else for (const [y, r] of [[34, 16], [60, 12], [80, 8]] as const) p.ellipse(cx, b - y, r, r * 0.95, leaf); }); if (kind === 2) { px.rect(cx - 1, b - 51, 2, 5, 0x6b4a35); px.rect(cx - 1, b - 73, 2, 4, 0x6b4a35); }
  return crisp(px, { blend: 20 });
}
/** Cột đèn gang ba bóng. */
export const LANTERN = { w: 40, h: 118, top: 20 } as const;
export function paintLantern(): Px {
  const px = finePx(LANTERN.w, LANTERN.h), cx = 20, b = 114; shadow(px, cx, b, 9, 2.6);
  px.part(0x14161c, (p) => { p.rect(cx - 1.5, 30, 3, 80, IRON); p.slab(cx - 6, b - 8, 12, 8, 1, IRON); p.slab(cx - 4, b - 22, 8, 15, 2, IRON); p.ellipse(cx, 58, 3.4, 2, IRON); p.curve([[cx - 13, 36], [cx - 9, 44], [cx, 42], [cx + 9, 44], [cx + 13, 36]], IRON, 2); }); px.rect(cx - 2.5, 50, 5, 1.4, GOLD); px.rect(cx - 4, b - 22, 8, 1.4, GOLD);
  for (const [x, y] of [[cx, 20], [cx - 13, 28], [cx + 13, 28]] as const) { px.part(0x14161c, (p) => { p.poly([[x - 4, y - 4], [x + 4, y - 4], [x + 3, y + 8], [x - 3, y + 8]], 0xfff3bf); p.poly([[x - 5.5, y - 4], [x, y - 10], [x + 5.5, y - 4]], IRON); }); px.rect(x - 0.5, y - 12, 1, 3, GOLD); px.rect(x - 2.4, y - 2, 1, 8, 0xffffff); }
  return px;
}
/** Chòi vọng cảnh mái vòm, nơi uống trà chiều. */
export function paintGazebo(): Px {
  const px = finePx(210, 170), cx = 105, b = 160; shadow(px, cx, b, 96, 8);
  px.part(STONE_K, (p) => { p.ellipse(cx, b - 6, 92, 9, STONE); p.rect(cx - 92, b - 13, 184, 7, STONE); p.ellipse(cx, b - 13, 92, 8, STONE_L); });
  for (const d of [-46, 46]) px.part(STONE_K, (p) => p.slab(cx + d - 3, b - 96, 6, 78, 1, STONE));
  px.part(0x3a5b55, (p) => p.ellipse(cx, b - 104, 84, 46, (i, j) => (j > b - 103 ? null : Math.floor((i - cx) / 14) % 2 ? 0x6fa79a : 0x8cc2b2))); px.part(STONE_K, (p) => p.slab(cx - 88, b - 108, 176, 11, 1, STONE_L)); px.rect(cx - 86, b - 100, 172, 1, GOLD); for (let i = -84; i < 84; i += 8) px.rect(cx + i, b - 106, 5, 3, STONE_D); px.rect(cx - 1, b - 162, 2, 14, GOLD); px.ellipse(cx, b - 152, 3, 3, GOLD, GOLD_D);
  for (const d of [-78, 78]) { px.part(STONE_K, (p) => { p.slab(cx + d - 5, b - 98, 10, 84, 1, (i) => (i < cx + d - 2 ? STONE_L : i > cx + d + 2 ? STONE_D : STONE)); p.slab(cx + d - 7, b - 100, 14, 4, 1, STONE_L); p.slab(cx + d - 7, b - 17, 14, 5, 1, STONE_L); }); for (let k = 0; k < 9; k++) px.ellipse(cx + d + Math.sin(k * 1.3) * 5, b - 22 - k * 8, 3, 2.6, k % 3 ? BOX_L : (ROSES[k % 2] as Hex)); }
  return crisp(px, { blend: 20, outline: false });
}
/** Bàn trà trong chòi, đứng trước người ngồi. */
export function paintTeaTable(): Px { const px = finePx(44, 36), pts: Pt[] = [[8, 12], [36, 12], [40, 20], [4, 20]]; shadow(px, 22, 33, 14, 3); px.part(0x6a7380, (p) => { p.rect(21, 18, 3, 15, 0xf4f6f8); p.ellipse(22, 33, 8, 2, 0xf4f6f8); p.poly(pts, 0xffffff); }); px.rect(5, 18, 34, 2, 0xe4dccb); px.part(0x8a8f9b, (p) => { p.ellipse(22, 11, 5, 4, 0xf3f0ff); p.rect(27, 9, 3, 1.4, 0xf3f0ff); }); for (const x of [12, 32]) px.ellipse(x, 15, 2.6, 1.4, 0xd98a4f, 0xffffff); return px; }
/** Tượng đồng xanh giơ cao quyển sách, đặt ở góc vườn. */
export function paintStatue(): Px { const px = finePx(60, 100), cx = 30, b = 95; shadow(px, cx, b, 18, 4); px.part(STONE_K, (p) => { p.slab(cx - 15, b - 34, 30, 34, 1, STONE); p.slab(cx - 18, b - 37, 36, 5, 1, STONE_L); p.slab(cx - 18, b - 5, 36, 5, 1, STONE_L); }); px.rect(cx - 10, b - 28, 20, 18, STONE_L); px.rect(cx - 7, b - 22, 14, 1, GOLD_D); px.rect(cx - 7, b - 18, 14, 1, GOLD_D); px.part(0x6b7a72, (p) => { p.poly([[cx - 9, b - 37], [cx - 5, b - 62], [cx + 5, b - 62], [cx + 9, b - 37]], 0x9db5a8); p.line(cx + 3, b - 60, cx + 15, b - 76, 0x9db5a8, 3.4); p.line(cx - 4, b - 59, cx - 10, b - 48, 0x9db5a8, 3); p.ellipse(cx, b - 68, 4.6, 5.6, 0xaec4b8); p.slab(cx + 10, b - 84, 10, 8, 1, 0xc8d8ce); }); for (const d of [-4, 0, 4]) px.line(cx + d, b - 54, cx + d * 1.6, b - 39, 0x7f988b, 1); return crisp(px, { blend: 20 }); }
