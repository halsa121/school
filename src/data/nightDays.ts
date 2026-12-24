import type { NightDays } from '../types';

export const NIGHT_DAYS: Record<NightDays, { name: string; days: readonly number[] }> = {
  t246: { name: 'Thứ 2, 4, 6', days: [0, 2, 4] }, t35: { name: 'Thứ 3, 5', days: [1, 3] }, t7: { name: 'Thứ 7', days: [5] },
};
