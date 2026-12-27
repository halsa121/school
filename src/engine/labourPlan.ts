import type { Costume, Pose } from '../art/character';
import type { TaskId, ToolId } from '../data/activities';
import type { ClassId, Room, SchoolState, Student, Teacher } from '../types';
import { hashId } from './hash';
import type { YardChores } from './labour';
import { CLASS_SEATS, DUTY_SPOTS, WORLD, classroomSeats, frameRight, getSlot, hallLine, roomRect } from './worldLayout';

/** Chỗ đứng và phần việc của một người trong buổi lao động. */
export interface LabourSpot {
  x: number; y: number; zone: 'yard' | `room:${string}` | `hall:${number}`;
  pose: Pose; facing: 1 | -1; task: TaskId; prop?: ToolId; still?: number; costume?: Costume;
  patrol?: readonly [number, number]; hold?: readonly [number, number];
}
type Post = Omit<LabourSpot, 'zone' | 'costume'>;

/** Ba đống lá gom giữa sân; bao buộc xong xếp cạnh lối ra cổng. */
export const LEAF_PILES = [{ x: 448, y: 560 }, { x: 640, y: 528 }, { x: 742, y: 606 }] as const;
export const SACK_ROW = { x: 372, y: 632, gap: 20 } as const;

const sweep = (x: number, y: number, facing: 1 | -1 = 1): Post => ({ x, y, pose: 'sweep', facing, task: 'quet_san', patrol: [x - 26, x + 34] });
const weed = (x: number, y: number, facing: 1 | -1 = 1): Post => ({ x, y, pose: 'squat', facing, task: 'lam_co', still: 0 });
const water = (x: number, y: number, facing: 1 | -1 = 1): Post => ({ x, y, pose: 'sweep', facing, task: 'tuoi_bon' });
/** Một bạn giữ miệng bao, một bạn hốt lá đổ vào. */
const pile = (n: 0 | 1 | 2): Post[] => { const { x, y } = LEAF_PILES[n]; return [{ x: x - 34, y: y + 1, pose: 'idle', facing: 1, task: 'giu_bao', still: 0 }, { x: x + 30, y: y + 2, pose: 'sweep', facing: -1, task: 'hot_la' }]; };
/** Việc ngoài sân, xếp theo thứ tự ưu tiên để lớp ít người vẫn đủ mỗi thứ một chút. */
const YARD: readonly Post[] = [
  ...pile(0), sweep(520, 536), water(700, 468), weed(560, 636), sweep(350, 520, -1),
  { x: 470, y: 634, pose: 'push', facing: -1, task: 'do_rac', patrol: [392, 560] }, { x: 796, y: 418, pose: 'hold_up', facing: 1, task: 'cat_tia' }, sweep(660, 574, -1), ...pile(1), water(546, 456), weed(606, 637, -1), sweep(410, 598),
  sweep(790, 548, -1), weed(700, 638), water(690, 455, -1), { x: 724, y: 418, pose: 'hold_up', facing: -1, task: 'cat_tia' }, ...pile(2), sweep(576, 608, -1), weed(800, 636, -1), sweep(330, 574),
];
/** Tổng vệ sinh thì đông người hơn, quét kín cả sân. */
const MORE: readonly Post[] = Array.from({ length: 18 }, (_, i) => sweep(330 + (i % 6) * 84 + (Math.floor(i / 6) % 2) * 34, 492 + Math.floor(i / 6) * 44, i % 2 ? -1 : 1));

const DESKS = classroomSeats(CLASS_SEATS).filter((_, i) => i % 2 === 0);
/** Đứng ở lối đi, cúi lau mặt bàn bên phải. */
const wipe = (n: number): Post => { const desk = DESKS[n % DESKS.length] ?? { x: 200, y: 176 }; return { x: desk.x - 26, y: desk.y - 1, pose: 'push', facing: 1, task: 'lau_ban', still: 0 }; };
/** Cán dài nên đứng dưới sàn vẫn với tới dãy cửa sổ sát trần. */
const glass = (x: number): Post => ({ x, y: 131, pose: 'hold_up', facing: 1, task: 'lau_kinh' });
/** Việc trong lớp mình. */
const ROOM: readonly Post[] = [
  glass(60), { ...DUTY_SPOTS.quet_lop, task: 'quet_lop' }, wipe(1), { x: 156, y: 130, pose: 'write', facing: 1, task: 'lau_bang' }, wipe(6), glass(278),
  { ...DUTY_SPOTS.ke_ban, task: 'ke_ban' }, wipe(3), { ...DUTY_SPOTS.do_rac, task: 'do_rac' }, wipe(8), wipe(10), wipe(5),
];

/** Việc trong một lớp, tính từ góc phòng. */
const inRoom = (room: Room, list: readonly Post[]): LabourSpot[] => { const { x, y } = roomRect(room); return list.map((p) => ({ ...p, x: x + p.x, y: y + p.y, zone: `room:${room.id}`, ...(p.patrol ? { patrol: [x + p.patrol[0], x + p.patrol[1]] as const } : {}) })); };
/** Lau hành lang và lan can của một tầng, tính từ `from`. */
function onHall(floor: number, from: number, right: number, count: number): LabourSpot[] {
  return Array.from({ length: count }, (_, i): LabourSpot => {
    const x = Math.round(from + i * 92), zone = `hall:${floor}` as const, y = hallLine(floor);
    return i % 3 === 2 ? { x, y, zone, pose: 'push', facing: 1, task: 'lau_lan_can', still: 0 } : { x, y, zone, pose: 'sweep', facing: i % 2 ? -1 : 1, task: 'lau_san', patrol: [x - 24, x + 40] };
  }).filter((p) => p.x < right);
}
/** Chọn xen kẽ: mỗi vòng lấy một việc ở mỗi nơi. */
function blend(...lists: readonly (readonly LabourSpot[])[]): LabourSpot[] {
  const out: LabourSpot[] = [], longest = Math.max(0, ...lists.map((l) => l.length));
  for (let i = 0; i < longest; i++) for (const list of lists) { const spot = list[i]; if (spot) out.push(spot); }
  return out;
}

/**
 * Chia việc cho buổi lao động. Một lớp trực thì làm cả sân, lớp mình và hành lang; cả trường thì lớp nào lo phòng lớp ấy,
 * còn lại ra sân và hành lang. Mưa thì chỉ làm trong nhà. Ai chưa có phần việc thì không có trong danh sách.
 */
export function labourPlan(state: SchoolState, crew: readonly Student[], options: { classId: ClassId | null; wet: boolean; costume?: Costume }): Map<string, LabourSpot> {
  const { classId, wet, costume } = options, plan = new Map<string, LabourSpot>(), right = frameRight(state.grounds) - 60, floors = state.grounds.floors;
  const people = [...crew].sort((a, b) => hashId(a.id + state.date, 220) - hashId(b.id + state.date, 220));
  const give = (who: readonly (Student | Teacher)[], spots: readonly LabourSpot[]): void => who.forEach((p, i) => { const spot = spots[i]; if (spot) plan.set(p.id, { ...spot, ...(costume && p.kind === 'student' ? { costume } : {}) }); });
  const yard: LabourSpot[] = wet ? [] : (classId ? YARD : [...YARD, ...MORE]).map((p) => ({ ...p, zone: 'yard' })), hallFrom = WORLD.corridorX + 250;
  const teachers: Teacher[] = [], posts: LabourSpot[] = [];
  const watch = (x: number, y: number, zone: LabourSpot['zone']): LabourSpot => ({ x, y, zone, pose: 'hands_back', facing: 1, task: 'phan_viec', patrol: [x - 30, x + 60] });
  if (classId) {
    const room = state.rooms.find((r) => r.classId === classId), own = room ? inRoom(room, ROOM) : [], floor = room ? getSlot(room.slot).floor : 1;
    const near = onHall(floor, room ? roomRect(room).x + 60 : hallFrom, right, wet ? 9 : 4), ground = onHall(1, hallFrom, right, wet ? 12 : 3);
    // Ngoài sân đông nhất: cứ hai em ra sân thì một em làm trong nhà.
    const half = Math.ceil(yard.length / 2);
    give(people, wet ? blend(own, near, floor === 1 ? [] : ground) : blend(yard.slice(0, half), yard.slice(half), blend(own, near, floor === 1 ? [] : ground)));
    const chief = state.teachers.find((t) => t.homeroomClass === classId) ?? state.teachers[0];
    if (chief) { teachers.push(chief); posts.push(wet ? watch(WORLD.corridorX + 300, hallLine(1), 'hall:1') : watch(590, 500, 'yard')); }
  } else {
    const rest: Student[] = [];
    for (const room of state.rooms) {
      if (!room.classId) continue;
      const mates = people.filter((s) => s.classId === room.classId), spots = inRoom(room, ROOM), head = state.teachers.find((t) => t.homeroomClass === room.classId), { x, y } = roomRect(room);
      give(mates.slice(0, spots.length), spots);
      rest.push(...mates.slice(spots.length));
      if (head) { teachers.push(head); posts.push({ x: x + 220, y: y + 131, zone: `room:${room.id}`, pose: 'hands_back', facing: 1, task: 'phan_viec' }); }
    }
    rest.sort((a, b) => hashId(a.id, 221) - hashId(b.id, 221));
    const halls = Array.from({ length: floors }, (_, f) => onHall(f + 1, hallFrom, right, 8));
    give(rest, blend(yard, blend(...halls)));
    state.teachers.filter((t) => !teachers.includes(t)).slice(0, wet ? 0 : 3).forEach((t, i) => { teachers.push(t); posts.push(watch(400 + i * 130, 500 + i * 44, 'yard')); });
  }
  give(teachers, posts);
  return plan;
}

/** Sân sạch dần theo giờ: còn bao nhiêu cụm lá rụng, mỗi đống lá cao cỡ nào (0–4) và đã buộc được mấy bao. */
export function yardTidy(chores: YardChores, minute: number): { litter: number; piles: readonly number[]; sacks: number } {
  const { from, to, rain } = chores, now = Math.min(minute, to), wet = rain ? Math.max(0, Math.min(now, rain[1]) - Math.max(from, rain[0])) : 0;
  const done = Math.max(0, (now - from - wet) / (to - from));
  return { litter: 1 - Math.min(1, done / 0.75), piles: LEAF_PILES.map((_, i) => { const t = done - i * 0.05; return t <= 0.04 || t >= 0.86 ? 0 : t < 0.45 ? 1 + Math.floor((t / 0.45) * 3.99) : 1 + Math.floor(((0.86 - t) / 0.41) * 3.99); }), sacks: Math.floor(done * 6) };
}
/** Các cụm lá rụng rải khắp khoảng sân trống; `order` nhỏ thì được quét trước. */
export const LITTER: readonly { x: number; y: number; order: number }[] = Array.from({ length: 34 }, (_, i) => ({ x: Math.round(318 + hashId(`la${i}`, 222) * 500), y: Math.round(474 + hashId(`la${i}`, 223) * 156), order: hashId(`la${i}`, 224) }));
