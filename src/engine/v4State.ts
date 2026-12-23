import { isSociety } from '../data/societies';
import { isHall, isRank } from '../data/campus';
import { freshCampus } from './campusCore';
import type { Campus, DeedId, DormRoom, DormSite, Land, SchoolBus, SchoolState, Society, SocietyId } from '../types';

/** Những phần chỉ có từ Bản 4: câu lạc bộ, khu Ký túc xá, đội tuyển, quỹ học bổng. */
export type V4State = Pick<SchoolState, 'societies' | 'deeds' | 'foodFault' | 'campus'>;
export const freshV4 = (): V4State => ({ societies: {}, deeds: {}, foodFault: null, campus: freshCampus() });

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const list = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const text = (v: unknown): string | null => (typeof v === 'string' && v ? v : null);

/** Việc đã làm của trường cũ, suy từ nhật ký sự kiện, sổ giao lưu và sổ lao động. */
const PAST: Readonly<Record<string, DeedId>> = { dien_tap_pccc: 'suc_khoe', kham_suc_khoe: 'suc_khoe', hoi_cho_am_thuc: 'hoi_cho', giao_luu_truc_tuyen: 'truc_tuyen', ung_ho_bao_lu: 'lao_dong' };
export const deedOfEvent = (eventId: string, choiceId: string): DeedId | null => (choiceId === 'khong' ? null : PAST[eventId] ?? null);
type OldSchool = Partial<Pick<SchoolState, 'societies' | 'deeds' | 'foodFault' | 'campus' | 'eventLog' | 'matches' | 'labour' | 'emulation' | 'counters'>>;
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
const count = (v: unknown, max: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.round(v))) : 0);
const rows = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.filter(isObject) : []);
function cleanDorm(raw: unknown, date: string): DormSite | undefined {
  if (!isObject(raw)) return undefined;
  const rooms = rows(raw.rooms).flatMap((r): DormRoom[] => { const id = text(r.id), { rank } = r; return id && isRank(rank) ? [{ id, floor: Math.max(2, count(r.floor, 9)), slot: Math.max(1, count(r.slot, 9)), rank }] : []; });
  const baths = Object.fromEntries(Object.entries(isObject(raw.baths) ? raw.baths : {}).map(([f, lv]) => [Number(f), count(lv, 10)])), halls: DormSite['halls'] = {};
  if (isObject(raw.halls)) for (const [id, lv] of Object.entries(raw.halls)) if (isHall(id)) halls[id] = count(lv, 10);
  return { openedOn: text(raw.openedOn) ?? date, rooms, baths, halls };
}
function cleanCampus(raw: unknown, date: string): Campus {
  if (!isObject(raw)) return freshCampus();
  const lands = rows(raw.lands).flatMap((l): Land[] => { const id = text(l.id), dorm = cleanDorm(l.dorm, date); return id ? [{ id, kind: l.kind === 'xa' ? 'xa' : 'gan', ward: count(l.ward, 9999), name: text(l.name) ?? 'Mảnh đất của trường', price: typeof l.price === 'number' ? l.price : 0, boughtOn: text(l.boughtOn) ?? date, ...(dorm ? { dorm } : {}) }] : []; });
  const buses = rows(raw.buses).flatMap((b): SchoolBus[] => { const id = text(b.id); return id ? [{ id, seats: b.seats === 45 ? 45 : 29, boughtOn: text(b.boughtOn) ?? date }] : []; });
  const log = rows(raw.log).flatMap((l): Campus['log'] => { const t = text(l.text), on = text(l.date), site = text(l.site); return t && on && site ? [{ date: on, site, text: t, tone: l.tone === 'tot' || l.tone === 'xau' ? l.tone : 'trung_tinh' }] : []; });
  return { lands, buses, aid: raw.aid === 'du' || raw.aid === 'mien' ? raw.aid : 'giam', thanks: typeof raw.thanks === 'number' ? raw.thanks : 0, log };
}
/** Bổ sung phần Bản 4 cho bản lưu, bỏ những mục hỏng. */
export function upgradeV4(school: OldSchool & Pick<SchoolState, 'date'>): V4State {
  const societies: Partial<Record<SocietyId, Society>> = {};
  if (isObject(school.societies)) for (const [id, raw] of Object.entries(school.societies)) { const s = cleanSociety(raw, school.date); if (s && isSociety(id)) societies[id] = s; }
  return { societies, deeds: isObject(school.deeds) ? school.deeds : pastDeeds(school), foodFault: school.foodFault === undefined ? pastFault(school) : text(school.foodFault), campus: cleanCampus(school.campus, school.date) };
}
