import { weatherToday, type Weather } from '../engine/weather';
import { phenomenaOn, type Phenomena } from '../engine/phenomena';
import { placeInfo } from '../engine/place';
import { getSlot } from '../engine/worldLayout';
import { NO_PREVIEW, stage, type Preview } from './motion/stage';
import type { Region, SchoolState } from '../types';

/**
 * Trường như bảng thử nghiệm muốn xem: đổi cấp, số tầng, mùa, thời tiết trên một bản sao chỉ dùng để vẽ.
 * Trạng thái thật, bản lưu và mô phỏng không hề hay biết.
 */
let shownAs: { from: SchoolState; preview: Preview; state: SchoolState } | null = null;

export function previewOf(real: SchoolState): SchoolState {
  const { preview } = stage;
  if (preview === NO_PREVIEW) return real;
  if (shownAs?.from === real && shownAs.preview === preview) return shownAs.state;
  const { level, floors, month, rooms } = preview, state = { ...real };
  if (level !== null) state.level = level;
  if (floors !== null) { state.grounds = { ...real.grounds, floors }; state.rooms = real.rooms.filter((r) => getSlot(r.slot).floor <= floors); }
  if (rooms !== null) state.rooms = state.rooms.map((r) => ({ ...r, level: rooms }));
  if (month !== null) state.date = `${real.date.slice(0, 5)}${String(month).padStart(2, '0')}${real.date.slice(7)}`;
  shownAs = { from: real, preview, state };
  return state;
}

/** Trời đang vẽ: trời thật, hoặc trời do bảng thử nghiệm chọn. */
export function weatherShown(state: SchoolState, minute: number): { weather: Weather; now: Phenomena } {
  const kind = stage.preview.weather, home = placeInfo(state.place).region;
  const weather: Weather = kind === null ? weatherToday(state)
    : kind === 'nong' ? { kind: 'nang_gat', temp: 38, rain: null, heavy: false }
    : kind === 'ret' ? { kind: 'ret', temp: 12, rain: null, heavy: false }
    : { kind: 'giong', temp: 27, rain: [minute - 45, minute + 45], heavy: true };
  const region: Region = kind === 'ret' ? 'bac' : home;
  return { weather, now: phenomenaOn(state.seed, region, state.date, minute, weather) };
}

const COLD_PLACE = { provinceId: '01', ward: 0 }, WARM_PLACE = { provinceId: '79', ward: 0 };
const WEEK = 7 * 86_400_000;
let dressed: { from: SchoolState; weather: Preview['weather']; state: SchoolState } | null = null;
/** Người trong cảnh mặc theo trời đang xem: trời rét thì mượn một ngày cùng thứ giữa mùa đông Hà Nội, trời nóng thì mượn trời miền Nam. */
export function dressedFor(state: SchoolState): SchoolState {
  const { weather } = stage.preview;
  if (weather === null) return state;
  if (dressed?.from === state && dressed.weather === weather) return dressed.state;
  let out: SchoolState = { ...state, place: WARM_PLACE };
  if (weather === 'ret') {
    const start = new Date(`${state.date.slice(0, 4)}-01-05T00:00:00Z`), wanted = new Date(`${state.date}T00:00:00Z`).getUTCDay();
    start.setUTCDate(start.getUTCDate() + ((wanted - start.getUTCDay() + 7) % 7));
    const days = Array.from({ length: 7 }, (_, n) => new Date(start.getTime() + n * WEEK).toISOString().slice(0, 10));
    const at = (date: string): SchoolState => ({ ...state, place: COLD_PLACE, date });
    out = at(days.reduce((best, d) => (weatherToday(at(d)).temp < weatherToday(at(best)).temp ? d : best)));
  }
  dressed = { from: state, weather, state: out };
  return out;
}
