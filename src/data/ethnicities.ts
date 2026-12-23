import { KINH_SURNAMES, MINORITY_SURNAMES, type SurnamePool } from './namesVN';

export interface Ethnicity {
  id: string;
  label: string;
  /** Dân số, nghìn người; chỉ dùng để tính tần suất gặp. */
  people: number;
  surnames: readonly string[];
  /** Những tỉnh có đông đồng bào sinh sống. */
  provinces: readonly string[];
  /** Quy ước riêng khi đặt tên. */
  custom?: 'co_ho' | 'ba_na';
}

const NORTHEAST = ['Lạng Sơn', 'Cao Bằng', 'Thái Nguyên', 'Tuyên Quang', 'Quảng Ninh', 'Bắc Ninh'];
const NORTHWEST = ['Lai Châu', 'Điện Biên', 'Sơn La', 'Lào Cai'];
const HIGHLANDS = ['Gia Lai', 'Đắk Lắk', 'Lâm Đồng'];
const KON_TUM = ['Quảng Ngãi', 'Gia Lai'];
const KHMER_LANDS = ['Vĩnh Long', 'Cần Thơ', 'An Giang', 'Cà Mau', 'Tây Ninh'];

const of = (id: string, label: string, people: number, pool: SurnamePool, provinces: readonly string[], custom?: Ethnicity['custom']): Ethnicity => ({
  id, label, people, surnames: MINORITY_SURNAMES[pool], provinces, ...(custom ? { custom } : {}),
});

export const KINH: Ethnicity = { id: 'kinh', label: 'Kinh', people: 82_086, surnames: KINH_SURNAMES, provinces: [] };
export const MINORITIES: readonly Ethnicity[] = [
  of('hoa', 'Hoa', 750, 'hoa', ['TP. Hồ Chí Minh', 'Đồng Nai', 'Cần Thơ', 'Cà Mau', 'An Giang']),
  of('ngai', 'Ngái', 2, 'ngai', ['Thái Nguyên', 'Bắc Ninh', 'Quảng Ninh']),
  of('san_diu', 'Sán Dìu', 183, 'san_diu', ['Thái Nguyên', 'Phú Thọ', 'Bắc Ninh', 'Quảng Ninh', 'Tuyên Quang']),
  of('tay', 'Tày', 1846, 'tay_nung', NORTHEAST),
  of('nung', 'Nùng', 1083, 'tay_nung', NORTHEAST),
  of('thai', 'Thái', 1821, 'thai', [...NORTHWEST, 'Nghệ An', 'Thanh Hóa']),
  of('lao', 'Lào', 18, 'thai', ['Điện Biên', 'Sơn La', 'Lai Châu']),
  of('lu', 'Lự', 7, 'thai', ['Lai Châu']),
  of('muong', 'Mường', 1452, 'muong', ['Phú Thọ', 'Thanh Hóa', 'Sơn La', 'Ninh Bình']),
  of('san_chay', 'Sán Chay', 202, 'san_chay', ['Tuyên Quang', 'Thái Nguyên', 'Bắc Ninh', 'Quảng Ninh']),
  of('mong', 'Mông', 1393, 'mong', [...NORTHWEST, 'Tuyên Quang', 'Cao Bằng', 'Nghệ An']),
  of('dao', 'Dao', 892, 'dao', ['Tuyên Quang', 'Lào Cai', 'Cao Bằng', 'Thái Nguyên', 'Quảng Ninh']),
  of('kho_mu', 'Khơ Mú', 91, 'kho_mu', ['Nghệ An', 'Điện Biên', 'Sơn La', 'Lai Châu']),
  of('ha_nhi', 'Hà Nhì', 26, 'ha_nhi', ['Lai Châu', 'Lào Cai', 'Điện Biên']),
  of('la_hu', 'La Hủ', 12, 'ha_nhi', ['Lai Châu']),
  of('si_la', 'Si La', 1, 'ha_nhi', ['Lai Châu', 'Điện Biên']),
  of('cong', 'Cống', 3, 'ha_nhi', ['Lai Châu', 'Điện Biên']),
  of('lo_lo', 'Lô Lô', 5, 'lo_lo', ['Tuyên Quang', 'Cao Bằng', 'Lai Châu']),
  of('la_chi', 'La Chí', 15, 'lo_lo', ['Tuyên Quang', 'Lào Cai']),
  of('pa_then', 'Pà Thẻn', 8, 'lo_lo', ['Tuyên Quang']),
  of('bo_y', 'Bố Y', 3, 'lo_lo', ['Lào Cai', 'Tuyên Quang']),
  of('co_lao', 'Cờ Lao', 4, 'lo_lo', ['Tuyên Quang']),
  of('pu_peo', 'Pu Péo', 1, 'lo_lo', ['Tuyên Quang']),
  of('giay', 'Giáy', 68, 'lo_lo', ['Lào Cai', 'Tuyên Quang', 'Lai Châu']),
  of('khang', 'Kháng', 16, 'khang', ['Sơn La', 'Điện Biên', 'Lai Châu']),
  of('xinh_mun', 'Xinh Mun', 30, 'khang', ['Sơn La', 'Điện Biên']),
  of('la_ha', 'La Ha', 10, 'khang', ['Sơn La', 'Lai Châu']),
  of('khmer', 'Khmer', 1320, 'khmer', KHMER_LANDS),
  of('cham', 'Chăm', 179, 'cham', ['Khánh Hòa', 'Lâm Đồng', 'An Giang', 'Đắk Lắk', 'Tây Ninh']),
  of('raglai', 'Raglai', 147, 'cham', ['Khánh Hòa', 'Lâm Đồng']),
  of('tho', 'Thổ', 91, 'tho', ['Nghệ An', 'Thanh Hóa']),
  of('chut', 'Chứt', 8, 'tho', ['Quảng Trị', 'Hà Tĩnh']),
  of('cho_ro', 'Chơ Ro', 30, 'tho', ['Đồng Nai', 'TP. Hồ Chí Minh']),
  of('e_de', 'Ê Đê', 399, 'e_de', ['Đắk Lắk', 'Gia Lai', 'Khánh Hòa']),
  of('gia_rai', 'Gia Rai', 514, 'gia_rai', ['Gia Lai', 'Đắk Lắk']),
  of('co_ho', 'Cơ Ho', 201, 'co_ho', ['Lâm Đồng'], 'co_ho'),
  of('ma', 'Mạ', 50, 'co_ho', ['Lâm Đồng', 'Đồng Nai'], 'co_ho'),
  of('mnong', "M'Nông", 127, 'mnong', ['Lâm Đồng', 'Đắk Lắk']),
  of('xtieng', 'Xtiêng', 101, 'mnong', ['Đồng Nai', 'Tây Ninh']),
  of('co_tu', 'Cơ Tu', 74, 'co_tu', ['Đà Nẵng', 'Huế']),
  of('ba_na', 'Ba Na', 287, 'ba_na', KON_TUM, 'ba_na'),
  of('xo_dang', 'Xơ Đăng', 212, 'ba_na', KON_TUM, 'ba_na'),
  of('gie_trieng', 'Giẻ Triêng', 63, 'ba_na', ['Quảng Ngãi', 'Đà Nẵng'], 'ba_na'),
  of('hre', 'Hrê', 149, 'ba_na', KON_TUM, 'ba_na'),
  of('co', 'Co', 40, 'ba_na', ['Quảng Ngãi', 'Đà Nẵng'], 'ba_na'),
  of('chu_ru', 'Chu Ru', 23, 'chu_ru', ['Lâm Đồng']),
  of('bru', 'Bru – Vân Kiều', 95, 'bru', ['Quảng Trị', ...HIGHLANDS.slice(1, 2)]),
  of('ta_oi', 'Tà Ôi', 52, 'bru', ['Huế', 'Quảng Trị']),
];
export const ETHNICITIES: readonly Ethnicity[] = [KINH, ...MINORITIES];

const byId = new Map(ETHNICITIES.map((e) => [e.id, e]));
/** Hồ sơ từ bản lưu cũ chưa ghi dân tộc đều mang họ người Kinh. */
export const ethnicityLabel = (id: string | undefined): string => byId.get(id ?? 'kinh')?.label ?? 'Kinh';
