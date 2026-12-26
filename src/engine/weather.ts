import type { ISODate, Region, SchoolState } from '../types';
import { diffDays } from '../utils/date';
import { hashId } from './hash';
import { placeInfo } from './place';

export type WeatherKind = 'nang_diu' | 'nang_gat' | 'nhieu_may' | 'mua_phun' | 'mua_rao' | 'giong' | 'mua_lon' | 'bao' | 'gio_lanh' | 'ret';
export interface Weather {
  kind: WeatherKind;
  /** Nhiệt độ trong ngày, °C. */
  temp: number;
  /** Khoảng phút có mưa; `null` = khô ráo. */
  rain: [number, number] | null;
  /** Mưa to hoặc bão: chào cờ, thể dục phải vào trong nhà. */
  heavy: boolean;
}
export const WEATHER_LABEL: Record<WeatherKind, string> = {
  nang_diu: 'Nắng dịu', nang_gat: 'Nắng gắt', nhieu_may: 'Nhiều mây', mua_phun: 'Mưa phùn', mua_rao: 'Mưa rào', giong: 'Mưa giông', mua_lon: 'Mưa lớn', bao: 'Bão', gio_lanh: 'Gió mùa', ret: 'Rét đậm',
};
/** Dưới mức này cả trường mặc đồng phục mùa đông. */
export const COLD_BELOW = 20;
/** Trên mức này lớp học thiếu quạt, điều hòa bắt đầu khó chịu. */
export const HOT_ABOVE = 35;

interface Month {
  low: number;
  high: number;
  dry: WeatherKind;
  /** Kiểu mưa thường gặp và xác suất mỗi ngày. */
  wet: WeatherKind;
  chance: number;
  /** Khung giờ mưa bắt đầu. */
  from: readonly [number, number];
  /** Kéo dài bao nhiêu phút. */
  length: readonly [number, number];
  /** Xác suất bão trong những ngày mưa. */
  storm?: number;
}
const MORNING = [380, 520] as const, NOON = [660, 780] as const, AFTERNOON = [870, 960] as const, ALL_DAY = [375, 420] as const;
const m = (low: number, high: number, dry: WeatherKind, wet: WeatherKind, chance: number, from: Month['from'], length: Month['length'], storm = 0): Month => ({ low, high, dry, wet, chance, from, length, storm });

const winterNorth = m(12, 20, 'ret', 'mua_phun', 0.45, ALL_DAY, [240, 620]), springNorth = m(20, 28, 'nang_diu', 'mua_phun', 0.2, MORNING, [60, 180]);
const summerNorth = m(33, 39, 'nang_gat', 'giong', 0.32, AFTERNOON, [45, 120]), autumnNorth = m(23, 30, 'nang_diu', 'mua_rao', 0.18, AFTERNOON, [30, 80]), coldNorth = m(14, 22, 'gio_lanh', 'mua_phun', 0.12, MORNING, [60, 160]);
const coolCentral = m(19, 26, 'nhieu_may', 'mua_phun', 0.18, MORNING, [60, 180]), hotCentral = m(32, 39, 'nang_gat', 'giong', 0.12, AFTERNOON, [40, 90]), rainCentral = m(21, 28, 'nhieu_may', 'mua_lon', 0.48, ALL_DAY, [260, 620], 0.12);
const drySouth = m(27, 33, 'nang_diu', 'mua_rao', 0.04, NOON, [20, 40]), hotSouth = m(34, 37, 'nang_gat', 'mua_rao', 0.06, AFTERNOON, [20, 45]);
/** Nửa đầu cơn mưa miền Nam rơi vào trưa, nửa sau vào giờ tan học. */
const wetSouth = m(25, 32, 'nhieu_may', 'mua_rao', 0.55, NOON, [35, 90], 0.02);

/** Khí hậu 12 tháng của ba miền, phần tử đầu là Tháng 1. */
const CLIMATE: Record<Region, readonly Month[]> = {
  bac: [winterNorth, winterNorth, springNorth, springNorth, summerNorth, summerNorth, summerNorth, summerNorth, autumnNorth, autumnNorth, coldNorth, coldNorth],
  trung: [coolCentral, coolCentral, coolCentral, hotCentral, hotCentral, hotCentral, hotCentral, hotCentral, rainCentral, rainCentral, rainCentral, rainCentral],
  nam: [drySouth, drySouth, hotSouth, hotSouth, wetSouth, wetSouth, wetSouth, wetSouth, wetSouth, wetSouth, wetSouth, drySouth],
};

const cache = new Map<string, Weather>();
/** Thời tiết một ngày, suy ra từ mã trường, vùng miền và ngày nên không cần lưu. */
export function weatherOn(seed: number, region: Region, date: ISODate): Weather {
  const key = `${seed}-${region}-${date}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const month = CLIMATE[region][Number(date.slice(5, 7)) - 1] as Month;
  const roll = (salt: number) => hashId(`${date}|${region}|${seed}`, salt);
  // Nhiệt độ lên xuống theo đợt bốn ngày, không nhảy lung tung từng ngày.
  const day = diffDays('2026-01-01', date), spell = Math.floor(day / 4), part = (day - spell * 4) / 4;
  const wave = (n: number) => hashId(`${n}|${region}|${seed}`, 77);
  const mild = wave(spell) * (1 - part) + wave(spell + 1) * part;
  const level = Math.min(1, Math.max(0, mild * 0.8 + roll(1) * 0.2));
  let temp = Math.round(month.low + (month.high - month.low) * level);
  let kind = month.dry, rain: Weather['rain'] = null, heavy = false;
  if (roll(2) < month.chance) {
    kind = roll(3) < (month.storm ?? 0) ? 'bao' : month.wet;
    const window = region === 'nam' && month.wet === 'mua_rao' && roll(6) < 0.5 ? AFTERNOON : month.from;
    // Một phần cơn mưa rào miền Nam đổ xuống từ sáng sớm.
    const early = kind === 'mua_rao' && roll(7) < 0.14;
    const from = Math.round((early ? 385 : window[0]) + (early ? 30 : window[1] - window[0]) * roll(4));
    rain = kind === 'bao' ? [375, 1200] : [from, Math.round(from + month.length[0] + (month.length[1] - month.length[0]) * roll(5))];
    heavy = kind === 'bao' || kind === 'mua_lon' || kind === 'giong' || kind === 'mua_rao';
    temp = Math.max(month.low, temp - (heavy ? 3 : 1));
  } else if (kind === 'nang_gat' && temp < 34) kind = 'nang_diu';
  else if (kind === 'ret' && temp > 17) kind = 'gio_lanh';
  else if (kind === 'nhieu_may' && roll(8) < 0.5) kind = 'nang_diu';
  const weather: Weather = { kind, temp, rain, heavy };
  if (cache.size > 900) cache.clear();
  cache.set(key, weather);
  return weather;
}

type WeatherState = Pick<SchoolState, 'seed' | 'place' | 'date'>;
export const weatherToday = (state: WeatherState): Weather => weatherOn(state.seed, placeInfo(state.place).region, state.date);
export const isRaining = (w: Weather, minute: number): boolean => w.rain !== null && minute >= w.rain[0] && minute < w.rain[1];
/** Mưa to đúng lúc này: hoạt động ngoài sân chuyển vào trong nhà. */
export const pouring = (w: Weather, from: number, to = from + 1): boolean => w.heavy && w.rain !== null && w.rain[0] < to && w.rain[1] > from;
const soften = (t: number): number => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); };
/** Cơn mưa nặng hạt dần rồi ngớt dần, 0–1. */
export function rainPower(w: Weather, minute: number): number {
  if (!w.rain || !isRaining(w, minute)) return 0;
  const [from, to] = w.rain, turn = Math.min(16, (to - from) / 3);
  return Math.max(0.05, soften(Math.min((minute - from) / turn, (to - minute) / turn)));
}
/** Mây che trời, 0–1: kéo tới từ hơn một tiếng trước cơn mưa, tạnh rồi mới tan dần. */
export function cloudCover(w: Weather, minute: number): number {
  if (!w.rain) return w.kind === 'nhieu_may' ? 0.45 : 0;
  const [from, to] = w.rain, calm = 0.28;
  return calm + (0.8 - calm) * soften(minute < from ? (minute - from + 75) / 75 : minute < to ? 1 : 1 - (minute - to) / 60);
}
export const isCold = (w: Weather): boolean => w.temp < COLD_BELOW;
export const isHot = (w: Weather): boolean => w.temp > HOT_ABOVE;
/** Biểu tượng đang hiện: tạnh mưa thì trời lại quang. */
export function weatherNow(w: Weather, minute: number): { icon: 'nang' | 'may' | 'mua' | 'giong' | 'lanh'; label: string } {
  if (isRaining(w, minute)) return { icon: w.kind === 'giong' || w.kind === 'bao' ? 'giong' : 'mua', label: WEATHER_LABEL[w.kind] };
  if (w.rain) return { icon: w.temp < COLD_BELOW ? 'lanh' : 'may', label: w.kind === 'bao' ? 'Gió mạnh' : 'Nhiều mây' };
  return { icon: w.kind === 'nhieu_may' ? 'may' : w.kind === 'gio_lanh' || w.kind === 'ret' ? 'lanh' : 'nang', label: WEATHER_LABEL[w.kind] };
}
