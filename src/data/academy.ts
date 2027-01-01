import type { AcademyFocus, AcademyTrack, AcademyWing, FamilyKind, MentorField } from '../types';

/** Dữ liệu chữ của Học viện Tinh Hoa. */
export const ACADEMY_NAME = 'Học viện Tinh Hoa';
export const ACADEMY_TRACKS: readonly { id: AcademyTrack; name: string; note: string; likes: readonly string[] }[] = [
  { id: 'anh', name: 'Tú tài Anh', note: 'Học sâu ba, bốn môn. Hợp với Anh, Úc, Singapore.', likes: ['Anh', 'Úc', 'Singapore'] },
  { id: 'my', name: 'Dự bị đại học Hoa Kỳ', note: 'Học rộng, nặng hoạt động. Hợp với Hoa Kỳ, Canada, Hàn Quốc.', likes: ['Hoa Kỳ', 'Canada', 'Hàn Quốc'] },
  { id: 'quoc_te', name: 'Tú tài Quốc tế', note: 'Đều các môn, có luận văn. Hợp với châu Âu, Nhật Bản.', likes: ['Pháp', 'Đức', 'Phần Lan', 'Nhật Bản'] },
];
export const ACADEMY_WINGS: readonly { id: AcademyWing; name: string; note: string }[] = [
  { id: 'lop', name: 'Phòng học', note: 'Học thuật' },
  { id: 'ngon_ngu', name: 'Phòng Ngôn ngữ', note: 'Ngoại ngữ' },
  { id: 'thu_vien', name: 'Thư viện hai tầng', note: 'Học thuật, Ngoại ngữ' },
  { id: 'tu_van', name: 'Phòng Tư vấn Du học', note: 'Hồ sơ du học' },
  { id: 'hoa_nhac', name: 'Phòng Hòa nhạc', note: 'Hồ sơ, tinh thần' },
  { id: 'phong_tiec', name: 'Phòng tiệc, sảnh chung', note: 'Phụ huynh, tinh thần' },
  { id: 'ho_boi', name: 'Hồ bơi trong nhà', note: 'Hồ sơ, tinh thần' },
  { id: 'san_vuon', name: 'Vườn và lối xe', note: 'Phụ huynh, tinh thần' },
];
export const ACADEMY_FOCUS: readonly { id: AcademyFocus; name: string; start: number }[] = [{ id: 'ngoai_ngu', name: 'Ngoại ngữ', start: 3 }, { id: 'hoc_thuat', name: 'Học thuật', start: 3 }, { id: 'ho_so', name: 'Hồ sơ du học', start: 2 }, { id: 'nep_song', name: 'Nếp sống', start: 2 }];
export const MENTOR_FIELDS: readonly { id: MentorField; name: string; note: string }[] = [{ id: 'ngon_ngu', name: 'Trưởng ban Ngôn ngữ', note: 'Ngoại ngữ' }, { id: 'hoc_thuat', name: 'Trưởng ban Học thuật', note: 'Học thuật' }, { id: 'ho_so', name: 'Trưởng ban Tư vấn Du học', note: 'Hồ sơ du học' }];
/** Gia cảnh các em; `calm` cộng vào hạnh kiểm lúc vào trường, `mark` cộng vào đầu vào. */
export const FAMILIES_ELITE: Readonly<Record<FamilyKind, { name: string; calm: number; mark: number; weight: number }>> = {
  lanh_dao: { name: 'Con lãnh đạo', calm: -6, mark: 0, weight: 5 },
  tap_doan: { name: 'Con chủ tập đoàn', calm: -4, mark: 0, weight: 5 },
  ngan_hang: { name: 'Con nhà ngân hàng', calm: 2, mark: 4, weight: 3 },
  dia_oc: { name: 'Con nhà địa ốc', calm: -8, mark: -5, weight: 4 },
  nghe_si: { name: 'Con nghệ sĩ nổi tiếng', calm: -3, mark: -3, weight: 2 },
  ngoai_giao: { name: 'Con nhà ngoại giao', calm: 8, mark: 7, weight: 2 },
  dong_ho: { name: 'Cháu đích tôn dòng họ lớn', calm: 5, mark: 1, weight: 2 },
  nha_vuon: { name: 'Con chủ nông trại nghìn héc-ta', calm: 6, mark: -2, weight: 2 },
};
/** Nữ thì không gọi là đích tôn. */
export const familyName = (kind: FamilyKind, sex: 'nam' | 'nu'): string => (kind === 'dong_ho' && sex === 'nu' ? 'Cháu gái dòng họ lớn' : FAMILIES_ELITE[kind].name);
export const DREAM_LANDS: readonly string[] = ['Anh', 'Anh', 'Hoa Kỳ', 'Hoa Kỳ', 'Hoa Kỳ', 'Úc', 'Úc', 'Canada', 'Singapore', 'Pháp', 'Đức', 'Phần Lan', 'Nhật Bản', 'Hàn Quốc'];
export const MENTOR_NAMES: Readonly<Record<'nam' | 'nu', readonly string[]>> = {
  nam: ['Oliver Bennett', 'Henry Ashworth', 'Lucas Moreau', 'Felix Brandt', 'Daniel Whitfield', 'Thomas Lindqvist', 'Julien Carpentier', 'Edward Langford', 'Simon Hartmann', 'Nathan Caldwell', 'Patrick Donnelly', 'Erik Halvorsen'],
  nu: ['Charlotte Hughes', 'Eleanor Whitby', 'Camille Laurent', 'Hannah Vogel', 'Grace Ellison', 'Ingrid Solberg', 'Sophie Delacroix', 'Margaret Thornton', 'Clara Weiss', 'Abigail Prescott', 'Fiona Gallagher', 'Astrid Nyberg'],
};
export const MENTOR_LANDS: readonly string[] = ['Anh', 'Anh', 'Hoa Kỳ', 'Canada', 'Úc', 'Pháp', 'Đức', 'Ai Len', 'Thụy Điển'];
export const ACADEMY_FEES = { vua: 'Vừa', cao: 'Cao', rat_cao: 'Rất cao' } as const;
