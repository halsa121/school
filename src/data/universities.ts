import type { Region } from '../types';

/** Các trường đại học top mà học sinh từng miền hay nhắm tới. */
export const TOP_UNIVERSITIES: Readonly<Record<Region, readonly string[]>> = {
  bac: ['Đại học Bách khoa Hà Nội', 'Đại học Quốc gia Hà Nội', 'Đại học Y Hà Nội', 'Trường Đại học Ngoại thương', 'Đại học Kinh tế Quốc dân'],
  trung: ['Đại học Đà Nẵng', 'Đại học Huế', 'Đại học Bách khoa Hà Nội', 'Đại học Quốc gia TP. Hồ Chí Minh'],
  nam: ['Đại học Quốc gia TP. Hồ Chí Minh', 'Đại học Y Dược TP. Hồ Chí Minh', 'Đại học Kinh tế TP. Hồ Chí Minh', 'Trường Đại học Bách khoa TP. Hồ Chí Minh'],
};
