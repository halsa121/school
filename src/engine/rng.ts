import type { SchoolState } from '../types';

/** Bộ sinh số ngẫu nhiên có hạt giống (mulberry32), cho phép tái tạo đúng một đợt hồ sơ. */
export class Rng {
  private state: number;

  constructor(seed: number) {
    this.state = seed >>> 0;
  }

  next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Số nguyên trong đoạn [min, max]. */
  int(min: number, max: number): number {
    return min + Math.floor(this.next() * (max - min + 1));
  }

  range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  chance(probability: number): boolean {
    return this.next() < probability;
  }

  pick<T>(items: readonly T[]): T {
    if (items.length === 0) throw new Error('Rng.pick: mảng rỗng');
    return items[Math.floor(this.next() * items.length)] as T;
  }

  weighted<T extends { weight: number }>(items: readonly T[]): T {
    const total = items.reduce((sum, item) => sum + item.weight, 0);
    let roll = this.next() * total;
    for (const item of items) {
      roll -= item.weight;
      if (roll < 0) return item;
    }
    return items[items.length - 1] as T;
  }

  shuffle<T>(items: readonly T[]): T[] {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [out[i], out[j]] = [out[j] as T, out[i] as T];
    }
    return out;
  }
}

export function randomSeed(): number {
  return Math.floor(Math.random() * 900_000) + 100_000;
}

/** Bộ số ngẫu nhiên riêng cho một việc trong ngày; cùng trường, cùng ngày, cùng việc thì cùng kết quả. */
export const newRng = (state: Pick<SchoolState, 'seed' | 'date'>, salt: number): Rng => new Rng((state.seed ^ Number(state.date.replaceAll('-', '')) ^ (salt * 2_654_435)) >>> 0);
