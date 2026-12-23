import { BOARD, CLASS_SEATS, DESK_W, classroomDesks } from '../engine/worldLayout';
import * as F from './furniture';
import { ditherRamp, hash2, mixHex, smoothNoise, type Hex, type Px, type Ramp } from './px';
import { INK, INK_SOFT, R } from './ramps';
import { prop, shell, type Painter } from './rooms';

const FL = F.FLOOR_LINE, { x: BX, y: BY, w: BW, h: BH } = BOARD;

/** Bảng đen cũ, bảng xanh chống lóa, rồi bảng tương tác. Phấn viết trên bảng do cảnh vẽ theo tiết học. */
function board(px: Px, level: number): void {
  const smart = level >= 9;
  px.tintRect(BX - 1, BY + 4, BW + 6, BH + 4, 0x2b2336, 0.18);
  px.box(BX - 4, BY - 4, BW + 8, BH + 8, (smart ? R.metal[2] : level === 1 ? R.woodDark[2] : R.wood[2]) as Hex, INK);
  if (!smart) px.rect(BX - 3, BY - 3, BW + 6, 1, (level === 1 ? R.woodDark[1] : R.wood[0]) as Hex);
  px.box(BX, BY, BW, BH, (i, j) => (smart ? ditherRamp([0xeaf6fb, 0xcfe8f3, 0xb8dbea], (i - BX + j - BY) / (BW + BH), i, j) : level === 1 ? ditherRamp([0x4a4f52, 0x3a3f43, 0x2e3236], 0.35 + ((j - BY) / BH) * 0.35 + smoothNoise(i / 26, j / 9, 5) * 0.35, i, j) : ditherRamp([R.board[1], R.board[2], R.board[3]], 0.3 + ((j - BY) / BH) * 0.5 + hash2(i >> 2, j >> 1, 5) * 0.12, i, j)), INK);
  if (smart) { px.box(BX + BW + 5, BY + 10, 7, 20, R.plastic[1], INK); px.rect(BX + BW / 2 - 4, BY + BH + 1, 8, 2, 0x55d06a); return; }
  // Công thức xóa chưa sạch, bụi phấn lem ở mép dưới.
  for (let r = 0; r < 4; r++) for (let i = 0; i < BW - 60; i++) if (hash2(i >> 1, r, 11) > 0.62) px.tint(BX + 10 + i, BY + 9 + r * 8 + Math.round(hash2(i >> 3, r, 2)), 0xe8efe6, 0.13);
  for (const [cx, cy, rx, ry] of [[BX + 58, BY + 22, 30, 9], [BX + 120, BY + 28, 24, 7]] as const) px.tintEllipse(cx, cy, rx, ry, 0xdfe8e2, 0.09);
  for (let i = 0; i < BW - 4; i++) px.tint(BX + 2 + i, BY + BH - 3, 0xe8efe6, hash2(i, 1, 6) * 0.25);
  // Vạch chia góc ghi ngày tháng, sĩ số ở mép phải bảng.
  for (let j = 3; j < BH - 3; j++) px.tint(BX + BW - 45, BY + j, 0xf2f6ee, 0.55);
  // Khay phấn: phấn vụn đủ màu và khăn lau bạc bụi.
  px.box(BX - 2, BY + BH + 3, BW + 4, 4, (level === 1 ? R.woodDark[1] : R.metal[0]) as Hex, INK);
  for (const [dx, c, long] of [[14, 0xffffff, 5], [22, 0xf6cf6b, 4], [29, 0xf2a3bd, 3], [35, 0x9ccbee, 4], [96, 0xffffff, 3]] as const) px.rect(BX + dx, BY + BH + 2, long, 2, c);
  px.box(BX + 62, BY + BH - 1, 14, 5, 0x6d7f9c, INK_SOFT); px.rect(BX + 63, BY + BH + 2, 12, 1, 0xe8ecef);
  for (let i = 0; i < 26; i++) px.tint(BX + 8 + hash2(i, 3, 9) * 90, BY + BH + 8 + hash2(i, 4, 9) * 14, 0xffffff, 0.3);
}

/** Mảng tường bên trái bảng: công tắc, móc treo áo mưa, lịch, hộp thuốc. */
function leftWall(px: Px, level: number): void {
  F.poster(px, 54, 42, 22, 28, 'calendar');
  if (level >= 5 && level < 9) F.poster(px, 78, 45, 20, 14, 'cert');
  // Bảng công tắc đèn và núm vặn quạt.
  px.box(32, 74, 13, 10, 0xf4f1e8, INK_SOFT); for (const [x, y] of [[34, 76], [38, 76], [42, 76]] as const) px.rect(x, y, 2, 4, 0xc9c3b6);
  px.box(33, 86, 11, 11, 0xf4f1e8, INK_SOFT); px.ellipse(38, 91, 3, 3, 0xd6cfbf, INK_SOFT); px.line(38, 91, 40, 89, INK);
  if (level >= 3) { px.box(31, 52, 15, 15, 0xffffff, INK_SOFT); px.rect(37, 54, 3, 10, 0xdc4a3a); px.rect(34, 57, 9, 3, 0xdc4a3a); }
  // Thanh móc treo: áo mưa, áo khoác, ô gấp và túi đồ thể dục.
  if (level >= 2) {
    px.box(50, 76, 48, 4, (level === 2 ? R.wood[1] : R.woodPale[1]) as Hex, INK);
    for (const x of [55, 66, 78, 90]) px.rect(x, 80, 2, 3, R.metal[3]);
    px.part(INK, (p) => p.poly([[52, 83], [59, 83], [62, 106], [50, 106]], (x, y) => ((x + y) % 7 === 0 ? 0xffe58a : 0xf6cf4b)));
    px.part(INK, (p) => { p.poly([[64, 83], [71, 83], [74, 103], [62, 103]], R.blue[1]); p.rect(67, 84, 1, 19, 0xffffff); });
    px.part(INK, (p) => { p.poly([[77, 83], [80, 83], [82, 101], [78, 104], [75, 101]], R.red[1]); p.rect(78, 80, 2, 4, R.wood[3]); });
    px.part(INK, (p) => { p.poly([[87, 86], [95, 86], [97, 103], [85, 103]], R.green[1]); p.rect(88, 82, 1, 5, R.green[3]); p.rect(93, 82, 1, 5, R.green[3]); p.rect(88, 92, 6, 4, 0xfff6e0); });
  }
}

/** Mảng tường bên phải bảng: loa, thời khóa biểu, lịch trực nhật và góc học tập của lớp. */
function rightWall(px: Px, level: number, era: number): void {
  // Loa phát thanh hình chữ nhật.
  px.box(286, 30, 26, 15, (_, j) => (j % 3 === 0 ? 0x6b625a : 0x8f857a) as Hex, INK); px.box(288, 32, 22, 11, (i, j) => ((i + j) % 2 ? 0x4a4440 : 0x7a7067) as Hex, 0x4a4440); px.rect(306, 41, 3, 1, 0x55d06a);
  // Bảng góc học tập: thời khóa biểu, lịch trực nhật, bài viết đẹp, ảnh lớp.
  px.box(282, 50, 62, 36, R.clay[1], R.wood[3]); px.rect(283, 51, 60, 1, R.clay[0]);
  px.box(285, 53, 22, 17, 0xfffdf4, INK_SOFT); px.rect(286, 54, 20, 3, 0x4077ab); for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) px.rect(287 + c * 4, 59 + r * 4, 3, 2, ([0xf6b3bd, 0xbfe3f0, 0xcfe8a8, 0xf9e27a] as Hex[])[(r * 2 + c) % 4] as Hex);
  px.box(310, 53, 14, 19, 0xfffdf4, INK_SOFT); px.rect(311, 54, 12, 3, 0xdc4a3a); for (let r = 0; r < 5; r++) { px.rect(312, 59 + r * 2.4, 2, 1, INK_SOFT); px.rect(315, 59 + r * 2.4, 7, 1, 0x94a0b0); }
  px.box(327, 53, 14, 11, 0xbfe3f0, INK_SOFT); for (let i = 0; i < 4; i++) { px.rect(329 + i * 3, 58, 2, 2, 0xf0c9a4); px.rect(329 + i * 3, 60, 2, 3, i % 2 ? 0xffffff : 0x4077ab); }
  for (const [x, y, c] of [[286, 73, 0xfff6a8], [296, 74, 0xf6b3bd], [306, 75, 0xbfe3f0], [327, 67, 0xcfe8a8], [335, 68, 0xfff6a8]] as const) { px.box(x, y, 8, 9, c, INK_SOFT); px.rect(x + 2, y + 3, 4, 1, INK_SOFT); px.rect(x + 2, y + 5, 3, 1, INK_SOFT); px.dot(x + 4, y, 0xdc4a3a); }
  if (level >= 4) F.bookcase(px, 286, FL + 1, 34, 32, era === 3 ? R.woodPale : R.wood, 4, 3);
  else { px.box(290, 96, 26, 27, R.woodDark[1], INK); px.rect(291, 108, 24, 2, R.woodDark[3]); for (let i = 0; i < 6; i++) px.rect(293 + i * 3.6, 99 + (i % 2), 3, 9, ([0xbb342d, 0x305c89, 0xdca02d, 0x55904a] as Hex[])[i % 4] as Hex); }
}

/** Bình nước 21 lít trên giá, chồng cốc nhựa bên cạnh. */
function waterJug(px: Px): void {
  px.box(330, 93, 15, 31, R.white[1], INK); px.part(INK, (p) => { p.poly([[331, 92], [344, 92], [344, 78], [341, 74], [334, 74], [331, 78]], R.blue[0]); p.rect(333, 79, 2, 11, 0xffffff); });
  px.rect(333, 100, 3, 3, 0xdc4a3a); px.rect(339, 100, 3, 3, 0x4077ab); px.rect(332, 106, 11, 1, R.metal[2]);
  for (let k = 0; k < 4; k++) px.box(346, 88 - k * 3, 7, 4, k % 2 ? 0xf6cf6b : 0xf2a3bd, INK_SOFT); px.box(345, 92, 10, 3, R.woodPale[1], INK_SOFT);
}

/** Góc dọn vệ sinh: chổi, cây lau, hốt rác, xô nước và giẻ. */
function cleaning(px: Px, level: number): void {
  const at = 268;
  px.part(INK, (p) => { p.line(at + 1, 124, at + 5, 86, R.wood[1], 2); p.poly([[at - 3, 125], [at + 4, 125], [at + 3, 114], [at, 114]], 0xe0b25a); });
  px.part(INK, (p) => { p.line(at + 9, 124, at + 10, 84, R.steelBlue[1], 2); p.ellipse(at + 9, 123, 5, 3, 0xe8ecef); });
  px.part(INK, (p) => { p.poly([[250, 118], [262, 118], [260, 128], [252, 128]], level === 1 ? R.metal[2] : R.blue[1]); p.path([[251, 118], [256, 112], [261, 118]], INK, 1); });
  px.part(INK, (p) => p.poly([[258, 116], [265, 117], [266, 124], [262, 122], [259, 123]], 0xf2a3bd));
}

/** Cửa lớp ở vách trái: ô kính phía trên, biển tên lớp. */
function door(px: Px, w: number, era: number, level: number): void {
  const wood = era === 1 ? (level === 1 ? R.woodDark : R.green) : era === 2 ? R.wood : R.woodPale;
  px.poly(F.wallQuad(w, 'left', 0.24, 0.8, 0, 78), wood[1] as Hex, INK); px.path(F.wallQuad(w, 'left', 0.24, 0.8, 0, 78), wood[3] as Hex, 2, true);
  px.poly(F.wallQuad(w, 'left', 0.33, 0.71, 44, 72), (x, y) => ((x * 2 + y) % 17 < 4 ? 0xffffff : R.glass[1]) as Hex, INK);
  px.poly(F.wallQuad(w, 'left', 0.33, 0.71, 6, 36), wood[2] as Hex, wood[3] as Hex);
  const [hx, hy] = F.wallPoint(w, 'left', 0.72, 36); px.rect(hx, hy - 2, 2, 5, R.gold[1]);
  px.poly(F.wallQuad(w, 'left', 0.34, 0.7, 82, 91), 0x305c89, INK); px.poly(F.wallQuad(w, 'left', 0.42, 0.62, 85, 88), 0xffffff);
}

/** Bàn giáo viên: sổ đầu bài mở, bút đỏ, lọ hoa nhựa, thước gỗ dài. */
function teacherDesk(px: Px, level: number, era: number): void {
  F.officeChair(px, 72, 123, era === 3 ? R.blue : R.plastic);
  F.block(px, 48, 137, 50, 23, 11, era === 3 ? R.woodPale : R.wood, 4);
  px.rect(56, 120, 34, 12, (era === 3 ? R.woodPale[2] : R.wood[2]) as Hex); px.rect(71, 125, 4, 2, R.gold[1]);
  // Sổ đầu bài mở đôi, bút đỏ nằm giữa.
  px.poly([[60, 112], [72, 112], [73, 105], [62, 105]], 0xfffdf4, INK_SOFT); px.poly([[72, 112], [84, 112], [84, 105], [73, 105]], 0xfbf4e2, INK_SOFT);
  for (let r = 0; r < 2; r++) { px.rect(63, 107 + r * 2, 7, 1, 0x7fa3c9); px.rect(75, 107 + r * 2, 7, 1, 0x7fa3c9); } px.line(74, 111, 82, 106, 0xdc3a2f, 1);
  px.part(INK, (p) => { p.poly([[88, 111], [94, 111], [93, 103], [89, 103]], 0x9ccbee); p.line(91, 103, 88, 95, R.leaf[2]); p.line(91, 103, 92, 93, R.leaf[2]); p.line(91, 103, 96, 96, R.leaf[2]); p.ellipse(88, 94, 2, 2, 0xf2759a); p.ellipse(92, 92, 2, 2, 0xf6cf4b); p.ellipse(96, 95, 2, 2, 0xf2759a); });
  px.box(50, 107, 8, 4, 0xf3f5f7, INK_SOFT);
  if (level >= 7) F.monitor(px, 52, 111, true);
}

/** Bục giảng thấp chạy dọc dưới bảng. */
function podium(px: Px, era: number): void {
  const ramp = era === 1 ? R.cement : era === 2 ? R.wood : R.woodPale, x0 = BX - 6, x1 = BX + BW + 10;
  px.poly([[x0 + 4, FL], [x1 - 4, FL], [x1, FL + 9], [x0, FL + 9]], (x, y) => ditherRamp([ramp[0], ramp[1], ramp[2]] as Hex[], 0.25 + (y - FL) / 22 + (Math.floor(x / 26) % 2) * 0.08, x, y), INK_SOFT);
  px.box(x0, FL + 9, x1 - x0, 4, ramp[2] as Hex, INK_SOFT);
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

function wallsAndWindow(px: Px, w: number, level: number, era: number): void {
  F.sideWindow(px, w, 'right', 0.12, 0.86, 28, 88, 'tree', level < 4);
  sill(px, w);
  if (level >= 4) {
    const curtain: Ramp = level === 4 ? R.green : era === 2 ? R.leafCool : level === 10 ? R.gold : R.blue;
    for (const [u0, u1] of [[0.07, 0.22], [0.78, 0.95]] as const) px.poly(F.wallQuad(w, 'right', u0, u1, 24, 95), (x) => (x % 3 === 0 ? curtain[2] : curtain[1]) as Hex, INK);
  }
  // Vết giày quệt chân tường.
  if (level < 9) for (const [x, n] of [[112, 5], [168, 7], [226, 4], [324, 5]] as const) for (let i = 0; i < n; i++) px.tint(x + i * 2, FL - 9 - (i % 3), 0x5a4a40, 0.35);
}

function desks(art: Parameters<Painter>[3], level: number, era: number): void {
  const ramp: Ramp = era === 3 ? R.white : level === 1 ? R.woodDark : era === 1 ? R.wood : R.woodPale, seat: Ramp = era === 3 ? (level === 10 ? R.blue : R.green) : ramp;
  classroomDesks(CLASS_SEATS).forEach((d, i) => {
    const s = hash2(i, 3, 5);
    prop(art, d.x - 6, d.y - 50, DESK_W + 14, 54, d.y - 6, (p) => {
      F.table(p, d.x, d.y - 3, DESK_W, 20, 9, ramp, 0);
      // Ngăn bàn nhét sách giáo khoa, hộp bút.
      p.rect(d.x + 3, d.y - 13, DESK_W - 6, 4, mixHex(ramp[4] as Hex, 0x201820, 0.35)); for (let k = 0; k < 9; k++) if (hash2(i, k, 21) > 0.35) p.rect(d.x + 5 + k * 5, d.y - 13 + (k % 2), 4, 3, ([0xbb342d, 0x4077ab, 0xf6cf6b, 0x55904a, 0xfbfaf4] as Hex[])[Math.floor(hash2(k, i, 4) * 5)] as Hex);
      // Hình vẽ bằng bút xóa, vết khắc tên.
      if (i % 3 === 0) { p.path([[d.x + 22, d.y - 27], [d.x + 24, d.y - 29], [d.x + 26, d.y - 27], [d.x + 24, d.y - 25]], 0xffffff, 1, true); p.rect(d.x + 28, d.y - 27, 4, 1, 0xffffff); }
      if (i % 4 === 1) { p.dot(d.x + 24, d.y - 28, 0xffffff); p.dot(d.x + 26, d.y - 28, 0xffffff); p.rect(d.x + 24, d.y - 26, 3, 1, 0xffffff); }
      if (level === 1 && i % 2 === 0) for (let k = 0; k < 7; k++) p.dot(d.x + 8 + k * 5, d.y - 15 + (k % 3), R.woodDark[4]);
      // Vở mở, sách có giấy nhớ, chai nước, quạt mini.
      p.box(d.x + 6, d.y - 30, 10, 5, 0xfbfaf4, INK_SOFT); p.rect(d.x + 8, d.y - 28, 6, 1, 0x9ccbee);
      if (level >= 9) { p.box(d.x + 31, d.y - 30, 12, 6, R.plastic[1], INK); p.rect(d.x + 32, d.y - 29, 10, 4, R.screen[1]); }
      else { p.box(d.x + 32, d.y - 29, 11, 5, s > 0.5 ? 0x7fb2dc : 0xf6b3bd, INK_SOFT); if (i % 2) for (let k = 0; k < 3; k++) p.rect(d.x + 43, d.y - 29 + k * 1.6, 2, 1, ([0xf9e27a, 0xf2759a, 0x8fd08a] as Hex[])[k] as Hex); }
      p.line(d.x + 19, d.y - 25, d.x + 23, d.y - 28, s > 0.4 ? 0xdc4a3a : 0x305c89);
      if (i % 3 === 1) p.part(INK_SOFT, (q) => { q.rect(d.x + 47, d.y - 37, 4, 10, s > 0.5 ? 0x9ccbee : 0xf2a3bd); q.rect(d.x + 48, d.y - 39, 2, 2, 0xffffff); });
      if (i % 5 === 2) p.part(INK_SOFT, (q) => { q.ellipse(d.x + 4, d.y - 35, 3, 3, 0xdff1f6); q.rect(d.x + 3, d.y - 32, 2, 5, 0xf2759a); });
    });
    // Ghế kê hơi lệch, không chiếc nào thẳng tắp.
    prop(art, d.x - 3, d.y - 28, DESK_W + 8, 31, d.y + 0.6, (p) => { const skew = (n: number) => Math.round((hash2(i, n, 13) - 0.5) * 3); F.chairBack(p, d.x + 5 + skew(1), d.y + 1, 18, seat); F.chairBack(p, d.x + 30 + skew(2), d.y + 1, 18, seat); });
  });
}

export const phongHoc: Painter = (px, w, era, art, level) => {
  shell(px, w, era, level, { walls: [R.wallYellow, R.wallCream, R.wallWhite], accents: [R.wallMint, R.green, R.woodPale], floors: [R.floorTeal, R.floorTan, R.woodPale] });
  wallsAndWindow(px, w, level, era);
  door(px, w, era, level);
  podium(px, era);
  board(px, level);
  leftWall(px, level);
  rightWall(px, level, era);
  if (level >= 3) waterJug(px);
  if (level < 8) cleaning(px, level);
  // Thước gỗ dài dựng cạnh bảng.
  if (level < 9) { px.line(BX + BW + 12, FL + 4, BX + BW + 8, BY + 24, R.woodPale[1], 2); for (let k = 0; k < 9; k++) px.dot(BX + BW + 9 + Math.round(k * 0.4), BY + 28 + k * 7, INK_SOFT); }
  // Quạt trần theo phòng từ đầu tới khi có điều hòa.
  if (level < 6) art.fixtures.push({ kind: 'fan', x: 300, y: 14 }, ...(level >= 3 ? [{ kind: 'fan' as const, x: 86, y: 14 }] : []));
  else F.aircon(px, 318, 20, 34);
  if (level >= 5) art.fixtures.push({ kind: 'wall_fan', x: 40, y: 38 }, ...(level < 8 ? [{ kind: 'wall_fan' as const, x: 350, y: 38 }] : []));
  if (level === 7 || level === 8) {
    // Màn chiếu kéo xuống che nửa phải bảng.
    px.box(BX + 74, BY - 5, 78, 42, 0xffffff, INK); px.rect(BX + 74, BY - 5, 78, 4, R.metal[2]);
    px.rect(BX + 78, BY + 2, 70, 32, (x, y) => ditherRamp([R.screen[0], R.screen[1]], (y - BY) / 34, x, y)); px.rect(BX + 83, BY + 5, 30, 2, 0x305c89); for (let i = 0; i < 5; i++) { px.rect(BX + 83, BY + 10 + i * 4, 22 + ((i * 7) % 14), 1, 0x305c89); px.rect(BX + 122 + i * 5, BY + 28 - i * 5, 4, 4 + i * 5, i % 2 ? 0xf9c846 : 0xf07a5c); }
  }
  if (level >= 7) { px.box(178, 0, 24, 9, R.white[1], INK_SOFT); px.rect(187, 9, 6, 2, R.screen[0]); }
  if (level >= 8) {
    // Tủ cá nhân nhiều màu thay góc chổi lau.
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const x = 254 + i * 7, y = FL - 33 + j * 17; if (x > 276) continue; px.box(x, y, 8, 17, [R.blue[0], R.gold[1], R.red[0], R.green[1]][(i + j) % 4] as Hex, INK_SOFT); px.dot(x + 5, y + 8, INK); }
  }
  if (level >= 5) { const pot = level === 10 ? R.gold : level >= 8 ? R.white : R.brick; F.plant(px, 360, FL + 14, 0.95, pot); F.plant(px, 20, FL + 28, 0.9, pot, 5); }
  if (level === 10) { px.ellipse(108, 101, 6, 6, (x, y) => (hash2(x >> 1, y >> 1, 3) > 0.5 ? R.leaf[1] : R.blue[1]) as Hex, INK); px.rect(107, 108, 3, 6, R.gold[3]); px.rect(103, 114, 11, 2, R.gold[3]); }
  teacherDesk(px, level, era);
  backCorner(px, level, w);
  desks(art, level, era);
};
