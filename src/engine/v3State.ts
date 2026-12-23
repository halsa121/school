import { DEFAULT_POLICIES } from '../data/policies';
import type { SchoolState } from '../types';

/** Những phần chỉ có từ Bản 3. Trường mới và bản lưu cũ đều bắt đầu từ đây. */
export type V3State = Pick<SchoolState, 'workers' | 'workerMarket' | 'retirees' | 'posts' | 'combos' | 'classSplit' | 'rankings' | 'lastCutoff' | 'yearbooks' | 'policies' | 'policyDates' | 'classBooks' | 'bookSigned' | 'labour' | 'matches' | 'accreditation' | 'trips' | 'nightClasses' | 'gateModes' | 'gateJam' | 'examPlan' | 'lasting' | 'duty' | 'sights'>;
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
  policies: { ...DEFAULT_POLICIES },
  policyDates: {},
  classBooks: {},
  bookSigned: [],
  labour: { turns: {}, next: null, sessions: 0 },
  matches: [],
  accreditation: { status: 'chua', on: null },
  trips: [],
  nightClasses: [],
  gateModes: {},
  gateJam: null,
  examPlan: null,
  lasting: {},
  duty: {},
  sights: [],
});
