import { GAME_CONFIG } from '../config/gameConfig';
import { ATTITUDES, WORKER_DEFS, workerDef } from '../data/workers';
import type { Gender, Place, SchoolState, Worker, WorkerAttitude, WorkerRole } from '../types';
import { clamp, formatVND } from '../utils/format';
import type { ActionResult } from './actions';
import { hashId } from './hash';
import { createName } from './naming';
import { Rng } from './rng';

const W = GAME_CONFIG.workers;
const pad = (n: number, size: number) => String(n).padStart(size, '0');
type WorkerState = Pick<SchoolState, 'level' | 'rooms' | 'workers'> & Partial<Pick<SchoolState, 'campus'>>;

/** Số người cần có và số người tối đa của một nhóm việc; `opens` = cấp trường bắt đầu tuyển. */
export function workerNeed(state: Pick<SchoolState, 'level' | 'rooms'> & Partial<Pick<SchoolState, 'campus'>>, role: WorkerRole): { need: number; max: number } {
  const { level } = state, rooms = (type: string) => state.rooms.filter((r) => r.type === type).length;
  const halls = (id: 'nha_an' | 'tap_hoa') => (state.campus?.lands ?? []).flatMap((l) => { const lv = l.dorm?.halls[id]; return lv ? [lv] : []; }), sites = (state.campus?.lands ?? []).filter((l) => l.dorm && l.dorm.rooms.length > 0).length;
  switch (role) {
    case 'bao_ve': {
      const max = level < 2 ? 0 : level <= 5 ? 1 : level <= 10 ? 2 : level <= 15 ? 3 : level <= 17 ? 4 : 5;
      return { need: Math.min(max, level >= 16 ? 4 : max), max };
    }
    case 'lao_cong': {
      const max = level < 2 ? 0 : level <= 4 ? 1 : level <= 8 ? 2 : level <= 10 ? 3 : level <= 12 ? 4 : level <= 14 ? 6 : level <= 17 ? 7 : 8;
      return { need: (level >= 13 ? 6 : level >= 9 ? 3 : max) + sites, max: max + sites * 2 };
    }
    // Căn tin mới mở chỉ cần một người, căn tin lớn mới cần đủ ba.
    case 'can_tin': {
      const canteens = state.rooms.filter((r) => r.type === 'can_tin');
      return { need: canteens.reduce((sum, r) => sum + (r.level >= 7 ? 3 : r.level >= 4 ? 2 : 1), 0), max: canteens.length * 3 };
    }
    case 'bep_ktx': return { need: halls('nha_an').reduce((sum, lv) => sum + (lv >= 7 ? 3 : lv >= 4 ? 2 : 1), 0), max: halls('nha_an').length * 3 };
    case 'tap_hoa_ktx': return { need: halls('tap_hoa').length, max: halls('tap_hoa').length };
    case 'thu_thu': return { need: rooms('thu_vien'), max: rooms('thu_vien') };
    case 'y_te': return { need: rooms('phong_y_te'), max: rooms('phong_y_te') };
  }
}
/** Chưa tuyển được thì vì sao. */
export function roleProblem(state: WorkerState, role: WorkerRole): string | null {
  const { max } = workerNeed(state, role);
  if (max === 0) return role === 'can_tin' ? 'Cần xây Căn tin trước.' : role === 'bep_ktx' ? 'Cần xây Nhà ăn Ký túc xá trước.' : role === 'tap_hoa_ktx' ? 'Cần xây Quầy Tạp hóa Ký túc xá trước.' : role === 'thu_thu' ? 'Cần xây Thư viện trước.' : role === 'y_te' ? 'Cần xây Phòng Y tế trước.' : 'Mở khóa ở Cấp 2.';
  return state.workers.filter((w) => w.role === role).length >= max ? `Trường chỉ thuê được tối đa ${max} người.` : null;
}

/** Chất lượng công việc thật của một người: tay nghề và thái độ. */
export const workerQuality = (w: Worker): number => clamp(w.skill + ATTITUDES[w.attitude].quality, 0, 100);
export interface RoleStatus { role: WorkerRole; staff: Worker[]; need: number; max: number; quality: number; mood: 'dong' | 'thieu' | 'kem' | 'on' | 'tot' }
/** Tình hình một nhóm việc: đủ người chưa, làm có tốt không. */
export function roleStatus(state: WorkerState, role: WorkerRole): RoleStatus {
  const staff = state.workers.filter((w) => w.role === role), { need, max } = workerNeed(state, role);
  const best = [...staff].sort((a, b) => workerQuality(b) - workerQuality(a)).slice(0, Math.max(1, need));
  const quality = best.length === 0 ? 0 : best.reduce((sum, w) => sum + workerQuality(w), 0) / best.length;
  const mood = max === 0 ? 'dong' : staff.length < need ? 'thieu' : quality < W.poor ? 'kem' : quality >= W.good ? 'tot' : 'on';
  return { role, staff, need, max, quality, mood };
}
export const allRoles = (state: WorkerState): RoleStatus[] => WORKER_DEFS.map((d) => roleStatus(state, d.id));
/** Mức phục vụ 0–1 của một nhóm việc: thiếu người hay tay nghề kém đều kéo xuống. */
export function service(state: WorkerState, role: WorkerRole): number {
  const { staff, need, quality } = roleStatus(state, role);
  return need === 0 ? 0 : Math.min(1, staff.length / need) * (quality / 100);
}
/** Hạnh phúc cộng, trừ từ nhân viên trường học. */
export function workersJoy(state: WorkerState): number {
  return allRoles(state).reduce((sum, r) => {
    if (r.mood === 'dong') return sum;
    const manners = r.staff.reduce((total, w) => total + ATTITUDES[w.attitude].joy, 0) / Math.max(1, r.staff.length);
    return sum + manners + (r.mood === 'thieu' ? W.missingJoy * (1 - r.staff.length / r.need) : 0) + (r.mood === 'kem' ? W.poorJoy : 0) + (r.mood === 'tot' ? W.goodJoy : 0);
  }, 0);
}
export const workersFame = (state: WorkerState): number => allRoles(state).reduce((sum, r) => sum + (r.mood === 'tot' ? W.goodFame : r.mood === 'thieu' || r.mood === 'kem' ? -W.goodFame : 0), 0);
export const workersPay = (workers: readonly Worker[]): number => workers.reduce((sum, w) => sum + w.monthlySalary, 0);

// ---------------------------------------------------------------------------
// Tuyển, cho nghỉ
// ---------------------------------------------------------------------------

export function generateWorker(rng: Rng, role: WorkerRole, place: Place, id: string, used: Set<string>, year: number, skillRange: readonly [number, number] = [32, 88]): Worker {
  const def = workerDef(role), gender: Gender = rng.chance(def.men) ? 'nam' : 'nu', skill = rng.int(skillRange[0], skillRange[1]);
  const attitude = rng.weighted((Object.keys(ATTITUDES) as WorkerAttitude[]).map((value) => ({ value, weight: ATTITUDES[value].weight }))).value;
  const [low, high] = def.salary, pay = low + (high - low) * clamp((skill - 30) / 60, 0, 1) + rng.range(-250_000, 250_000);
  return {
    id, ...createName(rng, gender, used, place, true), gender, birthDate: `${year - rng.int(24, 56)}-${pad(rng.int(1, 12), 2)}-${pad(rng.int(1, 28), 2)}`,
    role, skill, attitude, monthlySalary: Math.round(pay / 50_000) * 50_000, joinedOn: '',
  };
}
/** Hồ sơ mới vào đầu mỗi tháng: ba người cho mỗi nhóm việc trường đang được tuyển. */
export function refreshWorkerMarket(state: SchoolState): SchoolState {
  const month = state.date.slice(0, 7);
  if (state.workerMarket.month === month) return state;
  const seed = state.seed + Number(month.replace('-', '')) * 29, rng = new Rng(seed), used = new Set<string>();
  const candidates = WORKER_DEFS.filter((d) => workerNeed(state, d.id).max > 0).flatMap((d) => Array.from({ length: 3 }, (_, i) => generateWorker(rng, d.id, state.place, `NV-${d.id}-${i + 1}-${seed}`, used, Number(month.slice(0, 4)))));
  return { ...state, workerMarket: { month, candidates } };
}
/** Vừa mở một nhóm việc mới giữa tháng thì có ngay hồ sơ, khỏi đợi sang tháng. */
export function fillWorkerMarket(state: SchoolState): SchoolState {
  const missing = WORKER_DEFS.filter((d) => workerNeed(state, d.id).max > 0 && !state.workerMarket.candidates.some((w) => w.role === d.id) && !state.workers.some((w) => w.role === d.id));
  if (missing.length === 0) return state;
  const seed = state.seed + Number(state.date.replaceAll('-', '')), rng = new Rng(seed), used = new Set<string>();
  const fresh = missing.flatMap((d) => Array.from({ length: 3 }, (_, i) => generateWorker(rng, d.id, state.place, `NV-${d.id}-${i + 1}-${seed}`, used, Number(state.date.slice(0, 4)))));
  return { ...state, workerMarket: { ...state.workerMarket, candidates: [...state.workerMarket.candidates, ...fresh] } };
}

export function hireWorker(state: SchoolState, id: string): ActionResult {
  const worker = state.workerMarket.candidates.find((w) => w.id === id);
  if (!worker) return { state, ok: false, message: 'Hồ sơ này không còn.' };
  const problem = roleProblem(state, worker.role);
  if (problem) return { state, ok: false, message: problem };
  return {
    state: { ...state, workers: [...state.workers, { ...worker, joinedOn: state.date }], workerMarket: { ...state.workerMarket, candidates: state.workerMarket.candidates.filter((w) => w.id !== id) } },
    ok: true, message: `${worker.fullName} nhận việc ${workerDef(worker.role).name.toLocaleLowerCase('vi')}, lương ${formatVND(worker.monthlySalary)}/tháng.`,
  };
}
export function dismissWorker(state: SchoolState, id: string): ActionResult {
  const worker = state.workers.find((w) => w.id === id);
  if (!worker) return { state, ok: false, message: 'Không tìm thấy nhân viên.' };
  return { state: { ...state, workers: state.workers.filter((w) => w.id !== id) }, ok: true, message: `${worker.fullName} bàn giao chìa khóa và nghỉ việc.` };
}
/** Làm lâu thì quen việc, tay nghề nhích dần. */
export const seasonWorkers = (workers: readonly Worker[]): Worker[] => workers.map((w) => ({ ...w, skill: Math.min(95, w.skill + W.monthlyGrowth * (0.5 + hashId(w.id, 7))) }));

/** Bản lưu cũ chưa có nhân viên: cho mỗi nhóm việc đang mở đủ người, tay nghề trung bình khá. */
export function staffOldSchool(state: Pick<SchoolState, 'seed' | 'level' | 'rooms' | 'place' | 'date'>): Worker[] {
  const rng = new Rng(state.seed ^ 0x3c6ef35), used = new Set<string>();
  return WORKER_DEFS.flatMap((d) => Array.from({ length: workerNeed(state, d.id).need }, (_, i): Worker => ({ ...generateWorker(rng, d.id, state.place, `NV-${d.id}-cu-${i + 1}`, used, Number(state.date.slice(0, 4)), [52, 70]), joinedOn: state.date })));
}
