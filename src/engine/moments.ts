import type { Costume, Pose } from '../art/character';
import type { TaskId, ToolId } from '../data/activities';
import { MOMENTS, type Moment, type MomentId, type MomentNeed, type MomentPlace, type MomentPlayer, type MomentTime } from '../data/moments';
import type { FaceExpression, Room, SchoolState, Student, Teacher } from '../types';
import { isCold, weatherToday } from './weather';
import { finalExamNear } from './timetable';
import { festivalOn } from './festive';
import { diffDays } from '../utils/date';
import type { Rng } from './rng';
import { CLASS_SEATS, LOBBY_SLOT, classroomSeats, floorBaseline, getSlot, roomRect } from './worldLayout';

/** Chỗ và dáng của một người trong cảnh nhỏ; khớp với chỗ đứng của nhân vật. */
export interface MomentSpot {
  x: number; y: number; zone: 'yard' | 'walk' | `room:${string}` | `hall:${number}`; pose: Pose; facing: 1 | -1; task: TaskId;
  prop?: ToolId; hold?: readonly [number, number]; mood?: FaceExpression; still?: number; costume?: Costume; patrol?: readonly [number, number]; shared?: true;
}
/** Khoảng sân đã có người dùng: từ `x0` tới `x1`, quanh vạch chân `y`. */
export interface Ground { x0: number; x1: number; y: number }
export interface MomentScene {
  state: SchoolState; when: MomentTime; wet: boolean; rng: Rng;
  /** Các em đang rảnh, và thầy cô có thể ở lại cùng. */
  pool: readonly Student[]; teachers: readonly Teacher[];
  /** Ai ngồi ghế này ngày thường (khoá là vị trí ghế). */
  owner: ReadonlyMap<string, string>;
  /** Trò chơi, món cảnh trí đã chiếm chỗ trên sân. */
  busy: readonly Ground[];
  /** Nhiều nhất chừng này em. */
  most: number;
  /** Phòng đang có việc riêng, không vào được. */
  closed?: (room: Room) => boolean;
}
const SEATS = classroomSeats(CLASS_SEATS);
export const seatKey = (roomId: string, x: number, y: number): string => `${roomId}:${Math.round(x)}:${Math.round(y)}`;
export const overlaps = (a: Ground, b: Ground): boolean => a.x0 - 16 < b.x1 && b.x0 - 16 < a.x1 && Math.abs(a.y - b.y) < 26;
/** Hai chỗ sát nhau tới mức người này đứng đè lên người kia. */
export const tooClose = (a: { x: number; y: number; zone: string }, b: { x: number; y: number; zone: string }): boolean => a.zone === b.zone && Math.abs(a.x - b.x) < 20 && Math.abs(a.y - b.y) < 14;

/** Trong 10 ngày tới có thi học kỳ. */
const examSoon = (date: string): boolean => {
  const days = finalExamNear(date, 10)?.days ?? [], now = Date.parse(date);
  return days.some((d) => { const gap = (Date.parse(d.date) - now) / 86_400_000; return gap >= 0 && gap <= 10; });
};
const examToday = (date: string): boolean => finalExamNear(date)?.days.some((d) => d.date === date) ?? false;

/** Hôm nay có hợp với cảnh này không. */
export function fits(state: SchoolState, need: MomentNeed | undefined, wet: boolean): boolean {
  switch (need) {
    case undefined: return true;
    case 'mua': return wet;
    case 'kho': return !wet;
    case 'lanh': return isCold(weatherToday(state));
    case 'ngay_thi': return examToday(state.date);
    case 'sap_thi': return examSoon(state.date);
    case 'cuoi_nam': return state.date.slice(5, 7) === '05';
    default: { const f = festivalOn(state.date); return f?.def.id === need && Math.abs(diffDays(state.date, f.day)) <= 1; }
  }
}

interface Site { moment: Moment & { id: MomentId }; room: Room | null; home: string | null; x: number; y: number; zone: MomentSpot['zone'] }
const ROOM_OF: Partial<Record<MomentPlace, Room['type']>> = { thu_vien: 'thu_vien', phong_y_te: 'phong_y_te', phong_nghe_thuat: 'phong_nghe_thuat', phong_doi_tuyen: 'phong_doi_tuyen', phong_doan: 'phong_doan', nha_xe: 'lan_xe' };

/** Mọi chỗ có thể diễn ra một cảnh trong trường này. */
function sitesOf(state: SchoolState, moment: Moment & { id: MomentId }): Site[] {
  const classrooms = state.rooms.filter((r) => r.classId !== null), here = moment.at;
  switch (moment.place) {
    case 'san': return here.map(([x, y]) => ({ moment, room: null, home: null, x, y, zone: 'yard' }));
    case 'cong': return here.map(([x, y]) => ({ moment, room: null, home: null, x, y, zone: 'walk' }));
    case 'sanh': { const { x: left, y: top } = getSlot(LOBBY_SLOT).rect; return here.map(([x, y]) => ({ moment, room: null, home: null, x: left + x, y: top + y, zone: 'hall:1' })); }
    case 'lop': case 'ban': return classrooms.flatMap((room) => { const r = roomRect(room); return here.map(([x, y]): Site => ({ moment, room, home: room.classId, x: moment.place === 'ban' ? x : r.x + x, y: moment.place === 'ban' ? y : r.y + y, zone: `room:${room.id}` })); });
    case 'hanh_lang': return classrooms.filter((r) => getSlot(r.slot).floor > 1).flatMap((room) => { const { floor } = getSlot(room.slot), r = roomRect(room); return here.map(([x, y]): Site => ({ moment, room, home: room.classId, x: r.x + x, y: floorBaseline(floor) + y, zone: `hall:${floor}` })); });
    default: {
      const room = state.rooms.find((r) => r.type === ROOM_OF[moment.place]);
      if (!room) return [];
      const r = roomRect(room);
      return here.map(([x, y]) => ({ moment, room, home: null, x: r.x + x, y: r.y + y, zone: `room:${room.id}` }));
    }
  }
}
function spotFor(site: Site, p: MomentPlayer): MomentSpot {
  let x = site.x + p.dx, y = site.y + p.dy;
  if (site.moment.place === 'ban' && site.room) {
    const rect = roomRect(site.room), seat = SEATS[site.x * 2 + (p.seat ?? 0)] ?? SEATS[0];
    x = rect.x + (seat?.x ?? 0) + p.dx; y = rect.y + (seat?.y ?? 0) + p.dy;
  }
  return {
    x, y, zone: site.zone, pose: p.pose, facing: p.facing, task: site.moment.id, ...(p.tool ? { prop: p.tool } : {}), ...(p.hold ? { hold: p.hold } : {}), ...(p.mood ? { mood: p.mood } : {}),
    ...(p.still !== undefined && p.roam === undefined ? { still: p.still } : {}), ...(p.costume ? { costume: p.costume } : {}), ...(p.roam ? { patrol: [x, x + p.roam] as const } : {}), ...(p.shared ? { shared: true as const } : {}),
  };
}

/** Chọn vài cảnh hợp giờ, hợp trời, rồi giao cho các em đang rảnh. */
export function castMoments(scene: MomentScene): { plan: Map<string, MomentSpot>; ground: Ground[] } {
  const { state, rng, wet, when } = scene, plan = new Map<string, MomentSpot>(), ground: Ground[] = [], perHome = new Map<string, number>(), perMoment = new Map<string, number>();
  const free = new Map(scene.pool.map((s) => [s.id, s])), teachers = [...scene.teachers];
  let left = scene.most;
  // Cảnh kén ngày (thi, mưa, rét, cuối năm) được xét trước vì lâu lâu mới có dịp.
  const sites = MOMENTS.filter((m) => m.when.includes(when) && fits(state, m.needs, wet) && !(wet && m.place === 'san' && m.needs !== 'mua')).flatMap((m) => sitesOf(state, m).map((site) => ({ site, order: rng.next() - (m.needs && m.needs !== 'kho' ? 0.45 : 0) - (site.home === null && when !== 'tan' ? 0.25 : 0) }))).sort((a, b) => a.order - b.order);
  for (const { site } of sites) {
    const { moment } = site, { players } = moment;
    if (players.length > left || (site.room && scene.closed?.(site.room)) || (perMoment.get(moment.id) ?? 0) >= (site.home === null ? 1 : 2)) continue;
    const group = site.home === null ? null : `${site.home}|${moment.place === 'hanh_lang' ? 'ngoai' : 'trong'}`;
    if (group && (perHome.get(group) ?? 0) >= (moment.place === 'hanh_lang' ? 1 : 2)) continue;
    if (moment.teacher && teachers.length === 0) continue;
    const spots = players.map((p) => spotFor(site, p)), all = moment.teacher ? [...spots, spotFor(site, moment.teacher)] : spots;
    if (all.some((s) => [...plan.values()].some((t) => tooClose(s, t)))) continue;
    if (site.zone === 'yard') {
      const xs = spots.flatMap((s) => (s.patrol && s.pose !== 'run' ? [...s.patrol] : [s.x])), box = { x0: Math.min(...xs), x1: Math.max(...xs), y: site.y };
      if ([...scene.busy, ...ground].some((g) => overlaps(g, box))) continue;
    }
    // Ai ngồi bàn nào thì diễn ở bàn đó; bạn đứng cạnh là người cùng lớp. Bàn không có chủ thì để trống.
    const mates = [...free.values()].filter((s) => site.home === null || s.classId === site.home), team: Student[] = [];
    for (const [i, p] of players.entries()) {
      const spot = spots[i];
      if (!spot) break;
      const holder = p.seat !== undefined && p.dx === 0 && site.room ? scene.owner.get(seatKey(site.room.id, spot.x, spot.y)) : undefined;
      const s = p.seat !== undefined && p.dx === 0 ? mates.find((m) => m.id === holder) : rng.shuffle(mates).find((m) => !team.includes(m) && (!p.gender || m.gender === p.gender) && !players.some((q, k) => q.seat !== undefined && q.dx === 0 && site.room && spots[k] && scene.owner.get(seatKey(site.room.id, spots[k].x, spots[k].y)) === m.id));
      if (s) team.push(s);
    }
    if (team.length < players.length) continue;
    team.forEach((s, i) => { const spot = spots[i]; if (spot) plan.set(s.id, spot); free.delete(s.id); });
    if (moment.teacher) { const t = teachers.shift(); if (t) plan.set(t.id, spotFor(site, moment.teacher)); }
    if (site.zone === 'yard') { const xs = spots.map((s) => s.x); ground.push({ x0: Math.min(...xs), x1: Math.max(...xs), y: site.y }); }
    if (group) perHome.set(group, (perHome.get(group) ?? 0) + 1);
    perMoment.set(moment.id, (perMoment.get(moment.id) ?? 0) + 1);
    left -= players.length;
  }
  return { plan, ground };
}
