import { INK, R } from './ramps';
import { Px } from './px';
import { soften } from './soften';
import { trophy } from './furniture';
import { MID_X, paintCharacter } from './character';
import type { Appearance } from '../types';

const TEACHER: Appearance = { gender: 'nam', hairStyle: 'nam_hoc_sinh', fringe: 'mai_nam_bang', hairColor: 'den', skin: 'vang', outfit: 'gv_so_mi', outfitColor: 'blue', accessories: ['ca_vat'] };
const GIRL: Appearance = { gender: 'nu', hairStyle: 'nu_dai_thang', fringe: 'mai_bay', hairColor: 'nau_sang', skin: 'sang', outfit: 'ao_dai_trang', outfitColor: 'blue', accessories: [] };
const BOY: Appearance = { gender: 'nam', hairStyle: 'nam_ngoi_7_3', fringe: 'mai_nam_cheo', hairColor: 'den', skin: 'vang', outfit: 'so_mi_quan_tay', outfitColor: 'blue', accessories: [] };

export type IconName =
  | 'tu_cup' | 'ngay_nghi' | 'xay_dung' | 'nhan_su' | 'hoc_sinh' | 'tuyen_sinh' | 'hoc_ba' | 'lop_hoc' | 'thoi_khoa_bieu' | 'nang_cap' | 'tai_chinh' | 'goc_tam_su' | 'lich' | 'cuu_hs' | 'quan_ly' | 'cai_dat' | 'ky_tuc'
  | 'sao' | 'tien' | 'lop' | 'thi' | 'tin' | 'le' | 'gv' | 'vui' | 'truyen_mieng' | 'nang' | 'may' | 'mua' | 'giong' | 'lanh' | 'suong' | 'cau_vong';
export const ICON_NAMES: readonly IconName[] = [
  'tu_cup', 'ngay_nghi', 'xay_dung', 'nhan_su', 'hoc_sinh', 'tuyen_sinh', 'hoc_ba', 'lop_hoc', 'thoi_khoa_bieu', 'nang_cap', 'tai_chinh', 'goc_tam_su', 'lich', 'cuu_hs', 'quan_ly', 'cai_dat', 'ky_tuc',
  'sao', 'tien', 'lop', 'thi', 'tin', 'le', 'gv', 'vui', 'truyen_mieng', 'nang', 'may', 'mua', 'giong', 'lanh', 'suong', 'cau_vong',
];

/** Biểu tượng 36×32 vẽ pixel, dùng chung cho HUD và thanh công cụ. */
export function paintIcon(name: IconName): Px {
  const px = new Px(36, 32);
  /** Bán thân nhân vật thật của game, chân dung nằm gọn trong 32px chiều cao. */
  const bust = (look: Appearance, x: number) => {
    const body = paintCharacter(look, look.outfit, 'vui', 'idle', 0);
    px.at(0, 0, () => px.blit(body, x - MID_X, -16));
  };
  const cloud = (dy: number, light: number, dark: number) => px.part(INK, (p) => {
    const fill = (_: number, y: number) => (y > 17 + dy ? dark : light);
    p.ellipse(11, 17 + dy, 7, 6, fill); p.ellipse(18, 12 + dy, 8, 8, fill); p.ellipse(26, 17 + dy, 7, 6, fill); p.rect(8, 18 + dy, 21, 6, fill);
  });
  switch (name) {
    case 'tuyen_sinh':
      px.part(INK, (p) => { p.poly([[6, 3], [23, 3], [28, 8], [28, 29], [6, 29]], 0xfbfaf4); p.poly([[23, 3], [28, 8], [23, 8]], 0xd9d2c0); });
      px.ellipse(13, 11, 3, 3, 0xf0c8a0); px.rect(9, 15, 9, 4, R.blue[2]); for (let i = 0; i < 2; i++) px.rect(9, 22 + i * 3, 13, 1, 0x7a8794);
      px.part(INK, (p) => p.ellipse(27, 23, 6, 6, R.leaf[1])); px.rect(26, 20, 3, 7, 0xffffff); px.rect(24, 22, 7, 3, 0xffffff);
      break;
    case 'hoc_ba':
      px.part(INK, (p) => { p.rect(7, 3, 22, 26, (x) => (x < 11 ? R.red[3] : R.red[1])); p.rect(28, 5, 2, 23, 0xf5ecd8); });
      px.box(14, 7, 12, 9, 0xf7e7c0, R.gold[4]); px.rect(16, 9, 8, 1, R.red[3]); px.rect(17, 12, 6, 1, R.red[3]); px.ellipse(20, 22, 3, 3, R.gold[1], R.gold[4]);
      break;
    case 'lop_hoc':
      px.box(4, 3, 28, 12, R.board[1], INK); px.rect(8, 7, 9, 1, 0xe8f0ea); px.rect(8, 10, 14, 1, 0xe8f0ea);
      for (const x of [3, 20]) { px.part(INK, (p) => { p.rect(x, 20, 13, 4, R.wood[1]); p.rect(x + 1, 24, 2, 6, R.wood[3]); p.rect(x + 10, 24, 2, 6, R.wood[3]); }); }
      break;
    case 'thoi_khoa_bieu':
      px.box(4, 4, 28, 25, 0xfbfaf4, INK); px.rect(5, 5, 26, 5, R.board[1]);
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) px.rect(7 + i * 6, 12 + j * 4, 5, 3, [R.blue[1], R.gold[1], R.leaf[1], R.pinkCloth[1], 0xe9dfca][(i * 3 + j * 2) % 5] as number);
      break;
    case 'quan_ly':
      px.part(INK, (p) => { p.poly([[4, 12], [18, 3], [32, 12]], R.red[1]); p.rect(6, 12, 24, 17, R.wallCream[1]); });
      for (const x of [9, 24]) px.box(x, 16, 5, 5, R.blue[1], INK); px.box(15, 18, 7, 11, R.wood[2], INK); px.ellipse(18, 8, 2, 2, R.gold[0]);
      break;
    case 'truyen_mieng':
      px.part(INK, (p) => { p.poly([[4, 13], [11, 13], [24, 5], [24, 25], [11, 18], [4, 18]], (x) => (x < 11 ? R.navy[1] : R.red[1])); p.rect(8, 18, 5, 9, R.navy[2]); });
      px.path([[28, 11], [30, 15], [28, 19]], R.gold[2], 2); px.path([[32, 8], [34, 15], [32, 22]], R.gold[2], 1);
      break;
    case 'nang':
      px.part(R.gold[4], (p) => { p.ellipse(18, 16, 8, 8, (x, y) => (x + y < 31 ? R.gold[0] : R.gold[1])); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; p.line(18 + Math.cos(a) * 11, 16 + Math.sin(a) * 11, 18 + Math.cos(a) * 14, 16 + Math.sin(a) * 14, R.gold[1], 2); } });
      break;
    case 'may': px.ellipse(25, 9, 6, 6, R.gold[1], R.gold[4]); cloud(2, 0xffffff, 0xd5e2ee); break;
    case 'mua': cloud(-2, 0xe4ecf4, 0xaebfd1); for (const [x, y] of [[9, 24], [15, 26], [21, 24], [27, 26]] as const) px.line(x, y, x - 2, y + 4, R.blue[1], 2); break;
    case 'suong': cloud(-5, 0xffffff, 0xd6e2e8); for (const [x, y, w] of [[5, 21, 20], [10, 25, 22], [4, 29, 18]] as const) { px.rect(x, y, w, 2, 0xf4fafc); px.rect(x, y + 2, w, 1, 0x8fa6b2); } break;
    case 'cau_vong': [0xe0594a, 0xf6b04a, 0xf6e06a, 0x6fb36a, 0x5f9ed0, 0x9a80c4].forEach((c, i) => { const r = 15 - i * 1.7; px.path(Array.from({ length: 17 }, (_, k) => [18 + Math.cos(Math.PI + (k / 16) * Math.PI) * r, 23 + Math.sin(Math.PI + (k / 16) * Math.PI) * r] as [number, number]), c, 2); }); px.part(INK, (p) => { for (const x of [6, 30]) { p.ellipse(x - 2, 25, 4, 3, 0xffffff); p.ellipse(x + 1, 24, 4, 4, 0xe6eef4); } }); break;
    case 'giong': cloud(-2, 0xb8c4d2, 0x8393a7); px.part(INK, (p) => p.poly([[18, 17], [24, 17], [20, 22], [24, 22], [14, 31], [17, 24], [13, 24]], R.gold[0])); break;
    case 'lanh':
      for (const [x0, y0, x1, y1] of [[18, 3, 18, 29], [7, 9, 29, 23], [29, 9, 7, 23]] as const) px.line(x0, y0, x1, y1, 0x9fd3f2, 3);
      for (const [x0, y0, x1, y1] of [[18, 3, 18, 29], [7, 9, 29, 23], [29, 9, 7, 23]] as const) px.line(x0, y0, x1, y1, 0xf3fbff, 1);
      px.ellipse(18, 16, 3, 3, 0xf3fbff, 0x6fb0db);
      break;
    case 'xay_dung':
      px.part(INK, (p) => { p.line(9, 27, 22, 12, R.wood[2], 5); p.line(8, 27, 21, 12, R.wood[0], 2); });
      px.part(INK, (p) => { p.poly([[12, 6], [20, 3], [31, 13], [26, 18], [21, 13], [15, 12]], (x, y) => (x + y < 28 ? R.metal[0] : R.metal[2])); });
      break;
    case 'nhan_su': case 'gv':
      bust(name === 'gv' ? { ...TEACHER, gender: 'nu', hairStyle: 'nu_bui_cao_roi', fringe: 'ngoi_lech', hairColor: 'nau_sang', outfit: 'gv_ao_dai', outfitColor: 'purple', accessories: [] } : TEACHER, 18);
      return px;
    case 'hoc_sinh':
      bust(BOY, 26);
      bust(GIRL, 11);
      return px;
    case 'nang_cap':
      for (const [x, h] of [[4, 8], [12, 13], [20, 19]] as const) px.box(x, 30 - h, 7, h, R.leaf[1], INK);
      px.part(INK, (p) => { p.path([[3, 17], [12, 9], [17, 12], [27, 4]], R.leaf[2], 3); p.poly([[21, 2], [32, 1], [30, 11]], R.leaf[1]); });
      break;
    case 'tai_chinh': case 'tien':
      for (const [x, n] of [[5, 3], [19, 5]] as const) for (let i = 0; i < n; i++) px.ellipse(x + 6, 27 - i * 5, 7, 3, i === n - 1 ? R.gold[0] : R.gold[1], R.gold[4]);
      break;
    case 'goc_tam_su':
      px.part(INK, (p) => { p.rect(3, 4, 25, 16, 0xffffff); p.poly([[8, 19], [16, 19], [8, 26]], 0xffffff); }); px.part(INK, (p) => p.rect(15, 13, 18, 12, R.pinkCloth[0]));
      for (const x of [8, 14, 20]) px.rect(x, 9, 3, 3, R.blue[2]); px.rect(20, 17, 3, 3, 0xe63946); px.rect(25, 17, 3, 3, 0xe63946); px.rect(21, 19, 6, 3, 0xe63946);
      break;
    case 'ngay_nghi':
    case 'lich':
      px.box(5, 5, 26, 24, 0xfbfaf4, INK); px.rect(6, 6, 24, 7, R.red[1]); for (const x of [11, 24]) px.box(x, 2, 3, 6, R.metal[1], INK);
      for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) px.rect(8 + i * 4, 16 + j * 4, 2, 2, i === 2 && j === 1 ? 0xdc4a3a : 0x7a8794);
      break;
    case 'cuu_hs':
      px.part(INK, (p) => { p.poly([[18, 4], [34, 12], [18, 20], [2, 12]], R.navy[2]); p.rect(9, 16, 18, 8, R.navy[3]); }); px.path([[18, 12], [30, 14], [30, 24]], R.gold[1], 2); px.rect(28, 23, 4, 5, R.gold[1]);
      break;
    case 'ky_tuc':
      for (const x of [4, 30]) px.box(x, 4, 3, 25, R.steelBlue[2], INK);
      for (const [y, c] of [[14, R.blue], [26, R.red]] as const) { px.box(6, y - 5, 25, 4, 0xffffff, INK); px.box(14, y - 6, 17, 5, c[1], INK); px.box(6, y - 1, 25, 3, R.steelBlue[1], INK); px.box(7, y - 8, 7, 4, 0xffffff, INK); }
      break;
    case 'cai_dat':
      px.part(INK, (p) => { for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; p.rect(18 + Math.cos(a) * 11 - 2, 16 + Math.sin(a) * 11 - 2, 5, 5, R.metal[1]); } p.ellipse(18, 16, 9, 9, R.metal[1]); }); px.ellipse(18, 16, 4, 4, R.navy[3], INK);
      break;
    case 'sao': {
      const star = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 6 : 14; return [18 + Math.cos(a) * r, 17 + Math.sin(a) * r] as const; });
      px.part(R.gold[4], (p) => p.poly(star, (_, y) => (y < 13 ? R.gold[0] : R.gold[1])));
      break;
    }
    case 'vui':
      px.ellipse(18, 16, 12, 12, R.gold[1], INK); px.rect(13, 12, 3, 4, INK); px.rect(21, 12, 3, 4, INK); px.path([[12, 19], [15, 23], [21, 23], [24, 19]], INK, 2);
      break;
    case 'lop': px.box(3, 6, 30, 19, R.board[1], INK); px.path([[8, 12], [14, 12]], 0xe8f0ea); px.path([[8, 16], [19, 16]], 0xe8f0ea); px.rect(20, 25, 7, 2, 0xffffff); break;
    case 'thi': px.box(8, 3, 20, 26, 0xfbfaf4, INK); for (let i = 0; i < 4; i++) px.rect(11, 8 + i * 5, 12, 1, 0x7a8794); px.path([[18, 18], [21, 22], [27, 11]], 0xdc4a3a, 2); break;
    case 'tin': px.box(4, 6, 28, 20, 0xfbfaf4, INK); px.path([[5, 7], [18, 18], [31, 7]], INK); break;
    case 'tu_cup': case 'le': trophy(px, 17, 29, 1.5); break;
  }
  return soften(px, { warmth: 0.04, line: 0.72 });
}
