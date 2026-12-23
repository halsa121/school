import type { ActiveEvent, ISODate, SchoolState } from '../types';
import { addDays } from '../utils/date';

const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((id, i) => id === b[i]);
/** Đưa một chuyện vào hàng chờ. Cùng một chuyện của cùng những người ấy thì không xếp hai lần. */
export function enqueueEvent(state: SchoolState, active: ActiveEvent, cooldownDays: number): SchoolState {
  if (state.eventQueue.some((q) => q.eventId === active.eventId && same(q.studentIds, active.studentIds) && same(q.teacherIds, active.teacherIds))) return state;
  const eventCooldowns: Record<string, ISODate> = cooldownDays > 0 ? { ...state.eventCooldowns, [active.eventId]: addDays(state.date, cooldownDays) } : state.eventCooldowns;
  return { ...state, eventQueue: [...state.eventQueue, active], eventCooldowns };
}
