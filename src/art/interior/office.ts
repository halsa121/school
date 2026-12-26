import { mixHex, type Ramp } from '../px';
import { F, FOOT, INK, INK_SOFT, K, OAK, R, air, cloth, coffee, desk, divider, greens, pick, sideChair, sill, swivel, timber, timetable, type Interior } from './common';
import { skin, windowAt } from './skin';
import { prop } from '../rooms';

const at = <T,>(on: boolean, draw: () => T): void => { if (on) draw(); };

export const giaoVien: Interior = (px, w, lv, art) => {
  skin(px, w, lv, { dado: R.wallMint, tile: R.floorTan, gloss: R.floorGrey, slats: [[104, 128], [256, 300]] });
  windowAt(px, w, lv); K.sideDoor(px, w, pick<Ramp>(lv, [[1, R.woodDark], [3, R.green], [6, R.woodPale], [8, OAK]] as const));
  // Tường sau: bảng phân công, thời khóa biểu tổng, đồng hồ, công đoàn, ảnh tập thể.
  if (lv === 1) { K.board(px, 134, 42, 72, 30, 'den'); K.notes(px, 140, 48, 48, 4, 0xe6ebe4, 4, 6); F.poster(px, 100, 42, 22, 28, 'calendar'); }
  else if (lv >= 9) { K.tv(px, 136, 34, 84, 42, 'lich'); }
  else if (lv >= 7) { timetable(px, 132, 36, 56, 40); K.board(px, 196, 38, 52, 32, 'kinh'); K.notes(px, 200, 43, 34, 4, 0x3d7eb8, 6, 6); px.slab(236, 42, 8, 8, 1, 0xfbe08a); px.slab(236, 53, 8, 8, 1, 0xf6b3bd); }
  else { timetable(px, 136, 36, 84, 42); }
  if (lv >= 2) K.clock(px, lv >= 7 && lv < 9 ? 122 : 232, 44, 7);
  if (lv >= 5) { K.cork(px, 66, 40, 34, 30, 2, R.red[1]); if (lv < 9) K.frame(px, 256, 40, 34, 22, 'tap_the', R.wood); else K.frame(px, 238, 58, 17, 14, 'khen', R.gold, 2); }
  else if (lv >= 2) F.poster(px, 104, 42, 22, 28, 'calendar');
  // Sát tường: tủ sổ điểm, giá giáo án, tủ kính, máy in, ngăn riêng từng thầy cô.
  if (lv <= 2) F.locker(px, 32, FOOT, 30, 50, R.woodDark); else if (lv >= 9) K.vitrine(px, 30, FOOT, 38, 92, lv === 10 ? OAK : R.woodPale, 6, K.binders()); else F.locker(px, 32, FOOT, 30, 66, R.metal);
  if (lv >= 3 && lv < 9) K.rack(px, 222, FOOT, 38, 46, timber(lv), 3, K.binders());
  if (lv >= 5 && lv < 9) K.vitrine(px, 268, FOOT, 38, 58, timber(lv), 4, K.binders([0xd96b6b, 0xf2c152, 0x5f9a6a]));
  if (lv >= 6) K.cubbies(px, 68 + (lv >= 9 ? 4 : 0), FOOT, 5, 3, [0x7fb2dc, 0xf2c152, 0x8fc97a, 0xf0a08c], 9);
  if (lv === 4 || lv === 5) K.jug(px, lv === 5 ? 316 : 300, FOOT + 4);
  if (lv >= 6 && lv < 8) K.printer(px, 311, FOOT + 4, true);
  if (lv === 7) K.cooler(px, 124, FOOT + 3);
  if (lv >= 8) {
    // Góc pha trà, cà phê.
    F.block(px, 306, FOOT + 5, 46, 27, 8, lv === 10 ? R.white : OAK, 0); for (const x of [308, 323, 338]) px.slab(x, FOOT - 17, 12.5, 19, 1.4, null, lv === 10 ? R.gold[1] : (OAK[2] as number), 0.6);
    coffee(px, 310, FOOT - 24); K.tea(px, 338, FOOT - 23, 0xf6f1e4, 1); K.rack(px, 308, 82, 42, 20, OAK, 1, (p, X, B, W) => { for (let i = 0; i < 6; i++) K.chip(p, X + i * (W / 6), B - 6, 5, 6, [0xffffff, 0xf6cf6b, 0xf2a3bd, 0x9ccbee][i % 4] as number, 1.4); });
    if (lv >= 9) { F.block(px, 222, FOOT + 3, 78, 26, 7, OAK, 0); K.lcd(px, 230, FOOT - 24, 24, 15, true); K.printer(px, 268, FOOT - 24); }
  }
  air(px, w, lv, art, 346);
  if (lv >= 7) sill(px, w, 3, lv >= 8 ? R.white : R.brick);
  // Bàn dài thứ nhất: nước trà, bài kiểm tra; lên đời thành cụm bàn bộ môn có máy tính.
  const wood = timber(lv), cushion = pick<Ramp>(lv, [[1, R.wood], [7, R.leafCool], [9, R.navy]] as const), kind = lv >= 9 ? 'luoi' : lv >= 7 ? 'xoay' : 'go';
  desk(art, 88, 152, 58, wood, (p, top) => {
    if (lv === 2 || lv === 3) cloth(p, 88, top, 58, 10, 0x8fc4a4);
    if (lv < 4) { K.thermos(p, 98, top - 2); K.tea(p, 113, top - 2, 0xf6f1e4, 2); K.pile(p, 126, top - 2, 3, [0xfbfaf4, 0xf6e6c8]); }
    else if (lv < 6) { K.crt(p, 92, top - 2); K.keyboard(p, 114, top + 0.5, 16); K.pile(p, 129, top - 3, 4, [0xfbfaf4, 0x9ccbee, 0xf6b3bd]); }
    else { if (lv >= 8) divider(p, 90, top - 5, 54, 18, 0xbfe0d2); if (lv >= 8) { K.laptop(p, 96, top - 2); K.deskLamp(p, 138, top - 3, -1); } else K.lcd(p, 94, top - 2, 22, 14); K.pile(p, 118, top - 2, lv >= 10 ? 2 : 3, [0xfbfaf4, 0xf6b3bd, 0x9ccbee], 13); }
  }, { h: 22, solid: lv >= 7, tall: 32 });
  sideChair(art, 74, 149, 1, kind, cushion);
  // Bàn thứ hai: góc tiếp phụ huynh, có hai người ngồi đối nhau.
  const low = lv === 10;
  desk(art, 254, 186, 42, low ? OAK : wood, (p, top) => {
    if (lv === 2) cloth(p, 254, top, 42, 10, 0x8fc4a4);
    if (lv < 5) { K.pile(p, 258, top - 1, 4, [0xfbfaf4, 0xe9dcc0, 0xfbfaf4]); K.openBook(p, 277, top - 1); }
    else { K.vase(p, 275, top - 2); K.tea(p, 263, top - 1, lv >= 8 ? 0x9cc9c0 : 0xf6f1e4, 1); K.chip(p, 283, top - 6, 7, 5, 0xffffff, 1); }
    if (low) p.rect(255, top + 1.4, 40, 1, 0xe9c66a);
  }, { h: low ? 17 : 21, tall: 26 });
  const seat = low ? ([R.leafCool, 'dem'] as const) : lv >= 7 ? ([R.leafCool, 'dem'] as const) : ([R.wood, 'go'] as const);
  sideChair(art, 238, 181, 1, seat[1], seat[0]); sideChair(art, 310, 181, -1, seat[1], seat[0]);
  // Từ cấp 4 kê thêm cụm bàn tổ bộ môn góc trước.
  if (lv >= 4) desk(art, 32, 191, 74, wood, (p, top) => {
    if (lv === 10) for (const x of [38, 60, 82]) K.laptop(p, x, top - 1); else if (lv >= 8) { divider(p, 34, top - 5, 70, 16, 0xf0d9b0); K.lcd(p, 42, top - 1, 22, 14, true); K.deskLamp(p, 96, top - 2, -1); K.pile(p, 70, top - 2, 3); }
    else { K.pile(p, 36, top - 1, 5, [0xfbfaf4, 0xf6b3bd, 0xfbfaf4, 0x9ccbee]); K.openBook(p, 56, top); K.jars(p, 78, top - 2, [0xd43b34, 0x3d7eb8, 0x3a4550], 5, 6); K.pile(p, 90, top - 1, 2, [0xf2c152], 12); }
  }, { h: 22, solid: lv >= 7, tall: 30 });
  if (lv === 10) K.purifier(px, 200, FOOT + 4);
  greens(px, w, lv, 7, false);
};

export const hieuTruong: Interior = (px, w, lv, art) => {
  skin(px, w, lv, { dado: R.clay, tile: R.floorTan, gloss: R.clay, slats: [[78, 158], [282, 314]], ...(lv >= 9 ? {} : lv === 8 ? { gloss: R.wood } : {}) });
  windowAt(px, w, lv, 'tree', lv >= 8 ? OAK : R.clay);
  // Sau ghế: ảnh Bác và cờ; từ cấp 9 thêm phù điêu trống đồng trên lam gỗ.
  if (lv >= 9) { F.bronzeDrum(px, 118, 62, 21); K.honour(px, 184, 34, false, 0.9); } else K.honour(px, 122, 36);
  if (lv === 1) F.locker(px, 34, FOOT, 34, 58, R.woodDark);
  else if (lv < 4) F.locker(px, 34, FOOT, 34, 62, R.wood, true);
  else if (lv < 9) K.vitrine(px, 34, FOOT, 36, 62, R.woodDark, 3, K.cups(0.55)); else K.vitrine(px, 30, FOOT, 44, 96, lv === 10 ? OAK : R.woodDark, 5, K.cups(lv === 10 ? 0.7 : 0.62), true);
  if (lv >= 3) K.frame(px, lv >= 9 ? 212 : 176, 38, 38, 34, 'so_do', R.wood);
  if (lv >= 6 && lv < 9) K.vitrine(px, 226, FOOT, 48, 70, R.woodDark, 3, K.cups(0.8), false);
  if (lv >= 9) K.vitrine(px, 222, FOOT, 54, 48, lv === 10 ? OAK : R.woodDark, 2, K.cups(0.8), true);
  if (lv === 4 || lv === 5) { K.frame(px, 226, 42, 22, 16, 'khen', R.gold); K.frame(px, 252, 42, 22, 16, 'khen', R.gold); K.frame(px, 238, 62, 22, 16, 'khen', R.gold); }
  if (lv >= 7) { K.frame(px, 280, 36, 34, 26, 'truong', lv === 10 ? R.gold : R.wood); if (lv < 9) K.frame(px, 284, 66, 26, 18, 'khen', R.gold); else K.frame(px, 256, 38, 22, 17, 'khen', R.gold); }
  if (lv >= 6) K.rack(px, 284, FOOT, 32, 46, lv >= 8 ? OAK : R.woodDark, 3, K.reading(5));
  if (lv >= 6) { F.block(px, 322, FOOT + 3, 26, 22, 6, lv >= 8 ? OAK : R.wood, 0); K.printer(px, 326, FOOT - 21); }
  if (lv === 2 || lv === 3) { F.table(px, 158, FOOT + 5, 30, 20, 6, R.wood); K.thermos(px, 166, FOOT - 17); K.tea(px, 180, FOOT - 17, 0xf6f1e4, 1); }
  // Giá cắm cờ cạnh bàn.
  if (lv >= 5) for (const [x, c] of [[70, 0xd43b34], [76, 0x2e6da8]] as const) { px.part(INK_SOFT, (p) => p.slab(x, FOOT - 46, 1.6, 48, 0.8, R.gold[1])); px.part(INK_SOFT, (p) => p.poly([[x + 1, FOOT - 46], [x + 13, FOOT - 42], [x + 9, FOOT - 24], [x + 1, FOOT - 28]], c)); }
  air(px, w, lv, art, 300);
  // Bàn làm việc quay ra cửa; thầy cô hiệu trưởng ngồi sau bàn ở (108, 147).
  const wood = pick<Ramp>(lv, [[1, R.wood], [4, R.woodDark], [8, OAK], [9, R.woodDark]] as const), x0 = 121, W = lv >= 4 ? 64 : 52;
  if (lv < 5) K.sideSeat(art, 108, 149, 1, lv >= 2 ? 'dem' : 'go', lv >= 2 ? R.clay : R.wood); else prop(art, 90, 98, 36, 56, 144.5, (p) => { swivel(p, 108, 149, 1, lv >= 7 ? R.woodDark : R.plastic, false); p.part(INK, (q) => q.slab(96.5, 107, 7, 28, 3, (i, j) => (j < 109 ? 0xa98a72 : i < 99 ? 0x8a604c : lv >= 7 ? 0x573a34 : 0x5c5560))); if (lv === 10) p.rect(98, 109, 4, 1, 0xe9c66a); });
  desk(art, x0, 153, W, wood, (p, top) => {
    p.slab(x0 + 4, top + 5, W - 8, 13, 1.4, null, mixHex(wood[2] as number, wood[3] as number, 0.4), 0.6);
    if (lv >= 9) { p.rect(x0 + 1, top + 1.6, W - 2, 1.2, 0xe9c66a); F.star(p, x0 + W / 2, top + 11.5, 3.4, 0xf0c15a); }
    if (lv >= 2) p.poly([[x0 + 4, top - 1], [x0 + 6, top - 7], [x0 + 40, top - 7], [x0 + 40, top - 1]], 0xcfe6e8);
    K.pile(p, x0 + 24, top - 1, lv < 4 ? 4 : 2, [0xfbfaf4, 0xf2c152]);
    p.part(INK, (q) => { q.slab(x0 + 41, top - 6, 5, 5, 1, 0xd43b34); q.slab(x0 + 42.4, top - 10, 2.2, 4.6, 1, R.wood[2]); });
    if (lv >= 8) K.laptop(p, x0 + 4, top - 2); else if (lv >= 4) K.lcd(p, x0 + 2, top - 2, 20, 14); else K.jars(p, x0 + 6, top - 2, [0x3d7eb8, 0xd43b34], 5, 6);
    if (lv >= 5) { K.chip(p, x0 + 48, top - 5, 14, 4.6, lv === 10 ? 0xf0c15a : 0xeaf6fa, 1); p.rect(x0 + 50, top - 3, 10, 0.8, lv === 10 ? 0x7e4038 : 0x3d7eb8); }
  }, { solid: true, h: 23, d: 11, tall: 26 });
  // Góc tiếp khách: ghế gỗ, sofa nâu trầm, rồi bộ sofa tiếp đoàn.
  if (lv >= 9) F.carpet(px, w, lv === 10 ? R.red : R.clay);
  const SOFA = [0x86625a, 0x6d4b43, 0x573a34, 0x43302c, 0x33241f] as const, big = lv >= 7;
  if (lv >= 3) {
    desk(art, 268, 187, 44, lv >= 7 ? R.glass : wood, (p, top) => { if (lv >= 7) { p.poly([[269, top], [270, top - 8], [310, top - 8], [311, top]], 0xdaf0f4); p.tintPoly([[276, top], [284, top - 8], [289, top - 8], [281, top]], 0xffffff, 0.6); } K.tea(p, 282, top - 2, lv >= 5 ? 0x9cc9c0 : 0xf6f1e4, 2); K.vase(p, 300, top - 3, lv >= 10 ? 0xf6cf6b : 0xf2759a); }, { h: 16, d: 9, tall: 26 });
    sideChair(art, 245, 181, 1, big ? 'dem' : 'go', big ? SOFA : wood); sideChair(art, 335, 181, -1, big ? 'dem' : 'go', big ? SOFA : wood);
    if (lv === 10) prop(art, 262, 112, 62, 46, 150, (p) => F.sofa(p, 268, 154, 46, SOFA));
  } else { sideChair(art, 245, 181, 1, 'go', wood); sideChair(art, 335, 181, -1, 'go', wood); }
  if (lv >= 5) { const pot = lv === 10 ? R.gold : lv >= 9 ? R.white : R.brick, s = lv >= 9 ? 1.15 : 0.9; F.plant(px, 24, 166, s, pot, 5); if (lv >= 9) F.plant(px, 366, 170, s, pot, 8); }
};

export const giaoVu: Interior = (px, w, lv, art) => {
  skin(px, w, lv, { dado: R.wallBlue, tile: R.floorTan, gloss: R.floorGrey, slats: [[112, 136], [160, 186]] });
  windowAt(px, w, lv, 'sky', lv >= 8 ? undefined : R.blue);
  const wood = timber(lv);
  // Tủ học bạ: tủ gỗ, tủ sắt khóa, tủ chống ẩm, tủ cánh kính kịch trần, rồi tủ âm tường.
  if (lv <= 2) { F.locker(px, 32, FOOT, 34, 56, R.woodDark); if (lv === 2) K.rack(px, 70, FOOT, 40, 44, R.wood, 3, (p, X, B, W, H, r) => { p.rect(X, B - H, 6, H, [0x7fb2dc, 0x8fc97a, 0xf0a08c][r] as number); K.binders([[0x7fb2dc, 0x5b8fc4], [0x8fc97a, 0x5f9a6a], [0xf0a08c, 0xd96b6b]][r] as number[])(p, X + 7, B, W - 7, H, r); }); }
  else if (lv < 8) { for (let i = 0; i < 3; i++) K.drawers(px, 32 + i * 27, FOOT, 25, 58, 4, i === 2 && lv >= 6 ? R.white : R.metal); if (lv >= 6) { K.digits(px, 90, FOOT - 54, 16, 9, 0x8fe08e, 2); } }
  else if (lv === 8 || lv === 9) { K.vitrine(px, 31, FOOT, 40, 94, OAK, 6, K.binders()); K.vitrine(px, 73, FOOT, 36, 94, OAK, 6, K.binders([0x5f9a6a, 0xf2c152, 0x4a78b4])); }
  else { px.part(INK, (p) => p.slab(30, 30, 80, FOOT - 30, 2, OAK[1] as number)); for (let i = 0; i < 4; i++) { px.slab(32 + i * 19.4, 32, 18, FOOT - 36, 1, OAK[0] as number, OAK[2] as number, 0.5); px.rect(46.5 + i * 19.4, 70, 1.2, 14, 0xe9c66a); } }
  // Tường giữa: lịch thi, phân công coi thi, lịch học vụ.
  if (lv === 1) F.poster(px, 86, 44, 24, 30, 'calendar'); else if (lv >= 9) K.tv(px, 114, 36, 50, 30, 'lich'); else if (lv >= 3) timetable(px, 116, 38, 34, 32, 0xd96b6b); else F.poster(px, 122, 42, 24, 30, 'calendar');
  if (lv >= 5) timetable(px, 154, lv >= 9 ? 72 : 38, lv >= 9 ? 22 : 28, lv >= 9 ? 16 : 32, 0x5f9a6a); K.clock(px, lv >= 9 ? 176 : 196, 44, 6.5);
  if (lv >= 7) K.sign(px, art, 136, lv >= 9 ? 70 : 74, 70, 12, 'TIẾP NHẬN HỒ SƠ', 0xfffaf0, 0xb3261f, lv === 10 ? R.gold[1] : R.wood[1]);
  if (lv >= 9) K.serverRack(px, art, 206, FOOT, 52, 22); else if (lv >= 5) K.printer(px, 192, FOOT + 3, true); else if (lv === 4) { F.table(px, 194, FOOT + 4, 30, 20, 6, wood); K.printer(px, 200, FOOT - 18); }
  if (lv === 8) K.chip(px, 194, FOOT - 48, 28, 3, 0x7fe08e, 1);
  if (lv >= 7 && lv < 9) { px.part(INK, (p) => p.slab(176, FOOT - 17, 13, 19, 2, 0x5c6b78)); px.rect(178, FOOT - 14, 9, 1.4, 0x2f3a44); for (let i = 0; i < 4; i++) px.rect(178.6 + i * 2.2, FOOT - 10, 1, 8, 0xeef2f4); }
  air(px, w, lv, art, 222, [60, 206]);
  // Bàn làm việc sát trong, người đứng tra học bạ ở (101, 155).
  desk(art, 122, 158, 62, wood, (p, top) => {
    if (lv === 1) { K.pile(p, 125, top - 1, 6, [0xe9dcc0, 0xc98f62, 0xfbfaf4]); K.pile(p, 142, top - 1, 5, [0xc98f62, 0xe9dcc0]); K.pile(p, 160, top - 1, 6, [0xfbfaf4, 0x9ccbee, 0xe9dcc0]); return; }
    if (lv < 4) { p.poly([[126, top - 1], [128, top - 7], [178, top - 7], [180, top - 1]], 0xcfe6e8); K.pile(p, 128, top - 2, 4, [0x7fb2dc, 0x8fc97a, 0xf0a08c]); K.openBook(p, 148, top - 1); K.chip(p, 167, top - 6, 9, 5, 0xd43b34, 1); return; }
    if (lv === 4 || lv === 5) { K.crt(p, 126, top - 1); K.keyboard(p, 148, top + 0.4, 15); K.pile(p, 166, top - 1, 4, [0xe9dcc0, 0xfbfaf4]); }
    else { if (lv >= 8) divider(p, 151, top - 1, 3, 20, 0xe6d3b4); K.lcd(p, 126, top - 1, 22, 14, lv >= 8); K.lcd(p, 157, top - 1, 22, 14, lv >= 8); }
  }, { solid: lv >= 6, h: 22, tall: 30 });
  // Quầy tiếp nhận phía trước, khách đứng ở (193, 177).
  const front = lv >= 7 ? (lv === 10 ? R.white : OAK) : wood, X = 66, W = 92;
  if (lv >= 4) desk(art, X, 190, W, front, (p, top) => {
    for (let i = 0; i < 4; i++) p.slab(X + 3 + i * 22, top + 6, 20, 17, 1.4, lv === 10 ? 0xf1ede4 : null, mixHex(front[2] as number, front[3] as number, 0.25), 0.6);
    if (lv === 10) p.rect(X + 1, top + 2, W - 2, 1.2, 0xe9c66a);
    if (lv < 7) { p.part(0x8fb4c2, (q) => q.slab(X + 6, top - 27, W - 12, 21, 2, (i, j) => ((i + j) % 24 < 4 ? 0xffffff : 0xdceff3), undefined, 1, true)); p.slab(X + W / 2 - 9, top - 13, 18, 7, 2, 0xa9c4cc); }
    K.pile(p, X + 10, top - 2, 3, [0x7fb2dc, 0xfbfaf4]); K.chip(p, X + 34, top - 6, 12, 4, 0xfffaf0, 1); K.jars(p, X + 74, top - 2, [0x3d7eb8, 0xd43b34], 5, 6); if (lv >= 9) K.lcd(p, X + 48, top - 2, 20, 13, true);
  }, { solid: true, h: 26, tall: 34 });
  else desk(art, X, 190, 80, wood, (p, top) => { K.pile(p, X + 5, top - 1, 5, [0xe9dcc0, 0xc98f62, 0xfbfaf4]); K.pile(p, X + 24, top - 1, 3, [0x9ccbee, 0xfbfaf4]); K.openBook(p, X + 44, top - 1); K.chip(p, X + 64, top - 6, 9, 5, 0xd43b34, 1); }, { h: 22, tall: 24 });
  if (lv >= 7) { K.cooler(px, 232, FOOT + 14); at(lv < 10, () => { for (const x of [18, 36]) prop(art, x - 12, 150, 26, 36, 178, (p) => { if (lv >= 9) swivel(p, x, 182, 1, R.blue, true); else F.officeChair(p, x, 182, R.blue); }); }); }
  if (lv === 10) { F.plant(px, 24, 172, 1, R.gold, 5); F.plant(px, 240, 178, 0.9, R.gold, 8); }
};
