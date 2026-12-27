import { ID, identityFactor } from './identity';
import { GAME_CONFIG } from '../config/gameConfig';
import { BUDGETS, SOCIETIES, getSociety, societyIndex } from '../data/societies';
import { getSubject, scoredIndex } from '../data/subjects';
import type { DeedId, SchoolState, Society, SocietyId, Student, Teacher } from '../types';
import { clamp } from '../utils/format';
import { actingFor, clubRole } from './maternityCore';

/** Phần nhẹ của câu lạc bộ: ai đang hoạt động, mạnh tới đâu. Các bộ máy khác chỉ cần tới đây. */
export const S = GAME_CONFIG.societies;
export type SocietyState = Pick<SchoolState, 'societies'>;
export const societyOf = (state: SocietyState, id: SocietyId): Society | undefined => state.societies[id];
export const societyOn = (state: SocietyState, id: SocietyId): boolean => { const s = state.societies[id]; return s !== undefined && s.paused.length === 0; };
export const foundedSocieties = (state: SocietyState): [SocietyId, Society][] => SOCIETIES.flatMap((d) => { const s = state.societies[d.id]; return s ? [[d.id, s] as [SocietyId, Society]] : []; });
export const activeSocieties = (state: SocietyState): [SocietyId, Society][] => foundedSocieties(state).filter(([, s]) => s.paused.length === 0);
/** Câu lạc bộ em này đang tham gia. */
export const societiesOfStudent = (state: SocietyState, id: string): SocietyId[] => foundedSocieties(state).filter(([, s]) => s.members.includes(id)).map(([k]) => k);
export const leadsSociety = (state: SocietyState, id: string): SocietyId | null => foundedSocieties(state).find(([, s]) => s.leaderId === id)?.[0] ?? null;

/** Người đang cố vấn: thầy cô nghỉ tạm mà có người dạy thay thì người thay giữ luôn việc này. */
export function advisorOf(state: Pick<SchoolState, 'teachers'> & Partial<SocietyState>, society: Society): { teacher: Teacher; covering: Teacher | null } | null {
  const teacher = state.teachers.find((t) => t.id === society.advisorId);
  if (!teacher) return null;
  if (!teacher.suspended) return { teacher, covering: null };
  const club = Object.entries(teacher.maternity?.acting ?? {}).length > 0 ? SOCIETIES.find((d) => state.societies?.[d.id] === society) : undefined;
  const covering = (club && actingFor(state, teacher, clubRole(club.id))) ?? state.teachers.find((t) => t.contract.coverFor === teacher.id);
  return covering ? { teacher, covering } : null;
}
/** Sức sống của câu lạc bộ, quanh mức 1; tạm ngưng thì bằng 0. */
export function societyPower(state: Pick<SchoolState, 'societies' | 'teachers' | 'summit'>, id: SocietyId): number {
  const society = state.societies[id];
  if (!society || society.paused.length > 0) return 0;
  const lead = advisorOf(state, society), who = lead?.covering ?? lead?.teacher;
  return clamp(0.5 + (who ? who.stats.truyenCamHung / 260 : 0) + Math.min(0.2, society.members.length / 80) + (BUDGETS.find((b) => b.id === society.budget)?.power ?? 0), 0.4, 1.35) * identityFactor(state, 'toan_dien', ID.clubs);
}
const sum = (state: Pick<SchoolState, 'societies' | 'teachers' | 'summit'>, worth: Readonly<Partial<Record<SocietyId, number>>>): number => activeSocieties(state).reduce((n, [id]) => n + (worth[id] ?? 0) * societyPower(state, id), 0);
/** Càng nhiều câu lạc bộ càng vui, nhưng mỗi câu lạc bộ thêm sau góp ít dần. */
const level = (total: number, cap: number): number => cap * (1 - Math.exp(-total / cap));
export const societyJoy = (state: Pick<SchoolState, 'societies' | 'teachers' | 'summit'>): number => level(sum(state, S.joy), S.joyMax);
export const societyFame = (state: Pick<SchoolState, 'societies' | 'teachers' | 'summit'>): number => level(sum(state, S.fame), S.fameMax);
export const societyConduct = (state: Pick<SchoolState, 'societies' | 'teachers' | 'summit'>): number => sum(state, S.conduct);
export const societyBudget = (state: SocietyState): number => activeSocieties(state).reduce((n, [id, s]) => n + Math.round((getSociety(id).monthly * (BUDGETS.find((b) => b.id === s.budget)?.share ?? 1)) / 100_000) * 100_000, 0);

/** Gian hàng của câu lạc bộ Ẩm thực trong ngày hội chợ. */
export function fairIncome(state: Pick<SchoolState, 'societies' | 'teachers' | 'students' | 'summit'>): number {
  const [base, each] = S.fair;
  return Math.round(((base + each * state.students.length) * societyPower(state, 'nau_an')) / 100_000) * 100_000;
}
/** Ghi thêm một lần trường đã làm việc này. */
export const didDeed = (state: Pick<SchoolState, 'deeds'>, id: DeedId): SchoolState['deeds'] => ({ ...state.deeds, [id]: (state.deeds[id] ?? 0) + 1 });

/** Chỗ sinh hoạt: vị trí trong danh sách quyết định cả ngày họp lẫn mã ngẫu nhiên. */
export const societySalt = (id: SocietyId): number => 400 + societyIndex(id);
export const subjectIndexes = (id: SocietyId): number[] => getSociety(id).subjects.map((s) => scoredIndex(getSubject(s).id));
export const inSociety = (state: SocietyState, id: SocietyId, student: Pick<Student, 'id'>): boolean => societyOn(state, id) && (state.societies[id]?.members.includes(student.id) ?? false);
