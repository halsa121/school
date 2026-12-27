import { GAME_CONFIG } from '../config/gameConfig';
import { ALL_POLICIES, DEFAULT_POLICIES, type PolicyOption } from '../data/policies';
import { ROOM_DEFS } from '../data/rooms';
import type { Policies, PolicyId, PolicyTest, SchoolState, UniformConfig } from '../types';
import { addDays, formatDate } from '../utils/date';
import { clamp } from '../utils/format';
import type { ActionResult } from './actions';
import { dressMood, outOfSeason } from './dressRules';
import { weatherToday } from './weather';

const P = GAME_CONFIG.policies;
type With = Pick<SchoolState, 'policies'>;
export const holds = (state: With, [id, option]: PolicyTest): boolean => state.policies[id] === option;

/** Vì sao chưa đổi được một nội quy; `null` = đổi được. */
export function policyProblem(state: Pick<SchoolState, 'policyDates' | 'date'>, id: PolicyId): string | null {
  const changed = state.policyDates[id], until = changed && addDays(changed, P.waitDays);
  return until && state.date < until ? `Vừa đổi, tới ${formatDate(until)} mới đổi lại được.` : null;
}
export function setPolicy<K extends PolicyId>(state: SchoolState, id: K, option: Policies[K]): ActionResult {
  const def = ALL_POLICIES.find((p) => p.id === id), picked = def?.options.find((o) => o.id === option);
  if (!def || !picked) return { state, ok: false, message: 'Không có mức nội quy này.' };
  if (state.policies[id] === option) return { state, ok: false, message: 'Trường đang áp dụng mức này rồi.' };
  const problem = policyProblem(state, id);
  if (problem) return { state, ok: false, message: problem };
  const next: SchoolState = { ...state, policies: { ...state.policies, [id]: option }, policyDates: { ...state.policyDates, [id]: state.date } };
  // Áo dài sáng Thứ Hai cũng nằm trong bộ đồng phục, đổi ở đâu thì chỗ kia theo.
  return { state: id === 'thu_hai' ? { ...next, uniforms: { ...next.uniforms, main: { ...next.uniforms.main, aoDaiMonday: option === 'nghiem_trang' } } } : next, ok: true, message: `${def.name}: ${picked.name.toLocaleLowerCase('vi')}.` };
}
/** Bộ đồng phục vừa đổi thì quy định sáng Thứ Hai đổi theo. */
export const mondayRule = (policies: Policies, uniforms: UniformConfig): Policies => ({ ...policies, thu_hai: uniforms.main.aoDaiMonday ? 'nghiem_trang' : 'thuong' });
/** Đọc nội quy từ bản lưu: mức lạ thì về mặc định; điều "Sơ vin, phù hiệu, áo dài" ngày trước tách ra thành các điều đồng phục. */
export function upgradePolicies(raw: unknown, uniforms: UniformConfig): Policies {
  const saved = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const old: Partial<Policies> = saved.dong_phuc === 'nghiem' ? { giay_dep: 'bat_buoc', phu_hieu: 'cong' } : {};
  const base = mondayRule({ ...DEFAULT_POLICIES, ...old }, uniforms);
  return ALL_POLICIES.reduce<Policies>((out, p) => (p.id !== 'thu_hai' && p.options.some((o) => o.id === saved[p.id]) ? { ...out, [p.id]: saved[p.id] } : out), base);
}

type NumberKey = 'happiness' | 'reputation' | 'conduct' | 'test' | 'canteen';
export const policyTotal = (state: With, key: NumberKey): number => ALL_POLICIES.reduce((sum, p) => sum + (((p.options as readonly PolicyOption[]).find((o) => o.id === state.policies[p.id])?.[key]) ?? 0), 0);

export const freezing = (temp: number): boolean => temp < P.coatBelow;
/** Hạnh phúc cộng trừ theo thời tiết và cơ sở vật chất của đúng hôm đó. */
export function policyMood(state: Pick<SchoolState, 'policies' | 'seed' | 'place' | 'date' | 'rooms' | 'students' | 'saturdayMorningClasses'>): number {
  const w = weatherToday(state);
  let total = policyTotal(state, 'happiness') + dressMood(state);
  if (state.policies.ao_khoac === 'cam' && freezing(w.temp)) total += P.coldJoy;
  if (state.policies.nghi_trua === 'o_lai') {
    const classes = state.rooms.filter((r) => r.classId !== null), hot = classes.filter((r) => r.level < GAME_CONFIG.cooling.from).length / Math.max(1, classes.length);
    const seats = state.rooms.reduce((sum, r) => (r.type === 'can_tin' ? sum + (ROOM_DEFS.can_tin.levels[r.level - 1]?.capacity ?? 0) : sum), 0);
    const crowded = clamp(1 - seats / Math.max(1, state.students.length), 0, 1);
    total += P.stuckJoy * Math.max(hot, crowded);
  }
  return total;
}
/** Rét đậm mà không được mặc áo khoác, hoặc lạnh mà chưa tới lịch mặc đồ đông, thì dễ ốm hơn. */
export const coldSick = (state: With & Pick<SchoolState, 'date'>, temp: number): number => (state.policies.ao_khoac === 'cam' && freezing(temp) ? P.coldAbsence : 1) * (outOfSeason(state, temp) === 'lanh' ? P.dress.chill : 1);
/** Sức làm việc của lao công so với phần việc: cấm ăn vặt thì đỡ, cho ăn vặt thì vất hơn chút. */
export const litter = (state: With): number => (state.policies.an_vat === 'cam' ? 0.6 : 1.1);
