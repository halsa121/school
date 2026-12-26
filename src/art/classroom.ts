import { BOARD, CLASS_SEATS, DESK_W, classroomDesks } from '../engine/worldLayout';
import * as F from './furniture';
import { hash2, mixHex, smoothNoise, type Hex, type Px, type Ramp } from './px';
import { INK, INK_SOFT, R } from './ramps';
import { prop, type RoomArt } from './rooms';
import * as K from './interior/kit';
import { cloth, timetable, type Interior } from './interior/common';
import { OAK, cool, skin } from './interior/skin';

const FL = F.FLOOR_LINE, { x: BX, y: BY, w: BW, h: BH } = BOARD;

/** Bảng đen cũ, bảng xanh chống lóa, rồi bảng tương tác. Phấn viết trên bảng do cảnh vẽ theo tiết học. */
function board(px: Px, level: number): void {
  const smart = level >= 9;
  const wood = (smart ? R.metal : level === 1 ? R.woodDark : level === 8 ? OAK : R.wood) as Ramp;
  px.tintRect(BX - 1, BY + 5, BW + 6, BH + 3, 0x4a3350, 0.14);
  px.part(INK, (p) => p.slab(BX - 4, BY - 4, BW + 8, BH + 8, 3.5, (_, j) => (j < BY - 2.4 ? mixHex(wood[0] as Hex, 0xffffff, 0.25) : j > BY + BH + 2 ? (wood[2] as Hex) : (wood[1] as Hex)), undefined, 1, true));
  px.slab(BX, BY, BW, BH, 2.2, (i, j) => (smart ? F.wash([0xf2fbfd, 0xd9eff7, 0xc3e3ef], (i - BX + j - BY) / (BW + BH), i, j) : level === 1 ? F.wash([0x737a7c, 0x646a6d, 0x585e61], 0.15 + ((j - BY) / BH) * 0.5 + smoothNoise(i / 26, j / 11, 5) * 0.3, i, j) : F.wash([0x4b8d6f, 0x3f7a5f, 0x356a52], 0.12 + ((j - BY) / BH) * 0.65, i, j)), undefined, 1, true);
  if (smart) { px.box(BX + BW + 5, BY + 10, 7, 20, R.plastic[1], INK); px.rect(BX + BW / 2 - 4, BY + BH + 1, 8, 2, 0x55d06a); return; }
  // Công thức xóa chưa sạch, bụi phấn lem ở mép dưới.
  const ghost = level === 1 ? 0x81888a : 0x5d9a7f;
  for (let r = 0; r < 4; r++) F.scribble(px, BX + 10, BY + 10 + r * 9, (BW - 70) * (r % 2 ? 0.6 : 0.9), r + 21, ghost);
  for (const [cx, cy, rx, ry] of [[BX + 58, BY + 22, 30, 9], [BX + 120, BY + 28, 24, 7]] as const) { px.tintEllipse(cx, cy, rx, ry, 0xdfe8e2, 0.07); px.tintEllipse(cx - 3, cy, rx * 0.66, ry * 0.7, 0xdfe8e2, 0.07); }
  px.tintRect(BX + 3, BY + BH - 4, BW - 6, 2, 0xe8efe6, 0.12);
  // Vạch chia góc ghi ngày tháng, sĩ số ở mép phải bảng.
  for (let j = 3; j < BH - 3; j++) px.tint(BX + BW - 45, BY + j, 0xf2f6ee, 0.55);
  // Khay phấn: phấn vụn đủ màu và khăn lau bạc bụi.
  px.part(INK_SOFT, (p) => p.slab(BX - 1, BY + BH + 3.5, BW + 2, 3, 1.5, (_, j) => (j < BY + BH + 4.6 ? 0xfdfaf4 : (level === 1 ? R.woodDark[0] : R.metal[0]) as Hex), undefined, 1, true));
  for (const [dx, c, long] of [[14, 0xffffff, 5], [22, 0xf6cf6b, 4], [29, 0xf2a3bd, 3], [35, 0x9ccbee, 4], [96, 0xffffff, 3]] as const) px.slab(BX + dx, BY + BH + 1.5, long, 2, 1, c);
  px.box(BX + 62, BY + BH - 1, 14, 5, 0x6d7f9c, INK_SOFT); px.rect(BX + 63, BY + BH + 2, 12, 1, 0xe8ecef);
  
}

/** Mảng tường bên trái bảng: lịch, công tắc, hộp thuốc, móc áo; cấp cao có kệ sách mini hoặc tủ khóa số. */
function leftWall(px: Px, level: number): void {
  if (level < 9) F.poster(px, 54, 42, 22, 28, 'calendar');
  px.box(32, 74, 13, 10, 0xf4f1e8, INK_SOFT); for (const [x, y] of [[34, 76], [38, 76], [42, 76]] as const) px.rect(x, y, 2, 4, 0xc9c3b6);
  if (level >= 3) { px.box(31, 52, 15, 15, 0xfffdf6, INK_SOFT); px.rect(37, 54, 3, 11, 0xdc4a3a); px.rect(33, 58, 11, 3, 0xdc4a3a); }
  if (level >= 5) timetable(px, 78, 45, 21, 25, 0x3d7eb8, level >= 8 ? OAK : R.wood);
  if (level >= 9) K.rack(px, 50, 84, 26, 36, OAK, 2, K.reading(3));
  if (level >= 3 && level < 8) {
    // Thanh móc treo ở tường: áo mưa, áo khoác, ô gấp và túi đồ thể dục.
    px.box(50, 76, 48, 4, (level < 5 ? R.wood[1] : R.woodPale[1]) as Hex, INK);
    for (const x of [55, 66, 78, 90]) px.rect(x, 80, 2, 3, R.metal[3]);
    px.part(INK, (p) => p.poly([[52, 83], [59, 83], [62, 106], [50, 106]], (x, y) => ((x + y) % 7 === 0 ? 0xffe58a : 0xf6cf4b)));
    px.part(INK, (p) => { p.poly([[64, 83], [71, 83], [74, 103], [62, 103]], R.blue[1]); p.rect(67, 84, 1, 19, 0xffffff); });
    px.part(INK, (p) => { p.poly([[77, 83], [80, 83], [82, 101], [78, 104], [75, 101]], R.red[1]); p.rect(78, 80, 2, 4, R.wood[3]); });
    px.part(INK, (p) => { p.poly([[87, 86], [95, 86], [97, 103], [85, 103]], R.green[1]); p.rect(88, 82, 1, 5, R.green[3]); p.rect(93, 82, 1, 5, R.green[3]); p.rect(88, 92, 6, 4, 0xfff6e0); });
  }
}

/** Mảng tường bên phải bảng: loa, bảng góc học tập hoặc góc riêng của lớp chọn, kệ thấp phía dưới. */
function rightWall(px: Px, level: number, stream: string): void {
  if (level >= 4) K.loud(px, 284, 32);
  if (stream) streamWall(px, stream, level);
  else if (level >= 7) K.cork(px, 284, 50, 60, 36, 3, (level >= 8 ? OAK : R.wood)[1]);
  else if (level >= 5) { K.cork(px, 284, 50, 60, 34, 1, R.woodPale[1]); }
  else if (level >= 2) { px.box(286, 52, 20, 26, 0xfffdf4, INK_SOFT); px.rect(287, 53, 18, 4, 0xdc4a3a); for (let r = 0; r < 6; r++) px.rect(289, 60 + r * 2.8, r % 2 ? 9 : 13, 1, 0x94a0b0); }
  // Kệ thấp: thùng gỗ cũ, tủ sách lớp từ cấp 6, ngăn cá nhân từ cấp 8.
  if (level >= 6 || stream) { const wood = level >= 8 ? OAK : level >= 5 ? R.woodPale : R.wood; K.rack(px, 286, FL + 2, 42, 27, wood, 2, K.reading(4)); }
  else if (level < 4) { px.box(290, 98, 28, 25, R.woodDark[1], INK); px.rect(291, 110, 26, 2, R.woodDark[3]); for (let i = 0; i < 6; i++) px.rect(293 + i * 3.6, 101 + (i % 2), 3, 9, ([0xbb342d, 0x305c89, 0xdca02d, 0x55904a] as Hex[])[i % 4] as Hex); }
  if (stream) streamShelf(px, stream);
}
/** Lớp chọn: tấm bảng phụ của môn mũi nhọn treo cạnh bảng chính. */
function streamWall(px: Px, stream: string, level: number): void {
  const rim = level >= 9 ? R.gold : R.wood;
  if (stream === 'toan_tin') {
    K.board(px, 286, 52, 56, 30, 'xanh'); const c = 0xf1f7ee;
    px.path([[292, 76], [304, 57], [316, 76]], c, 0.5, true); px.line(304, 57, 304, 76, c, 0.5); px.ring(304, 69.5, 6.4, 6.4, 0.5, 0xfbd98a);
    for (const [x, y] of [[326, 58], [320, 67], [332, 67], [326, 76]] as const) px.slab(x - 3, y - 2, 7, 4.4, 1, null, c, 0.5); for (const [x, y, u, v] of [[325, 60, 321, 65], [328, 60, 333, 65], [321, 69, 325, 74], [333, 69, 328, 74]] as const) px.line(x, y, u, v, 0xf2a3bd, 0.5);
  } else if (stream === 'ngoai_ngu') {
    F.poster(px, 284, 50, 60, 36, 'map');
    for (const [i, c] of ([[0x3a5fa8, 0xffffff, 0xd43b34], [0xd43b34, 0xfbcf4f, 0xd43b34], [0x3a5fa8, 0xffffff, 0xd43b34], [0x3d3a40, 0xd43b34, 0xfbcf4f], [0xffffff, 0xd43b34, 0xffffff]] as Hex[][]).entries()) { px.line(284 + i * 12, 45, 296 + i * 12, 45, 0x8a7a70, 0.5); for (let k = 0; k < 3; k++) px.rect(286 + i * 12 + (i === 0 || i === 2 ? k * 2.6 : 0), 45.5 + (i === 0 || i === 2 ? 0 : k * 1.8), i === 0 || i === 2 ? 2.6 : 8, i === 0 || i === 2 ? 5.4 : 1.8, c[k] as Hex); }
  } else if (stream === 'tu_nhien') {
    px.part(INK, (p) => p.slab(283, 49, 62, 38, 1.6, rim[1] as Hex)); px.slab(285, 51, 58, 34, 0.8, 0xfffdf6);
    for (let r = 0; r < 7; r++) for (let c = 0; c < 18; c++) { if ((r === 0 && c > 0 && c < 17) || (r < 3 && c > 1 && c < 12)) continue; px.rect(287 + c * 3, 53 + r * 4.2, 2.5, 3.5, ([0xf6b3bd, 0xfbe08a, 0xbfe3f0, 0xcfe8a8, 0xd9c7ea] as Hex[])[c < 2 ? 0 : c < 12 ? 1 : c < 16 ? 2 : c < 17 ? 3 : 4] as Hex); }
  } else {
    for (const [i, what] of (['chan_dung', 'truong', 'chan_dung'] as const).entries()) K.frame(px, 284 + i * 21, 50, 19, 17, what, rim, i + 1);
    K.frame(px, 284, 70, 29, 15, 'chu', rim, 1); K.frame(px, 316, 70, 28, 15, 'chu', rim, 2);
  }
}
/** Đạo cụ của lớp chọn bày trên nóc kệ sách. */
function streamShelf(px: Px, stream: string): void {
  const top = FL - 28;
  if (stream === 'toan_tin') { K.pile(px, 288, top, 4, [0xfbfaf4, 0x9ccbee, 0xfbfaf4, 0xf6b3bd]); K.pile(px, 305, top, 2, [0xf2c152, 0xfbfaf4]); px.part(INK_SOFT, (p) => p.poly([[321, top], [326, top - 9], [331, top]], 0x9ccbee)); }
  else if (stream === 'ngoai_ngu') { F.speaker(px, 288, top, 14); px.part(INK, (p) => { p.curve([[314, top - 3], [315, top - 10], [320, top - 12], [325, top - 10], [326, top - 3]], 0x4a5560, 1.4); p.slab(312, top - 6, 4, 6, 1.6, 0x3d7eb8); p.slab(324, top - 6, 4, 6, 1.6, 0x3d7eb8); }); }
  else if (stream === 'tu_nhien') { for (const [x, y, r, c] of [[293, top - 4, 3.4, 0xd43b34], [301, top - 8, 2.6, 0xfffdf6], [299, top - 2.6, 2.6, 0xfffdf6], [308, top - 4, 3, 0x3a4550]] as const) { px.line(299, top - 5, x, y, 0x8a96a0, 1); px.ellipse(x, y, r, r, c, INK_SOFT); } px.part(INK, (p) => { p.line(322, top - 1, 318, top - 5, R.wood[2], 2.2); p.ellipse(325, top - 7, 4.8, 4.8, 0x5c6b78); }); px.ellipse(325, top - 7, 3.2, 3.2, 0xdff1f6); px.speck(324, top - 8.4, 0xffffff); }
  else { F.books(px, 289, top, 24, 13, 9); px.part(INK, (p) => { p.poly([[318, top], [328, top], [326, top - 8], [320, top - 8]], 0x7e4038); p.curve([[324, top - 8], [327, top - 15], [331, top - 18]], 0xf4ecdc, 1.4); }); }
}

/** Góc dọn vệ sinh: chổi, cây lau, hốt rác, xô nước và giẻ. */
function cleaning(px: Px, level: number): void {
  const at = 262;
  K.bin(px, 248, FL + 5, level === 2 ? 0x4a8fc4 : 0x5f9a6a, 11);
  px.part(INK, (p) => { p.line(at + 1, 124, at + 5, 86, R.wood[1], 2); p.poly([[at - 3, 125], [at + 4, 125], [at + 3, 114], [at, 114]], 0xe0b25a); });
  px.part(INK, (p) => { p.line(at + 9, 124, at + 10, 84, R.steelBlue[1], 2); p.ellipse(at + 9, 123, 5, 3, 0xe8ecef); });
  if (level >= 2) K.bucket(px, 270, FL + 6, R.blue);
}

/** Cửa lớp ở vách trái: ô kính phía trên, biển tên lớp. */
function door(px: Px, w: number, level: number): void {
  const wood: Ramp = level === 1 ? R.woodDark : level < 6 ? R.green : level < 8 ? R.woodPale : OAK;
  // Khung, cánh, ô kính và ô gỗ đều bo góc, dựng thẳng trên mặt tường nghiêng.
  const inset = (a: number, b: number, W: number, H: number, r: number) => { const x = Math.min(a, W - a), y = Math.min(b, H - b); return x < r && y < r ? r - Math.hypot(r - x, r - y) : Math.min(x, y); };
  F.onSide(px, w, 'left', 0.22, 0.82, 0, 80, (a, b, W, H) => {
    const e = b > H - 3 ? Math.min(a, W - a) : inset(a, b, W, H, 2.4);
    if (e < 0) return null;
    if (e < 0.6) return mixHex(wood[3] as Hex, 0x4a3438, 0.45);
    if (e < 2) return (a > W - 2.2 || b < 2 ? mixHex(wood[0] as Hex, 0xffffff, 0.2) : wood[2]) as Hex;
    const pane = inset(a - 3.6, b - 8, W - 7.2, 29, 1.8), low = inset(a - 3.6, b - 45, W - 7.2, H - 51, 1.8);
    if (pane >= 0) return pane < 0.6 ? (wood[3] as Hex) : (a * 2 + b) % 21 < 4 ? 0xf6fcfd : (R.glass[0] as Hex);
    if (low >= 0) return low < 0.7 ? (wood[2] as Hex) : mixHex(wood[0] as Hex, wood[1] as Hex, 0.4);
    return Math.abs(a - 2.8) < 0.7 && Math.abs(b - 42) < 2.6 ? R.gold[1] : (wood[1] as Hex);
  });
  F.onSide(px, w, 'left', 0.33, 0.71, 84, 93, (a, b, W, H) => { const e = inset(a, b, W, H, 1.6); return e < 0 ? null : e < 0.6 ? 0x3a5f86 : Math.abs(b - H / 2) < 1 && Math.min(a, W - a) > 1.8 ? 0xffffff : 0x6b9fd0; });
}

/** Bàn giáo viên: sổ đầu bài mở, bút đỏ; thêm khăn trải, lọ hoa, rồi máy tính xách tay. */
function teacherDesk(px: Px, level: number): void {
  const wood: Ramp = level < 3 ? R.woodDark : level < 8 ? R.woodPale : OAK;
  F.officeChair(px, 72, 123, level >= 9 ? R.blue : R.plastic); F.block(px, 48, 137, 50, 23, 11, wood, 4);
  px.slab(56, 120, 34, 12, 1.4, null, mixHex(wood[2] as Hex, wood[3] as Hex, 0.4), 0.7); px.rect(71, 125, 4, 2, R.gold[1]);
  if (level >= 3 && level < 9) cloth(px, 49, 114, 49, 10, level < 6 ? 0x9cc9e4 : 0xf2dfc0, 7);
  if (level === 10) px.rect(49, 116, 48, 1.2, 0xe9c66a);
  if (level >= 2) { px.poly([[60, 112], [72, 112], [73, 105], [62, 105]], 0xfffdf4, INK_SOFT); px.poly([[72, 112], [84, 112], [84, 105], [73, 105]], 0xfbf4e2, INK_SOFT); for (let r = 0; r < 2; r++) { px.rect(63, 107 + r * 2, 7, 1, 0x7fa3c9); px.rect(75, 107 + r * 2, 7, 1, 0x7fa3c9); } px.line(74, 111, 82, 106, 0xdc3a2f, 1); }
  else K.pile(px, 62, 112, 2, [0xfbfaf4, 0xe9dcc0]);
  if (level >= 3) K.vase(px, 91, 112); if (level >= 7) K.laptop(px, 49, 111); else K.chip(px, 51, 106, 6, 5, 0xf3f5f7, 1);
}

/** Bục giảng thấp chạy dọc dưới bảng. */
function podium(px: Px, level: number): void {
  const ramp: Ramp = level < 3 ? R.cement : level < 8 ? R.wood : OAK, x0 = BX - 6, x1 = BX + BW + 10;
  px.part(INK_SOFT, (p) => { p.slab(x0 + 1, FL + 8, x1 - x0 - 2, 4.5, 2, ramp[2] as Hex); p.polyFine([[x0 + 4, FL + 1], [x1 - 4, FL + 1], [x1 - 1, FL + 9], [x0 + 1, FL + 9]], (x, y) => (y > FL + 8 ? mixHex(ramp[0] as Hex, 0xffffff, 0.35) : F.wash([ramp[0], ramp[1]] as Hex[], 0.15 + (y - FL) / 14, x, y))); });
}

/** Đồ để cuối lớp, sát mép dưới: bó giấy vụn, chiếu cuộn, ô và túi bỏ quên. */
function backCorner(px: Px, level: number, w: number): void {
  // Bó giấy vụn gom cho đợt kế hoạch nhỏ.
  for (let k = 0; k < 4; k++) px.box(w - 27 + (k % 2), FL + 27 - k * 4, 19, 5, [0xfbfaf4, 0xe8dcc0, 0xd9e4ea, 0xf3ecd6][k] as Hex, INK_SOFT); px.rect(w - 19, FL + 14, 2, 18, 0xc0503c); px.rect(w - 27, FL + 22, 19, 1, 0xc0503c);
  // Lớp bán trú có chiếu cuộn xếp chồng.
  if (level >= 6) for (const [k, c] of [[0, R.blue], [1, R.pinkCloth], [2, R.green]] as const) { const x = w - 36 - (k === 2 ? 5 : k * 10), y = FL + 28 - (k === 2 ? 8 : 0); px.ellipse(x, y, 5, 5, c[1] as Hex, INK); px.ellipse(x, y, 2, 2, c[3] as Hex); }
}

/** Chậu cây nhỏ đặt trên bậu cửa sổ lá sách. */
function sill(px: Px, w: number): void {
  for (const [i, u] of [0.24, 0.48, 0.74].entries()) { const [x, y] = F.wallPoint(w, 'right', u, 27); F.plant(px, Math.round(x) - 1, Math.round(y) + 1, 0.34 + u * 0.1, i % 2 ? R.white : R.brick, 3 + i); }
}

function windowWall(px: Px, w: number, level: number): void {
  F.sideWindow(px, w, 'right', 0.12, 0.86, 28, 88, 'tree', level === 3 || level === 4 || level === 5);
  if (level >= 5) sill(px, w);
  if (level >= 4) { const curtain: Ramp = level < 8 ? R.leafCool : level < 10 ? [0xf0e2c4, 0xe0cda6, 0xc4ab7e, 0x9a8056, 0x6e5a3c] : OAK; for (const [u0, u1] of [[0.07, 0.22], [0.78, 0.95]] as const) F.drape(px, w, 'right', u0, u1, 22, 95, curtain); }
  // Vết giày quệt chân tường của những lớp chưa ốp gạch.
  if (level < 4) for (const [x, n] of [[112, 5], [168, 7], [226, 4], [324, 5]] as const) for (let i = 0; i < n; i++) px.tint(x + i * 2, FL - 9 - (i % 3), 0x5a4a40, 0.35);
}

function desks(art: RoomArt, level: number): void {
  const steel = level >= 9, ramp: Ramp = level === 1 ? R.woodDark : level < 5 ? R.wood : level < 8 ? R.woodPale : OAK, seat: Ramp = steel ? (level === 10 ? R.navy : R.blue) : ramp;
  classroomDesks(CLASS_SEATS).forEach((d, i) => {
    const s = hash2(i, 3, 5);
    prop(art, d.x - 6, d.y - 50, DESK_W + 14, 54, d.y - 6, (p) => {
      F.table(p, d.x, d.y - 3, DESK_W, 20, 9, ramp, 0);
      // Bàn khung thép: chân ống sáng, mặt gỗ; móc ba lô hai bên từ cấp 5.
      if (steel) for (const x of [d.x + 2, d.x + DESK_W - 5]) p.slab(x, d.y - 20, 3, 17, 1.4, (i) => (i < x + 1.2 ? 0xf0f3f5 : 0xa9b6c0), undefined, 1, true);
      if (level >= 5) for (const x of [d.x - 1, d.x + DESK_W - 0.5]) p.slab(x, d.y - 19, 1.6, 3, 0.7, 0x5c6b78);
      // Ngăn bàn nhét sách giáo khoa, hộp bút.
      p.rect(d.x + 3, d.y - 13, DESK_W - 6, 4, mixHex(ramp[4] as Hex, 0x201820, 0.35)); for (let k = 0; k < 9; k++) if (hash2(i, k, 21) > 0.35) p.rect(d.x + 5 + k * 5, d.y - 13 + (k % 2), 4, 3, ([0xbb342d, 0x4077ab, 0xf6cf6b, 0x55904a, 0xfbfaf4] as Hex[])[Math.floor(hash2(k, i, 4) * 5)] as Hex);
      // Hình vẽ bằng bút xóa, vết khắc tên.
      if (level < 5 && i % 3 === 0) F.heart(p, d.x + 26, d.y - 27, 1.8, 0xfffdf6);
      if (level < 5 && i % 4 === 1) { p.speck(d.x + 24.5, d.y - 28, 0xfffdf6); p.speck(d.x + 27, d.y - 28, 0xfffdf6); p.curve([[d.x + 24, d.y - 26.5], [d.x + 26, d.y - 25.6], [d.x + 28, d.y - 26.5]], 0xfffdf6, 0.5); }
      if (level === 1 && i % 2 === 0) for (let k = 0; k < 7; k++) p.dot(d.x + 8 + k * 5, d.y - 15 + (k % 3), R.woodDark[4]);
      // Vở mở, sách có giấy nhớ, chai nước, quạt mini.
      p.box(d.x + 6, d.y - 30, 10, 5, 0xfbfaf4, INK_SOFT); p.rect(d.x + 8, d.y - 28, 6, 1, 0x9ccbee);
      if (level === 10 && i % 2 === 0) { p.box(d.x + 31, d.y - 30, 12, 6, R.plastic[1], INK); p.rect(d.x + 32, d.y - 29, 10, 4, R.screen[1]); }
      else { p.box(d.x + 32, d.y - 29, 11, 5, s > 0.5 ? 0x7fb2dc : 0xf6b3bd, INK_SOFT); if (i % 2) for (let k = 0; k < 3; k++) p.rect(d.x + 43, d.y - 29 + k * 1.6, 2, 1, ([0xf9e27a, 0xf2759a, 0x8fd08a] as Hex[])[k] as Hex); }
      p.line(d.x + 19, d.y - 25, d.x + 23, d.y - 28, s > 0.4 ? 0xdc4a3a : 0x305c89);
      if (i % 3 === 1) p.part(INK_SOFT, (q) => { q.rect(d.x + 47, d.y - 37, 4, 10, s > 0.5 ? 0x9ccbee : 0xf2a3bd); q.rect(d.x + 48, d.y - 39, 2, 2, 0xffffff); });
      if (i % 5 === 2) p.part(INK_SOFT, (q) => { q.ellipse(d.x + 4, d.y - 35, 3, 3, 0xdff1f6); q.rect(d.x + 3, d.y - 32, 2, 5, 0xf2759a); });
    });
    // Ghế kê hơi lệch, không chiếc nào thẳng tắp.
    prop(art, d.x - 3, d.y - 28, DESK_W + 8, 31, d.y + 0.6, (p) => { const skew = (n: number) => (level >= 5 ? 0 : Math.round((hash2(i, n, 13) - 0.5) * 3)); F.chairBack(p, d.x + 5 + skew(1), d.y + 1, 18, seat); F.chairBack(p, d.x + 30 + skew(2), d.y + 1, 18, seat); });
  });
}

export const phongHoc: Interior = (px, w, level, art, stream) => {
  skin(px, w, level, { dado: R.wallMint, tile: R.floorTan, gloss: R.floorGrey, dark: level === 1, slats: level === 10 ? [[30, 102], [276, 354]] : [[78, 100], [276, 284]] });
  windowWall(px, w, level); door(px, w, level); podium(px, level);
  if (level === 10) {
    // Bảng tương tác lớn thay hẳn bảng trượt.
    board(px, level); px.rect(BX - 3, BY - 3.4, BW + 6, 1.2, 0xe9c66a);
  } else board(px, level);
  leftWall(px, level); rightWall(px, level, stream);
  if (level >= 4 && level < 8) K.jug(px, 334, FL + 3); else if (level >= 8) K.cooler(px, 336, FL + 4);
  if (level >= 2 && level < 8) cleaning(px, level);
  if (level >= 4 && level < 9) { px.line(BX + BW + 7, FL + 2, BX + BW + 5, BY + 26, R.woodPale[1], 2); for (let k = 0; k < 9; k++) px.dot(BX + BW + 5 + Math.round(k * 0.2), BY + 30 + k * 7, INK_SOFT); }
  if (level === 1) { F.bareBulb(px, 230, 10); K.standFan(px, art, 268, FL + 8, 46); } else if (level === 2) K.standFan(px, art, 238, FL + 12, 46); else if (level < 6) K.ceilingFans(art, 80, 306); else cool(px, w, level);
  if (level === 10) F.aircon(px, 40, 17, 38);
  if (level === 7 || level === 8) {
    // Màn chiếu kéo xuống che nửa phải bảng, máy chiếu treo trần.
    px.part(INK, (p) => { p.slab(BX + 75, BY - 4, 76, 40, 1.6, 0xfffdf8); p.slab(BX + 73, BY - 6, 80, 5, 2, R.metal[1]); });
    px.slab(BX + 78, BY + 2, 70, 31, 1.4, (x, y) => F.wash([0xd3f1f9, 0xa9ddee], (y - BY) / 34, x, y), undefined, 1, true); px.slab(BX + 83, BY + 5, 30, 2, 1, 0x4a78a8); for (let i = 0; i < 5; i++) { px.slab(BX + 83, BY + 10 + i * 4, 22 + ((i * 7) % 14), 1.5, 0.7, 0x7ea6cc); px.slab(BX + 121 + i * 5, BY + 27 - i * 4.6, 4, 4 + i * 4.6, 1.2, i % 2 ? 0xfbcf5f : 0xf5907a); }
  }
  if (level >= 7 && level < 9) { px.box(178, 0, 24, 9, R.white[1], INK_SOFT); px.rect(187, 9, 6, 2, R.screen[0]); }
  if (level === 9) { px.part(INK, (p) => p.slab(BX + BW / 2 - 2, BY - 4, 5, BH + 8, 1.4, R.metal[0])); px.rect(BX + BW / 2, BY, 1, BH, 0x8d97a0); }
  if (level >= 8) K.cubbies(px, 246, FL + 5, 3, level === 10 ? 3 : 2, level === 10 ? [0xdcb489, 0xf0eadc, 0xc99567] : [0x7fb2dc, 0xf2c152, 0x8fc97a, 0xf0a08c], 9, level === 10);
  if (level >= 5) { const pot = level === 10 ? R.gold : level >= 8 ? R.white : R.brick; F.plant(px, 362, FL + 16, 0.9, pot); F.plant(px, 20, FL + 28, 0.9, pot, 5); }
  if (level === 10) { K.purifier(px, 28, FL + 6); K.purifier(px, 222, FL + 5); }
  teacherDesk(px, level); backCorner(px, level, w); desks(art, level);
};
