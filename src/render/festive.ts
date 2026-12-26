import type { LibraryItem } from '../art/library/kit';
import { FEST_AUTUMN, FEST_EXTRA, FEST_SPRING, FEST_WINTER, banner, chalk } from '../art/library/festivals';
import { FEST_TRIMS } from '../art/library/festTrims';
import { CLUB_NIGHT, FESTIVALS_IN_YEAR, type Decor, type FestivalDef } from '../data/festivals';
import { placeInfo } from '../engine/place';
import { decorOn } from '../engine/festive';
import { stage } from './motion/stage';
import type { FestProp } from '../engine/festivalScene';
import { TOOLS } from '../art/tools';
import type { ToolId } from '../data/activities';
import type { SchoolState } from '../types';
import { asset } from './assets';
import { densityOf } from '../art/px';

const ITEMS = new Map<string, LibraryItem>([...FEST_AUTUMN, ...FEST_WINTER, ...FEST_SPRING, ...FEST_EXTRA, ...FEST_TRIMS].map((i) => [i.id, i]));
const seen = new Map<string, LibraryItem>();
const once = (key: string, make: () => LibraryItem): LibraryItem => { let item = seen.get(key); if (!item) seen.set(key, (item = make())); return item; };

const frameOf = (key: string, item: LibraryItem, time: number): HTMLCanvasElement => { const f = Math.floor(time * item.fps) % item.frames; return asset(`le_hoi/${key}/${f}`, () => item.paint(f)); };
export const festSprite = (id: string, time: number): HTMLCanvasElement => frameOf(id, ITEMS.get(id) as LibraryItem, time);
/** Lấy đúng một khung hình thay vì chạy theo giờ. */
export const festStep = (id: string, f: number): HTMLCanvasElement => { const item = ITEMS.get(id) as LibraryItem; return asset(`le_hoi/${id}/${f % item.frames}`, () => item.paint(f % item.frames)); };
/** Tên tiếng Việt của món trang trí. */
export const festName = (id: string): string => ITEMS.get(id)?.label ?? id;
/** Băng rôn treo dưới dầm cổng, rộng hẹp theo lòng cổng của từng cấp trường. */
export const bannerSprite = (text: string, w: number, time: number): HTMLCanvasElement => frameOf(`bang_ron/${text}/${w}`, once(`${text}${w}`, () => banner(text, w)), time);
/** Chữ phấn màu trên bảng lớp. */
export const chalkSprite = (def: FestivalDef, smart: boolean): HTMLCanvasElement | null => (def.chalk ? frameOf(`phan/${def.id}/${smart ? 1 : 0}`, once(`${def.id}${smart}`, () => chalk(def.chalk?.text ?? '', def.chalk?.color ?? 0xffffff, smart)), 0) : null);

/** Hình nằm giữa `x`, chân chạm đường `base`. */
export function decorBox(image: HTMLCanvasElement, d: Pick<Decor, 'x' | 'base'>): { x: number; y: number } {
  const k = densityOf(image);
  return { x: Math.round(d.x - image.width / k / 2), y: Math.round(d.base - image.height / k + 4) };
}

export const toolSprite = (id: ToolId, time: number): HTMLCanvasElement => frameOf(`do_dung/${id}`, TOOLS[id], time);
export const toolStep = (id: ToolId, f: number): HTMLCanvasElement => asset(`le_hoi/do_dung/${id}/${f}`, () => TOOLS[id].paint(f));
export const isTool = (prop: FestProp | ToolId): prop is ToolId => prop in TOOLS;
export { GRIP } from '../engine/grip';

export interface FestToday { def: FestivalDef | null; items: readonly Decor[] }
let last: { date: string; pick: SchoolState['festivity']; place: SchoolState['place']; saturday: boolean; try: string; value: FestToday | null } | null = null;
/** Trang trí của hôm nay; chỉ tính lại khi sang ngày, đổi mức chuẩn bị hoặc đang xem thử. */
export function decorToday(state: SchoolState): FestToday | null {
  const { fest, festOff } = stage.preview, trial = `${fest ?? ''}|${festOff ?? ''}`;
  if (!last || last.date !== state.date || last.pick !== state.festivity || last.place !== state.place || last.saturday !== state.saturdayMorningClasses || last.try !== trial) last = { date: state.date, pick: state.festivity, place: state.place, saturday: state.saturdayMorningClasses, try: trial, value: fest ? trialOf(state) : realOf(state) };
  return last.value;
}
function realOf(state: SchoolState): FestToday | null {
  const today = decorOn(state), day = state.date.slice(5), night = day >= CLUB_NIGHT.from && day <= CLUB_NIGHT.to ? CLUB_NIGHT.decor : [];
  return today || night.length > 0 ? { def: today?.festival.def ?? null, items: [...(today?.items ?? []), ...night] } : null;
}
/** Món của một dịp lễ khi xem thử: đủ cả ba mức chuẩn bị, hợp miền của trường. */
export function trialItems(state: Pick<SchoolState, 'place'>, fest: string): readonly Decor[] {
  if (fest === 'halloween') return CLUB_NIGHT.decor;
  const home = placeInfo(state.place).region === 'bac' ? 'bac' : 'mai';
  return (FESTIVALS_IN_YEAR.find((f) => f.id === fest)?.decor ?? []).filter((d) => !d.region || d.region === home);
}
function trialOf(state: SchoolState): FestToday {
  const { fest, festOff } = stage.preview, off = new Set((festOff ?? '').split(','));
  return { def: FESTIVALS_IN_YEAR.find((f) => f.id === fest) ?? null, items: trialItems(state, fest ?? '').filter((d) => !off.has(d.art)) };
}
