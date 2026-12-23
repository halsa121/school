import { sumEffect } from '../data/traits';
import type { ClassId, FeedItem, SchoolState } from '../types';
import { societyPower } from './societyCore';
import { clamp } from '../utils/format';
import { groupByClass, officerPower } from './classLife';
import { reputationChange, withReputation } from './fame';

/** Ba ngày hội mà Lớp phó Văn – Thể – Mỹ lo phần của lớp mình. */
export const FESTIVALS: Readonly<Record<string, string>> = { nha_giao: 'Văn nghệ 20/11', phu_nu: 'Ngày 8/3', hoi_trai: 'Hội trại 26/3' };

/** Điểm phần trình diễn của từng lớp, 0–10. */
export function festivalScores(state: SchoolState): { classId: ClassId; score: number }[] {
  return [...groupByClass(state.students)].map(([classId, mates]) => {
    const lead = officerPower(state, classId, 'lop_pho_van_the', mates);
    const spirit = Math.min(0.6, mates.reduce((sum, s) => sum + sumEffect(s.traits, 'festival', (e) => e.percent), 0) / 100);
    return { classId, score: clamp((2.5 + lead * 3.5) * (1 + spirit) + (state.clubs.includes('van_nghe') ? 1.5 : 0) + societyPower(state, 'am_nhac') * 1.8 + societyPower(state, 'vu_dao') * 0.6, 0, 10) };
  }).sort((a, b) => b.score - a.score);
}

export function holdFestival(state: SchoolState, id: string): { state: SchoolState; feed: FeedItem[] } {
  const scores = festivalScores(state), first = scores[0], name = FESTIVALS[id];
  if (!first || !name) return { state, feed: [] };
  const points = { ...state.emulation.points };
  for (const s of scores) points[s.classId] = (points[s.classId] ?? 0) + Math.round(s.score);
  const mean = scores.reduce((sum, s) => sum + s.score, 0) / scores.length;
  return {
    state: { ...state, emulation: { ...state.emulation, points }, happiness: clamp(state.happiness + mean * 0.35, 0, 100), reputation: withReputation(state, reputationChange(mean * 0.3)) },
    feed: [{ icon: 'le', text: `${name}: lớp ${first.classId} được ${String(Math.round(first.score * 10) / 10).replace('.', ',')} điểm phần trình diễn${scores.length > 1 ? ', cao nhất trường' : ''}.`, tone: first.score >= 5 ? 'tot' : 'trung_tinh' }],
  };
}
