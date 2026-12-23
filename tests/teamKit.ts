import { CONTESTS, type ContestDef } from '../src/data/contests';
import type { ContestId } from '../src/types';

export function getContest(id: ContestId): ContestDef {
  const found = CONTESTS.find((c) => c.id === id);
  if (!found) throw new Error(id);
  return found;
}
