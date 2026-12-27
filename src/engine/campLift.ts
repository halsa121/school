import { GAME_CONFIG } from '../config/gameConfig';
import { academicStartYear } from '../data/calendarVN';
import type { SchoolState } from '../types';

const C = GAME_CONFIG.summit.partner.camp;
/** Nền tảng từ Trại hè vừa rồi cho mùa Olympic và Khoa học Kỹ thuật năm học này. */
export const campLift = (state: Pick<SchoolState, 'summit' | 'date'>, kind: 'exam' | 'fair'): number => (state.summit.camp > 0 && state.summit.camp === academicStartYear(state.date) ? C[kind] : 0);
