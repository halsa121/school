import { PHENOMENA, type PhenomenonId } from '../data/phenomena';
import type { ISODate, Region, SchoolState } from '../types';
import { hashId } from './hash';
import { placeInfo } from './place';
import { weatherNow, weatherOn, type Weather } from './weather';

/** Mỗi hiện tượng đang có kèm độ mạnh từ 0 tới 1. */
export type Phenomena = ReadonlyMap<PhenomenonId, number>;
/** Lên dần từ `from`, giữ nguyên, rồi tan dần tới `to`. */
const swell = (minute: number, from: number, to: number, rise: number, fall: number): number => (minute < from || minute >= to ? 0 : Math.min(1, (minute - from + 1) / rise, (to - minute) / fall));

/** Hiện tượng của một ngày tại một phút, suy ra từ thời tiết ngày đó nên không cần lưu. */
export function phenomenaOn(seed: number, region: Region, date: ISODate, minute: number, w: Weather = weatherOn(seed, region, date)): Phenomena {
  const found = new Map<PhenomenonId, number>(), month = Number(date.slice(5, 7)), roll = (salt: number) => hashId(`${date}|${region}|${seed}`, salt);
  const add = (id: PhenomenonId, strength: number): void => { if (strength > 0.01) found.set(id, strength); };
  const [start, end] = w.rain ?? [0, 0], wet = w.rain !== null && minute >= start && minute < end, shower = w.kind === 'mua_rao' || w.kind === 'giong';
  if (!w.rain && (region === 'nam' ? month === 12 || month === 1 : month >= 11 || month <= 4) && w.temp <= 24 && roll(21) < (region === 'nam' ? 0.18 : 0.4)) add('suong_mu', minute < 500 ? Math.min(1, (500 - minute) / 70) : 0);
  const sunny = w.kind === 'mua_rao' && end - start <= 50 && roll(22) < 0.6;
  if (sunny && wet) add('mua_bong_may', 1);
  if (shower && end > 400 && end < 1030 && (sunny || roll(23) < 0.6)) add('cau_vong', swell(minute, end, end + 35, 5, 12));
  if (w.rain) {
    const dry = w.temp >= 30 ? 90 : 150, deep = w.heavy ? 1 : 0.35;
    add('vung_nuoc', deep * (wet ? Math.min(1, (minute - start) / 14) : minute >= end ? 1 - (minute - end) / dry : 0));
  }
  if (wet && (w.kind === 'giong' || w.kind === 'bao')) add('sam_set', w.kind === 'giong' ? 1 : 0.5);
  if (w.kind === 'giong' && region !== 'nam' && month >= 3 && month <= 6 && roll(24) < 0.35) add('mua_da', swell(minute, start, start + 34, 1, 22));
  if (region === 'bac' && month >= 2 && month <= 4 && w.temp >= 17 && (w.kind === 'mua_phun' || roll(25) < 0.3)) add('nom_am', 1);
  if (w.kind === 'nang_gat' && w.temp >= 36) add('nang_nong', swell(minute, 600, 960, 60, 60));
  if (region === 'trung' && w.kind === 'nang_gat' && month >= 4 && month <= 8) add('gio_lao', swell(minute, 480, 1020, 60, 60));
  if (!w.rain && (w.kind === 'gio_lanh' || w.kind === 'ret')) add('gio_mua', 1);
  if (!w.rain && !found.has('suong_mu') && (region === 'nam' ? month === 12 || month <= 3 : month >= 9 && month <= 12) && roll(26) < 0.45) add('loc_la', Math.max(swell(minute, 527, 552, 3, 3), swell(minute, 700, 745, 3, 3), swell(minute, 960, 990, 3, 3)));
  if (w.kind === 'bao') add('gio_bao', 1);
  if ((!w.rain || end < 990) && w.kind !== 'bao' && roll(27) < 0.4) add('rang_chieu', swell(minute, 990, 1110, 30, 30));
  if (w.rain && w.heavy) add('san_ngap', wet ? Math.min(1, (minute - start - 25) / 25) : minute >= end ? Math.min(1, (end - start - 25) / 25) * (1 - (minute - end) / 50) : 0);
  if (!w.rain && (month === 3 || month === 4) && w.kind !== 'ret' && roll(28) < 0.35) add('bong_gon', swell(minute, 430, 1030, 40, 40));
  if (w.rain && start > 440 && month >= 4 && month <= 10 && roll(29) < 0.7) add('chuon_chuon', swell(minute, start - 90, start, 20, 6));
  if (w.kind === 'nang_gat' && !found.has('loc_la') && roll(30) < 0.5) add('bui_cuon', Math.max(swell(minute, 532, 556, 3, 3), swell(minute, 715, 740, 3, 3), swell(minute, 880, 905, 3, 3)));
  if (w.rain && end > 700 && end < 1080 && month >= 4 && month <= 7 && w.temp >= 24) add('moi_canh', swell(minute, 1075, 1180, 15, 25));
  if (w.temp <= 14 && !wet) add('ret_buot', minute < 500 ? 1 : 0);
  return found;
}
export const phenomenaAt = (state: Pick<SchoolState, 'seed' | 'place' | 'date'>, minute: number): Phenomena => phenomenaOn(state.seed, placeInfo(state.place).region, state.date, minute);

/** Hiện tượng đáng nói nhất lúc này, theo thứ tự ưu tiên. */
const LEAD: readonly PhenomenonId[] = ['cau_vong', 'mua_da', 'mua_bong_may', 'gio_bao', 'san_ngap', 'sam_set', 'suong_mu', 'loc_la', 'bui_cuon', 'chuon_chuon', 'bong_gon', 'moi_canh', 'rang_chieu', 'gio_lao', 'nang_nong', 'nom_am', 'ret_buot', 'vung_nuoc', 'gio_mua'];
export const leading = (now: Phenomena): PhenomenonId | null => LEAD.find((id) => (now.get(id) ?? 0) > 0.25) ?? null;

/** Biểu tượng và tên thời tiết trên thanh trên cùng, có tính cả hiện tượng đang diễn ra. */
export function skyNow(w: Weather, now: Phenomena, minute: number): { icon: ReturnType<typeof weatherNow>['icon'] | 'suong' | 'cau_vong'; label: string } {
  const base = weatherNow(w, minute), lead = leading(now);
  if (lead === 'cau_vong' || lead === 'suong_mu') return { icon: lead === 'cau_vong' ? 'cau_vong' : 'suong', label: PHENOMENA[lead].name };
  return lead && !['vung_nuoc', 'gio_mua', 'gio_bao', 'sam_set'].includes(lead) ? { ...base, label: `${base.label}, ${PHENOMENA[lead].name.toLocaleLowerCase('vi')}` } : base;
}
