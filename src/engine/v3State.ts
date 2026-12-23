import type { SchoolState } from '../types';

/** Những phần chỉ có từ Bản 3. Trường mới và bản lưu cũ đều bắt đầu từ đây. */
export type V3State = Pick<SchoolState, 'workers' | 'workerMarket' | 'retirees' | 'posts' | 'combos' | 'classSplit' | 'rankings' | 'lastCutoff' | 'yearbooks'>;
export const freshV3 = (): V3State => ({
  workers: [],
  workerMarket: { month: '', candidates: [] },
  retirees: [],
  posts: {},
  combos: {},
  classSplit: 'deu',
  rankings: [],
  lastCutoff: null,
  yearbooks: [],
});
