import { GAME_CONFIG } from '../config/gameConfig';
import { sumEffect } from '../data/traits';
import type { ClassId, Romance, SchoolState, Student, Teacher } from '../types';
import { clamp } from '../utils/format';
import { hashId } from './hash';
import type { Rng } from './rng';

const R = GAME_CONFIG.relations;

// ---------------------------------------------------------------------------
// Bạn bè
// ---------------------------------------------------------------------------

/** Ngay trên mức xích mích (`CONFLICT_AFFINITY` trong `classLife.ts`). */
const CONFLICT_ABOVE = 5;
export type TierId = 'xich_mich' | 'khong_ua' | 'ban_hoc' | 'ban_be' | 'than_thiet' | 'tri_ky';
/** Sáu bậc thiện cảm, tính từ thấp lên cao. */
export const TIERS: readonly { id: TierId; label: string; from: number; color: string }[] = [
  { id: 'xich_mich', label: 'Xích mích', from: 0, color: '#c8433a' },
  { id: 'khong_ua', label: 'Không ưa nhau', from: CONFLICT_ABOVE, color: '#c98a5a' },
  { id: 'ban_hoc', label: 'Bạn học', from: R.cool, color: '#a99a8c' },
  { id: 'ban_be', label: 'Bạn bè', from: R.friend, color: '#4f8fc4' },
  { id: 'than_thiet', label: 'Bạn thân', from: R.close, color: '#5d9a4a' },
  { id: 'tri_ky', label: 'Gắn bó', from: R.soulmate, color: '#d99a2b' },
];
export const tierOf = (affinity: number): (typeof TIERS)[number] => TIERS.reduce((best, t) => (affinity >= t.from ? t : best), TIERS[0] as (typeof TIERS)[number]);
export const affinityBetween = (a: Student, b: Student): number => a.friends.find((f) => f.studentId === b.id)?.affinity ?? 0;

// Hợp nhau hay không là chuyện của riêng từng đôi: có đôi càng chơi càng thân, có đôi chỉ dừng ở quen mặt, có đôi khắc khẩu.
type Tie = Student['friends'][number];
const pairKey = (a: string, b: string): string => (a < b ? `${a}|${b}` : `${b}|${a}`);
/** Độ hợp nhau của một đôi, từ 0 (khắc khẩu) đến 1 (rất hợp). */
export const fitOf = (a: string, b: string): number => hashId(pairKey(a, b), 211);
/** Thân tới mức nào thì dừng. Phần lớn chỉ là bạn học, bạn bè; hiếm đôi thân được tới cùng. */
export function tieCap(a: string, b: string): number {
  const u = fitOf(a, b);
  return u < R.clash ? 16 : u < R.dislike ? 11 : u < 0.55 ? 26 + ((u - R.dislike) / (0.55 - R.dislike)) * 22 : u < 0.88 ? 48 + ((u - 0.55) / 0.33) * 27 : u < 0.96 ? 88 : 104;
}
/** Thêm thiện cảm cho một đôi: càng thân càng khó thân thêm, chạm mức của đôi thì thôi. Đang giận nhau thì không tự hết. */
export function warmTie(a: string, tie: Tie, amount: number): Tie {
  if (tie.affinity < CONFLICT_ABOVE || amount <= 0) return tie;
  const cap = tieCap(a, tie.studentId);
  return tie.affinity >= cap ? tie : { ...tie, affinity: Math.min(100, tie.affinity + amount * R.pace * (1 - tie.affinity / cap)) };
}
/** Hôm nay hai em này có cãi nhau không, và sứt mẻ bao nhiêu. */
export function quarrel(a: string, b: string, date: string): number {
  const key = pairKey(a, b) + date, u = fitOf(a, b);
  return hashId(key, 212) < R.quarrel * (u < R.dislike ? 2.4 : u < 0.55 ? 1.2 : 0.7) ? 5 + hashId(key, 213) * 13 : 0;
}
/** Qua một ngày: cãi vã, khắc khẩu thì xa nhau dần; quá mức hợp nhau thì cũng nhạt bớt. */
export function coolTie(a: string, tie: Tie, date: string): Tie {
  const { affinity } = tie, u = fitOf(a, tie.studentId);
  if (affinity < CONFLICT_ABOVE) return tie;
  const cap = tieCap(a, tie.studentId), fight = quarrel(a, tie.studentId, date), floor = u < 0.3 ? 1 : CONFLICT_ABOVE + 3;
  const fade = u < R.clash && affinity <= 20 ? 0.28 : u < R.dislike && affinity > 8 ? 0.12 : affinity > cap ? 0.05 : 0;
  return fight + fade === 0 ? tie : { ...tie, affinity: Math.max(Math.min(affinity, floor), affinity - fight - fade) };
}

export interface FriendGroup { id: string; name: string; members: Student[] }
const GROUP_NAMES = ['Hội bàn cuối', 'Hội trà tắc', 'Hội cửa sổ', 'Hội chép bài hộ', 'Hội mì trộn', 'Hội về chung đường', 'Hội đến muộn', 'Hội gốc bàng'];
const groupCache = new WeakMap<readonly Student[], FriendGroup[]>();
/** Các em chơi thân tự lập hội ba đến bốn người; mỗi em chỉ ở một hội. */
export function friendGroups(mates: readonly Student[]): FriendGroup[] {
  const known = groupCache.get(mates);
  if (known) return known;
  const taken = new Set<string>(), groups: FriendGroup[] = [];
  const near = (a: Student, b: Student) => affinityBetween(a, b) >= R.group;
  const byId = new Map(mates.map((s) => [s.id, s]));
  for (const s of [...mates].sort((a, b) => b.friends.filter((f) => f.affinity >= R.group).length - a.friends.filter((f) => f.affinity >= R.group).length || (a.id < b.id ? -1 : 1))) {
    if (taken.has(s.id)) continue;
    const pals = s.friends.filter((f) => f.affinity >= R.group && !taken.has(f.studentId)).sort((a, b) => b.affinity - a.affinity).flatMap((f) => byId.get(f.studentId) ?? []);
    const team = [s];
    // Người thứ ba, thứ tư phải thân với ít nhất hai người đã ở trong hội.
    for (const p of pals) if (team.length < 4 && (team.length === 1 || team.filter((m) => near(m, p)).length >= Math.min(2, team.length))) team.push(p);
    // Chưa ai chơi thân với cả hai thì hai người bạn của cùng một em cũng thành hội.
    if (team.length === 2) { const third = pals.find((p) => !team.includes(p)); if (third) team.push(third); }
    if (team.length < 3) continue;
    team.forEach((m) => taken.add(m.id));
    groups.push({ id: s.id, name: GROUP_NAMES[Math.floor(hashId(s.id, 71) * GROUP_NAMES.length)] ?? 'Hội bạn thân', members: team });
  }
  const seen = new Set<string>();
  for (const g of groups) { if (seen.has(g.name)) g.name = GROUP_NAMES.find((n) => !seen.has(n)) ?? g.name; seen.add(g.name); }
  groupCache.set(mates, groups);
  return groups;
}

// ---------------------------------------------------------------------------
// Tình cảm học đường
// ---------------------------------------------------------------------------

/** Bốn chặng sau tình bạn; hai em tới chặng ba trở đi thì cùng nhau học. */
export const ROMANCE_STAGES = ['Bạn bè', 'Để ý', 'Cảm nắng thầm', 'Cùng quý mến', 'Cặp đôi học đường'] as const;
export const TOGETHER_FROM = 3;
export const romanceOf = (state: Pick<SchoolState, 'romances'>, id: string): Romance | undefined => state.romances.find((r) => r.a === id || r.b === id);
const together = new WeakMap<readonly Romance[], Set<string>>();
/** Những em đang là đôi bạn cùng tiến. */
export function sweethearts(state: Pick<SchoolState, 'romances'>): ReadonlySet<string> {
  let set = together.get(state.romances);
  if (!set) together.set(state.romances, (set = new Set(state.romances.filter((r) => r.stage >= TOGETHER_FROM).flatMap((r) => [r.a, r.b]))));
  return set;
}
export function shiftRomance(state: SchoolState, a: string, b: string, step: 1 | -1): SchoolState {
  const at = state.romances.findIndex((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a));
  if (at < 0) return step > 0 && !romanceOf(state, a) && !romanceOf(state, b) ? { ...state, romances: [...state.romances, { a, b, stage: 1, since: state.date }] } : state;
  const old = state.romances[at] as Romance, stage = old.stage + step;
  const next = stage < 1 ? [] : [{ ...old, stage: Math.min(4, stage) as Romance['stage'], since: state.date }];
  return { ...state, romances: [...state.romances.slice(0, at), ...next, ...state.romances.slice(at + 1)] };
}

/** Mỗi ngày học, vài đôi bạn thân tiến gần nhau hơn một chút; hết thân thì quay lại làm bạn. */
export function settleRomances(state: SchoolState, rng: Rng): Romance[] {
  const people = new Map(state.students.map((s) => [s.id, s]));
  let changed = false;
  const kept = state.romances.flatMap((r): Romance[] => {
    const a = people.get(r.a), b = people.get(r.b);
    if (!a || !b || a.classId !== b.classId || affinityBetween(a, b) < R.friend) { changed = true; return []; }
    if (r.stage >= 4 || affinityBetween(a, b) < R.romanceFrom + r.stage * 4 || !rng.chance(R.stepChance)) return [r];
    changed = true;
    return [{ ...r, stage: (r.stage + 1) as Romance['stage'], since: state.date }];
  });
  const busy = new Set(kept.flatMap((r) => [r.a, r.b]));
  const size = new Map<ClassId, number>(), count = new Map<ClassId, number>();
  for (const s of state.students) if (s.classId) size.set(s.classId, (size.get(s.classId) ?? 0) + 1);
  for (const r of kept) { const c = people.get(r.a)?.classId; if (c) count.set(c, (count.get(c) ?? 0) + 1); }
  for (const s of state.students) {
    if (!s.classId || busy.has(s.id) || (count.get(s.classId) ?? 0) >= Math.floor((size.get(s.classId) ?? 0) / R.classShare)) continue;
    const other = s.friends.map((f) => (f.affinity >= R.romanceFrom ? people.get(f.studentId) : undefined)).find((o) => o && o.classId === s.classId && o.gender !== s.gender && !busy.has(o.id));
    if (!other || !rng.chance(R.startChance)) continue;
    kept.push({ a: s.id, b: other.id, stage: 1, since: state.date });
    busy.add(s.id); busy.add(other.id);
    count.set(s.classId, (count.get(s.classId) ?? 0) + 1);
    changed = true;
  }
  return changed ? kept : state.romances;
}

// ---------------------------------------------------------------------------
// Quý mến thầy cô
// ---------------------------------------------------------------------------

/** Mức quý mến mà lớp dần dành cho chủ nhiệm. */
export const fondnessTarget = (homeroom: Teacher | undefined): number =>
  homeroom ? clamp(28 + homeroom.stats.truyenCamHung * 0.42 + (homeroom.stats.haiLong - 60) * 0.12 + sumEffect(homeroom.traits, 'classJoy', (e) => e.value) * 5, 5, 98) : 35;
export const fondnessLabel = (value: number): string => (value >= 80 ? 'Rất quý' : value >= 60 ? 'Quý mến' : value >= 40 ? 'Bình thường' : value >= 22 ? 'Còn xa cách' : 'Không hợp');
