import { ACADEMY_FOCUS, ACADEMY_WINGS } from '../data/academy';
import { FAMILIES_ELITE, OLD_FAMILIES } from '../data/academyHouses';
import { STORMS_LIST } from '../data/summit';
import { SCORED_SUBJECTS } from '../data/subjects';
import type { Academy, ForeignMentor, Heir, HeirFile, Branch, BranchWing, ChuyenReport, Juniors, JuniorBlock, JuniorGrade, JuniorStar, JuniorTeacher, OlympicSeason, RoomLevel, SchoolState, Summit, FamilyKind } from '../types';

export const freshJuniors = (): Juniors => ({ opened: {}, site: 'chinh', blocks: [], teachers: [], market: { month: '', list: [] }, fee: 'vua', uniform: { thcs: 0, tieu_hoc: 0 }, book: { month: '', fees: 0, service: 0, cost: 0 }, incident: null, lunch: { on: false, meal: 'du_chat', checks: 1 }, routes: [], leavers: null });
export const freshOlympic = (): OlympicSeason => ({ year: 0, held: false, missed: [], seats: [] });
/** Mọi phần chỉ có từ Giai đoạn IV, lúc chưa làm gì. */
export const freshSummit = (name: string, date: string): Summit => ({
  chuyen: { strain: {}, coached: {}, report: null, granted: { amount: 0, count: 0 } }, branch: null, academy: null, olympic: freshOlympic(), experts: [], labFund: 0, names: [{ name, from: date }], identity: null,
  juniors: freshJuniors(), partners: [], exchange: null, camp: 0, abroad: [], counsel: 0, gala: 0, hosts: [], mentoring: [], books: [], honoured: {}, storms: [], jubilees: [], jubileePlan: null, poachedOn: null, gladSince: null, national: { status: 'chua', on: null },
});

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
const obj = (v: unknown): Json => (isObject(v) ? v : {});
const num = (v: unknown, fallback = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const text = (v: unknown): string | null => (typeof v === 'string' && v ? v : null);
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const rows = (v: unknown): Json[] => (Array.isArray(v) ? v.filter(isObject) : []);
const oneOf = <V>(v: unknown, options: readonly V[], fallback: V): V => (options.includes(v as V) ? (v as V) : fallback);
const values = <V>(v: unknown, keep: (x: unknown) => x is V): Record<string, V> => Object.fromEntries(Object.entries(obj(v)).filter((e): e is [string, V] => keep(e[1])));
const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x), isText = (x: unknown): x is string => typeof x === 'string';
/** Giữ những dòng có đủ trường chữ và trường số cần thiết. */
const whole = <T>(v: unknown, texts: readonly (keyof T & string)[], numbers: readonly (keyof T & string)[] = []): T[] => rows(v).filter((r) => texts.every((k) => isText(r[k])) && numbers.every((k) => isNum(r[k]))) as unknown as T[];
const subjectOk = (r: { subject: unknown }): boolean => (SCORED_SUBJECTS as readonly unknown[]).includes(r.subject);
const tenth = (v: unknown): RoomLevel => Math.max(1, Math.min(10, Math.round(num(v, 1)))) as RoomLevel;

function cleanReport(raw: unknown): ChuyenReport | null {
  if (!isObject(raw) || !isText(raw.on)) return null;
  return { on: raw.on, term: raw.term === 2 ? 2 : 1, scholars: strings(raw.scholars), grant: oneOf(raw.grant, ['cho', 'da_trao', 'bo_qua'] as const, 'cho'), cases: rows(raw.cases).flatMap((c) => { const id = text(c.id); return id ? [{ id, reasons: strings(c.reasons), choice: oneOf(c.choice, ['kem', 'chuyen', null] as const, null) }] : []; }) };
}
const WINGS: readonly BranchWing[] = ['phong_hoc', 'chuc_nang', 'san_choi', 'nha_an', 'phong_gv'];
function cleanBranch(raw: unknown, school: Pick<SchoolState, 'campus'>): Branch | null {
  const b = obj(raw), landId = text(b.landId);
  if (!landId || !school.campus.lands.some((l) => l.id === landId)) return null;
  return {
    landId, openedOn: text(b.openedOn) ?? '', aim: oneOf(b.aim, ['giam_tai', 'mui_nhon', 'lien_cap'] as const, 'giam_tai'), wings: Object.fromEntries(WINGS.map((w) => [w, tenth(obj(b.wings)[w])])) as Branch['wings'],
    halls: Math.max(1, Math.min(15, Math.round(num(b.halls, 4)))), classes: strings(b.classes).filter((c) => /^1[0-2]A\d+$/.test(c)) as Branch['classes'], teachers: strings(b.teachers), shuttles: Math.max(0, Math.round(num(b.shuttles))), clubs: oneOf(b.clubs, [0, 1, 2] as const, 0), balance: num(b.balance, 60), cutoff: ((c) => (isNum(c.year) && isNum(c.main) && isNum(c.own) ? { year: c.year, main: c.main, own: c.own } : null))(obj(b.cutoff)), envy: text(b.envy),
  };
}
const cleanStars = (v: unknown): JuniorStar[] => whole<JuniorStar>(v, ['name'], ['average']);
function cleanJuniors(raw: unknown): Juniors {
  const j = obj(raw), fresh = freshJuniors(), opened = values(j.opened, isText), leavers = obj(j.leavers), lunch = obj(j.lunch), market = obj(j.market);
  const grade = (r: { grade: unknown }): boolean => isNum(r.grade) && r.grade >= 1 && r.grade <= 9;
  return {
    opened: { ...(opened.thcs ? { thcs: opened.thcs } : {}), ...(opened.tieu_hoc ? { tieu_hoc: opened.tieu_hoc } : {}) }, site: j.site === 'phan_hieu' ? 'phan_hieu' : 'chinh',
    blocks: rows(j.blocks).filter((b) => grade(b as { grade: unknown })).map((b): JuniorBlock => ({ grade: b.grade as JuniorGrade, pupils: Math.max(0, Math.round(num(b.pupils))), order: num(b.order, 60), quality: num(b.quality, 60), stars: cleanStars(b.stars) })),
    teachers: whole<JuniorTeacher>(j.teachers, ['id', 'name'], ['skill', 'salary', 'grade']).filter(grade), market: { month: text(market.month) ?? '', list: whole<JuniorTeacher>(market.list, ['id', 'name'], ['skill', 'salary', 'grade']).filter(grade) },
    fee: oneOf(j.fee, ['thap', 'vua', 'cao'] as const, fresh.fee), uniform: { thcs: num(obj(j.uniform).thcs), tieu_hoc: num(obj(j.uniform).tieu_hoc) }, book: { month: text(obj(j.book).month) ?? '', fees: num(obj(j.book).fees), service: num(obj(j.book).service), cost: num(obj(j.book).cost) },
    incident: isText(obj(j.incident).on) ? { on: String(obj(j.incident).on), kind: obj(j.incident).kind === 'xe' ? 'xe' : 'an_trua', count: Math.max(1, num(obj(j.incident).count, 1)) } : null, lunch: { on: lunch.on === true, meal: oneOf(lunch.meal, ['tiet_kiem', 'du_chat', 'ngon'] as const, 'du_chat'), checks: oneOf(lunch.checks, [0, 1, 2] as const, 1) },
    routes: rows(j.routes).flatMap((r) => { const id = text(r.id), name = text(r.name); return id && name ? [{ id, name, seats: r.seats === 29 ? 29 as const : 16 as const, minder: r.minder === true }] : []; }),
    leavers: isNum(leavers.year) ? { year: leavers.year, pupils: num(leavers.pupils), quality: num(leavers.quality, 60), stars: cleanStars(leavers.stars) } : null,
  };
}
function cleanOlympic(raw: unknown): OlympicSeason {
  const o = obj(raw);
  return { year: num(o.year), held: o.held === true, missed: whole<OlympicSeason['missed'][number]>(o.missed, ['id', 'subject'], ['score', 'rank']).filter(subjectOk), seats: whole<OlympicSeason['seats'][number]>(o.seats, ['id', 'subject', 'tier'], ['score', 'rank', 'prep']).filter((s) => subjectOk(s) && (s.tier === 'khu_vuc' || s.tier === 'quoc_te')) };
}
const share = (v: unknown, fallback = 50): number => Math.max(0, Math.min(100, num(v, fallback)));
const heirOk = (h: { sex: unknown; grade: unknown; look: unknown; family: unknown }): boolean => (h.sex === 'nam' || h.sex === 'nu') && (h.grade === 10 || h.grade === 11 || h.grade === 12) && isObject(h.look) && isText(h.family) && Object.hasOwn(FAMILIES_ELITE, h.family);
/** Bản lưu cũ còn con lãnh đạo, con nhà ngoại giao: đổi sang nhà làm ăn. */
const rehome = <T extends { family: FamilyKind }>(h: T): T => ({ ...h, family: OLD_FAMILIES[h.family] ?? h.family });
function cleanAcademy(raw: unknown): Academy | null {
  const a = obj(raw), openedOn = text(a.openedOn);
  if (!openedOn) return null;
  const numbers = ['english', 'academic', 'portfolio', 'conduct', 'mood', 'car'] as const, focus = obj(a.focus), market = obj(a.market), book = obj(a.book), uniform = obj(a.uniform), level = (v: unknown): number => Math.max(1, Math.min(5, Math.round(num(v, 1))));
  const streams = Math.max(1, Math.min(3, Math.round(num(a.streams, 1)))) as Academy['streams'], mix = ACADEMY_FOCUS.map((f) => Math.max(0, Math.min(10, Math.round(num(focus[f.id], f.start))))), right = mix.reduce((n, v) => n + v, 0) === 10, mentors = (v: unknown): ForeignMentor[] => whole<ForeignMentor>(v, ['id', 'name', 'sex', 'country', 'field', 'since'], ['skill', 'salary']).filter((m) => ['ngon_ngu', 'hoc_thuat', 'ho_so'].includes(m.field));
  return {
    openedOn, streams, track: oneOf(a.track, ['anh', 'my', 'quoc_te'] as const, 'quoc_te'), wings: Object.fromEntries(ACADEMY_WINGS.map((w) => [w.id, level(obj(a.wings)[w.id])])) as Academy['wings'],
    pupils: whole<Heir>(a.pupils, ['id', 'name', 'sex', 'family', 'dream'], ['grade', 'room', ...numbers]).map(rehome).filter(heirOk).map((h) => ({ ...h, room: Math.max(0, Math.min(streams - 1, Math.round(h.room))) })),
    files: whole<HeirFile>(a.files, ['id', 'name', 'sex', 'family', 'dream'], ['grade', 'gift', ...numbers]).map(rehome).filter(heirOk).map((f) => ({ ...f, pick: oneOf(f.pick, ['cho', 'nhan', 'tu_choi'] as const, 'cho') })),
    staff: mentors(a.staff), market: { month: text(market.month) ?? '', list: mentors(market.list) }, fee: oneOf(a.fee, ['vua', 'cao', 'rat_cao'] as const, 'cao'), focus: Object.fromEntries(ACADEMY_FOCUS.map((f, i) => [f.id, right ? mix[i] : f.start])) as Academy['focus'],
    share: oneOf(a.share, [0, 5, 10] as const, 0), uniform: { cut: oneOf(uniform.cut, ['hoang_gia', 'hoc_gia', 'hai_quan'] as const, 'hoang_gia'), dye: oneOf(uniform.dye, ['do_ruou', 'xanh_rung', 'xanh_dem', 'tim_than'] as const, 'do_ruou') },
    order: share(a.order), favour: share(a.favour), envy: share(a.envy), book: { month: text(book.month) ?? '', fees: num(book.fees), cost: num(book.cost) }, reports: whole<Academy['reports'][number]>(a.reports, [], ['year', 'total', 'top', 'good', 'home']),
    grads: whole<Academy['grads'][number]>(a.grads, ['id', 'name', 'country', 'school'], ['year', 'share']).map((g) => ({ ...g, reasons: strings(g.reasons) })), storyOn: text(a.storyOn), intake: num(a.intake),
  };
}
/** Bổ sung phần Giai đoạn IV cho bản lưu cũ; mục nào hỏng thì bỏ riêng mục đó, phần còn lại của trường giữ nguyên. */
export function upgradeSummit(school: Pick<SchoolState, 'name' | 'date' | 'campus' | 'counters'> & { summit?: unknown }): Summit {
  const s = obj(school.summit), c = obj(s.chuyen), granted = obj(c.granted), identity = obj(s.identity), exchange = obj(s.exchange), national = obj(s.national), names = whole<Summit['names'][number]>(s.names, ['name', 'from']);
  return {
    chuyen: { strain: values(c.strain, isNum), coached: values(c.coached, isText), report: cleanReport(c.report), granted: { amount: num(granted.amount), count: num(granted.count) } },
    branch: cleanBranch(s.branch, school), academy: cleanAcademy(s.academy), olympic: cleanOlympic(s.olympic), experts: whole<Summit['experts'][number]>(s.experts, ['id', 'name', 'title', 'subject', 'from', 'until'], ['skill', 'fee']).filter(subjectOk), labFund: Math.max(0, num(s.labFund)),
    names: names.length > 0 ? names : [{ name: school.name, from: '2026-09-01' }],
    identity: isText(identity.id) ? { id: oneOf(identity.id, ['han_lam', 'hoi_nhap', 'toan_dien'] as const, 'toan_dien'), year: num(identity.year) } : null,
    juniors: cleanJuniors(s.juniors), partners: whole<Summit['partners'][number]>(s.partners, ['id', 'since']), exchange: isText(exchange.partnerId) && isText(exchange.from) && isText(exchange.until) ? { partnerId: exchange.partnerId, from: exchange.from, until: exchange.until, ids: strings(exchange.ids) } : null, camp: num(s.camp),
    counsel: num(s.counsel), gala: num(s.gala),
    abroad: whole<Summit['abroad'][number]>(s.abroad, ['id', 'name', 'country', 'school'], ['year', 'share']).map((a) => ({ ...a, reasons: strings(a.reasons) })),
    hosts: whole<Summit['hosts'][number]>(s.hosts, ['id', 'on'], ['year']), mentoring: whole<Summit['mentoring'][number]>(s.mentoring, ['mentorId', 'mentorName', 'heirId', 'heirName', 'group', 'since'], ['days']),
    books: whole<Summit['books'][number]>(s.books, ['subject', 'authorId', 'author', 'startedOn'], ['days', 'quality']).filter(subjectOk), honoured: values(s.honoured, isText),
    storms: whole<Summit['storms'][number]>(s.storms, ['id', 'on', 'way']).filter((x) => STORMS_LIST.includes(x.id)), jubilees: whole<Summit['jubilees'][number]>(s.jubilees, ['venue', 'relic'], ['age', 'year', 'raised', 'guests']),
    jubileePlan: oneOf(s.jubileePlan, ['lon', 'nho', null] as const, null), poachedOn: text(s.poachedOn), gladSince: text(s.gladSince),
    national: { status: oneOf(national.status, ['chua', 'hen', 'dat', 'truot'] as const, 'chua'), on: text(national.on) },
  };
}
