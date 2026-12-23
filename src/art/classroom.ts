import { BOARD, CLASS_SEATS, DESK_W, classroomDesks } from '../engine/worldLayout';
import * as F from './furniture';
import { hash2, mixHex, smoothNoise, type Hex, type Px, type Ramp } from './px';
import { INK, INK_SOFT, R } from './ramps';
import { prop, shell, type Painter } from './rooms';

const FL = F.FLOOR_LINE, { x: BX, y: BY, w: BW, h: BH } = BOARD;

/** Bảng đen cũ, bảng xanh chống lóa, rồi bảng tương tác. Phấn viết trên bảng do cảnh vẽ theo tiết học. */
function board(px: Px, level: number): void {
  const smart = level >= 9;
  const wood = (smart ? R.metal : level === 1 ? R.woodDark : R.wood) as Ramp;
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
  px.box(286, 30, 26, 15, 0x9a8f86, INK); px.box(288, 32, 22, 11, 0x756a64, 0x6b5f5a); for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) px.slab(290 + i * 2.1, 34 + j * 2.1, 1, 1, 0.5, 0xa59a92); px.slab(307, 41.5, 2, 1, 0.5, 0x6fd68a);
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

function wallsAndWindow(px: Px, w: number, level: number, era: number): void {
  F.sideWindow(px, w, 'right', 0.12, 0.86, 28, 88, 'tree', level < 4);
  sill(px, w);
  if (level >= 4) {
    const curtain: Ramp = level === 4 ? R.green : era === 2 ? R.leafCool : level === 10 ? R.gold : R.blue;
    for (const [u0, u1] of [[0.07, 0.22], [0.78, 0.95]] as const) F.drape(px, w, 'right', u0, u1, 22, 95, curtain);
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
      if (i % 3 === 0) F.heart(p, d.x + 26, d.y - 27, 1.8, 0xfffdf6);
      if (i % 4 === 1) { p.speck(d.x + 24.5, d.y - 28, 0xfffdf6); p.speck(d.x + 27, d.y - 28, 0xfffdf6); p.curve([[d.x + 24, d.y - 26.5], [d.x + 26, d.y - 25.6], [d.x + 28, d.y - 26.5]], 0xfffdf6, 0.5); }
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
    px.part(INK, (p) => { p.slab(BX + 75, BY - 4, 76, 40, 2.5, 0xffffff); p.slab(BX + 73, BY - 6, 80, 5, 2.4, R.metal[1]); });
    px.slab(BX + 78, BY + 2, 70, 31, 2, (x, y) => F.wash([0xd3f1f9, 0xa9ddee], (y - BY) / 34, x, y), undefined, 1, true); px.slab(BX + 83, BY + 5, 30, 2, 1, 0x4a78a8); for (let i = 0; i < 5; i++) { px.slab(BX + 83, BY + 10 + i * 4, 22 + ((i * 7) % 14), 1.5, 0.7, 0x7ea6cc); px.slab(BX + 121 + i * 5, BY + 27 - i * 4.6, 4, 4 + i * 4.6, 1.2, i % 2 ? 0xfbcf5f : 0xf5907a); }
  }
  if (level >= 7) { px.box(178, 0, 24, 9, R.white[1], INK_SOFT); px.rect(187, 9, 6, 2, R.screen[0]); }
  if (level >= 8) {
    // Tủ cá nhân nhiều màu thay góc chổi lau.
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const x = 254 + i * 7, y = FL - 33 + j * 17; if (x > 276) continue; px.box(x, y, 8, 17, [R.blue[0], R.gold[1], R.red[0], R.green[1]][(i + j) % 4] as Hex, INK_SOFT); px.dot(x + 5, y + 8, INK); }
  }
  if (level >= 5) { const pot = level === 10 ? R.gold : level >= 8 ? R.white : R.brick; F.plant(px, 360, FL + 14, 0.95, pot); F.plant(px, 20, FL + 28, 0.9, pot, 5); }
  if (level === 10) { px.part(INK, (p) => { p.slab(107, 107, 3, 7, 1, R.gold[2]); p.slab(103, 113, 11, 2.5, 1.2, R.gold[2]); p.ellipse(108.5, 101, 6, 6, F.mapFill(100, 92, 9)); }); }
  teacherDesk(px, level, era);
  backCorner(px, level, w);
  desks(art, level, era);
};
