import { GAME_CONFIG } from '../config/gameConfig';
import type { FeedItem, Ranking, RankingRow, SchoolState } from '../types';
import { clamp } from '../utils/format';
import { reputationChange, withReputation } from './fame';
import { mean } from './grades';
import { hashId } from './hash';
import { placeInfo } from './place';

export interface Rival { name: string; reputation: number; average: number; prizes: number; graduation: number; cutoff: number }

/** Các trường bạn trong vùng vào mùa hè năm `year`. Mỗi trường có nền riêng, mỗi năm lên xuống một chút. */
export function rivalsOf(state: Pick<SchoolState, 'place' | 'seed'>, year: number): Rival[] {
  const { rivals, competition } = placeInfo(state.place);
  return rivals.map((name) => {
    const strength = clamp(0.24 + hashId(name, state.seed & 1023) * 0.56 + competition * 0.03 + (hashId(`${name}${year}`, 77) - 0.5) * 0.14, 0.1, 0.98);
    return {
      name, reputation: Math.round(22 + strength * 68), average: Math.round((5.5 + strength * 2.7) * 10) / 10, prizes: Math.round(strength * strength * 13 + hashId(`${name}${year}`, 78) * 2),
      graduation: Math.round(80 + strength * 19), cutoff: Math.round((4 + strength * 4) * 4) / 4,
    };
  });
}

/** Số liệu của trường mình trong năm học vừa khép lại vào tháng 6 năm `year`. */
export function ownYear(state: SchoolState, year: number): Omit<RankingRow, 'name' | 'mine' | 'score'> | null {
  const seniors = state.alumni.filter((a) => a.graduationYear === year);
  const records = [...state.students, ...seniors].flatMap((s) => s.records.filter((r) => r.year === year - 1));
  if (records.length === 0) return null;
  const cohort = state.counters.cohorts.find((c) => c.graduationYear === year);
  return { average: Math.round(mean(records.map((r) => r.average)) * 10) / 10, prizes: records.reduce((sum, r) => sum + r.awards.filter((a) => /^(Giải|Huy chương)/.test(a)).length, 0), graduation: cohort ? Math.round(cohort.passRate) : null };
}
/** Điểm xếp hạng: điểm trung bình 50, giải Học sinh Giỏi 20, tỉ lệ tốt nghiệp 30 (tính từ mốc 60%). */
export const rankScore = (r: Pick<RankingRow, 'average' | 'prizes' | 'graduation'>): number => Math.round((r.average * 5 + Math.min(r.prizes, 10) * 2 + Math.max(0, (r.graduation ?? 0) - 60) * 0.75) * 10) / 10;

export function rankRegion(state: SchoolState, year: number): Ranking | null {
  const own = ownYear(state, year);
  if (!own) return null;
  const rows = [{ name: state.name, mine: true, ...own }, ...rivalsOf(state, year).map((r) => ({ name: r.name, mine: false, average: r.average, prizes: r.prizes, graduation: r.graduation }))]
    .map((r): RankingRow => ({ ...r, score: rankScore(r) })).sort((a, b) => b.score - a.score || Number(b.mine) - Number(a.mine));
  return { year, rows };
}
export const myRank = (ranking: Ranking): number => ranking.rows.findIndex((r) => r.mine) + 1;

/** Tháng 6: công bố bảng xếp hạng, đứng đầu hoặc tiến lên thì Uy tín nhích theo. */
export function publishRanking(state: SchoolState): { state: SchoolState; feed: FeedItem[] } {
  const ranking = rankRegion(state, Number(state.date.slice(0, 4)));
  if (!ranking) return { state, feed: [] };
  const rank = myRank(ranking), last = state.rankings[0], before = last ? myRank(last) : null, R = GAME_CONFIG.region;
  const change = rank === 1 ? R.first : before !== null && rank < before ? R.up : before !== null && rank > before ? R.down : 0;
  return {
    state: { ...state, rankings: [ranking, ...state.rankings].slice(0, 6), reputation: withReputation(state, reputationChange(change)) },
    feed: [{ icon: 'le', text: `Bảng xếp hạng khu vực: trường đứng thứ ${rank}/${ranking.rows.length}${before === null ? '' : rank < before ? `, tăng ${before - rank} bậc` : rank > before ? `, tụt ${rank - before} bậc` : ', giữ nguyên bậc'}.`, tone: rank === 1 || (before !== null && rank < before) ? 'tot' : rank === ranking.rows.length ? 'xau' : 'trung_tinh' }],
  };
}
