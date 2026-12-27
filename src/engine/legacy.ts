import { NATION_FAIR, PROVINCE_FAIR, WORLD_FAIR } from '../data/elite';
import type { SchoolState } from '../types';
import { clusterMedals, provinceAwards, trophies } from './contests';

export type MedalTier = 'tinh' | 'khkt_tinh' | 'cum' | 'quoc_gia' | 'khkt_quoc_gia' | 'khu_vuc' | 'quoc_te' | 'khkt_quoc_te';
export const MEDAL_TIERS: readonly { id: MedalTier; name: string }[] = [
  { id: 'tinh', name: 'HSG cấp Tỉnh' }, { id: 'khkt_tinh', name: 'KHKT cấp Tỉnh' }, { id: 'cum', name: 'Cụm Chuyên' }, { id: 'quoc_gia', name: 'HSG Quốc gia' },
  { id: 'khkt_quoc_gia', name: 'KHKT Quốc gia' }, { id: 'khu_vuc', name: 'Olympic Châu Á' }, { id: 'quoc_te', name: 'Olympic Quốc tế' }, { id: 'khkt_quoc_te', name: 'KHKT Quốc tế' },
];
const ENDS: readonly (readonly [string, MedalTier])[] = [[WORLD_FAIR, 'khkt_quoc_te'], [NATION_FAIR, 'khkt_quoc_gia'], [PROVINCE_FAIR, 'khkt_tinh'], ['Olympic Quốc tế', 'quoc_te'], ['Olympic khu vực Châu Á', 'khu_vuc'], ['Học sinh Giỏi Quốc gia', 'quoc_gia']];
/** Nhất hoặc Vàng, Nhì hoặc Bạc, Ba hoặc Đồng, và giải còn lại. */
const colour = (title: string): 0 | 1 | 2 | 3 => (/^\S+( \S+)? (Nhất|Vàng)/.test(title) ? 0 : /^\S+( \S+)? (Nhì|Bạc)/.test(title) ? 1 : /^\S+( \S+)? (Ba|Đồng)/.test(title) ? 2 : 3);
export interface MedalRow { id: MedalTier; name: string; count: readonly [number, number, number, number]; total: number }
/** Bảng tổng huy chương từ cấp Tỉnh tới Quốc tế, đếm cả em đang học lẫn cựu học sinh. */
export function medalTable(state: SchoolState): MedalRow[] {
  const cluster = new Set(clusterMedals(state).map((t) => t.title)), province = new Set(provinceAwards(state).map((t) => t.title)), rows = new Map<MedalTier, [number, number, number, number]>(MEDAL_TIERS.map((t) => [t.id, [0, 0, 0, 0]]));
  for (const { title } of trophies(state)) {
    if (!/^(Giải|Huy chương|Bằng khen)/.test(title)) continue;
    const tier = ENDS.find(([end]) => title.endsWith(end))?.[1] ?? (cluster.has(title) ? 'cum' : province.has(title) ? 'tinh' : null), row = tier ? rows.get(tier) : undefined;
    if (row) row[colour(title)] += 1;
  }
  return MEDAL_TIERS.map((t) => { const count = rows.get(t.id) ?? [0, 0, 0, 0]; return { ...t, count, total: count[0] + count[1] + count[2] + count[3] }; });
}
export interface WorldRecord { year: number; count: number }
/** Năm học nhiều huy chương, giải quốc tế nhất: kỷ lục để vượt qua khi chơi tiếp. */
export function worldRecord(state: SchoolState): WorldRecord | null {
  const years = new Map<number, number>();
  for (const t of trophies(state)) if (/^(Giải|Huy chương)/.test(t.title) && [WORLD_FAIR, 'Olympic Quốc tế', 'Olympic khu vực Châu Á'].some((end) => t.title.endsWith(end))) years.set(t.year, (years.get(t.year) ?? 0) + 1);
  return [...years].map(([year, count]) => ({ year, count })).sort((a, b) => b.count - a.count || a.year - b.year)[0] ?? null;
}
export interface Legacy { years: number; cohorts: number; graduates: number; direct: number; abroad: number; hosted: number; books: number; honoured: number; returned: number; given: number; fund: number }
export function legacyOf(state: SchoolState): Legacy {
  const experts = new Set(state.summit.experts.flatMap((e) => e.alumniId ?? [])).size;
  return {
    years: state.counters.academicYearsCompleted, cohorts: state.counters.cohorts.length, graduates: state.alumni.filter((a) => a.passed).length, direct: state.alumni.filter((a) => a.admitted?.via === 'tuyen_thang').length,
    abroad: state.summit.abroad.length, hosted: state.summit.hosts.filter((h) => h.done).length, books: state.summit.books.filter((b) => b.done).length, honoured: Object.keys(state.summit.honoured).length,
    returned: state.teachers.filter((t) => t.alumniYear !== undefined).length + experts, given: state.alumni.reduce((n, a) => n + a.donatedTotal, 0), fund: state.alumniFund.balance,
  };
}
