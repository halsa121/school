import { rivalOn } from './localSchools';
import { GAME_CONFIG } from '../config/gameConfig';
import { countsAs } from '../data/rooms';
import type { MatchKind, RoomTypeId, SchoolState } from '../types';
import { clamp } from '../utils/format';
import { groupByClass, officerPower } from './classLife';
import { reputationChange, withReputation } from './fame';
import { mean } from './grades';
import { hashId } from './hash';
import { didDeed, societyPower } from './societyCore';

export const MATCH_EVENTS: Readonly<Record<string, MatchKind>> = { giao_luu_bong_ro: 'bong_ro', giao_luu_van_nghe: 'van_nghe', giao_luu_chuong_vang: 'chuong_vang' };
export const MATCH_NAMES: Record<MatchKind, string> = { bong_ro: 'Bóng rổ giao hữu', van_nghe: 'Hội diễn văn nghệ', chuong_vang: 'Rung chuông vàng liên trường' };
const room = (state: Pick<SchoolState, 'rooms'>, type: RoomTypeId): number => state.rooms.reduce((best, r) => (countsAs(r.type, type) ? Math.max(best, r.level) : best), 0);

/** Đội nhà mạnh tới đâu, 0–1: người có năng khiếu, nhóm chiều, sân bãi, ban cán sự. */
export function teamPower(state: SchoolState, kind: MatchKind): number {
  const has = (...ids: string[]) => Math.min(1, state.students.filter((s) => s.classId && s.traits.some((t) => ids.includes(t))).length / 6);
  if (kind === 'bong_ro') return clamp(has('the_thao') * 0.4 + room(state, 'san_the_duc') * 0.035 + (state.clubs.includes('the_thao') ? 0.2 : 0) + societyPower(state, 'the_thao') * 0.25 + (state.rooms.some((r) => r.type === 'nha_the_chat') ? 0.1 : 0), 0, 1);
  if (kind === 'van_nghe') return clamp(has('da_tai_nghe_thuat', 'dau_tau_phong_trao') * 0.35 + room(state, 'phong_nghe_thuat') * 0.02 + (state.clubs.includes('van_nghe') ? 0.2 : 0) + societyPower(state, 'am_nhac') * 0.22 + societyPower(state, 'vu_dao') * 0.12 + mean([...groupByClass(state.students)].map(([id, mates]) => officerPower(state, id, 'lop_pho_van_the', mates))) * 0.25, 0, 1);
  const best = state.students.filter((s) => s.classId).map((s) => mean(s.mastery)).sort((a, b) => b - a).slice(0, 8);
  return clamp((mean(best) - 5) / 4.5 + societyPower(state, 'co') * 0.1, 0, 1);
}
/** Kết quả đã định từ trước theo sức đội và may rủi trong ngày, nên lời kể luôn khớp với kết quả. */
export const matchWon = (state: SchoolState, kind: MatchKind): boolean => hashId(`${state.name}${state.date}${kind}`, state.seed) < clamp(0.15 + teamPower(state, kind) * 0.75, 0.1, 0.9);
const STORY: Record<MatchKind, readonly [string, string]> = {
  bong_ro: ['Hai giây cuối, quả ném từ giữa sân lọt rổ. Trường mình thắng!', 'Thua sáu điểm, nhưng hai đội khoác vai nhau đi ăn chè.'],
  van_nghe: ['Tiết mục cuối cả khán đài đứng dậy vỗ tay. Trường mình nhất hội diễn!', 'Loa hú đúng đoạn cao trào, cả đội vẫn hát chay tới hết bài.'],
  chuong_vang: ['Câu cuối cùng, bạn trường mình bước lên rung chuông vàng!', 'Trường mình dừng ở câu mười bảy, đáp án đúng bị xóa mất phút chót.'],
};
export const matchStory = (state: SchoolState, eventId: string): string => { const kind = MATCH_EVENTS[eventId]; return kind ? STORY[kind][matchWon(state, kind) ? 0 : 1] : ''; };
export function playMatch(state: SchoolState, kind: MatchKind): SchoolState {
  const won = matchWon(state, kind), F = GAME_CONFIG.friendly;
  return {
    ...state, deeds: kind === 'bong_ro' || (kind === 'chuong_vang' && !won) ? state.deeds : didDeed(state, kind),
    matches: [{ date: state.date, kind, won, rival: rivalOn(state.place, state.date) }, ...state.matches].slice(0, 60),
    happiness: clamp(state.happiness + (won ? F.winJoy : F.loseJoy), 0, 100), reputation: withReputation(state, reputationChange(won ? F.winFame : F.loseFame)),
    students: state.students.map((s) => (s.classId ? { ...s, friends: s.friends.map((f) => (f.affinity > 4 ? { ...f, affinity: Math.min(100, f.affinity + F.bond) } : f)) } : s)),
  };
}
