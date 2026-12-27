import { isSociety } from '../data/societies';
import { isHall, isRank } from '../data/campus';
import { MAX_SLOTS, TEAM_KINDS, TEAM_SUBJECTS } from '../data/teams';
import { freshCampus } from './campusCore';
import { getTopic, isStream } from '../data/elite';
import { freshTeams } from './teamCore';
import type { Campus, DeedId, DormRoom, DormSite, Land, Project, SchoolBus, SchoolState, Society, SocietyId, Squad, TeamEntry, TeamKind, TeamSlot, Teams } from '../types';

/** Những phần chỉ có từ Bản 4: câu lạc bộ, khu Ký túc xá, đội tuyển, quỹ học bổng. */
export const freshResearch = (): SchoolState['research'] => ({ year: 0, projects: [] });
export const freshLanguage = (): SchoolState['language'] => ({ open: false, prep: {} });
export type V4State = Pick<SchoolState, 'societies' | 'deeds' | 'foodFault' | 'campus' | 'teams' | 'streams' | 'research' | 'language' | 'alumniFund' | 'inspection'>;
export const freshV4 = (): V4State => ({ societies: {}, deeds: {}, foodFault: null, campus: freshCampus(), teams: freshTeams(), streams: {}, research: freshResearch(), language: freshLanguage(), alumniFund: { balance: 0, log: [] }, inspection: { status: 'chua', on: null } });

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const list = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const text = (v: unknown): string | null => (typeof v === 'string' && v ? v : null);

/** Việc đã làm của trường cũ, suy từ nhật ký sự kiện, sổ giao lưu và sổ lao động. */
const PAST: Readonly<Record<string, DeedId>> = { dien_tap_pccc: 'suc_khoe', kham_suc_khoe: 'suc_khoe', hoi_cho_am_thuc: 'hoi_cho', giao_luu_truc_tuyen: 'truc_tuyen', ung_ho_bao_lu: 'lao_dong' };
export const deedOfEvent = (eventId: string, choiceId: string): DeedId | null => (choiceId === 'khong' ? null : PAST[eventId] ?? null);
type OldSchool = Partial<Pick<SchoolState, 'societies' | 'deeds' | 'foodFault' | 'campus' | 'teams' | 'streams' | 'research' | 'language' | 'alumniFund' | 'inspection' | 'eventLog' | 'matches' | 'labour' | 'emulation' | 'counters'>>;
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
const pickOf = <V>(value: unknown, options: readonly V[], fallback: V): V => (options.includes(value as V) ? (value as V) : fallback);
const num = (v: unknown, fallback = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
/** Bản cũ chỉ ghi số chiều ôn mỗi tuần. */
const OLD_DAYS: Readonly<Record<number, readonly number[]>> = { 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4] };
function cleanSlots(q: Record<string, unknown>): TeamSlot[] {
  if (!Array.isArray(q.slots)) return (OLD_DAYS[num(q.perWeek, 3)] ?? [0, 2, 4]).map((day) => ({ day, half: 'chieu', room: null }));
  return rows(q.slots).slice(0, MAX_SLOTS).map((s): TeamSlot => ({ day: count(s.day, 5), half: s.half === 'toi' ? 'toi' : 'chieu', room: text(s.room) }));
}
function cleanTeams(raw: unknown, date: string): Teams {
  if (!isObject(raw)) return freshTeams();
  const squads = rows(raw.squads).flatMap((q): Squad[] => {
    const id = text(q.id), subject = pickOf(q.subject, TEAM_SUBJECTS, null as never);
    if (!id || !subject || !(TEAM_KINDS as readonly unknown[]).includes(q.kind)) return [];
    const entries = rows(q.entries).flatMap((e): TeamEntry[] => { const who = text(e.id); return who ? [{ id: who, score: num(e.score), status: pickOf(e.status, ['dau', 'du_bi', 'truot'] as const, 'truot'), prep: Math.max(0, Math.min(1, num(e.prep))) }] : []; });
    return [{ id, kind: q.kind as TeamKind, grade: pickOf(q.grade, [10, 11, null] as const, null), subject, year: num(q.year), on: text(q.on) ?? date, quota: count(q.quota, 40), ...(typeof q.province === 'number' ? { province: q.province } : {}), floor: num(q.floor, 15), ...(typeof q.cut === 'number' ? { cut: q.cut } : {}), round: q.round === 2 ? 2 : 1, entries, coachId: text(q.coachId), slots: cleanSlots(q), leave: pickOf(q.leave, [1, 2, 3] as const, 1), sessions: num(q.sessions), ...(q.done === true ? { done: true as const } : {}) }];
  });
  const held = Object.fromEntries(Object.entries(isObject(raw.held) ? raw.held : {}).filter(([k, v]) => (TEAM_KINDS as readonly string[]).includes(k) && typeof v === 'number')) as Teams['held'];
  const makeup = Object.fromEntries(Object.entries(isObject(raw.makeup) ? raw.makeup : {}).filter(([, v]) => typeof v === 'number')) as Teams['makeup'];
  const picks = Object.fromEntries(Object.entries(isObject(raw.picks) ? raw.picks : {}).flatMap(([k, v]) => ((TEAM_KINDS as readonly string[]).includes(k) && Array.isArray(v) ? [[k, TEAM_SUBJECTS.filter((id) => v.includes(id))]] : []))) as Teams['picks'];
  return { squads, held, makeup, tutor: raw.tutor === true, home: text(raw.home), picks };
}
function cleanElite(school: OldSchool): Pick<V4State, 'streams' | 'research' | 'language'> {
  const streams = Object.fromEntries(Object.entries(isObject(school.streams) ? school.streams : {}).filter(([c, id]) => /^1[0-2]A\d+$/.test(c) && isStream(id))) as V4State['streams'];
  const { research, language } = school as { research?: unknown; language?: unknown };
  const projects = rows(isObject(research) ? research.projects : []).flatMap((p): Project[] => { const topicId = text(p.topicId); return topicId && getTopic(topicId) ? [{ topicId, members: list(p.members), guideId: text(p.guideId), progress: Math.max(0, Math.min(1, num(p.progress))), stage: pickOf(p.stage, ['lam', 'quoc_gia', 'quoc_te', 'xong'] as const, 'xong'), results: list(p.results), ...(p.funded === true ? { funded: true as const } : {}) }] : []; });
  const prep = Object.fromEntries(Object.entries(isObject(language) && isObject(language.prep) ? language.prep : {}).filter(([, v]) => typeof v === 'number')) as Record<string, number>;
  return { streams, research: { year: isObject(research) ? num(research.year) : 0, projects }, language: { open: isObject(language) && language.open === true, prep } };
}
function cleanNet(school: OldSchool): Pick<V4State, 'alumniFund' | 'inspection'> {
  const { alumniFund: fund, inspection } = school as { alumniFund?: unknown; inspection?: unknown };
  const log = rows(isObject(fund) ? fund.log : []).flatMap((l) => { const on = text(l.on), what = text(l.text); return on && what ? [{ on, amount: num(l.amount), text: what }] : []; });
  return { alumniFund: { balance: isObject(fund) ? Math.max(0, num(fund.balance)) : 0, log }, inspection: isObject(inspection) ? { status: pickOf(inspection.status, ['chua', 'hen', 'dat', 'truot'] as const, 'chua'), on: text(inspection.on) } : { status: 'chua', on: null } };
}
/** Bổ sung phần Bản 4 cho bản lưu, bỏ những mục hỏng. */
export function upgradeV4(school: OldSchool & Pick<SchoolState, 'date'>): V4State {
  const societies: Partial<Record<SocietyId, Society>> = {};
  if (isObject(school.societies)) for (const [id, raw] of Object.entries(school.societies)) { const s = cleanSociety(raw, school.date); if (s && isSociety(id)) societies[id] = s; }
  return { societies, deeds: isObject(school.deeds) ? school.deeds : pastDeeds(school), foodFault: school.foodFault === undefined ? pastFault(school) : text(school.foodFault), campus: cleanCampus(school.campus, school.date), teams: cleanTeams(school.teams, school.date), ...cleanElite(school), ...cleanNet(school) };
}
