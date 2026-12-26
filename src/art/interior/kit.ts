import * as F from '../furniture';
import { CREAM, PAL } from '../palette';
import { mixHex, roundCorners, type Fill, type Hex, type Pt, type Px, type Ramp } from '../px';
import { INK, INK_SOFT, R } from '../ramps';
import { prop, type RoomArt } from '../rooms';

/**
 * Đồ nội thất cho 20 phòng chức năng. `x` là mép trái (hoặc tâm, nếu ghi `cx`), `b` là đường chân.
 * Mọi món theo tọa độ thật của phòng; món nào cũng là một khối liền có một nét viền ngoài.
 */
export const WALL_FOOT = F.FLOOR_LINE + 2;
const up = (c: Hex, t = 0.3): Hex => mixHex(c, 0xfffaf0, t);
export const lid = (c: Hex, y: number, d = 1.4): Fill => (_, j) => (j < y + d ? up(c, 0.38) : c);
/** Khối phẳng bo góc có viền, mép trên bắt sáng. */
export const chip = (px: Px, x: number, y: number, w: number, h: number, c: Hex, r = 1.6, line: Hex = INK_SOFT): void => px.part(line, (p) => p.slab(x, y, w, h, r, lid(c, y), undefined, 1, true));
export const bar = (px: Px, x: number, y: number, w: number, h: number, c: Hex): void => px.slab(x, y, w, h, Math.min(w, h) / 2, c);

/** Biển có chữ thật: vẽ tấm biển, chữ do cảnh viết bằng VT323 cho sắc. */
export function sign(px: Px, art: RoomArt, cx: number, y: number, w: number, h: number, text: string, board: Hex = 0xfffaf0, ink: Hex = 0x5a3a30, rim: Hex = R.wood[2]): void {
  px.part(mixHex(rim, INK, 0.35), (p) => p.slab(cx - w / 2, y, w, h, 2, lid(rim, y), undefined, 1, true));
  px.slab(cx - w / 2 + 1.5, y + 1.5, w - 3, h - 3, 1.2, board);
  (art.texts ??= []).push({ text, cx, y: y + 1, w: w - 5, h: h - 2, color: `#${ink.toString(16).padStart(6, '0')}` });
}

// --- Giấy tờ, đồ để bàn -----------------------------------------------------

export function pile(px: Px, x: number, b: number, n: number, colors: readonly Hex[] = [0xfbfaf4], w = 14): void {
  for (let i = 0; i < n; i++) { const c = colors[i % colors.length] as Hex, X = x + (i % 2), y = b - 4 - i * 3; px.part(INK_SOFT, (p) => p.slab(X, y + 0.5, w, 3.2, 1.2, (_, j) => (j < y + 1.4 ? up(c, 0.5) : c), undefined, 1, true)); }
}
export function openBook(px: Px, x: number, b: number, c: Hex = 0xfffdf4): void {
  px.part(INK_SOFT, (p) => { p.poly([[x, b - 1], [x + 7, b], [x + 14, b - 1], [x + 13, b - 6], [x + 7, b - 5], [x + 1, b - 6]], c); }); for (const dx of [2.5, 9]) for (const dy of [2, 3.6]) px.rect(x + dx, b - 1.5 - dy, 3.5, 0.5, 0xa9b4c4);
}
/** Phích nước Rạng Đông vỏ đỏ. */
export function thermos(px: Px, cx: number, b: number): void {
  px.part(INK, (p) => { p.slab(cx - 3.5, b - 15, 7, 14, 2, (i, j) => (j > b - 7 && j < b - 5 ? 0xffe9a8 : i < cx - 1.5 ? 0xf07a5c : 0xd43b34)); p.slab(cx - 2.5, b - 19, 5, 4.5, 1.4, 0xf2efe6); });
  px.curve([[cx + 3.5, b - 13], [cx + 6, b - 9], [cx + 3.5, b - 5]], 0x7e4038, 1);
}
export function tea(px: Px, cx: number, b: number, pot: Hex = 0xf6f1e4, cups = 2): void {
  px.part(INK_SOFT, (p) => { p.ellipse(cx, b - 4.5, 4.4, 3.6, (i) => (i < cx - 1 ? up(pot, 0.5) : pot)); p.slab(cx - 1, b - 9.5, 2, 2, 1, pot); p.curve([[cx + 4, b - 4], [cx + 7, b - 7]], pot, 1.4); });
  for (let i = 0; i < cups; i++) chip(px, cx - 11 + i * 20 - (i > 1 ? 14 : 0), b - 3.8 + (i > 1 ? 2 : 0), 4, 3.4, 0xffffff, 1.2);
}
export function vase(px: Px, cx: number, b: number, bloom: Hex = 0xf2759a): void {
  for (const [dx, dy, c] of [[-4, -15, bloom], [0, -18, 0xfbd266], [4.5, -14.5, up(bloom, 0.45)]] as const) { px.curve([[cx, b - 7], [cx + dx * 0.5, b - 11], [cx + dx, b + dy]], R.leaf[2], 1); px.ellipse(cx + dx, b + dy, 2.6, 2.4, c, mixHex(c, INK, 0.45)); px.speck(cx + dx, b + dy, 0xfff6d6); }
  px.part(INK_SOFT, (p) => p.poly(roundCorners([[cx - 3, b - 8.5], [cx + 3.5, b - 8.5], [cx + 2.6, b - 0.5], [cx - 2, b - 0.5]], 1), (i) => (i < cx - 0.6 ? 0xd3edf6 : 0x9ccbee)));
}
export function deskLamp(px: Px, x: number, b: number, dir: 1 | -1 = 1, c: Ramp = R.navy): void {
  px.tintEllipse(x + dir * 7, b - 4, 9, 5, 0xfff2b8, 0.35);
  px.part(INK, (p) => { p.slab(x - 4, b - 2, 8, 2, 1, c[1] as Hex); p.curve([[x, b - 2], [x - dir * 2.5, b - 10], [x + dir * 3, b - 16]], c[0] as Hex, 1.3); p.poly([[x + dir * 1, b - 18], [x + dir * 6, b - 18], [x + dir * 10, b - 12], [x + dir * 1, b - 12.5]], c[1] as Hex); });
  px.rect(Math.min(x + dir * 2, x + dir * 9), b - 12, 7, 1, 0xfff3b0);
}
/** Lọ, chai, hộp đựng nhỏ xếp thành hàng. */
export function jars(px: Px, x: number, b: number, colors: readonly Hex[], step = 6, h = 7): void {
  colors.forEach((c, i) => { const X = x + i * step, k = h + (i % 3) - 1; px.part(INK_SOFT, (p) => { p.slab(X, b - k, 4.6, k - 0.4, 1.4, (a, j) => (j < b - k * 0.62 ? 0xe6f4f7 : a < X + 1.4 ? up(c, 0.45) : c), undefined, 1, true); }); px.rect(X + 1, b - k - 1, 2.6, 1.2, 0xf6f1e4); });
}

// --- Máy tính, màn hình -----------------------------------------------------

const GLOW = [0xc4f0f8, 0x8fd4ec, 0x5fb0d6] as const;
export function screen(px: Px, x: number, y: number, w: number, h: number, on = true, rim: Hex = R.plastic[1], what: 'chu' | 'bieu_do' | 'lich' | 'anh' = 'chu'): void {
  px.part(INK, (p) => p.slab(x, y, w, h, 2, lid(rim, y), undefined, 1, true));
  const [X, Y, W, H] = [x + 1.5, y + 1.5, w - 3, h - 3];
  px.slab(X, Y, W, H, 1, (i, j) => (on ? F.wash(GLOW, (i - X + (j - Y)) / (W + H), i, j) : (i - X + j - Y) % 17 < 3 ? 0x59636e : 0x414a54), undefined, 1, true);
  if (!on || W < 6) return;
  if (what === 'chu') { bar(px, X + 2, Y + 2, W * 0.45, 1.4, 0xffffff); for (let k = 0; 5 + k * 2.6 < H - 1; k++) px.rect(X + 2, Y + 5 + k * 2.6, W * (k % 2 ? 0.5 : 0.72), 0.7, 0xf4fcff); }
  else if (what === 'lich') { px.rect(X, Y, W, 2.4, 0x3d7eb8); for (let r = 0; 4 + r * 3 < H - 2; r++) for (let c = 0; 2 + c * 4.4 < W - 4; c++) px.rect(X + 2 + c * 4.4, Y + 4 + r * 3, 3.2, 2, ([0xffffff, 0xfbd98a, 0xf6b3bd, 0xbfe6b0] as Hex[])[(r * 2 + c) % 4] as Hex); }
  else if (what === 'anh') { px.slab(X, Y + H * 0.55, W, H * 0.45, 0.6, 0x7dbb68); px.ellipse(X + W * 0.72, Y + H * 0.3, H * 0.13, H * 0.13, 0xfbd266); px.poly([[X + 1, Y + H * 0.6], [X + W * 0.34, Y + H * 0.25], [X + W * 0.66, Y + H * 0.6]], 0x5f9a6a); }
  else { const n = Math.max(3, Math.floor(W / 6)); for (let k = 0; k < n; k++) { const hh = (0.25 + ((k * 37) % 50) / 90) * H; px.rect(X + 2 + k * ((W - 4) / n), Y + H - 1.5 - hh, (W - 4) / n - 1.4, hh, ([0xf5907a, 0xfbcf5f, 0xffffff] as Hex[])[k % 3] as Hex); } }
}
export function crt(px: Px, x: number, b: number, on = true): void {
  const c = 0xcfc7b4;
  px.part(INK, (p) => { p.slab(x + 4, b - 3.5, 13, 3, 1, mixHex(c, INK, 0.2)); p.slab(x, b - 21, 21, 18, 2.6, (i, j) => (j < b - 19.4 ? up(c, 0.4) : i > x + 18 ? mixHex(c, INK, 0.2) : c), undefined, 1, true); });
  px.slab(x + 2.5, b - 18.5, 14, 11.5, 2.4, (i, j) => (on ? F.wash([0xa6dfe6, 0x5fa7b8, 0x3f7f92], (i - x + j - b + 18) / 26, i, j) : 0x4b5a60), undefined, 1, true); if (on) { px.rect(x + 5, b - 15.5, 6, 1, 0xf4fcff); px.rect(x + 5, b - 13, 8, 1, 0xe0f4f6); }
  px.slab(x + 14, b - 5.6, 1.4, 1.4, 0.7, 0x55d06a);
}
export function lcd(px: Px, x: number, b: number, w = 24, h = 16, thin = false): void {
  px.part(INK, (p) => { p.slab(x + w / 2 - 1.5, b - 6, 3, 5, 0.8, thin ? R.metal[1] : R.plastic[1]); p.slab(x + w / 2 - 5, b - 2, 10, 1.6, 0.8, thin ? R.metal[0] : R.plastic[0]); });
  screen(px, x, b - h - 4.5, w, h, true, thin ? 0x4a5560 : R.plastic[2]);
}
export function laptop(px: Px, x: number, b: number, w = 17): void {
  px.part(INK, (p) => { p.poly([[x, b], [x + w, b], [x + w + 1.5, b - 3], [x + 1.5, b - 3]], 0xc9d3da); }); screen(px, x + 1.5, b - 14, w, 11, true, 0x9aa7b2);
}
export function keyboard(px: Px, x: number, b: number, w = 18): void { chip(px, x, b - 3.4, w, 3.2, 0xdfe5ea, 1); for (let i = 1; i < w - 2; i += 2) px.rect(x + i, b - 2.2, 1.2, 0.7, 0x9aa7b2); }
/** Màn hình treo tường. */
export const tv = (px: Px, x: number, y: number, w: number, h: number, what: Parameters<typeof screen>[7] = 'bieu_do'): void => { px.tintRect(x + 2, y + 3, w, h, 0x4a3350, 0.14); screen(px, x, y, w, h, true, R.plastic[3], what); };
export function serverRack(px: Px, art: RoomArt, x: number, b: number, h: number, w = 24): void {
  F.block(px, x, b, w, h, 4, R.plastic, 3); px.slab(x + 3, b - h + 3.5, w - 6, h - 8, 1.6, 0x3c4854);
  for (let y = b - h + 6, i = 0; y < b - 8; y += 5, i++) { px.slab(x + 4.5, y, w - 9, 3.2, 0.8, i % 3 ? 0x5c6b78 : 0x4c5a66); px.rect(x + 6, y + 1.2, 1.4, 1, 0x55d06a); if (i % 2 === 0) art.fixtures.push({ kind: 'led', x: x + w - 8, y: y + 1, fixed: true }); }
}
export function printer(px: Px, x: number, b: number, big = false): void {
  if (!big) { px.part(INK, (p) => { p.slab(x + 3, b - 14, 12, 7, 1, 0xffffff); p.slab(x, b - 9.5, 18, 9, 2, lid(0xd5dde0, b - 9.5)); }); px.rect(x + 3, b - 4, 12, 1.4, 0x64747d); px.slab(x + 14, b - 7.6, 1.6, 1.6, 0.8, 0x55d06a); return; }
  F.block(px, x, b, 34, 34, 8, R.white, 0); chip(px, x + 1, b - 46, 32, 8, R.steelBlue[1]); px.slab(x + 23, b - 44, 8, 3.5, 1.4, 0x7fe08e); for (const y of [25, 16]) { px.slab(x + 4, b - y, 26, 6, 1.6, 0xe6ebef, R.metal[1], 0.5); px.slab(x + 13, b - y + 2, 8, 1.4, 0.7, R.metal[2]); }
  px.part(INK_SOFT, (p) => p.poly([[x + 33, b - 31], [x + 43, b - 34], [x + 43, b - 31], [x + 33, b - 27]], 0xffffff));
}

// --- Máy móc, tiện nghi ------------------------------------------------------

/** Quạt đứng: thân vẽ sẵn, cánh quay do cảnh vẽ. */
export function standFan(px: Px, art: RoomArt, cx: number, b: number, h = 46): void {
  F.shadow(px, cx, b, 9, 2.4);
  px.part(INK, (p) => { p.ellipse(cx, b - 1.5, 7, 1.8, 0x5e8093); p.slab(cx - 0.9, b - h + 6, 2, h - 8, 1, 0xbcc6d2); p.slab(cx - 2, b - h * 0.45, 4.2, 4, 1.4, 0x7a9bad); });
  art.fixtures.push({ kind: 'wall_fan', x: cx, y: b - h, fixed: true });
}
export const ceilingFans = (art: RoomArt, ...xs: number[]): void => { for (const x of xs) art.fixtures.push({ kind: 'fan', x, y: 14, fixed: true }); };
export const steam = (art: RoomArt, x: number, y: number): void => { art.fixtures.push({ kind: 'steam', x, y, fixed: true }); };
/** Bình nước 20 lít trên giá gỗ. */
export function jug(px: Px, x: number, b: number): void {
  px.part(INK, (p) => { p.slab(x + 1, b - 19, 2.4, 18, 1, R.wood[2]); p.slab(x + 13, b - 19, 2.4, 18, 1, R.wood[2]); p.slab(x, b - 21, 16.5, 3, 1.4, R.wood[1]); });
  px.part(INK, (p) => { p.slab(x + 2, b - 38, 12.5, 17, 3.4, (i, j) => (i < x + 5 ? 0xd6eefa : j > b - 27 ? 0x8fc4e6 : 0xa9d6ee), undefined, 1, true); p.slab(x + 5.5, b - 41, 5.5, 3.4, 1.2, 0x4a8fc4); }); px.slab(x + 3.5, b - 31, 9.5, 0.8, 0.4, 0xffffff);
  chip(px, x + 6.5, b - 23, 3, 3, 0xd43b34, 1); for (let k = 0; k < 2; k++) chip(px, x + 4 + k * 5, b - 9, 3.6, 4, k ? 0xf2a3bd : 0xf6cf6b, 1);
}
/** Cây nước nóng lạnh. */
export function cooler(px: Px, x: number, b: number): void {
  F.shadow(px, x + 8, b, 9, 2.6);
  px.part(INK, (p) => p.slab(x, b - 36, 16, 35, 3, (i, j) => (j < b - 34 ? 0xffffff : i > x + 13 ? 0xd5dde4 : 0xf0f3f5), undefined, 1, true));
  px.part(INK, (p) => { p.slab(x + 2.5, b - 54, 11, 18, 4, (i) => (i < x + 5 ? 0xd9f0fa : 0xa9d6ee), undefined, 1, true); });
  px.slab(x + 3, b - 30, 10, 9, 1.4, 0x5c6b78); chip(px, x + 4, b - 28.5, 2.6, 3, 0xe2553f, 0.8); chip(px, x + 9.4, b - 28.5, 2.6, 3, 0x4a8fc4, 0.8); px.slab(x + 3.5, b - 16, 9, 12, 1.4, null, 0xbcc6d2, 0.6);
}
export function purifier(px: Px, x: number, b: number): void {
  F.shadow(px, x + 8, b, 9, 2.4); px.part(INK, (p) => p.slab(x, b - 32, 16, 31, 4, (i, j) => (j < b - 30 ? 0xffffff : i > x + 13 ? 0xd9dfe4 : 0xf3f5f7), undefined, 1, true));
  for (let k = 0; k < 6; k++) px.slab(x + 3, b - 21 + k * 3, 10, 1.2, 0.6, 0xb6c2cc); px.ellipse(x + 8, b - 26, 2.4, 2.4, 0x8fe0c0); px.slab(x + 7.4, b - 26.6, 1.4, 1.4, 0.7, 0xffffff);
}
export function fridge(px: Px, x: number, b: number, w: number, h: number, body: Ramp = R.white, drinks = true): void {
  F.block(px, x, b, w, h, 5, body, 3); const top = b - h + (drinks ? 11 : 4), H = h - (drinks ? 19 : 8), doors = w > 34 ? 2 : 1, dw = (w - 5) / doors;
  if (drinks) px.slab(x + 3, b - h + 3.5, w - 6, 5.5, 1.6, 0xfff4d3);
  for (let d = 0; d < doors; d++) {
    const X = x + 2.5 + d * dw; F.showcase(px, X, top, dw - 1, H, R.metal);
    const rows = Math.max(2, Math.floor(H / 11)); for (let r = 0; r < rows; r++) { const y = top + 2 + ((r + 1) * (H - 3)) / rows; px.rect(X + 1.5, y, dw - 4, 0.8, R.metal[1]); for (let i = 0; 2.5 + i * 4 < dw - 5; i++) { const c = ([0xdc4a3a, 0xf9c846, 0x55904a, 0x4077ab, 0xf2759a] as Hex[])[(i + r * 2 + d) % 5] as Hex; px.slab(X + 2.5 + i * 4, y - 6.5, 3, 6.5, 1, (a) => (a < X + 3.4 + i * 4 ? up(c, 0.5) : c), undefined, 1, true); } }
    px.slab(d ? X + 1.6 : X + dw - 4, top + H * 0.4, 1.3, 7, 0.6, R.metal[3]);
  }
}
export function basin(px: Px, x: number, b: number, w: number, taps = 1, body: Ramp = R.white, tall = false): void {
  F.block(px, x, b, w, 24, 7, body, 0);
  for (let i = 0; i < taps; i++) { const cx = x + ((i + 0.5) * w) / taps; px.ellipse(cx, b - 27.5, Math.min(8, w / taps / 2 - 2), 2.3, 0xdfe8ee, INK_SOFT); px.ellipse(cx, b - 27, Math.min(5, w / taps / 2 - 4), 1.2, 0xa9cbd8); px.part(INK_SOFT, (p) => p.curve(tall ? [[cx, b - 30], [cx, b - 41], [cx + 3, b - 44], [cx + 5.5, b - 40]] : [[cx, b - 30], [cx, b - 35], [cx + 2, b - 37], [cx + 4, b - 35]], R.metal[0], 1.4)); }
}
export function extinguisher(px: Px, x: number, b: number): void { px.part(INK, (p) => { p.slab(x, b - 15, 7, 14.4, 2.6, (i) => (i < x + 2.2 ? 0xf7917f : 0xd43b34), undefined, 1, true); p.slab(x + 2, b - 18.5, 3.4, 3.6, 1, 0x3a4550); p.curve([[x + 5, b - 17], [x + 9, b - 14], [x + 8.6, b - 9]], 0x3a4550, 1); }); px.rect(x + 1.6, b - 9.5, 4, 3, 0xfff3e6); }
export function bin(px: Px, x: number, b: number, c: Hex = 0x5f9a6a, w = 12): void { F.shadow(px, x + w / 2, b, w / 2 + 2, 2); px.part(INK, (p) => { p.poly(roundCorners([[x + 0.5, b - 13], [x + w - 0.5, b - 13], [x + w - 2, b - 1], [x + 2, b - 1]], 1.4), (i) => (i < x + 3 ? up(c, 0.35) : c)); p.slab(x - 0.6, b - 16, w + 1.2, 3.4, 1.6, lid(mixHex(c, INK, 0.12), b - 16)); }); }
export function broom(px: Px, x: number, b: number): void { px.part(INK, (p) => { p.line(x + 2, b - 6, x + 6, b - 42, R.wood[1], 1.8); p.poly([[x - 2.5, b - 0.5], [x + 5.5, b - 0.5], [x + 4.4, b - 11], [x + 1, b - 11]], 0xe0b25a); }); for (const dx of [0, 2.4]) px.line(x + dx, b - 2, x + dx + 1, b - 9, 0xb98a40, 0.5); }
export function bucket(px: Px, x: number, b: number, c: Ramp = R.blue, cloth = true): void { px.part(INK, (p) => { p.poly([[x, b - 11], [x + 13, b - 11], [x + 11, b - 0.5], [x + 2, b - 0.5]], (i) => (i > x + 9 ? c[2] : c[1]) as Hex); p.slab(x - 0.6, b - 12.6, 14, 2.8, 1.3, c[0] as Hex); if (cloth) p.poly([[x + 7, b - 12.5], [x + 15, b - 12.5], [x + 14.6, b - 5], [x + 10, b - 6.5]], 0xf2a3bd); }); }

// --- Tủ kệ ------------------------------------------------------------------

/** Tủ sắt hồ sơ nhiều ngăn kéo. */
export function drawers(px: Px, x: number, b: number, w: number, h: number, rows: number, ramp: Ramp = R.metal, cols = 1): void {
  F.block(px, x, b, w, h, 4, ramp, 3); const dh = (h - 5) / rows, dw = (w - 4) / cols, line = mixHex(ramp[2] as Hex, ramp[3] as Hex, 0.4);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const X = x + 2 + c * dw, y = b - h + 2.5 + r * dh; px.slab(X + 0.6, y + 0.4, dw - 1.2, dh - 1.2, 1.2, up(ramp[0] as Hex, 0.12), line, 0.5); if (dw > 9 && dh > 7) { px.slab(X + dw / 2 - 4, y + 1.8, 8, 2.4, 0.6, 0xfffaf0); bar(px, X + dw / 2 - 2.5, y + dh - 3.6, 5, 1.2, ramp[4] as Hex); } else px.slab(X + dw / 2 - 0.7, y + dh / 2 - 0.7, 1.5, 1.5, 0.7, ramp[4] as Hex); }
}
/** Kệ hở: khung và từng ngăn; `fill` bày đồ vào ngăn thứ `r` (mép trái, đáy ngăn, bề rộng, bề cao). */
export function rack(px: Px, x: number, b: number, w: number, h: number, ramp: Ramp, rows: number, fill: (p: Px, X: number, B: number, W: number, H: number, r: number) => void, glow = false): void {
  F.shadow(px, x + w / 2, b, w / 2 + 4, 3); F.block(px, x, b, w, h, 4, ramp, 3);
  const sh = (h - 5) / rows, dark = mixHex(ramp[3] as Hex, ramp[4] as Hex, 0.35);
  for (let r = 0; r < rows; r++) { const y = b - h + 3 + r * sh; px.slab(x + 2.5, y, w - 5, sh - 1.6, 1.2, (_, j) => (glow ? (j < y + 3 ? 0xffe9a8 : 0xe0b878) : j < y + 1.4 ? (ramp[4] as Hex) : dark), undefined, 1, true); fill(px, x + 4, y + sh - 1.8, w - 8, sh - 3.4, r); px.slab(x + 2, y + sh - 1.8, w - 4, 1.4, 0.7, up(ramp[0] as Hex, 0.15)); }
}
export const binders = (colors: readonly Hex[] = [0x4a78b4, 0xd96b6b, 0x5f9a6a, 0xf2c152]) => (p: Px, X: number, B: number, W: number, H: number, r: number): void => { for (let i = 0; i * 4.4 + 4 < W; i++) { const c = colors[(Math.floor(i / 3) + r) % colors.length] as Hex, h = H * 0.86; p.slab(X + i * 4.4, B - h, 4, h, 0.8, (a) => (a < X + i * 4.4 + 1 ? up(c, 0.35) : c), undefined, 1, true); p.rect(X + i * 4.4 + 1, B - h * 0.66, 2, h * 0.24, 0xfffaf0); } };
export const reading = (seed: number) => (p: Px, X: number, B: number, W: number, H: number, r: number): void => F.books(p, X, B, W, H, seed * 7 + r);
export const boxes = (colors: readonly Hex[] = [0xd9ae78, 0x9cc6d5, 0xf2c152]) => (p: Px, X: number, B: number, W: number, H: number, r: number): void => { for (let i = 0, at = 0; at + 9 < W; i++) { const w = 9 + ((i * 5 + r * 3) % 6), h = H * (0.6 + ((i + r) % 3) * 0.14), c = colors[(i + r) % colors.length] as Hex; if (at + w > W) break; p.slab(X + at, B - h, w, h, 1, (_, j) => (j < B - h + 1.2 ? up(c, 0.4) : c), mixHex(c, INK, 0.45), 0.5, true); p.slab(X + at + w / 2 - 2, B - h * 0.55, 4, 2, 0.5, 0xfffaf0); at += w + 1.4; } };
export const cups = (s = 0.55) => (p: Px, X: number, B: number, W: number, _H: number, r: number): void => { const n = Math.max(1, Math.floor(W / (15 * s + 2))); for (let i = 0; i < n; i++) { const x = X + ((i + 0.5) * W) / n; if ((i + r) % 3 === 2) { p.ellipse(x, B - 6 * s - 1, 4 * s, 4 * s, ([0xf9c846, 0xd5dde0, 0xd38c4b] as Hex[])[(i + r) % 3] as Hex, INK_SOFT); p.path([[x - 3 * s, B - 15 * s], [x, B - 9 * s], [x + 3 * s, B - 15 * s]], 0xd43b34, 1); } else F.trophy(p, x, B, s); } };
/** Tủ kính đứng: khung `ramp`, bên trong bày theo `fill`; `glow` là đèn hắt ấm. */
export function vitrine(px: Px, x: number, b: number, w: number, h: number, ramp: Ramp, rows: number, fill: Parameters<typeof rack>[7], glow = false): void {
  rack(px, x, b, w, h, ramp, rows, fill, glow);
  px.slab(x + 2.5, b - h + 3, w - 5, h - 6, 1.4, null, mixHex(ramp[2] as Hex, INK, 0.3), 0.6); px.rect(x + w / 2 - 0.4, b - h + 3, 0.9, h - 6, ramp[0] as Hex);
  for (const u of [0.16, 0.62]) px.tintPoly([[x + w * u, b - h + 4], [x + w * u + 4, b - h + 4], [x + w * u - 3, b - 5], [x + w * u - 7, b - 5]].map(([a, c]) => [Math.max(x + 3, a as number), c as number] as Pt), 0xffffff, 0.3);
}
/** Tủ ngăn có khóa số, mỗi ô một màu. */
export function cubbies(px: Px, x: number, b: number, cols: number, rows: number, colors: readonly Hex[], size = 11, keypad = false): void {
  F.block(px, x, b, cols * size + 3, rows * size + 4, 4, R.white, 3);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const X = x + 1.5 + c * size, y = b - rows * size - 2 + r * size, k = colors[(c + r * 2) % colors.length] as Hex; px.slab(X + 0.5, y + 0.5, size - 1, size - 1, 1.6, lid(k, y + 0.5), mixHex(k, INK, 0.45), 0.5); px.slab(X + size - 4, y + size / 2 - 1, 1.6, keypad ? 3 : 1.6, 0.6, keypad ? 0x3a4550 : 0xfffaf0); if (keypad) px.speck(X + size - 3.4, y + size / 2 - 0.5, 0x8fe08e); }
}

// --- Trên tường --------------------------------------------------------------

/** Bảng: đen, xanh, trắng, kính, ghim bần, đèn. */
export function board(px: Px, x: number, y: number, w: number, h: number, kind: 'den' | 'xanh' | 'trang' | 'kinh' | 'cam_ung'): void {
  px.tintRect(x, y + 3, w + 3, h + 3, 0x4a3350, 0.14);
  const rim: Hex = kind === 'den' ? R.woodDark[1] : kind === 'xanh' ? R.wood[1] : kind === 'cam_ung' ? 0x4a5560 : R.metal[0], face = kind === 'den' ? [0x6c7476, 0x5c6366, 0x53595d] : kind === 'xanh' ? [0x4f9374, 0x427f63, 0x376d55] : kind === 'cam_ung' ? [0xeaf8fc, 0xcfeaf4, 0xb9dcea] : kind === 'kinh' ? [0xe3f4f4, 0xcfe8ea, 0xbddde0] : [0xffffff, 0xf6f8f8, 0xe9eef0];
  px.part(INK, (p) => p.slab(x - 2.5, y - 2.5, w + 5, h + 5, 2.4, lid(rim, y - 2.5), undefined, 1, true)); px.slab(x, y, w, h, 1.2, (i, j) => F.wash(face, ((i - x) / w) * 0.4 + ((j - y) / h) * 0.6, i, j), undefined, 1, true);
  if (kind === 'den' || kind === 'xanh') { px.slab(x + 4, y + h + 1, w - 8, 2, 1, 0xf2efe6); chip(px, x + 8, y + h - 0.6, 9, 2.6, 0x7a8ca8, 1); for (const [dx, c] of [[24, 0xffffff], [30, 0xf6cf6b], [36, 0xf2a3bd]] as const) if (dx < w - 8) px.slab(x + dx, y + h - 0.4, 4, 1.4, 0.7, c); }
  else if (kind === 'trang' || kind === 'kinh') { px.slab(x + w * 0.3, y + h + 0.6, w * 0.4, 1.8, 0.9, R.metal[1]); for (let i = 0; i < 3; i++) px.slab(x + w * 0.34 + i * 5, y + h, 4, 1.2, 0.6, ([0xd43b34, 0x3d7eb8, 0x3a4550] as Hex[])[i] as Hex); }
  else px.slab(x + w / 2 - 3, y + h + 0.6, 6, 1, 0.5, 0x55d06a);
}
/** Nét chữ trên bảng. */
export function notes(px: Px, x: number, y: number, w: number, rows: number, c: Hex, seed = 3, gap = 6): void { for (let r = 0; r < rows; r++) F.scribble(px, x, y + r * gap, w * ([1, 0.72, 0.9, 0.6][(r + seed) % 4] as number), r + seed, c); }
/** Bảng ghim bần phủ giấy nhớ, giấy khen, ảnh. */
export function cork(px: Px, x: number, y: number, w: number, h: number, seed = 1, rim: Hex = R.wood[1]): void {
  px.tintRect(x + 1, y + 2, w + 1, h + 1, 0x4a3350, 0.14); px.part(INK_SOFT, (p) => p.slab(x, y, w, h, 2, lid(rim, y), undefined, 1, true)); px.slab(x + 2, y + 2, w - 4, h - 4, 1, 0xe3b27c);
  const cols = Math.max(2, Math.floor((w - 4) / 12)), rows = Math.max(1, Math.floor((h - 4) / 11)), W = (w - 5) / cols, H = (h - 5) / rows;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const k = (c * 3 + r * 5 + seed) % 7, X = x + 3 + c * W + (k % 2) * 0.6, Y = y + 3 + r * H + (k % 3) * 0.6, ww = W - 2.4 - (k % 2), hh = H - 2.4 - (k % 3) * 0.6; px.slab(X, Y, ww, hh, 0.8, ([0xfff6a8, 0xfffdf6, 0xf6b3bd, 0xbfe3f0, 0xfffdf6, 0xcfe8a8, 0xfbd98a] as Hex[])[k] as Hex, 0xb98a58, 0.4); if (hh > 5) for (let i = 0; i < Math.floor(hh / 3) - 1; i++) px.rect(X + 1.4, Y + 3 + i * 2.4, ww * (i % 2 ? 0.45 : 0.66), 0.6, 0x9a8f9c); px.speck(X + ww / 2, Y + 0.5, 0xd43b34); }
}
/** Khung treo: ảnh, giấy khen, tranh, bảng nội dung. */
export function frame(px: Px, x: number, y: number, w: number, h: number, what: 'canh' | 'chan_dung' | 'khen' | 'tap_the' | 'truong' | 'chu' | 'so_do' | 'hoa' | 'troi', rim: Ramp = R.wood, seed = 1): void {
  px.tintRect(x + 1, y + 2, w + 1, h + 1, 0x4a3350, 0.15); px.part(mixHex(rim[3] as Hex, INK, 0.3), (p) => p.slab(x, y, w, h, 1.6, lid(rim[1] as Hex, y), undefined, 1, true));
  const [X, Y, W, H] = [x + 1.8, y + 1.8, w - 3.6, h - 3.6]; px.slab(X, Y, W, H, 0.8, 0xfffdf6);
  switch (what) {
    case 'canh': px.slab(X + 1, Y + 1, W - 2, H - 2, 0.6, (i, j) => { const u = (i - X) / W, v = (j - Y) / H; return Math.hypot((u - 0.74) * W, (v - 0.28) * H) < Math.min(W, H) * 0.12 ? 0xfbd266 : v > 0.72 + Math.sin(u * 5 + seed) * 0.08 ? 0x8fc95f : v > 0.55 + Math.cos(u * 6 + seed) * 0.12 ? 0x6fb06a : 0xbfe6f2; }, undefined, 1, true); break;
    case 'hoa': px.slab(X + 1, Y + 1, W - 2, H - 2, 0.6, seed % 2 ? 0xfdeee2 : 0xe6f1e6); px.curve([[x + w / 2, Y + H - 2], [x + w / 2 - 1, Y + H * 0.45]], R.leaf[2], 0.8); for (const [dx, dy, c] of [[-2.6, 0.45, 0xf2a3bd], [2.2, 0.38, 0xf7c07a], [0, 0.25, 0xe78c9d]] as const) px.ellipse(x + w / 2 + dx, Y + H * dy, 2.2, 2.2, c); break;
    case 'troi': px.slab(X, Y, W, H, 0.8, 0x33436b); for (let i = 0; i < 9; i++) px.slab(X + 2 + ((i * 37 + seed) % Math.max(4, W - 4)), Y + 2 + ((i * 23) % Math.max(4, H - 4)), i % 3 ? 0.8 : 1.4, i % 3 ? 0.8 : 1.4, 0.5, i % 3 ? 0xfff6d6 : 0xfbd266); px.path([[X + 4, Y + 4], [X + W * 0.4, Y + H * 0.4], [X + W * 0.7, Y + H * 0.3], [X + W - 5, Y + H - 5]], 0x9cb4e0, 0.5); break;
    case 'chan_dung': px.slab(X, Y, W, H, 0.8, seed % 2 ? 0xcfe3ec : 0xf0e2c8); F.face(px, x + w / 2, Y + H * 0.42, Math.min(W, H) * 0.22, ([0x4a3a38, 0x8b8580, 0x2f2a30, 0x6e4d42] as Hex[])[seed % 4] as Hex, ([0xffffff, 0x4a5a72, 0xe9c9d2] as Hex[])[seed % 3] as Hex, seed % 3 === 2); break;
    case 'khen': px.slab(X + 1.2, Y + 1.2, W - 2.4, H - 2.4, 0.6, 0xfffaf0, 0xf0c15a, 0.6); bar(px, x + w * 0.28, Y + 3.4, w * 0.44, 1.4, 0xd96b6b); bar(px, x + w * 0.33, Y + 6.6, w * 0.34, 0.8, 0xb9aeb4); px.ellipse(x + w - 6, y + h - 6, 1.8, 1.8, 0xf7cd5b, 0xb0761f); break;
    case 'tap_the': px.slab(X, Y, W, H, 0.8, (_, j) => (j < Y + H * 0.5 ? 0xcfe8f2 : 0xb9d99a), undefined, 1, true); for (let r = 0; r < 2; r++) for (let i = 0; 3 + i * 4 < W - 2; i++) { px.rect(X + 2 + i * 4 + r * 1.6, Y + H * (0.52 + r * 0.22), 2.6, H * 0.2, i % 3 ? 0xffffff : 0x4a78b4); px.ellipse(X + 3.2 + i * 4 + r * 1.6, Y + H * (0.46 + r * 0.22), 1.2, 1.2, 0xf0c9a4); px.rect(X + 2 + i * 4 + r * 1.6, Y + H * (0.46 + r * 0.22) - 1.4, 2.6, 1, 0x4a3a38); } break;
    case 'truong': px.slab(X, Y, W, H, 0.8, (_, j) => (j < Y + H * 0.7 ? 0xc4e6f2 : 0x9fd07a), undefined, 1, true); px.slab(X + W * 0.16, Y + H * 0.36, W * 0.68, H * 0.38, 0.6, 0xf2d995, 0xa98a50, 0.4); px.slab(X + W * 0.12, Y + H * 0.28, W * 0.76, H * 0.1, 0.4, 0xc9623f); for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) px.rect(X + W * (0.21 + i * 0.1), Y + H * (0.43 + r * 0.14), W * 0.05, H * 0.07, 0x6b9fb8); px.rect(X + W * 0.5, Y + 1.5, 0.6, H * 0.28, 0x8a8f96); px.rect(X + W * 0.5 + 0.6, Y + 1.5, W * 0.1, H * 0.1, 0xd43b34); break;
    case 'so_do': { chip(px, x + w / 2 - 5, Y + 2, 10, 4, 0x3d7eb8, 0.8); px.rect(x + w / 2, Y + 6, 0.6, 3, 0x8a8f96); px.rect(X + 4, Y + 9, W - 8, 0.6, 0x8a8f96); const n = Math.max(2, Math.floor((W - 4) / 9)); for (let r = 0; Y + 11 + r * 6 < Y + H - 4; r++) for (let i = 0; i < n; i++) px.slab(X + 2 + (i * (W - 4)) / n, Y + 11 + r * 6, (W - 4) / n - 2, 3.6, 0.6, ([0xbfe3f0, 0xfbe08a, 0xcfe8a8, 0xf6b3bd] as Hex[])[(i + r) % 4] as Hex); break; }
    case 'chu': bar(px, X + W * 0.2, Y + 2, W * 0.6, 1.8, seed % 2 ? 0xd43b34 : 0x3d7eb8); for (let i = 0; Y + 6 + i * 3 < Y + H - 2; i++) { px.slab(X + 1.6, Y + 5.6 + i * 3, 1.4, 1.4, 0.6, 0xd9a44a); px.rect(X + 4.4, Y + 6 + i * 3, (W - 7) * (i % 3 === 1 ? 0.7 : 0.95), 0.7, 0x9a8f9c); } break;
  }
}
/** Ảnh Bác, cờ Tổ quốc và cờ Đoàn treo trang trọng giữa tường. */
export function honour(px: Px, cx: number, y: number, union = false, s = 1): void {
  const w = 18 * s, h = 22 * s; if (!union) { F.wavingFlag(px, cx - w / 2 - 28 * s, y + 3 * s, 24 * s, 16 * s); }
  else { F.wavingFlag(px, cx - w / 2 - 28 * s, y + 3 * s, 24 * s, 16 * s); px.slab(cx + w / 2 + 4 * s, y + 3 * s, 24 * s, 16 * s, 1.6, 0x2e6da8, 0x1f4a78, 0.5); px.ellipse(cx + w / 2 + 16 * s, y + 11 * s, 4.4 * s, 4.4 * s, 0xfffaf0); F.star(px, cx + w / 2 + 16 * s, y + 11 * s, 3 * s, 0xd43b34); }
  px.part(mixHex(R.gold[3], INK, 0.2), (p) => p.slab(cx - w / 2, y, w, h, 1.6, R.gold[1])); px.slab(cx - w / 2 + 2, y + 2, w - 4, h - 4, 0.8, 0xf3ead6); F.face(px, cx, y + h * 0.42, 3.6 * s, 0xd9d6d0, 0xf3efe2); px.poly([[cx - 1.4 * s, y + h * 0.42 + 3 * s], [cx + 1.6 * s, y + h * 0.42 + 3 * s], [cx + 0.2, y + h * 0.42 + 6 * s]], 0xe6e3dc);
}
export function clock(px: Px, cx: number, cy: number, r = 7): void { F.wallClock(px, cx, cy, r); }
/** Đồng hồ hoặc bảng điện tử chữ số đỏ. */
export function digits(px: Px, x: number, y: number, w: number, h: number, c: Hex = 0xff7a5a, blocks = 4): void { px.part(INK, (p) => p.slab(x, y, w, h, 2, lid(0x3a4550, y), undefined, 1, true)); const dw = (w - 5) / blocks; for (let i = 0; i < blocks; i++) { const X = x + 2.5 + i * dw + (i >= blocks / 2 ? 1 : 0), W = dw - 1.8; const m = (h - 7) / 2, code = ([0b1011011, 0b1001111, 0b0111111, 0b1101101, 0b0000111, 0b1100110] as const)[(i * 5 + 2) % 6] as number; [[0, 0, W, 1], [W - 1, 0, 1, m], [W - 1, m, 1, m + 1], [0, h - 7, W, 1], [0, m, 1, m + 1], [0, 0, 1, m], [0, m, W, 1]].forEach(([a, b, ww, hh], k) => { if (code & (1 << k)) px.rect(X + (a as number), y + 3 + (b as number), ww as number, hh as number, c); }); } }
export function hangRail(px: Px, x: number, y: number, w: number, coats: readonly Ramp[], long = 22): void { px.part(INK, (p) => p.slab(x, y, w, 3, 1.4, R.wood[1])); coats.forEach((c, i) => { const cx = x + ((i + 0.5) * w) / coats.length; px.part(INK, (p) => p.poly(roundCorners([[cx - 3.5, y + 5], [cx + 3.5, y + 5], [cx + 5.5, y + long], [cx - 5.5, y + long]], 1.6), (a) => (a < cx - 1.6 ? up(c[0] as Hex, 0.2) : (c[1] as Hex)))); px.rect(cx, y + 6, 0.6, long - 8, c[2] as Hex); }); }
export function loud(px: Px, x: number, y: number): void { px.part(INK, (p) => p.slab(x, y, 22, 13, 2, lid(0x8d857e, y), undefined, 1, true)); for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) px.slab(x + 3.4 + i * 2.2, y + 3.4 + j * 2.4, 1.2, 1.2, 0.6, 0x5c5550); }
export function camera(px: Px, x: number, y: number): void { px.part(INK_SOFT, (p) => { p.slab(x + 4, y - 3, 2, 4, 0.8, R.metal[1]); p.slab(x, y, 12, 6, 2.4, 0xffffff); p.ellipse(x + 12, y + 3, 2, 2, R.plastic[0]); }); px.speck(x + 12, y + 2.5, 0xee6b5b); }
/** Cửa ra vào ở vách trái, khớp với kiểu phòng. */
export function sideDoor(px: Px, w: number, ramp: Ramp, glass = true): void {
  F.onSide(px, w, 'left', 0.2, 0.84, 0, 82, (a, b, W, H) => { const e = b > H - 2 ? Math.min(a, W - a) : Math.min(a, W - a, b); if (e < 0.6) return mixHex(ramp[3] as Hex, INK, 0.35); if (e < 2) return up(ramp[1] as Hex, 0.2); const p = Math.min(a - 4, W - 4 - a, b - 9, 40 - b); if (p >= 0) return !glass ? (p < 0.7 ? (ramp[2] as Hex) : (ramp[0] as Hex)) : p < 0.6 ? (ramp[3] as Hex) : (a * 2 + b) % 21 < 4 ? 0xf6fcfd : 0xcfe8ee; const q = Math.min(a - 4, W - 4 - a, b - 47, H - 7 - b); if (q >= 0) return q < 0.7 ? (ramp[2] as Hex) : mixHex(ramp[0] as Hex, ramp[1] as Hex, 0.4); return Math.abs(a - 3) < 0.8 && Math.abs(b - 44) < 2.4 ? R.gold[1] : (ramp[1] as Hex); });
}

// --- Đèn ---------------------------------------------------------------------

/** Đèn ray hoặc đèn rọi: thanh mảnh và các đầu đèn, mỗi đầu một vệt sáng ba bậc phẳng. */
export function track(px: Px, xs: readonly number[], y = 14, long = 30, c: Hex = 0xffeeb8): void {
  if (!xs.length) return; px.slab((xs[0] as number) - 8, y, (xs[xs.length - 1] as number) - (xs[0] as number) + 16, 1.4, 0.7, 0x4a5560);
  for (const x of xs) { px.part(INK_SOFT, (p) => p.poly([[x - 2, y + 1.5], [x + 2.6, y + 1.5], [x + 3.4, y + 6], [x - 2.8, y + 6]], 0x5c6b78)); px.rect(x - 1.8, y + 6, 4.4, 1, 0xfffbe2); for (const [s, l] of [[4, long * 0.5], [8, long]] as const) px.tintPoly([[x - 2, y + 7], [x + 3, y + 7], [x + 3 + s, y + 7 + l], [x - 2 - s, y + 7 + l]], c, 0.16); }
}
/** Đèn thả chao đồng. */
export function pendant(px: Px, cx: number, len: number, c: Ramp = PAL.dong_vang): void { px.tintPoly([[cx - 5, len + 8], [cx + 6, len + 8], [cx + 15, len + 30], [cx - 14, len + 30]], 0xffeeb8, 0.17); px.rect(cx, 0, 0.8, len, 0x5a4a44); px.part(INK, (p) => p.poly(roundCorners([[cx - 2, len], [cx + 3, len], [cx + 7, len + 7.5], [cx - 6, len + 7.5]], 1.2), (i) => (i < cx - 1 ? up(c[0] as Hex, 0.3) : (c[1] as Hex)))); px.ellipse(cx + 0.5, len + 8, 3.4, 1.4, 0xfff6d0); }
/** Đèn cây chao vải. */
export const standLamp = F.floorLamp;

// --- Ghế bàn -----------------------------------------------------------------

/** Ghế đôi, sofa hoặc ghế đẩu tùy đời; đặt đúng chỗ người ngồi nghiêng. */
export function sideSeat(art: RoomArt, x: number, base: number, dir: 1 | -1, kind: 'go' | 'dem' | 'nhua', ramp: Ramp): void {
  const left = dir === 1 ? x - 15 : x - 6; prop(art, left - 4, base - 38, 36, 44, base - 4.5, (p) => { if (kind === 'go') F.chairSide(p, left + 1, base - 2, dir, ramp); else if (kind === 'dem') F.armchair(p, left, base - 1, dir, ramp); else F.stool(p, x, base - 1, ramp); });
}
export { CREAM, INK, INK_SOFT, PAL, R };
