import type { SchoolState } from '../types';
import { ensureSeating } from './classLife';
import { dropFromQueue } from './eventQueue';

/** Em đã rời trường thì không còn tên trong câu lạc bộ, đề tài đang làm và chuyện đang chờ. Đề tài đã xong giữ nguyên người làm. */
export function strikeOff(state: SchoolState, gone: ReadonlySet<string>): SchoolState {
  const societies = Object.fromEntries(Object.entries(state.societies).map(([id, s]) => [id, s.members.some((m) => gone.has(m)) || (s.leaderId && gone.has(s.leaderId)) ? { ...s, members: s.members.filter((m) => !gone.has(m)), leaderId: s.leaderId && gone.has(s.leaderId) ? null : s.leaderId } : s])) as SchoolState['societies'];
  const projects = state.research.projects.flatMap((p) => { if (p.stage === 'xong' || !p.members.some((id) => gone.has(id))) return [p]; const members = p.members.filter((id) => !gone.has(id)); return members.length > 0 ? [{ ...p, members }] : []; });
  return { ...state, societies, research: { ...state.research, projects }, eventQueue: dropFromQueue(state.eventQueue, gone) };
}
/** Bản lưu cũ còn ghi tên em đã ra trường trong câu lạc bộ, đề tài đang làm: gỡ một lần khi mở. */
export function strikeStrangers(state: SchoolState): SchoolState {
  const here = new Set(state.students.map((s) => s.id));
  const named = [...Object.values(state.societies).flatMap((s) => [...s.members, ...(s.leaderId ? [s.leaderId] : [])]), ...state.research.projects.flatMap((p) => (p.stage === 'xong' ? [] : p.members))];
  const gone = new Set(named.filter((id) => !here.has(id)));
  return gone.size > 0 ? strikeOff(state, gone) : state;
}
/** Học sinh rời trường giữa chừng: gỡ tên khỏi mọi danh sách đang có em. */
export function withdraw(state: SchoolState, ids: readonly string[]): SchoolState {
  const gone = new Set(ids);
  if (gone.size === 0) return state;
  const stay = (list: readonly string[]) => list.filter((id) => !gone.has(id));
  const next: SchoolState = {
    ...state,
    students: state.students.filter((s) => !gone.has(s.id)).map((s) => (s.friends.some((f) => gone.has(f.studentId)) ? { ...s, friends: s.friends.filter((f) => !gone.has(f.studentId)) } : s)),
    romances: state.romances.filter((r) => !gone.has(r.a) && !gone.has(r.b)),
    nightClasses: state.nightClasses.map((n) => (n.students.some((id) => gone.has(id)) ? { ...n, students: stay(n.students) } : n)),
    duty: Object.fromEntries(Object.entries(state.duty).map(([c, d]) => [c, d ? { ...d, ids: stay(d.ids) } : d])) as SchoolState['duty'],
    teams: { ...state.teams, squads: state.teams.squads.map((q) => (q.entries.some((e) => gone.has(e.id)) ? { ...q, entries: q.entries.filter((e) => !gone.has(e.id)) } : q)) },
    scheduledEvents: state.scheduledEvents.filter((e) => !e.studentIds.some((id) => gone.has(id))),
    life: { ...state.life, staying: state.life.staying.filter((e) => !gone.has(e.id)), retake: state.life.retake && { ...state.life.retake, entries: state.life.retake.entries.filter((e) => !gone.has(e.id)) }, ripples: state.life.ripples.filter((r) => !r.studentId || !gone.has(r.studentId)) },
  };
  return ensureSeating(strikeOff(next, gone));
}
