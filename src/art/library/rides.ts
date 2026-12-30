import { mixHex, type Hex, type Px, type Pt } from '../px';
import type { Appearance } from '../../types';
import { CAST, COLORS, INK, INK_SOFT, R, Stage, clip, down, dyeRamp, object, shadow, still, wheel, type LibraryItem } from './kit';
import { paintBus } from '../vehicles';

const W = 78, H = 58, C = 38, B = 53;
interface Bike { id: string; label: string; color: Hex; r?: number; frame: 'thap' | 'cheo' | 'ngang' | 'dien' | 'gap'; bar?: 'cong' | 'thang' | 'cup'; basket?: boolean; rack?: boolean; thick?: boolean; mud?: boolean }
/** Xe đạp nhìn ngang; mỗi loại khác nhau ở khung, cỡ bánh, ghi đông và đồ gắn kèm. */
export function drawBike(p: Px, { color, r = 11, frame, bar = 'cong', basket, rack, thick, mud }: Bike, x = C, base = B): void {
  const span = r + 7, y = base - r, line = mixHex(color, 0x3b2331, 0.55), lit = mixHex(color, 0xffffff, 0.3);
  shadow(p, x, base, span + r - 2, 3, 0.2);
  for (const s of [-1, 1]) {
    p.ellipse(x + s * span, y, r, r, (i, j) => (((i - x - s * span) ** 2 + (j - y) ** 2) > (r - (thick ? 3.4 : 1.8)) ** 2 ? 0x46434e : null), 0x36333c);
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI + 0.2; p.line(x + s * span - Math.cos(a) * (r - 2), y - Math.sin(a) * (r - 2), x + s * span + Math.cos(a) * (r - 2), y + Math.sin(a) * (r - 2), 0xcfd6db); }
    p.ellipse(x + s * span, y, 1.6, 1.6, 0x6b7078);
    if (mud) { const arc: Pt[] = Array.from({ length: 8 }, (_, i) => { const a = Math.PI * (1.05 + i * 0.11); return [x + s * span + Math.cos(a) * (r + 1.5), y + Math.sin(a) * (r + 1.5)]; }); p.path(arc, line, 1); }
  }
  const crank: Pt = [x - 1, y + 1], seat: Pt = [x - 6, y - r - 3], head: Pt = [x + span - 6, y - r - 4], rear: Pt = [x - span, y], front: Pt = [x + span, y];
  const tube = (pts: Pt[], w = 2) => { p.path(pts, line, w + 1); p.path(pts, color, w); p.path(pts, lit, 1); };
  tube([rear, crank, seat, rear]); tube([front, head]);
  if (frame === 'thap') tube([crank, [x + 6, y - 5], [head[0], head[1] + 4]], 2); else if (frame === 'cheo') { tube([crank, [head[0] - 1, head[1] + 4]], 3); tube([[seat[0] + 1, seat[1] + 6], head], 2); } else if (frame === 'ngang') { tube([crank, [head[0] - 1, head[1] + 3]]); tube([[seat[0], seat[1] + 1], head]); }
  else if (frame === 'dien') { tube([crank, [x + 6, y - 6], [head[0], head[1] + 5]], 3); p.box(x - 6, y - 12, 7, 11, 0x3a3f4a, INK); p.rect(x - 4, y - 10, 3, 2, 0x55d06a); } else { tube([[x - 6, y - 3], [x + 5, y - 5], [head[0], head[1] + 6]], 3); p.rect(x, y - 7, 3, 5, 0x5a5f68); }
  p.line(seat[0], seat[1], seat[0] - 1, seat[1] - 4, 0x8e959e, 2);
  p.part(INK, (q) => q.poly([[seat[0] - 6, seat[1] - 6], [seat[0] + 5, seat[1] - 6], [seat[0] + 6, seat[1] - 4], [seat[0] - 5, seat[1] - 3]], frame === 'thap' ? 0x8a5a3a : 0x3a3a42));
  p.line(head[0], head[1], head[0] - 1, head[1] - 5, 0x8e959e, 2);
  p.path(bar === 'cong' ? [[head[0] - 7, head[1] - 5], [head[0] - 2, head[1] - 7], [head[0] + 2, head[1] - 5]] : bar === 'cup' ? [[head[0] - 1, head[1] - 5], [head[0] + 4, head[1] - 5], [head[0] + 5, head[1] - 1], [head[0] + 2, head[1] + 1]] : [[head[0] - 4, head[1] - 6], [head[0] + 3, head[1] - 5]], 0x6b7078, 2);
  if (bar !== 'cup') p.rect(head[0] - (bar === 'cong' ? 9 : 6), head[1] - 6, 4, 2, 0x4a3a34);
  if (rack) { p.rect(x - span - 4, seat[1] + 1, 15, 2, 0x8e959e); p.line(x - span, seat[1] + 3, x - span, y, 0x8e959e); }
  if (basket) { p.poly([[head[0] + 3, head[1] - 3], [head[0] + 15, head[1] - 3], [head[0] + 13, head[1] + 6], [head[0] + 5, head[1] + 6]], (i, j) => ((i + j) % 2 ? 0xe0c193 : 0xb8925f), 0x8a6a48); }
  p.ellipse(crank[0], crank[1], 3, 3, 0xaebbc1, 0x6b7078); p.line(crank[0] - 3, crank[1] + 4, crank[0] + 3, crank[1] - 4, 0x6b7078); p.rect(crank[0] - 5, crank[1] + 4, 4, 1, 0x3a3a42); p.rect(crank[0] + 2, crank[1] - 5, 4, 1, 0x3a3a42);
}
interface Scooter { color: Hex; kind: 'tron' | 'goc' | 'gon' | 'dai' | 'cub' | 'so' | 'dien_nho'; electric?: boolean }
/** Xe máy, xe máy điện nhìn ngang, quay mặt sang phải. */
export function drawScooter(p: Px, { color, kind, electric }: Scooter, x = C, base = B): void {
  const ramp = dyeRamp(color), body = (y0: number, h: number) => down(ramp, y0, h), small = kind === 'dien_nho' || kind === 'gon', r = kind === 'cub' || kind === 'so' ? 10 : small ? 7 : 8, span = kind === 'dai' ? 24 : small ? 19 : 22;
  shadow(p, x, base, span + 9, 3, 0.22);
  wheel(p, x - span, base, r, kind === 'cub' || kind === 'so'); wheel(p, x + span, base, r, kind === 'cub' || kind === 'so');
  const f = x + span, k = x - span, y = base - r;
  if (kind === 'cub' || kind === 'so') {
    p.part(INK, (q) => {
      q.poly([[k - 6, y - 12], [k + 14, y - 15], [x + 1, y - 7], [x - 4, y], [k + 4, y - 3]], body(y - 15, 14));
      q.poly([[x - 6, y - 8], [x + 8, y - 4], [f - 8, y - 20], [f - 3, y - 20], [f - 8, y], [x + 2, y + 4], [x - 6, y + 1]], kind === 'cub' ? (i, j) => (i > x + 6 ? 0xf6f1e4 : body(y - 10, 14)(i, j)) : body(y - 18, 20));
      q.poly([[f - 7, y - 21], [f - 1, y - 21], [f + 3, y - 1], [f - 1, y]], ramp[1] as Hex); q.poly([[f - 8, y - 9], [f + 8, y - 10], [f + 9, y - 7], [f - 9, y - 6]], ramp[0] as Hex);
      q.poly([[k - 4, y - 18], [x - 2, y - 17], [x, y - 14], [k - 4, y - 14]], 0x4a3a3a);
    });
    p.ellipse(x - 1, y + 3, 5, 4, R.metal[2], INK); p.line(x - 2, y + 6, k + 2, y + 6, 0x9aa7b0, 2); p.ellipse(f - 2, y - 22, 3, 3, 0xfff0b8, 0x8e959e);
    p.path([[f - 6, y - 21], [f - 10, y - 25], [f - 14, y - 24]], 0x6b7078, 2);
  } else {
    const nose = kind === 'goc' ? 3 : 0, high = small ? 26 : 30;
    p.part(INK, (q) => {
      q.poly(kind === 'goc' ? [[k - 8, y - 14], [k + 4, y - 17], [x + 1, y - 15], [x + 3, y + 1], [x - 7, y + 2], [k + 5, y - 5], [k - 5, y - 8]] : [[k - 7, y - 13], [k - 3, y - 17], [x, y - 17], [x + 3, y - 4], [x + 1, y + 2], [k + 9, y + 1], [k + 5, y - 6], [k - 4, y - 7]], body(y - 17, 17));
      q.rect(x, y - 1, span - 6, 4, ramp[3] as Hex);
      q.poly([[f - 9, y + 3], [f - 11 - nose, y - high + 10], [f - 6, y - high + 8], [f + 1 + nose, y - 9], [f - 2, y - 1]], body(y - high + 8, high - 10));
      q.poly([[f - 9, y - 7], [f + 4, y - 10], [f + 9, y - 5], [f + 7, y - 3], [f - 7, y - 3]], ramp[1] as Hex);
      q.poly([[k - 6, y - 21], [x - 1, y - 21], [x + 2, y - 17], [k - 6, y - 17]], electric ? 0x5a4a52 : 0x4a3a3a);
    });
    if (kind === 'tron') { p.ellipse(k + 5, y - 7, 6, 5, ramp[0] as Hex, ramp[3]); p.ellipse(f - 5, y - high + 6, 3.6, 3.6, 0xfff0b8, 0xc3cad4); p.rect(f - 12, y - high + 14, 1, 16, 0xf4f1ea); }
    else p.poly([[f - 7, y - high + 9], [f - 2, y - high + 12], [f - 3, y - high + 16], [f - 7, y - high + 14]], 0xfff0b8, 0xc9a873);
    if (kind === 'goc') { p.path([[k - 4, y - 11], [x - 2, y - 9], [x + 1, y - 2]], 0xf4f1ea, 1); p.line(f - 8, y - 14, f - 2, y - 6, ramp[4] as Hex); }
    if (kind === 'dai') p.path([[k - 6, y - 21], [k - 11, y - 23], [k - 11, y - 28]], 0x9aa7b0, 2);
    p.path([[f - 8, y - high + 9], [f - 10, y - high + 3], [f - 15, y - high + 3]], 0x6b7078, 2); p.rect(f - 17, y - high + 2, 4, 2, 0x3a3a42);
    p.path([[f - 9, y - high + 3], [f - 7, y - high - 3]], 0x8e959e); p.ellipse(f - 6, y - high - 4, 2.4, 2, 0xb9d3dd, 0x6b7078);
  }
  p.part(INK, (q) => q.rect(k - (kind === 'cub' || kind === 'so' ? 8 : kind === 'goc' ? 10 : 9), y - 12, 3, 3, 0xe0594a));
  if (electric) { const [bx, by] = [k + 8, y - 13]; p.poly([[bx + 3, by], [bx, by + 4], [bx + 2, by + 4], [bx + 1, by + 8], [bx + 5, by + 3], [bx + 3, by + 3]], 0xf9d94a, 0xb0883a); }
}
const bike = (b: Bike) => still(b.id, b.label, () => object(W, H, (p) => drawBike(p, b)));
const moto = (id: string, label: string, s: Scooter) => still(id, label, () => object(W, H, (p) => drawScooter(p, s)));
type Rider = readonly [Appearance, number, number];
/** Người ngồi trên xe: vẽ người trước hay sau tùy thứ tự truyền vào. */
const riding = (id: string, label: string, w: number, vehicle: (p: Px, f: number) => void, riders: readonly Rider[], costumes: readonly string[], pose: 'ride' | 'bike' = 'ride') => clip(id, label, 4, 6, (f) => {
  const s = new Stage(w, 88).prop((p) => vehicle(p, f));
  riders.forEach(([who, x, y], i) => s.who(x, y - (pose === 'ride' && f % 2 ? 0.5 : 0), who, costumes[i] as 'dp_chinh_khoa', pose, pose === 'bike' ? f * 2 : f % 2, false, { noShadow: true }));
  return s.px;
});

export const RIDES: readonly LibraryItem[] = [
  bike({ id: 'dap_mini', label: 'Xe đạp mini giỏ trước', color: 0xe0685c, r: 9, frame: 'thap', basket: true, rack: true, mud: true }),
  bike({ id: 'dap_leo_nui', label: 'Xe đạp leo núi', color: 0x3f8f5f, r: 12, frame: 'cheo', bar: 'thang', thick: true }),
  bike({ id: 'dap_pho', label: 'Xe đạp đường phố thanh mảnh', color: 0x5f93c4, r: 12, frame: 'ngang', bar: 'thang', rack: true }),
  bike({ id: 'dap_khong_lip', label: 'Xe đạp một tốc độ', color: 0xf2b63c, r: 12, frame: 'ngang', bar: 'cup' }),
  bike({ id: 'dap_gap', label: 'Xe đạp gấp nhỏ', color: 0x58a7a0, r: 7, frame: 'gap', bar: 'thang', rack: true }),
  bike({ id: 'dap_co_dien', label: 'Xe đạp dáng cổ màu nhạt', color: 0xf0b9c8, r: 11, frame: 'thap', basket: true, mud: true }),
  bike({ id: 'dap_tro_luc', label: 'Xe đạp trợ lực điện', color: 0x7a8fa8, r: 10, frame: 'dien', bar: 'thang', basket: true, rack: true }),
  moto('dien_san_de_chan', 'Xe đạp điện sàn để chân', { color: 0xf1ede4, kind: 'dien_nho', electric: true }),
  moto('dien_co_dien', 'Xe máy điện dáng cổ', { color: 0x8fd0c2, kind: 'tron', electric: true }),
  moto('dien_the_thao', 'Xe máy điện dáng góc cạnh', { color: 0xe0594a, kind: 'goc', electric: true }),
  moto('dien_toi_gian', 'Xe máy điện tối giản', { color: 0x6b7683, kind: 'gon', electric: true }),
  moto('dien_hai_cho', 'Xe điện hai chỗ', { color: 0x6f9ed6, kind: 'dai', electric: true }),
  moto('cub_50', 'Xe cúp 50 phân khối', { color: 0x4f8f86, kind: 'cub' }),
  moto('xe_so_50', 'Xe số 50 phân khối', { color: 0xc0392f, kind: 'so' }),
  moto('ga_co_50', 'Xe ga cổ 50 phân khối', { color: 0xf0d9a8, kind: 'tron' }),
  moto('ga_gon_50', 'Xe ga gọn 50 phân khối', { color: 0x5a6fae, kind: 'gon' }),
  clip('di_bo', 'Đi bộ tới trường', 8, 9, (f) => new Stage(84, 80).who(24, 74, CAST.mai, 'dp_chinh_khoa', 'walk', f).who(56, 75, { ...CAST.cuong, accessories: ['kinh', 'cap_sach'] }, 'dp_chinh_khoa', 'walk', (f + 3) % 8).px),
  clip('xe_buyt', 'Xe buýt thành phố', 4, 8, (f) => paintBus(f)),
  riding('me_dua_xe_may', 'Bố mẹ chở bằng xe máy', 90, (p) => drawScooter(p, { color: 0x5a6fae, kind: 'dai' }, 44, 84), [[CAST.hoa, 30, 72], [CAST.me, 46, 72]], ['dp_chinh_khoa', 'co_so_mi_trang']),
  still('oto_gia_dinh', 'Bố mẹ đưa bằng ô tô', () => object(124, 62, (p) => {
    shadow(p, 62, 57, 56, 4, 0.24);
    const r = dyeRamp(0xb9c6d2);
    p.part(INK, (q) => { q.poly([[6, 44], [8, 32], [28, 28], [42, 12], [84, 12], [100, 28], [114, 32], [118, 44], [116, 50], [8, 50]], down(r, 12, 38)); });
    for (const q of [[[34, 28], [45, 15], [60, 15], [60, 28]], [[64, 28], [64, 15], [82, 15], [93, 28]]] as Pt[][]) p.poly(q, (x, y) => ((x + y) % 21 < 5 ? 0xf0f8fb : 0x9cc6d5), INK);
    p.line(62, 14, 62, 48, r[4] as Hex); p.rect(52, 32, 6, 1, r[4] as Hex); p.rect(83, 32, 6, 1, r[4] as Hex); p.ellipse(113, 36, 3, 3, 0xfff0b8, INK_SOFT); p.rect(7, 35, 3, 6, 0xe0594a); p.rect(8, 47, 108, 2, 0x6b7683);
    wheel(p, 30, 57, 9, false); wheel(p, 94, 57, 9, false);
  })),
  riding('xe_om_cong_nghe', 'Xe ôm công nghệ', 90, (p) => { drawScooter(p, { color: 0x4a4e58, kind: 'so' }, 44, 84); }, [[CAST.lan, 29, 71], [CAST.dung, 46, 71]], ['dp_chinh_khoa', 'th_ao_gio']),
  riding('cho_ban', 'Chở bạn bằng xe đạp', 90, (p) => drawBike(p, { id: '', label: '', color: 0x58a7a0, r: 11, frame: 'thap', rack: true, mud: true }, 44, 84), [[CAST.thu, 27, 77], [CAST.an, 40, 82]], ['dp_chinh_khoa', 'dp_chinh_khoa'], 'bike'),
];

const small = (id: string, label: string, w: number, h: number, draw: (p: Px) => void) => still(id, label, () => object(w, h, draw));
const helmet = (p: Px, x: number, y: number, c: Hex, open: boolean) => { const r = dyeRamp(c); p.part(INK, (q) => { q.ellipse(x, y, 10, 9, (i, j) => (j > y + (open && i < x + 4 ? 6 : 1) ? null : down(r, y - 9, 16)(i, j))); if (!open) q.rect(x + 6, y - 1, 8, 2, r[3] as Hex); }); if (open) { p.poly([[x + 1, y - 5], [x + 10, y - 3], [x + 11, y + 5], [x + 4, y + 5]], (i, j) => ((i + j) % 9 < 3 ? 0xf0f8fb : 0x9cc6d5), INK_SOFT); } p.rect(x - 6, y - 5, 6, 1, 0xffffff); p.path([[x - 6, y + 4], [x - 2, y + 9], [x + 3, y + 7]], 0x3a3a42); };
export const SHED_DETAILS: readonly LibraryItem[] = [
  small('mu_nua_dau', 'Mũ bảo hiểm nửa đầu', 60, 26, (p) => { helmet(p, 13, 12, 0xe0685c, false); helmet(p, 42, 12, 0xf2cf6a, false); }),
  small('mu_ba_phan_tu', 'Mũ bảo hiểm ba phần tư có kính', 30, 28, (p) => helmet(p, 14, 13, 0x5f93c4, true)),
  small('ao_mua_phu_xe', 'Áo mưa phủ xe', W, H, (p) => { drawScooter(p, { color: 0x5a6fae, kind: 'dai' }); p.part(INK, (q) => q.poly([[12, 44], [16, 26], [30, 20], [48, 20], [56, 12], [64, 14], [68, 40], [60, 46], [50, 40], [40, 47], [28, 42], [20, 48]], (x, y) => ((x * 2 + y) % 17 < 3 ? 0xb9e0f2 : (x - y + 90) % 23 < 4 ? 0x5f9fc4 : 0x86c2e0))); }),
  small('gio_dung_cap', 'Giỏ xe đựng ba lô', 44, 40, (p) => { p.part(INK, (q) => { q.ellipse(21, 14, 11, 9, down(dyeRamp(0x4f76a6), 5, 24)); q.rect(11, 14, 21, 14, down(dyeRamp(0x4f76a6), 5, 24)); }); p.poly([[5, 19], [38, 19], [34, 37], [9, 37]], (x, y) => (x % 4 === 0 || y % 4 === 0 ? 0xaebbc1 : null), 0x6b7078); p.rect(4, 18, 36, 2, 0xc3cad4); }),
  small('ve_xe', 'Vé gửi xe giấy', 34, 24, (p) => { p.poly([[4, 6], [28, 3], [30, 17], [6, 21]], 0xfbe7a8, 0xb08a3a); p.line(20, 5, 22, 18, 0xb08a3a); p.rect(8, 9, 10, 1, 0xc0392f); for (let i = 0; i < 3; i++) p.rect(8 + i * 4, 12, 3, 4, 0x5a4638); p.rect(24, 8, 2, 7, 0xc0392f); }),
  small('khoa_day', 'Khóa dây cuộn', 34, 30, (p) => { for (let i = 0; i < 4; i++) p.ellipse(16, 11 + i * 2.6, 10, 6, (x, y) => (((x - 16) / 10) ** 2 + ((y - 11 - i * 2.6) / 6) ** 2 > 0.6 ? 0x3f6fb0 : null), 0x24405f); p.box(22, 18, 9, 7, 0x3a3a42, INK); p.rect(24, 20, 5, 2, 0xe9c46a); }),
  still('ao_chong_nang_khau_trang', 'Học sinh mặc áo chống nắng, đeo khẩu trang', () => new Stage(48, 78).who(22, 73, { ...CAST.lan, accessories: ['ao_chong_nang'] }, 'dp_chinh_khoa', 'idle', 0, false, { worn: ['khau_trang'] }).px),
  small('mu_treo_guong', 'Mũ treo gương xe', W, H + 4, (p) => { drawScooter(p, { color: COLORS[5] as Hex, kind: 'gon' }, C - 4, B + 4); helmet(p, 48, 21, 0xe58fb0, false); }),
];
