import type { Costume, Pose } from '../art/character';
import type { ShowKind } from '../data/festivals';
import type { SchoolState, Student, Teacher } from '../types';
import { groupByClass } from './classLife';
import { decorOn, showAt } from './festive';
import { hashId } from './hash';
import { compareClass } from './scheduler';
import { isRaining, weatherToday } from './weather';

/** Món cầm trên tay trong ngày hội. */
export type FestProp = 'den_cam_tay' | 'bang_dap_an' | 'bo_hoa' | 'may_anh';
export interface ShowSpot { id: string; x: number; y: number; pose: Pose; facing: 1 | -1; prop?: FestProp; costume?: Costume }
export interface ShowCast {
  spots: ShowSpot[];
  /** Tám em kéo co, bốn em mỗi bên. */
  tug: { x: number; y: number; players: string[] } | null;
}

/** Chỗ con lân múa: khoảng sân bên phải cổng. */
export const LION = { x: 474, y: 620, sway: 34 } as const;
export const TUG = { x: 440, y: 636 } as const;

type ShowState = Pick<SchoolState, 'seed' | 'place' | 'date' | 'saturdayMorningClasses'>;
/** Hoạt động ngoài sân đang diễn ra; trời mưa thì cả trường ở trong lớp. */
export function showNow(state: ShowState, minute: number): { kind: ShowKind; turn: number } | null {
  const show = showAt(state, minute);
  return show && !isRaining(weatherToday(state), minute) ? { kind: show.kind, turn: Math.floor((minute - show.from) / 25) } : null;
}
/** Sân đang có phông hoặc sân khấu dựng gần cột cờ. */
export const stageUp = (state: Parameters<typeof decorOn>[0]): boolean => decorOn(state)?.items.some((d) => d.at === 'san' && d.sort === 547) ?? false;

const ARTISTS = ['da_tai_nghe_thuat', 'dau_tau_phong_trao', 'hoa_dong'];
const WATCH: readonly Pose[] = ['cheer', 'idle', 'wave', 'idle', 'talk', 'cheer'];

/** Chia vai cho một hoạt động. Cùng một ngày, cùng một lượt thì luôn ra cùng kết quả. */
export function castShow(state: Pick<SchoolState, 'date'>, show: { kind: ShowKind; turn: number }, present: readonly Student[], teachers: readonly Teacher[]): ShowCast {
  const { kind, turn } = show, spots: ShowSpot[] = [];
  const classes = [...groupByClass(present)].sort((a, b) => compareClass(a[0], b[0])), turnClass = classes[turn % Math.max(1, classes.length)]?.[1] ?? [];
  const queue = [...present].sort((a, b) => hashId(a.id + state.date, 61) - hashId(b.id + state.date, 61));
  const take = (n: number, from: readonly Student[] = queue): Student[] => {
    const out = from.filter((s) => queue.includes(s)).slice(0, n);
    for (const s of out) queue.splice(queue.indexOf(s), 1);
    return out;
  };
  const crowd = (n: number, at: (i: number) => { x: number; y: number }, look: number, prop?: FestProp) => take(n).forEach((s, i) => {
    const held = prop && i % 2 === 0, { x, y } = at(i);
    spots.push({ id: s.id, x, y, pose: held ? 'hold_up' : WATCH[i % WATCH.length] as Pose, facing: x < look ? 1 : -1, ...(held ? { prop } : {}) });
  });
  const staff = (n: number, x: number, y: number, prop?: FestProp) => teachers.slice(0, n).forEach((t, i) => spots.push({ id: t.id, x: x + i * 19, y: y + (i % 2) * 5, pose: i % 3 === 1 ? 'talk' : 'idle', facing: 1, ...(prop ? { prop } : {}) }));
  let tug: ShowCast['tug'] = null;

  switch (kind) {
    case 'van_nghe': {
      // Mỗi lượt một lớp lên sân khấu, em có năng khiếu đứng giữa cầm mi-crô.
      const team = take(6, [...turnClass].sort((a, b) => Number(b.traits.some((t) => ARTISTS.includes(t))) - Number(a.traits.some((t) => ARTISTS.includes(t)))));
      const order = [2, 3, 1, 4, 0, 5];
      team.forEach((s, i) => { const slot = order[i] ?? i; spots.push({ id: s.id, x: 148 + slot * 19, y: 549 + (slot % 2) * 3, pose: i === 0 ? 'talk' : i % 2 ? 'cheer' : 'wave', facing: slot < 3 ? 1 : -1 }); });
      staff(5, 22, 580, 'bo_hoa');
      crowd(Math.min(40, Math.ceil(queue.length * 0.6)), (i) => ({ x: 322 + (i % 11) * 20 + (Math.floor(i / 11) % 2) * 9, y: 578 + Math.floor(i / 11) * 13 }), 0);
      break;
    }
    case 'keo_co': {
      const players = take(8);
      if (players.length === 8) tug = { ...TUG, players: players.map((s) => s.id) };
      crowd(Math.min(24, Math.ceil(queue.length * 0.45)), (i) => ({ x: 338 + (i % 11) * 19 + (Math.floor(i / 11) % 2) * 9, y: 576 + Math.floor(i / 11) * 12 }), TUG.x);
      take(4).forEach((s, i) => spots.push({ id: s.id, x: 292 + i * 27, y: 523 + (i % 2) * 3, pose: i < 2 ? 'squat' : 'talk', facing: i % 2 ? -1 : 1 }));
      break;
    }
    case 'mua_lan': {
      const drummer = take(1)[0], lantern = state.date.slice(5, 7) === '09' || state.date.slice(5, 7) === '10';
      if (drummer) spots.push({ id: drummer.id, x: 300, y: 585, pose: 'racket', facing: 1 });
      take(1).forEach((s) => spots.push({ id: s.id, x: 344, y: 640, pose: 'cheer', facing: 1 }));
      staff(3, 90, 578);
      crowd(Math.min(33, Math.ceil(queue.length * 0.7)), (i) => ({ x: 352 + (i % 10) * 20 + (Math.floor(i / 10) % 2) * 9, y: 561 + Math.floor(i / 10) * 11 }), LION.x, lantern ? 'den_cam_tay' : undefined);
      break;
    }
    case 'chuong_vang': {
      // Mỗi lớp góp đều người thi, ngồi thành hàng giữa sân.
      for (let i = 0; i < 18; i++) {
        const mates = classes[i % Math.max(1, classes.length)]?.[1] ?? [], s = take(1, mates)[0] ?? take(1)[0];
        if (s) spots.push({ id: s.id, x: 352 + (i % 6) * 33, y: 592 + Math.floor(i / 6) * 22, pose: 'squat', facing: -1, prop: 'bang_dap_an' });
      }
      teachers.slice(0, 1).forEach((t) => spots.push({ id: t.id, x: 292, y: 586, pose: 'teach', facing: 1 }));
      crowd(Math.min(14, queue.length), (i) => ({ x: 24 + (i % 7) * 18, y: 580 + Math.floor(i / 7) * 10 }), 400);
      break;
    }
    case 'chup_anh': {
      // Lần lượt từng lớp đứng dưới cổng hoa, hàng trước ngồi, hàng sau đứng.
      const group = take(12, turnClass), back = group.slice(0, 7), lead = teachers.find((t) => t.homeroomClass === turnClass[0]?.classId);
      back.forEach((s, i) => spots.push({ id: s.id, x: 142 + i * 18, y: 572, pose: i % 3 === 0 ? 'cheer' : i % 3 === 1 ? 'wave' : 'hold_up', facing: i < 4 ? 1 : -1 }));
      group.slice(7).forEach((s, i) => spots.push({ id: s.id, x: 156 + i * 21, y: 584, pose: 'squat', facing: i < 3 ? 1 : -1 }));
      if (lead) spots.push({ id: lead.id, x: 122, y: 576, pose: 'idle', facing: 1 });
      take(1).forEach((s) => spots.push({ id: s.id, x: 292, y: 588, pose: 'hold_up', facing: -1, prop: 'may_anh' }));
      crowd(Math.min(22, Math.ceil(queue.length * 0.5)), (i) => ({ x: 350 + (i % 8) * 24, y: 582 + Math.floor(i / 8) * 17 }), 450);
      break;
    }
  }
  return { spots, tug };
}
