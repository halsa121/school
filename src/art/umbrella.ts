import { SKIN } from './materials';
import { INK } from './ramps';
import { crisp } from './crisp';
import { finePx, mixHex, type Hex, type Pt, type Px } from './px';
import type { Appearance } from '../types';

/** Bàn tay nắm cán ô, tính từ chân nhân vật nhìn sang phải. */
export const UMBRELLA_HAND = { x: 11, y: -31 } as const;
/** Điểm tay cầm trên hình ô. */
export const UMBRELLA_GRIP = { x: 28, y: 38 } as const;
/** `nghieng`: chúc về phía trước cho đỡ gió; `lat`: bị gió lật ngược. */
export type UmbrellaState = 'thang' | 'nghieng' | 'lat';

const W = 56, H = 50, RIB = 0x4c4650, WOOD = 0x8a5a3c;
/** Màu tán, màu viền dưới. Ô trong suốt để riêng cuối danh sách. */
export const UMBRELLAS: readonly (readonly [Hex, Hex])[] = [[0xd9594c, 0xf6e6d8], [0x4477ad, 0xdfe9f2], [0x5b9356, 0xeef0d2], [0xe3b04b, 0xfff2cf], [0x9a7bb8, 0xeee3f4], [0xe58fa8, 0xfff0f3], [0x3b4258, 0x8f9ab4]];
/** Ô xanh đen viền vàng của Học viện, ngoài danh sách chung. */
export const CLUB_UMBRELLA = 99;
const dyeOf = (kind: number): readonly [Hex, Hex] => (kind === CLUB_UMBRELLA ? [0x2b3556, 0xe3bd5c] : UMBRELLAS[kind] ?? [0xd9594c, 0xffffff]);
const RX = 19, DOME = 14;
/** Tâm vành ô so với tay cầm, và độ nghiêng của cán. */
const LEAN: Record<UmbrellaState, { dx: number; dy: number; tilt: number }> = { thang: { dx: -5, dy: -17, tilt: -0.14 }, nghieng: { dx: -3, dy: -17, tilt: 0.16 }, lat: { dx: -3, dy: -20, tilt: -0.08 } };

/** Đổi điểm trên ô (gốc ở tâm vành) sang điểm trên hình, có nghiêng theo cán. */
const placer = (state: UmbrellaState) => {
  const { dx, dy, tilt } = LEAN[state], c = Math.cos(tilt), s = Math.sin(tilt), cx = UMBRELLA_GRIP.x + dx, cy = UMBRELLA_GRIP.y + dy;
  return (x: number, y: number): Pt => [cx + x * c - y * s, cy + x * s + y * c];
};
const curve = (from: number, to: number, at: (a: number) => Pt, n = 18): Pt[] => Array.from({ length: n + 1 }, (_, i) => at(from + ((to - from) * i) / n));

/** Phần nằm sau người: mặt trong tán ô và nan. */
export function paintUmbrellaBack(kind: number, state: UmbrellaState): Px {
  const px = finePx(W, H), [color] = dyeOf(kind), at = placer(state), inner = mixHex(color, 0x2f2438, 0.5);
  if (state !== 'lat') {
    px.poly(curve(0, Math.PI * 2, (a) => at(Math.cos(a) * RX, Math.sin(a) * 4), 28), (x) => mixHex(inner, 0x1f1828, Math.abs(x - UMBRELLA_GRIP.x) / 60), INK);
    for (const x of [-13, -5, 5, 13]) px.path([at(0, -5), at(x, 2.6)], mixHex(inner, 0xffffff, 0.22));
  }
  return crisp(px);
}

/** Phần nằm trước người: cán ô rồi tán ô phủ qua đỉnh đầu. */
export function paintUmbrellaFront(kind: number, state: UmbrellaState): Px {
  const px = finePx(W, H), [color, trim] = dyeOf(kind), at = placer(state), { x: gx, y: gy } = UMBRELLA_GRIP;
  const [topX, topY] = at(0, state === 'lat' ? 8 : -4);
  // Cán thép, tay cầm gỗ uốn cong.
  // Tay cầm chạy tiếp đúng hướng thân ô rồi mới uốn móc, nên cả cán là một đường liền.
  const slope = (gx - topX) / (gy - topY), hook: Pt[] = [[gx - slope * 4, gy - 4], [gx + slope * 5, gy + 5], [gx + slope * 5 + 1, gy + 6.8], [gx + slope * 5 + 3, gy + 6.8], [gx + slope * 5 + 4, gy + 5]];
  px.line(topX, topY, gx, gy - 2, INK, 2); px.line(topX + 0.5, topY, gx + 0.5, gy - 2, 0xc9ced6);
  px.path(hook, INK, 3); px.path(hook, WOOD, 1.6);
  const shade = (x: number, y: number): Hex => {
    const light = (gx + 8 - x) / 40 + (gy - 24 - y) / 30;
    return light > 0.35 ? mixHex(color, 0xffffff, 0.26) : light > -0.05 ? color : mixHex(color, 0x3b2350, 0.2);
  };
  if (state === 'lat') {
    // Gió lật ngược: tán ô thành cái phễu, nan chĩa lên trời.
    const cup = [at(0, 8), at(-9, 3), at(-19, -9), at(-14, -7), at(-10, -11), at(-4, -7), at(1, -11), at(6, -7), at(11, -11), at(14, -7), at(19, -10), at(9, 3)];
    px.poly(cup, (x, y) => mixHex(shade(x, y), 0x2f2438, 0.12), INK);
    for (const x of [-19, -10, 1, 11, 19]) px.path([at(0, 8), at(x * 0.6, 0), at(x, -10)], RIB);
    return crisp(px);
  }
  const roof = (a: number): Pt => at(Math.cos(a) * RX, Math.sin(a) * DOME);
  // Mép dưới lượn sóng giữa các nan.
  const ribs = [-RX, -12.5, -4.4, 4.4, 12.5, RX], hem: Pt[] = [];
  for (let i = ribs.length - 1; i > 0; i--) { const a = ribs[i] as number, b = ribs[i - 1] as number, drop = (v: number) => 3.4 * (1 - (v / RX) ** 2); hem.push(at(a, drop(a)), at((a + b) / 2, drop((a + b) / 2) - 1.8)); }
  px.poly([...curve(Math.PI, Math.PI * 2, roof, 22), ...hem, at(-RX, 0)], shade, INK);
  // Đường may giữa các múi, viền sáng ở mép và chóp ô.
  for (const x of ribs.slice(1, -1)) px.path(Array.from({ length: 9 }, (_, i) => { const t = i / 8, a = t * Math.PI * 0.5; return at(x * Math.sin(a), -DOME * Math.cos(a) + 3.4 * (1 - (x / RX) ** 2) * t); }), mixHex(color, 0x3b2350, 0.36));
  for (let i = 1; i < hem.length; i++) { const [ax, ay] = hem[i - 1] as Pt, [bx, by] = hem[i] as Pt; px.line(ax, ay - 1.4, bx, by - 1.4, trim); }
  px.path([at(-11, -9), at(-6, -11.6)], mixHex(color, 0xffffff, 0.6), 1.4);
  px.path([at(0, -DOME), at(0, -DOME - 4)], INK, 2);
  return crisp(px);
}

/** Mấy ngón tay ôm quanh cán, vẽ đè lên cùng. */
export function paintUmbrellaFist(skin: Appearance['skin']): Px {
  const px = finePx(7, 7), { base, line, shade } = SKIN[skin];
  px.box(1, 1, 5, 5, (_, y) => (y > 3.5 ? shade : base), line);
  return crisp(px);
}
