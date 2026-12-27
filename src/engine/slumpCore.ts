import type { Student } from '../types';

/** Bỏ bê thì em khá, giỏi cũng rớt sâu: phần điểm trên mức 6 mất theo độ nặng của quãng sa sút. */
export const slumpDrop = (s: Pick<Student, 'slump' | 'mastery'>, index: number): number => (s.slump ? s.slump.depth * (1 + Math.max(0, (s.mastery[index] ?? 5) - 6) * 0.2) : 0);
