import { campusLevel } from './campusCore';
import { GAME_CONFIG } from '../config/gameConfig';
import { ENTRY_TOTAL } from '../data/entry';
import { scaleOf } from '../data/provinceScale';
import type { FeedItem, Ranking, RankingRow, SchoolKind, SchoolState } from '../types';
import { clamp } from '../utils/format';
import { reputationChange, withReputation } from './fame';
import { mean } from './grades';
import { hashId } from './hash';
import { heldRate } from './verdict';
import { activeSocieties } from './societyCore';
import { directRivals, leaders, schoolsIn, type LocalSchool } from './localSchools';
import { getProvince } from './place';
import { bestRoom } from './learning';

export interface Rival { name: string; kind: SchoolKind; reputation: number; average: number; prizes: number; graduation: number; /** Điểm sàn, thang tổng ba môn 30 điểm. */ cutoff: number }
type Here = Pick<SchoolState, 'place' | 'seed'>;
const R = GAME_CONFIG.region;

/** Khoảng mạnh yếu của từng loại hình, 0–1. */
const RANGE: Readonly<Record<SchoolKind, readonly [number, number]>> = { chuyen: [0.86, 0.98], top: [0.62, 0.84], cong_lap: [0.08, 0.6], tu_thuc: [0.05, 0.72] };
/** Sức mạnh của một trường trong năm; đô thị lớn lên xuống mạnh hơn hẳn. */
function strengthOf(state: Here, s: LocalSchool, year: number): number {
  const { group } = scaleOf(state.place.provinceId), [low, high] = RANGE[s.kind], key = `${state.place.provinceId}|${s.name}`;
  return clamp(low + hashId(key, state.seed & 1023) * (high - low) + (R.lift[group - 1] ?? 0) + (hashId(`${key}${year}`, 77) - 0.5) * (R.swing[group - 1] ?? 0.12) * (s.kind === 'chuyen' ? 0.4 : 1), 0.02, 0.99);
}
const averageOf = (strength: number): number => Math.round((5.5 + strength * 2.7) * 10) / 10;
const prizesOf = (strength: number, key: string): number => Math.round(strength * strength * 13 + hashId(key, 78) * 2);
function detail(state: Here, s: LocalSchool, year: number): Rival {
  const strength = strengthOf(state, s, year), { group } = scaleOf(state.place.provinceId);
  return {
    name: s.name, kind: s.kind, reputation: Math.round(22 + strength * 68), average: averageOf(strength), prizes: prizesOf(strength, `${s.name}${year}`),
    graduation: Math.round(80 + strength * 19), cutoff: Math.round(clamp(4 + strength * 4 + (R.cutoffLift[group - 1] ?? 0) * (s.kind === 'chuyen' ? 0.4 : 1), 2.5, 8.75) * ENTRY_TOTAL / 10 * 4) / 4,
  };
}
/** Các trường gần trường mình vào mùa hè năm `year`. */
export const rivalsOf = (state: Here, year: number): Rival[] => directRivals(state.place).map((s) => detail(state, s, year));
/** Trường Chuyên trong tỉnh hút em giỏi từ mọi nơi, dù ở xa. */
export const magnetsOf = (state: Here, year: number): Rival[] => { const near = directRivals(state.place); return leaders(state.place).filter((s) => s.kind === 'chuyen' && !near.includes(s)).map((s) => detail(state, s, year)); };

/** Số liệu của trường mình trong năm học vừa khép lại vào tháng 6 năm `year`. */
export function ownYear(state: SchoolState, year: number): Omit<RankingRow, 'name' | 'mine' | 'score'> | null {
  const seniors = state.alumni.filter((a) => a.graduationYear === year);
  const records = [...state.students, ...seniors].flatMap((s) => s.records.filter((r) => r.year === year - 1));
  if (records.length === 0) return null;
  const cohort = state.counters.cohorts.find((c) => c.graduationYear === year);
  return { average: Math.round(mean(records.map((r) => r.average)) * 10) / 10, prizes: records.reduce((sum, r) => sum + r.awards.filter((a) => /^(Giải|Huy chương)/.test(a)).length, 0), graduation: cohort ? Math.round(cohort.passRate) : null, held: Math.round(heldRate(records) * 10) / 10 };
}
/** Điểm xếp hạng: điểm trung bình 50, giải Học sinh Giỏi 20, tỉ lệ tốt nghiệp 30 (tính từ mốc 60%), trừ bớt khi nhiều em ở lại lớp. Chưa có khối 12 thì tạm tính tỉ lệ theo điểm trung bình. */
export const rankScore = (r: Pick<RankingRow, 'average' | 'prizes' | 'graduation' | 'held'>): number => Math.round((r.average * 5 + Math.min(r.prizes, 10) * 2 + Math.max(0, (r.graduation ?? clamp(56 + r.average * 5, 0, 96)) - 60) * 0.75 - Math.min(GAME_CONFIG.retake.rankMax, (r.held ?? 0) * GAME_CONFIG.retake.rankCost)) * 10) / 10;

/** Các trường còn lại trong tỉnh chỉ cần một con số tổng mỗi cuối năm. */
const quickScore = (state: Here, s: LocalSchool, year: number): number => { const strength = strengthOf(state, s, year); return rankScore({ average: averageOf(strength), prizes: prizesOf(strength, `${s.name}${year}`), graduation: Math.round(80 + strength * 19) }); };

/** Xếp trường mình trên toàn tỉnh; chỉ những trường gần và trường đầu bảng mới có dòng chi tiết. */
export function rankAmong(state: Here, own: RankingRow, year: number): Ranking {
  const close = directRivals(state.place), shown = [...close, ...leaders(state.place)], names = new Set(shown.map((s) => s.name));
  const listed = shown.map((s) => detail(state, s, year)).map((r): RankingRow => ({ name: r.name, mine: false, kind: r.kind, average: r.average, prizes: r.prizes, graduation: r.graduation, score: rankScore(r) }));
  const mine: RankingRow = { ...own, mine: true, kind: 'tu_thuc', score: rankScore(own) };
  const scores = [...listed.map((r) => r.score), ...schoolsIn(state.place.provinceId).flatMap((s) => (names.has(s.name) ? [] : [quickScore(state, s, year)]))];
  const placeOf = (score: number, me: boolean) => 1 + scores.filter((x) => x > score).length + (!me && mine.score >= score ? 1 : 0);
  const rows = [mine, ...listed].map((r) => ({ ...r, place: placeOf(r.score, r.mine) })).sort((a, b) => b.score - a.score || Number(b.mine) - Number(a.mine));
  return { year, rows, total: scores.length + 1 };
}
export function rankRegion(state: SchoolState, year: number): Ranking | null {
  const own = ownYear(state, year);
  return own ? rankAmong(state, { name: state.name, mine: true, score: 0, ...own }, year) : null;
}
export const myRank = (ranking: Ranking): number => { const at = ranking.rows.findIndex((r) => r.mine); return ranking.rows[at]?.place ?? at + 1; };
export const rankTotal = (ranking: Ranking): number => ranking.total ?? ranking.rows.length;
/** "Hạng 64 / 215 trường tại Hà Nội". */
export const rankText = (state: Pick<SchoolState, 'place'>, ranking: Ranking): string => `Hạng ${myRank(ranking)} / ${rankTotal(ranking)} trường tại ${getProvince(state.place.provinceId).name}`;
/** Bảng cũ chỉ có vài trường: giữ số liệu trường mình, xếp lại trên toàn tỉnh. */
export const upgradeRanking = (state: Here, ranking: Ranking): Ranking => { const own = ranking.rows.find((r) => r.mine); return ranking.total || !own ? ranking : rankAmong(state, own, ranking.year); };

/** Tháng 6: công bố bảng xếp hạng, đứng đầu hoặc tiến lên thì Uy tín nhích theo. */
export function publishRanking(state: SchoolState): { state: SchoolState; feed: FeedItem[] } {
  const ranking = rankRegion(state, Number(state.date.slice(0, 4)));
  if (!ranking) return { state, feed: [] };
  const rank = myRank(ranking), total = rankTotal(ranking), last = state.rankings[0], before = last ? myRank(last) : null, step = Math.max(1, Math.round(total * R.step));
  const moved = before === null ? 0 : before - rank, change = rank === 1 ? R.first : moved >= step ? R.up : moved <= -step ? R.down : 0;
  return {
    state: { ...state, rankings: [ranking, ...state.rankings].slice(0, 6), reputation: withReputation(state, reputationChange(change)) },
    feed: [{ icon: 'le', text: `Bảng xếp hạng Giáo dục: ${rankText(state, ranking)}${before === null ? '' : moved > 0 ? `, tăng ${moved} bậc` : moved < 0 ? `, tụt ${-moved} bậc` : ', giữ nguyên bậc'}.`, tone: moved < 0 ? 'xau' : 'tot' }],
  };
}

// ---------------------------------------------------------------------------
// Sức hút trong mùa tuyển sinh
// ---------------------------------------------------------------------------

export interface Appeal { total: number; parts: readonly { name: string; value: number }[] }
/** Ngoài Uy tín, phụ huynh còn nhìn nhóm chiều, phòng có điều hòa, thầy cô, và Ký túc xá nếu nhà ở xa. */
export function appealOf(state: SchoolState): Appeal {
  const A = R.appeal, { group } = scaleOf(state.place.provinceId), rooms = state.rooms.filter((r) => r.type === 'phong_hoc'), cool = rooms.length ? rooms.filter((r) => r.level >= GAME_CONFIG.cooling.from).length / rooms.length : 0;
  const teaching = state.teachers.length ? mean(state.teachers.map((t) => t.stats.chuyenMon)) : 50, far = group === 4 ? 1.6 : group === 3 ? 1.2 : 1;
  const parts = [
    { name: 'Nhóm chiều, câu lạc bộ', value: state.clubs.length * A.club + Math.min(4, activeSocieties(state).length * 0.5) }, { name: 'Phòng điều hòa', value: cool * A.cooling }, { name: 'Giảng dạy', value: clamp((teaching - 60) * A.teaching, -4, 7) },
    { name: 'Ký túc xá', value: Math.max(bestRoom(state, 'ky_tuc_xa'), campusLevel(state)) > 0 ? A.dorm * far : 0 },
  ].map((p) => ({ ...p, value: Math.round(p.value * 10) / 10 }));
  return { total: Math.round(parts.reduce((sum, p) => sum + p.value, 0) * 10) / 10, parts };
}
/** Uy tín quy đổi khi phụ huynh so trường mình với trường khác: đô thị đòi hỏi nhiều hơn, vùng ít trường dễ giữ em hơn. */
export const pullOf = (state: SchoolState): number => (state.admission?.basis?.reputation ?? state.reputation) + (state.admission?.basis?.appeal ?? appealOf(state).total) + (R.demand[scaleOf(state.place.provinceId).group - 1] ?? 0);
