import type { Costume, Pose } from '../art/character';
import { STAGE_SORT, type ShowKind } from '../data/festivals';
import type { ClassId, SchoolState, Student, Teacher } from '../types';
import { groupByClass } from './classLife';
import { bandOn, decorOn, showAt } from './festive';
import { hashId } from './hash';
import { lineUp, pickEven, signBearer, type LineArea } from './lineup';
import { compareClass } from './scheduler';
import { isRaining, weatherToday } from './weather';

/** Món cầm trên tay trong ngày hội. */
export type FestProp = 'den_cam_tay' | 'bang_dap_an' | 'bo_hoa' | 'may_anh';
export interface ShowSpot { id: string; x: number; y: number; pose: Pose; facing: 1 | -1; prop?: FestProp; costume?: Costume; /** Ngồi ghế nhựa; cầm biển lớp nào. */ stool?: true; /** Thầy cô ngồi ghế gỗ. */ chair?: true; sign?: ClassId }
export interface ShowCast {
  spots: ShowSpot[];
  /** Tám em kéo co, bốn em mỗi bên. */
  tug: { x: number; y: number; players: string[] } | null;
}

/** Chỗ con lân múa: giữa sân, ngay trước đám đông. */
export const LION = { x: 550, y: 578, sway: 66 } as const;
export const TUG = { x: 560, y: 574 } as const;

type ShowState = Pick<SchoolState, 'seed' | 'place' | 'date' | 'saturdayMorningClasses'>;
/** Hoạt động ngoài sân đang diễn ra; trời mưa thì cả trường ở trong lớp. */
export function showNow(state: ShowState, minute: number): { kind: ShowKind; turn: number } | null {
  const show = showAt(state, minute);
  return show && !isRaining(weatherToday(state), minute) ? { kind: show.kind, turn: Math.floor((minute - show.from) / 25) } : null;
}
/** Sân đang có phông hoặc sân khấu dựng gần cột cờ. */
export const stageUp = (state: Parameters<typeof decorOn>[0]): boolean => decorOn(state)?.items.some((d) => d.at === 'san' && d.sort === STAGE_SORT) ?? false;

const ARTISTS = ['da_tai_nghe_thuat', 'dau_tau_phong_trao', 'hoa_dong'];
const WATCH: readonly Pose[] = ['cheer', 'idle', 'wave', 'idle', 'talk', 'cheer'];

/** Chia vai cho một hoạt động. Cùng một ngày, cùng một lượt thì luôn ra cùng kết quả. */
export function castShow(state: Pick<SchoolState, 'date' | 'officers' | 'place' | 'festivity' | 'saturdayMorningClasses'>, show: { kind: ShowKind; turn: number }, present: readonly Student[], teachers: readonly Teacher[]): ShowCast {
  const { kind, turn } = show, spots: ShowSpot[] = [];
  const classes = [...groupByClass(present)].sort((a, b) => compareClass(a[0], b[0])), turnClass = classes[turn % Math.max(1, classes.length)]?.[1] ?? [];
  const queue = [...present].sort((a, b) => hashId(a.id + state.date, 61) - hashId(b.id + state.date, 61));
  const take = (n: number, from: readonly Student[] = queue): Student[] => {
    const out = from.filter((s) => queue.includes(s)).slice(0, n);
    for (const s of out) queue.splice(queue.indexOf(s), 1);
    return out;
  };
  /** Người xem đứng hoặc ngồi theo lớp, lớp trưởng đứng đầu cầm biển. */
  const crowd = (n: number, area: LineArea, look: number, { prop, poses = WATCH, seat }: { prop?: FestProp; poses?: readonly Pose[]; seat?: Pose } = {}) => {
    const teams = pickEven(state, queue, n), chosen = new Set(teams.flatMap(([, mates]) => mates.map((s) => s.id)));
    for (let i = queue.length - 1; i >= 0; i--) if (chosen.has(queue[i]?.id ?? '')) queue.splice(i, 1);
    lineUp(state, teams, area).forEach(({ sign, ...at }, i) => {
      const held = prop && !sign && i % 2 === 0;
      spots.push({ ...at, pose: seat ?? (sign ? 'idle' : held ? 'hold_up' : poses[i % poses.length] as Pose), facing: at.x < look ? 1 : -1, ...(held ? { prop } : {}), ...(sign ? { sign } : {}), ...(seat ? { stool: true as const } : {}) });
    });
  };
  /** Thầy cô ngồi ghế gỗ thành một hàng xem các em. */
  const staff = (n: number, x: number, y: number, from = 0) => teachers.slice(from, from + n).forEach((t, i) => spots.push({ id: t.id, x: x + i * 24, y, pose: 'sit_side', facing: 1, chair: true }));
  let tug: ShowCast['tug'] = null;

  switch (kind) {
    case 'van_nghe': {
      // Mỗi lượt một lớp lên sân khấu, em có năng khiếu đứng giữa cầm mi-crô.
      const team = take(6, [...turnClass].sort((a, b) => Number(b.traits.some((t) => ARTISTS.includes(t))) - Number(a.traits.some((t) => ARTISTS.includes(t)))));
      const order = [2, 3, 1, 4, 0, 5];
      team.forEach((s, i) => { const slot = order[i] ?? i; spots.push({ id: s.id, x: 288 + slot * 19, y: 465 + (slot % 2) * 3, pose: i === 0 ? 'talk' : i % 2 ? 'cheer' : 'wave', facing: slot < 3 ? 1 : -1 }); });
      staff(5, 132, 506);
      // Khán giả ngồi ghế nhựa theo lớp, nhìn lên sân khấu; trường nhỏ thì tụm lại phía trước.
      const fans = Math.min(120, Math.ceil(queue.length * 0.7)), wide = fans > 40, all = fans > 80;
      crowd(fans, { x: all ? 50 : wide ? 110 : 206, y: 528, w: all ? 740 : wide ? 500 : 260, gapX: 19, gapY: 15, depth: wide ? 8 : 5 }, 336, { seat: 'sit_back' });
      break;
    }
    case 'keo_co': {
      const players = take(8);
      staff(3, 150, 508);
      if (players.length === 8) tug = { ...TUG, players: players.map((s) => s.id) };
      crowd(Math.min(56, Math.ceil(queue.length * 0.5)), { x: 416, y: 498, w: 290, gapX: 20, gapY: 12, depth: 4, front: 'duoi' }, TUG.x);
      take(4).forEach((s, i) => spots.push({ id: s.id, x: 232 + i * 27, y: 520 + (i % 2) * 3, pose: i < 2 ? 'sit_floor' : 'talk', facing: i % 2 ? -1 : 1 }));
      break;
    }
    case 'mua_lan': {
      const band = bandOn(state), lantern = state.date.slice(5, 7) === '09' || state.date.slice(5, 7) === '10';
      if (band) take(1).forEach((s) => spots.push({ id: s.id, ...band.drum, pose: 'drum', facing: 1 }));
      if (band?.cymbal) for (const s of take(1)) spots.push({ id: s.id, ...band.cymbal, pose: 'cymbal', facing: 1 });
      staff(3, 168, 512);
      crowd(Math.min(75, Math.ceil(queue.length * 0.7)), { x: 422, y: 478, w: 280, gapX: 20, gapY: 11, depth: 6, front: 'duoi' }, LION.x, lantern ? { prop: 'den_cam_tay' } : {});
      break;
    }
    case 'chuong_vang': {
      // Mỗi lớp góp đều người thi, ngồi ghế nhựa thành hàng dọc giữa sân; các lớp còn lại ngồi cổ vũ.
      const players = Array.from({ length: 28 }, (_, i) => take(1, classes[i % Math.max(1, classes.length)]?.[1] ?? [])[0] ?? take(1)[0]).filter((s) => s !== undefined).sort((a, b) => compareClass(a.classId ?? '10A1', b.classId ?? '10A1'));
      players.forEach((s, i) => spots.push({ id: s.id, x: 470 + Math.floor(i / 4) * 33, y: 508 + (i % 4) * 24, pose: 'sit_side', facing: -1, prop: 'bang_dap_an', stool: true }));
      teachers.slice(0, 1).forEach((t) => spots.push({ id: t.id, x: 428, y: 500, pose: 'teach', facing: 1 }));
      staff(3, 328, 500, 1);
      crowd(Math.min(60, queue.length), { x: 162, y: 530, w: 262, gapX: 20, gapY: 14, depth: 6 }, 540, { seat: 'sit_side' });
      break;
    }
    case 'chup_anh': {
      // Lần lượt từng lớp đứng dưới cổng hoa, hàng trước ngồi, hàng sau đứng.
      const head = turnClass[0]?.classId ? signBearer(state, turnClass[0].classId, turnClass) : undefined, group = take(12, head ? [head, ...turnClass.filter((s) => s !== head)] : turnClass), back = group.slice(0, 7), lead = teachers.find((t) => t.homeroomClass === turnClass[0]?.classId);
      back.forEach((s, i) => spots.push({ id: s.id, x: 282 + i * 18, y: 492, pose: i % 3 === 0 ? 'cheer' : i % 3 === 1 ? 'wave' : 'hold_up', facing: i < 4 ? 1 : -1, ...(s === head && s.classId ? { sign: s.classId, pose: 'idle' as const } : {}) }));
      group.slice(7).forEach((s, i) => spots.push({ id: s.id, x: 296 + i * 21, y: 506, pose: 'sit_floor', facing: i < 3 ? 1 : -1 }));
      if (lead) spots.push({ id: lead.id, x: 260, y: 496, pose: 'idle', facing: 1 });
      take(1).forEach((s) => spots.push({ id: s.id, x: 430, y: 528, pose: 'hold_up', facing: -1, prop: 'may_anh' }));
      crowd(Math.min(50, Math.ceil(queue.length * 0.5)), { x: 466, y: 506, w: 230, gapX: 20, gapY: 15, depth: 4 }, 580);
      break;
    }
  }
  return { spots, tug };
}
