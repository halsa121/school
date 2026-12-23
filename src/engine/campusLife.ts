import type { FeedItem, SchoolState, Student } from '../types';
import { clamp } from '../utils/format';
import { spend } from './actions';
import { C, bestHall, berthOf, campusBudget, campusSalt, hallLevel, hallLoad, homesickDays, keeperOf, matesIn, nightOrder, onCampus, residentsOf, rollOf, siteBeds, siteById, sitesOf, stranded, bathLoad, type Site } from './campusCore';
import { leaveDorm } from './campus';
import { DORM_RANKS } from '../data/campus';
import { postNotice } from './eventsEngine';
import { hashId } from './hash';
import { noticeStudy } from './insight';
import { livesFar } from './place';
import { newRng } from './rng';
import { entriesOn, weekdayIndex } from './timetable';
import { addDays } from '../utils/date';

type Note = SchoolState['campus']['log'][number];
const FLOOR_CONDUCT = (DORM_RANKS[0]?.conduct ?? 45) - 8;

/** Kỳ nghỉ dài thì cả khu về quê, đêm không có ai. */
export const campusEmpty = (state: Pick<SchoolState, 'date'>, kind: string): boolean => kind === 'summer' || entriesOn(state.date).some((e) => e.id === 'tet_nguyen_dan');

/** Đêm trong khu: tự học, kết thân, và vài chuyện sau giờ giới nghiêm 22:00. Mỗi ngày tính một lần lúc khép ngày. */
export function campusNight(state: SchoolState, kind: string): { state: SchoolState; feed: FeedItem[] } {
  if (rollOf(state).total === 0 || campusEmpty(state, kind)) return { state, feed: [] };
  const feed: FeedItem[] = [], log: Note[] = [], sites = new Map(sitesOf(state).map((s) => [s.land.id, s])), keeper = keeperOf(state);
  const order = new Map([...sites].map(([id, s]) => [id, nightOrder(state, s.dorm)])), room = new Map([...sites].map(([id, s]) => [id, studyRoom(state, s)]));
  const ill: Student[] = [], sneaks: Student[] = [], fights = new Map<string, string>();
  const roll = (s: Student, n: number) => hashId(s.id + state.date, campusSalt(n));
  for (const s of state.students) {
    const berth = berthOf(state, s);
    if (!berth) continue;
    const { site, rank } = berth, calm = 1 - (order.get(site.land.id) ?? 0), wild = s.conduct < 60 ? 2 : s.conduct < 75 ? 1 : 0.4;
    if (roll(s, 5) < C.ill * rank.sick) ill.push(s);
    // Thèm quà vặt đêm: có tạp hóa, có tủ lạnh trong phòng thì chẳng cần trèo rào.
    const shop = hallLevel(site.dorm, 'tap_hoa');
    if (roll(s, 6) < C.sneak * calm * wild * (shop > 0 ? 0.7 - shop * 0.04 : 1) * (rank.beds <= 2 ? 0.5 : 1)) sneaks.push(s);
    if (rank.beds > 1 && roll(s, 7) < C.quarrel * calm * (rank.beds >= 8 ? 1.3 : 0.8)) { const mate = matesIn(state, site.land.id, berth.room.id).find((m) => m.id !== s.id); if (mate && !fights.has(mate.id)) fights.set(s.id, mate.id); }
  }
  const sick = new Set(ill.map((s) => s.id)), out = new Set(sneaks.map((s) => s.id)), foes = new Map([...fights].flatMap(([a, b]) => [[a, b], [b, a]] as [string, string][]));
  const until = addDays(state.date, C.restDays), night = weekdayIndex(state.date) >= 5;
  const students = state.students.map((s): Student => {
    const berth = berthOf(state, s);
    if (!berth) return s;
    const { site, rank } = berth, study = room.get(site.land.id) ?? 0;
    // Tự học buổi tối kéo môn yếu nhất; học nhóm ở phòng chung giúp phòng đông bù lại chỗ ồn.
    const weakest = s.mastery.indexOf(Math.min(...s.mastery)), shared = roll(s, 8) < 0.5, gain = C.lift * rank.study * (shared ? 1 + study : 1) * (night ? 0.7 : 1), low = s.mastery[weakest] ?? 0;
    const mastery = low < C.ceiling ? s.mastery.map((m, i) => (i === weakest ? Math.min(C.ceiling, m + gain) : m)) : s.mastery;
    const mates = matesIn(state, site.land.id, berth.room.id), foe = foes.get(s.id), known = new Set(s.friends.map((f) => f.studentId));
    // Cùng phòng thì thân dần; ở một mình thì quen bạn qua các khu chung.
    let friends = s.friends;
    if (rank.bond > 0 || foe) {
      const near = new Set(mates.map((m) => m.id));
      friends = friends.map((f) => (f.studentId === foe ? { ...f, affinity: f.affinity - 7 } : near.has(f.studentId) ? { ...f, affinity: Math.min(100, f.affinity + rank.bond * (f.affinity > 80 ? 0.5 : 1)) } : f));
      if (friends.length < 26) { const fresh = mates.find((m) => m.id !== s.id && !known.has(m.id)); if (fresh) friends = [...friends, { studentId: fresh.id, affinity: 12 }]; }
    }
    const social = Math.max(hallLevel(site.dorm, 'tu_hoc'), hallLevel(site.dorm, 'sinh_hoat'), hallLevel(site.dorm, 'san'));
    if (social > 0 && friends.length < 26 && roll(s, 9) < 0.02 + social * 0.004) {
      const others = residentsOf(state, site.land.id), pal = others[Math.floor(roll(s, 10) * others.length)];
      if (pal && pal.id !== s.id && !friends.some((f) => f.studentId === pal.id)) friends = [...friends, { studentId: pal.id, affinity: 10 }];
    }
    let next: Student = { ...s, mastery, friends };
    if (study > 0 && shared && s.insight.stage < 2) next = noticeStudy(next, weakest, C.insight * study);
    if (sick.has(s.id)) next = hallLevel(site.dorm, 'truc') > 0 ? next : { ...next, restUntil: until };
    if (out.has(s.id)) next = { ...next, conduct: clamp(next.conduct - C.sneakConduct, 0, 100), notes: [{ date: state.date, text: 'Trốn ra ngoài mua đồ ăn đêm, về muộn sau giờ giới nghiêm.', tone: 'xau' as const }, ...next.notes].slice(0, 40) };
    return next;
  });
  let next: SchoolState = { ...state, students };
  for (const site of sites.values()) {
    const here = (list: readonly Student[]) => list.filter((s) => s.lodging?.site === site.land.id), add = (text: string, tone: Note['tone']) => log.push({ date: state.date, site: site.land.id, text, tone });
    const sickHere = here(ill), late = here(sneaks);
    if (sickHere[0]) add(hallLevel(site.dorm, 'truc') > 0 ? `${sickHere.length === 1 ? sickHere[0].fullName : `${sickHere.length} em`} sốt nhẹ, đau bụng nửa đêm, Phòng Trực cho thuốc kịp.` : `${sickHere.length === 1 ? sickHere[0].fullName : `${sickHere.length} em`} ốm nửa đêm mà không có Phòng Trực, phải nghỉ học.`, hallLevel(site.dorm, 'truc') > 0 ? 'trung_tinh' : 'xau');
    if (late[0]) add(keeper ? `22:00 điểm danh, ${keeper.fullName} phát hiện ${late.length} em trốn ra ngoài mua đồ.` : `${late.length} em trốn ra ngoài mua đồ ban đêm.`, 'xau');
  }
  if (fights.size > 0) { const [a] = fights.keys(), s = state.students.find((x) => x.id === a); if (s?.lodging?.site) log.push({ date: state.date, site: s.lodging.site, text: `Phòng ${s.lodging.room ?? ''} cãi nhau chuyện tắt đèn.`, tone: 'xau' }); }
  const bad = log.find((l) => l.tone === 'xau');
  if (bad) feed.push({ icon: 'nguoi', text: `${siteById(state, bad.site)?.name ?? 'Ký túc xá'}: ${bad.text}`, tone: 'xau' });
  if (log.length > 0) next = { ...next, campus: { ...next.campus, log: [...log, ...next.campus.log].slice(0, 24) } };
  return { state: next, feed };
}
/** Phòng Tự học chung giúp thêm bao nhiêu phần, đã trừ lúc quá đông. */
const studyRoom = (state: SchoolState, site: Site): number => { const lv = hallLevel(site.dorm, 'tu_hoc'); return lv === 0 ? 0 : (0.1 + lv * 0.04) / Math.max(1, hallLoad(state, site, 'tu_hoc')); };

/** Đầu ngày: rà soát chỗ ở, mấy em vi phạm nhiều lần phải rời khu. */
export function campusMorning(state: SchoolState): { state: SchoolState; feed: FeedItem[] } {
  if (rollOf(state).total === 0) return { state, feed: [] };
  const gone = new Set(state.students.filter((s) => onCampus(s) && (s.classId === null || !berthOf(state, s) || s.conduct < FLOOR_CONDUCT)).map((s) => s.id));
  if (gone.size === 0) return { state, feed: [] };
  const students = state.students.map((s) => (gone.has(s.id) ? leaveDorm(state, s, livesFar(state.place, s.hometown), berthOf(state, s) ? 'Vi phạm nội quy Ký túc xá nhiều lần, phải rời khu nội trú.' : 'Phòng ở không còn, phải rời khu nội trú.', 'xau') : s));
  return { state: { ...state, students }, feed: [{ icon: 'nguoi', text: `${gone.size} em phải rời Ký túc xá.`, tone: 'xau' }] };
}
/** Sáng ngày học: xe buýt thiếu chỗ, phòng tắm chật thì nhiều em tới lớp muộn, chuyện lan lên Góc tâm sự. */
export function campusRush(state: SchoolState): { state: SchoolState; feed: FeedItem[] } {
  if (rollOf(state).total === 0) return { state, feed: [] };
  const missed = state.students.filter((s) => onCampus(s) && stranded(state, s)), feed: FeedItem[] = [];
  if (missed[0]) {
    feed.push({ icon: 'nguoi', text: `${missed.length} em Ký túc xá lỡ chuyến xe buýt vì thiếu chỗ.`, tone: 'xau' });
    const next = hashId(state.date, campusSalt(11)) < 0.3 ? postNotice(state, 'ktx_thieu_xe', newRng(state, 75), { studentId: missed[0].id }) : state;
    return { state: { ...next, happiness: clamp(next.happiness - Math.min(0.5, missed.length * 0.02), 0, 100) }, feed };
  }
  const roll = hashId(state.date, campusSalt(12));
  if (roll > 0.06) return { state, feed };
  const pick = (test: (s: Student) => boolean) => state.students.find((s) => onCampus(s) && test(s));
  const queue = pick((s) => { const b = berthOf(state, s); return b !== null && b.rank.sharedBath && bathLoad(state, b.site, b.room.floor) > 1.15; });
  if (queue) return { state: postNotice(state, 'ktx_xep_hang', newRng(state, 75), { studentId: queue.id }), feed };
  const homesick = pick((s) => homesickDays(state, s) > 0), happy = pick((s) => (s.lodging?.aid ?? null) !== null) ?? pick(() => true);
  return { state: roll < 0.03 && homesick ? postNotice(state, 'ktx_nho_nha', newRng(state, 75), { studentId: homesick.id }) : happy ? postNotice(state, bestHall(state, 'tu_hoc') > 0 && roll < 0.045 ? 'ktx_tu_hoc' : 'ktx_dem', newRng(state, 75), { studentId: happy.id }) : state, feed };
}
/** Mùng 1: thu phí nội trú, tiền tạp hóa. Ngày trả lương: chi vận hành, bếp ăn, xe buýt. */
export function campusIncome(state: SchoolState): SchoolState {
  const b = campusBudget(state);
  let next = state;
  if (b.fees > 0) next = spend(next, 'hoc_phi', 'Phí nội trú Ký túc xá', -b.fees);
  if (b.shop > 0) next = spend(next, 'can_tin', 'Quầy Tạp hóa Ký túc xá', -b.shop);
  return next;
}
export function campusCosts(state: SchoolState, kind: string): { state: SchoolState; total: number } {
  const b = campusBudget(state), rest = kind === 'summer' ? 0.35 : 1, rooms = Math.round((b.rooms * rest) / 1000) * 1000, food = kind === 'summer' ? 0 : b.food, buses = Math.round((b.buses * rest) / 1000) * 1000;
  let next = state;
  if (rooms > 0) next = spend(next, 'bao_tri', 'Điện nước, bảo trì Ký túc xá', rooms);
  if (food > 0) next = spend(next, 'bao_tri', 'Bếp ăn Ký túc xá', food);
  if (buses > 0) next = spend(next, 'bao_tri', 'Xăng dầu, bảo dưỡng, lái xe buýt', buses);
  return { state: next, total: rooms + food + buses };
}
export const totalBeds = (state: SchoolState): number => sitesOf(state).reduce((sum, s) => sum + siteBeds(s.dorm), 0);
