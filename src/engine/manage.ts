import { GAME_CONFIG } from '../config/gameConfig';
import { cleanUniforms } from '../data/uniforms';
import type { SchoolState, UniformConfig } from '../types';
import type { ActionResult } from './actions';
import { hasFeature } from './progression';

const isSummer = (date: string): boolean => date.slice(5, 7) >= '06' && date.slice(5, 7) <= '08';

/** Đồng phục chỉ đổi vào dịp hè; trường mở từ bản lưu cũ được chọn lại một lần bất cứ lúc nào. */
export const uniformProblem = (state: Pick<SchoolState, 'date' | 'uniformsUnset'>): string | null =>
  isSummer(state.date) || state.uniformsUnset ? null : 'Đang trong năm học, đồng phục chỉ đổi được vào dịp nghỉ hè (tháng 6 đến tháng 8).';

export function changeUniforms(state: SchoolState, uniforms: UniformConfig): ActionResult {
  const problem = uniformProblem(state);
  if (problem) return { state, ok: false, message: problem };
  const next: SchoolState = { ...state, uniforms: cleanUniforms(uniforms) };
  delete next.uniformsUnset;
  return { state: next, ok: true, message: 'Cả trường đổi sang đồng phục mới.' };
}

/** Đổi tên trường mở khi đạt mốc Trường Liên cấp. */
export const renameProblem = (state: Pick<SchoolState, 'level'>): string | null => (hasFeature(state, 'doi_ten') ? null : 'Đổi tên trường mở ở Cấp 18, khi trường trở thành Trường Liên cấp.');

export function renameSchool(state: SchoolState, raw: string): ActionResult {
  const problem = renameProblem(state), name = raw.trim().slice(0, GAME_CONFIG.maxSchoolNameLength);
  if (problem) return { state, ok: false, message: problem };
  if (!name) return { state, ok: false, message: 'Tên trường không được để trống.' };
  if (name === state.name) return { state, ok: false, message: 'Tên mới giống hệt tên cũ.' };
  return { state: { ...state, name }, ok: true, message: `Từ hôm nay trường mang tên ${name}.` };
}
