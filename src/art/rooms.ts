import type { RoomLevel, RoomTypeId, SocietyId } from '../types';
import { artType } from '../data/rooms';
import { clubPainter } from './clubRooms';
import { INTERIORS } from './interior';
import { air } from './interior/common';
import { skin } from './interior/skin';
import { SLOT_WIDTH, SPREAD, shiftOf } from '../engine/worldLayout';
import * as F from './roomKit';
import { INK, INK_SOFT, R } from './ramps';
import { TONE, crisp } from './crisp';
import * as New from './roomsNew';
import { Layout, RoomPx } from './roomKit';
import { fitWindows, type Pane } from './windows';
import { Px, finePx, hash2, mixHex, type Hex, type Ramp } from './px';

export { openStall } from './interior/toilet';
/** Đồ đạc cần xếp lớp trước / sau nhân vật theo `baseline`. */
export interface Prop {
  sprite: Px;
  x: number;
  y: number;
  baseline: number;
  /** Chỉ bày ban ngày (chăn gấp, rèm mở) hoặc chỉ bày sau giờ giới nghiêm (chăn đắp, rèm khép). */
  when?: 'ngay' | 'dem';
}
export interface Fixture {
  kind: 'fan' | 'wall_fan' | 'screen' | 'steam' | 'led' | 'mist' | 'glow' | 'lamp' | 'spin' | 'heat';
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
  /** Chữ thật trên biển trong phòng, cảnh viết bằng VT323 đè lên tấm biển đã vẽ. */
  texts?: WallText[];
  /** Các ô thoáng trên tường sau, để mưa chảy trên kính và nắng rọi vào đúng chỗ. */
  panes?: readonly Pane[];
  /** Mặt kính của các ô thoáng khi ngoài trời đã tối, đặt trùng góc với `base`. */
  glass?: Px;
}
export interface WallText { text: string; cx: number; y: number; w: number; h: number; color: string }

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
  accents: readonly [Ramp, Ramp, Ramp];
  floors: readonly [Ramp, Ramp, Ramp];
  /** Phòng ướt lát đá thay cho sàn gỗ và không trải thảm. */
  wet?: boolean;
  /** Sàn để trống, không trải thảm: sân bóng của Nhà thể chất. */
  court?: boolean;
  /** Vách kính cao tới trần, không treo đèn chùm. */
  glass?: boolean;
}

/** Vỏ phòng mười cấp dùng chung với các phòng chức năng, chỉ khác màu chân tường và nền gạch của từng loại phòng. */
export const shell = (px: Px, w: number, _era: Era, level: RoomLevel, t: Theme): void => F.inPlace(px, () => skin(px, w, level, { dado: t.accents[1], tile: t.floors[0], gloss: t.floors[1], ...(t.wet ? { top: { ramp: t.floors[1], kind: 'marble' as const } } : {}), slats: [[F.INSET + 4, F.INSET + 18], [w - F.INSET - 18, w - F.INSET - 4]] }));

/** Món sắm thêm ở từng bậc của phòng chức năng; phòng học, lán xe và nhà vệ sinh có cách bày riêng. */
function upgrades(px: Px, w: number, level: RoomLevel, art: RoomArt, type: RoomTypeId, club?: SocietyId): void {
  F.inPlace(px, () => sharedSteps(px, w, level, art, type, club));
}
function sharedSteps(px: Px, w: number, level: RoomLevel, art: RoomArt, type: RoomTypeId, club?: SocietyId): void {
  const floor = F.FLOOR_LINE + 27, stage = type === 'hoi_truong', pot = level >= 7 ? R.white : R.brick;
  if (level >= 3) { F.wallClock(px, 46, 25, 7); F.plant(px, 14, floor, level >= 7 ? 0.95 : 0.7, pot, 5); }
  if (club !== 'thien_van' || level >= 6) air(px, w, level, art, stage ? w - 44 : w - 38);
  if (level >= 10) F.plant(px, w - 13, floor, 1, R.gold, 8);
}

const phongNgheThuat: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { accents: [R.clay, R.purple, R.purple], floors: [R.floorTan, R.floorTan, R.wood] });
  // Khuông nhạc vẽ tường.
  F.staves(px, 34, 26, 62, 4);
 
  F.poster(px, 98, 38, 24, 20, 'art'); F.poster(px, 32, 48, 34, 26, 'notice');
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
  if (lv === 3) px.part(INK_SOFT, (p) => { for (let i = 0; i < 8; i++) { const x = 127 + (i % 4) * 9, y = 38 + Math.floor(i / 4) * 9; p.slab(x, y, 9, 9, 0, R.purple[(i + Math.floor(i / 4)) % 2 ? 2 : 1] as Hex, R.purple[4], 0.5); } });
};

const phongNgoaiNgu: Painter = (px, w, lv, art, level) => {
  shell(px, w, lv, level, { accents: [R.purple, R.purple, R.purple], floors: [R.floorGrey, R.floorGrey, R.woodPale] });
  F.poster(px, 98, 30, 104, 42, 'map');
  for (const [i, x] of [40, 60, 212, 232].entries()) { px.slab(x, 34, 17, 12, 2, (a, b) => { const u = a - x, v = b - 34; return i === 0 ? 0xe2553f : i === 1 ? (Math.hypot(u - 8.5, v - 6) < 3.2 ? 0xe2553f : 0xffffff) : i === 2 ? (Math.abs(v - 6) < 1.2 || Math.abs(u - 8.5) < 1.2 ? 0xffffff : 0x4a78b4) : u < 5.8 ? 0x4a78b4 : u > 11.2 ? 0xe2553f : 0xffffff; }, INK_SOFT, 0.5, true); if (i === 0) F.star(px, x + 8.5, 40, 3.4, 0xf9c846); }
  F.poster(px, 42, 54, 30, 20, 'cert'); F.poster(px, 222, 54, 26, 20, 'chart');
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
  shell(px, w, lv, level, { accents: [R.clay, R.blue, R.wood], floors: [R.floorTan, R.floorTan, R.woodPale] });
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
  shell(px, w, lv, level, { accents: [R.clay, R.red, R.woodDark], floors: [R.floorTan, R.floorTan, R.wood] });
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

/** Phòng chưa có bộ mười cấp riêng: bày đồ theo ba đời, vỏ phòng dùng chung. */
const PAINTERS: Partial<Record<RoomTypeId, Painter>> = {
  phong_nghe_thuat: phongNgheThuat,
  phong_ngoai_ngu: phongNgoaiNgu,
  ky_tuc_xa: kyTucXa,
  hoi_truong: hoiTruong,
  phong_quoc_phong: New.phongQuocPhong,
  cong_phu: New.congPhu,
};

const S_ROOMS: readonly RoomTypeId[] = ['phong_clb', 'cong_phu', 'phong_giao_vu', 'phong_phat_thanh', 'phong_tam_ly', 'lan_xe_gv', 'nha_ve_sinh', 'phong_y_te', 'lab_ly_hoa_sinh', 'phong_nghe_thuat'];

/** Phòng tự bày đồ theo từng bậc, không dùng bộ sắm thêm chung. */
const OWN_STEPS: readonly RoomTypeId[] = ['cong_phu'];
/** Phòng vẽ thẳng theo kích thước thật, không cần giãn đồ đạc. */
const OWN_LAYOUT: readonly RoomTypeId[] = ['phong_clb'];

/** `look` là biến thể chỉ có ở hình vẽ: loại nhà vệ sinh, lớp chọn, nhà xe có tầng trên hay để thoáng. */
export function paintRoom(kind: RoomTypeId, level: RoomLevel, club?: SocietyId, look = ''): RoomArt {
  const type = artType(kind), w = SLOT_WIDTH[S_ROOMS.includes(type) ? 'S' : 'L'], own = OWN_LAYOUT.includes(type), interior = INTERIORS[type];
  if (interior) { const art: RoomArt = { base: finePx(w, H), props: [], fixtures: [], at: (x, y) => [x, y] }; interior(art.base, w, level, art, look); return finishRoom(art, w, level); }
  const lay = (base: Px): RoomArt => {
    const art: RoomArt = { base, props: [], fixtures: [], at: (x, y) => [x, y] };
    (type === 'phong_clb' ? clubPainter(club) : PAINTERS[type])?.(base, w, level >= 7 ? 3 : level >= 4 ? 2 : 1, art, level);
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
  return finishRoom(art, w, level);
}
/** Bước cuối của mọi căn phòng: nét sắc theo chuẩn chung, rọi nắng, đổ bóng phẳng dưới chân đồ đạc. */
export function finishRoom(art: RoomArt, w: number, level: number): RoomArt {
  art.props.sort((a, b) => a.baseline - b.baseline);
  if (art.base instanceof RoomPx) art.base.settle();
  const { panes, glass } = fitWindows(art.base, w, level, art.props); art.panes = panes; if (panes.length > 0) art.glass = glass;
  crisp(art.base, { corner: false, calm: 0.1 });
  sunShaft(art.base, w);
  for (const prop of art.props) { if (!prop.when) flatShadow(art.base, prop); crisp(prop.sprite); }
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
  crisp(px, { corner: false });
  px.tintRect(0, 0, w, H, 0x6a5a72, locked ? 0.44 : 0.14);
  return px;
}
