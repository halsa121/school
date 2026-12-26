import { DECOR_ART } from '../art/decorArt';
import { sightArt } from '../art/sights';
import { DECOR, type DecorDef } from '../data/decor';
import { getSight, type SightDef, type SightId } from '../data/sights';
import { LOBBY_SLOT, SLOTS, WORLD, frameRight, getSlot, inFrame, roofBase, stairBays, type Slot } from '../engine/worldLayout';
import type { SchoolState } from '../types';

/** Một món đã có chỗ: tọa độ góc trên trái trong thế giới. */
export interface Placed { def: DecorDef; x: number; y: number; w: number; h: number; baseline: number; floor: number }
interface Box { x: number; y: number; w: number; h: number }
const hit = (a: Box, b: Box, gap = 1): boolean => a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;
/** Chỗ cố định của sân, tính theo khung hình: gốc phượng, cột cờ, bảng tin, bồn cây đa, bồn rửa tay. */
const FIXED: readonly Box[] = [{ x: 176, y: 412, w: 122, h: 34 }, { x: 420, y: 400, w: 60, h: 46 }, { x: 482, y: 366, w: 78, h: 84 }, { x: 554, y: 405, w: 132, h: 44 }, { x: 1, y: 442, w: 76, h: 30 }];
/** Ô trống của Tầng 1 dùng làm nhà kho; trường xây phòng vào đó thì kho không còn hiện. */
export const STORE_SLOT = 't1-4';
export const storeSlot = (state: SchoolState): Slot | null => { const slot = getSlot(STORE_SLOT); return inFrame(slot, state.grounds) && !state.rooms.some((r) => r.slot === STORE_SLOT) ? slot : null; };
/** Các hiên trống của Tầng 1, không kể sảnh và nhà kho. */
export const openBays = (state: SchoolState): Slot[] => { const used = new Set(state.rooms.map((r) => r.slot)); return SLOTS.filter((s) => s.floor === 1 && s.id !== LOBBY_SLOT && s.id !== STORE_SLOT && inFrame(s, state.grounds) && !used.has(s.id)); };

const boxOf = (def: DecorDef, spot: readonly [number, number], from: { x: number; y: number }): Box => { const art = DECOR_ART[def.id] as { w: number; h: number }; return { x: Math.round(from.x + spot[0] - art.w / 2), y: from.y + spot[1] - art.h, w: art.w, h: art.h }; };

/**
 * Xếp chỗ cho đồ có sẵn: né món trường đã mua, né nhau, hết chỗ thì thôi không bày.
 * Chỉ đọc trạng thái trường.
 */
export function layoutDecor(state: SchoolState): Placed[] {
  const out: Placed[] = [], owned = state.sights.map((id) => getSight(id)).filter((d): d is SightDef => Boolean(d));
  const ownedBoxes = (at: SightDef['at'], from: { x: number; y: number }): Box[] => owned.filter((d) => d.at === at).map((d) => { const art = sightArt(d.id); return { x: from.x + d.x - art.w / 2, y: from.y + d.base - art.h, w: art.w, h: art.h }; });
  const lobby = getSlot(LOBBY_SLOT).rect, bays = openBays(state), yard = { x: 0, y: 0 }, roof = { x: WORLD.corridorX, y: roofBase(state.grounds) };
  const taken = new Map<string, Box[]>([['san', [...FIXED, ...ownedBoxes('san', yard)]], ['sanh', ownedBoxes('sanh', lobby)], ['mai', ownedBoxes('mai', roof)]]);
  const place = (def: DecorDef, zone: string, from: { x: number; y: number }, floor: number, limit = Infinity): boolean => {
    const list = taken.get(zone) ?? [];
    for (const spot of def.spots) {
      const box = boxOf(def, spot, from);
      if (box.x + box.w > limit || (!def.sort && list.some((b) => hit(b, box)))) continue;
      taken.set(zone, [...list, box]); out.push({ def, ...box, baseline: from.y + (def.sort ?? spot[1]), floor });
      return true;
    }
    return false;
  };
  let bay = 0;
  for (const def of DECOR) {
    if (state.level < def.from || state.level > (def.to ?? 20) || (def.unless && state.sights.includes(def.unless as SightId)) || def.at === 'lien_khoi') continue;
    if (def.at === 'san') place(def, 'san', yard, 0);
    else if (def.at === 'sanh') place(def, 'sanh', lobby, 1);
    else if (def.at === 'mai') place(def, 'mai', roof, 0, frameRight(state.grounds) - 10);
    // Mỗi hiên trống nhận lần lượt một món cho đều, hiên hẹp thì chọn chỗ vừa.
    else if (def.at === 'hien') { for (let i = 0; i < bays.length; i++) { const slot = bays[(bay + i) % bays.length] as Slot; if (place(def, slot.id, slot.rect, 1, slot.rect.x + slot.rect.w - 14)) { bay++; break; } } }
    else for (let f = 1; f <= state.grounds.floors; f++) for (const [i, x] of [WORLD.corridorX, ...stairBays(state.grounds)].entries()) if ((f + i) % 2 === (def.id === 'tranh_la_kho' ? 0 : 1) || def.id === 'chau_cua_so') place(def, `cau_thang:${f}:${i}`, { x: x - 16, y: WORLD.baseY - lobby.h - (f - 1) * (WORLD.baseY - lobby.h - secondFloorTop()) }, f);
  }
  return out;
}
const secondFloorTop = (): number => getSlot('t2-1').rect.y;
