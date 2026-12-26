import type { RoomLevel, RoomTypeId, SocietyId } from '../types';
import { clubPainter } from './clubRooms';
import { SLOT_WIDTH, SPREAD, shiftOf } from '../engine/worldLayout';
import { phongHoc } from './classroom';
import { staffShed, studentShed } from './ground';
import * as F from './roomKit';
import { INK, INK_SOFT, R } from './ramps';
import { soften } from './soften';
import { TONE, crisp } from './crisp';
import * as New from './roomsNew';
import { Layout, RoomPx } from './roomKit';
import { Px, finePx, hash2, mixHex, roundCorners, type Hex, type Ramp } from './px';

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
  /** Đã đặt theo chỗ thật của phòng, không giãn theo đồ đạc nữa. */
  fixed?: boolean;
}
export interface RoomArt {
  /** Đổi tọa độ khung cũ của phòng (nơi đặt người, hơi nước, khói bếp) sang chỗ thật. */
  at: (x: number, y: number) => readonly [number, number];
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
  /** Sàn để trống, không trải thảm: sân bóng của Nhà thể chất. */
  court?: boolean;
  /** Vách kính cao tới trần, không treo đèn chùm. */
  glass?: boolean;
}
const faded = (ramp: Ramp): Ramp => ramp.map((c) => mixHex(c, 0x9b8a6c, 0.24)) as unknown as Ramp;

/**
 * Vỏ phòng theo bậc: 1 tường nứt sàn xi măng · 2 trát lại, lát gạch · 3 sơn chân tường · 4 ốp gạch, sàn ô cờ ·
 * 6 trần thạch cao · 7 ốp gỗ, sàn gỗ hoặc đá · 8 đèn hắt · 9 giấy dán tường, thảm · 10 sàn đá hoa, viền vàng, đèn chùm.
 */
export const shell = (px: Px, w: number, era: Era, level: RoomLevel, t: Theme): void => F.inPlace(px, () => paintShell(px, w, era, level, t));
function paintShell(px: Px, w: number, era: Era, level: RoomLevel, t: Theme): void {
  const FL = F.FLOOR_LINE;
  const wall = t.walls[era - 1] as Ramp, accent = t.accents[era - 1] as Ramp, floor = t.floors[era - 1] as Ramp;
  if (level === 1) F.roomShell(px, w, faded(wall), R.cement, 'cement', 0.8);
  else F.roomShell(px, w, wall, level === 10 && !t.court ? MARBLE : floor, (level === 10 && !t.court) || (era === 3 && t.wet) ? 'marble' : era === 1 ? 'tile' : era === 2 ? 'check' : 'wood');
  if (level === 2) F.stripe(px, w, 14, 17, accent);
  if (level === 3) F.wainscot(px, w, accent, 'paint');
  if (level >= 4) F.wainscot(px, w, accent, era === 2 || t.wet ? 'tile' : 'panel', era === 2 ? 27 : 33);
  if (level >= 5) {
    F.frieze(px, w, accent);
  }
  if (level >= 9 && t.wet) F.mat(px, w, accent);
  if (level >= 9) {
    F.wallpaper(px, w, 44, wall, accent);
    if (!t.wet && !t.court) F.carpet(px, w, accent === R.woodDark || accent === R.wood ? R.red : accent);
  }
  if (level >= 6) F.ceiling(px, w, level >= 8 ? mixHex(accent[0] as Hex, 0xffe9a8, 0.6) : null);
  else if (level === 1) F.bareBulb(px, Math.round(w * 0.3));
  else { F.tubeLight(px, Math.round(w * 0.2) - 6); F.tubeLight(px, Math.round(w * 0.8) - 28); }
  if (level === 10) {
    for (const x of [F.INSET + 1, w - F.INSET - 7]) { px.slab(x, 14, 6, FL - 19, 1.5, (i) => (i < x + 1.6 ? 0xfff2bd : i > x + 4.5 ? R.gold[2] : R.gold[1]), undefined, 1, true); px.slab(x - 1, 14, 8, 5, 2, R.gold[0], R.gold[3], 0.5); }
    px.rect(F.INSET, 14, w - F.INSET * 2, 2, R.gold[1]); px.rect(F.INSET, 16, w - F.INSET * 2, 1, R.gold[3]);
    // Đèn chùm nằm giữa biển phòng, điều hòa (bên trái) và đồng hồ (bên phải).
    if (!t.court && !t.glass) for (const at of w >= 300 ? [0.3, 0.745] : [0.745]) F.chandelier(px, Math.round(w * at));
  }
}
const MARBLE: Ramp = [0xfdfaf2, 0xf0ebdf, 0xdfd6c4, 0xc7b99f, 0xa8967a];

/** Món sắm thêm ở từng bậc của phòng chức năng; phòng học, lán xe và nhà vệ sinh có cách bày riêng. */
function upgrades(px: Px, w: number, level: RoomLevel, art: RoomArt, type: RoomTypeId, club?: SocietyId): void {
  F.inPlace(px, () => sharedSteps(px, w, level, art, type, club));
}
function sharedSteps(px: Px, w: number, level: RoomLevel, art: RoomArt, type: RoomTypeId, club?: SocietyId): void {
  const floor = F.FLOOR_LINE + 27, windowed = !['can_tin', 'lab_tin', 'hoi_truong', 'vuon_sinh_hoc', 'nha_the_chat'].includes(type);
  const at = (x: number) => Math.round((x * w) / 300);
  if (level >= 3 && type === 'vuon_sinh_hoc') F.plant(px, 14, floor, level >= 7 ? 0.95 : 0.7, level >= 7 ? R.white : R.brick, 5);
  else if (level >= 3) {
    const cx = type === 'hoi_truong' ? 360 : at(262) - 4; F.wallClock(px, cx, 24, 7);
    F.plant(px, 14, floor, level >= 7 ? 0.95 : 0.7, level >= 7 ? R.white : R.brick, 5);
  }
  if (level >= 6) F.aircon(px, 52, 15, w < 300 ? 30 : 40);
  if (level >= 5) {
    // Quạt treo vào khoảng trống giữa biển phòng và đồng hồ; Hội trường thì cạnh màn sân khấu.
    const planets = club === 'thien_van';
    if (level < 8 && !['can_tin', 'lab_tin', 'vuon_sinh_hoc'].includes(type) && !(planets && level > 5)) art.fixtures.push({ kind: 'wall_fan', x: type === 'hoi_truong' || planets ? 40 : w >= 300 ? 254 : 192, y: type === 'hoi_truong' ? 42 : 25, fixed: true });
    if (windowed) F.curtains(px, w, level >= 9 ? R.gold : level >= 7 ? R.red : R.leafCool);
  }
  if (level >= 6) { px.box(F.INSET + 4, 15, 10, 8, R.white[1], INK_SOFT); px.ellipse(F.INSET + 9, 19, 2, 2, R.metal[2]); }
  if (level >= 8) { F.sideScreen(px, w, 'left', 0.14, 0.9, 42, 80); }
  if (level >= 10 && type !== 'phong_hieu_truong') F.plant(px, w - 13, floor, 1, R.gold, 8);
}

const phongGiaoVien: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallMint, R.wallMint, R.wallCream], accents: [R.leafCool, R.green, R.wood], floors: [R.floorTeal, R.floorGrey, R.woodPale] });
  F.poster(px, 124, 34, 30, 22, 'cert');
  F.poster(px, 162, 34, 24, 32, 'calendar');
  F.sideBoard(px, w, 'left', 0.22, 0.74, 46, 74, R.wood, 0xfff4d3);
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
    p.slab(34, 122, 34, 23, 3, R.wood[4]); p.slab(34, 122, 34, 3, 1.5, R.wood[3]);
    p.box(20, 124, 10, 7, R.wood[1], INK_SOFT); p.box(74, 124, 11, 7, R.wood[1], INK_SOFT);
    p.poly([[58, 113], [74, 113], [77, 103], [61, 103]], R.plastic[2], INK); p.rect(63, 105, 11, 6, R.screen[1]);
    p.box(34, 109, 13, 6, 0xfbfaf4, INK_SOFT); p.box(48, 111, 8, 5, 0x8fc04f, INK_SOFT);
    p.part(INK, (q) => { q.curve([[22, 113], [19.5, 104], [27, 97]], R.navy[0], 1.4); q.poly([[24, 94], [33, 98], [29, 103], [21, 100]], R.navy[0]); q.slab(18, 111.5, 8, 2.5, 1.2, R.navy[1]); });
  });
  F.officeChair(px, 58, 119, R.steelBlue);
  // Bộ bàn ghế tiếp khách: ghế gỗ, ghế nệm, rồi ghế da.
  const seat = (p: Px, x: number, base: number, dir: 1 | -1) => (lv === 1 ? F.chairSide(p, x, base, dir, R.wood) : F.armchair(p, x, base, dir, lv === 2 ? R.leafCool : R.brick));
  prop(art, 156, 114, 34, 46, 144, (p) => seat(p, 164, 150, 1));
  prop(art, 184, 104, 62, 52, 146, (p) => {
    F.table(p, 192, 150, 44, 22, 14, lv === 3 ? R.woodDark : R.wood, 3);
    p.part(INK, (q) => { q.rect(207, 116, 4, 3, 0xffffff); q.rect(225, 116, 4, 3, 0xffffff); q.poly([[214, 118], [222, 118], [220, 110], [216, 110]], R.leafCool[1]); });
  });
  prop(art, 232, 114, 36, 46, 144, (p) => seat(p, 242, 150, -1));
};

/** Bàn lớn quay ra cửa, tủ kính đựng cúp và bộ bàn ghế uống trà tiếp phụ huynh. */
const phongHieuTruong: Painter = (px, w, lv, art, level) => {
  const wood = lv === 1 ? R.wood : R.woodDark, seat = lv === 1 ? R.wood : lv === 2 ? R.leafCool : R.red;
  shell(px, w, lv, level, { walls: [R.wallPeach, R.wallCream, R.wallCream], accents: [R.brick, R.wood, R.woodDark], floors: [R.floorTeal, R.floorTan, R.wood] });
  F.sideWindow(px, w, 'right', 0.12, 0.82, 28, 76, 'tree', lv === 1);
  // Trống đồng cách điệu trên tường, hai bên là bằng khen và bản đồ trường.
  F.bronzeDrum(px, 92, 44, 15);
  if (level >= 2) F.poster(px, lv > 1 ? 36 : 40, lv > 1 ? 29 : 34, 26, lv > 1 ? 18 : 20, 'cert');
  if (level >= 3) F.poster(px, 118, 29, 30, lv > 1 ? 20 : 22, 'cert');
  F.poster(px, 156, 32, 34, 26, 'map');
  if (lv > 1) F.poster(px, 118, 57, 30, 20, 'photo');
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
    p.box(68, 113, 32, 7, R.gold[1], INK); F.scribble(p, 73, 116.5, 23, 4, 0x8a4b26);
    p.part(INK, (q) => { q.slab(118, 92, 1.5, 21, 0.7, R.metal[0]); q.slab(119, 93, 14, 9.5, 1.5, 0xe2432f); }); F.star(p, 126, 98, 3, 0xf9c846);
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

const nhaVeSinh: Painter = (px, w, lv, art, level) => {
  const wall = level === 1 ? faded(R.wallCream) : lv === 1 ? R.wallCream : lv === 2 ? R.wallBlue : R.wallWhite, accent = lv === 1 ? R.wallMint : lv === 2 ? R.blue : R.leafCool;
  F.roomShell(px, w, wall, level === 1 ? R.cement : level === 10 ? MARBLE : lv === 3 ? R.wallWhite : R.floorGrey, level === 1 ? 'cement' : lv === 3 ? 'marble' : lv === 2 ? 'check' : 'tile', level === 1 ? 0.8 : 0);
  // Gạch men bo góc: bậc 1 rụng từng viên, về sau có đường viền màu và ốp cao tới trần.
  const top = level === 1 ? 62 : lv === 1 ? 44 : lv === 2 ? 30 : 16, base = level === 1 ? 0xe6e1cf : lv === 3 ? 0xfcfdfc : 0xf0f6f7;
  F.ceramic(px, w, 6, F.FLOOR_LINE - top, (c, r) => (level === 1 && hash2(c, r, 13) > 0.8 ? null : level >= 3 && r === 1 ? mixHex(accent[(c + 40) % 2] as Hex, 0xffffff, 0.12) : mixHex(base, level === 1 ? 0xcfc3a4 : 0xd5e6ea, hash2(c, r, 5) * 0.4)), level === 1 ? 0xb9ae96 : 0xcbd8dd);
  if (level >= 6) { F.ceiling(px, w, level >= 8 ? 0xbfe6f4 : null); F.aircon(px, 40, 15, 34); }
  // Ba buồng có cửa bo góc, khe thoáng dưới chân, biển nhỏ trên cửa.
  const door = level === 1 ? R.wood : level === 2 ? R.steelBlue : lv === 1 ? R.leafCool : lv === 2 ? R.blue : R.woodPale;
  F.group(px, () => {
    px.part(INK, (p) => p.slab(33, 41, 78, 64, 3, mixHex(door[1] as Hex, door[2] as Hex, 0.4)));
    for (let i = 0; i < 3; i++) {
      const x = 35 + i * 25.5;
      px.slab(x, 44, 23, 57, 2.6, (a, b) => (b < 45.4 || a < x + 1.2 ? mixHex(door[0] as Hex, 0xffffff, 0.35) : (door[0] as Hex)), mixHex(door[3] as Hex, INK, 0.2), 0.5, true);
      for (let k = 0; k < 3; k++) px.slab(x + 5, 49 + k * 3, 13, 1.2, 0.6, door[1] as Hex);
      px.slab(x + 4, 62, 15, 32, 2.4, null, door[1] as Hex, 1);
      if (level === 1) px.curve([[x + 6, 66], [x + 9, 74], [x + 8, 82], [x + 12, 88]], door[2] as Hex, 0.5);
      px.slab(x + 19, 74, 1.8, 5, 0.9, 0xf9d45e);
      if (level >= 2) px.slab(x + 10.5, 58, 2, 2, 1, i === 1 ? 0xee6b5b : 0x6fd68a);
      if (level >= 4) F.heart(px, x + 11.5, 77, 2.6, mixHex(door[0] as Hex, 0xffffff, 0.6));
    }
  });
  // Thảm chân êm trước dãy buồng, có chấm hoa nhỏ.
  if (level >= 5) F.group(px, () => { const c = lv === 3 ? 0xbfe0a0 : 0xf9c6d0; px.part(INK_SOFT, (p) => p.poly(roundCorners([[45, 109], [111, 109], [109, 122], [40, 122]], 4), c)); px.path(roundCorners([[47.5, 111], [108.5, 111], [106.5, 120], [43.5, 120]], 3), 0xfffaf0, 0.75, true); for (let i = 0; i < 4; i++) F.star(px, 53 + i * 15, 115.6, 1.8, 0xfffaf0); });
  // Gương và bồn rửa.
  if (level === 1) F.group(px, () => { F.mirror(px, 122, 48, 22, 24, R.metal[2]); px.curve([[127, 50], [131, 57], [130, 62], [136, 68]], R.metal[3], 0.5); });
  else F.mirror(px, lv < 3 ? 118 : 116, lv < 3 ? 44 : 40, lv < 3 ? 52 : 56, lv < 3 ? 28 : 31, lv === 2 ? R.blue[1] : lv === 3 ? R.gold[1] : R.metal[1]);
  F.group(px, () => {
    F.block(px, 116, 104, 54, 22, 7, level === 1 ? R.cement : level >= 9 ? R.plastic : lv === 3 ? R.woodPale : R.white, 0);
    for (const x of [128, 156]) { px.ellipse(x, 79, 9, 2.6, level === 1 ? R.cement[0] : 0xffffff, INK_SOFT); px.ellipse(x, 79.5, 5.5, 1.4, 0xcfe4ec); px.part(INK_SOFT, (p) => p.curve([[x, 77], [x, 71.5], [x + 2, 69.5], [x + 4, 71.5]], (level === 1 ? R.brick[0] : level >= 8 ? R.gold[1] : R.metal[0]) as Hex, 1.4)); if (level >= 8) px.dot(x, 72, 0x55d06a); }
    if (level >= 2) { px.box(105, 58, 8, 12, 0xffffff, INK_SOFT); px.slab(107, 66, 4, 2, 1, R.metal[2]); }
    if (level >= 5) { px.box(171, 54, 11, 16, 0xffffff, INK_SOFT); px.slab(173, 65.5, 7, 2, 1, 0x86d0ea); px.slab(174, 58, 5, 2, 1, 0x6fd68a); }
    if (level >= 9) for (const x of [120, 142, 167]) { px.part(INK_SOFT, (p) => p.slab(x, 73, 3, 5, 1.2, 0xffffff)); px.ellipse(x + 1, 71, 1.6, 1.6, 0xf5a3b4); px.ellipse(x + 3, 70, 1.4, 1.4, 0xf9c3cd); }
  });
  if (level === 1) F.bareBulb(px, 100, 12); else if (level < 4) F.lamp(px, 100, 10, R.steelBlue); else if (level < 6) { F.tubeLight(px, 40); F.tubeLight(px, 126); }
  // Xô, cây lau nhà, vũng nước ở bậc 1; cây xanh về sau.
  if (level < 7) F.group(px, () => { px.part(INK, (p) => p.curve([[30, 136], [36, 116]], R.wood[1], 1.6)); px.part(INK, (p) => { p.poly([[24, 133], [38, 133], [36, 148], [26, 148]], (i) => (i > 33 ? R.blue[2] : R.blue[1]) as Hex); p.slab(23, 131, 16, 3, 1.5, R.blue[0]); }); });
  if (level === 1) F.inPlace(px, () => { for (const [x, y, rx] of [[128, 150, 22], [150, 155, 12]] as const) { px.tintEllipse(x, y, rx, rx * 0.28, 0x7fb4cc, 0.5); px.tintEllipse(x - 3, y - 1, rx * 0.5, rx * 0.1, 0xffffff, 0.45); } });
  if (level < 4) px.part(INK, (p) => { p.poly([[139, 141], [150, 141], [146, 126], [143, 126]], 0xf9c846); p.slab(141, 133, 7, 2.5, 1, 0xfff0c0); });
  if (level >= 3) F.plant(px, 178, 122, lv === 3 ? 1.1 : 0.8, lv === 3 ? R.white : R.brick, 6);
  if (level >= 7) { F.plant(px, 18, 126, 1, level === 10 ? R.gold : R.white, 3); px.part(INK, (p) => p.slab(122, 25, 36, 9, 3, 0x5f6b78)); px.slab(126, 28, 28, 3, 1.5, 0x8fe6a4); }
  if (level === 10) { F.inPlace(px, () => { px.slab(F.INSET + 1, 15, w - F.INSET * 2 - 1, 2, 1, R.gold[1]); F.chandelier(px, 191); }); }
  if (level === 5) art.fixtures.push({ kind: 'wall_fan', x: 180, y: 28 });
};

const canTin: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallPeach, R.wallPeach, R.wallCream], accents: [R.clay, R.red, R.gold], floors: [R.floorGrey, R.floorTan, R.floorGrey], wet: true });
  // Bảng thực đơn.
  F.group(px, () => { px.part(INK, (p) => p.slab(35, 25, 72, 26, 3, R.wood[1])); for (const x of [38, 72]) { px.slab(x, 28, 32, 20, 2, 0x427f63); for (let r = 0; r < 4; r++) { F.scribble(px, x + 3, 31.5 + r * 4.4, 15 + (r % 3) * 2, r + x, 0xf1f7ee); px.slab(x + 23, 31 + r * 4.4, 6, 1.5, 0.7, 0xf9d45e); } } });
  F.poster(px, 126, 30, 32, 20, 'chart');
 
  // Quầy bánh mì.
  F.block(px, 28, 114, 56, 34, 8, R.wallWhite, 0); px.rect(31, 97, 50, 4, 0xdc4a3a);
  F.showcase(px, 28, 58, 56, 22);
  px.rect(30, 68, 52, 1, R.metal[1]);
  const bread = (x: number, y: number) => { px.ellipse(x, y, 6, 3, (_, j) => (j < y ? 0xf0b45c : 0xd38c4b), 0x8d5030); px.line(x - 3, y - 1, x - 1, y + 1, 0xffd98a); px.line(x + 1, y - 1, x + 3, y + 1, 0xffd98a); };
  for (let i = 0; i < 4; i++) { bread(36 + i * 13, 64); bread(36 + i * 13, 74); }
  for (let i = 0; i < 6; i++) bread(36 + i * 8, 54 - (i % 2) * 4);
  // Quầy chính.
  F.block(px, 118, 114, 88, 28, 10, R.metal, 0);
  F.showcase(px, 158, 58, 46, 27); px.rect(160, 70, 42, 1, R.metal[1]);
  for (let i = 0; i < 3; i++) { bread(166 + i * 13, 67); px.ellipse(166 + i * 13, 79, 5, 2, [0x8fc04f, 0xf9693a, 0xf9c846][i] as Hex, 0x65635f); }
  px.ellipse(134, 80, 10, 3, 0x8fc04f, INK); px.rect(130, 77, 3, 2, 0xdc4a3a);
  // Tủ nước ngọt.
  F.block(px, 216, 112, 36, 78, 6, R.red, 5); F.showcase(px, 220, 48, 28, 53); for (let r = 0; r < 4; r++) px.rect(221.5, 58.5 + r * 13, 25, 1, R.metal[1]);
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
  F.poster(px, 157, 30, 24, 28, 'art'); if (lv < 3) F.poster(px, 184, 34, 40, 24, 'map');
  F.bookcase(px, 192, 108, 52, 44, R.woodDark, 4, 3);
  F.group(px, () => { px.part(INK, (p) => { p.slab(141, 67, 12, 39, 3, (i) => (i < 143 ? 0xffffff : R.white[1])); }); px.part(INK, (p) => { p.slab(142, 50, 10, 16, 3.5, (i) => (i < 144.5 ? 0xd9f0fa : 0xa9d6ee), undefined, 1, true); }); }); px.rect(143, 74, 3, 3, 0xdc4a3a); px.rect(148, 74, 3, 3, 0x4077ab);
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
  F.group(px, () => { px.slab(143, 33, 16, 42, 2, 0xfffdf8, 0xc9b7a4, 0.5); for (let i = 0; i < 6; i++) { const n = 6 - i * 0.8; px.slab(151 - n / 2, 37 + i * 6.2, n, n * 0.75, 0.8, 0x8a7a86); } });
  // Giường khám.
  prop(art, 116, 84, 82, 66, 132, (p) => {
    F.block(p, 122, 138, 66, 16, 16, R.metal, 6);
    p.part(INK, (q) => { q.poly([[123, 122], [187, 122], [192, 107], [128, 107]], 0xfbfcfb); q.slab(122, 120, 66, 6, 2.5, 0xeef2f3); });
    p.part(INK_SOFT, (q) => { q.slab(172, 108, 17, 10, 4, 0xffffff); });
    p.part(0x5b8fc4, (q) => { q.poly([[125, 121], [160, 121], [165, 109], [130, 109]], 0xb9dcf3); q.slab(124, 120, 37, 7, 2.5, 0x9ccbee); }); F.heart(p, 142, 123.5, 1.8, 0xffffff);
  });
  F.group(px, () => { px.slab(112, 25.5, 78, 2, 1, R.metal[2]); F.hangCloth(px, 167, 27, 19, 74, R.wallMint, 3); });
  prop(art, 14, 96, 70, 60, 146, (p) => { F.block(p, 22, 152, 50, 24, 11, R.woodPale, 4); F.monitor(p, 28, 126, true); p.box(56, 119, 10, 5, 0xdc4a3a, INK); p.rect(60, 120, 2, 3, 0xffffff); });
  F.officeChair(px, 44, 122, R.blue);
 
  if (lv >= 2) { px.box(82, 74, 20, 30, R.white[1], INK); px.path([[84, 84], [88, 84], [90, 79], [93, 90], [95, 84], [100, 84]], 0x55d06a); }
  if (lv === 3) F.plant(px, 114, 118, 0.8, R.white, 7);
};

const labTin: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallBlue, R.wallBlue, R.wallWhite], accents: [R.steelBlue, R.blue, R.navy], floors: [R.floorGrey, R.floorGrey, R.woodPale] });
  F.blackboard(px, 96, 34, 108, 38, lv === 3);
  F.poster(px, 58, 34, 22, 30, 'chart'); F.poster(px, 222, 34, 22, 30, 'calendar');
  F.sideBoard(px, w, 'right', 0.14, 0.84, 32, 76, R.wood, 0x427f63);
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
  F.group(px, () => { px.part(INK_SOFT, (p) => { p.curve([[156, 101], [154.5, 107], [155, 113]], R.white[0], 1.6); p.curve([[161, 101], [162.5, 107], [162, 113]], R.white[0], 1.6); p.curve([[154, 89], [151.5, 95], [152.5, 100]], R.white[0], 1.2); p.curve([[163, 89], [165.5, 95], [164.5, 100]], R.white[0], 1.2); p.slab(154, 87, 9, 10, 3.5, R.white[0]); p.slab(155.5, 97, 6, 4.5, 2, R.white[0]); p.slab(153.5, 75, 10, 9.5, 4.5, 0xffffff); }); for (let i = 0; i < 3; i++) px.slab(155.5, 89 + i * 2.6, 6, 0.75, 0.3, 0xb9b0b8); for (const x of [156, 160]) px.slab(x - 0.25, 79, 1.5, 2, 0.75, INK_SOFT); px.curve([[157, 82.4], [158.5, 83], [160, 82.4]], INK_SOFT, 0.5); });
 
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
  F.staves(px, 34, 26, 62, 4);
 
  F.poster(px, 98, 38, 24, 20, 'art'); F.poster(px, 32, 48, 34, 26, 'notice');
  F.sideWindow(px, w, 'right', 0.14, 0.84, 30, 78, 'tree');
  F.bookcase(px, 34, 108, 34, 30, R.wood, 9, 2);
  // Guitar treo tường.
  F.guitar(px, 82, 58, R.wood);
  // Giá vẽ.
  prop(art, 92, 66, 38, 62, 122, (p) => { F.easel(p, 94, 126, 34, 0); });
  // Đàn piano.
  prop(art, 142, 82, 54, 62, 132, (p) => { F.piano(p, 146, 138, 44); });
  prop(art, 122, 118, 26, 24, 134, (p) => F.stool(p, 134, 138, R.wood));
  F.micStand(px, 65, 149, 46);
  if (lv >= 2) { prop(art, 14, 112, 46, 44, 148, (p) => { p.part(INK, (q) => { q.slab(19.5, 128, 1.5, 25, 0.7, R.metal[1]); q.slab(51.5, 124, 1.5, 29, 0.7, R.metal[1]); q.ellipse(20, 128, 7, 2, R.gold[1]); q.ellipse(52, 124, 6, 2, R.gold[1]); }); p.part(INK, (q) => q.ellipse(36, 139, 13, 12, R.red[0])); p.ellipse(36, 139, 10, 9, 0xfffaf0); F.star(p, 36, 139, 5.5, 0xf9c846); }); }
  if (lv === 3) for (let i = 0; i < 6; i++) px.box(130 + i * 7, 30 + (i % 2) * 7, 6, 12, R.purple[2 + (i % 2)] as Hex, R.purple[4]);
};

const phongNgoaiNgu: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { walls: [R.wallLilac, R.wallLilac, R.wallWhite], accents: [R.purple, R.purple, R.purple], floors: [R.floorGrey, R.floorGrey, R.woodPale] });
  F.poster(px, 98, 30, 104, 42, 'map');
  for (const [i, x] of [40, 60, 212, 232].entries()) { px.slab(x, 34, 17, 12, 2, (a, b) => { const u = a - x, v = b - 34; return i === 0 ? 0xe2553f : i === 1 ? (Math.hypot(u - 8.5, v - 6) < 3.2 ? 0xe2553f : 0xffffff) : i === 2 ? (Math.abs(v - 6) < 1.2 || Math.abs(u - 8.5) < 1.2 ? 0xffffff : 0x4a78b4) : u < 5.8 ? 0x4a78b4 : u > 11.2 ? 0xe2553f : 0xffffff; }, INK_SOFT, 0.5, true); if (i === 0) F.star(px, x + 8.5, 40, 3.4, 0xf9c846); }
  F.poster(px, 42, 54, 30, 20, 'cert'); F.poster(px, 222, 54, 26, 20, 'chart');
  F.sideWindow(px, w, 'right', 0.14, 0.82, 32, 76, 'sky');
  for (const row of [{ y: 124, xs: [28, 92, 156, 220], cw: 52 }, { y: 151, xs: [18, 88, 158, 228], cw: 56 }]) for (const x of row.xs) {
    prop(art, x - 4, row.y - 50, row.cw + 8, 54, row.y - 1, (p) => {
      F.table(p, x, row.y, row.cw, 22, 10, R.woodPale, 0);
      F.showcase(p, x, row.y - 46, row.cw, 17, R.purple);
      F.monitor(p, x + 15, row.y - 25, true); p.curve([[x + 5, row.y - 28], [x + 5, row.y - 32], [x + 8, row.y - 34.5], [x + 11, row.y - 32], [x + 11, row.y - 28]], 0xe2553f, 1.4); for (const dx of [3.6, 9.8]) p.slab(x + dx, row.y - 30, 2.6, 4, 1.3, 0xb53d30);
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
  F.group(px, () => {
    px.slab(44, 16, 212, 74, 2, (x, y) => F.wash([0x6f95c4, 0x5679aa, 0x466493], (y - 16) / 72, x, y), undefined, 1, true);
    for (const [x, y] of [[96, 34], [204, 30], [100, 62], [198, 66], [212, 50]] as const) F.star(px, x, y, 2.2, 0xdfe9f7);
    F.wavingFlag(px, 110, 28, 80, 30); F.stageCurtain(px, 44, 14, 212, 74, R.red);
  });
  F.block(px, 40, 104, 220, 14, 5, R.wood, 0);
  F.block(px, 76, 90, 22, 26, 5, R.woodDark, 0); px.curve([[87, 60], [87, 54], [89, 50]], R.metal[1], 1); px.part(INK, (p) => p.ellipse(89.5, 48.5, 2, 2.4, R.plastic[0])); F.star(px, 87, 77, 5, R.gold[1]);
  F.speaker(px, 213, 90, 24);
  for (const x of [70, 150, 230]) F.group(px, () => { px.part(INK, (p) => { p.slab(x - 4, 2, 9, 8, 3, R.plastic[0]); }); px.slab(x - 3, 9.5, 7, 2, 1, 0xffe9a8); });
  if (level >= 5) {
    // Hoa bày dọc mép sân khấu và hai luồng đèn chiếu.
    for (let i = 0; i < 9; i++) { const x = 52 + i * 24; F.bush(px, x, 97, 18, 11, 5 + i, true); }
    for (const [x0, x1] of [[74, 118], [226, 182]] as const) px.tintPoly([[x0 - 4, 14], [x0 + 4, 14], [x1 + 16, 88], [x1 - 16, 88]], 0xfff2b0, 0.2);
  }
  for (const row of [{ y: 124, n: 8, x0: 36, dx: 30 }, { y: 141, n: 8, x0: 30, dx: 32 }, { y: 158, n: 7, x0: 42, dx: 36 }]) prop(art, 0, row.y - 28, 300, 32, row.y + 0.6, (p) => {
    for (let i = 0; i < row.n; i++) { const x = row.x0 + i * row.dx; const c = lv === 1 ? R.blue : lv === 2 ? R.red : R.purple; p.part(INK, (q) => { for (const lx of [x + 2, x + 18]) q.slab(lx, row.y - 6, 2, 5.5, 1, 0x6f5a5a); }); p.part(INK, (q) => q.slab(x + 1, row.y - 23, 20, 16, 5, (_, j) => (j < row.y - 21 ? mixHex(c[0], 0xffffff, 0.3) : j < row.y - 16 ? c[0] : mixHex(c[0], c[1], 0.7)), undefined, 1, true)); p.part(INK, (q) => q.slab(x - 1, row.y - 11, 24, 5, 2.4, (_, j) => (j < row.y - 9.6 ? c[0] : c[1]), undefined, 1, true)); }
  });
};

const PAINTERS: Partial<Record<RoomTypeId, Painter>> = {
  phong_hoc: phongHoc,
  phong_giao_vien: phongGiaoVien,
  phong_hieu_truong: phongHieuTruong,
  lan_xe: studentShed,
  lan_xe_gv: staffShed,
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

const S_ROOMS: readonly RoomTypeId[] = ['phong_clb', 'cong_phu', 'phong_giao_vu', 'phong_phat_thanh', 'phong_tam_ly', 'lan_xe_gv', 'nha_ve_sinh', 'phong_y_te', 'lab_ly_hoa_sinh', 'phong_nghe_thuat'];

/** Phòng tự bày đồ theo từng bậc, không dùng bộ sắm thêm chung. */
const OWN_STEPS: readonly RoomTypeId[] = ['phong_hoc', 'lan_xe', 'lan_xe_gv', 'nha_ve_sinh', 'cong_phu'];
/** Phòng vẽ thẳng theo kích thước thật, không cần giãn đồ đạc. */
const OWN_LAYOUT: readonly RoomTypeId[] = ['phong_clb', 'phong_hoc', 'lan_xe', 'lan_xe_gv'];

export function paintRoom(type: RoomTypeId, level: RoomLevel, club?: SocietyId): RoomArt {
  const w = SLOT_WIDTH[S_ROOMS.includes(type) ? 'S' : 'L'], own = OWN_LAYOUT.includes(type);
  const [second, third] = type === 'phong_hoc' ? [4, 8] : [4, 7];
  const lay = (base: Px): RoomArt => {
    const art: RoomArt = { base, props: [], fixtures: [], at: (x, y) => [x, y] };
    (type === 'phong_clb' ? clubPainter(club) : PAINTERS[type])?.(base, w, level >= third ? 3 : level >= second ? 2 : 1, art, level);
    if (!OWN_STEPS.includes(type)) upgrades(base, w, level, art, type, club);
    return art;
  };
  let art: RoomArt;
  if (own) art = lay(finePx(w, H));
  else {
    // Lượt nháp để biết từng cụm đồ, lượt sau vẽ thật với chỗ đã giãn ra.
    const draft = new RoomPx(w, H, null); lay(draft);
    const layout = new Layout(type, draft.seen), at = (x: number, y: number): readonly [number, number] => { const [dx, dy] = layout.under(x, y); return [x + dx, y + dy]; };
    const drawn = lay(new RoomPx(w, H, layout));
    art = {
      base: drawn.base, at,
      props: drawn.props.map((p) => { const b = p.sprite.bounds(), [dx, dy] = shiftOf(type, p.x + (b ? (b.x0 + b.x1) / 2 : p.sprite.w / 2), p.baseline); return { ...p, x: p.x + dx, y: p.y + dy, baseline: p.baseline + dy }; }),
      fixtures: drawn.fixtures.map((f) => { if (f.fixed) return f; const [x, y] = f.kind === 'fan' ? [f.x + Math.round(f.x * SPREAD), f.y] : at(f.x, f.kind === 'steam' ? f.y + 5 : f.y); return { ...f, x, y: f.kind === 'steam' ? y - 5 : y }; }),
    };
  }
  return finishRoom(art, w, SHARP_ROOMS.has(type));
}
/** Những phòng đã vẽ theo chuẩn nét mới (`crisp`). */
const SHARP_ROOMS: ReadonlySet<RoomTypeId> = new Set<RoomTypeId>(['phong_hoc']);
/** Bước cuối của mọi căn phòng: làm mềm nét, rọi sáng, đổ bóng dưới chân đồ đạc. */
export function finishRoom(art: RoomArt, w: number, sharp = false): RoomArt {
  art.props.sort((a, b) => a.baseline - b.baseline);
  if (art.base instanceof RoomPx) art.base.settle();
  if (sharp) {
    crisp(art.base, { corner: false, calm: 0.1 });
    sunShaft(art.base, w);
    for (const prop of art.props) { flatShadow(art.base, prop); crisp(prop.sprite); }
    return art;
  }
  soften(art.base, { round: false });
  roomLight(art.base, w);
  for (const prop of art.props) {
    contactShadow(art.base, prop);
    soften(prop.sprite);
  }
  return art;
}

/** Đường chân của món đồ: hai mép và đáy, theo đơn vị cảnh. */
function footOf({ sprite, x, y }: RoomArt['props'][number]): { cx: number; cy: number; rx: number } | null {
  let [left, right, bottom] = [sprite.w, 0, 0];
  for (let j = sprite.h - 1; j >= 0 && bottom === 0; j--) for (let i = 0; i < sprite.w; i++) if (sprite.alphaAt(i, j)) bottom = j;
  for (let j = Math.max(0, bottom - 3); j <= bottom; j++) for (let i = 0; i < sprite.w; i++) if (sprite.alphaAt(i, j)) { left = Math.min(left, i); right = Math.max(right, i); }
  return right <= left ? null : { cx: Math.round(x + (left + right) / 2 + 2), cy: Math.round(y + bottom), rx: (right - left) / 2 };
}
/** Bóng phẳng một lớp dưới chân đồ đạc, lệch về phía khuất nắng. */
function flatShadow(base: Px, prop: RoomArt['props'][number]): void {
  const foot = footOf(prop);
  if (foot) base.tintEllipse(foot.cx, foot.cy, foot.rx + 3, 3.5, TONE.cool, 0.24);
}
/** Vệt nắng cửa sổ: hai dải mép sắc, mỗi dải một lõi sáng hơn một bậc; trần có một dải bóng mảnh. */
function sunShaft(px: Px, w: number): void {
  px.tintRect(0, 0, w, 5, TONE.cool, 0.16);
  for (let y = 26; y < H; y++) for (let x = 0; x < w; x++) {
    const low = y > F.FLOOR_LINE, along = w * 0.8 - x - (low ? (y - F.FLOOR_LINE) * 1.5 : (F.FLOOR_LINE - y) * -0.75);
    for (const [at, half] of [[0, 18], [50, 12]] as const) { const d = Math.abs(along - at); if (d <= half) px.tint(x, y, TONE.sun, (d <= half - 5 ? 0.24 : 0.12) * (low ? 1 : 0.55)); }
  }
}

/** Bóng tiếp đất mềm hai lớp dưới chân đồ đạc. */
function contactShadow(base: Px, prop: RoomArt['props'][number]): void {
  const foot = footOf(prop);
  if (!foot) return;
  const { cx, cy, rx } = foot;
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
  F.roomShell(px, w, R.cement, R.cement, 'cement', 0.3);
  // Gạch bo góc lộ ra dưới lớp vữa trát dở, mép vữa lượn mềm.
  const brick = F.brickwork(0, 0, 15, 7.5, mixHex(R.cement[0], 0xffffff, 0.12), (c, r) => mixHex(R.brick[0], R.brick[1], hash2(c, r, seed) * 0.85));
  px.slab(F.INSET, 0, w - F.INSET * 2, F.FLOOR_LINE - 5, 0, (x, y) => {
    const n = Math.abs(x / w - 0.5) + y / 200 + Math.sin(x / 13 + seed) * 0.05 + Math.sin(y / 9 + x / 31) * 0.05;
    return n < 0.36 ? null : n < 0.385 ? mixHex(R.cement[0], 0xffffff, 0.35) : brick(x, y);
  }, undefined, 1, true);
  px.part(INK_SOFT, (p) => p.slab(w / 2 - 41, 41, 82, 54, 3, R.wood[1])); px.slab(w / 2 - 38, 44, 76, 48, 2, (x, y) => F.outdoors(x - w / 2 + 38, y - 44, 76, 48, 'sky'), undefined, 1, true);
  for (let i = 1; i < 4; i++) px.slab(w / 2 - 41 + i * 20.5 - 1, 42, 2.5, 52, 1, R.wood[1]);
  // Bao xi măng, gạch, thang.
  for (const [i, [x, y]] of ([[40, 160], [60, 160], [50, 151]] as const).entries()) px.part(INK_SOFT, (p) => { p.slab(x + 1, y - 8, 20, 9, 4, i === 1 ? 0xe8e1d2 : 0xdcd4c4); p.slab(x + 6, y - 5.5, 10, 3.5, 1.7, 0x7ba6cf); });
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) px.box(w - 82 + i * 13 + r * 6, 164 - r * 7, 13, 7, R.brick[1 + ((i + r) % 2)] as Hex, INK);
  const foot = Math.round(w * 0.64), lean = 26, rise = 104;
  px.part(INK_SOFT, (p) => { for (let i = 1; i < 11; i++) p.line(foot + 1 + (i * lean) / 11, 154 - (i * rise) / 11, foot + 14 + (i * lean) / 11, 154 - (i * rise) / 11, R.wood[0], 1.5); p.line(foot, 154, foot + lean, 154 - rise, R.wood[1], 2.5); p.line(foot + 14, 154, foot + 12 + lean, 154 - rise, R.wood[1], 2.5); });
  soften(px, { round: false, blend: 110 });
  px.tintRect(0, 0, w, H, 0x6a5a72, locked ? 0.44 : 0.14);
  return px;
}
