import { isSociety } from '../data/societies';
import type { DeedId, SchoolState, Society, SocietyId } from '../types';

/** Những phần chỉ có từ Bản 4: câu lạc bộ, khu Ký túc xá, đội tuyển, quỹ học bổng. */
export type V4State = Pick<SchoolState, 'societies' | 'deeds' | 'foodFault'>;
export const freshV4 = (): V4State => ({ societies: {}, deeds: {}, foodFault: null });

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const list = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const text = (v: unknown): string | null => (typeof v === 'string' && v ? v : null);

/** Việc đã làm của trường cũ, suy từ nhật ký sự kiện, sổ giao lưu và sổ lao động. */
const PAST: Readonly<Record<string, DeedId>> = { dien_tap_pccc: 'suc_khoe', kham_suc_khoe: 'suc_khoe', hoi_cho_am_thuc: 'hoi_cho', giao_luu_truc_tuyen: 'truc_tuyen', ung_ho_bao_lu: 'lao_dong' };
export const deedOfEvent = (eventId: string, choiceId: string): DeedId | null => (choiceId === 'khong' ? null : PAST[eventId] ?? null);
type OldSchool = Partial<Pick<SchoolState, 'societies' | 'deeds' | 'foodFault' | 'eventLog' | 'matches' | 'labour' | 'emulation' | 'counters'>>;
function pastDeeds(school: OldSchool): V4State['deeds'] {
  const out: Partial<Record<DeedId, number>> = {}, add = (id: DeedId, n = 1) => { if (n > 0) out[id] = (out[id] ?? 0) + n; };
  for (const e of Array.isArray(school.eventLog) ? school.eventLog : []) { const id = PAST[e.eventId]; if (id && !/^Hẹn dịp khác/.test(e.choice)) add(id); }
  for (const m of Array.isArray(school.matches) ? school.matches : []) { if (m.kind === 'van_nghe') add('van_nghe'); if (m.kind === 'chuong_vang' && m.won) add('chuong_vang'); }
  if (isObject(school.labour)) add('lao_dong', Object.keys(isObject(school.labour.turns) ? school.labour.turns : {}).length);
  add('tuan_sach', school.emulation?.lastSummary?.clean?.length ? 1 : 0);
  // Trường mở từ Cấp 10 đã qua nhiều mùa xuân: hội chợ gói bánh chưng năm nào cũng có.
  if ((school.counters?.academicYearsCompleted ?? 0) > 0) add('hoi_cho');
  return out;
}
const pastFault = (school: OldSchool): string | null => (Array.isArray(school.eventLog) ? school.eventLog.find((e) => e.eventId === 'thanh_tra_an_toan')?.date : undefined) ?? null;

function cleanSociety(raw: unknown, date: string): Society | null {
  if (!isObject(raw)) return null;
  const budget = raw.budget === 'gon' || raw.budget === 'rong' ? raw.budget : 'vua';
  return { since: text(raw.since) ?? date, advisorId: text(raw.advisorId), leaderId: text(raw.leaderId), members: list(raw.members), budget, paused: list(raw.paused), steadySince: text(raw.steadySince), sessions: typeof raw.sessions === 'number' ? raw.sessions : 0 };
}
/** Bổ sung phần Bản 4 cho bản lưu, bỏ những mục hỏng. */
export function upgradeV4(school: OldSchool & Pick<SchoolState, 'date'>): V4State {
  const societies: Partial<Record<SocietyId, Society>> = {};
  if (isObject(school.societies)) for (const [id, raw] of Object.entries(school.societies)) { const s = cleanSociety(raw, school.date); if (s && isSociety(id)) societies[id] = s; }
  return { societies, deeds: isObject(school.deeds) ? school.deeds : pastDeeds(school), foodFault: school.foodFault === undefined ? pastFault(school) : text(school.foodFault) };
}
