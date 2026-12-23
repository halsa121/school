import type { ISODate, LastingId, SchoolState } from '../types';

type Holder = { date: ISODate; lasting?: SchoolState['lasting'] };
/** Quyết định của Hiệu trưởng còn hiệu lực hay không: cấm bóng, đóng Căn tin, có máy phát điện... */
export const lasts = (state: Holder, id: LastingId): boolean => (state.lasting?.[id] ?? '').slice(0, 10) >= state.date;
/** Phần ghi thêm sau ngày, ví dụ giờ về sớm hay lớp đang học ngoài sân. */
export const lastingNote = (state: Holder, id: LastingId): string[] => (lasts(state, id) ? (state.lasting?.[id] ?? '').split('|').slice(1) : []);
export const setLasting = (state: SchoolState, id: LastingId, until: ISODate, ...note: (string | number)[]): SchoolState => ({ ...state, lasting: { ...state.lasting, [id]: [until, ...note].join('|') } });
