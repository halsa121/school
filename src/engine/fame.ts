import { GAME_CONFIG } from '../config/gameConfig';
import type { SchoolState } from '../types';
import { clamp } from '../utils/format';

/** Uy tín thật sự thay đổi bao nhiêu từ một việc: được thì ít, mất thì nhiều hơn. Làm tròn tới 0,1. */
export function reputationChange(value: number): number {
  const { gain, loss } = GAME_CONFIG.reputationShare;
  return value === 0 ? 0 : Math.sign(value) * Math.max(0.1, Math.round(Math.abs(value) * (value > 0 ? gain : loss) * 10) / 10);
}
export const withReputation = (state: Pick<SchoolState, 'reputation'>, change: number): number => clamp(state.reputation + change, 0, 100);

/** Truyền miệng lên chậm dần khi đã cao. */
export const spreadWord = (current: number, gain: number): number => clamp(current + gain * (1 - current / 125), 0, 100);
export function contestWord(titles: readonly string[]): number {
  const W = GAME_CONFIG.wordOfMouth;
  return Math.min(W.maxContest, titles.reduce((sum, t) => sum + (/^(Giải Nhất|Huy chương Vàng)/.test(t) ? W.first : /^(Giải Nhì|Huy chương Bạc)/.test(t) ? W.second : 0), 0));
}
export const universityWord = (count: number): number => Math.min(GAME_CONFIG.wordOfMouth.maxUniversity, count * GAME_CONFIG.wordOfMouth.topUniversity);
