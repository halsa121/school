import { crisp } from '../crisp';
import { shadow } from '../furniture';
import { finePx, mixHex, type Hex, type Pt, type Px } from '../px';

/**
 * Xe riêng đưa đón ở Học viện, nhìn ngang, đầu xe quay sang phải. Dáng xe tự vẽ, không theo hãng nào.
 * Bánh chạm đất ở `CAR_BASE`, tâm xe ở `CAR_X`.
 */
export type CarKind = 'sedan' | 'limousine' | 'suv' | 'mui_tran' | 'co_dien' | 'chuyen_co';
export const CAR_KINDS: readonly { id: CarKind; name: string }[] = [
  { id: 'sedan', name: 'Xe mui kín hạng sang' }, { id: 'limousine', name: 'Xe thân dài' }, { id: 'suv', name: 'Xe gầm cao' }, { id: 'mui_tran', name: 'Xe thể thao mui trần' }, { id: 'co_dien', name: 'Xe cổ' }, { id: 'chuyen_co', name: 'Xe khoang rộng' },
];
export const CAR_W = 196, CAR_H = 78, CAR_X = 98, CAR_BASE = 70;
export const CAR_COLORS: Readonly<Record<CarKind, readonly Hex[]>> = {
  sedan: [0x23252e, 0x31456b, 0x7d8794, 0x5a2633], limousine: [0x1f2028, 0xeeeae0], suv: [0x24262c, 0x2f4a3e, 0xe8e6df], mui_tran: [0xb5262b, 0xe2b03a, 0x2c5fa0], co_dien: [0x5c1f2b, 0x24433a, 0xd9ccb0], chuyen_co: [0x25262e, 0xe9e5dc],
};
interface Plan { /** Nửa chiều dài xe. */ half: number; wheels: readonly [number, number]; r: number; sill: number; /** Đường bao thân dưới và khoang kính, tính từ tâm xe và mặt đất. */ body: readonly Pt[]; cabin: readonly Pt[]; glass: readonly (readonly Pt[])[]; doors: readonly number[] }
const PLANS: Readonly<Record<CarKind, Plan>> = {
  sedan: {
    half: 70, wheels: [-44, 45], r: 10, sill: 8,
    body: [[-70, -14], [-69, -24], [-60, -29], [-40, -31], [28, -31], [56, -28], [67, -23], [70, -14], [67, -8], [-67, -8]], cabin: [[-46, -30], [-32, -43], [-20, -46], [8, -46], [18, -43], [34, -30]],
    glass: [[[-38, -31], [-28, -41], [-18, -43.5], [-9, -43.5], [-9, -31]], [[-6, -31], [-6, -43.5], [7, -43.5], [15, -41], [26, -31]]], doors: [-7.5, 24, -35],
  },
  limousine: {
    half: 92, wheels: [-66, 67], r: 10, sill: 8,
    body: [[-92, -14], [-91, -25], [-82, -30], [-62, -32], [50, -32], [78, -29], [89, -23], [92, -14], [89, -8], [-89, -8]], cabin: [[-68, -31], [-55, -45], [-44, -48], [30, -48], [40, -45], [56, -31]],
    glass: [[[-60, -32], [-51, -43], [-42, -45.5], [-34, -45.5], [-34, -32]], [[-31, -32], [-31, -45.5], [-8, -45.5], [-8, -32]], [[-5, -32], [-5, -45.5], [15, -45.5], [15, -32]], [[18, -32], [18, -45.5], [29, -45.5], [37, -43], [48, -32]]], doors: [-32.5, 16.5, 46, -57],
  },
  suv: {
    half: 68, wheels: [-42, 43], r: 12, sill: 11,
    body: [[-68, -16], [-67, -33], [-60, -37], [30, -37], [56, -34], [66, -29], [68, -16], [65, -11], [-65, -11]], cabin: [[-62, -36], [-56, -52], [-46, -55], [8, -55], [18, -52], [34, -36]],
    glass: [[[-55, -37], [-51, -49], [-44, -51.5], [-32, -51.5], [-32, -37]], [[-29, -37], [-29, -51.5], [-9, -51.5], [-9, -37]], [[-6, -37], [-6, -51.5], [7, -51.5], [15, -49], [26, -37]]], doors: [-30.5, -7.5, 24],
  },
  mui_tran: {
    half: 66, wheels: [-42, 42], r: 10.5, sill: 7,
    body: [[-66, -14], [-66, -23], [-58, -27], [-34, -28], [-26, -25], [6, -25], [14, -27], [44, -24], [62, -17], [66, -12], [62, -7], [-62, -7]], cabin: [], glass: [], doors: [10, -24],
  },
  co_dien: {
    half: 66, wheels: [-40, 42], r: 11.5, sill: 9,
    body: [[-62, -14], [-60, -27], [-50, -32], [14, -32], [50, -31], [54, -28], [54, -12], [-56, -11]], cabin: [[-52, -31], [-48, -47], [-40, -51], [6, -51], [12, -49], [16, -31]],
    glass: [[[-45, -32], [-43, -44], [-38, -46.5], [-26, -46.5], [-26, -32]], [[-22, -32], [-22, -46.5], [-6, -46.5], [-6, -32]], [[-3, -32], [-3, -46.5], [5, -46.5], [9, -32]]], doors: [-24, -4.5, 12],
  },
  chuyen_co: {
    half: 74, wheels: [-48, 49], r: 10.5, sill: 9,
    body: [[-74, -14], [-74, -34], [-70, -39], [34, -39], [60, -33], [71, -24], [74, -14], [70, -9], [-70, -9]], cabin: [[-72, -38], [-69, -56], [-62, -59], [10, -59], [24, -55], [46, -38]],
    glass: [[[-66, -39], [-64, -53], [-58, -55.5], [-40, -55.5], [-40, -39]], [[-37, -39], [-37, -55.5], [-10, -55.5], [-10, -39]], [[-7, -39], [-7, -55.5], [9, -55.5], [21, -52], [36, -39]]], doors: [-38.5, -8.5, 33],
  },
};
export const carHalf = (kind: CarKind): number => PLANS[kind].half;
/** Cửa sau của từng kiểu xe, chỗ em học sinh bước xuống. */
export const carDoor = (kind: CarKind): number => ({ sedan: -22, limousine: -20, suv: -20, mui_tran: -6, co_dien: -14, chuyen_co: -24 })[kind];

const CHROME: Hex = 0xdfe5ea, BRASS: Hex = 0xe0b75c, TYRE: Hex = 0x25232b;
function wheel(px: Px, x: number, y: number, r: number, kind: CarKind, frame: number): void {
  px.ellipse(x, y, r, r, TYRE, 0x15131a);
  if (kind === 'co_dien') px.ring(x, y, r - 1.4, r - 1.4, 1.4, 0xf1ece0);
  px.ellipse(x, y, r - 3.4, r - 3.4, kind === 'co_dien' ? 0x7b6a58 : 0x6a7380);
  const spokes = kind === 'co_dien' ? 8 : 5;
  for (let i = 0; i < spokes; i++) { const a = ((i + frame / 4) / spokes) * Math.PI * 2; px.line(x, y, x + Math.cos(a) * (r - 4), y + Math.sin(a) * (r - 4), kind === 'co_dien' ? 0xe6d9b8 : CHROME, 1.4); }
  px.ellipse(x, y, 1.8, 1.8, kind === 'co_dien' ? BRASS : 0xf6f8fa);
}
/** `frame` 0–3 là góc quay bánh; `open`: cửa sau đang mở. */
export function paintCar(kind: CarKind, color: Hex, frame: number, open = false): Px {
  const px = finePx(CAR_W, CAR_H), p = PLANS[kind], X = CAR_X, B = CAR_BASE, at = (pts: readonly Pt[]): Pt[] => pts.map(([x, y]) => [X + x, B + y] as const), pale = ((color >> 16) + ((color >> 8) & 255) + (color & 255)) / 3 > 170;
  const line = mixHex(color, 0x17131c, pale ? 0.62 : 0.72), roof = kind === 'co_dien' ? 0x2b2226 : kind === 'chuyen_co' && pale ? 0x2a2b33 : color, top = Math.min(...p.body.map(([, y]) => y)), lift = (t: number): Hex => mixHex(color, 0xfffaf0, t), sink = (t: number): Hex => mixHex(color, 0x191423, t);
  shadow(px, X, B, p.half + 2, 4, 0.3);
  if (kind === 'mui_tran') {
    // Ghế da kem, kính chắn gió thấp, khung mạ sáng.
    px.part(0x6b4a34, (q) => { q.slab(X - 24, B - 36, 8, 14, 3, 0xe9d8ba); q.slab(X - 5, B - 36, 8, 14, 3, 0xdfcba8); });
    px.poly(at([[8, -26], [20, -39], [22, -39], [17, -26]]), 0xbfdbe6); px.path(at([[7, -26], [19, -39.5]]), CHROME, 1.2); px.path(at([[10, -29], [5, -33]]), 0x2a2730, 1.6);
  }
  if (p.cabin.length > 0) {
    px.part(mixHex(roof, 0x17131c, 0.7), (q) => q.poly(at(p.cabin), (_x, y) => (y < B + top - 13 ? mixHex(roof, 0xfffaf0, pale ? 0.5 : 0.24) : roof)));
    for (const pane of p.glass) {
      const pts = at(pane), left = Math.min(...pts.map(([x]) => x));
      // Kính sẫm hắt một vệt trời chéo.
      px.poly(pts, (x, y) => ((x - left + (y - B) * 0.8 + 60) % 26 < 5 ? 0x8fb4c6 : y < B + top - 8 ? 0x55707f : 0x3c5160)); px.path(pts, kind === 'suv' ? 0x15151b : CHROME, 0.9, true);
    }
  }
  px.part(line, (q) => q.poly(at(p.body), (_x, y) => { const v = y - B; return v < top + 2 ? lift(pale ? 0.7 : 0.34) : v < top + 6 ? lift(pale ? 0.35 : 0.14) : v > -12 ? sink(0.34) : v > -17 ? sink(0.16) : color; }));
  // Đường gân mạ, nẹp sườn, khe cửa, tay nắm.
  const deck = B + top;
  px.rect(X - p.half + 8, deck + 7, p.half * 2 - 18, 1, lift(pale ? 0.9 : 0.5)); px.rect(X - p.half + 12, B - p.sill, p.half * 2 - 24, 1, kind === 'suv' ? 0x3a3b44 : CHROME);
  for (const d of p.doors) px.line(X + d, deck + 2, X + d, B - p.sill - 1, line);
  for (const d of p.doors.slice(0, 2)) px.rect(X + d + 3, deck + 10, 5, 1.5, kind === 'co_dien' ? BRASS : CHROME);
  if (kind === 'co_dien') {
    // Chắn bùn cong, bậc lên xuống, đèn tròn, két nước đồng, bánh dự phòng.
    for (const w of p.wheels) px.curve([[X + w - 16, B - 9], [X + w - 11, B - 21], [X + w, B - 25], [X + w + 11, B - 21], [X + w + 16, B - 9]], mixHex(color, 0x17131c, 0.45), 3.4);
    px.slab(X - 24, B - 9, 50, 3, 1, 0x3a2f33); px.part(0x6a4a1c, (q) => { q.slab(X + 52, B - 33, 6, 20, 1.6, BRASS); q.slab(X + 53, B - 36, 4, 3, 1, 0xf3dc98); }); px.part(0x6a4a1c, (q) => q.ellipse(X + 58, B - 24, 4, 4.4, 0xfff6cf)); px.ellipse(X - 62, B - 22, 5, 9, TYRE, 0x15131a);
  } else {
    // Cụm đèn, lưới tản nhiệt, cản.
    const nose = X + p.half, tail = X - p.half, yy = kind === 'suv' ? B - 28 : kind === 'chuyen_co' ? B - 24 : kind === 'mui_tran' ? B - 16 : B - 22;
    px.part(0x40444e, (q) => q.slab(nose - (kind === 'mui_tran' ? 13 : 10), yy - 1, 8, 4, 1.6, 0xfdf6d8)); px.rect(nose - 4, yy + 5, 3, 6, kind === 'mui_tran' ? 0x26242c : CHROME); px.rect(nose - 3, yy + 6, 1, 4, 0x4a4e58);
    px.slab(tail + 1, yy - 1, 5, 4.5, 1.4, 0xd8393a, 0x4e1a22); px.rect(tail + 2, B - p.sill - 4, 6, 1.5, CHROME);
    px.rect(tail + 5, B - p.sill - 1, 6, 2, 0x8d95a0);
  }
  if (kind === 'sedan' || kind === 'limousine') { px.path([[X + p.half - 8, deck + 5], [X + p.half - 8, deck + 1], [X + p.half - 11, deck + 2]], CHROME, 1); px.rect(X + p.half - 9, deck + 5, 3, 1, CHROME); }
  if (kind === 'limousine') for (const s of [-1, 1]) { const fx = X + (s < 0 ? -p.half + 14 : p.half - 20); px.rect(fx, deck - 8, 1, 9, CHROME); px.poly([[fx + 1, deck - 8], [fx + 8, deck - 6.5], [fx + 1, deck - 4]], BRASS); }
  if (kind === 'suv') { px.rect(X - 50, B - 57, 54, 1.6, CHROME); for (const r of [-46, -24, -2]) px.rect(X + r, B - 56, 2, 2, 0x6b7380); }
  // Gương chiếu hậu.
  if (kind !== 'mui_tran') px.part(line, (q) => q.slab(X + (p.cabin.at(-1)?.[0] ?? 20) - 9, deck - 4, 6, 4, 1.4, roof));
  for (const w of p.wheels) { px.ellipse(X + w, B - p.r, p.r + 1.6, p.r + 1.6, 0x17141b); wheel(px, X + w, B - p.r, p.r, kind, frame); }
  px.rect(0, B + 0.5, CAR_W, 0, 0);
  if (open) {
    const d = carDoor(kind), w = 14;
    px.poly([[X + d - w / 2, deck + 1], [X + d + w / 2, deck + 1], [X + d + w / 2, B - p.sill - 1], [X + d - w / 2, B - p.sill - 1]], 0x2a2026); px.rect(X + d - w / 2 + 1, B - p.sill - 9, w - 2, 5, 0xdcc49c); px.rect(X + d - w / 2 + 1, deck + 3, 4, 14, 0xcdb288);
    px.part(line, (q) => q.poly([[X + d - w / 2 - 1, deck + 1], [X + d - w / 2 - 10, deck + 4], [X + d - w / 2 - 10, B - p.sill + 3], [X + d - w / 2 - 1, B - p.sill - 1]], sink(0.12)));
  }
  return crisp(px, { blend: 34 });
}
/** Chỗ đèn pha và đèn hậu để rọi lúc trời tối, tính từ tâm xe và mặt đất. */
export const carLamps = (kind: CarKind): { front: Pt; back: Pt } => { const y = kind === 'suv' ? -27 : kind === 'chuyen_co' ? -23 : kind === 'mui_tran' ? -15 : -22; return { front: [PLANS[kind].half - 6, y], back: [-PLANS[kind].half + 3, y] }; };
