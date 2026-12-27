import { GAME_CONFIG } from '../config/gameConfig';
import { UNIFORM_COLORS, cleanUniforms } from '../data/uniforms';
import type { SchoolState, UniformConfig } from '../types';
import type { ActionResult } from './actions';
import { postNotice } from './eventsEngine';
import { mondayRule } from './policies';
import { newRng } from './rng';
import { hasFeature } from './progression';

const isSummer = (date: string): boolean => date.slice(5, 7) >= '06' && date.slice(5, 7) <= '08';

/** Đồng phục chỉ đổi vào dịp hè; trường mở từ bản lưu cũ được chọn lại một lần bất cứ lúc nào. */
export const uniformProblem = (state: Pick<SchoolState, 'date' | 'uniformsUnset'>): string | null =>
  isSummer(state.date) || state.uniformsUnset ? null : 'Đang trong năm học, đồng phục chỉ đổi được vào dịp nghỉ hè (tháng 6 đến tháng 8).';

/** Giữ nguyên bộ đang mặc, chỉ lấy phần áo dài của bản nháp. */
export const withAoDai = (now: UniformConfig, draft: UniformConfig): UniformConfig => cleanUniforms({ ...now, main: { ...now.main, aoDai: draft.main.aoDai, aoDaiMonday: draft.main.aoDaiMonday } });

export function changeUniforms(state: SchoolState, uniforms: UniformConfig): ActionResult {
  const problem = uniformProblem(state), wanted = cleanUniforms(uniforms);
  if (problem) {
    // Áo dài sáng Thứ 2 là chuyện riêng, trong năm học vẫn đổi được.
    const only = withAoDai(state.uniforms, wanted);
    if (JSON.stringify(only) !== JSON.stringify(wanted) || JSON.stringify(only) === JSON.stringify(state.uniforms)) return { state, ok: false, message: problem };
    return { state: { ...state, uniforms: only, policies: mondayRule(state.policies, only) }, ok: true, message: only.main.aoDaiMonday ? `Từ sáng Thứ 2 tới, nữ sinh mặc áo dài ${UNIFORM_COLORS[only.main.aoDai].label.toLowerCase()}.` : 'Từ sáng Thứ 2 tới, nữ sinh mặc đồng phục chính khóa.' };
  }
  const next: SchoolState = { ...state, uniforms: wanted, policies: mondayRule(state.policies, wanted) };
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
  // Khóa cũ, cúp và thứ hạng gắn với trường chứ không gắn với tên, nên chỉ ghi thêm một dòng lịch sử.
  const next: SchoolState = { ...state, name, summit: { ...state.summit, names: [...state.summit.names, { name, from: state.date }] } };
  return { state: postNotice(next, 'v5l_doi_ten', newRng(next, 611), {}, { ten_cu: state.name }), ok: true, message: `Từ hôm nay trường mang tên ${name}. Thông báo đã lên bảng tin.` };
}
