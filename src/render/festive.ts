import type { LibraryItem } from '../art/library/kit';
import { FEST_AUTUMN, FEST_EXTRA, FEST_SPRING, FEST_WINTER, banner, chalk } from '../art/library/festivals';
import type { Decor, FestivalDef } from '../data/festivals';
import { decorOn } from '../engine/festive';
import type { FestProp } from '../engine/festivalScene';
import { TOOLS } from '../art/tools';
import type { ToolId } from '../data/activities';
import type { SchoolState } from '../types';
import { asset } from './assets';
import { densityOf } from '../art/px';

const ITEMS = new Map<string, LibraryItem>([...FEST_AUTUMN, ...FEST_WINTER, ...FEST_SPRING, ...FEST_EXTRA].map((i) => [i.id, i]));
const seen = new Map<string, LibraryItem>();
const once = (key: string, make: () => LibraryItem): LibraryItem => { let item = seen.get(key); if (!item) seen.set(key, (item = make())); return item; };

const frameOf = (key: string, item: LibraryItem, time: number): HTMLCanvasElement => { const f = Math.floor(time * item.fps) % item.frames; return asset(`le_hoi/${key}/${f}`, () => item.paint(f)); };
export const festSprite = (id: string, time: number): HTMLCanvasElement => frameOf(id, ITEMS.get(id) as LibraryItem, time);
/** Băng rôn treo dưới dầm cổng. */
export const bannerSprite = (text: string, time: number): HTMLCanvasElement => frameOf(`bang_ron/${text}`, once(text, () => banner(text)), time);
/** Chữ phấn màu trên bảng lớp. */
export const chalkSprite = (def: FestivalDef, smart: boolean): HTMLCanvasElement | null => (def.chalk ? frameOf(`phan/${def.id}/${smart ? 1 : 0}`, once(`${def.id}${smart}`, () => chalk(def.chalk?.text ?? '', def.chalk?.color ?? 0xffffff, smart)), 0) : null);

/** Hình nằm giữa `x`, chân chạm đường `base`. */
export function decorBox(image: HTMLCanvasElement, d: Pick<Decor, 'x' | 'base'>): { x: number; y: number } {
  const k = densityOf(image);
  return { x: Math.round(d.x - image.width / k / 2), y: Math.round(d.base - image.height / k + 4) };
}

export const toolSprite = (id: ToolId, time: number): HTMLCanvasElement => frameOf(`do_dung/${id}`, TOOLS[id], time);
export const isTool = (prop: FestProp | ToolId): prop is ToolId => prop in TOOLS;
/** Điểm tay cầm trên hình món đồ, và chỗ bàn tay so với chân nhân vật. */
export const GRIP: Readonly<Record<FestProp | ToolId, { grip: readonly [number, number]; hand: readonly [number, number] }>> = {
  den_cam_tay: { grip: [9, 30], hand: [11, -37] },
  bang_dap_an: { grip: [13, 15], hand: [3, -3] },
  bo_hoa: { grip: [8, 16], hand: [9, -20] },
  may_anh: { grip: [6, 6], hand: [11, -41] },
  choi: { grip: [8, 8], hand: [7, -27] },
  sot_rac: { grip: [10, 8], hand: [15, -21] },
  gie_lau: { grip: [11, 9], hand: [13, -35] },
  nuoc_rua: { grip: [10, 9], hand: [13, -21] },
  ghe_nhua: { grip: [16, 21], hand: [0, 1] },
  bai_cham: { grip: [7, 12], hand: [19, -21] },
  hoi_tra: { grip: [8, 23], hand: [36, -40] },
  giao_an: { grip: [7, 10], hand: [7, -23] },
  dong_ho: { grip: [6, 11], hand: [11, -35] },
  binh_tuoi: { grip: [8, 6], hand: [8, -26] },
  vun_banh: { grip: [2, 5], hand: [11, -36] },
  coc_nuoc: { grip: [4, 6], hand: [9, -27] },
  ong_nghiem: { grip: [5, 14], hand: [11, -36] },
};

let last: { date: string; pick: SchoolState['festivity']; place: SchoolState['place']; saturday: boolean; value: ReturnType<typeof decorOn> } | null = null;
/** Trang trí của hôm nay; chỉ tính lại khi sang ngày hoặc đổi mức chuẩn bị. */
export function decorToday(state: SchoolState): ReturnType<typeof decorOn> {
  if (!last || last.date !== state.date || last.pick !== state.festivity || last.place !== state.place || last.saturday !== state.saturdayMorningClasses) last = { date: state.date, pick: state.festivity, place: state.place, saturday: state.saturdayMorningClasses, value: decorOn(state) };
  return last.value;
}
