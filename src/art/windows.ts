import { INSET } from '../engine/worldLayout';
import { INK_SOFT, R } from './ramps';
import { finePx, mixHex, type Hex, type Px, type Ramp } from './px';
import { outdoors } from './shell';

/**
 * Ô thoáng: dải kính thấp sát trần ở tường sau, phòng nào cũng có và cùng một độ cao.
 * Hai vách bên giáp phòng khác nên để trơn; mặt trước nhà mở toang nên người trong cảnh ra vào thẳng từ hành lang.
 */
export interface Pane { x: number; y: number; w: number; h: number }
const TOP = 15, HIGH = 14, WIDE = 27, STEP = 31;

/** Mặt tường sau khi vừa hoàn thiện, chưa bày gì: ô thoáng chỉ hiện ở chỗ tường còn trống, đồ đạc đứng trước vẫn che được. */
const bare = new WeakMap<Px, Uint32Array>();
export const bareWall = (px: Px): void => { bare.set(px, px.data.slice()); };

/** Hai cụm ô đối xứng, chừa khoảng giữa cho biển phòng. */
function places(w: number): Pane[] {
  const each = w > 300 ? 3 : 2, left = Array.from({ length: each }, (_, i) => INSET + 9 + i * STEP);
  return [...left, ...left.map((x) => w - x - WIDE).reverse()].map((x) => ({ x, y: TOP, w: WIDE, h: HIGH }));
}
/** Màu trời đêm nhìn qua kính: mây và vệt sáng còn thấy mờ mờ. */
const NIGHT = 0x26325e;
/**
 * Lắp ô thoáng vào những chỗ không bị tủ, bảng, máy lạnh choán mất; trả về các ô nhìn thấy được.
 * `glass` là lớp kính ban đêm, chỉ gồm mặt kính còn nhìn thấy, để cảnh phủ dần lên khi trời tối.
 */
export function fitWindows(px: Px, w: number, level: number, covers: readonly { sprite: Px; x: number; y: number; when?: string }[]): { panes: Pane[]; glass: Px } {
  const wall = bare.get(px), k = px.k, glass = finePx(w, TOP + HIGH + 2);
  if (!wall) return { panes: [], glass };
  bare.delete(px);
  const free = (i: number, j: number): boolean => { const n = (px.oy * k + j) * px.pw + px.ox * k + i; return px.data[n] === wall[n]; };
  const frame: Ramp = level <= 2 ? R.wood : level <= 7 ? R.steelBlue : R.white, art = finePx(WIDE + 4, HIGH + 5), out: Pane[] = [];
  for (const pane of places(w)) {
    let open = 0, all = 0;
    for (let y = 0; y < pane.h; y++) for (let x = 0; x < pane.w; x++) {
      all++;
      if (free((pane.x + x) * k, (pane.y + y) * k) && !covers.some((c) => !c.when && c.sprite.alphaAt(pane.x + x - c.x, pane.y + y - c.y))) open++;
    }
    if (open < all * 0.82) continue;
    const hidden = (x: number, y: number): boolean => covers.some((c) => !c.when && c.sprite.alphaAt(Math.floor(x - c.x), Math.floor(y - c.y)) > 0);
    out.push(pane);
    const night: [number, number, number][] = [];
    art.data.fill(0); art.clearBounds();
    art.part(INK_SOFT, (p) => p.slab(2, 1, pane.w, pane.h, 1.4, (i, j) => {
      const x = i - 2, y = j - 1, edge = Math.min(x, y, pane.w - x, pane.h - y), bar = Math.abs(x - pane.w / 2);
      if (edge < 1.8) return (y < 1.8 ? frame[0] : frame[1]) as Hex;
      if (bar < 0.9) return frame[1] as Hex;
      const c = outdoors(pane.x + x, y * 2, w, pane.h * 2, 'sky');
      return (x * 1.6 + y) % 17 < 2.4 ? mixHex(c, 0xffffff, 0.5) : c;
    }, undefined, 1, true));
    art.part(INK_SOFT, (p) => p.slab(1, pane.h + 1, pane.w + 2, 2, 0.8, frame[0] as Hex));
    for (let j = 0; j < art.ph; j++) for (let i = 0; i < art.pw; i++) {
      const c = art.data[j * art.pw + i] as number, x = (pane.x - 2) * k + i, y = (pane.y - 1) * k + j;
      if (!(c >>> 24) || !free(x, y)) continue;
      const u = x / k - pane.x, v = y / k - pane.y, inside = Math.min(u, v, pane.w - u, pane.h - v) >= 1.8 && Math.abs(u - pane.w / 2) >= 0.9;
      if (inside && !hidden(x / k, y / k)) night.push([x, y, c]);
      px.data[y * px.pw + x] = c;
    }
    for (const [x, y, c] of night) glass.speck(x / k, y / k, mixHex(((c & 255) << 16) | (c & 0xff00) | ((c >> 16) & 255), NIGHT, 0.84));
  }
  return { panes: out, glass };
}
