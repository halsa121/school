import { GAME_CONFIG } from '../config/gameConfig';
import type { ClassId, SchoolState } from '../types';
import { clamp } from '../utils/format';
import { inChuyen } from './elite';

/** Áp lực theo học Lớp Chuyên: phần nhẹ để giờ học và bài kiểm tra dùng. */
const C = GAME_CONFIG.summit.chuyen, P = C.strain;
export const strainOf = (state: Pick<SchoolState, 'summit'>, id: string): number => state.summit.chuyen.strain[id] ?? 0;
/** 0 khi còn theo được, 1 khi kiệt sức. */
export const over = (value: number): number => clamp((value - P.from) / (100 - P.from), 0, 1);
/** Phần trăm sức học hụt đi và điểm bài kiểm tra mất vì quá tải. */
export const strainDrag = (state: Pick<SchoolState, 'summit'>, id: string): number => over(strainOf(state, id)) * (100 - P.from) * P.drag;
export const strainMark = (state: Pick<SchoolState, 'summit'>, id: string): number => over(strainOf(state, id)) * (100 - P.from) * P.mark;
/** Học nhanh hơn ở môn của lớp mũi nhọn, nhanh hơn nữa ở môn Chuyên. */
export const streamLesson = (state: Pick<SchoolState, 'streams'>, classId: ClassId): number => (inChuyen(state, classId) ? C.lesson : GAME_CONFIG.elite.lesson);
