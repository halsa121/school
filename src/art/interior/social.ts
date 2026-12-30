import { hash2, mixHex, roundCorners, type Hex, type Px, type Ramp } from '../px';
import { prop } from '../rooms';
import { F, FOOT, INK, INK_SOFT, K, OAK, R, air, cloth, desk, greens, pick, rug, sideChair, timber, timetable, type Interior } from './common';
import { slideScreen } from './learn';
import { skin } from './skin';

const FL = F.FLOOR_LINE, BRASS: Hex = 0xd9ae4e, UNION: Ramp = [0x5b97cc, 0x2e6da8, 0x245787, 0x1b4166, 0x142f4a], VELVET: Ramp = [0xa84450, 0x8a2b36, 0x6f222c, 0x541a23, 0x3d131a];
const BUTTER: Ramp = [0xb4dcc8, 0x82bda2, 0x669f86, 0x4b7d68, 0x365d4d];
/** Cờ treo dọc có ngôi sao hoặc huy hiệu. */
const banner = (px: Px, x: number, y: number, w: number, h: number, c: Ramp): void => { px.part(INK, (p) => { p.slab(x - 2, y - 2, w + 4, 2.6, 1.2, R.gold[1]); p.poly([[x, y], [x + w, y], [x + w, y + h], [x + w / 2, y + h - 5], [x, y + h]], (i) => ((i - x) % 9 < 3 ? (c[0] as Hex) : (c[1] as Hex))); }); };
const emblem = (px: Px, cx: number, cy: number, r: number): void => { px.ellipse(cx, cy, r, r, 0xfffaf0, INK_SOFT); px.ring(cx, cy, r - 1.2, r - 1.2, 1, 0x2e6da8); F.star(px, cx, cy - r * 0.1, r * 0.5, 0xd43b34); px.curve([[cx - r * 0.6, cy + r * 0.3], [cx, cy + r * 0.72], [cx + r * 0.6, cy + r * 0.3]], 0x5f9a56, 1); };

export const doanHoi: Interior = (px, w, lv, art) => {
  skin(px, w, lv, { dado: UNION, tile: R.floorTan, gloss: R.floorTan, slats: [[30, 96], [334, 354]] });
  // Mảng tường chính.
  if (lv < 3) { banner(px, 60, 38, 24, 42, UNION); emblem(px, 72, 54, 8); } else if (lv < 10) K.honour(px, 66, 40, true, 1); else { px.ellipse(66, 52, 21, 21, 0xffe9ae); px.ellipse(66, 52, 18, 18, 0xffdf92); emblem(px, 66, 52, 14); px.slab(38, 34, 56, 40, 4, null, BRASS, 1); }
  if (lv >= 3 && lv < 8) { K.frame(px, 110, 42, 34, 34, 'chu', R.wood, 1); K.sign(px, art, 127, 32, 40, 9, 'ĐỘI XUNG KÍCH', 0xd43b34, 0xfff6d8, 0x8a2b26); }
  if (lv >= 5 && lv < 8) { K.cork(px, 152, 36, 58, 42, 4); } else if (lv >= 8) { K.board(px, 109, 36, 87, 44, 'trang'); K.notes(px, 114, 43, 50, 5, 0x2e6da8, 4, 7); for (let i = 0; i < 4; i++) px.slab(168 + (i % 2) * 11, 43 + Math.floor(i / 2) * 11, 9, 9, 1, [0xfbe08a, 0xf6b3bd, 0xbfe3f0, 0xcfe8a8][i] as Hex); }
  if (lv === 1) { px.part(INK_SOFT, (p) => p.poly([[150, 44], [204, 42], [206, 78], [152, 80]], 0xfffdf6)); px.curve([[158, 70], [172, 52], [184, 66], [198, 50]], 0xf08a64, 1.2); px.ellipse(166, 53, 4, 4, 0xfbcf5f); F.table(px, 156, FOOT + 6, 30, 17, 6, R.wood); K.pile(px, 160, FOOT - 14, 3, [0xfffdf6, 0xf6b3bd, 0xbfe3f0], 22); }
  if (lv === 7) slideScreen(px, 214, 36, 56, 42); else if (lv >= 9) K.tv(px, 204, 36, 62, 40, 'anh');
  // Gương lớn và dàn loa tập nhảy từ cấp 6.
  if (lv >= 6) {
    F.mirror(px, 232, lv >= 7 ? 82 : 48, 78, lv >= 7 ? 40 : 74, lv >= 8 ? BRASS : (R.metal[1] as Hex)); for (const x of lv === 10 ? [206, 318] : [222, 312]) F.speaker(px, x, FOOT + 3, 30);
    if (lv === 10) { for (const x of [227, 304]) F.hangCloth(px, x, 79, 11, 43, UNION, 2); px.part(INK_SOFT, (p) => { p.slab(225, 77.5, 92, 2.4, 1.2, BRASS); for (const x of [224, 316]) p.ellipse(x + 1, 78.7, 2, 2, BRASS); }); }
  }
  // Tủ băng đỏ, trống nhỏ, cờ thi đua; tủ đồng phục; kệ giải thưởng.
  if (lv >= 2 && lv < 4) K.rack(px, 32, FOOT, 40, 34, timber(lv), 2, (p, X, B, _w, H, r) => { for (let i = 0; i < 3; i++) p.part(INK_SOFT, (q) => q.slab(X + 1 + i * 11, B - H + 3, 9, H - 4, 0.8, ([0xf6b3bd, 0xfbe08a, 0xbfe3f0] as Hex[])[(i + r) % 3] as Hex)); });
  if (lv >= 4) K.vitrine(px, 32, FOOT, 40, 44, timber(lv), 2, (p, X, B, _w, _h, r) => { if (r === 1) for (let i = 0; i < 4; i++) p.part(INK_SOFT, (q) => q.ellipse(X + 5 + i * 9, B - 3, 4, 3, 0xd43b34)); else { F.bigDrum(p, X + 8, B, 6, 9); for (let i = 0; i < 3; i++) { p.line(X + 19 + i * 5, B, X + 20 + i * 5, B - 15, R.wood[1], 1); p.poly([[X + 20 + i * 5, B - 15], [X + 27 + i * 3, B - 12], [X + 20 + i * 5, B - 9]], i % 2 ? 0x2e6da8 : 0xd43b34); } } }, lv === 10);
  if (lv >= 7) { F.locker(px, 78, FOOT, 34, 54, lv >= 8 ? OAK : R.woodPale); } if (lv >= 9) K.vitrine(px, 116, FOOT, 46, 36, OAK, 2, K.cups(0.55), true);
  if (lv >= 5) K.loud(px, 330, 44); if (lv >= 5 && lv < 8) K.jug(px, 178, FOOT + 3); if (lv >= 8) K.cooler(px, 168, FOOT + 3);
  air(px, w, lv, art, 344);
  // Giá vẽ, góc sáng tạo.
  if (lv >= 2) prop(art, 20, 128, 60, 62, 186, (p) => F.easel(p, 34, 188, 26, lv >= 10 ? 2 : 1));
  if (lv === 10) { px.poly(roundCorners([[24, 172], [92, 172], [82, 194], [6, 194]], 4), 0xcfe3f0); for (const [i, x] of [72, 60].entries()) prop(art, x, 174, 14, 16, 189, (p) => K.chip(p, x + 1, 178, 11, 10, i ? 0xf2a3bd : 0xfbe08a, 2)); }
  if (lv >= 5) desk(art, 268, 150, 36, timber(lv), (p, t) => { K.lcd(p, 272, t - 1, 24, 15, lv >= 8); K.pile(p, 297, t - 1, 3, [0xf6b3bd, 0xfbe08a, 0xbfe3f0], 8); }, { solid: lv >= 8, h: 20, tall: 24 });
  // Bàn họp giữa phòng, từ cấp 8 xếp chữ U.
  const wood = timber(lv);
  if (lv >= 8) for (const x of [152, 208]) desk(art, x, 166, 22, wood, () => undefined, { h: 18, d: 16, tall: 6, baseline: 160 });
  desk(art, 151, 183, 80, wood, (p, t) => {
    if (lv === 1) { p.poly([[160, t + 1], [215, t + 1], [213, t - 9], [163, t - 9]], 0xfffdf6, INK_SOFT); p.curve([[168, t - 2], [180, t - 7], [192, t - 3]], 0xf08a64, 1.2); K.jars(p, 218, t - 1, [0xf08a64, 0x2e6da8], 6, 6); return; }
    if (lv < 8) cloth(p, 151, t, 80, 10, 0xcfe0ee, 5); K.jars(p, 157, t - 1, [0xd43b34, 0xfbcf5f, 0x5fa8d8, 0x8fc97a], 6, 6); p.part(INK_SOFT, (q) => q.ellipse(190, t - 3.4, 8, 3.4, 0xf6e6c8)); for (const [i, c] of ([0xd43b34, 0x2e6da8, 0xfbcf5f, 0x5f9a56] as Hex[]).entries()) p.ellipse(185.4 + i * 3.2, t - 4, 1.3, 1, c); p.part(INK_SOFT, (q) => q.slab(203, t - 5, 14, 4.4, 0.8, 0xfffdf6)); K.vase(p, 224, t - 1);
  }, { h: 20, d: 12, tall: 26 });
  sideChair(art, 137, 178, 1, lv >= 9 ? 'luoi' : lv >= 7 ? 'dem' : 'go', lv >= 7 ? UNION : wood); sideChair(art, 245, 178, -1, lv >= 9 ? 'luoi' : lv >= 7 ? 'dem' : 'go', lv >= 7 ? UNION : wood);
  greens(px, w, lv, 8, false); };

export const phatThanh: Interior = (px, w, lv, art) => {
  const FOAM: Ramp = [0x5c6675, 0x434b59, 0x353c48, 0x282e38, 0x1d2129];
  skin(px, w, lv, { dado: lv >= 3 ? FOAM : R.steelBlue, tile: R.floorTan, gloss: R.floorGrey, bare: R.wallCream, wood: OAK, slats: [[176, 226], [30, 40]] });
  // Xốp tiêu âm: ô xám, sau thành mút kim tự tháp xếp ca rô.
  if (lv >= 3) { const W = lv >= 8 ? 130 : 196, S = lv >= 6 ? 14 : 20; for (let y = 32; y + S <= 88; y += S) for (let x = 32; x + S <= 32 + W; x += S) { const alt = ((x - 32) / S + (y - 32) / S) % 2 === 1, c = alt ? 0x505a6a : 0x434b59; px.slab(x, y, S - 0.6, S - 0.6, 1, mixHex(c, INK, 0.25)); if (lv >= 6) { px.poly([[x + 1, y + 1], [x + S - 1.6, y + 1], [x + S / 2, y + S / 2]], mixHex(c, 0xffffff, 0.24)); px.poly([[x + 1, y + 1], [x + 1, y + S - 1.6], [x + S / 2, y + S / 2]], mixHex(c, 0xffffff, 0.12)); } else for (let k = 2; k < S - 2; k += 4) px.rect(x + k, y + 1.4, 2, S - 3.4, mixHex(c, 0xffffff, 0.12)); } }
  // Lịch phát thanh tuần, đèn báo đang phát, cửa sổ kỹ thuật.
  if (lv >= 2) { if (lv >= 6) K.tv(px, 146, 40, 46, 30, 'lich'); else timetable(px, 150, 38, 44, 32, 0x2e6da8); }
  if (lv >= 3) { const lit = lv >= 7; if (lit) px.tintEllipse(58, 44, 30, 15, 0xff6a55, 0.2); K.sign(px, art, 58, 37, lit ? 44 : 34, lit ? 13 : 11, 'ĐANG PHÁT', lit ? 0xe2453a : 0x9c3a34, 0xfff3d8, 0x2a2f38); art.fixtures.push({ kind: 'led', x: 84, y: 42, fixed: true }); } else K.frame(px, 40, 42, 26, 22, 'chu', R.wood, 2);
  if (lv >= 4) K.digits(px, 100, 37, 34, 13, 0xff7a5a, 4);
  if (lv >= 9) { px.ellipse(118, 68, 13, 13, 0x34557c, INK); px.ring(118, 68, 11, 11, 1, BRASS); K.chip(px, 114, 59, 8, 12, 0xfff6e0, 4); px.curve([[111, 68], [112, 74], [118, 76], [124, 74], [125, 68]], 0xfff6e0, 1.2); px.rect(117.4, 76, 1.2, 3, 0xfff6e0); }
  if (lv >= 3) for (let i = 0; i < 2; i++) { const h = 62 + i * 15, y = 74; px.part(INK_SOFT, (q) => { q.slab(h - 1, y - 9, 2, 5, 0.8, R.metal[1]); q.curve([[h - 5, y + 2], [h - 4, y - 5], [h + 4, y - 5], [h + 5, y + 2]], 0x9aa7b2, 1.5); q.slab(h - 7, y, 4, 6, 1.6, 0xd96b6b); q.slab(h + 3, y, 4, 6, 1.6, 0xd96b6b); }); }
  // Hòm thư yêu cầu bài hát, giá bản tin, kệ kịch bản, tủ âm thanh.
  if (lv >= 5) { px.part(INK, (p) => { p.slab(32, 86, 22, 20, 2, R.wood[1]); p.poly([[30, 86], [56, 86], [52, 80], [34, 80]], R.wood[0]); }); px.slab(36, 90, 14, 2, 1, 0x3d2830); px.slab(37, 96, 12, 6, 1, 0xfff6e0); F.heart(px, 43, 98.4, 2, 0xd43b34); }
  if (lv < 7) K.rack(px, 200, FOOT, 26, lv >= 4 ? 50 : 38, timber(lv), lv >= 4 ? 4 : 3, K.binders()); else { K.rack(px, 204, FOOT, 24, 56, timber(lv), 4, K.binders([0x4a78b4, 0xf2c152, 0xd96b6b])); }
  if (lv >= 8) K.serverRack(px, art, 176, FOOT, 58, 26); if (lv >= 5) { // Vách kính góc kỹ thuật.
    const x = 146; prop(art, x - 5, 56, 22, 92, 145, (p) => { const rim = lv >= 8 ? OAK : R.metal; p.part(INK, (q) => { q.poly([[x, 60], [x + 11, 68], [x + 11, 145], [x, 130]], rim[1] as Hex); }); for (const [a, b] of [[0, 0.47], [0.53, 1]] as const) { const at = (u: number, v: number): readonly [number, number] => [x + 2 + u * 7, 60 + 2.6 + u * 7 + (v * (66 + u * 6))]; p.poly([at(0, a), at(1, a), at(1, b), at(0, b)], (i, j) => ((i * 3 + j) % 34 < 6 ? 0xffffff : 0xcfe6ee)); } }); if (lv >= 9) px.part(INK, (p) => p.slab(x - 34, 84, 34, 34, 1.6, (i, j) => (Math.min(i - x + 34, x - i, j - 84, 118 - j) < 2 ? OAK[1] : (i + j) % 30 < 6 ? 0xffffff : 0xcfe6ee)));
  }
  if (lv === 1) { px.ring(210, FOOT + 14, 10, 6, 2.4, 0x3a4550); px.ring(210, FOOT + 11, 10, 6, 1.4, 0x5c6b78); px.curve([[200, FOOT + 15], [170, FOOT + 20], [150, FOOT + 10]], 0x3a4550, 1); }
  if (lv >= 6) rug(px, 128, FL + 26, 193, 82, 0x5c6b88, 0x7f8fae);
  air(px, w, lv, art, 178, [66, 194]);
  // Bàn phát thanh; người dẫn ngồi (105, 169) nhìn sang phải.
  const wood = timber(lv), long = lv >= 7 ? 64 : 54;
  const mic = (p: Px, x: number, t: number, i: number): void => { if (lv >= 8) { p.part(INK, (q) => { q.line(x + 12, t, x + 14, t - 14, 0x5c6b78, 1.6); q.line(x + 14, t - 14, x + 1, t - 19, 0x5c6b78, 1.4); q.slab(x - 3, t - 21, 6, 8, 2.4, 0x3a4550); }); } else if (lv >= 4) p.part(INK, (q) => { q.curve([[x + 5, t], [x + 5, t - 9], [x, t - 13]], 0x9aa7b2, 1.3); q.slab(x - 3, t - 16, 5, 5, 2.2, 0x3a4550); q.slab(x + 2, t - 2, 7, 2, 0.8, 0x4a5560); }); else p.part(INK, (q) => { q.slab(x, t - 2, 8, 2, 0.8, 0x4a5560); q.slab(x + 3, t - 9, 1.6, 7, 0.6, 0x9aa7b2); q.ellipse(x + 3.6, t - 11, 3, 3.4, i ? 0x5b8fc4 : 0x8d97a0); }); if (lv >= 6) p.tintEllipse(x - 5, t - 15, 2.6, 4, 0x2a2f38, 0.55); };
  if (lv >= 7) desk(art, 164, 158, 24, wood, (p, t) => { K.lcd(p, 166, t - 3, 20, 13, true); }, { solid: true, h: 20, d: 14, tall: 22, baseline: 150 });
  desk(art, 119, 176, long, wood, (p, t) => {
    if (lv < 4) { p.part(INK, (q) => q.slab(141, t - 13, 26, 13, 1.6, 0x5c6b78)); for (let i = 0; i < 4; i++) p.ellipse(145.5 + i * 5.4, t - 8, 1.9, 1.9, 0xe6edf0, INK_SOFT); p.rect(144, t - 4, 20, 1.2, 0xfbcf5f); mic(p, 124, t - 1, 0); if (lv >= 2) mic(p, 133, t - 1, 1); return; }
    p.part(INK, (q) => q.poly([[134, t - 1], [162, t - 1], [159, t - 9], [137, t - 9]], 0x3f4a5c)); for (let i = 0; i < 7; i++) { p.rect(139 + i * 3, t - 7.6, 0.8, 5, 0x8d97a0); p.slab(138.2 + i * 3, t - 6.4 + (hash2(i, 3) * 3), 2.2, 1.6, 0.6, ([0xd43b34, 0xfbcf5f, 0x7fe08e] as Hex[])[i % 3] as Hex); }
    mic(p, 126, t - 1, 0); if (lv < 7) K.lcd(p, 160, t - 9, 17, 12); else { K.lcd(p, 160, t - 2, 21, 14, true); K.openBook(p, 124, t + 0.6); }
  }, { solid: lv >= 7, h: 21, d: 11, tall: 30 });
  sideChair(art, 105, 171, 1, lv >= 9 ? 'luoi' : lv >= 4 ? 'xoay' : 'go', lv >= 4 ? R.navy : wood);
  if (lv >= 9) { F.speaker(px, 24, FL + 44, 36); F.plant(px, 236, FL + 62, 0.85, lv === 10 ? R.gold : R.white, 5); } else if (lv >= 6) F.speaker(px, 24, FL + 44, 30);
  if (lv === 10) for (const x of [44, 212]) { px.tintPoly([[x - 6, 30], [x + 6, 30], [x + 13, 78], [x - 13, 78]], 0xffe0a0, 0.25); }
};

export const tamLy: Interior = (px, w, lv, art) => {
  const WARM: Ramp = [0xf2e6cd, 0xe8d9be, 0xd8c6a6, 0xb7a17f, 0x92805f];
  skin(px, w, lv, { dado: BUTTER, tile: R.floorTan, gloss: R.floorTan, wall: WARM, fresh: WARM, bare: WARM, top: { ramp: R.woodPale, kind: 'wood' }, slats: [[96, 168], [30, 44]] });
  if (lv >= 9) for (let i = 0; i < 6; i++) { px.slab(174 + (i % 3) * 17, 34 + Math.floor(i / 3) * 20, 16, 19, 3, ([0xcfe3d0, 0xb4d2bd, 0xe6d6b8] as Hex[])[(i * 2) % 3] as Hex, 0x9fb6a4, 0.5); }
  if (lv >= 2) K.frame(px, 110, 42, 42, 28, 'canh', lv >= 9 ? R.gold : R.woodPale, 2); else K.frame(px, 116, 46, 26, 22, 'hoa', R.wood, 1);
  if (lv >= 5) { K.sign(px, art, 62, 34, 52, 11, 'HÒM THƯ CHIA SẺ', 0xfffaf0, 0x3f7a62, 0x82bda2); px.part(INK, (p) => { p.slab(48, 50, 28, 20, 2.4, 0x82bda2); }); px.slab(53, 54, 18, 2.2, 1, 0x2f4a40); F.heart(px, 62, 63, 3.4, 0xfff3e4); }
  if (lv >= 7) { px.tintEllipse(130, 20, 60, 14, 0xffe2a0, 0.25); }
  // Tủ sách kỹ năng sống, tủ hồ sơ có khóa.
  if (lv >= 2) K.rack(px, 34, FOOT, 32, lv >= 3 ? 46 : 30, timber(lv), lv >= 3 ? 3 : 2, K.reading(11), lv >= 9); if (lv >= 9) K.rack(px, 188, FOOT, 38, 46, OAK, 3, K.reading(17), true);
  if (lv >= 5) { K.drawers(px, 160, FOOT, 22, 38, 3, R.woodPale); desk(art, 184, 140, 36, timber(lv), (p, t) => { K.lcd(p, 188, t - 1, 18, 12, lv >= 8); K.openBook(p, 207, t); }, { solid: true, h: 20, tall: 24, baseline: 137 }); }
  if (lv < 5) K.jug(px, 196, FOOT + 3);
  if (lv >= 4) { rug(px, 131, FL + 34, 191, 66, 0xf6ecd8, 0xe2cfa8); K.standLamp(px, lv >= 7 ? 82 : 88, FOOT + 6, 52); px.tintEllipse(lv >= 7 ? 82 : 88, 82, 20, 18, 0xffdf98, 0.22); }
  if (lv >= 5) for (const x of [153, 226]) { F.plant(px, x, x < 200 ? FOOT + 5 : FL + 52, x < 200 ? 0.5 : 0.8, R.white, 6); }
  // Góc xả căng thẳng: xếp hình, cờ, giấy vẽ.
  if (lv >= 7) { px.poly(roundCorners([[18, 168], [66, 168], [58, 193], [4, 193]], 5), 0xcfe6ea); for (const [x, y, c] of [[22, 184, 0xf08a64], [30, 184, 0x5b9fd0], [26, 177, 0xfbcf5f], [44, 188, 0x8fc97a]] as const) K.chip(px, x, y - 6, 7, 6.4, c, 1.2); px.slab(46, 172, 12, 7, 0.8, 0xfffdf6, INK_SOFT, 0.5); px.curve([[48, 177], [51, 174], [55, 177]], 0xf2759a, 0.8); }
  if (lv >= 7) { art.fixtures.push({ kind: 'mist', x: 176, y: 130, fixed: true }); }
  if (lv >= 8) { // Bình phong nan thưa.
    px.part(INK, (p) => { for (let i = 0; i < 3; i++) p.poly([[70 + i * 11, 70 + (i % 2) * 3], [80 + i * 11, 73 - (i % 2) * 3], [80 + i * 11, FOOT + 5 - (i % 2) * 2], [70 + i * 11, FOOT + 3 + (i % 2) * 2]], (x) => ((x - 70) % 3.6 < 1.6 ? OAK[1] : 0xf6ead2)); });
  }
  if (lv >= 9) { desk(art, 98, 135, 34, OAK, (p, t) => { K.tea(p, 108, t - 1, 0x9cc9c0, 1); p.part(INK_SOFT, (q) => q.ellipse(124, t - 3, 6, 2.6, 0xfffaf0)); for (const d of [-2.6, 1.4]) p.ellipse(124 + d, t - 4.4, 2, 1.6, 0xe0a050, INK_SOFT); }, { solid: true, h: 17, tall: 20, baseline: 132 }); K.purifier(px, 10, FL + 40); }
  air(px, w, lv, art, 214, [66, 194]);
  // Hai ghế ngồi đối diện quanh bàn tròn thấp.
  prop(art, 104, 138, 58, 50, 181, (p) => {
    const wood = timber(lv), low = lv >= 6; F.shadow(p, 131, 184, 23, 4); p.part(INK, (q) => { q.slab(128, 168, 7, 14, 1.6, wood[2] as Hex); q.ellipse(131.5, 183, 10, 2.6, wood[2] as Hex); }); p.part(INK, (q) => { q.ellipse(131.5, 167.6, 22, 6, wood[2] as Hex); q.ellipse(131.5, 165.6, 22, 6, wood[0] as Hex); }); if (lv === 10) p.ring(131.5, 165.6, 21, 5.4, 0.8, BRASS);
    K.chip(p, 115, 159, 11, 6, 0xbfe3f0, 1.4); p.poly([[118, 159], [120.6, 155], [123.4, 159]], 0xfffdf8, INK_SOFT); if (lv >= 4) { K.tea(p, 135, 166, 0x9cc9c0, 1); } if (lv >= 2) K.vase(p, low ? 146 : 145, 166, 0xf2759a); if (lv >= 7) p.part(INK_SOFT, (q) => { q.slab(127, 159, 6, 6, 2.6, 0xfffaf0); });
  });
  const kind = lv >= 3 ? 'dem' : 'go', ramp = lv >= 3 ? BUTTER : R.wood; for (const [x, d] of [[91, 1], [171, -1]] as const) if (lv < 6) sideChair(art, x, 177, d, kind, ramp); else prop(art, x - 22, 132, 48, 52, 177.4, (p) => { F.armchair(p, d === 1 ? x - 14 : x - 7, 179, d, lv === 10 ? [0xf0ddc0, 0xdcc3a0, 0xc0a47e, 0x967c5b, 0x6d5a42] : BUTTER); });
  // Cấp cuối: dây đèn ấm thả võng dưới trần cho căn phòng dịu hẳn.
  if (lv === 10) { px.curve([[30, 24], [94, 33], [160, 33], [w - 30, 24]], 0x8a6f4c, 1); for (let i = 0; i < 13; i++) { const u = (i + 0.5) / 13, x = 30 + u * (w - 60), y = 24 + 27 * u * (1 - u); px.tintEllipse(x, y + 4, 7, 6, 0xffe2a0, 0.3); px.ellipse(x, y + 4, 2.4, 2.8, i % 2 ? 0xffe9b0 : 0xffd27a, 0xb0813c); } }
};

export const truyenThong: Interior = (px, w, lv, art) => {
  skin(px, w, lv, { dado: R.wood, tile: R.floorTan, gloss: R.floorTan, bare: R.wallCream, fresh: R.wallCream, slats: [[30, 118], [268, 354]], wood: lv >= 8 ? [0xb98a66, 0x99694a, 0x7c5139, 0x5d3b2c, 0x43291f] : OAK });
  // Mảng nhung đỏ danh dự ở giữa, bảng vàng, phù điêu trống đồng.
  if (lv >= 4) { px.part(INK, (p) => p.slab(130, 32, 124, FOOT - 36, 2, (x) => ((x - 130) % 12 < 3 ? VELVET[0] as Hex : (x - 130) % 12 > 9 ? VELVET[2] as Hex : VELVET[1] as Hex))); px.slab(132, 34, 120, FOOT - 40, 1, null, lv >= 8 ? BRASS : (R.gold[1] as Hex), 1); }
  if (lv < 4) { K.frame(px, 166, 36, 52, 38, 'truong', R.woodDark, 1); if (lv >= 2) { K.frame(px, 136, 44, 22, 26, 'khen', R.gold, 1); K.frame(px, 226, 44, 22, 26, 'khen', R.gold, 2); } }
  else if (lv < 7) { px.part(INK, (p) => p.slab(152, 40, 80, 42, 2, R.gold[1])); px.slab(155, 43, 74, 36, 1, 0x8f1f28); F.star(px, 192, 49, 3.6, 0xfbcf4f); for (let r = 0; r < 3; r++) for (const d of [-1, 1]) { K.bar(px, d < 0 ? 160 : 196, 57 + r * 7, 28, 1.6, 0xfbd98a); K.bar(px, d < 0 ? 160 : 196, 60 + r * 7, 20, 1, 0xd9a85a); } }
  else { const top = lv === 10, y = top ? 57 : 60; if (lv >= 8) px.tintEllipse(192, y, 40, 31, 0xffd98a, 0.24); F.bronzeDrum(px, 192, y, top ? 20 : 25); K.sign(px, art, 192, top ? 79 : 90, 86, 11, 'TÔN SƯ TRỌNG ĐẠO', 0x8f1f28, 0xffe39a, BRASS); }
  // Chân dung thẳng hàng hai bên.
  const small = lv >= 5; if (lv >= 2) for (const [i, x] of [36, 58, 80, 102, 262, 284, 306, 328].entries()) { if (lv === 2 && i > 3) break; if (lv >= 9 && i >= 4) continue; if (lv >= 6) { px.part(INK_SOFT, (p) => p.slab(x + 5, small ? 31 : 34, 9, 3, 1.4, BRASS)); px.tintPoly([[x + 5, 34], [x + 14, 34], [x + 19, 58], [x, 58]], 0xffe9ae, 0.3); } K.frame(px, x, small ? 36 : 40, 18, small ? 21 : 26, i % 4 === 3 ? 'tap_the' : 'chan_dung', lv >= 8 ? R.gold : R.wood, i + 1); }
  if (lv === 1) K.frame(px, 128, 46, 26, 20, 'khen', R.wood, 1);
  if (lv >= 9) { px.part(INK, (p) => p.slab(264, 32, 50, 30, 2, BRASS)); px.slab(266, 34, 46, 26, 1, 0x34557c); K.bar(px, 274, 37, 30, 2.4, 0xffe39a); for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) { px.ellipse(271 + i * 9, 45 + r * 8.6, 2.6, 2.6, 0xe9b992, INK_SOFT); px.slab(268.6 + i * 9, 47.4 + r * 8.6, 5, 2.4, 1, i % 2 ? 0x5b9fd0 : 0xfffdf8); } }
  // Tủ kính hai bên, thêm và cao dần; cấp 8 trở đi âm tường có đèn hắt.
  const wood = pick<Ramp>(lv, [[1, R.woodDark], [2, R.wood], [4, R.woodPale], [8, OAK]]), h = lv === 10 ? 88 : lv >= 5 ? 62 : 50, glow = lv >= 8, rows = lv === 10 ? 5 : lv >= 5 ? 3 : 2;
  const relic = (p: Px, X: number, B: number, W: number, H: number, r: number): void => { if (r === 0) { F.bigDrum(p, X + 10, B, 8, 11); p.part(INK_SOFT, (q) => { q.poly([[X + 24, B - 4], [X + 40, B - 4], [X + 32, B - 12]], 0xf0dca4); }); p.part(INK_SOFT, (q) => q.ellipse(X + 32, B - 3, 5, 2.6, 0x7a4a34)); } else { p.part(INK_SOFT, (q) => { q.slab(X + 3, B - 10, 9, 10, 3.4, 0x7fa8c0); q.slab(X + 5, B - 12, 5, 3, 1, 0x7fa8c0); }); p.curve([[X + 4, B - 6], [X + 7, B - 4], [X + 11, B - 6]], 0x34557c, 0.8); K.pile(p, X + 17, B, 3, [0xd9b98a, 0xc9a070], 11); p.part(INK_SOFT, (q) => q.slab(X + 32, B - 9, 6, 9, 2, 0xc98a4a)); } void W; void H; };
  if (lv === 10) { for (const x of [34, 80]) K.vitrine(px, x, FOOT, 44, 64, OAK, 4, K.cups(0.6), true); } else K.vitrine(px, 36, FOOT, lv >= 5 ? 50 : 62, h, wood, rows, K.cups(lv >= 5 ? 0.62 : 0.68), glow);
  if (lv >= 3) { if (lv >= 9) { K.vitrine(px, 304, FOOT, 48, 58, OAK, 3, relic, true); } else K.vitrine(px, 296, FOOT, 54, lv >= 5 ? h : 46, wood, rows > 2 ? 3 : 2, relic, glow); }
  if (lv >= 5 && lv < 10) { banner(px, 100, 66, 20, 36, VELVET); F.star(px, 110, 80, 5, 0xfbcf4f); } if (lv >= 3 && lv < 7) { px.part(INK, (p) => { p.slab(262, FOOT - 2, 18, 5, 2, R.gold[2]); p.line(271, FOOT, 271, 78, R.gold[1], 1.6); }); px.part(INK, (p) => p.poly([[272, 79], [288, 84], [284, 104], [272, 101]], (x) => (x < 278 ? 0xe2553f : 0xd43b34))); F.star(px, 278.6, 91, 3.4, 0xfbcf4f); }
  if (lv >= 9) { // Màn hình cảm ứng tra cứu.
    px.part(INK, (p) => { p.slab(275, FOOT - 14, 8, 17, 1.6, 0x5c6b78); p.slab(268, FOOT + 2, 22, 3.4, 1.6, 0x3a4550); }); K.screen(px, 262, FOOT - 46, 34, 33, true, BRASS, 'anh');
  } else if (lv >= 5) desk(art, 252, 138, 32, wood, (p, t) => { p.part(INK_SOFT, (q) => { q.slab(256, t - 9, 11, 9, 1, 0x9ccbee); q.poly([[254, t - 9], [261.4, t - 15], [269, t - 9]], 0xd96b6b); q.ellipse(276, t - 6, 5, 5, 0x8fc97a); }); }, { solid: true, h: 17, tall: 20, baseline: 134 });
  air(px, w, lv, art, 256, [92, 292]); if (lv >= 6) K.track(px, [60, 150, 234, 324], 14, 22);
  if (lv >= 5) for (const x of [16, w - 14]) F.plant(px, x, FL + 40, 0.9, lv === 10 ? R.gold : R.white, 5);
  // Giữa phòng: bàn Sổ vàng, bệ kính, rồi sa bàn toàn trường. Khách đứng ở (192, 180) và (222, 182).
  if (lv < 7) desk(art, 160, 154, 64, wood, (p, t) => { if (lv >= 2) { cloth(p, 160, t, 64, 12, 0xc93a3f, 9); p.rect(161, t + 8, 62, 1.2, 0xfbcf4f); } p.part(INK, (q) => { q.poly([[174, t - 1], [210, t - 1], [207, t - 9], [177, t - 9]], 0xd9a53e); }); p.poly([[176, t - 2], [191.4, t - 1.4], [191.4, t - 8], [178, t - 8.4]], 0xfffbe8); p.poly([[192.6, t - 1.4], [208, t - 2], [206, t - 8.4], [192.6, t - 8]], 0xfffbe8); for (let i = 0; i < 3; i++) { p.rect(180, t - 7 + i * 1.8, 9, 0.6, 0xb8a27a); p.rect(195, t - 7 + i * 1.8, 9, 0.6, 0xb8a27a); } K.vase(p, 217, t - 1, 0xf2759a); }, { h: 21, d: 13, tall: 26 });
  else if (lv < 10) prop(art, 156, 96, 74, 64, 152, (p) => { F.block(p, 164, 154, 56, 16, 11, VELVET, 0); p.rect(165, 141, 54, 1.4, BRASS); p.part(INK, (q) => q.poly([[172, 134], [212, 134], [208, 122], [176, 122]], 0xd9a53e)); p.poly([[174, 133], [191.4, 134], [191.4, 124], [177, 123.4]], 0xfffbe8); p.poly([[192.6, 134], [210, 133], [207, 123.4], [192.6, 124]], 0xfffbe8); for (let i = 0; i < 4; i++) { p.rect(178, 125 + i * 2, 11, 0.6, 0xb8a27a); p.rect(195, 125 + i * 2, 11, 0.6, 0xb8a27a); } p.tintPoly([[164, 138], [220, 138], [220, 108], [164, 108]], 0xdff3f7, 0.3); p.slab(164, 107, 56, 31, 1.6, null, 0x7a96a4, 0.8); p.tintPoly([[170, 136], [180, 136], [194, 109], [184, 109]], 0xffffff, 0.4); });
  else prop(art, 128, 90, 130, 72, 156, (p) => {
    F.block(p, 136, 158, 112, 18, 16, OAK, 0); p.rect(137, 141, 110, 1.4, BRASS); p.poly([[140, 139], [244, 139], [240, 126], [144, 126]], 0x9fc67a); p.poly([[180, 139], [204, 139], [200, 126], [184, 126]], 0xe6c9a0);
    p.part(INK_SOFT, (q) => { q.slab(150, 106, 84, 21, 1, 0xf6e3b8); q.slab(148, 103, 88, 4, 1, 0xd96b4f); q.slab(186, 98, 12, 29, 1, 0xf0d9a0); q.poly([[184, 98], [192, 93], [200, 98]], 0xd96b4f); }); for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) { const X = 153 + i * 10 + (i > 3 ? 2 : 0); if (X > 182 && X < 199) continue; p.slab(X, 109 + r * 9, 5, 5, 0.6, 0x8fd0ea, 0x7a6a50, 0.4); } p.slab(189, 119, 6, 8, 0.6, 0x7a4a34); p.line(192, 93, 192, 91, 0x8d97a0, 0.8);
    for (const x of [146, 162, 222, 238]) p.part(INK_SOFT, (q) => { q.ellipse(x, 130, 4.4, 4, x % 4 ? 0x6fae56 : 0xf08a64); }); p.part(INK_SOFT, (q) => { q.slab(181, 133, 3, 5, 0.8, 0xd96b4f); q.slab(200, 133, 3, 5, 0.8, 0xd96b4f); });
    p.tintPoly([[136, 141], [248, 141], [248, 92], [136, 92]], 0xdff3f7, 0.2); p.slab(136, 91, 112, 50, 1.6, null, BRASS, 1); p.tintPoly([[146, 139], [158, 139], [178, 93], [166, 93]], 0xffffff, 0.35); p.tintPoly([[164, 139], [168, 139], [188, 93], [184, 93]], 0xffffff, 0.3);
  });
  if (lv >= 7) for (const [a, b] of [[60, 116], [266, 322]] as const) prop(art, a - 4, 142, b - a + 10, 36, 174, (p) => { p.part(INK, (q) => q.curve([[a + 1, 153], [(a + b) / 2 + 1, 161], [b + 1, 153]], VELVET[0] as Hex, 1.8)); for (const x of [a, b]) p.part(INK, (q) => { q.slab(x, 150, 2, 24, 1, R.gold[1]); q.ellipse(x + 1, 149, 2.4, 2.4, R.gold[0]); q.ellipse(x + 1, 174, 4.4, 1.6, R.gold[2]); }); });
};
