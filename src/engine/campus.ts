import { BATH, BUSES, CAMPUS_LEVEL, DORM_RANKS, MAX_LANDS, PLOT_NAMES, ROOMS_PER_FLOOR, STEP_COST, STEP_LEVEL, hallDef, landDef, rankDef } from '../data/campus';
import { GAME_CONFIG } from '../config/gameConfig';
import { LODGING } from '../data/lodging';
import { scaleOf } from '../data/provinceScale';
import type { Campus, DormAid, DormRank, DormSite, HallId, Land, LandKind, SchoolState, Student } from '../types';
import { formatMillions, formatVND } from '../utils/format';
import { spend, type ActionResult } from './actions';
import { C, berthOf, bathLevel, campusSalt, hallLevel, livingFloors, matesIn, onCampus, siteById, sitesOf, type Site } from './campusCore';
import { addDrive } from './classLife';
import { postNotice } from './eventsEngine';
import { standingOf } from './grades';
import { hashId } from './hash';
import { rents, strapped } from './lodging';
import { inSquad, prizesOf } from './teamCore';
import { academicStartYear } from '../data/calendarVN';
import { getWard, wardKm, wardsOf } from './place';
import { newRng } from './rng';

const fail = (state: SchoolState, message: string): ActionResult => ({ state, ok: false, message });
const withCampus = (state: SchoolState, patch: Partial<Campus>): SchoolState => ({ ...state, campus: { ...state.campus, ...patch } });
const withDorm = (state: SchoolState, landId: string, change: (dorm: DormSite) => DormSite): SchoolState => withCampus(state, { lands: state.campus.lands.map((l) => (l.id === landId && l.dorm ? { ...l, dorm: change(l.dorm) } : l)) });

// ---------------------------------------------------------------------------
// Mua đất
// ---------------------------------------------------------------------------

export interface Plot { id: string; kind: LandKind; ward: number; wardName: string; name: string; price: number; km: number }
const LAND_PRICE = { 1: 1.5, 2: 1.15, 3: 1, 4: 0.8 } as const;
const FAR_KM = [3, 16] as const;
/** Các lô đất đang rao bán năm nay: hai lô gần trường, ba lô ở phường xã lân cận. */
export function plotsFor(state: Pick<SchoolState, 'place' | 'seed' | 'date' | 'campus'>): Plot[] {
  const { place } = state, year = Number(state.date.slice(0, 4)) + (state.date.slice(5) >= '09-01' ? 1 : 0), key = `${state.seed}|${year}`, group = scaleOf(place.provinceId).group;
  const wards = wardsOf(place.provinceId).filter((w) => !w.closed && w.index !== place.ward).map((w) => ({ w, km: wardKm(place.provinceId, place.ward, w.index) })).sort((a, b) => a.km - b.km);
  const ring = wards.filter((x) => x.km >= FAR_KM[0] && x.km <= FAR_KM[1]), around = (ring.length >= 3 ? ring : wards.slice(0, 8)).slice(0, 14);
  const make = (kind: LandKind, i: number, ward: number, wardName: string, km: number): Plot => {
    const id = `${kind}-${year}-${i}`, names = PLOT_NAMES[kind], roll = hashId(`${key}|${id}`, campusSalt(2));
    const away = kind === 'xa' ? Math.max(0.75, 1.15 - km * 0.022) : 1;
    return { id, kind, ward, wardName, name: names[Math.floor(hashId(`${key}|${id}`, campusSalt(3)) * names.length)] ?? names[0] ?? '', km, price: Math.round((landDef(kind).price * LAND_PRICE[group] * (0.88 + roll * 0.28) * away) / 10_000_000) * 10_000_000 };
  };
  const own = getWard(place), out = [0, 1].map((i) => make('gan', i, place.ward, own.fullName, 0));
  const picked = [...around].sort((a, b) => hashId(`${key}|${a.w.index}`, campusSalt(4)) - hashId(`${key}|${b.w.index}`, campusSalt(4))).slice(0, 3);
  picked.forEach((x, i) => out.push(make('xa', i, x.w.index, x.w.fullName, Math.round(x.km * 10) / 10)));
  // Hai lô trùng tên trong cùng một phường thì đổi tên lô sau cho khỏi nhầm.
  if (out[0] && out[1] && out[0].name === out[1].name) { const names = PLOT_NAMES.gan; out[1] = { ...out[1], name: names[(names.indexOf(out[1].name) + 1) % names.length] ?? out[1].name }; }
  return out.filter((p) => !state.campus.lands.some((l) => l.id === p.id));
}
export function landProblem(state: SchoolState, plot: Pick<Plot, 'price'>): string | null {
  if (state.level < CAMPUS_LEVEL) return `Mở khóa ở Cấp ${CAMPUS_LEVEL}.`;
  if (state.campus.lands.length >= MAX_LANDS) return `Trường chỉ giữ được tối đa ${MAX_LANDS} mảnh đất.`;
  return state.fund < plot.price ? 'Quỹ trường không đủ.' : null;
}
export function buyLand(state: SchoolState, plotId: string): ActionResult {
  const plot = plotsFor(state).find((p) => p.id === plotId);
  if (!plot) return fail(state, 'Lô đất này đã có người mua.');
  const problem = landProblem(state, plot);
  if (problem) return fail(state, problem);
  const land: Land = { id: plot.id, kind: plot.kind, ward: plot.ward, name: plot.name, price: plot.price, boughtOn: state.date };
  const paid = spend(state, 'xay_dung', `Mua đất: ${plot.name}, ${plot.wardName}`, plot.price);
  return { state: withCampus(paid, { lands: [...paid.campus.lands, land] }), ok: true, message: `Đã mua ${plot.name} ở ${plot.wardName} với giá ${formatVND(plot.price)}.` };
}
/** Đất chưa dựng gì có thể bán lại, lỗ một phần. */
export function sellLand(state: SchoolState, landId: string): ActionResult {
  const land = state.campus.lands.find((l) => l.id === landId);
  if (!land) return fail(state, 'Không tìm thấy mảnh đất.');
  if (land.dorm) return fail(state, 'Mảnh đất này đang có khu Ký túc xá.');
  if (state.summit.branch?.landId === landId) return fail(state, 'Mảnh đất này đang có Phân hiệu.');
  const back = Math.round((land.price * 0.85) / 1_000_000) * 1_000_000;
  return { state: withCampus(spend(state, 'xay_dung', `Bán lại đất: ${land.name}`, -back), { lands: state.campus.lands.filter((l) => l !== land) }), ok: true, message: `Đã bán lại ${land.name}, thu về ${formatVND(back)}.` };
}
/** Dựng khung nhà, cổng và sân của một khu Ký túc xá. */
export function openSite(state: SchoolState, landId: string): ActionResult {
  const land = state.campus.lands.find((l) => l.id === landId);
  if (!land || land.dorm || state.summit.branch?.landId === landId) return fail(state, 'Mảnh đất này không còn trống.');
  const cost = landDef(land.kind).frame;
  if (state.fund < cost) return fail(state, 'Quỹ trường không đủ.');
  const paid = spend(state, 'xay_dung', `Dựng khu Ký túc xá trên ${land.name}`, cost), dorm: DormSite = { openedOn: state.date, rooms: [], baths: {}, halls: {} };
  const next = withCampus(paid, { lands: paid.campus.lands.map((l) => (l === land ? { ...l, dorm } : l)) }), site = siteById(next, landId);
  return { state: next, ok: true, message: `${site?.name ?? 'Khu Ký túc xá'} đã dựng xong khung nhà.` };
}

// ---------------------------------------------------------------------------
// Xây phòng, nâng bậc
// ---------------------------------------------------------------------------

/** Chỗ trống đầu tiên của một tầng. */
export const freeSlot = (dorm: DormSite, floor: number): number | null => Array.from({ length: ROOMS_PER_FLOOR }, (_, i) => i + 1).find((slot) => !dorm.rooms.some((r) => r.floor === floor && r.slot === slot)) ?? null;
export function roomProblem(state: SchoolState, site: Site, floor: number, rank: DormRank): string | null {
  const def = rankDef(rank);
  if (state.level < def.level) return `Mở khóa ở Cấp ${def.level}.`;
  if (!livingFloors(site.land).includes(floor)) return 'Khu này không có tầng đó.';
  if (freeSlot(site.dorm, floor) === null) return `Tầng ${floor} đã kín phòng.`;
  return state.fund < def.build ? 'Quỹ trường không đủ.' : null;
}
export function buildDormRoom(state: SchoolState, landId: string, floor: number, rank: DormRank, at?: number): ActionResult {
  const site = siteById(state, landId);
  if (!site) return fail(state, 'Mảnh đất này chưa có khu Ký túc xá.');
  const problem = roomProblem(state, site, floor, rank), def = rankDef(rank);
  if (problem) return fail(state, problem);
  const slot = at !== undefined && !site.dorm.rooms.some((r) => r.floor === floor && r.slot === at) ? at : freeSlot(site.dorm, floor);
  if (slot === null) return fail(state, `Tầng ${floor} đã kín phòng.`);
  const paid = spend(state, 'xay_dung', `Phòng Ký túc xá ${def.name}, ${site.name}`, def.build);
  const next = withDorm(paid, landId, (dorm) => ({ ...dorm, rooms: [...dorm.rooms, { id: `${floor}${String(slot).padStart(2, '0')}`, floor, slot, rank }] }));
  const bath = def.sharedBath && bathLevel(site.dorm, floor) === 0;
  return { state: next, ok: true, message: `Đã xây phòng ${floor}${String(slot).padStart(2, '0')} hạng ${def.name}, ${def.beds} giường.${bath ? ` Tầng ${floor} cần thêm Phòng tắm chung.` : ''}` };
}
/** Phá phòng trống để xây hạng khác. */
export function removeDormRoom(state: SchoolState, landId: string, roomId: string): ActionResult {
  const site = siteById(state, landId), room = site?.dorm.rooms.find((r) => r.id === roomId);
  if (!site || !room) return fail(state, 'Không tìm thấy phòng.');
  if (matesIn(state, landId, roomId).length > 0) return fail(state, 'Phòng đang có học sinh ở.');
  const back = Math.round((rankDef(room.rank).build * 0.3) / 1_000_000) * 1_000_000;
  return { state: withDorm(spend(state, 'xay_dung', `Dỡ phòng ${roomId}, ${site.name}`, -back), landId, (dorm) => ({ ...dorm, rooms: dorm.rooms.filter((r) => r.id !== roomId) })), ok: true, message: `Đã dỡ phòng ${roomId}, thu lại ${formatVND(back)}.` };
}
const stepCost = (build: number, level: number): number => Math.round((build * (STEP_COST[level - 1] ?? 1)) / 1_000_000) * 1_000_000;
/** Bậc kế tiếp của một khu chung hay phòng tắm: giá và lý do chưa làm được. */
export function nextStep(state: SchoolState, build: number, level: number): { level: number; cost: number; problem: string | null } | null {
  if (level >= 10) return null;
  const to = level + 1, cost = stepCost(build, to), need = STEP_LEVEL[to - 1] ?? 20;
  return { level: to, cost, problem: state.level < need ? `Cần Cấp trường ${need}.` : state.fund < cost ? 'Quỹ trường không đủ.' : null };
}
export function raiseHall(state: SchoolState, landId: string, id: HallId): ActionResult {
  const site = siteById(state, landId), def = hallDef(id);
  if (!site) return fail(state, 'Mảnh đất này chưa có khu Ký túc xá.');
  const step = nextStep(state, def.build, hallLevel(site.dorm, id));
  if (!step) return fail(state, `${def.name} đã ở bậc cao nhất.`);
  if (step.problem) return fail(state, step.problem);
  const paid = spend(state, 'xay_dung', `${def.name} bậc ${step.level}, ${site.name}`, step.cost);
  return { state: withDorm(paid, landId, (dorm) => ({ ...dorm, halls: { ...dorm.halls, [id]: step.level } })), ok: true, message: step.level === 1 ? `Đã xây ${def.name}.` : `${def.name} lên bậc ${step.level}.` };
}
export function raiseBath(state: SchoolState, landId: string, floor: number): ActionResult {
  const site = siteById(state, landId);
  if (!site || !livingFloors(site.land).includes(floor)) return fail(state, 'Khu này không có tầng đó.');
  const step = nextStep(state, BATH.build, bathLevel(site.dorm, floor));
  if (!step) return fail(state, 'Phòng tắm đã ở bậc cao nhất.');
  if (step.problem) return fail(state, step.problem);
  const paid = spend(state, 'xay_dung', `Phòng tắm chung Tầng ${floor} bậc ${step.level}, ${site.name}`, step.cost);
  return { state: withDorm(paid, landId, (dorm) => ({ ...dorm, baths: { ...dorm.baths, [floor]: step.level } })), ok: true, message: step.level === 1 ? `Đã xây Phòng tắm chung Tầng ${floor}.` : `Phòng tắm chung Tầng ${floor} lên bậc ${step.level}: ${BATH.stage(step.level).toLocaleLowerCase('vi')}.` };
}

// ---------------------------------------------------------------------------
// Xe buýt
// ---------------------------------------------------------------------------

export function buyBus(state: SchoolState, seats: 29 | 45): ActionResult {
  const def = BUSES.find((b) => b.seats === seats);
  if (!def) return fail(state, 'Không có loại xe này.');
  if (state.level < CAMPUS_LEVEL) return fail(state, `Mở khóa ở Cấp ${CAMPUS_LEVEL}.`);
  if (state.campus.buses.length >= 6) return fail(state, 'Bãi xe chỉ đủ chỗ cho 6 xe buýt.');
  if (state.fund < def.price) return fail(state, 'Quỹ trường không đủ.');
  const next = spend(state, 'xay_dung', `Mua ${def.name}`, def.price), id = `buyt-${1 + Math.max(0, ...state.campus.buses.map((b) => Number(b.id.split('-')[1]) || 0))}`;
  return { state: withCampus(next, { buses: [...next.campus.buses, { id, seats, boughtOn: state.date }] }), ok: true, message: `Đã mua ${def.name}.` };
}
export function sellBus(state: SchoolState, id: string): ActionResult {
  const bus = state.campus.buses.find((b) => b.id === id), def = BUSES.find((b) => b.seats === bus?.seats);
  if (!bus || !def) return fail(state, 'Không tìm thấy xe.');
  const back = Math.round((def.price * 0.5) / 1_000_000) * 1_000_000;
  return { state: withCampus(spend(state, 'xay_dung', `Bán lại ${def.name}`, -back), { buses: state.campus.buses.filter((b) => b !== bus) }), ok: true, message: `Đã bán lại ${def.name}, thu về ${formatVND(back)}.` };
}

// ---------------------------------------------------------------------------
// Xét duyệt hồ sơ
// ---------------------------------------------------------------------------

export type Case = 'thu_khoa' | 'xuat_chung' | 'vinh_du' | 'doi_tuyen' | 'kho_khan' | 'khoi_12' | 'xa_nha';
export const CASE_LABEL: Record<Case, string> = { thu_khoa: 'Thủ khoa đầu vào', xuat_chung: 'Tiềm năng nổi bật', vinh_du: 'Quốc gia, Quốc tế', doi_tuyen: 'Đội tuyển', kho_khan: 'Hoàn cảnh khó khăn', khoi_12: 'Khối 12', xa_nha: 'Ở trọ, xa nhà' };
export interface Applicant { student: Student; cases: Case[]; /** Hạng em đăng ký. */ rank: DormRank; /** Được đề nghị suất miễn phí làm học bổng. */ scholar: boolean; ok: boolean; reason: string | null; score: number }
/** Em đang có tên trong một đội tuyển, hoặc vừa có giải từ cấp Tỉnh trở lên. */
export const inTeam = (state: SchoolState, s: Student): boolean => inSquad(state, s.id) || prizesOf(s).some((p) => p.contest !== 'truong' && p.contest !== 'quan' && p.year >= academicStartYear(state.date) - 1);
const WANTS: Record<Student['family']['backgroundId'], readonly DormRank[]> = {
  kinh_doanh: ['dac_biet', 'cao_cap', 'tieu_chuan', 'kha'], tri_thuc: ['tieu_chuan', 'kha', 'cao_cap'], binh_di: ['kha', 'pho_thong', 'tieu_chuan'], vuot_kho: ['pho_thong', 'kha'], tu_lap: ['pho_thong', 'kha'],
};
export const freeBeds = (state: SchoolState, site: Site, rank?: DormRank): number => site.dorm.rooms.filter((r) => !rank || r.rank === rank).reduce((sum, r) => sum + rankDef(r.rank).beds - matesIn(state, site.land.id, r.id).length, 0);
/** Phòng còn nhận được em này: chưa ai ở, hoặc toàn bạn cùng giới. Ưu tiên phòng có bạn cùng lớp, cùng khối. */
export function roomFor(state: SchoolState, s: Student, rank: DormRank): { site: Site; roomId: string } | null {
  let best: { site: Site; roomId: string; score: number } | null = null;
  for (const site of sitesOf(state)) for (const room of site.dorm.rooms) {
    if (room.rank !== rank) continue;
    const mates = matesIn(state, site.land.id, room.id);
    if (mates.length >= rankDef(rank).beds || mates.some((m) => m.gender !== s.gender)) continue;
    const score = mates.filter((m) => m.classId === s.classId).length * 3 + mates.filter((m) => m.cohort === s.cohort).length + (mates.length > 0 ? 1 : 0) + (site.land.kind === 'gan' ? 0.5 : 0) + (rankDef(rank).sharedBath && bathLevel(site.dorm, room.floor) === 0 ? -4 : 0);
    if (!best || score > best.score) best = { site, roomId: room.id, score };
  }
  return best;
}
const topOfEntry = (s: Student): boolean => s.notes.some((n) => n.text.startsWith('Thủ khoa đầu vào'));
/** Em mang giải Quốc gia về, đang trong đội tuyển Quốc gia, Olympic hay đề tài vào vòng Quốc gia: phòng đơn miễn phí từ khi có hạng Đặc biệt. */
const honoured = (state: SchoolState, s: Student): boolean => state.level >= GAME_CONFIG.summit.chuyen.level && (state.teams.squads.some((q) => q.kind === 'quoc_gia' && !q.done && q.entries.some((e) => e.id === s.id && e.status === 'dau')) || state.summit.olympic.seats.some((x) => x.id === s.id)
  || s.awards.some((a) => /Quốc gia|Quốc tế|châu Á/.test(a.title) && /^(Giải|Huy chương)/.test(a.title)) || state.research.projects.some((p) => p.stage === 'quoc_gia' && p.members.includes(s.id)));
/** Hồ sơ xin ở Ký túc xá, xếp theo thứ tự ưu tiên. */
export function applicants(state: SchoolState): Applicant[] {
  const sites = sitesOf(state);
  if (sites.length === 0) return [];
  const built = new Set(sites.flatMap((s) => s.dorm.rooms.map((r) => r.rank)));
  const out: Applicant[] = [];
  for (const s of state.students) {
    if (s.classId === null || onCampus(s)) continue;
    const star = s.insight.stage === 2 && s.potential.tier === 5, first = topOfEntry(s), team = inTeam(state, s), honour = honoured(state, s), talent = first || star || honour;
    // Em ở gần nhà chỉ nộp đơn khi thuộc diện học bổng; em đang ở trọ thì hầu hết đều muốn vào.
    if (!rents(s) && !talent) continue;
    if (rents(s) && !talent && hashId(s.id, 167) < LODGING.stayOut[s.family.backgroundId]) continue;
    const cases: Case[] = [...(first ? ['thu_khoa' as const] : []), ...(star ? ['xuat_chung' as const] : []), ...(honour ? ['vinh_du' as const] : []), ...(team ? ['doi_tuyen' as const] : []), ...(strapped(s) ? ['kho_khan' as const] : []), ...(s.classId.startsWith('12') ? ['khoi_12' as const] : []), ...(rents(s) ? ['xa_nha' as const] : [])];
    const wants: readonly DormRank[] = talent ? ['dac_biet', 'cao_cap', 'tieu_chuan', 'kha', 'pho_thong'] : strapped(s) ? WANTS.vuot_kho : team || s.classId.startsWith('12') ? [...new Set<DormRank>(['tieu_chuan', ...WANTS[s.family.backgroundId]])] : WANTS[s.family.backgroundId];
    const rank = wants.find((r) => built.has(r) && roomFor(state, s, r)) ?? wants.find((r) => built.has(r)) ?? wants[wants.length - 1] ?? 'pho_thong', def = rankDef(rank);
    const reason = !built.has(rank) ? `Chưa có phòng hạng ${def.name}` : s.conduct < def.conduct ? `Rèn luyện dưới ${def.conduct}` : roomFor(state, s, rank) ? null : 'Hết giường phù hợp';
    const score = (rents(s) ? 40 : 0) + (strapped(s) ? 30 : 0) + (first ? 35 : 0) + (star ? 28 : 0) + (honour ? 30 : 0) + (team ? 14 : 0) + (s.classId.startsWith('12') ? 8 : 0) + s.conduct * 0.1 + standingOf(s).average * 0.6;
    out.push({ student: s, cases, rank, scholar: talent, ok: reason === null, reason, score });
  }
  return out.sort((a, b) => Number(b.ok) - Number(a.ok) || b.score - a.score || (a.student.id < b.student.id ? -1 : 1));
}
const noted = (s: Student, date: string, text: string, tone: 'tot' | 'xau' | 'trung_tinh'): Student => ({ ...s, notes: [{ date, text, tone }, ...s.notes].slice(0, 40) });
/** Mức hỗ trợ phí mặc định khi duyệt: suất học bổng thì miễn, hoàn cảnh khó khăn thì theo nút bật của trường. */
export const defaultAid = (state: Pick<SchoolState, 'campus'>, a: Pick<Applicant, 'cases' | 'scholar'>): DormAid | null => (a.scholar ? 'mien' : a.cases.includes('kho_khan') && state.campus.aid !== 'du' ? state.campus.aid : null);

function moveIn(state: SchoolState, a: Applicant): SchoolState | null {
  const place = roomFor(state, a.student, a.rank);
  if (!place) return null;
  const aid = defaultAid(state, a), rented = rents(a.student), rank = rankDef(a.rank), left = Math.max(0, C.wordMax - state.campus.thanks), word = aid && a.cases.includes('kho_khan') ? Math.min(left, C.word * (aid === 'mien' ? 1 : 0.5)) : 0;
  const text = `${rented ? 'Rời phòng trọ' : 'Dọn'} vào phòng ${place.roomId}, ${place.site.name}, hạng ${rank.name}${aid === 'mien' ? ', được miễn phí nội trú' : aid === 'giam' ? ', được giảm nửa phí nội trú' : ''}.`;
  const students = state.students.map((s) => (s.id === a.student.id ? noted(addDrive({ ...s, lodging: { kind: 'ky_tuc' as const, since: state.date, site: place.site.land.id, room: place.roomId, ...(aid ? { aid } : {}) } }, aid ? 6 : 3, state.date), state.date, text, 'tot') : s));
  return { ...state, students, wordOfMouth: Math.min(100, state.wordOfMouth + word), campus: { ...state.campus, thanks: state.campus.thanks + word } };
}
/** Duyệt một hồ sơ. */
export function admitOne(state: SchoolState, studentId: string): ActionResult {
  const a = applicants(state).find((x) => x.student.id === studentId);
  if (!a) return fail(state, 'Em này không nộp đơn.');
  if (!a.ok) return fail(state, `${a.reason ?? 'Chưa đủ điều kiện'}.`);
  const next = moveIn(state, a);
  return next ? { state: next, ok: true, message: `${a.student.fullName} vào Ký túc xá, hạng ${rankDef(a.rank).name}.` } : fail(state, 'Hết giường phù hợp.');
}
/** Duyệt lần lượt theo thứ tự ưu tiên cho tới khi hết giường. */
export function admitAll(state: SchoolState): ActionResult {
  let next = state, count = 0, rented = 0, firstId: string | undefined;
  for (let guard = 0; guard < 6; guard++) {
    const list = applicants(next).filter((a) => a.ok);
    if (list.length === 0) break;
    for (const a of list) { const moved = moveIn(next, a); if (!moved) continue; next = moved; count++; if (rents(a.student)) { rented++; firstId ??= a.student.id; } }
  }
  if (count === 0) return fail(state, 'Chưa có hồ sơ nào đủ điều kiện và còn giường.');
  return { state: firstId ? postNotice(next, 'ktx_don_vao', newRng(state, 74), { studentId: firstId }) : next, ok: true, message: `Đã duyệt ${count} em vào Ký túc xá${rented > 0 ? `, ${rented} em rời phòng trọ` : ''}.` };
}
export const setAidPolicy = (state: SchoolState, aid: Campus['aid']): ActionResult => ({ state: withCampus(state, { aid }), ok: true, message: aid === 'du' ? 'Hồ sơ khó khăn đóng đủ phí nội trú.' : aid === 'giam' ? 'Hồ sơ khó khăn được giảm nửa phí nội trú.' : 'Hồ sơ khó khăn được miễn phí nội trú.' });
/** Đổi mức phí của một em đang ở. */
export function setAid(state: SchoolState, studentId: string, aid: DormAid | null): ActionResult {
  const s = state.students.find((x) => x.id === studentId);
  if (!s || !berthOf(state, s) || !s.lodging) return fail(state, 'Em này không ở Ký túc xá.');
  const { aid: old, ...rest } = s.lodging, better = (aid === 'mien' ? 2 : aid ? 1 : 0) - (old === 'mien' ? 2 : old ? 1 : 0);
  const changed = addDrive({ ...s, lodging: aid ? { ...rest, aid } : rest }, better * 4, state.date);
  return { state: { ...state, students: state.students.map((x) => (x === s ? changed : x)) }, ok: true, message: `${s.fullName}: ${aid === 'mien' ? 'miễn phí nội trú' : aid === 'giam' ? 'giảm nửa phí nội trú' : 'đóng đủ phí nội trú'}.` };
}
/** Cho một em rời khu nội trú: nhà xa thì ra ở trọ, nhà gần thì về nhà. */
export function leaveDorm(state: SchoolState, s: Student, far: boolean, text: string, tone: 'xau' | 'trung_tinh' = 'trung_tinh'): Student {
  const { lodging: _, ...rest } = s;
  return noted(far ? { ...rest, lodging: { kind: 'o_tro', since: state.date } } : rest, state.date, text, tone);
}
export const priceText = (n: number): string => formatMillions(n);
export { DORM_RANKS };
