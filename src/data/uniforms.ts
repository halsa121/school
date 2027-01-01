import type { BoyBottom, GirlBottom, MainTop, SportBottom, SportTop, UniformColor, UniformConfig, WinterTop } from '../types';

/** Màu vải đồng phục được chọn. */
export const UNIFORM_COLORS: Record<UniformColor, { label: string; hex: string }> = {
  xanh_than: { label: 'Xanh than', hex: '#34456a' },
  den: { label: 'Đen', hex: '#35353b' },
  xam_ghi: { label: 'Xám ghi', hex: '#7f8696' },
  xanh_bien: { label: 'Xanh biển', hex: '#3d74bd' },
  xanh_ngoc: { label: 'Xanh ngọc', hex: '#3fa39b' },
  xanh_la: { label: 'Xanh lá', hex: '#4c8a5c' },
  do_do: { label: 'Đỏ đô', hex: '#8f3445' },
  do_co: { label: 'Đỏ cờ', hex: '#c8463f' },
  cam: { label: 'Cam', hex: '#dc8338' },
  vang: { label: 'Vàng', hex: '#e3b04b' },
  hong: { label: 'Hồng', hex: '#d98098' },
  tim: { label: 'Tím', hex: '#7c5f9e' },
  nau: { label: 'Nâu', hex: '#8a6346' },
  trang: { label: 'Trắng', hex: '#eff1f4' },
  xanh_nhat: { label: 'Xanh nhạt', hex: '#a9cdee' },
  kem: { label: 'Kem', hex: '#f0e4cc' },
};
export const uniformHex = (color: UniformColor): number => parseInt(UNIFORM_COLORS[color].hex.slice(1), 16);


/** Từng món để chọn riêng. `trim`: tên phần màu thứ hai, bỏ trống nếu kiểu đó chỉ có một màu. */
export const MAIN_TOPS: Record<MainTop, { label: string; trim?: string; color: UniformColor }> = {
  so_mi: { label: 'Sơ mi', color: 'trang' },
  vien_co: { label: 'Sơ mi viền cổ, cà vạt', trim: 'Viền, cà vạt, nơ', color: 'trang' },
  thuy_thu: { label: 'Áo thủy thủ', trim: 'Cổ áo', color: 'trang' },
  polo: { label: 'Áo phông cổ bẻ', trim: 'Cổ áo', color: 'trang' },
  gile: { label: 'Sơ mi, áo gi lê', trim: 'Viền áo', color: 'xanh_than' },
  ke_soc: { label: 'Sơ mi kẻ sọc', trim: 'Màu sọc', color: 'trang' },
  co_tau: { label: 'Sơ mi cổ tàu', trim: 'Viền cổ, cúc', color: 'trang' },
  phoi_caro: { label: 'Sơ mi phối ca rô', trim: 'Màu ca rô', color: 'trang' },
  phoi_vai: { label: 'Sơ mi phối vai màu', trim: 'Màu vai, viền', color: 'trang' },
  vet_coc: { label: 'Sơ mi, áo vét cộc tay', trim: 'Viền ve áo', color: 'xanh_than' },
};
export const SPORT_TOPS: Record<SportTop, { label: string }> = {
  polo: { label: 'Áo phông cổ bẻ' },
  co_tron: { label: 'Áo cổ tròn, tay màu' },
  phoi_vai: { label: 'Áo cổ tròn, vai trắng' },
  khoa_keo: { label: 'Áo cổ đứng, khóa kéo' },
  vat_cheo: { label: 'Áo cổ tròn, vạt chéo' },
};
export const WINTER_TOPS: Record<WinterTop, { label: string }> = {
  ao_gio: { label: 'Áo khoác gió' },
  gile_len: { label: 'Áo gi lê len' },
  vest_mong: { label: 'Áo vét mỏng' },
  ao_phao: { label: 'Áo phao chần bông' },
  ao_len: { label: 'Áo len cổ cao' },
  phi_cong: { label: 'Áo khoác phi công' },
  len_khoac: { label: 'Áo len khoác cài cúc' },
  mang_to: { label: 'Áo măng tô' },
};
export const BOY_BOTTOMS: Record<BoyBottom, { label: string }> = { quan_tay: { label: 'Quần tây' }, quan_suong: { label: 'Quần ống suông' }, quan_ke: { label: 'Quần kẻ ô' }, quan_lung: { label: 'Quần lửng' } };
export const GIRL_BOTTOMS: Record<GirlBottom, { label: string }> = { vay_xep_ly: { label: 'Váy xếp ly' }, vay_caro: { label: 'Váy kẻ ô' }, vay_vien: { label: 'Váy xếp ly viền gấu' }, vay_yem: { label: 'Váy yếm' }, vay_dai: { label: 'Váy dài' }, quan_tay: { label: 'Quần tây' }, quan_suong: { label: 'Quần ống suông' }, quan_ke: { label: 'Quần kẻ ô' } };
/** Mùa đông không ai mặc quần lửng. */
export const WINTER_BOY_BOTTOMS: Record<Exclude<BoyBottom, 'quan_lung'>, { label: string }> = { quan_tay: BOY_BOTTOMS.quan_tay, quan_suong: BOY_BOTTOMS.quan_suong, quan_ke: BOY_BOTTOMS.quan_ke };
export const SPORT_BOTTOMS: Record<SportBottom, { label: string }> = { quan_soc: { label: 'Quần dài kẻ sọc' }, quan_tron: { label: 'Quần dài trơn' }, quan_lung: { label: 'Quần lửng' } };

export const TOP_COLORS: readonly UniformColor[] = ['trang', 'kem', 'xanh_nhat', 'hong', 'vang', 'xanh_than', 'xam_ghi', 'xanh_bien', 'xanh_la', 'do_do', 'den'];
export const BOTTOM_COLORS: readonly UniformColor[] = ['xanh_than', 'xam_ghi', 'den', 'xanh_bien', 'nau', 'do_do', 'xanh_la', 'kem', 'trang'];
export const AO_DAI_COLORS: readonly UniformColor[] = ['trang', 'hong', 'tim', 'xanh_nhat', 'xanh_ngoc', 'vang', 'kem', 'xanh_bien', 'do_do'];
export const TIE_COLORS: readonly UniformColor[] = ['do_co', 'xanh_than', 'do_do', 'xanh_bien', 'xanh_la', 'vang', 'tim', 'den', 'trang'];
export const SPORT_COLORS: readonly UniformColor[] = ['xanh_bien', 'do_co', 'xanh_la', 'xanh_ngoc', 'cam', 'vang', 'tim', 'hong', 'xanh_than', 'trang'];
export const WINTER_COLORS: readonly UniformColor[] = ['xanh_than', 'xanh_bien', 'do_do', 'do_co', 'xanh_la', 'xam_ghi', 'den', 'nau', 'tim', 'trang', 'kem', 'vang'];

/** Bộ mặc định gọn đẹp, cũng là bộ gán cho bản lưu cũ. */
export const DEFAULT_UNIFORMS: UniformConfig = {
  main: { top: 'so_mi', color: 'trang', tie: 'do_co', boy: 'quan_tay', girl: 'vay_xep_ly', bottom: 'xanh_than', badge: 'xanh_bien', aoDaiMonday: true, aoDai: 'trang' },
  sport: { top: 'polo', color: 'xanh_bien', boy: 'quan_soc', girl: 'quan_soc', bottom: 'xanh_than' },
  winter: { top: 'ao_gio', color: 'xanh_than', second: 'trang', boy: 'quan_tay', girl: 'quan_tay', bottom: 'xanh_than' },
};

const has = (table: object, key: unknown): boolean => typeof key === 'string' && Object.hasOwn(table, key);
/** Chỉ giữ lựa chọn hợp lệ; phần sai quay về mặc định. Bản lưu cũ chỉ có một mục `style` cho cả bộ. */
export function cleanUniforms(raw: unknown): UniformConfig {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<Record<keyof UniformConfig, Record<string, unknown>>>;
  const D = DEFAULT_UNIFORMS;
  const color = (value: unknown, fallback: UniformColor) => (has(UNIFORM_COLORS, value) ? (value as UniformColor) : fallback);
  const pick = <K extends string>(table: Record<K, unknown>, value: unknown, fallback: K): K => (has(table, value) ? (value as K) : fallback);
  const main = r.main ?? {}, sport = r.sport ?? {}, winter = r.winter ?? {};
  const bottom = color(main.bottom, D.main.bottom), winterTop = pick(WINTER_TOPS, winter.top ?? winter.style, D.winter.top);
  return {
    main: {
      top: pick(MAIN_TOPS, main.top ?? main.style, D.main.top), color: color(main.color, D.main.color), tie: color(main.tie, D.main.tie),
      boy: pick(BOY_BOTTOMS, main.boy, D.main.boy), girl: pick(GIRL_BOTTOMS, main.girl, D.main.girl), bottom, badge: color(main.badge, D.main.badge),
      aoDaiMonday: typeof main.aoDaiMonday === 'boolean' ? main.aoDaiMonday : D.main.aoDaiMonday, aoDai: color(main.aoDai, D.main.aoDai),
    },
    sport: { top: pick(SPORT_TOPS, sport.top ?? sport.style, D.sport.top), color: color(sport.color, D.sport.color), boy: pick(SPORT_BOTTOMS, sport.boy, D.sport.boy), girl: pick(SPORT_BOTTOMS, sport.girl, D.sport.girl), bottom: color(sport.bottom, D.sport.bottom) },
    winter: {
      top: winterTop, color: color(winter.color, D.winter.color), second: color(winter.second, D.winter.second),
      boy: pick<BoyBottom>(WINTER_BOY_BOTTOMS as Record<BoyBottom, unknown>, winter.boy, D.winter.boy), girl: pick(GIRL_BOTTOMS, winter.girl, winter.style && winterTop !== 'ao_gio' ? 'vay_xep_ly' : D.winter.girl), bottom: color(winter.bottom, bottom),
    },
  };
}
