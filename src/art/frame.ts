import { EDGE, ROOM_H, SLAB, STAIR_FLIGHT, WALKWAY, WORLD } from '../engine/worldLayout';
import { crisp } from './crisp';
import * as F from './furniture';
import { block, plant, shadow } from './furniture';
import { at, bricks, pale, plaster, plasterFill, railing, rod, stonework, tiles, weather } from './masonry';
import { CREAM, PAL } from './palette';
import { clump, finePx, hash2, mixHex, roundCorners, smoothNoise, type Pt, type Px } from './px';
import { INK, INK_SOFT, R } from './ramps';
import { CLASSIC, gateIron, type Site } from './site';

/** Khung nhà: hành lang, lan can, bệ móng, mái. Hồ sơ `Site` quyết định chất liệu theo cấp trường. */

/** Nền hành lang: xi măng nứt, xi măng kẻ mạch, gạch đá mài, gạch hoa văn, đá. */
function floorOf(px: Px, x: number, y: number, w: number, h: number, rows: readonly number[], size: number, s: Site, seed: number, wrap: number): void {
  const f = s.level ? s.floor : R.floorGrey, k = s.floorKind;
  if (k === 'nut' || k === 'va' || k === 'tron') {
    px.slab(x, y, w, h, 0, (i, j) => { const n = smoothNoise(((i % 240) + 240) % 240 / 26, j / 9, 4), v = (j - y) / h; return n + v * 0.3 > 0.78 ? at(f, 1) : n + v * 0.3 < 0.34 ? pale(at(f, 0), 0.12) : at(f, 0); }, undefined, 1, true);
    if (k === 'nut') for (let i = 0; i * 80 < w; i++) { const a = x + 18 + i * 80, b = y + h * (0.3 + hash2(i, seed) * 0.3); px.curve([[a, b], [a + 9, b + 4], [a + 15, b + 3], [a + 24, b + 9], [a + 33, b + 8]], at(f, 3), 0.7); px.curve([[a + 15, b + 3], [a + 19, b - 3]], at(f, 3), 0.5); }
    if (k === 'va') for (let i = 0; i * 96 < w; i++) px.slab(x + 14 + i * 96, y + h * 0.35, 30, h * 0.36, 3, pale(at(f, 0), 0.22), at(f, 2), 0.5);
    return;
  }
  if (k === 'ke') { px.slab(x, y, w, h, 0, (i, j) => { const a = (((i - x - (j - y) * 0.1) % 48) + 48) % 48; return a < 0.7 || Math.abs(j - y - h * 0.5) < 0.4 ? at(f, 2) : smoothNoise((((i % 240) + 240) % 240) / 30, j / 10, 6) > 0.62 ? at(f, 1) : at(f, 0); }, undefined, 1, true); return; }
  F.paving(px, x, y, w, h, rows, size, 0.1, f, seed, wrap);
  if (k === 'hoa_van') for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i * size * 2 < w; i++) { const cy = y + ((rows[r] as number) + Math.min(h, rows[r + 1] as number)) / 2, cx = x + (i * 2 + (r % 2) + 0.5) * size; if (cx < x + w - 6) px.poly([[cx - 5, cy], [cx, cy - 2.2], [cx + 5, cy], [cx, cy + 2.2]], mixHex(at(PAL.gach_tau, 0), at(f, 0), 0.4)); }
}

/** Vế thang: mỗi bậc có mặt bậc sáng bo đầu, thân bậc dịu dần. */
function stairs(px: Px, x: number, base: number, w: number, h: number, dir: 1 | -1, steps: number, words = false): void {
  px.part(INK_SOFT, (p) => {
    for (let i = 0; i < steps; i++) {
      const y0 = base - (h * i) / steps, y1 = base - (h * (i + 1)) / steps, sx = x + (dir === 1 ? (w * i) / steps * 0.55 : 0), ww = w - (w * i) / steps * 0.55;
      p.slab(sx, y1, ww, y0 - y1 + 1, 1.2, (_, j) => (j < y1 + 1.8 ? 0xf6efe0 : j < y1 + 2.4 ? 0xcdbfae : mixHex(0xe2d6c6, 0xcfc1b0, (j - y1) / 7)), undefined, 1, true);
    }
  });
  // Mặt đứng bậc thang sơn màu ghi danh ngôn: mỗi bậc một dải màu dịu và một dòng chữ nhỏ.
  if (words) for (let i = 0; i < steps; i++) { const y1 = base - (h * (i + 1)) / steps, sx = x + ((w * i) / steps) * 0.55 + 7, ww = w - ((w * i) / steps) * 0.55 - 9, c = [0xf5bf9a, 0xfbe0a0, 0xbfe0b0, 0xb8d8ea, 0xd8c4e4][i % 5] as number; px.rect(sx, y1 + 2.5, ww, h / steps - 3, c); for (let k = 0; k < 4; k++) px.rect(sx + 3 + (k * (ww - 6)) / 4, y1 + 3.5, (ww - 6) / 4 - 2, 1, mixHex(c, INK, 0.45)); }
}

/** Thành cầu thang đứng ngay trên đầu các bậc: dầm nghiêng ôm sát mép bậc, song cắm vào dầm, tay vịn chạy song song, hai đầu có trụ. */
function banister(px: Px, x: number, base: number, w: number, h: number, steps: number, s: Site): void {
  const tall = 25, rise = h / steps, run = (w / steps) * 0.55, foot = (i: number): Pt => [x + run * i, base - rise * i], [topX, topY] = foot(steps);
  px.part(INK_SOFT, (p) => { for (let i = 1; i < steps; i += 1.5) { const [a, b] = foot(i); rod(p, a - 2.6, b - tall + 1, 1.6, tall + 1, s.level ? s.rail.iron : R.steelBlue); } });
  px.part(INK, (p) => p.poly(roundCorners([[x - 4, base], [x + 1, base], [topX + 1, topY], [topX - 4, topY]], 1.5), (i, j) => (((i - x) / (topX - x)) * (topY - base) + base > j + 1 ? 0xf3eadb : 0xd9ccbb)));
  px.part(INK, (p) => { p.curve([[x - 1.5, base - tall], [topX - 1.5, topY - tall]], s.level >= 17 ? at(PAL.dong_vang, 1) : R.wood[1], 3.6); p.curve([[x - 2, base - tall - 0.6], [topX - 2, topY - tall - 0.6]], pale(R.wood[0], 0.25), 1); });
  const post = (X: number, Y: number, W: number, H: number) => { plaster(px, X, Y, W, H, 1.8, s); px.part(INK, (p) => p.slab(X - 0.5, Y - 2.5, W + 1, 4, 2, 0xfffaea)); };
  post(topX - 5, topY - tall - 2, 7, tall + 4); post(x - 6, base - tall - 3, 9, tall + 6);
}

const CX = WORLD.corridorX;
/** Mặt gờ mái cao 30 điểm, ngay trên phòng của tầng cao nhất. */
export const PARAPET = 34;

function corridor(px: Px, seed: number, s: Site): void {
  const y = 0, w = WORLD.corridorW, x = 0;
  px.slab(x, y, w, ROOM_H, 0, (i, j) => F.wash([pale(at(s.wall, 0), 0.15), at(s.wall, 0), at(s.wall, 1)], Math.max(0, 0.7 - j / 60) * 0.7 + (i / w) * 0.25, i, j), undefined, 1, true);
  if (s.level === 1 || s.level === 2) { weather(px, x + 62, y + 4, 126, 112, 31 + seed, s.level === 1 ? 1 : 2); weather(px, x, y + 30, 11, 88, 7 + seed, s.level === 1 ? 1 : 2); }
  // Cầu thang vách kính lớn của trường hiện đại; trước đó là đèn tuýp và ô gạch bông thông gió.
  if (s.level >= 14) px.part(INK_SOFT, (p) => p.slab(x + 138, y + 10, 50, 100, 1, (i, j) => { const k = i - x - 138; return k % 16 < 1.6 || j < y + 12 || j > y + 107 || Math.abs(j - y - 60) < 1 ? at(PAL.inox, 1) : (k + j * 0.5) % 34 < 5 ? 0xe4f2f6 : j > y + 84 ? mixHex(at(PAL.la, 0), at(PAL.kinh, 0), 0.5) : at(PAL.kinh, 0); }, undefined, 1, true));
  else if (s.level >= 7) { F.tubeLight(px, x + 146, y + 8, 30); for (let k = 0; k < 6; k++) { const X = x + 146 + (k % 3) * 11, Y = y + 26 + Math.floor(k / 3) * 11; px.slab(X, Y, 10, 10, 1, at(s.beam, 0), at(s.wall, 3), 0.5); px.ellipse(X + 5, Y + 5, 3, 3, at(s.wall, 3)); px.ellipse(X + 5, Y + 5, 1.2, 1.2, at(s.beam, 0)); } }
  // Khoảng mở nhìn ra sân, khung bo góc có bậu cửa.
  px.part(INK, (p) => p.slab(x + 12, y + 24, 36, 92, 4, 0xfffaea)); px.slab(x + 15, y + 27, 30, 86, 2.4, (i, j) => F.outdoors(i - x - 15, j - y - 27, 30, 86, 'tree'), undefined, 1, true);
  if (s.level >= 13) px.part(INK_SOFT, (p) => { for (let k = 0; k < 4; k++) p.slab(x + 16.5 + k * 7, y + 26, 3.6, 88, 0.8, (i) => (i < x + 17.8 + k * 7 ? pale(at(PAL.lam_go, 0), 0.2) : at(PAL.lam_go, 1)), undefined, 1, true); });
  else if (s.level > 0 && s.level < 10) for (let k = 0; k < 4; k++) px.rect(x + 17 + k * 7, y + 27, 1, 86, at(gateIron(s), 1));
  px.part(INK, (p) => p.slab(x + 10, y + 113, 40, 5, 2.4, 0xfffdf6));
  px.part(INK, (p) => p.slab(x + 47, y - 3, 11, 132, 2, (i) => (i < x + 50 ? pale(s.gloss, 0.5) : i < x + 55 ? at(s.wall, 0) : at(s.wall, 1)), undefined, 1, true));
  if (s.level >= 11 && s.level < 16) { px.tintEllipse(x + 53, y + 62, 11, 14, 0xfff3bf, 0.3); px.part(INK, (p) => { p.slab(x + 49, y + 56, 8, 10, 2, 0xfff3bf); p.slab(x + 48, y + 54, 10, 3, 1.2, at(s.trim, 1)); }); }
  if (s.level >= 16) { px.slab(x + 47, y + 60, 11, 60, 0, stonework(x + 47, y + 60, PAL.granite, 11, 10), at(PAL.granite, 4), 0.5); px.tintPoly([[x + 50, y + 118], [x + 55, y + 118], [x + 57, y + 70], [x + 48, y + 70]], 0xfff3bf, 0.45); }
  // Chân tường: sơn xám nâu, rồi gạch thẻ, rồi đá.
  if (s.level >= 3) px.slab(x + 58, y + 98, w - 58, 23, 0, s.level >= 13 ? at(PAL.granite, 0) : s.level >= 9 ? stonework(x, y + 98, PAL.hoa_cuong, 22, 11) : s.level === 8 ? bricks(x, y + 98, PAL.gach_tau, 11, 5) : mixHex(at(PAL.gach_block, 1), at(s.wall, 1), 0.35), undefined, 1, true);
  if (s.level >= 3) px.rect(x + 58, y + 97, w - 58, 1, s.level >= 8 ? CREAM : at(s.wall, 3));
  px.slab(x, y + 121, w, 5, 0, (_, j) => (j < y + 122 ? s.gloss : at(s.wall, 2)), undefined, 1, true);
  floorOf(px, x, y + 126, w, ROOM_H - 126, [0, 12, 28, 47, 72], 28, s, seed, 0);
  for (const [deep, a] of [[2, 0.12], [5, 0.1]] as const) px.tintRect(x, y + 126, w, deep, 0x4a4456, a);
  // Gầm cầu thang phía trên và bậc thang.
  px.part(INK_SOFT, (p) => p.polyFine(roundCorners([[x + 60, y - 4], [x + 134, y - 4], [x + 120, y + 70], [x + 84, y + 70]], 4), (i, j) => F.wash([0xf3eadb, 0xe2d6c6, 0xcfc1b0], 0.1 + (j / 72) * 0.8, i, j)));
  const { foot, rise, steps } = STAIR_FLIGHT, base = y + ROOM_H - foot;
  stairs(px, x + 124, base, 66, rise, 1, steps, s.level >= 6);
  banister(px, x + 124, base, 66, rise, steps, s);
}

/** Một tầng hành lang cùng cầu thang; tầng trên có dầm xanh đỡ sàn, gian giữa nhà không có bậc thềm và gờ thò ra sân. Gốc hình lệch (16, 0) so với mép trái phòng hành lang. */
export function paintCorridor(seed: number, middle = false, s: Site = CLASSIC): Px {
  const w = WORLD.roomsX - CX - 9, px = finePx(w + 16, ROOM_H + 2);
  px.ox = 16;
  corridor(px, seed, s);
  const { beam, beamLine } = s;
  if (middle) { px.slab(-9, -3, 9, ROOM_H + 5, 0, (x) => (x < -8 || x > -1 ? beamLine : x < -6 ? pale(at(beam, 0), 0.3) : x > -3 ? at(beam, 1) : at(beam, 0)), undefined, 1, true); return crisp(px, { corner: false, calm: 0.08 }); }
  px.slab(-8, -3, 15, ROOM_H + 6, 0, (x) => (x < -7 || x > 6 ? beamLine : x < -4 ? pale(at(beam, 0), 0.35) : x < 2 ? at(beam, 0) : at(beam, 1)), undefined, 1, true);
  // Đầu hồi: rãnh phào, lam gỗ, rồi nẹp đồng.
  if (s.level === 1) weather(px, -7, 0, 13, ROOM_H, 3, 1);
  if (s.level >= 11 && s.level < 13) for (const x of [-4, 1]) px.rect(x, 8, 1, ROOM_H - 16, at(beam, 2));
  if (s.level >= 13) px.part(INK_SOFT, (p) => { for (let k = 0; k < 3; k++) p.slab(-6 + k * 4, 6, 2.6, ROOM_H - 14, 0.6, at(PAL.lam_go, k === 0 ? 0 : 1)); });
  if (s.level >= 17) for (const y of [4, ROOM_H - 8]) px.slab(-8, y, 15, 3, 0.6, at(PAL.dong_vang, 0), at(PAL.dong_vang, 3), 0.5);
  return crisp(px, { corner: false, calm: 0.08 });
}
/** Bề ngang mỗi đoạn hành lang lặp lại. */
export const WALK_TILE = 240;
/** Mặt hành lang chạy dọc trước các phòng, nối liền các cầu thang; Tầng 1 đặt trên bệ đá sát vỉa hè. */
export function paintWalkway(ground: boolean, s: Site = CLASSIC): Px {
  const px = finePx(WALK_TILE, SLAB), deep = WALKWAY, W = WALK_TILE;
  // Mặt sàn gạch bo góc: sát phòng khuất sáng, càng ra ngoài càng sáng.
  floorOf(px, 0, 0, W, deep, [0, 10, 23, deep + 1], 24, s, 3, 10);
  px.rect(0, 0, W, 0.5, INK_SOFT); for (const [d, a] of [[1.5, 0.2], [3, 0.14], [6, 0.08]] as const) px.tintRect(0, 0, W, d, 0x4a4456, a);
  if (ground) {
    const b = s.base;
    if (s.level > 0) {
      // Móng Tầng 1 theo giai đoạn: gạch mộc, xi măng có gờ, gạch thẻ, đá hoa cương, granite.
      px.slab(0, deep, W, EDGE, 0, s.baseKind === 'gach_moc' ? bricks(0, deep, b, 12, 4) : s.baseKind === 'gach_the' ? bricks(0, deep + 3, b, 10, 4) : s.baseKind === 'da' ? stonework(0, deep + 3, b, 24, 8) : (_, y) => (y > SLAB - 3 ? at(b, 2) : at(b, 1)), undefined, 1, true);
      if (s.level === 2) for (const x of [38, 150]) px.slab(x, deep + 3, 26, 6, 2, at(b, 0));
      if (s.level >= 3) px.rect(0, deep, W, 3, (_, y) => (y < deep + 2 ? CREAM : at(b, 0)));
      if (s.level >= 17) px.rect(0, deep + 2.5, W, 1, at(PAL.dong_vang, 1));
      px.rect(0, deep, W, 0.5, INK_SOFT); px.rect(0, SLAB - 0.5, W, 0.5, INK_SOFT);
      return crisp(px, { corner: false, calm: 0.08 });
    }
    // Bệ đá: gờ trên tròn cạnh, thân xếp đá bo góc.
    px.slab(0, deep, W, EDGE, 0, F.brickwork(0, deep + 2.5, 24, 6, 0xb5aea2, (c, k) => mixHex(R.stone[0], R.stone[1], hash2(((c % 10) + 10) % 10, k, 5))), undefined, 1, true); px.rect(0, deep, W, 3, (_, y) => (y < deep + 2 ? 0xfbf8f0 : R.stone[0])); px.rect(0, deep, W, 0.5, INK_SOFT); px.rect(0, SLAB - 0.5, W, 0.5, INK_SOFT);
    return crisp(px, { corner: false, calm: 0.08 });
  }
  // Gờ sàn sơn xanh cùng màu gờ mái, mép trên bắt sáng.
  px.slab(0, deep, W, EDGE, 0, (_, y) => (y < deep + 0.6 || y > SLAB - 0.6 ? s.beamLine : y < deep + 2.4 ? pale(at(s.beam, 0), 0.45) : y < SLAB - 2.4 ? at(s.beam, 0) : at(s.beam, 1)), undefined, 1, true);
  if (s.level === 1) weather(px, 0, deep + 1, W, EDGE - 2, 9, 1);
  if (s.level >= 17) { px.rect(0, deep + 3, W, 1, at(PAL.dong_vang, 0)); px.rect(0, SLAB - 3, W, 1, at(PAL.dong_vang, 1)); }
  return crisp(px, { corner: false, calm: 0.08 });
}
/** Lan can hành lang: trụ vuông cách đều, tay vịn dày, vẽ đè lên người đi phía sau. */
export const RAIL_H = 24;
/** `pots`: từ Cấp 10 treo chậu hoa đều trên lan can, trừ khi trường đã tự mua giỏ hoa treo. */
export function paintHallRail(s: Site = CLASSIC, pots = false): Px {
  const px = finePx(WALK_TILE, RAIL_H), W = WALK_TILE, { kind, iron, top } = s.rail;
  if (kind === 'ri') {
    // Lan can cũ: thanh gỗ và sắt rỉ, vài song cong hoặc đã mất; Cấp 2 sơn dặm lại một màu.
    px.part(at(iron, 3), (p) => { for (let k = 0; k < W; k += 60) for (let i = 1; i < 6; i++) { const lost = s.level === 1 && hash2(k, i, 4) > 0.78, x = k + 2 + i * 10; if (!lost) p.curve([[x, 4], [x + (s.level === 1 ? (hash2(i, k, 6) - 0.5) * 3 : 0), 13], [x, RAIL_H - 2]], at(iron, i % 2 ? 0 : 1), 1.6); } p.rect(-4, RAIL_H - 4, W + 8, 1.5, at(iron, 1)); });
    for (let x = 0; x <= W; x += 60) px.part(INK, (p) => p.slab(x, 3, 6, RAIL_H - 4, 1, s.level === 1 ? (_, y) => (Math.floor(y / 5) % 2 ? at(PAL.go, 1) : at(PAL.go, 2)) : plasterFill(x, 6, s), undefined, 1, true));
    px.part(INK, (p) => p.slab(-4, 1, W + 8, 3.6, 1.2, (x, y) => (y < 2.3 ? pale(top, 0.2) : s.level === 1 && smoothNoise(x / 9, 1, 8) > 0.6 ? at(PAL.ri_sat, 1) : top), undefined, 1, true));
    return crisp(px, { corner: false });
  }
  const metal = kind === 'sat' ? iron : PAL.inox;
  if (kind === 'kinh') {
    // Kính cường lực trong nhẹ: vẫn thấy người phía sau, chỉ có vệt sáng chéo và nẹp nhôm.
    for (let k = 0; k < W; k += 60) {
      px.slab(k + 7, 5, 52, RAIL_H - 8, 0.6, null, at(PAL.inox, 2), 0.5);
      px.tintRect(k + 8, 6, 50, RAIL_H - 10, at(PAL.kinh, 0), 0.34);
      px.tintPoly([[k + 20, 6], [k + 27, 6], [k + 17, RAIL_H - 4], [k + 10, RAIL_H - 4]], CREAM, 0.5); px.tintPoly([[k + 31, 6], [k + 33, 6], [k + 23, RAIL_H - 4], [k + 21, RAIL_H - 4]], CREAM, 0.5);
    }
    px.part(INK_SOFT, (p) => rod(p, -4, RAIL_H - 4, W + 8, 2, metal));
  } else px.part(at(metal, 2), (p) => {
    for (let k = 0; k < W; k += 60) for (let i = 1; i < 6; i++) rod(p, k + 3 + i * 10 - 1, 4, 2, RAIL_H - 5, metal);
    rod(p, -4, RAIL_H - 4, W + 8, 2, metal);
    if (kind === 'inox') rod(p, -4, 10, W + 8, 1.6, metal);
  });
  // Vệt phản sáng chéo trên inox.
  if (kind === 'inox') for (let k = 0; k < W; k += 60) for (const d of [16, 40]) px.tintPoly([[k + d + 4, 4], [k + d + 7, 4], [k + d + 1, RAIL_H - 2], [k + d - 2, RAIL_H - 2]], CREAM, 0.55);
  for (let x = 0; x <= W; x += 60) {
    px.part(INK, (p) => p.slab(x, 3, 6, RAIL_H - 4, kind === 'kinh' ? 0.8 : 1.6, s.level >= 16 ? (i) => at(PAL.granite, i < x + 2 ? 0 : 1) : plasterFill(x, 6, s), undefined, 1, true));
    if (s.level >= 6 && s.level < 13) px.slab(x - 0.5, 4.5, 7, 1.5, 0.6, s.gloss, at(s.wall, 3), 0.25);
  }
  px.part(INK, (p) => p.slab(-4, 1, W + 8, 3.6, 1.7, (_, y) => (y < 2.3 ? pale(top, 0.55) : s.level === 0 ? R.steelBlue[0] : kind === 'sat' && s.level < 6 ? top : s.level >= 17 ? at(PAL.dong_vang, 1) : at(metal, 0)), undefined, 1, true));
  if (pots) for (const x of [33, 153]) { px.part(INK, (p) => p.slab(x - 7, 9, 14, 6, 1.4, (_, y) => at(PAL.gach_tau, y < 10.5 ? 0 : 1), undefined, 1, true)); clump(px, [[x, 8, 8, 4]], R.leaf, x, { accent: [0xf7c1d2, 0xfbe997, 0xfaf7f0], accentRate: 0.4 }); }
  return crisp(px, { corner: false });
}
/** Dải chạy dọc gờ sàn mỗi tầng: diềm ngói đỏ (Cấp 7–12), bồn cây âm tường dây rủ (Cấp 16 trở đi). */
export const EAVE = { h: 14 } as const;
export function paintEave(s: Site): Px {
  const px = finePx(WALK_TILE, EAVE.h), W = WALK_TILE;
  if (s.level < 13) px.part(INK_SOFT, (p) => p.slab(-3, 1, W + 6, 12, 0, (x, y) => { const u = (((x % 8) + 8) % 8) - 4; return y > 8.5 + Math.sqrt(Math.max(0, 16 - u * u)) * 0.7 ? null : y < 3 ? pale(at(s.tile, 0), 0.25) : tiles(0, 1, s.tile, 8)(x, y); }, undefined, 1, true));
  else for (let x = 0; x < W; x += 2) {
    const long = 3 + Math.floor(hash2(x >> 1, 3, 6) * hash2(x >> 3, 5, 6) * 11);
    for (let y = 0; y < long; y++) px.rect(x + (y % 3 === 1 ? 1 : 0), y, 2, 1, at(PAL.la, y === 0 ? 0 : y > long - 2 ? 2 : 1));
    if (hash2(x, 9) > 0.9) px.rect(x, long - 1, 2, 2, x % 4 ? 0xfac3c8 : 0xfbe997);
  }
  return crisp(px, { corner: false });
}
/** Hàng cờ đuôi nheo cắm trên lan can tầng cao nhất từ Cấp 12. */
export function paintPennants(s: Site): Px {
  const px = finePx(WALK_TILE, 30);
  for (let x = 32; x < WALK_TILE; x += 60) px.part(INK, (p) => { rod(p, x, 4, 1.6, 26, s.level >= 17 ? PAL.dong_vang : PAL.inox); p.poly([[x + 1.6, 5], [x + 17, 8.5], [x + 1.6, 14]], (_, j) => (x % 120 === 32 ? (j < 8.5 ? at(PAL.co_do, 0) : at(PAL.co_do, 1)) : j < 8.5 ? CREAM : 0xfbe997)); });
  return crisp(px, { corner: false });
}
/** Lối từ vỉa hè lên hành lang trước cổng phụ: hai trụ kết thúc lan can và dốc bê tông trùm qua bệ đá. */
export const RAMP = { w: 84, h: RAIL_H + EDGE + 4 } as const;
export function paintRamp(s: Site = CLASSIC): Px {
  const { w, h } = RAMP, px = finePx(w, h), top = RAIL_H - 2;
  px.poly([[7, top], [w - 7, top], [w - 2, h - 1], [2, h - 1]], (x, y) => F.wash([CREAM, at(s.level ? s.base : R.stone, 0), at(s.level ? s.base : R.stone, 1)], 0.15 + (y - top) / 34, x, y), INK);
  for (let y = top + 4; y < h - 2; y += 4) px.slab(9, y, w - 18, 0.75, 0.3, R.stone[2]);
  for (const x of [0, w - 7]) { px.part(INK, (p) => p.slab(x + 1, 3, 5, RAIL_H - 4, 1.6, plasterFill(x, 7, s), undefined, 1, true)); px.part(INK, (p) => p.slab(x, 1, 7, 3.6, 1.7, 0xfffdf6)); }
  return crisp(px, { corner: false });
}
/** Lan can hai đầu hồi hành lang: chạy dọc mép sàn từ chân tường ra trụ góc. Nhìn dọc theo tay vịn nên song sắt chỉ lộ một dải ở mặt trong. Hình vẽ cho đầu bên phải. */
export const RAIL_END = { w: 10, h: WALKWAY + RAIL_H - 2 } as const;
export function paintRailEnd(s: Site = CLASSIC): Px {
  const { w, h } = RAIL_END, px = finePx(w, h), tall = RAIL_H - 1, deep = h - tall, l = w - 6, iron = s.rail.iron, floor = s.level ? at(s.floor, 1) : R.floorGrey[1];
  // Mặt trong: thanh chân song và các song sắt lần lượt lùi vào sát tường.
  px.rect(l - 3, 4, 3, h - 5, floor); px.rect(l - 3.5, 4, 1, h - 5, at(iron, 2)); px.rect(l - 4, 4, 0.5, h - 5, INK_SOFT);
  for (let y = 6; y < h - 4; y += 5) { px.rect(l - 2.5, y, 2.5, 1.5, at(iron, 1)); px.rect(l - 2.5, y + 1.5, 2.5, 0.5, INK_SOFT); }
  // Mặt trên của tay vịn.
  px.rect(l, 0, 6, deep + 2, INK); px.rect(l + 1, 1, 1.5, deep + 1, at(iron, 0)); px.rect(l + 2.5, 1, 2.5, deep + 1, at(iron, 1));
  // Đầu trụ giữa quãng và trụ góc.
  px.slab(l, Math.round(deep / 2) - 3, 6, 5, 2, 0xfffdf6, INK);
  px.slab(l, deep, 6, tall, 2, plasterFill(l, 6, s), INK, 1, true);
  return crisp(px, { corner: false });
}

/** Bề ngang mỗi đoạn mái lặp lại. */
export const ROOF_TILE = 320;
export const ROOF_ART_H = 200;
/** Dòng của mép trên gờ mái trong mọi hình mái. */
const RY = 164;
function terrace(px: Px, x0: number, x1: number, s: Site): void {
  const back = RY - 58;
  floorOf(px, x0, back + 14, x1 - x0, 44, [0, 14, 30, 45], 32, s, 7, 10);
  px.slab(x0, back, x1 - x0, 14, 0, (_, y) => (y < back + 2 ? s.gloss : y > back + 12 ? at(s.wall, 1) : at(s.wall, 0)), undefined, 1, true); px.rect(x0, back, x1 - x0, 0.5, INK_SOFT); px.rect(x0, back + 14, x1 - x0, 0.5, INK_SOFT); px.tintRect(x0, back + 14, x1 - x0, 3, 0x4a4456, 0.14);
}
/** Gờ mái mặt trước theo cấp: mái ngói dốc, gờ bê tông phẳng, mái giật cấp xanh than, viền đồng. */
function eaves(px: Px, x0: number, x1: number, s: Site): void {
  const w = x1 - x0, n = s.level, lay = tiles(0, RY + 3, s.tile, 8, n === 1, n === 2);
  if (s.roof === 'ngoi') {
    px.slab(x0, RY, w, 30, 0, (x, y) => { const u = (((x % 8) + 8) % 8) - 4; return y < RY + 0.6 ? at(s.tile, 4) : y < RY + 3.4 ? pale(at(s.tile, 0), 0.3) : y < RY + 22 + Math.sqrt(Math.max(0, 16 - u * u)) * 0.7 ? lay(x, y) : y > RY + 29.4 ? s.beamLine : at(s.beam, 0); }, undefined, 1, true);
    // Máng xối tôn cũ của Cấp 2, phào chỉ kem từ Cấp 8.
    if (n === 2) px.slab(x0, RY + 23, w, 4, 0, (x, y) => (y < RY + 24.5 ? at(PAL.inox, 1) : smoothNoise(x / 12, 2, 5) > 0.62 ? at(PAL.ri_sat, 0) : at(PAL.inox, 2)), INK_SOFT, 0.5, true);
    if (n >= 8) for (const y of [RY + 26.5, RY + 28.5]) px.rect(x0, y, w, 1, CREAM);
    return;
  }
  const flat = s.roof === 'phang', c = flat ? PAL.hien_dai : PAL.xanh_than;
  px.slab(x0, RY, w, 30, 0, (x, y) => {
    const v = y - RY, seam = (((x % 24) + 24) % 24) < 0.8;
    if (v < 0.6 || v > 29.4) return at(c, 4);
    if (flat) return v < 3 ? CREAM : v < 20 ? (seam ? at(c, 2) : at(c, 0)) : v < 22 ? at(PAL.granite, 2) : at(PAL.granite, 1);
    // Ba bậc xanh than, bậc nào cũng có một nẹp kim loại sáng.
    const k = v % 10;
    return k < 1.4 ? at(n >= 17 ? PAL.dong_vang : PAL.inox, 0) : k < 2.2 ? at(c, 3) : seam ? at(c, 2) : v < 10 ? pale(at(c, 0), 0.12) : v < 20 ? at(c, 0) : at(c, 1);
  }, undefined, 1, true);
}
const parapet = (px: Px, x0: number, x1: number, s: Site) => {
  if (s.level > 0) { eaves(px, x0, x1, s); return; }
  // Gờ mái xanh có hàng ô tròn và diềm lượn sóng dưới cùng.
  px.slab(x0, RY, x1 - x0, 30, 0, (x, y) => { const a = (((x - 10) % 20) + 20) % 20 - 10, d = Math.hypot(a, y - RY - 14); return y < RY + 0.6 || y > RY + 29.4 ? 0x5a7f66 : y < RY + 3.4 ? pale(R.green[0], 0.5) : y < RY + 4.2 ? R.green[2] : d < 1.4 ? 0xfff3cf : d < 4.6 ? pale(R.green[0], 0.3) : d < 5.4 ? R.green[1] : y > RY + 25 + Math.abs(Math.sin((x / 10) * Math.PI)) * 2 ? R.green[1] : R.green[0]; }, undefined, 1, true);
};
/** Đoạn mái lặp: sân thượng, lan can sau; từ Cấp 8 có thêm pin mặt trời. */
export function paintRoofTile(solar: boolean, s: Site = CLASSIC): Px {
  const px = finePx(ROOF_TILE, ROOF_ART_H);
  railing(px, 0, RY - 76, ROOF_TILE, 20, 10, s.level ? s.rail.iron : R.steelBlue, s.rail.kind === 'kinh');
  terrace(px, 0, ROOF_TILE, s);
  // Giàn lam gỗ và cây xanh từ Cấp 18, vườn mái ở Cấp 20.
  if (s.level >= 18) { const x = 256; px.part(INK, (p) => { for (const d of [0, 44]) p.slab(x + d, RY - 70, 3, 58, 1, at(PAL.lam_go, 2)); for (let k = 0; k < 6; k++) p.slab(x - 5 + k * 9.6, RY - 75, 3, 9, 0.8, at(PAL.lam_go, k % 2 ? 0 : 1)); p.slab(x - 7, RY - 70, 61, 3.4, 1, at(PAL.lam_go, 0)); }); clump(px, [[x + 6, RY - 72, 12, 6], [x + 36, RY - 73, 14, 6], [x + 48, RY - 64, 6, 9]], R.leaf, 23, { accent: [0xf7c1d2, 0xde789d], accentRate: 0.3 }); }
  if (s.level >= 20) { px.part(INK, (p) => p.slab(4, RY - 20, 32, 12, 2, stonework(4, RY - 20, PAL.granite, 11, 6), undefined, 1, true)); clump(px, [[12, RY - 23, 11, 7], [27, RY - 25, 12, 9]], R.leaf, 41, { accent: [0xfbe997, 0xf7c1d2], accentRate: 0.35 }); }
  if (solar) for (let i = 0; i < 4; i++) {
    const x = 40 + i * 52; px.part(INK, (p) => p.curve([[x + 38, RY - 56], [x + 45, RY - 12]], R.metal[2], 2));
    px.part(INK, (p) => p.polyFine(roundCorners([[x, RY - 62], [x + 34, RY - 62], [x + 50, RY - 14], [x + 14, RY - 14]], 2.5), (a, b) => { const v = b - RY + 62, u = a - v * 0.292 - x, e = Math.min(u, 35 - u, v, 48 - v), cu = ((u % 11.6) + 11.6) % 11.6, cv = ((v % 12) + 12) % 12; return e < 1.2 ? 0xe6ecef : cu < 0.7 || cv < 0.7 ? 0xb9d6f0 : (u + v * 0.6) % 40 < 6 ? 0x8fb4de : F.wash([0x7fa6d6, 0x628cc2, 0x4f78ae], (u + v) / 90, a, b); }));
  } else if (s.level === 1) { for (const [x, y] of [[70, 30], [190, 18], [236, 38]] as const) for (let k = -2; k <= 2; k++) px.curve([[x, RY - y], [x + k * 2, RY - y - 5 + Math.abs(k)]], at(PAL.la, k % 2 ? 1 : 0), 1); } else { plant(px, 70, RY - 22, 1, R.brick, 4); plant(px, 236, RY - 24, 0.85, R.steelBlue, 6); }
  parapet(px, 0, ROOF_TILE, s);
  return crisp(px, { corner: false });
}
/** Đầu mái phía sân: tum cầu thang, bồn nước, chậu cây và ghế. Gốc đặt ở mép trái hành lang trừ 16. */
export const ROOF_HEAD = 640;
export function paintRoofHead(s: Site = CLASSIC): Px {
  const px = finePx(ROOF_HEAD + 16, ROOF_ART_H), ry = RY;
  px.ox = 16;
  const back = ry - 58;
  const { wall, beam } = s, old = s.level > 0 && s.level < 8;
  railing(px, 150, back - 18, ROOF_HEAD - 150, 20, 10, s.level ? s.rail.iron : R.steelBlue, s.rail.kind === 'kinh');
  terrace(px, 134, ROOF_HEAD, s);
  px.poly([[140, back], [160, back], [160, ry], [-4, ry]], (x, y) => F.wash([pale(at(s.floor, 0), 0.1), at(s.floor, 0), at(s.floor, 1)], 0.6 - (y - back) / 110, x, y));
  px.part(INK, (p) => { p.poly([[131, ry - 108], [152, ry - 122], [152, ry - 18], [131, ry]], at(wall, 2)); p.slab(6, ry - 110, 128, 112, 2.4, (x, y) => (x < 10 ? s.gloss : y > ry - 14 ? at(wall, 1) : at(wall, 0)), undefined, 1, true); });
  if (s.level === 1 || s.level === 2) weather(px, 12, ry - 104, 116, 96, 5, s.level === 1 ? 1 : 2);
  if (s.level === 0 || s.level >= 13) px.part(INK, (p) => { p.poly(roundCorners([[0, ry - 120], [136, ry - 120], [160, ry - 140], [28, ry - 140]], 3), 0xf3efe6); p.poly(roundCorners([[134, ry - 121], [160, ry - 140], [160, ry - 124], [134, ry - 106]], 2), at(beam, 2)); p.slab(-2, ry - 122, 139, 16, 3, (_, y) => (y < ry - 119 ? pale(at(beam, 0), 0.45) : y > ry - 109 ? at(beam, 1) : at(beam, 0)), undefined, 1, true); });
  else px.part(INK, (p) => p.polyFine([[-6, ry - 104], [22, ry - 142], [146, ry - 142], [160, ry - 124], [140, ry - 104]], tiles(0, ry - 142, s.tile, 9, s.level === 1, s.level === 2)));
  px.part(INK, (p) => p.slab(87, ry - 77, 34, 78, 3, 0xfffaea)); px.slab(90, ry - 74, 28, 75, 2.6, (x) => (x < 92 ? pale(at(gateIron(s), 0), 0.3) : at(gateIron(s), 0)), at(gateIron(s), 3), 0.5, true); px.slab(94, ry - 69, 20, 24, 3, 0xd3eef6, R.steelBlue[2], 0.5); px.slab(94, ry - 38, 20, 30, 3, null, R.steelBlue[1], 1); px.slab(112, ry - 42, 2.4, 7, 1.2, 0xfbd266);
  px.part(INK, (p) => p.slab(82, ry - 84, 44, 7, 3.2, (_, y) => (y < ry - 81.6 ? pale(at(beam, 0), 0.45) : at(beam, 0)), undefined, 1, true)); px.part(INK, (p) => p.slab(64, ry - 60, 16, 12, 3.4, 0xfff3cf)); F.star(px, 72, ry - 53.6, 3.4, 0xf6b93b);
  px.part(INK, (p) => p.slab(22, ry - 78, 30, 30, 4, 0xfffaea)); px.slab(25, ry - 75, 24, 24, 2.4, (x, y) => F.outdoors(x - 25, y - ry + 75, 24, 24, 'sky'), undefined, 1, true); px.rect(36.5, ry - 75, 1, 24, 0xfffaea); px.rect(25, ry - 65, 24, 1, 0xfffaea);
  // Trước Cấp 8 dùng bể nước xi măng thấp; Cấp 8 lên bồn inox.
  const tx = 196; shadow(px, tx, ry - 24, 26, 6);
  if (old) { block(px, tx - 26, ry - 24, 44, 30, 10, PAL.xi_mang, 8); px.part(INK, (p) => p.curve([[tx + 20, ry - 44], [tx + 27, ry - 42], [tx + 27, ry - 20]], at(PAL.inox, 2), 2)); }
  else {
  px.part(INK, (p) => { p.curve([[tx - 16, ry - 38], [tx - 20, ry - 22]], R.metal[2], 2.4); p.curve([[tx + 16, ry - 38], [tx + 20, ry - 22]], R.metal[2], 2.4); p.curve([[tx, ry - 38], [tx, ry - 22]], R.metal[2], 2); p.curve([[tx - 20, ry - 88], [tx - 29, ry - 86], [tx - 30, ry - 76], [tx - 30, ry - 20]], R.metal[1], 2); });
  px.part(INK, (p) => { p.slab(tx - 5, ry - 106, 11, 8, 2.6, R.metal[1]); p.slab(tx - 21, ry - 101, 43, 65, 8, (x, y) => { const u = (x - tx + 21) / 43; return Math.abs(((y - ry + 101) % 14) - 13) < 0.8 ? R.metal[1] : u < 0.14 ? 0xe6ecef : u < 0.4 ? 0xffffff : u < 0.75 ? R.metal[0] : mixHex(R.metal[0], R.metal[1], 0.7); }, undefined, 1, true); });
  }
  for (const [i, dx] of [246, 278, 310, 340].entries()) plant(px, dx, ry - 24, [0.8, 1.15, 1.2, 0.8][i], [R.steelBlue, R.brick, R.brick, R.steelBlue][i], i + 2);
  px.part(INK, (p) => { for (const x of [486, 561]) p.slab(x, ry - 32, 5, 12, 2, R.wood[2]); p.slab(480, ry - 40, 92, 9, 3.6, (_, y) => (y < ry - 37.6 ? pale(R.wood[0], 0.3) : R.wood[1]), undefined, 1, true); });
  parapet(px, -16, ROOF_HEAD, s); px.rect(-16, RY, 1, 30, INK);
  return crisp(px, { corner: false });
}
/** Lan can trước của sân thượng, vẽ đè lên người đứng trên mái. */
export function paintRoofRail(s: Site = CLASSIC): Px {
  const px = finePx(ROOF_TILE, 24);
  railing(px, 0, 1, ROOF_TILE, 22, 10, s.level ? s.rail.iron : R.steelBlue, s.rail.kind === 'kinh');
  return crisp(px, { corner: false });
}
export const ROOF_BASE = RY;


/** Trụ vôi ngăn giữa hai phòng: đầu trụ và chân trụ loe tròn, thân có vệt nắng. */
export function paintPillar(s: Site = CLASSIC): Px {
  const px = finePx(11, ROOM_H + 2);
  px.slab(0, 0, 11, ROOM_H + 2, 0, (x) => (x < 1 || x > 9.9 ? INK_SOFT : x < 3 ? s.gloss : x < 7 ? at(s.wall, 0) : at(s.wall, 1)), undefined, 1, true);
  if (s.level === 1 || s.level === 2) weather(px, 1, 4, 9, ROOM_H - 10, 13, s.level === 1 ? 1 : 2);
  if (s.level >= 11 && s.level < 13) for (const x of [3.5, 6.5]) px.rect(x, 10, 1, ROOM_H - 24, at(s.wall, 2));
  if (s.level >= 13) px.slab(4, 12, 3, ROOM_H - 26, 0.6, at(s.level >= 17 ? PAL.dong_vang : PAL.lam_go, s.level >= 17 ? 0 : 1), at(s.level >= 17 ? PAL.dong_vang : PAL.lam_go, 3), 0.5);
  px.part(INK_SOFT, (p) => { for (const [y, h] of [[2, 6], [ROOM_H - 9, 9]] as const) p.slab(0.5, y, 10, h, 2.4, (_, j) => (j < y + 1.6 ? CREAM : s.level ? at(s.beam, 0) : 0xfdeecb), undefined, 1, true); });
  return crisp(px, { corner: false });
}
