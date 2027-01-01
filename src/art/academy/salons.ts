import { SALON_SPOTS, type SalonId } from '../../engine/academyPlan';
import { crisp } from '../crisp';
import { shadow } from '../furniture';
import { finePx, mixHex, type Hex, type Pt, type Px } from '../px';
import { prop, type RoomArt } from '../rooms';

/**
 * Nội thất Học viện Tinh Hoa: trần phào thạch cao, tường ốp ván có chỉ vàng, cửa sổ vòm rèm nhung, sàn gỗ xương cá hoặc đá ca rô.
 * Bậc 1–5: thêm chỉ vàng, đèn chùm lớn dần, thảm, tranh và đồ bạc.
 */
const H = 196, FL = 126, IN = 20;
const GOLD: Hex = 0xe2b95c, GOLD_D: Hex = 0xa87a32, INK: Hex = 0x2c1d24, IVORY: Hex = 0xf8f1e0, MARBLE: Hex = 0xeee9df, WALNUT: Hex = 0x6a3f2b, WALNUT_D: Hex = 0x482a20, FLAME: Hex = 0xfff0a8;
const lift = (c: Hex, t: number): Hex => mixHex(c, 0xfffaee, t), sink = (c: Hex, t: number): Hex => mixHex(c, 0x1d1426, t);
interface Theme { wall: Hex; panel: Hex; /** Sàn gỗ xương cá, đá ca rô hay đá trơn. */ floor: 'go' | 'ca_ro' | 'da'; floorA: Hex; floorB: Hex; drape: Hex; ceiling?: Hex }
const THEMES: Readonly<Record<SalonId, Theme>> = {
  dai_sanh: { wall: 0xefe2c4, panel: 0xfaf4e6, floor: 'ca_ro', floorA: 0xf3eee3, floorB: 0x3d3942, drape: 0x9c2f3a },
  phong_tiec: { wall: 0x3f6152, panel: 0x6f4530, floor: 'go', floorA: 0xc18a54, floorB: 0xa97243, drape: 0xb98a3c },
  tu_van: { wall: 0x3c4f74, panel: 0xf3ead6, floor: 'go', floorA: 0xb98250, floorB: 0x9f6b3f, drape: 0xc39a4d },
  ngon_ngu: { wall: 0xb9cbb4, panel: 0xf7f2e4, floor: 'go', floorA: 0xd2a06a, floorB: 0xbb8955, drape: 0xc96f5c },
  ho_boi: { wall: 0xd7e6e2, panel: 0xf4f1e8, floor: 'da', floorA: 0xe9e2d2, floorB: 0xd9cfbb, drape: 0x7fb0ae },
  thu_vien: { wall: 0x5c3327, panel: 0x6a3f2b, floor: 'go', floorA: 0xa9683d, floorB: 0x8f5532, drape: 0x375a47 },
  hoa_nhac: { wall: 0x8c3543, panel: 0xf3e6cc, floor: 'go', floorA: 0xc58d57, floorB: 0xae7745, drape: 0x6b2436 },
  lop: { wall: 0xe6d8ba, panel: 0x7a4a31, floor: 'go', floorA: 0xbd8652, floorB: 0xa67040, drape: 0x2f4a74 },
  phong_nghi: { wall: 0x49655a, panel: 0x6a3f2b, floor: 'go', floorA: 0xb47b49, floorB: 0x9a653a, drape: 0x9c4a3c },
  trung_bay: { wall: 0xa3473f, panel: 0xf6ecd6, floor: 'ca_ro', floorA: 0xe9dcc3, floorB: 0x8a5b45, drape: 0xd8ad58 },
  thien_van: { wall: 0x2c3763, panel: 0x4b3a5e, floor: 'da', floorA: 0x6f6788, floorB: 0x5c5575, drape: 0xc39a4d, ceiling: 0x232a52 },
};

interface Shell { px: Px; night: Px; w: number; lv: number; t: Theme; art: RoomArt }
/** Vỏ phòng có chiều sâu: tường sau, hai tường bên, trần và sàn. */
function shell({ px, w, lv, t }: Shell): void {
  const cx = w / 2, side = (x: number, y: number): Hex => mixHex(t.wall, 0x241a35, 0.16 + (x < cx ? (1 - x / IN) * 0.16 : (1 - (w - x) / IN) * 0.2) + (y < 24 ? 0.06 : 0));
  // Tường sau dán giấy hoa văn chìm, tường bên tối hơn một nấc.
  px.rect(0, 0, w, H, (x, y) => (x < IN || x > w - IN ? side(x, y) : (((x - IN) % 12 === 5 && y % 14 === 4) || ((x - IN) % 12 === 11 && y % 14 === 11) ? lift(t.wall, 0.2) : ((x - IN) % 12 === 4 || (x - IN) % 12 === 6) && y % 14 === 5 ? lift(t.wall, 0.1) : t.wall)));
  // Sàn: gỗ xương cá, đá ca rô hoặc đá tảng, thu dần về giữa tường sau.
  const near = (y: number): number => 1 + (y - FL) / 175;
  px.poly([[IN, FL], [w - IN, FL], [w + 1, H], [-1, H]], (x, y) => {
    const u = cx + (x - cx) / near(y), v = Math.pow((y - FL) / (H - FL), 0.72) * 5;
    if (t.floor === 'ca_ro') { const a = Math.floor(u / 15), b = Math.floor(v * 1.25); return (a + b) % 2 ? t.floorB : (u % 15 < 1 ? lift(t.floorA, 0.5) : t.floorA); }
    if (t.floor === 'da') { const b = Math.floor(v), a = Math.floor((u + b * 17) / 34); return (u + b * 17) % 34 < 1 || v % 1 < 0.07 ? sink(t.floorB, 0.14) : (a + b) % 3 === 0 ? t.floorB : t.floorA; }
    const col = Math.floor(u / 12), along = (v * 12 + (col % 2 ? u % 12 : 12 - (u % 12)) * 0.5), plank = Math.floor(along / 4);
    return u % 12 < 0.9 ? sink(t.floorB, 0.16) : along % 4 < 0.5 ? sink(t.floorB, 0.1) : plank % 2 ? t.floorA : t.floorB;
  });
  px.poly([[-1, H], [IN, FL], [IN, FL - 6], [-1, H - 14]], sink(t.panel, 0.3)); px.poly([[w + 1, H], [w - IN, FL], [w - IN, FL - 6], [w + 1, H - 14]], sink(t.panel, 0.36));
  // Ván ốp chân tường, mỗi ô một khung chỉ.
  const wy = FL - 34; px.rect(IN, wy, w - IN * 2, 34, t.panel); px.rect(IN, wy - 2, w - IN * 2, 2, lift(t.panel, 0.4)); px.rect(IN, wy, w - IN * 2, 1, sink(t.panel, 0.35)); px.rect(IN, FL - 5, w - IN * 2, 5, sink(t.panel, 0.12)); px.rect(IN, FL - 5, w - IN * 2, 1, lift(t.panel, 0.3)); px.rect(IN, FL - 1, w - IN * 2, 1, sink(t.panel, 0.5));
  const n = Math.round((w - IN * 2) / 30), each = (w - IN * 2) / n;
  for (let i = 0; i < n; i++) { const x = Math.round(IN + i * each) + 4, pw = Math.round(each) - 8; px.rect(x, wy + 5, pw, 19, sink(t.panel, 0.22)); px.rect(x + 1, wy + 6, pw - 1, 18, lift(t.panel, 0.14)); px.rect(x + 1, wy + 6, pw - 2, 17, t.panel); if (lv >= 2) { px.rect(x + 3, wy + 8, pw - 6, 1, GOLD); px.rect(x + 3, wy + 20, pw - 6, 1, GOLD_D); px.rect(x + 3, wy + 8, 1, 13, GOLD); px.rect(x + pw - 4, wy + 8, 1, 13, GOLD_D); } }
  // Trần và phào: bậc cao thì thêm chỉ vàng, hoa thạch cao.
  const plaster = t.ceiling ?? IVORY;
  px.poly([[0, 0], [w, 0], [w - IN, 13], [IN, 13]], sink(plaster, 0.1)); px.rect(IN, 13, w - IN * 2, 7, plaster); px.rect(IN, 13, w - IN * 2, 1, lift(plaster, 0.5)); px.rect(IN, 19, w - IN * 2, 1, sink(plaster, 0.3)); px.rect(IN, 20, w - IN * 2, 2, sink(t.wall, 0.16));
  for (let x = IN + 3; x < w - IN - 3; x += 6) px.rect(x, 16, 3, 2, sink(plaster, 0.16));
  if (lv >= 2) px.rect(IN, 15, w - IN * 2, 1, GOLD);
  if (lv >= 4) for (let x = IN + 18; x < w - IN - 10; x += 36) { px.rect(x, 2, 20, 1, GOLD); px.rect(x - 3, 9, 26, 1, GOLD_D); px.ellipse(x + 10, 5.6, 4, 2, lift(GOLD, 0.3)); }
  for (const x of [IN, w - IN - 1]) px.rect(x, 20, 1, FL - 20, sink(t.wall, 0.3));
  // Trụ bẹt hai bên tường sau, đầu trụ thếp vàng.
  if (lv >= 3) for (const x of [IN + 2, w - IN - 9]) { px.rect(x, 24, 7, wy - 26, lift(t.panel, 0.2)); px.rect(x + 1, 24, 1, wy - 26, lift(t.panel, 0.7)); px.rect(x + 5, 24, 1, wy - 26, sink(t.panel, 0.18)); px.rect(x - 1, 22, 9, 4, GOLD); px.rect(x - 1, 25, 9, 1, GOLD_D); px.rect(x - 1, wy - 5, 9, 3, GOLD_D); }
}
/** Cửa sổ vòm cao, kính chia ô, rèm nhung hai bên. */
function arch(s: Shell, cx: number, y: number, w: number, h: number, drape = true): void {
  const { px, night, t } = s, x = cx - w / 2, r = w / 2, inside = (i: number, j: number, m: number): boolean => i >= x + m && i < x + w - m && j < y + h - m && (j >= y + r || (i - cx) ** 2 + (j - y - r) ** 2 <= (r - m) ** 2);
  const sky = (j: number): Hex => mixHex(0x9fd0ea, 0xe6f4ee, Math.max(0, Math.min(1, (j - y) / h)));
  const paint = (p: Px, dark: boolean) => p.rect(x - 4, y - 4, w + 8, h + 5, (i, j) => {
    if (inside(i, j, 2)) { const bar = Math.abs(i - cx) < 0.8 || Math.abs(j - y - r) < 0.8 || ((j - y - r) % 15 < 1 && j > y + r); return bar ? (dark ? null : 0xf4ecda) : dark ? ((Math.floor(i) * 7 + Math.floor(j) * 13) % 97 === 0 ? 0xf3e7b8 : mixHex(0x1e2a55, 0x3a4b7a, (j - y) / h)) : j > y + h - 12 - Math.sin(i / 5) * 3 ? 0x8fbb7c : (i + j) % 27 < 4 ? lift(sky(j), 0.5) : sky(j); }
    return dark ? null : inside(i, j, 0) ? 0xf8f0de : inside(i, j, -2) ? sink(0xe3d3b0, 0.12) : null;
  });
  paint(px, false); paint(night, true);
  px.rect(x - 4, y + h - 1, w + 8, 3, 0xf8f0de); px.rect(x - 4, y + h + 1, w + 8, 1, sink(t.wall, 0.4)); px.rect(cx - 2, y - 4, 4, 5, lift(GOLD, 0.2));
  if (!drape) return;
  const c = t.drape, top = y - 7;
  for (const d of [-1, 1]) for (let j = top; j < y + h + 20; j++) {
    const k = (j - top) / (h + 27), tie = Math.abs(k - 0.62), wide = 9 - Math.max(0, 1 - tie * 5) * 5 + (k > 0.62 ? 1 : 0), edge = d < 0 ? x - 7 : x + w + 7 - wide;
    px.rect(edge, j, wide, 1, (i) => { const f = Math.floor(i - edge) % 4; return tie < 0.02 ? GOLD : f === 0 ? sink(c, 0.28) : f === 2 ? lift(c, 0.2) : c; });
  }
  // Diềm rèm võng ba nhịp, tua vàng.
  px.rect(x - 9, top - 2, w + 18, 2, GOLD_D); for (let i = x - 8; i < x + w + 8; i++) { const sag = 5 + Math.abs(Math.sin(((i - x + 8) / ((w + 16) / 3)) * Math.PI)) * 6; px.rect(i, top, 1, sag, Math.floor(i) % 4 === 0 ? sink(c, 0.25) : lift(c, 0.08)); px.dot(i, top + sag, GOLD); }
}
/** Đèn chùm lớn dần theo bậc, từ vòng nến đồng tới ba tầng pha lê. */
function chandelier({ px, lv }: Shell, cx: number, size = 1): void {
  const arms = (2 + Math.min(3, lv)) * size, y = 34, wide = 9 + arms * 3.2;
  px.rect(cx - 0.5, 2, 1, y - 12, GOLD_D); px.ellipse(cx, 3, 5, 2, GOLD); px.ellipse(cx, y - 8, 2.4, 3, GOLD, GOLD_D);
  for (let i = 0; i < 14; i++) px.tintEllipse(cx, y + 2, wide + 20 - i, 20 - i * 1.2, FLAME, 0.012);
  px.curve([[cx - wide, y - 1], [cx - wide * 0.5, y + 6], [cx, y + 1], [cx + wide * 0.5, y + 6], [cx + wide, y - 1]], GOLD_D, 1.6); px.curve([[cx - wide * 0.55, y - 5], [cx, y + 3], [cx + wide * 0.55, y - 5]], GOLD, 1.2);
  const n = Math.round(arms) * 2 + 1;
  for (let i = 0; i < n; i++) { const u = (i / (n - 1)) * 2 - 1, x = cx + u * wide, by = y - 1 + Math.sin(Math.abs(u) * Math.PI) * 4; px.rect(x - 0.5, by - 5, 1.5, 5, IVORY); px.ellipse(x, by - 7, 1.3, 2, FLAME); px.dot(x, by - 7, 0xffffff); if (lv >= 3) for (let k = 0; k < 3; k++) px.rect(x - 0.5, by + 2 + k * 3, 1, 2, k % 2 ? 0xbfe2ee : 0xf7fdff); }
  if (lv >= 3) px.poly([[cx - 4, y + 4], [cx + 4, y + 4], [cx, y + 14]], (x, yy) => ((Math.floor(x) + Math.floor(yy)) % 2 ? 0xf7fdff : 0xbfe2ee));
  if (lv >= 5) { px.curve([[cx - wide * 0.7, y + 6], [cx, y + 17], [cx + wide * 0.7, y + 6]], 0xd9f0f7, 1); px.ellipse(cx, y + 16, 2, 2, 0xf7fdff); }
}
/** Tranh khung vàng chạm. */
function painting(px: Px, x: number, y: number, w: number, h: number, what: 'nguoi' | 'nui' | 'bien' | 'hoa'): void {
  px.tintRect(x + 1, y + 2, w + 1, h + 1, 0x1d1426, 0.28); px.part(0x6b4a1f, (p) => p.slab(x, y, w, h, 1.4, (i, j) => (i < x + 1.6 || j < y + 1.6 ? lift(GOLD, 0.35) : GOLD))); px.rect(x + 3, y + 3, w - 6, h - 6, 0x3b2a22);
  const X = x + 4, Y = y + 4, W = w - 8, V = h - 8;
  if (what === 'nguoi') { px.rect(X, Y, W, V, 0x5b4636); px.ellipse(X + W / 2, Y + V * 0.38, W * 0.16, V * 0.17, 0xe8bd96); px.ellipse(X + W / 2, Y + V * 0.26, W * 0.18, V * 0.1, 0x3a2a26); px.poly([[X + W * 0.18, Y + V], [X + W * 0.32, Y + V * 0.6], [X + W * 0.68, Y + V * 0.6], [X + W * 0.82, Y + V]], 0x27314f); px.poly([[X + W * 0.42, Y + V * 0.58], [X + W * 0.58, Y + V * 0.58], [X + W * 0.5, Y + V * 0.8]], IVORY); }
  else if (what === 'hoa') { px.rect(X, Y, W, V, 0x53604c); px.rect(X + W / 2 - 3, Y + V * 0.62, 6, V * 0.34, 0xb8c9d6); for (let i = 0; i < 9; i++) px.ellipse(X + W / 2 + Math.cos(i * 2.4) * W * 0.24, Y + V * 0.4 + Math.sin(i * 2.4) * V * 0.2, 2.2, 2, [0xe98a9a, 0xf6d98c, 0xfaf2e6][i % 3] as Hex); }
  else { px.rect(X, Y, W, V, (_i, j) => (j < Y + V * 0.5 ? (what === 'bien' ? 0xe9c79a : 0xa9cfe0) : what === 'bien' ? (Math.floor(j) % 3 ? 0x4f83a0 : 0x7cb0c4) : 0x7fa667)); if (what === 'nui') { px.poly([[X, Y + V * 0.6], [X + W * 0.35, Y + V * 0.2], [X + W * 0.65, Y + V * 0.6]], 0x7f8fa8); px.poly([[X + W * 0.4, Y + V * 0.6], [X + W * 0.72, Y + V * 0.3], [X + W, Y + V * 0.6]], 0x64748f); px.poly([[X + W * 0.27, Y + V * 0.3], [X + W * 0.35, Y + V * 0.2], [X + W * 0.43, Y + V * 0.3]], 0xffffff); } else { px.poly([[X + W * 0.4, Y + V * 0.5], [X + W * 0.56, Y + V * 0.16], [X + W * 0.62, Y + V * 0.5]], IVORY); px.rect(X + W * 0.36, Y + V * 0.5, W * 0.3, 2, WALNUT_D); } }
  px.rect(X, Y, W, 1, 0xffffff & sink(0x8a6a44, 0.2));
}
const blockWood = (p: Px, x: number, y: number, w: number, h: number, c: Hex = WALNUT): void => { p.part(INK, (q) => q.slab(x, y, w, h, 1.2, (i, j) => (j < y + 1.6 ? lift(c, 0.34) : i < x + 1.4 ? lift(c, 0.18) : i > x + w - 2 ? sink(c, 0.25) : c))); };
/** Ghế bành lưng cao bọc nhung cho người ngồi nghiêng, chân ghế uốn thếp vàng. */
function armchair(art: RoomArt, x: number, b: number, dir: 1 | -1, c: Hex): void {
  prop(art, x - 20, b - 42, 40, 48, b - 3, (p) => {
    const X = (v: number, w: number) => (dir === 1 ? x + v : x - v - w);
    shadow(p, x - 4 * dir, b, 13, 3);
    p.part(INK, (q) => { q.slab(X(-17, 7), b - 39, 7, 30, 3.4, (_i, j) => (j < b - 34 ? lift(c, 0.3) : c)); q.slab(X(-15, 21), b - 15, 21, 8, 2.6, (_i, j) => (j < b - 13 ? lift(c, 0.26) : sink(c, 0.1))); q.rect(X(-15, 2), b - 7, 2, 6, GOLD_D); q.rect(X(3, 2), b - 7, 2, 6, GOLD_D); });
    p.part(INK, (q) => q.slab(X(-13, 15), b - 22, 15, 4, 2, lift(c, 0.14))); for (const y of [b - 33, b - 27, b - 21]) p.dot(X(-14, 1), y, GOLD);
  });
}
/** Ghế gỗ chạm lưng ô van, vẽ trước lưng người ngồi quay vào trong. */
function backChair(art: RoomArt, x: number, b: number, c: Hex): void {
  prop(art, x - 12, b - 36, 24, 42, b + 1, (p) => { p.part(INK, (q) => { q.ellipse(x, b - 24, 7.6, 8.6, GOLD); q.rect(x - 7, b - 13, 2.4, 13, WALNUT); q.rect(x + 5, b - 13, 2.4, 13, WALNUT); q.rect(x - 7, b - 14, 14, 3, WALNUT); }); p.ellipse(x, b - 24, 5.4, 6.4, c); p.ellipse(x - 1, b - 26, 2.4, 3, lift(c, 0.2)); });
}
const seats = (art: RoomArt, id: SalonId, c: Hex): void => { for (const s of SALON_SPOTS[id]) if (s.pose === 'sit_side') armchair(art, s.x, s.y, s.facing, c); else if (s.pose === 'sit_back') backChair(art, s.x, s.y, c); };
/** Kệ sách gỗ óc chó, gáy da nhiều màu, chữ vàng. */
function shelf(px: Px, x: number, y: number, w: number, h: number, seed = 0): void {
  const SPINES: readonly Hex[] = [0x8c2f33, 0x2f4a6e, 0x39614a, 0xb98a3c, 0x5b3a5e, 0xe3d3ae, 0x7a4a2c, 0x3b3f52];
  px.part(INK, (p) => p.slab(x, y, w, h, 1, WALNUT)); px.rect(x - 1, y - 2, w + 2, 3, lift(WALNUT, 0.25)); px.rect(x, y + 1, w, 1, GOLD_D);
  const rows = Math.floor((h - 6) / 15), step = (h - 6) / rows;
  for (let r = 0; r < rows; r++) { const top = y + 4 + r * step, deep = step - 3; px.rect(x + 3, top, w - 6, deep, 0x2e1b18); for (let i = x + 4, k = 0; i < x + w - 5; k++) { const n = (k * 7 + r * 5 + seed * 3) % 11, bw = 2 + (n % 3 === 0 ? 1 : 0), bh = deep - 1 - (n % 4); if (n === 10) { i += 3; continue; } px.rect(i, top + deep - bh, bw, bh, SPINES[(n + r + k) % SPINES.length] as Hex); px.rect(i, top + deep - bh + 2, bw, 1, n % 2 ? GOLD : lift(SPINES[(n + r + k) % 8] as Hex, 0.4)); i += bw + 0.5; } px.rect(x + 2, top + deep, w - 4, 2, lift(WALNUT, 0.12)); }
}
/** Lò sưởi đá cẩm thạch, lửa cháy, đồng hồ trên bệ. */
function fireplace(px: Px, cx: number, b: number): void {
  px.part(0x8a8072, (p) => { p.slab(cx - 30, b - 44, 60, 44, 1, MARBLE); p.slab(cx - 35, b - 49, 70, 6, 1.4, 0xfbf8f0); }); px.rect(cx - 29, b - 37, 9, 35, 0xddd5c6); px.rect(cx + 20, b - 37, 9, 35, 0xddd5c6); px.rect(cx - 28, b - 40, 56, 1, GOLD);
  px.slab(cx - 19, b - 32, 38, 32, 8, 0x2a1b1f); px.rect(cx - 19, b - 10, 38, 10, 0x2a1b1f); for (const [dx, h, c] of [[-9, 11, 0xd9532c], [0, 17, 0xe97b33], [8, 12, 0xd9532c], [-4, 9, 0xf7c65a], [4, 10, 0xfbe08a]] as const) px.poly([[cx + dx - 5, b - 4], [cx + dx, b - 4 - h], [cx + dx + 5, b - 4]], c);
  px.rect(cx - 14, b - 5, 28, 3, 0x5a3526); px.rect(cx - 17, b - 2, 34, 1, GOLD_D); px.part(0x6b4a1f, (p) => p.slab(cx - 6, b - 61, 12, 12, 4, GOLD)); px.ellipse(cx, b - 55, 3.6, 3.6, 0xfffaee); px.line(cx, b - 55, cx, b - 57.5, INK); px.line(cx, b - 55, cx + 2, b - 55, INK);
  for (const d of [-1, 1]) { px.rect(cx + d * 20 - 1, b - 57, 2, 8, GOLD); px.ellipse(cx + d * 20, b - 59, 1.4, 2, FLAME); }
}
function rug(px: Px, cx: number, y0: number, y1: number, half: number, c: Hex): void {
  const k = 1 + (y1 - y0) / 175, pt = (d: number, e: number): Pt[] => [[cx - half + d, y0 + e], [cx + half - d, y0 + e], [cx + half * k - d, y1 - e], [cx - half * k + d, y1 - e]];
  px.poly(pt(0, 0), sink(c, 0.25)); px.poly(pt(2, 1), GOLD); px.poly(pt(4, 2), (x, y) => ((Math.floor((x - cx) / 7) + Math.floor((y - y0) / 5)) % 2 ? c : lift(c, 0.12))); px.ellipse(cx, (y0 + y1) / 2, half * 0.3, (y1 - y0) * 0.24, lift(c, 0.3), GOLD_D);
}
/** Tượng bán thân trên trụ đá. */
function bust(px: Px, cx: number, b: number): void { shadow(px, cx, b, 9, 2.4); px.part(0x8d8577, (p) => { p.slab(cx - 7, b - 30, 14, 30, 1, MARBLE); p.slab(cx - 9, b - 33, 18, 4, 1, 0xfbf8f0); p.slab(cx - 9, b - 4, 18, 4, 1, 0xfbf8f0); p.poly([[cx - 8, b - 33], [cx - 5, b - 42], [cx + 5, b - 42], [cx + 8, b - 33]], 0xf7f3ea); p.ellipse(cx, b - 48, 4.6, 6, 0xf7f3ea); }); px.rect(cx - 4, b - 54, 8, 3, 0xddd5c6); px.dot(cx + 1, b - 49, 0xb7ad9c); px.rect(cx - 4, b - 24, 1, 18, 0xddd5c6); px.rect(cx + 2, b - 24, 1, 18, 0xddd5c6); }
function palm(px: Px, cx: number, b: number): void { shadow(px, cx, b, 9, 2.4); px.part(INK, (p) => { p.poly([[cx - 7, b - 13], [cx + 7, b - 13], [cx + 5, b], [cx - 5, b]], 0xc9733f); }); px.rect(cx - 7, b - 13, 14, 2, GOLD); for (const [dx, dy] of [[-16, -28], [-11, -40], [-2, -46], [8, -42], [15, -29], [-17, -18], [16, -19]] as const) { px.curve([[cx, b - 13], [cx + dx * 0.45, b + dy * 0.9 - 3], [cx + dx, b + dy]], 0x3f7a4b, 2.6); px.curve([[cx, b - 14], [cx + dx * 0.45, b + dy * 0.9 - 4], [cx + dx * 0.9, b + dy]], 0x74ad66, 1); } }
/** Giá nến bạc trên bàn tiệc. */
const candle = (p: Px, x: number, b: number): void => { p.rect(x - 2, b - 1, 5, 1, 0xcdd6dc); p.rect(x, b - 9, 1, 8, 0xe9eef2); p.curve([[x - 4, b - 9], [x, b - 6], [x + 5, b - 9]], 0xcdd6dc, 1); for (const d of [-4, 0, 5]) { p.rect(x + d, b - 14, 1, 4, IVORY); p.ellipse(x + d + 0.5, b - 15.5, 1, 1.5, FLAME); } };
const lampGreen = (p: Px, x: number, b: number): void => { p.rect(x - 2, b - 1, 5, 1, GOLD_D); p.rect(x, b - 8, 1, 7, GOLD); p.part(0x1f3d30, (q) => q.slab(x - 5, b - 12, 11, 4.4, 2, 0x3f8a62)); p.tintRect(x - 4, b - 8, 9, 7, FLAME, 0.3); };

type Salon = (s: Shell) => void;
const SALONS: Readonly<Record<SalonId, Salon>> = {
  dai_sanh: (s) => {
    const { px, w, lv, art } = s, cx = w / 2;
    for (const x of [58, w - 58]) arch(s, x, 34, 30, 56);
    // Cầu thang lớn: bậc đá trải thảm đỏ lên chiếu nghỉ, hai vế tỏa ra hai bên.
    px.part(0x7d7466, (p) => { p.poly([[cx - 44, FL - 46], [cx + 44, FL - 46], [cx + 44, FL - 40], [cx - 44, FL - 40]], 0xfbf8f0); });
    px.rect(cx - 42, 30, 84, 46, 0xe8d8b2); arch(s, cx, 27, 46, 50);
    for (const d of [-1, 1]) for (let i = 0; i < 9; i++) { const x = cx + d * (44 + i * 5), y = FL - 46 - i * 5; px.rect(d > 0 ? x : x - 5, y, 5, 46 + i * 5, i % 2 ? 0xe5decf : 0xf1ece0); px.rect(d > 0 ? x : x - 5, y, 5, 1.5, 0xffffff); }
    for (let i = 0; i < 10; i++) { const y = FL - 40 + i * 5.4, half = 30 + i * 2.6; px.rect(cx - half, y, half * 2, 5.4, i % 2 ? 0xe9e3d5 : 0xf4f0e6); px.rect(cx - half, y, half * 2, 1, 0xffffff); px.rect(cx - half, y + 4.6, half * 2, 0.8, 0xb9ae9b); const c = half * 0.56; px.rect(cx - c, y, c * 2, 5.4, i % 2 ? 0xa62f3b : 0xb73a45); px.rect(cx - c, y + 4, c * 2, 1, 0x7d1f2c); px.rect(cx - c, y, 1.4, 5.4, GOLD); px.rect(cx + c - 1.4, y, 1.4, 5.4, GOLD); }
    for (const d of [-1, 1]) { for (let i = 0; i <= 7; i++) { const x = cx + d * (32 + i * 3.6), y = FL - 42 + i * 7; px.rect(x - 1, y - 13, 2, 14, i === 0 || i === 7 ? GOLD : 0xf7f3ea); } px.line(cx + d * 31, FL - 56, cx + d * 58, FL - 6, WALNUT, 3); px.line(cx + d * 31, FL - 57, cx + d * 58, FL - 7, lift(WALNUT, 0.3), 1); px.ellipse(cx + d * 59, FL - 9, 3.4, 3.4, GOLD, GOLD_D); }
    rug(px, cx, FL + 20, H - 6, 52, 0xa6323d);
    for (const x of lv >= 2 ? [34, w - 34] : [34]) bust(px, x, FL + 18); if (lv >= 3) for (const x of [96, w - 96]) { const big = x < cx ? -1 : 1; palm(px, x + big * 4, FL + 10); }
    if (lv >= 4) for (const x of [98, w - 98]) painting(px, x - 11, 38, 22, 28, 'nguoi');
    chandelier(s, cx, 1.5); art.texts = [{ text: 'HỌC VIỆN TINH HOA', cx, y: 4, w: 110, h: 11, color: '#8a6226' }];
  },
  phong_tiec: (s) => {
    const { px, w, lv, art } = s, c = 0x8c2f3a;
    arch(s, 46, 32, 28, 56); arch(s, w - 46, 32, 28, 56); fireplace(px, w / 2, FL); painting(px, w / 2 - 22, 24, 44, 32, 'nui'); rug(px, w / 2, FL + 12, H - 2, 90, 0x3f5d50);
    for (const spot of SALON_SPOTS.phong_tiec.slice(0, 6)) prop(art, spot.x - 12, spot.y - 42, 24, 44, spot.y - 3, (p) => { p.part(INK, (q) => q.ellipse(spot.x, spot.y - 28, 9.4, 11, GOLD)); p.ellipse(spot.x, spot.y - 28, 7, 8.6, c); });
    // Bàn tiệc dài phủ khăn, đồ bạc, nến và hoa.
    prop(art, 20, 140, w - 40, 50, 172, (p) => {
      p.part(0x9a917f, (q) => q.poly([[30, 156], [w - 30, 156], [w - 24, 166], [24, 166]], 0xfffdf6)); p.slab(24, 166, w - 48, 17, 1, (i, j) => (j < 167.4 ? 0xffffff : Math.floor(i / 7) % 2 ? 0xf1ebdd : 0xe4dccb)); p.rect(24, 180, w - 48, 1, GOLD);
      for (const x of [44, 74, 104, 134, 164, 194]) { p.ellipse(x, 158.5, 5, 1.6, 0xe3ecf0); p.ellipse(x, 163.5, 5.6, 1.8, 0xe3ecf0); p.ellipse(x, 163.2, 3.4, 1, x % 4 ? 0xd98a4f : 0x8fb868); p.rect(x + 7, 156, 1, 4, 0xcfe4ee); p.ellipse(x + 7.5, 155, 1.6, 2, 0xdff1f7); }
      for (const x of lv >= 3 ? [60, 119, 178] : [119]) candle(p, x, 161); if (lv >= 2) for (const x of [89, 149]) for (let i = 0; i < 6; i++) p.ellipse(x + (i % 3) * 3 - 3, 156 - (i % 2) * 3, 2, 2, [0xe98a9a, 0xfaf2e6, 0xf3b8c2][i % 3] as Hex);
    });
    for (const spot of SALON_SPOTS.phong_tiec.slice(6)) backChair(art, spot.x, spot.y, c);
    chandelier(s, 70); chandelier(s, w - 70);
  },
  tu_van: (s) => {
    const { px, w, lv, art } = s;
    arch(s, w - 46, 32, 28, 56);
    // Bản đồ thế giới khung gỗ, các tuyến bay cắm ghim.
    px.part(INK, (p) => p.slab(36, 30, 108, 54, 1.4, WALNUT)); px.rect(39, 33, 102, 48, 0xbcd9dd); for (const [x, y, rx, ry] of [[58, 48, 10, 7], [64, 66, 5, 9], [90, 46, 8, 5], [90, 60, 7, 10], [112, 48, 15, 8], [122, 66, 6, 4], [52, 41, 8, 3]] as const) px.ellipse(x, y, rx, ry, 0xd9c48f, 0xb79d62);
    for (const [x, y] of [[88, 44], [54, 50], [124, 66], [96, 45]] as const) { px.curve([[114, 56], [(114 + x) / 2, Math.min(y, 56) - 9], [x, y]], 0xc8413c, 0.9); px.ellipse(x, y, 1.6, 1.6, 0xc8413c); } px.ellipse(114, 56, 2, 2, GOLD, GOLD_D);
    // Cờ đuôi nheo của các trường bạn.
    if (lv >= 2) for (const [i, c] of [0x2f4a74, 0x9c2f3a, 0x39614a, 0xb98a3c].entries()) px.poly([[150 + i * 9, 30], [157 + i * 9, 30], [153.5 + i * 9, 48]], c);
    shelf(px, 158, 54, 28, 72, 4); rug(px, 118, FL + 16, H - 6, 62, 0x34507a);
    // Quả địa cầu lớn trên giá đồng.
    prop(art, 14, 118, 44, 62, 160, (p) => { shadow(p, 36, 176, 14, 3); p.part(INK, (q) => { q.rect(34.5, 160, 3, 12, GOLD_D); q.slab(27, 171, 18, 4, 1.6, WALNUT); }); p.ring(36, 146, 17, 17, 1.8, GOLD); p.ellipse(36, 146, 14, 14, (x, y) => (Math.sin(x / 4 + y / 7) + Math.cos(y / 5 - x / 9) > 0.5 ? 0xd6bf82 : x < 32 ? 0x8fc3d6 : 0x5f9fbc), 0x2c4c63); p.ellipse(31, 140, 3, 2.4, 0xe6f4f8); });
    seats(art, 'tu_van', 0x9a5a34);
    prop(art, 92, 140, 54, 44, 176, (p) => { shadow(p, 119, 182, 20, 3); blockWood(p, 97, 162, 44, 4); p.part(INK, (q) => { q.rect(101, 166, 3, 15, WALNUT_D); q.rect(134, 166, 3, 15, WALNUT_D); }); p.rect(105, 160, 12, 2, 0xfffdf4); p.rect(120, 159, 10, 3, 0x2f4a74); p.rect(120, 159, 10, 1, GOLD); if (lv >= 3) lampGreen(p, 136, 162); });
    if (lv >= 4) bust(px, 216, FL + 22); chandelier(s, 176);
  },
  ngon_ngu: (s) => {
    const { px, w, lv, art } = s;
    arch(s, 46, 32, 28, 56); arch(s, w - 46, 32, 28, 56);
    px.part(0x6b4a1f, (p) => p.slab(w / 2 - 48, 30, 96, 48, 1.4, GOLD)); px.rect(w / 2 - 45, 33, 90, 42, 0x2f4f45); art.texts = [{ text: 'Xin chào · Bonjour', cx: w / 2, y: 49, w: 78, h: 12, color: '#f6f3e4' }, { text: 'Guten Tag · Hola', cx: w / 2, y: 61, w: 72, h: 12, color: '#f7dd9a' }];
    px.rect(w / 2 - 44, 74, 88, 2, 0xe9e2d2);
    for (const [cx, b, c] of [[74, 174, 0xc96f5c], [174, 184, 0x5f8f86]] as const) { rug(px, cx, b - 18, b + 6, 34, c); prop(art, cx - 18, b - 40, 36, 44, b - 4, (p) => { shadow(p, cx, b, 12, 3); p.part(INK, (q) => { q.rect(cx - 1.5, b - 17, 3, 15, WALNUT_D); q.ellipse(cx, b - 1.5, 7, 2, WALNUT); q.ellipse(cx, b - 19, 15, 4.4, 0xfbf6ea); }); p.rect(cx - 9, b - 22, 9, 2, 0xfffdf4); p.rect(cx + 2, b - 23, 7, 3, c); if (lv >= 2) { p.rect(cx - 1, b - 27, 3, 6, 0xb8c9d6); p.ellipse(cx + 0.5, b - 29, 3, 2.4, 0xe98a9a); } }); }
    seats(art, 'ngon_ngu', 0x4d7a72);
    // Máy hát loa kèn để luyện nghe, từ bậc 3 thêm tủ từ điển.
    px.part(INK, (p) => { p.slab(w / 2 + 20, FL - 16, 20, 16, 1, WALNUT); p.poly([[w / 2 + 28, FL - 20], [w / 2 + 20, FL - 38], [w / 2 + 42, FL - 36]], GOLD); p.slab(w / 2 + 23, FL - 20, 14, 4, 1, WALNUT_D); }); px.ellipse(w / 2 + 31, FL - 36, 10, 3, GOLD_D);
    if (lv >= 3) shelf(px, w / 2 - 42, 80, 44, 46, 2); if (lv >= 4) bust(px, 22, FL + 20); chandelier(s, w / 2);
  },
  ho_boi: (s) => {
    const { px, w, lv } = s, x0 = 52, x1 = w - 10;
    for (const x of [50, 102, 154, 206]) arch(s, x, 28, 36, 62, false);
    for (const x of [76, 128, 180]) { px.part(0x8d8577, (p) => p.slab(x - 4, 30, 8, FL - 32, 1, MARBLE)); px.rect(x - 2, 34, 1, FL - 42, 0xffffff); px.rect(x - 6, 27, 12, 4, lv >= 2 ? GOLD : 0xfbf8f0); px.rect(x - 6, FL - 6, 12, 5, 0xfbf8f0); }
    // Bể lát gạch men, mặt nước lăn tăn, viền đá.
    px.poly([[x0 - 6, 146], [x1 + 2, 146], [x1 + 8, 196], [x0 - 20, 196]], 0xfbf8f0); px.poly([[x0, 150], [x1 - 2, 150], [x1 + 4, 196], [x0 - 12, 196]], (x, y) => { const r = Math.sin(x / 9 + y / 2.4) + Math.sin(x / 5 - y / 3.1); return r > 1.35 ? 0xe9fbfb : r > 0.5 ? 0x8fdbe2 : y < 156 ? 0x4fa9bd : 0x67c3d2; });
    px.rect(x0, 150, x1 - x0 - 2, 2, 0x3c8aa0); for (const y of [162, 178]) for (let x = x0 - 6; x < x1; x += 9) { px.rect(x, y, 5, 2, 0xe0554e); px.rect(x + 5, y, 4, 2, 0xfdf7ea); }
    for (const d of [0, 7]) { px.curve([[x0 + 4 + d, 162], [x0 + 4 + d, 140], [x0 + 9 + d, 138]], 0xdfe7ec, 1.6); }
    px.part(INK, (p) => { p.poly([[10, 176], [34, 170], [38, 174], [14, 181]], IVORY); p.poly([[10, 176], [6, 164], [10, 163], [14, 176]], IVORY); }); px.rect(16, 180, 2, 7, GOLD_D); px.rect(34, 174, 2, 8, GOLD_D); px.rect(18, 172, 12, 3, 0x7fb0ae);
    if (lv >= 2) palm(px, 30, FL + 12); if (lv >= 3) { px.part(0x8d8577, (p) => { p.ellipse(w - 30, 130, 9, 5, MARBLE); p.rect(w - 34, 112, 8, 16, MARBLE); }); px.curve([[w - 32, 118], [w - 44, 126], [w - 47, 152]], 0xe9fbfb, 2); } if (lv >= 4) for (let x = 24; x < w - 24; x += 10) px.rect(x, 24, 6, 2, (x / 10) % 2 < 1 ? 0x4fa9bd : GOLD);
    if (lv >= 5) { chandelier(s, 76); chandelier(s, 180); }
  },
  thu_vien: (s) => {
    const { px, w, lv, art } = s;
    // Hai tầng kệ sách, lan can đồng, thang trượt.
    for (const [x, sw, k] of [[22, 44, 1], [68, 41, 2], [154, 37, 3], [193, 35, 4]] as const) { shelf(px, x, 24, sw, 44, k); shelf(px, x, 76, sw, 50, k + 5); }
    arch(s, w / 2 + 7, 30, 28, 58); px.rect(IN, 69, w - IN * 2, 4, lift(WALNUT, 0.2)); px.rect(IN, 72, w - IN * 2, 1, INK); for (let x = IN + 4; x < w - IN; x += 7) if (Math.abs(x - w / 2 - 7) > 24) px.rect(x, 58, 1, 11, GOLD); px.rect(IN, 57, 92, 1.6, GOLD); px.rect(153, 57, w - IN - 153, 1.6, GOLD);
    for (const d of [0, 11]) px.line(40 + d, FL + 6, 54 + d, 60, 0x8a5836, 2); for (let i = 0; i < 7; i++) px.line(42 + i * 2, FL - 3 - i * 9, 53 + i * 2, FL - 3 - i * 9, 0xa86f46, 1.6);
    rug(px, w / 2 - 8, FL + 26, H, 78, 0x375a47);
    prop(art, 36, 140, 152, 50, 180, (p) => { p.part(INK, (q) => q.poly([[48, 164], [180, 164], [186, 173], [42, 173]], lift(WALNUT, 0.24))); p.part(INK, (q) => q.slab(42, 173, 144, 5, 1, WALNUT)); for (const x of [46, 180]) p.part(INK, (q) => q.rect(x, 178, 4, 12, WALNUT_D)); for (const x of [64, 98, 132, 166]) { p.poly([[x - 7, 171], [x - 5, 167], [x, 168], [x, 172]], 0xfffdf4); p.poly([[x + 7, 171], [x + 5, 167], [x, 168], [x, 172]], 0xf1ebd8); } for (const x of lv >= 2 ? [81, 149] : [115]) lampGreen(p, x, 169); });
    seats(art, 'thu_vien', 0x375a47); if (lv >= 3) bust(px, 232, FL + 30); chandelier(s, w / 2 - 50);
  },
  hoa_nhac: (s) => {
    const { px, w, lv, art } = s;
    for (const x of [62, w - 62]) arch(s, x, 34, 32, 54);
    // Sân khấu nhỏ sau rèm nhung, dương cầm cánh, đàn hạc, giá nhạc.
    px.rect(108, 24, w - 216, FL - 26, 0x4d1a2a); for (let i = 108; i < w - 108; i += 1) { const f = (i - 108) % 8; px.rect(i, 24, 1, FL - 30, f < 2 ? 0x8c2c3e : f < 5 ? 0x73223a : 0x5b1a2c); } for (let i = 108; i < w - 108; i++) { const sag = 9 + Math.abs(Math.sin(((i - 108) / 38) * Math.PI)) * 10; px.rect(i, 24, 1, sag, (i - 108) % 6 < 2 ? 0xa83a4c : 0x8c2c3e); px.rect(i, 24 + sag, 1, 2, GOLD); }
    px.poly([[96, FL - 4], [w - 96, FL - 4], [w - 84, FL + 16], [84, FL + 16]], lift(0xc58d57, 0.2)); px.rect(84, FL + 16, w - 168, 6, WALNUT); px.rect(84, FL + 16, w - 168, 1, GOLD);
    prop(art, 128, 104, 66, 70, 158, (p) => { shadow(p, 160, 168, 26, 4); p.part(0x0f0c12, (q) => { q.poly([[138, 138], [188, 138], [194, 144], [192, 150], [136, 150]], 0x25222c); q.poly([[146, 136], [190, 136], [176, 112], [158, 112]], 0x1b1920); q.rect(138, 150, 3, 17, 0x25222c); q.rect(186, 150, 3, 17, 0x25222c); }); p.poly([[150, 134], [184, 134], [174, 116], [160, 116]], 0x8a5b32); p.rect(133, 144, 8, 2, 0xfffdf4); p.line(182, 136, 176, 116, GOLD, 1); p.rect(140, 139, 44, 1, 0x6b6878); });
    prop(art, 108, 148, 20, 24, 162, (p) => p.part(INK, (q) => { q.slab(110, 154, 16, 4, 1.6, 0x9c2f3a); q.rect(112, 158, 2, 9, WALNUT_D); q.rect(122, 158, 2, 9, WALNUT_D); }));
    px.part(INK, (p) => { p.curve([[228, FL + 4], [224, FL - 30], [232, FL - 44], [246, FL - 38]], GOLD, 3); p.line(246, FL - 38, 232, FL + 4, GOLD, 2.4); p.slab(225, FL + 2, 12, 4, 1, GOLD_D); }); for (let i = 0; i < 6; i++) px.line(229 + i * 2.6, FL - 38 + i, 229 + i * 0.8, FL + 1, 0xfbf1d2, 0.6);
    for (const x of [196, 226]) prop(art, x - 12, 130, 24, 48, 171, (p) => { p.part(INK, (q) => { q.slab(x - 9, 156, 18, 5, 2, 0x9c2f3a); q.rect(x - 7, 161, 2, 11, GOLD_D); q.rect(x + 5, 161, 2, 11, GOLD_D); }); });
    if (lv >= 2) for (const x of [26, w - 42]) painting(px, x - 2, 34, 18, 24, 'nguoi'); if (lv >= 4) bust(px, 36, FL + 16); chandelier(s, w / 2, 1.3);
  },
  lop: (s) => {
    const { px, w, lv, art } = s;
    arch(s, 42, 32, 24, 56); arch(s, w - 42, 32, 24, 56);
    px.part(0x6b4a1f, (p) => p.slab(68, 28, w - 136, 52, 1.6, (i, j) => (i < 70 || j < 30 ? lift(GOLD, 0.35) : GOLD))); px.rect(72, 32, w - 144, 44, (x, y) => (y > 66 && (x + y) % 9 < 1 ? 0x46695c : 0x2c4a40)); for (let r = 0; r < 4; r++) { let x = 78; for (let k = 0; x < w - 86; k++) { const l = 6 + ((k * 7 + r * 5) % 9); px.rect(x, 39 + r * 9, l, 1.4, r === 0 ? 0xf7dd9a : 0xe6efe6); x += l + 4; } }
    px.rect(70, 79, w - 140, 2, 0xfbf8f0);
    if (lv >= 2) px.part(INK, (p) => p.slab(w / 2 - 8, 20, 16, 8, 2, GOLD)); if (lv >= 3) for (const x of [64, w - 72]) { px.rect(x, 46, 7, 2, GOLD_D); px.ellipse(x + 3.5, 42, 3, 4, FLAME, GOLD); }
    // Bục giảng gỗ óc chó.
    prop(art, 20, 104, 30, 44, 136, (p) => { blockWood(p, 24, 118, 22, 22); p.rect(29, 124, 12, 10, lift(WALNUT, 0.16)); p.poly([[22, 118], [46, 118], [44, 113], [24, 113]], lift(WALNUT, 0.3)); p.rect(28, 113, 12, 2, 0xfffdf4); });
    // Bàn đôi chạm trổ, mỗi bàn một đèn đồng.
    for (const [b, big] of [[152, 0], [177, 1]] as const) for (const x of [46, 110, 174]) prop(art, x - 18, b - 26, 70, 42, b - 1, (p) => { p.part(INK, (q) => q.poly([[x - 11, b - 11], [x + 43, b - 11], [x + 46, b - 5], [x - 14, b - 5]], lift(WALNUT, 0.3))); p.part(INK, (q) => q.slab(x - 14, b - 5, 60, 5, 0.8, WALNUT)); for (const e of [x - 12, x + 40]) p.part(INK, (q) => q.rect(e, b, 4, 9, WALNUT_D)); p.rect(x - 13, b - 4, 58, 0.8, GOLD_D); for (const d of [0, 32]) { p.poly([[x + d - 6, b - 6], [x + d - 5, b - 10], [x + d + 5, b - 10], [x + d + 6, b - 6]], 0xfffdf4); p.rect(x + d - 3, b - 9, 6, 0.8, 0x9aa4b4); p.rect(x + d + 8, b - 9, 3, 3, big ? 0x9c2f3a : 0x2f4a74); } if (lv >= 2) lampGreen(p, x + 16, b - 7); });
    seats(art, 'lop', 0x2f4a74); chandelier(s, w / 2);
  },
  phong_nghi: (s) => {
    const { px, lv, art } = s;
    arch(s, 44, 32, 28, 56); fireplace(px, 128, FL); painting(px, 106, 25, 44, 31, 'bien'); shelf(px, 186, 36, 40, 90, 6); rug(px, 120, FL + 14, H - 2, 84, 0x8c3f3a);
    seats(art, 'phong_nghi', 0x6a2f33);
    // Bàn cờ vua giữa hai ghế bành.
    prop(art, 62, 142, 34, 42, 174, (p) => { shadow(p, 78, 180, 11, 3); p.part(INK, (q) => { q.rect(76.5, 164, 3, 14, WALNUT_D); q.ellipse(78, 178, 7, 2, WALNUT); q.poly([[66, 160], [90, 160], [93, 166], [63, 166]], (x, y) => ((Math.floor(x / 3.4) + Math.floor(y / 2)) % 2 ? IVORY : 0x5b3a2c)); }); for (const [x, c] of [[69, 0xfffaee], [73, 0xfffaee], [83, 0x2a1d1d], [87, 0x2a1d1d]] as const) { p.rect(x, 156, 2, 5, c); p.ellipse(x + 1, 155, 1.5, 1.5, c); } });
    prop(art, 148, 136, 66, 46, 173, (p) => { p.part(INK, (q) => { q.slab(150, 146, 62, 20, 6, 0x6a2f33); q.slab(147, 155, 10, 20, 3.6, 0x7d3a3e); q.slab(205, 155, 10, 20, 3.6, 0x7d3a3e); q.slab(156, 161, 50, 8, 2.4, 0x8d474a); q.slab(154, 168, 54, 8, 1.6, 0x5a262b); }); for (const x of [163, 174, 185, 196]) for (const y of [151, 157]) p.dot(x + (y === 157 ? 5 : 0), y, 0x3d171d); });
    if (lv >= 3) palm(px, 26, FL + 26); if (lv >= 4) painting(px, 64, 38, 20, 26, 'hoa'); chandelier(s, 164);
  },
  trung_bay: (s) => {
    const { px, w, lv, art } = s;
    for (const [x, pw, ph, what] of [[40, 40, 34, 'nui'], [92, 26, 36, 'nguoi'], [w / 2 - 30, 60, 42, 'bien'], [w - 118, 26, 36, 'nguoi'], [w - 80, 40, 34, 'hoa']] as const) painting(px, x, 32, pw, ph, what);
    for (const x of [60, w / 2, w - 60]) { px.rect(x - 9, 27, 18, 2, GOLD); px.tintPoly([[x - 9, 29], [x + 9, 29], [x + 24, 72], [x - 24, 72]], FLAME, 0.1); }
    rug(px, w / 2, FL + 14, H - 2, 110, 0x8c2f3a); for (const x of lv >= 2 ? [30, 130, w - 130, w - 30] : [130, w - 130]) bust(px, x, FL + 14);
    // Bộ giáp cổ và tủ kính trưng bày huy chương.
    prop(art, w / 2 - 36, 120, 72, 52, 160, (p) => { shadow(p, w / 2, 168, 34, 4); blockWood(p, w / 2 - 32, 154, 64, 13); p.part(0x6b4a1f, (q) => q.slab(w / 2 - 31, 134, 62, 20, 1, 0xdff0f2)); p.rect(w / 2 - 30, 134, 60, 1, GOLD); for (let i = 0; i < 6; i++) { p.poly([[w / 2 - 25 + i * 10, 140], [w / 2 - 21 + i * 10, 140], [w / 2 - 23 + i * 10, 146]], i % 2 ? 0x2f4a74 : 0x9c2f3a); p.ellipse(w / 2 - 23 + i * 10, 148, 2.4, 2.4, GOLD, GOLD_D); } p.line(w / 2 - 28, 152, w / 2 - 12, 136, 0xffffff, 1); });
    if (lv >= 3) for (const x of [80, w - 80]) { px.part(0x3a4250, (p) => { p.slab(x - 6, FL - 32, 12, 18, 3, 0xb9c5d0); p.ellipse(x, FL - 38, 5, 6, 0xcfd9e1); p.rect(x - 5, FL - 14, 4, 15, 0xa7b4c0); p.rect(x + 1, FL - 14, 4, 15, 0xa7b4c0); }); px.rect(x - 4, FL - 39, 8, 1.4, 0x2c323d); px.poly([[x, FL - 44], [x + 7, FL - 50], [x + 2, FL - 43]], 0xb5363c); }
    chandelier(s, w / 2, 1.4);
  },
  thien_van: (s) => {
    const { px, w, lv, art } = s, cx = w / 2;
    // Vòm mở ra trời sao, chòm sao nối chỉ vàng.
    px.ellipse(cx, 72, 118, 50, 0x18204a); px.ring(cx, 72, 118, 50, 2.4, GOLD_D); px.rect(IN, FL - 34, w - IN * 2, 34, THEMES.thien_van.panel); px.rect(IN, FL - 36, w - IN * 2, 2, GOLD_D);
    for (let i = 0; i < 70; i++) { const a = i * 2.4, r = Math.sqrt((i + 0.5) / 70); const x = cx + Math.cos(a) * r * 112, y = 70 + Math.sin(a) * r * 44; if (y < FL - 38) px.dot(x, y, i % 5 ? 0xcfd8f5 : 0xfff3bf); }
    for (const pts of [[[70, 44], [86, 36], [104, 48], [122, 42], [132, 56]], [[214, 40], [232, 52], [226, 70], [248, 76]], [[150, 30], [166, 40], [184, 34]]] as readonly Pt[][]) { px.path(pts, 0xa78a4c, 0.8); for (const [x, y] of pts) px.ellipse(x, y, 1.6, 1.6, 0xfff3bf); }
    px.ellipse(cx + 76, 38, 9, 9, 0xf7eecb); px.ellipse(cx + 73, 36, 2.4, 2, 0xdccf9f);
    // Kính thiên văn đồng trên chân gỗ.
    prop(art, 116, 88, 100, 96, 182, (p) => { shadow(p, 166, 180, 26, 4); p.part(INK, (q) => { q.line(166, 146, 150, 180, WALNUT, 4); q.line(166, 146, 182, 180, WALNUT, 4); q.line(166, 146, 166, 180, WALNUT_D, 4); q.ellipse(166, 145, 6, 6, GOLD_D); }); p.part(INK, (q) => { q.poly([[132, 158], [138, 164], [202, 112], [194, 101]], GOLD); q.poly([[194, 99], [206, 114], [212, 108], [201, 94]], lift(GOLD, 0.3)); q.poly([[126, 162], [132, 168], [138, 163], [132, 157]], GOLD_D); }); p.line(140, 155, 196, 106, lift(GOLD, 0.7), 1.4); });
    for (const x of [44, w - 62]) { px.part(INK, (p) => p.slab(x - 14, FL - 20, 46, 20, 1, WALNUT)); px.rect(x - 10, FL - 24, 16, 4, 0xfffdf4); px.rect(x + 12, FL - 26, 12, 6, 0x9c2f3a); }
    if (lv >= 2) { px.ring(44, FL - 42, 14, 14, 1.4, GOLD); px.ring(44, FL - 42, 14, 5, 1.2, GOLD_D); px.ellipse(44, FL - 42, 4, 4, FLAME, GOLD_D); px.rect(43, FL - 28, 2, 8, GOLD_D); } if (lv >= 4) bust(px, w - 30, FL + 24);
  },
};
export const salonKey = (id: SalonId, level: number): string => `hoc_vien/${id}_${level}`;
export function paintSalon(id: SalonId, width: number, level: number): RoomArt {
  const base = finePx(width, H), night = finePx(width, H), art: RoomArt = { at: (x, y) => [x, y], base, props: [], fixtures: [], glass: night }, s: Shell = { px: base, night, w: width, lv: Math.max(1, Math.min(5, level)), t: THEMES[id], art };
  shell(s); SALONS[id](s); crisp(base, { blend: 26, outline: false });
  return art;
}
