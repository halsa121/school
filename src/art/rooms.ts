import type { RoomLevel, RoomTypeId } from '../types';
import { CLASS_SEATS, DESK_W, SHED_DOOR, SLOT_WIDTH, classroomDesks } from '../engine/worldLayout';
import * as F from './furniture';
import { INK, INK_SOFT, R } from './ramps';
import { soften } from './soften';
import * as New from './roomsNew';
import { Px, ditherRamp, finePx, foliage, hash2, mixHex, type Hex, type Pt, type Ramp } from './px';

/** Đồ đạc cần xếp lớp trước / sau nhân vật theo `baseline`. */
export interface Prop {
  sprite: Px;
  x: number;
  y: number;
  baseline: number;
}
export interface Fixture {
  kind: 'fan' | 'wall_fan' | 'screen' | 'steam';
  x: number;
  y: number;
}
export interface RoomArt {
  base: Px;
  props: Prop[];
  fixtures: Fixture[];
}

const H = F.ROOM_H;
/** Ba đời nội thất: bậc 1–3, 4–6 (phòng học 4–7) và từ bậc 7 (phòng học từ bậc 8). */
type Era = 1 | 2 | 3;
export type Painter = (px: Px, w: number, lv: Era, art: RoomArt, level: RoomLevel) => void;

export function prop(art: RoomArt, x: number, y: number, w: number, h: number, baseline: number, draw: (p: Px) => void): void {
  const sprite = finePx(w, h);
  sprite.ox = -x;
  sprite.oy = -y;
  draw(sprite);
  sprite.ox = 0;
  sprite.oy = 0;
  art.props.push({ sprite, x, y, baseline });
}

/** Màu tường, chân tường và sàn của một loại phòng qua ba đời nội thất. */
interface Theme {
  walls: readonly [Ramp, Ramp, Ramp];
  accents: readonly [Ramp, Ramp, Ramp];
  floors: readonly [Ramp, Ramp, Ramp];
  /** Phòng ướt lát đá thay cho sàn gỗ và không trải thảm. */
  wet?: boolean;
}
const faded = (ramp: Ramp): Ramp => ramp.map((c) => mixHex(c, 0x9b8a6c, 0.24)) as unknown as Ramp;

/**
 * Vỏ phòng theo bậc: 1 tường nứt sàn xi măng · 2 trát lại, lát gạch · 3 sơn chân tường · 4 ốp gạch, sàn ô cờ ·
 * 6 trần thạch cao · 7 ốp gỗ, sàn gỗ hoặc đá · 8 đèn hắt · 9 giấy dán tường, thảm · 10 sàn đá hoa, viền vàng, đèn chùm.
 */
export function shell(px: Px, w: number, era: Era, level: RoomLevel, t: Theme): void {
  const wall = t.walls[era - 1] as Ramp, accent = t.accents[era - 1] as Ramp, floor = t.floors[era - 1] as Ramp;
  if (level === 1) F.roomShell(px, w, faded(wall), R.cement, 'cement', 0.8);
  else F.roomShell(px, w, wall, level === 10 ? MARBLE : floor, level === 10 || (era === 3 && t.wet) ? 'marble' : era === 1 ? 'tile' : era === 2 ? 'check' : 'wood');
  if (level === 2) px.rect(F.INSET + 1, 88, w - F.INSET * 2 - 1, 3, accent[2] as Hex);
  if (level === 3) F.wainscot(px, w, accent, 'paint');
  if (level >= 4) F.wainscot(px, w, accent, era === 2 || t.wet ? 'tile' : 'panel', era === 2 ? 27 : 33);
  if (level >= 5) {
    // Dải hoa văn chạy ngang trên tường.
    px.rect(F.INSET + 1, 26, w - F.INSET * 2 - 1, 7, accent[1] as Hex); px.rect(F.INSET + 1, 25, w - F.INSET * 2 - 1, 1, accent[3] as Hex); px.rect(F.INSET + 1, 33, w - F.INSET * 2 - 1, 1, accent[3] as Hex);
    for (let x = F.INSET + 4; x < w - F.INSET - 4; x += 8) { px.rect(x, 28, 3, 3, 0xfff6e0); px.dot(x + 1, 29, accent[4] as Hex); }
  }
  if (level >= 9 && t.wet) F.mat(px, w, accent);
  if (level >= 9) {
    // Giấy dán tường hoa văn chìm.
    for (let y = 30; y < 60; y++) for (let x = F.INSET + 2; x < w - F.INSET - 1; x++) { const i = x % 16, j = (y + (Math.floor(x / 16) % 2) * 8) % 16; if (Math.abs(i - 8) + Math.abs(j - 8) === 4 || (i === 8 && j === 8)) px.tint(x, y, accent[2] as Hex, 0.45); }
    if (!t.wet) F.carpet(px, w, accent === R.woodDark || accent === R.wood ? R.red : accent);
  }
  if (level >= 6) F.ceiling(px, w, level >= 8 ? mixHex(accent[0] as Hex, 0xffe9a8, 0.6) : null);
  else if (level === 1) F.bareBulb(px, Math.round(w * 0.3));
  else { F.tubeLight(px, Math.round(w * 0.2) - 6); F.tubeLight(px, Math.round(w * 0.8) - 28); }
  if (level === 10) {
    for (const x of [F.INSET + 1, w - F.INSET - 7]) { px.rect(x, 14, 6, 85, (i) => (i === x + 1 ? R.gold[0] : i === x + 5 ? R.gold[3] : R.gold[1])); px.box(x - 1, 14, 8, 5, R.gold[0], R.gold[3]); }
    px.rect(F.INSET, 14, w - F.INSET * 2, 2, R.gold[1]); px.rect(F.INSET, 16, w - F.INSET * 2, 1, R.gold[3]);
    F.chandelier(px, Math.round(w * 0.22)); F.chandelier(px, Math.round(w * 0.8));
  }
}
const MARBLE: Ramp = [0xfdfaf2, 0xf0ebdf, 0xdfd6c4, 0xc7b99f, 0xa8967a];

const phongHoc: Painter = (px, w, era, art, level) => {
  shell(px, w, era, level, { walls: [R.wallYellow, R.wallCream, R.wallWhite], accents: [R.wallMint, R.green, R.woodPale], floors: [R.floorTeal, R.floorTan, R.woodPale] });
  // Bảng: bảng đen cũ, bảng chống lóa, rồi bảng tương tác.
  if (level === 1) {
    px.box(89, 38, 130, 31, R.woodDark[2], INK); px.box(92, 41, 124, 25, (i, j) => ditherRamp([0x4a4f52, 0x3a3f43, 0x2e3236], 0.3 + hash2(i >> 2, j >> 1, 5) * 0.5, i, j), INK);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 124 * (0.42 - (r % 2) * 0.12); i++) if (hash2(i >> 1, r, 11) > 0.4) px.dot(98 + i, 46 + r * 6, 0xc9cbc6);
    px.rect(180, 45, 26, 15, (i, j) => (hash2(i, j, 4) > 0.6 ? 0x6b7073 : null)); px.box(102, 66, 12, 3, 0xf3f5f7, INK_SOFT);
  } else F.blackboard(px, 92, 41, 124, 25, level >= 9);
  if (level >= 2 && level < 9) px.rect(89, 68, 130, 1, R.metal[0]);
  if (level >= 9) { px.box(216, 46, 6, 16, R.plastic[1], INK); px.box(86, 46, 6, 16, R.plastic[1], INK); px.rect(150, 67, 8, 2, 0x55d06a); }
  F.poster(px, 50, 36, 22, 30, 'calendar');
  F.poster(px, 228, 38, 36, 27, 'notice');
  F.sideWindow(px, w, 'right', 0.12, 0.86, 26, 74, 'tree', level < 4);
  px.poly(F.wallQuad(w, 'left', 0.2, 0.85, 26, 66), era === 3 ? R.woodPale[1] : R.board[2], INK);
  px.path(F.wallQuad(w, 'left', 0.2, 0.85, 26, 66), R.wood[2], 2, true);
  // Quạt trần theo phòng từ đầu tới khi có điều hòa.
  if (level < 6) art.fixtures.push({ kind: 'fan', x: 236, y: 14 }, ...(level >= 3 ? [{ kind: 'fan' as const, x: 72, y: 14 }] : []));
  else F.aircon(px, 244, 20, 30);
  if (level >= 5) art.fixtures.push({ kind: 'wall_fan', x: 40, y: 27 }, ...(level < 8 ? [{ kind: 'wall_fan' as const, x: 268, y: 27 }] : []));
  if (level >= 3 && level < 8) {
    // Bình nước uống và tủ thuốc nhỏ.
    px.box(256, 76, 13, 30, R.white[1], INK); px.part(INK, (p) => p.poly([[257, 76], [268, 76], [267, 63], [258, 63]], R.blue[0])); px.rect(259, 84, 2, 3, 0xdc4a3a); px.rect(264, 84, 2, 3, 0x4077ab);
  }
  if (level >= 3) { px.box(30, 70, 15, 15, 0xffffff, INK_SOFT); px.rect(36, 72, 3, 10, 0xdc4a3a); px.rect(33, 75, 9, 3, 0xdc4a3a); }
  if (level >= 4) {
    // Tủ sách tự quản và rèm cửa.
    F.bookcase(px, 222, 105, 32, 34, era === 3 ? R.woodPale : R.wood, 4, 3);
    const curtain = level === 4 ? R.green : era === 2 ? R.leafCool : level === 10 ? R.gold : R.blue;
    for (const [u0, u1] of [[0.08, 0.26], [0.74, 0.94]] as const) px.poly(F.wallQuad(w, 'right', u0, u1, 22, 80), (x) => (x % 3 === 0 ? curtain[2] : curtain[1]) as Hex, INK);
  }
  if (level === 7 || level === 8) {
    // Màn chiếu kéo xuống che một phần bảng.
    px.box(152, 38, 66, 31, 0xffffff, INK); px.rect(152, 38, 66, 3, R.metal[2]);
    px.rect(156, 43, 58, 23, (x, y) => ditherRamp([R.screen[0], R.screen[1]], (y - 43) / 24, x, y)); px.rect(160, 45, 26, 2, 0x305c89); for (let i = 0; i < 4; i++) { px.rect(160, 49 + i * 4, 20 + ((i * 7) % 12), 1, 0x305c89); px.rect(192 + i * 5, 60 - i * 4, 4, 4 + i * 4, i % 2 ? 0xf9c846 : 0xf07a5c); }
  }
  if (level >= 7) { px.box(140, 0, 22, 9, R.white[1], INK_SOFT); px.rect(148, 9, 6, 2, R.screen[0]); if (level < 9) { px.box(108, 11, 60, 4, R.white[2], INK_SOFT); px.rect(137, 15, 2, 5, R.metal[2]); } }
  if (level >= 8) {
    // Tủ cá nhân nhiều màu cuối tường.
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const x = 256 + i * 4, y = 74 + j * 15; px.box(x, y, 5, 15, [R.blue[0], R.gold[1], R.red[0], R.green[1]][(i + j) % 4] as Hex, INK_SOFT); px.dot(x + 3, y + 7, INK); }
  }
  if (level >= 5) {
    // Góc xanh, giấy khen của lớp và tranh các bạn tự vẽ.
    const pot = level === 10 ? R.gold : level >= 8 ? R.white : R.brick;
    F.plant(px, 281, 122, 0.95, pot); F.plant(px, 20, 128, 0.9, pot, 5);
    if (level < 9) { F.poster(px, 34, 17, 26, 16, 'cert'); }
  }
  if (level === 10) {
    px.ellipse(74, 88, 6, 6, (x, y) => (hash2(x >> 1, y >> 1, 3) > 0.5 ? R.leaf[1] : R.blue[1]) as Hex, INK); px.rect(73, 95, 3, 6, R.gold[3]); px.rect(69, 101, 11, 2, R.gold[3]);
  }
  // Bàn giáo viên.
  F.officeChair(px, 52, 104, era === 3 ? R.blue : R.plastic);
  F.block(px, 34, 112, 46, 20, 9, era === 3 ? R.woodPale : R.wood, 4);
  px.box(42, 84, 13, 5, 0xf3f5f7, INK_SOFT); px.box(62, 83, 10, 4, 0x9cc6d5, INK_SOFT);
  if (level >= 7) F.monitor(px, 58, 88, true);

  const ramp = era === 3 ? R.white : level === 1 ? R.woodDark : era === 1 ? R.wood : R.woodPale, seat = era === 3 ? (level === 10 ? R.blue : R.green) : ramp;
  classroomDesks(CLASS_SEATS).forEach((d, i) => {
    prop(art, d.x - 6, d.y - 44, DESK_W + 14, 48, d.y - 6, (p) => {
      F.table(p, d.x, d.y - 3, DESK_W, 20, 9, ramp, 0);
      if (level === 1 && i % 2 === 0) for (let k = 0; k < 7; k++) p.dot(d.x + 8 + k * 5, d.y - 14 + (k % 3), R.woodDark[4]);
      const s = hash2(i, 3, 5);
      p.box(d.x + 6, d.y - 30, 10, 5, 0xfbfaf4, INK_SOFT);
      if (level >= 9) { p.box(d.x + 31, d.y - 30, 12, 6, R.plastic[1], INK); p.rect(d.x + 32, d.y - 29, 10, 4, R.screen[1]); } else p.box(d.x + 32, d.y - 29, 11, 5, s > 0.5 ? 0x7fb2dc : 0xf6b3bd, INK_SOFT);
      p.line(d.x + 20, d.y - 25, d.x + 25, d.y - 28, s > 0.4 ? 0xdc4a3a : 0x305c89);
    });
    prop(art, d.x, d.y - 28, DESK_W + 4, 30, d.y + 0.6, (p) => {
      F.chairBack(p, d.x + 5, d.y + 1, 18, seat);
      F.chairBack(p, d.x + 30, d.y + 1, 18, seat);
      if (i % 3 === 0) p.part(INK, (q) => q.poly([[d.x + 24, d.y - 9], [d.x + 28, d.y - 9], [d.x + 30, d.y], [d.x + 23, d.y]], [R.navy[1], R.purple[1], R.red[2]][(i / 3) % 3] ?? R.navy[1]));
    });
  });
};

/** Món sắm thêm ở từng bậc của phòng chức năng; phòng học, lán xe và nhà vệ sinh có cách bày riêng. */
function upgrades(px: Px, w: number, level: RoomLevel, art: RoomArt, type: RoomTypeId): void {
  const windowed = !['can_tin', 'lab_tin', 'hoi_truong', 'vuon_sinh_hoc', 'nha_the_chat'].includes(type);
  const at = (x: number) => Math.round((x * w) / 300);
  if (level >= 3) {
    const cx = type === 'hoi_truong' ? 281 : at(262) - 4; px.ellipse(cx, 24, 6, 6, 0xffffff, R.wood[3]); px.line(cx, 24, cx, 20, INK); px.line(cx, 24, cx + 3, 25, INK);
    F.plant(px, 14, 128, level >= 7 ? 0.95 : 0.7, level >= 7 ? R.white : R.brick, 5);
  }
  if (level >= 6) F.aircon(px, type === 'phong_hieu_truong' || type === 'hoi_truong' ? (type === 'hoi_truong' ? 2 : 54) : at(222) - 22, 15, w < 250 ? 30 : 40);
  if (level >= 5) { if (level < 8) art.fixtures.push({ kind: 'wall_fan', x: 40, y: 27 }); if (windowed) F.curtains(px, w, level >= 9 ? R.gold : level >= 7 ? R.red : R.leafCool); }
  if (level >= 6) { px.box(F.INSET + 4, 15, 10, 8, R.white[1], INK_SOFT); px.ellipse(F.INSET + 9, 19, 2, 2, R.metal[2]); }
  if (level >= 8) { px.poly(F.wallQuad(w, 'left', 0.14, 0.9, 38, 76), R.plastic[2], INK); px.poly(F.wallQuad(w, 'left', 0.2, 0.84, 42, 72), (x, y) => ditherRamp(R.screen, (x + y) / 160, x, y)); }
  if (level >= 10) F.plant(px, w - 13, 128, 1, R.gold, 8);
}

const phongGiaoVien: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallMint, R.wallMint, R.wallCream], accents: [R.leafCool, R.green, R.wood], floors: [R.floorTeal, R.floorGrey, R.woodPale] });
  F.poster(px, 124, 34, 30, 22, 'cert');
  F.poster(px, 162, 34, 24, 32, 'calendar');
  px.poly(F.wallQuad(w, 'left', 0.25, 0.7, 48, 72), 0xfff4d3, R.wood[3]);
  F.sideWindow(px, w, 'right', 0.1, 0.8, 30, 76, 'sky');
  F.bookcase(px, 32, 106, 62, 58, lv === 3 ? R.woodDark : lv === 2 ? R.woodPale : R.wood, 5, 3);
  if (level >= 3) F.trophy(px, 44, 43, 1.1);
  if (level >= 4) F.trophy(px, 62, 43, 0.9);
  if (level >= 6) F.trophy(px, 78, 43, 0.75);
  F.block(px, 98, 106, 24, 34, 5, R.wood, 3); px.line(99, 88, 120, 88, R.wood[4]); px.rect(108, 80, 4, 2, 0xf9c846); px.rect(108, 95, 4, 2, 0xf9c846);
  if (level >= 4) px.part(INK, (p) => { p.ellipse(111, 52, 4, 5, R.white[1]); p.rect(107, 57, 9, 8, R.white[2]); p.rect(105, 64, 13, 3, R.white[3]); });
  if (level >= 2) F.plant(px, 142, 112, lv === 1 ? 0.9 : 1.25, lv === 3 ? R.white : R.red, 4);
  F.locker(px, 194, 106, 52, 62, lv === 3 ? R.woodDark : lv === 2 ? R.steelBlue : R.metal, true);
  F.block(px, 198, 39, 18, 9, 3, R.woodPale, 2); F.block(px, 220, 39, 20, 13, 3, R.woodPale, 2);
  if (lv === 1) art.fixtures.push({ kind: 'fan', x: 104, y: 14 }, { kind: 'fan', x: 226, y: 12 });
  if (lv >= 2) { F.locker(px, 160, 106, 30, 34, R.steelBlue); px.box(164, 58, 16, 11, R.plastic[1], INK); px.rect(168, 62, 8, 3, 0x9c5f30); }
  // Bàn làm việc.
  prop(art, 6, 88, 96, 66, 141, (p) => {
    F.block(p, 14, 144, 76, 27, 12, lv === 3 ? R.woodDark : R.wood, 4);
    p.rect(34, 122, 34, 22, R.wood[4]); p.path([[34, 143], [34, 121], [68, 121], [68, 143]], INK);
    p.box(20, 124, 10, 7, R.wood[1], INK_SOFT); p.box(74, 124, 11, 7, R.wood[1], INK_SOFT);
    p.poly([[58, 113], [74, 113], [77, 103], [61, 103]], R.plastic[2], INK); p.rect(63, 105, 11, 6, R.screen[1]);
    p.box(34, 109, 13, 6, 0xfbfaf4, INK_SOFT); p.box(48, 111, 8, 5, 0x8fc04f, INK_SOFT);
    p.path([[22, 113], [20, 103], [27, 96]], R.navy[1], 2); p.poly([[24, 95], [32, 98], [29, 102], [22, 100]], R.navy[2], INK);
  });
  F.officeChair(px, 58, 119, R.steelBlue);
  // Bộ bàn ghế tiếp khách: ghế gỗ, ghế nệm, rồi ghế da.
  const seat = (p: Px, x: number, base: number, dir: 1 | -1) => (lv === 1 ? F.chairSide(p, x, base, dir, R.wood) : F.armchair(p, x, base, dir, lv === 2 ? R.leafCool : R.brick));
  prop(art, 150, 98, 34, 60, 128, (p) => seat(p, 158, 134, 1));
  prop(art, 150, 114, 34, 46, 144, (p) => seat(p, 158, 150, 1));
  prop(art, 184, 104, 62, 52, 146, (p) => {
    F.table(p, 192, 150, 44, 22, 14, lv === 3 ? R.woodDark : R.wood, 3);
    p.ellipse(214, 119, 5, 2, R.leaf[1], INK); p.part(INK, (q) => { q.rect(203, 118, 5, 4, 0xffffff); q.rect(222, 121, 5, 4, 0xffffff); q.poly([[210, 118], [218, 118], [216, 110], [212, 110]], R.leafCool[1]); });
  });
  prop(art, 244, 98, 36, 60, 128, (p) => seat(p, 254, 134, -1));
  prop(art, 244, 114, 36, 46, 144, (p) => seat(p, 254, 150, -1));
};

/** Bàn lớn quay ra cửa, tủ kính đựng cúp và bộ bàn ghế uống trà tiếp phụ huynh. */
const phongHieuTruong: Painter = (px, w, lv, art, level) => {
  const wood = lv === 1 ? R.wood : R.woodDark, seat = lv === 1 ? R.wood : lv === 2 ? R.leafCool : R.red;
  shell(px, w, lv, level, { walls: [R.wallPeach, R.wallCream, R.wallCream], accents: [R.brick, R.wood, R.woodDark], floors: [R.floorTeal, R.floorTan, R.wood] });
  F.sideWindow(px, w, 'right', 0.12, 0.82, 28, 76, 'tree', lv === 1);
  // Trống đồng cách điệu trên tường, hai bên là bằng khen và bản đồ trường.
  px.ellipse(92, 44, 15, 15, R.gold[2], INK); for (const r of [11, 7]) px.ellipse(92, 44, r, r, r === 11 ? R.gold[1] : R.gold[2], R.gold[3]);
  for (let i = 0; i < 8; i++) px.line(92, 44, 92 + Math.cos((i * Math.PI) / 4) * 6, 44 + Math.sin((i * Math.PI) / 4) * 6, R.gold[0]);
  if (level >= 2) F.poster(px, 40, 34, 26, 20, 'cert');
  if (level >= 3) F.poster(px, 118, 30, 30, 22, 'cert');
  F.poster(px, 156, 32, 34, 26, 'map');
  if (lv > 1) F.poster(px, 118, 56, 30, 18, 'photo');
  // Tủ kính đựng cúp, kệ hồ sơ.
  F.locker(px, 200, 106, 56, 66, wood, true);
  if (level >= 2) F.trophy(px, 212, 40, 1);
  if (level >= 3) F.trophy(px, 230, 40, lv === 3 ? 1.2 : 0.85);
  if (lv > 1) F.trophy(px, 247, 40, 0.9);
  F.bookcase(px, 30, 106, 34, lv === 1 ? 40 : 54, wood, 9, lv === 1 ? 2 : 3);
  F.block(px, 148, 106, 34, 26, 6, wood, 3); F.plant(px, 164, 82, 0.55, R.white, 6); px.line(150, 92, 180, 92, wood[4]);
  if (lv === 1) art.fixtures.push({ kind: 'fan', x: 104, y: 14 }, { kind: 'fan', x: 226, y: 12 });
  F.plant(px, 282, 118, lv === 3 ? 1.1 : 0.8, lv === 3 ? R.gold : R.brick, 7);
  // Bàn làm việc: bảng tên, lá cờ nhỏ, điện thoại bàn, chồng hồ sơ.
  F.officeChair(px, 84, 119, lv === 1 ? R.steelBlue : R.plastic);
  prop(art, 28, 84, 118, 70, 141, (p) => {
    F.block(p, 36, 144, 92, 27, 12, wood, 4);
    p.box(44, 122, 30, 17, wood[1], INK_SOFT); p.box(92, 122, 28, 17, wood[1], INK_SOFT); p.rect(57, 129, 4, 2, R.gold[1]); p.rect(104, 129, 4, 2, R.gold[1]);
    p.box(68, 113, 32, 7, R.gold[1], INK); for (let i = 0; i < 24; i += 4) p.rect(72 + i, 115, 3, 2, 0x8a2b26);
    p.path([[118, 113], [118, 93]], R.metal[2], 1); p.rect(119, 93, 13, 9, 0xd8332a); p.rect(124, 95, 3, 1, 0xf9c846); p.rect(123, 96, 5, 1, 0xf9c846); p.rect(124, 97, 3, 2, 0xf9c846);
    for (let i = 0; i < 4; i++) p.box(44 + (i % 2), 111 - i * 3, 17, 4, [0xfbfaf4, 0x9cc6d5, 0xfbfaf4, 0xf6b3bd][i] as Hex, INK_SOFT);
    if (lv > 1) { p.poly([[100, 112], [114, 112], [116, 103], [102, 103]], R.plastic[2], INK); p.rect(104, 105, 10, 5, R.screen[1]); } else p.box(102, 108, 11, 6, 0xb8392f, INK);
  });
  // Bộ bàn ghế uống trà.
  prop(art, 162, 114, 34, 46, 144, (p) => (lv === 1 ? F.chairSide(p, 170, 150, 1, seat) : F.armchair(p, 170, 150, 1, seat)));
  prop(art, 196, 104, 62, 52, 146, (p) => {
    F.table(p, 204, 150, 44, 22, 14, wood, 3);
    p.ellipse(226, 119, 5, 2, R.leaf[1], INK); p.part(INK, (q) => { q.rect(215, 118, 5, 4, 0xffffff); q.rect(234, 121, 5, 4, 0xffffff); q.poly([[222, 118], [230, 118], [228, 110], [224, 110]], lv === 3 ? R.gold[1] : 0xf7e6cf); });
  });
  prop(art, 256, 114, 36, 46, 144, (p) => (lv === 1 ? F.chairSide(p, 266, 150, -1, seat) : F.armchair(p, 264, 150, -1, seat)));
};

/** Cửa cuốn ở vách sau nhà xe, nhìn ra ngõ có tường gạch và bụi cây. */
function backDoor(px: Px, level: number, lv: number): void {
  const { x, w, top, sill } = SHED_DOOR, left = x - w / 2, frame = (lv === 1 ? (level === 1 ? R.brick : R.steelBlue) : lv === 2 ? R.leafCool : R.white) as Ramp;
  px.box(left - 4, top - 8, w + 8, sill - top + 8, frame[2] as Hex, INK);
  // Ngõ sau: trời, tường gạch có dây leo, mặt đường.
  px.rect(left, top, w, sill - top, (i, j) => (j < top + 14 ? ditherRamp([0xcfe8f0, 0xdff0f2, 0xeaf5f2], (j - top) / 14, i, j) : j < sill - 12 ? ((Math.floor(j) % 6 === 0 || (Math.floor(i) + (Math.floor(j / 6) % 2) * 6) % 12 === 0) ? 0xc99a7c : hash2(Math.floor(i / 12), Math.floor(j / 6), 4) > 0.6 ? 0xd9a988 : 0xe2b796) : ditherRamp([0xc9c4ba, 0xb8b2a8, 0xa8a298], (j - sill + 12) / 12, i, j)) as Hex);
  px.rect(left, top + 13, w, 2, 0xb5735a); px.rect(left, sill - 12, w, 1, 0x8a7f78);
  foliage(px, [[left + 9, top + 16, 9, 7], [left + w - 8, top + 20, 8, 9]], R.leaf, 12, { line: 0x3f6b45 });
  px.rect(left, sill - 12, w, 1, 0x8a7f78);
  // Hộp cửa cuốn và mép cửa đã kéo lên.
  px.box(left - 4, top - 10, w + 8, 9, frame[1] as Hex, INK);
  for (let i = 0; i < 3; i++) px.rect(left, top - 1 + i * 2, w, 1, i % 2 ? R.metal[2] : R.metal[1]);
  for (const side of [left - 4, left + w]) px.box(side, top - 1, 4, sill - top + 1, frame[1] as Hex, INK);
  px.rect(left, sill, w, 2, R.metal[2]);
}
const lanXe: Painter = (px, w, lv, art, level) => {
  const wall = level === 1 ? faded(R.wallYellow) : lv === 1 ? R.wallYellow : lv === 2 ? R.wallMint : R.wallWhite;
  F.roomShell(px, w, wall, level >= 9 ? (level === 10 ? R.blue : R.green) : R.cement, 'cement', level === 1 ? 0.8 : 0);
  if (level >= 3) F.wainscot(px, w, lv === 1 ? R.clay : lv === 2 ? R.steelBlue : R.blue, level >= 7 ? 'tile' : 'paint', 26);
  // Mái: tôn gỉ, tôn mới, rồi mái kính lấy sáng.
  if (lv < 3) {
    const tin: Ramp = level === 1 ? R.brick : level < 6 ? R.steelBlue : R.leafCool;
    for (let i = 0; i < w; i++) px.rect(i, 0, 1, level >= 6 ? 12 : 9, (_, j) => (level === 1 && hash2(i >> 2, j >> 1, 7) > 0.45 ? R.steelBlue[2 + (i % 2)] : i % 6 < 2 ? tin[3] : i % 6 < 4 ? tin[2] : tin[1]) as Hex);
    if (level === 1) for (const x of [38, 121, 163]) px.rect(x, 0, 7, 5, 0xd6eaf0);
    px.rect(0, level >= 6 ? 12 : 9, w, 2, INK);
  } else {
    px.rect(0, 0, w, 17, (x, y) => ((x + y * 2) % 34 < 6 ? 0xffffff : ditherRamp([R.glass[0], R.glass[1], R.glass[2]], y / 20, x, y)) as Hex);
    for (let x = 0; x < w; x += 33) px.rect(x, 0, 3, 17, (i) => (i === x ? R.white[0] : R.steelBlue[2]) as Hex);
    px.rect(0, 17, w, 3, R.steelBlue[2]); px.rect(0, 20, w, 1, INK);
    for (let y = 21; y < 100; y++) for (let x = F.INSET; x < w - F.INSET; x++) if ((x + y) % 66 < 26) px.tint(x, y, 0xffffff, 0.2);
  }
  // Gạch thông gió, sau thay bằng lam nhôm.
  if (level < 7) for (const x of [30, 48, 134, 152]) { px.box(x, 34, 18, 14, wall[3] as Hex, INK_SOFT); for (let j = 0; j < 12; j += 4) for (let i = 0; i < 16; i += 4) px.rect(x + 1 + i + ((j / 4) % 2) * 2, 35 + j, 2, 2, R.board[3]); }
  else for (const x of [30, 136]) for (let k = 0; k < 4; k++) px.box(x, 34 + k * 5, 34, 3, R.metal[k % 2] as Hex, R.metal[3]);
  backDoor(px, level, lv);
  // Hàng rào bên phải: lưới mắt cáo gỉ, rồi khung thép, rồi vách kính.
  px.poly(F.wallQuad(w, 'right', 0.08, 0.9, 20, 78), (x, y) => (level >= 7 ? ((x + y) % 19 < 4 ? 0xffffff : R.glass[1]) : (x + y) % 5 === 0 || (x - y + 500) % 5 === 0 ? (level === 1 ? R.brick[1] : R.metal[1]) : R.leafCool[level >= 4 ? 1 : 3]) as Hex, INK);
  if (level >= 2) px.path(F.wallQuad(w, 'right', 0.08, 0.9, 20, 78), level >= 7 ? R.white[1] : R.steelBlue[1], 2, true);
  if (level === 1) F.bareBulb(px, 100, 14); else if (level < 5) F.lamp(px, 100, 12, R.steelBlue); else for (const x of [44, 122]) F.tubeLight(px, x, lv === 3 ? 22 : 15);
  // Bậc 8: lối dắt xe sơn xanh giữa nền và đèn báo ô trống trên giá xe.
  if (level === 8) {
    px.poly([[70, 158], [132, 158], [119, 123], [81, 123]], (x, y) => ((x + y) % 9 < 2 ? 0x8fcfae : 0x79bf9c) as Hex, 0x5a9a7c);
    px.poly([[96, 150], [101, 140], [106, 150]], 0xffffff);
    for (const x of [28, 134]) { px.box(x, 98, 38, 5, R.plastic[3], INK_SOFT); for (let i = 0; i < 3; i++) px.rect(x + 4 + i * 12, 99, 5, 3, i === 1 && x > 100 ? 0xdc4a3a : 0x55d06a); }
  }
  // Vạch kẻ ô và giá dựng xe.
  const line: Hex = level === 1 ? 0xb9b2a4 : level >= 9 ? 0xffffff : lv === 1 ? 0xf0ead8 : 0xf9c846;
  for (let i = 0; i < 9; i++) for (let k = 0; k < (level === 1 ? 1 : 2); k++) { const x0 = 20 + i * 20 + k, x1 = 26 + i * 18.5 + k; if ((level > 1 || i % 3 !== 1) && (i < 3 || i > 5)) px.line(x0, 158, x1, 122, line); }
  if (level >= 6) for (let i = 0; i < 8; i++) { px.box(29 + i * 19, 150, 9, 7, 0xffffff, INK_SOFT); px.rect(31 + i * 19 + (i % 3), 152, 2, 3, 0x305c89); }
  // Giá dựng xe hai bên, chừa lối ra cửa sau.
  const racks = [[20, 48], [w - 68, 48]] as const;
  if (level < 3) for (const [x, long] of racks) { px.rect(x, 118, long, 2, level === 1 ? R.brick[2] : R.metal[2]); px.rect(x, 120, long, 1, INK); }
  else for (const x of [26, 38, 50, 138, 150, 162]) { px.path([[x, 121], [x, 108], [x + 6, 108], [x + 6, 121]], lv === 1 ? R.metal[2] : lv === 2 ? R.steelBlue[1] : R.gold[1], 2); }
  if (level >= 3) for (const [x, long] of racks) { px.rect(x + 2, 119, long - 4, 3, R.metal[1]); px.rect(x + 2, 122, long - 4, 1, INK); }
  if (level >= 4) for (const x of [33, 151]) { px.box(x, 78, 13, 18, 0xd8332a, INK); px.rect(x + 4, 82, 5, 10, 0xfff0e0); }
  if (level >= 5) { px.ellipse(170, 32, 8, 8, R.glass[0], 0xf9693a); px.line(165, 35, 172, 27, 0xffffff); }
  if (level >= 6) { px.box(28, 22, 11, 6, R.white[1], INK); px.ellipse(38, 25, 2, 2, R.plastic[3]); }
  // Trụ sạc xe điện.
  if (level >= 7) for (const x of level >= 9 ? [28, 50, 138] : [50, 138]) { px.box(x, 76, 14, 34, R.white[0], INK); px.rect(x + 3, 80, 8, 8, 0x55d06a); px.poly([[x + 8, 80], [x + 4, 85], [x + 7, 85], [x + 5, 88], [x + 10, 83], [x + 7, 83]], 0xffffff); px.path([[x + 13, 92], [x + 18, 96], [x + 17, 106]], INK, 1); }
  if (level >= 9) F.plant(px, 14, 128, 0.9, R.white, 5);
  if (level >= 10) { px.rect(F.INSET, 21, w - F.INSET * 2, 2, R.gold[1]); F.plant(px, w - 12, 128, 0.95, R.gold, 8); for (let x = 30; x < w - 30; x++) px.tint(x, 24, 0xa6e3f5, 0.9); }
  if (level === 5 || level === 6) art.fixtures.push({ kind: 'wall_fan', x: 44, y: 30 });
};

const nhaVeSinh: Painter = (px, w, lv, art, level) => {
  const wall = level === 1 ? faded(R.wallCream) : lv === 1 ? R.wallCream : lv === 2 ? R.wallBlue : R.wallWhite, accent = lv === 1 ? R.wallMint : lv === 2 ? R.blue : R.leafCool;
  F.roomShell(px, w, wall, level === 1 ? R.cement : level === 10 ? MARBLE : lv === 3 ? R.wallWhite : R.floorGrey, level === 1 ? 'cement' : lv === 3 ? 'marble' : lv === 2 ? 'check' : 'tile', level === 1 ? 0.8 : 0);
  // Gạch men: bậc 1 rụng từng viên, về sau có đường viền màu và ốp cao tới trần.
  const top = level === 1 ? 62 : lv === 1 ? 44 : lv === 2 ? 30 : 16;
  for (let y = top; y < F.FLOOR_LINE - 5; y++) for (let x = F.INSET + 1; x < w - F.INSET; x++) {
    if (level === 1 && hash2(Math.floor(x / 9), Math.floor((y - top) / 9), 13) > 0.78) continue;
    const grout = (y - top) % 9 === 0 || x % 9 === 0;
    px.dot(x, y, (grout ? (level === 1 ? 0xa39a86 : 0xbcc6d2) : level >= 3 && Math.floor((y - top) / 9) === 1 ? accent[1 + (Math.floor(x / 9) % 2)] : level === 1 ? (hash2(x >> 2, y >> 2, 5) > 0.75 ? 0xcfc6ac : 0xddd8c6) : lv === 3 ? 0xfafbfb : 0xe9eff2) as Hex);
  }
  if (level >= 6) { F.ceiling(px, w, level >= 8 ? 0xbfe6f4 : null); F.aircon(px, 40, 15, 34); }
  const door = level === 1 ? R.wood : level === 2 ? R.steelBlue : lv === 1 ? R.leafCool : lv === 2 ? R.blue : R.woodPale;
  for (let i = 0; i < 3; i++) {
    const x = 34 + i * 26;
    px.box(x, 42, 24, 62, door[1], INK); px.box(x + 3, 47, 18, level === 1 && i === 1 ? 36 : 48, (_, j) => (j % 5 === 0 ? door[2] : door[0]) as Hex, door[3]);
    if (level === 1) { px.line(x + 5, 52, x + 11, 70, door[4]); if (i === 1) px.rect(x + 4, 88, 16, 13, 0x5a5148); }
    px.rect(x + 18, 72, 2, 4, 0xf9c846); if (level >= 2) px.dot(x + 12, 53, i === 1 ? 0xdc4a3a : 0x55d06a);
    if (level >= 4) { px.box(x + 6, 34, 12, 7, accent[2], INK_SOFT); px.rect(x + 11, 36, 2, 3, 0xffffff); }
  }
  // Gương và bồn rửa.
  if (level === 1) { px.box(122, 48, 20, 22, (i, j) => ((i + j) % 14 < 3 ? 0xf3f5f7 : R.glass[2]), R.metal[3]); px.line(126, 50, 136, 66, R.metal[4]); px.line(131, 57, 139, 53, R.metal[4]); }
  else if (lv < 3) px.box(118, 44, 50, 28, (i, j) => ((i + j) % 14 < 3 ? 0xffffff : R.glass[1]), lv === 2 ? R.blue[2] : R.metal[3]);
  else { px.box(115, 38, 56, 35, 0xfff6c8, R.gold[2]); px.box(118, 41, 50, 29, (i, j) => ((i + j) % 17 < 4 ? 0xffffff : R.glass[0]), R.metal[2]); }
  F.block(px, 116, 104, 54, 22, 7, level === 1 ? R.cement : level >= 9 ? R.plastic : lv === 3 ? R.woodPale : R.white, 0);
  for (const x of [128, 154]) { px.ellipse(x, 79, 9, 3, level === 1 ? R.cement[2] : lv === 3 ? 0xffffff : R.metal[1], INK); px.path([[x, 76], [x, 70], [x + 4, 70]], level === 1 ? R.brick[1] : level >= 8 ? R.gold[1] : R.metal[2], 2); if (level >= 8) px.dot(x, 72, 0x55d06a); }
  if (level >= 2) { px.box(104, 58, 8, 12, 0xffffff, INK_SOFT); px.rect(106, 66, 4, 2, R.metal[2]); }
  if (level >= 5) {
    // Máy sấy tay và hai hàng gạch bông trên cao.
    px.box(170, 54, 11, 16, 0xffffff, INK_SOFT); px.rect(172, 66, 7, 2, 0x68c0e0); px.rect(173, 58, 5, 2, 0x55d06a);
    if (level < 7) for (let x = F.INSET + 1; x < w - F.INSET; x++) for (let y = 20; y < 29; y++) px.dot(x, y, (x % 9 === 0 || y === 20 || y === 28 ? 0xffffff : Math.abs((x % 9) - 4.5) + Math.abs(y - 24) < 3 ? accent[3] : accent[0]) as Hex);
  }
  if (level === 1) F.bareBulb(px, 100, 12); else if (level < 4) F.lamp(px, 100, 10, R.steelBlue); else if (level < 6) { F.tubeLight(px, 40); F.tubeLight(px, 126); }
  // Xô, cây lau nhà, vũng nước ở bậc 1; cây xanh về sau.
  if (level < 7) { px.part(INK, (p) => { p.poly([[24, 132], [38, 132], [36, 148], [26, 148]], R.blue[1]); }); px.line(31, 133, 38, 104, R.wood[1], 2); }
  if (level === 1) { px.tintEllipse(104, 138, 22, 6, 0x5f8ea6, 0.4); px.tintEllipse(122, 142, 12, 4, 0x5f8ea6, 0.35); }
  if (level < 4) px.poly([[138, 142], [150, 142], [146, 126], [142, 126]], 0xf9c846, INK);
  if (level >= 3) F.plant(px, 178, 122, lv === 3 ? 1.1 : 0.8, lv === 3 ? R.white : R.brick, 6);
  if (level >= 7) { F.plant(px, 18, 126, 1, level === 10 ? R.gold : R.white, 3); px.box(84, 22, 36, 9, R.plastic[2], INK); px.rect(87, 25, 30, 3, 0x55d06a); }
  if (level >= 9) for (const x of [119, 141, 165]) { px.rect(x, 73, 3, 5, 0xffffff); px.dot(x, 71, 0xe78c9d); px.dot(x + 2, 70, 0xf6b3bd); px.dot(x + 1, 72, R.leaf[2]); }
  if (level === 10) { for (const y of [15, 97]) px.rect(F.INSET + 1, y, w - F.INSET * 2 - 1, 2, R.gold[1]); F.chandelier(px, 50); F.chandelier(px, 150); }
  if (level === 5) art.fixtures.push({ kind: 'wall_fan', x: 180, y: 28 });
};

const canTin: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallPeach, R.wallPeach, R.wallCream], accents: [R.clay, R.red, R.gold], floors: [R.floorGrey, R.floorTan, R.floorGrey], wet: true });
  // Bảng thực đơn.
  px.box(34, 24, 74, 28, R.wood[2], INK); px.rect(37, 27, 33, 22, R.board[3]); px.rect(73, 27, 32, 22, R.board[3]);
  for (let r = 0; r < 5; r++) for (const x of [40, 76]) { px.rect(x, 30 + r * 4, 14 + (r % 3) * 3, 1, 0xe8efe6); px.rect(x + 22, 30 + r * 4, 5, 1, 0xf9c846); }
  F.poster(px, 126, 30, 32, 20, 'chart');
 
  // Quầy bánh mì.
  F.block(px, 28, 114, 56, 34, 8, R.wallWhite, 0); px.rect(31, 97, 50, 4, 0xdc4a3a);
  px.box(28, 58, 56, 20, (i, j) => ((i + j) % 19 < 4 ? 0xf5fbfd : 0xd8ecf2), R.metal[3]);
  px.rect(30, 67, 52, 1, R.metal[3]);
  const bread = (x: number, y: number) => { px.ellipse(x, y, 6, 3, (_, j) => (j < y ? 0xf0b45c : 0xd38c4b), 0x8d5030); px.line(x - 3, y - 1, x - 1, y + 1, 0xffd98a); px.line(x + 1, y - 1, x + 3, y + 1, 0xffd98a); };
  for (let i = 0; i < 4; i++) { bread(36 + i * 13, 64); bread(36 + i * 13, 74); }
  for (let i = 0; i < 6; i++) bread(36 + i * 8, 54 - (i % 2) * 4);
  // Quầy chính.
  F.block(px, 118, 114, 88, 28, 10, R.metal, 0);
  px.box(158, 58, 46, 26, (i, j) => ((i - j + 90) % 21 < 4 ? 0xf5fbfd : 0xd8ecf2), R.metal[3]); px.rect(160, 70, 42, 1, R.metal[3]);
  for (let i = 0; i < 3; i++) { bread(166 + i * 13, 67); px.ellipse(166 + i * 13, 79, 5, 2, [0x8fc04f, 0xf9693a, 0xf9c846][i] as Hex, 0x65635f); }
  px.ellipse(134, 80, 10, 3, 0x8fc04f, INK); px.rect(130, 77, 3, 2, 0xdc4a3a);
  // Tủ nước ngọt.
  F.block(px, 216, 112, 36, 78, 6, R.red, 5); px.box(220, 48, 28, 52, (i, j) => ((j - 48) % 13 > 10 ? R.metal[2] : (i + j) % 23 < 4 ? 0xffffff : R.glass[1]), INK);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) px.rect(222 + i * 4, 52 + r * 13, 3, 6, [0xdc4a3a, 0xf9c846, 0x55904a, 0x4077ab][(i + r) % 4] as Hex);
  px.rect(222, 38, 24, 5, 0xfff4d3);
  art.fixtures.push({ kind: 'wall_fan', x: 270, y: 34 }, { kind: 'steam', x: 134, y: 74 });
  if (lv >= 2) { F.block(px, 92, 114, 22, 32, 8, R.steelBlue, 0); px.ellipse(103, 78, 8, 4, R.metal[1], INK); art.fixtures.push({ kind: 'steam', x: 103, y: 72 }); }
  if (lv === 3) { F.plant(px, 282, 118, 0.9, R.white, 8); }
  // Bàn đỏ và ghế nhựa.
  for (const [i, x] of [56, 138, 210].entries()) {
    const y = i === 1 ? 152 : 148;
    prop(art, x - 8, y - 40, 52, 44, y - 1, (p) => { F.table(p, x, y, 34, 20, 12, R.red, 0); p.box(x + 14, y - 32, 5, 8, R.blue[1], INK_SOFT); p.box(x + 22, y - 29, 6, 4, 0xfbfaf4, INK_SOFT); });
    for (const sx of [x - 11, x + 43]) prop(art, sx - 10, y - 20, 22, 24, y - 3, (p) => F.stool(p, sx, y - 2, i === 1 ? R.red : R.blue));
  }
  prop(art, 262, 104, 36, 56, 150, (p) => { F.block(p, 266, 156, 28, 34, 9, R.red, 0); p.rect(270, 130, 20, 8, 0xffe58a); p.rect(270, 142, 20, 8, 0xffe58a); });
};

const thuVien: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallCream, R.wallMint, R.wallCream], accents: [R.clay, R.green, R.woodDark], floors: [R.floorTan, R.floorTan, R.wood] });
 
  F.bookcase(px, 34, 108, 46, 74, R.woodDark, 2, 5); F.bookcase(px, 82, 108, 46, 74, R.woodDark, 8, 5);
  F.poster(px, 152, 32, 24, 30, 'art'); F.poster(px, 184, 34, 40, 24, 'map');
  F.bookcase(px, 192, 108, 52, 44, R.woodDark, 4, 3);
  px.box(140, 66, 14, 40, R.white[1], INK); px.part(INK, (p) => p.poly([[141, 66], [153, 66], [152, 50], [142, 50]], R.blue[0])); px.rect(143, 74, 3, 3, 0xdc4a3a); px.rect(148, 74, 3, 3, 0x4077ab);
  F.sideWindow(px, w, 'right', 0.12, 0.84, 28, 78, 'tree');
  if (lv >= 2) { F.plant(px, 266, 116, 1, R.wood, 5); }
  if (lv === 3) { F.monitor(px, 200, 60, true); F.monitor(px, 224, 60, true); art.fixtures.push({ kind: 'screen', x: 202, y: 45 }); }
  for (const x of [84, 198]) {
    prop(art, x - 26, 104, 26, 46, 138, (p) => F.chairSide(p, x - 21, 143, 1, R.wood));
    prop(art, x - 6, 102, 62, 54, 144, (p) => {
      F.table(p, x, 148, 46, 22, 16, R.woodPale, 2);
      for (const [dx, dy, c] of [[6, 12, 0x7fb2dc], [22, 9, 0xf6b3bd], [32, 14, 0xb9d968]] as const) { p.poly([[x + dx, 126 - dy + 6], [x + dx + 6, 127 - dy + 6], [x + dx + 12, 126 - dy + 6], [x + dx + 13, 121 - dy + 6], [x + dx + 6, 122 - dy + 6], [x + dx + 1, 121 - dy + 6]], 0xfbfaf4, INK_SOFT); p.rect(x + dx + 2, 123 - dy + 6, 3, 1, c); }
    });
    prop(art, x + 44, 104, 26, 46, 138, (p) => F.chairSide(p, x + 48, 143, -1, R.wood));
  }
  prop(art, 266, 82, 34, 78, 152, (p) => { p.poly([[270, 96], [290, 108], [290, 158], [270, 138]], R.woodDark[2], INK); for (let s = 0; s < 3; s++) for (let i = 0; i < 16; i++) { const y = 102 + s * 14 + i * 0.7; p.rect(272 + i, y, 1, 9, [0xbb342d, 0x305c89, 0xdca02d, 0x55904a][(i >> 1) % 4] as Hex); } p.poly([[270, 96], [290, 108], [297, 108], [278, 96]], R.woodDark[0], INK); });
};

const phongYTe: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallWhite, R.wallWhite, R.wallWhite], accents: [R.wallMint, R.wallMint, R.wallBlue], floors: [R.floorTeal, R.floorTeal, R.floorGrey], wet: true });
  F.sideWindow(px, w, 'right', 0.15, 0.8, 30, 74, 'sky');
  F.locker(px, 34, 106, 36, 62, R.white, true);
  px.box(46, 28, 14, 14, 0xffffff, INK_SOFT); px.rect(51, 30, 4, 10, 0xdc4a3a); px.rect(48, 33, 10, 4, 0xdc4a3a);
  F.poster(px, 82, 34, 24, 32, 'photo'); F.poster(px, 114, 34, 22, 28, 'chart');
  px.rect(144, 34, 14, 40, 0xffffff); for (let i = 0; i < 6; i++) px.rect(148, 38 + i * 6, 7 - i, 4 - (i > 3 ? 2 : 0), INK_SOFT);
  // Giường khám.
  prop(art, 116, 84, 82, 66, 132, (p) => {
    F.block(p, 122, 138, 66, 16, 16, R.metal, 6);
    p.poly([[123, 121], [187, 121], [192, 107], [128, 107]], 0xf3f5f7, INK); p.poly([[172, 119], [186, 119], [190, 109], [176, 109]], 0xffffff, INK_SOFT);
    p.poly([[124, 121], [160, 121], [165, 108], [129, 108]], 0x9ccbee, 0x4077ab); p.rect(123, 121, 40, 7, 0x7fb2dc);
  });
  px.rect(112, 18, 78, 2, R.metal[3]); for (let i = 0; i < 16; i++) px.rect(168 + i, 20, 1, 78, (i % 5 < 2 ? R.wallMint[2] : R.wallMint[0]) as Hex);
  prop(art, 14, 96, 70, 60, 146, (p) => { F.block(p, 22, 152, 50, 24, 11, R.woodPale, 4); F.monitor(p, 28, 126, true); p.box(56, 119, 10, 5, 0xdc4a3a, INK); p.rect(60, 120, 2, 3, 0xffffff); });
  F.officeChair(px, 44, 122, R.blue);
 
  if (lv >= 2) { px.box(82, 74, 20, 30, R.white[1], INK); px.path([[84, 84], [88, 84], [90, 79], [93, 90], [95, 84], [100, 84]], 0x55d06a); }
  if (lv === 3) F.plant(px, 104, 122, 1, R.white, 7);
};

const labTin: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallBlue, R.wallBlue, R.wallWhite], accents: [R.steelBlue, R.blue, R.navy], floors: [R.floorGrey, R.floorGrey, R.woodPale] });
  F.blackboard(px, 96, 34, 108, 38, lv === 3);
  F.poster(px, 58, 34, 22, 30, 'chart'); F.poster(px, 222, 34, 22, 30, 'calendar');
  px.poly(F.wallQuad(w, 'right', 0.15, 0.82, 32, 74), R.board[3], INK); px.path(F.wallQuad(w, 'right', 0.15, 0.82, 32, 74), R.metal[2], 2, true);
  art.fixtures.push({ kind: 'wall_fan', x: 40, y: 32 }, { kind: 'wall_fan', x: 256, y: 32 });
 
  const rows = [{ y: 122, xs: [32, 180], cw: 44 }, { y: 151, xs: [20, 182], cw: 48 }];
  for (const row of rows) for (const x of row.xs) {
    const W = row.cw * 2;
    prop(art, x - 6, row.y - 52, W + 20, 56, row.y - 1, (p) => {
      F.table(p, x, row.y, W, 22, 11, R.woodPale, 0);
      for (const i of [0, 1]) {
        const mx = x + 8 + i * row.cw;
        F.monitor(p, mx, row.y - 26, lv > 1 || (i + row.y) % 2 === 0, lv > 1);
        p.box(mx - 1, row.y - 25, 22, 4, lv > 1 ? R.plastic[1] : R.metal[0], INK_SOFT); p.box(mx + 25, row.y - 25, 4, 3, R.plastic[1], INK_SOFT);
      }
      p.box(x + row.cw - 4, row.y - 14, 9, 14, R.plastic[2], INK); p.dot(x + row.cw, row.y - 11, 0x55d06a);
    });
    for (const i of [0, 1]) { const cx = x + 20 + i * row.cw; prop(art, cx - 12, row.y - 26, 26, 34, row.y + 7.6, (p) => F.officeChair(p, cx, row.y + 6, lv === 3 ? R.red : R.plastic)); }
  }
};

const flask = (px: Px, x: number, y: number, c: Hex) => { px.part(INK, (p) => { p.poly([[x - 1, y - 9], [x + 2, y - 9], [x + 2, y - 6], [x + 5, y], [x - 4, y], [x - 1, y - 6]], (_, j) => (j > y - 4 ? c : 0xe0f1f4)); }); };

const labKhtn: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallWhite, R.wallWhite, R.wallBlue], accents: [R.steelBlue, R.wallBlue, R.blue], floors: [R.floorGrey, R.floorTeal, R.floorGrey], wet: true });
  F.locker(px, 32, 106, 40, 62, R.white, true); F.locker(px, 76, 106, 30, 62, R.metal, true);
  for (let i = 0; i < 5; i++) flask(px, 38 + i * 13, 40, [0x55904a, 0xf9693a, 0x4077ab, 0x9a7bb8, 0xf9c846][i] as Hex);
  F.poster(px, 116, 32, 34, 26, 'chart');
  px.rect(112, 74, 56, 3, R.wood[1]); for (let i = 0; i < 4; i++) flask(px, 119 + i * 13, 73, [0x4077ab, 0xdc4a3a, 0x8fc04f, 0xf9c846][i] as Hex);
  F.sideWindow(px, w, 'right', 0.15, 0.82, 30, 76, 'tree');
  // Bộ xương tên Tèo.
  px.part(INK, (p) => { p.ellipse(158, 82, 4, 4, R.white[0]); p.rect(157, 87, 2, 14, R.white[1]); for (let i = 0; i < 4; i++) p.rect(154, 89 + i * 3, 9, 1, R.white[0]); p.line(156, 101, 153, 113, R.white[1]); p.line(160, 101, 163, 113, R.white[1]); });
 
  prop(art, 40, 96, 122, 58, 140, (p) => {
    F.block(p, 50, 146, 100, 26, 14, R.plastic, 4);
    for (const x of [54, 87, 120]) p.box(x, 124, 27, 18, (_, j) => (j < 128 ? 0xffffff : 0xe4e8ec), INK_SOFT);
    flask(p, 66, 118, 0x55d06a); flask(p, 80, 117, 0xf9693a);
    p.part(INK, (q) => { q.rect(108, 115, 13, 3, R.steelBlue[2]); q.line(112, 115, 112, 104, R.metal[1], 3); q.line(110, 103, 117, 107, R.metal[0], 3); });
    p.box(128, 110, 14, 7, R.metal[1], INK); p.path([[133, 109], [133, 103], [138, 103]], R.metal[2], 2);
  });
  for (const x of [66, 132]) prop(art, x - 10, 134, 22, 26, 155, (p) => F.stool(p, x, 158, R.woodPale));
  if (lv >= 2) { art.fixtures.push({ kind: 'steam', x: 66, y: 106 }); }
  if (lv === 3) { F.monitor(px, 80, 41, true); }
};

const phongNgheThuat: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallPeach, R.wallLilac, R.wallLilac], accents: [R.clay, R.purple, R.purple], floors: [R.floorTan, R.floorTan, R.wood] });
  // Khuông nhạc vẽ tường.
  for (let i = 0; i < 5; i++) for (let x = 34; x < 92; x++) px.dot(x, 22 + i * 3 + Math.sin(x / 9) * 3, 0x7d5f9c);
  for (const [i, x] of [40, 54, 66, 80].entries()) { const y = 28 + (i % 3) * 3 + Math.sin(x / 9) * 3; px.ellipse(x, y, 2, 1.5, INK); px.rect(x + 2, y - 8, 1, 8, INK); px.rect(x + 3, y - 8, 2, 2, INK); }
 
  F.poster(px, 98, 38, 24, 20, 'art'); F.poster(px, 32, 48, 34, 26, 'notice');
  F.sideWindow(px, w, 'right', 0.14, 0.84, 30, 78, 'tree');
  F.bookcase(px, 34, 108, 34, 30, R.wood, 9, 2);
  // Guitar treo tường.
  px.part(INK, (p) => { p.ellipse(82, 92, 7, 6, R.wood[1]); p.ellipse(82, 83, 5, 4, R.wood[1]); p.rect(81, 62, 3, 20, R.wood[3]); p.rect(80, 58, 5, 5, R.wood[4]); }); px.ellipse(82, 87, 2, 2, INK);
  // Giá vẽ.
  prop(art, 92, 66, 38, 62, 122, (p) => { p.line(98, 124, 108, 70, R.wood[2], 2); p.line(122, 124, 112, 70, R.wood[2], 2); p.box(96, 76, 28, 32, 0xfbfaf4, R.wood[3]); p.ellipse(106, 88, 5, 5, 0x9a7bb8); p.ellipse(114, 94, 5, 5, 0x8fc04f); p.ellipse(110, 99, 3, 3, 0xf9693a); p.box(94, 108, 32, 3, R.wood[1], INK); });
  // Đàn piano.
  prop(art, 142, 82, 54, 62, 132, (p) => { F.block(p, 150, 138, 40, 40, 9, R.plastic, 4); p.box(144, 114, 14, 5, 0xfbfaf4, INK); for (let i = 0; i < 5; i++) p.rect(146 + i * 2 + (i > 2 ? 1 : 0), 115, 1, 2, INK); p.box(160, 78, 16, 12, 0xfbfaf4, INK_SOFT); p.box(144, 118, 4, 19, R.plastic[2], INK); });
  prop(art, 122, 118, 26, 24, 134, (p) => F.stool(p, 134, 138, R.wood));
  px.rect(64, 104, 2, 44, R.metal[3]); px.ellipse(65, 102, 3, 3, R.plastic[1], INK); px.line(58, 149, 72, 149, INK, 2);
  if (lv >= 2) { prop(art, 14, 112, 46, 44, 148, (p) => { p.ellipse(36, 138, 13, 12, R.red[1], INK); p.ellipse(36, 138, 9, 8, 0xf3f5f7, INK); p.ellipse(20, 128, 7, 3, R.gold[1], INK); p.line(20, 130, 20, 152, R.metal[2]); p.ellipse(52, 124, 6, 3, R.gold[1], INK); p.line(52, 126, 52, 152, R.metal[2]); }); }
  if (lv === 3) for (let i = 0; i < 6; i++) px.box(130 + i * 7, 30 + (i % 2) * 7, 6, 12, R.purple[2 + (i % 2)] as Hex, R.purple[4]);
};

const phongNgoaiNgu: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallLilac, R.wallLilac, R.wallWhite], accents: [R.purple, R.purple, R.purple], floors: [R.floorGrey, R.floorGrey, R.woodPale] });
  F.poster(px, 98, 30, 104, 42, 'map');
  for (const [i, x] of [40, 60, 212, 232].entries()) { px.box(x, 34, 17, 12, [0xdc4a3a, 0xf3f5f7, 0x305c89, 0xffffff][i] as Hex, INK_SOFT); if (i === 0) px.rect(x + 7, 38, 3, 3, 0xf9c846); if (i === 1) px.ellipse(x + 8, 40, 3, 3, 0xdc4a3a); if (i === 2) { px.rect(x + 1, 39, 15, 2, 0xf3f5f7); px.rect(x + 7, 35, 2, 10, 0xf3f5f7); } if (i === 3) { px.rect(x + 1, 35, 5, 10, 0x305c89); px.rect(x + 11, 35, 5, 10, 0xdc4a3a); } }
  F.poster(px, 42, 54, 30, 20, 'cert'); F.poster(px, 222, 54, 26, 20, 'chart');
  F.sideWindow(px, w, 'right', 0.14, 0.82, 32, 76, 'sky');
  for (const row of [{ y: 124, xs: [28, 92, 156, 220], cw: 52 }, { y: 151, xs: [18, 88, 158, 228], cw: 56 }]) for (const x of row.xs) {
    prop(art, x - 4, row.y - 50, row.cw + 8, 54, row.y - 1, (p) => {
      F.table(p, x, row.y, row.cw, 22, 10, R.woodPale, 0);
      p.box(x, row.y - 46, row.cw, 16, (i, j) => ((i + j) % 17 < 3 ? 0xffffff : R.glass[1]), R.purple[3]);
      F.monitor(p, x + 15, row.y - 25, true); p.path([[x + 5, row.y - 28], [x + 5, row.y - 33], [x + 11, row.y - 33], [x + 11, row.y - 28]], 0xdc4a3a, 2);
    });
    prop(art, x + 14, row.y - 26, 26, 34, row.y + 7.6, (p) => F.officeChair(p, x + 26, row.y + 6, lv === 3 ? R.red : R.purple));
  }
};

const kyTucXa: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallCream, R.wallBlue, R.wallCream], accents: [R.clay, R.blue, R.wood], floors: [R.floorTan, R.floorTan, R.woodPale] });
  F.sideWindow(px, w, 'right', 0.14, 0.82, 32, 78, 'sky');
  F.backWindow(px, 128, 32, 44, 36);
  const sheets: Ramp[] = [R.blue, R.pinkCloth, R.green, R.purple];
  for (const [i, x] of [34, 188].entries()) {
    for (const [j, y] of [58, 92].entries()) {
      const c = sheets[i * 2 + j] as Ramp;
      px.poly([[x, y], [x + 80, y], [x + 76, y - 9], [x + 4, y - 9]], 0xf3f5f7, INK); px.poly([[x + 24, y], [x + 80, y], [x + 76, y - 9], [x + 26, y - 9]], c[1] as Hex, INK);
      px.box(x + 4, y - 10, 16, 6, 0xffffff, INK_SOFT); px.box(x, y, 80, 7, lv === 1 ? R.steelBlue[2] : R.wood[1], INK);
    }
    for (const lx of [x - 1, x + 77]) px.box(lx, 38, 4, 72, lv === 1 ? R.steelBlue[2] : R.wood[2], INK);
    for (let k = 0; k < 4; k++) px.rect(x + 60, 66 + k * 7, 12, 2, R.metal[2]);
    px.rect(x + 59, 62, 2, 34, R.metal[2]); px.rect(x + 72, 62, 2, 34, R.metal[2]);
  }
  F.locker(px, 124, 108, 24, 34, R.steelBlue); F.locker(px, 152, 108, 24, 34, R.steelBlue);
  prop(art, 40, 108, 72, 48, 140, (p) => { F.table(p, 48, 146, 54, 22, 11, R.woodPale, 2); p.box(56, 117, 12, 5, 0x7fb2dc, INK_SOFT); p.box(80, 115, 7, 8, 0xf9c846, INK_SOFT); });
  prop(art, 204, 120, 40, 34, 144, (p) => { F.block(p, 210, 150, 26, 18, 9, R.red, 0); p.rect(220, 128, 7, 3, R.metal[0]); });
  px.ellipse(150, 134, 34, 9, R.pinkCloth[1], R.pinkCloth[3]); px.ellipse(150, 134, 24, 6, R.pinkCloth[0]);
 
  if (lv === 3) { F.plant(px, 118, 122, 0.9, R.white, 3); F.monitor(px, 156, 72, true); }
};

const hoiTruong: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallPeach, R.wallPeach, R.wallCream], accents: [R.clay, R.red, R.woodDark], floors: [R.floorTan, R.floorTan, R.wood] });
  // Sân khấu.
  px.rect(44, 16, 212, 72, (x, y) => ditherRamp([0x3b5f8d, 0x2e4a72, 0x243a5a], (y - 16) / 72, x, y));
  px.box(110, 28, 80, 30, 0xdc4a3a, 0x932824);
  const star: Pt[] = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 4 : 10; return [150 + Math.cos(a) * r, 44 + Math.sin(a) * r] as Pt; });
  px.poly(star, 0xf9c846);
  for (const side of [0, 1]) for (let i = 0; i < 42; i++) { const x = side ? 256 - i : 44 + i; const len = 72 - Math.max(0, i - 24) * 1.4; px.rect(x, 16, 1, len, (i % 8 < 2 ? R.red[4] : i % 8 < 5 ? R.red[2] : R.red[1]) as Hex); }
  for (let i = 0; i < 212; i++) px.rect(44 + i, 16, 1, 9 + Math.abs(Math.sin(i / 9)) * 5, (i % 9 < 3 ? R.red[3] : R.red[1]) as Hex);
  px.rect(44, 14, 212, 3, 0xf9c846);
  F.block(px, 40, 104, 220, 14, 5, R.wood, 0);
  F.block(px, 76, 90, 22, 26, 5, R.woodDark, 0); px.path([[87, 58], [87, 50]], R.metal[2]); px.ellipse(87, 49, 2, 2, INK);
  px.box(214, 68, 18, 22, R.plastic[2], INK); px.ellipse(223, 82, 5, 5, R.plastic[0], INK); px.ellipse(223, 72, 3, 3, R.plastic[0], INK);
  for (const x of [70, 150, 230]) { px.box(x - 5, 2, 11, 9, R.plastic[1], INK); px.rect(x - 3, 11, 7, 2, 0xffe9a8); }
  if (level >= 5) {
    // Hoa bày dọc mép sân khấu và hai luồng đèn chiếu.
    for (let i = 0; i < 9; i++) { const x = 52 + i * 24; F.bush(px, x, 97, 18, 11, 5 + i, true); }
    for (const [x0, x1] of [[74, 118], [226, 182]] as const) px.tintPoly([[x0 - 4, 14], [x0 + 4, 14], [x1 + 16, 88], [x1 - 16, 88]], 0xfff2b0, 0.2);
  }
  for (const row of [{ y: 124, n: 8, x0: 36, dx: 30 }, { y: 141, n: 8, x0: 30, dx: 32 }, { y: 158, n: 7, x0: 42, dx: 36 }]) prop(art, 0, row.y - 28, w, 32, row.y + 0.6, (p) => {
    for (let i = 0; i < row.n; i++) { const x = row.x0 + i * row.dx; const c = lv === 1 ? R.blue : lv === 2 ? R.red : R.purple; p.box(x, row.y - 24, 22, 17, (_, j) => (j < row.y - 21 ? c[0] : c[2]), INK); p.box(x - 2, row.y - 11, 26, 6, c[3], INK); p.rect(x + 1, row.y - 5, 3, 5, INK); p.rect(x + 18, row.y - 5, 3, 5, INK); }
  });
};

const PAINTERS: Partial<Record<RoomTypeId, Painter>> = {
  phong_hoc: phongHoc,
  phong_giao_vien: phongGiaoVien,
  phong_hieu_truong: phongHieuTruong,
  lan_xe: lanXe,
  nha_ve_sinh: nhaVeSinh,
  can_tin: canTin,
  thu_vien: thuVien,
  phong_y_te: phongYTe,
  lab_tin: labTin,
  lab_ly_hoa_sinh: labKhtn,
  phong_nghe_thuat: phongNgheThuat,
  phong_ngoai_ngu: phongNgoaiNgu,
  ky_tuc_xa: kyTucXa,
  hoi_truong: hoiTruong,
  phong_doan: New.phongDoan,
  phong_giao_vu: New.phongGiaoVu,
  phong_quoc_phong: New.phongQuocPhong,
  phong_phat_thanh: New.phongPhatThanh,
  phong_tam_ly: New.phongTamLy,
  phong_doi_tuyen: New.phongDoiTuyen,
  xuong_cong_nghe: New.xuongCongNghe,
  vuon_sinh_hoc: New.vuonSinhHoc,
  phong_truyen_thong: New.phongTruyenThong,
  nha_the_chat: New.nhaTheChat,
  cong_phu: New.congPhu,
};

const S_ROOMS: readonly RoomTypeId[] = ['cong_phu', 'phong_giao_vu', 'phong_phat_thanh', 'phong_tam_ly', 'lan_xe', 'nha_ve_sinh', 'phong_y_te', 'lab_ly_hoa_sinh', 'phong_nghe_thuat'];

/** Phòng tự bày đồ theo từng bậc, không dùng bộ sắm thêm chung. */
const OWN_STEPS: readonly RoomTypeId[] = ['phong_hoc', 'lan_xe', 'nha_ve_sinh', 'cong_phu'];

export function paintRoom(type: RoomTypeId, level: RoomLevel): RoomArt {
  const w = SLOT_WIDTH[S_ROOMS.includes(type) ? 'S' : 'L'];
  const art: RoomArt = { base: finePx(w, H), props: [], fixtures: [] };
  const [second, third] = type === 'phong_hoc' ? [4, 8] : [4, 7];
  PAINTERS[type]?.(art.base, w, level >= third ? 3 : level >= second ? 2 : 1, art, level);
  if (!OWN_STEPS.includes(type)) upgrades(art.base, w, level, art, type);
  art.props.sort((a, b) => a.baseline - b.baseline);
  soften(art.base, { round: false });
  roomLight(art.base, w);
  for (const prop of art.props) {
    contactShadow(art.base, prop);
    soften(prop.sprite);
  }
  return art;
}

/** Bóng tiếp đất mềm hai lớp dưới chân đồ đạc. */
function contactShadow(base: Px, { sprite, x, y }: RoomArt['props'][number]): void {
  let [left, right, bottom] = [sprite.w, 0, 0];
  for (let j = sprite.h - 1; j >= 0 && bottom === 0; j--) for (let i = 0; i < sprite.w; i++) if (sprite.alphaAt(i, j)) bottom = j;
  for (let j = Math.max(0, bottom - 3); j <= bottom; j++) for (let i = 0; i < sprite.w; i++) if (sprite.alphaAt(i, j)) { left = Math.min(left, i); right = Math.max(right, i); }
  if (right <= left) return;
  const cx = Math.round(x + (left + right) / 2 + 2), cy = Math.round(y + bottom), rx = (right - left) / 2;
  base.tintEllipse(cx, cy, rx + 5, 5, 0x6b4a5e, 0.13);
  base.tintEllipse(cx, cy, rx + 2, 3, 0x6b4a5e, 0.17);
}

/** Ánh sáng phòng: góc trần và chân tường dịu xuống, một vệt nắng xiên từ cửa sổ bên phải. */
function roomLight(px: Px, w: number): void {
  for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {
    const corner = Math.max(0, 1 - Math.min(x, w - 1 - x) / 40) * 0.5 + Math.max(0, 1 - y / 30) * 0.7 + Math.max(0, 1 - Math.abs(y - F.FLOOR_LINE) / 9) * 0.35;
    const shade = Math.round(Math.min(1, corner) * 6) / 6;
    if (shade > 0) px.tint(x, y, 0x7a5a72, shade * 0.17);
    // Vệt nắng: hai dải song song, mép nhạt dần từng nấc.
    const slope = y > F.FLOOR_LINE ? (y - F.FLOOR_LINE) * 1.5 : (F.FLOOR_LINE - y) * -0.75;
    const along = w * 0.8 - x - slope;
    for (const [at, half] of [[0, 20], [52, 15]] as const) {
      const edge = 1 - Math.abs(along - at) / half;
      if (edge > 0 && y > 26) px.tint(x, y, 0xfff0c4, Math.min(1, Math.ceil(edge * 4) / 3) * (y > F.FLOOR_LINE ? 0.2 : 0.1));
    }
  }
}

/** Phòng thô chưa hoàn thiện: gạch trần, bao xi măng, thang và tấm bạt. */
export function paintUnfinished(w: number, seed: number, locked: boolean): Px {
  const px = finePx(w, H);
  F.roomShell(px, w, R.cement, R.cement, 'cement', 0.8);
  px.rect(F.INSET + 1, 0, w - F.INSET * 2 - 1, F.FLOOR_LINE, (x, y) => {
    const n = hash2(x >> 4, y >> 4, seed) * 0.4 + Math.abs(x / w - 0.5) + (y / 200);
    if (n < 0.42) return null;
    const row = Math.floor(y / 7), off = (row % 2) * 7;
    if (y % 7 === 0 || (x + off) % 14 === 0) return R.cement[1];
    return R.brick[1 + Math.floor(hash2(Math.floor((x + off) / 14), row, seed) * 3)] as Hex;
  });
  px.rect(w / 2 - 34, 34, 68, 44, (x, y) => ditherRamp([0x8fb3c2, 0x7199ab], (y - 34) / 44, x, y)); px.path([[w / 2 - 34, 34], [w / 2 + 33, 34], [w / 2 + 33, 77], [w / 2 - 34, 77]], INK, 1, true);
  for (let i = 1; i < 4; i++) px.rect(w / 2 - 34 + i * 17, 34, 2, 44, R.wood[2]);
  // Bao xi măng, gạch, thang.
  for (const [i, [x, y]] of ([[34, 132], [54, 132], [44, 123]] as const).entries()) { px.box(x, y - 9, 21, 10, i === 1 ? 0xd8d2c4 : 0xc9c3b6, INK); px.rect(x + 6, y - 6, 9, 3, 0x4077ab); }
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) px.box(w - 82 + i * 13 + r * 6, 136 - r * 7, 13, 7, R.brick[1 + ((i + r) % 2)] as Hex, INK);
  px.line(w * 0.62, 128, w * 0.7, 40, R.wood[2], 3); px.line(w * 0.62 + 14, 128, w * 0.7 + 12, 40, R.wood[2], 3);
  for (let i = 0; i < 9; i++) px.line(w * 0.62 + 2 + i * 2.2 * (w / 300), 122 - i * 9, w * 0.62 + 15 + i * 2.2 * (w / 300), 122 - i * 9, R.wood[1], 2);
  soften(px, { round: false, blend: 110 });
  px.tintRect(0, 0, w, H, 0x6a5a72, locked ? 0.44 : 0.14);
  return px;
}
