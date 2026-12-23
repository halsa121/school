/** Huy hiệu trường. Cách vẽ từng mẫu nằm ở `src/art/logo.ts`. */
export const SCHOOL_LOGOS = {
  mat_troi: { label: 'Mặt trời và trang sách' },
  ngon_duoc: { label: 'Ngọn đuốc' },
  ngoi_but: { label: 'Ngòi bút' },
  hoa_sen: { label: 'Hoa sen' },
  hoa_phuong: { label: 'Hoa phượng' },
  bo_cau: { label: 'Chim bồ câu' },
  mu_tot_nghiep: { label: 'Mũ tốt nghiệp' },
  sao_lua: { label: 'Ngôi sao và bông lúa' },
  trong_dong: { label: 'Trống đồng' },
  khue_van_cac: { label: 'Khuê Văn Các' },
  mam_cay: { label: 'Mầm cây' },
  nguyen_tu: { label: 'Nguyên tử' },
} as const;
export type LogoId = keyof typeof SCHOOL_LOGOS;
export const LOGO_IDS = Object.keys(SCHOOL_LOGOS) as LogoId[];
export const DEFAULT_LOGO: LogoId = 'mat_troi';
export const isLogo = (id: unknown): id is LogoId => typeof id === 'string' && Object.hasOwn(SCHOOL_LOGOS, id);
