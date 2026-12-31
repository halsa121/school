import { GAME_CONFIG } from '../config/gameConfig';
import { ROOM_DEFS, scaled } from '../data/rooms';
import type { FeedItem, GateMode, Room, SchoolState, Student } from '../types';
import { diffDays } from '../utils/date';
import { clamp } from '../utils/format';
import type { ActionResult } from './actions';
import { bellsOf } from './bells';
import { branchStudents } from './branchCore';
import { slipOf } from './classLife';
import { postNotice } from './eventsEngine';
import { hashId } from './hash';
import { isAbsent } from './learning';
import { newRng } from './rng';
import { weekdayIndex } from './timetable';
import { isRaining, weatherToday } from './weather';
import { rippleOf } from './ripples';
import { STREET_GATE_X, roomRect, type Rect } from './worldLayout';
import { headcount } from './review';

const G = GAME_CONFIG.gates;
type GateState = Pick<SchoolState, 'level' | 'rooms' | 'workers' | 'gateModes'>;

export interface Gate {
  /** Mã phòng của cổng phụ, `chinh` = cổng chính. */
  id: string;
  name: string;
  /** Giữa lối đi. */
  x: number;
  capacity: number;
  mode: GateMode;
  guarded: boolean;
}

const sideRooms = (rooms: readonly Room[]): Room[] => rooms.filter((r) => r.type === 'cong_phu').sort((a, b) => roomRect(a).x - roomRect(b).x);
const middle = (r: Rect): number => r.x + r.w / 2;
export const gateModeOf = (state: Pick<SchoolState, 'gateModes'>, id: string): GateMode => state.gateModes[id] ?? 'cao_diem';

/** Mọi cổng của trường; bảo vệ được chia từ cổng chính ra, thiếu người thì cổng xa nhất bỏ trống. */
export function gatesOf(state: GateState): Gate[] {
  const guards = state.workers.filter((w) => w.role === 'bao_ve').length, sides = sideRooms(state.rooms), main = guards >= 1 || state.level < 2;
  return [
    { id: 'chinh', name: 'Cổng chính', x: STREET_GATE_X, capacity: Math.round(G.main * (main ? 1 : G.mainNoGuard)), mode: 'suot_ngay', guarded: main },
    ...sides.map((r, i): Gate => {
      const guarded = guards >= i + 2;
      return { id: r.id, name: sides.length > 1 ? `Cổng phụ ${i + 1}` : 'Cổng phụ', x: middle(roomRect(r)), capacity: Math.round((ROOM_DEFS.cong_phu.levels[r.level - 1]?.capacity ?? 0) * (guarded ? 1 : G.noGuard)), mode: gateModeOf(state, r.id), guarded };
    }),
  ];
}
export const unmannedGates = (state: GateState): Gate[] => gatesOf(state).filter((g) => !g.guarded);

/** Cổng phụ mở lúc đến trường, tan học (Thứ 7 tan trưa); chế độ suốt ngày thì mở từ sáng tới khi về hết. */
export function gateOpen(state: Pick<SchoolState, 'date' | 'place' | 'seed'>, gate: Gate, minute: number, half: boolean): boolean {
  if (gate.id === 'chinh') return true;
  const b = bellsOf(state), close = (half ? b.noon : b.leave) + 60, first = b.morning[0]?.[0] ?? b.review;
  if (minute >= close + 60) return false;
  return gate.mode === 'suot_ngay' || minute < first + 10 || (minute >= (half ? b.noon : b.leave) - 10 && minute < close);
}

export interface GateLoad {
  gates: Gate[];
  /** Số em kịp qua cổng mỗi sáng. */
  capacity: number;
  /** Trên 1 là ùn. */
  pressure: number;
  /** 0 = thông thoáng, 1 = tắc cứng. */
  jam: number;
  /** Những thứ đang làm cổng chậm hơn. */
  causes: string[];
}
/** Sáng nay cổng trường đông tới đâu. */
export function gateLoad(state: SchoolState): GateLoad {
  const gates = gatesOf(state), capacity = gates.reduce((sum, g) => sum + g.capacity, 0), causes: string[] = [];
  const w = weatherToday(state), b = bellsOf(state), wet = isRaining(w, b.review - 25) || isRaining(w, b.review), storm = wet && w.heavy;
  const factor = (yes: boolean, by: number, why: string) => { if (yes) causes.push(why); return yes ? by : 1; };
  const wide = Math.max(0, state.grounds.columns / gates.length - G.wideFrom) * G.wide, crowd = (headcount(state) - branchStudents(state).length) / capacity;
  if (crowd > 1) causes.push('quá đông cho số cổng');
  if (wide > 0) causes.push('dãy nhà quá dài');
  const slow = factor(storm, G.storm, 'mưa lớn') * factor(wet && !storm, G.rain, 'trời mưa') * factor(state.policies.cong_truong === 'bat_buoc', G.walkBikes, 'dắt xe qua cổng')
    * factor(state.policies.hang_rong === 'thoai_mai' && state.level >= GAME_CONFIG.vendors.thirdSpotLevel, G.stalls, 'hàng rong đông');
  if (gates.some((g) => !g.guarded)) causes.push('có cổng chưa ai trực');
  const pressure = (crowd + wide) * slow * (1 - rippleOf(state, 'phan_luong') / 100);
  return { gates, capacity, pressure, jam: clamp(pressure - 1, 0, 1), causes };
}

const between = ([low, high]: readonly [number, number], jam: number): number => (jam > 0 ? low + (high - low) * jam : 0);
/** Kẹt ngoài cổng nên vào trễ, dù em đi đúng giờ. */
export const stuckAtGate = (state: Pick<SchoolState, 'date'>, jam: number, student: Pick<Student, 'id'>): boolean => jam > 0 && hashId(student.id + state.date, 143) < between(G.late, jam);
/** Sáng nay có vào trễ không, vì mình hay vì cổng. */
export const lateToday = (state: SchoolState, jam: number, student: Student): boolean => slipOf(state, student) === 'di_muon' || stuckAtGate(state, jam, student);

/** Chốt sổ ở cổng, ngay sau khi Đội Xung kích chấm: học sinh bực, phụ huynh kể nhau nghe. */
export function gateRush(state: SchoolState): { state: SchoolState; feed: FeedItem[] } {
  const { jam, causes } = gateLoad(state), stuck = state.students.filter((s) => stuckAtGate(state, jam, s) && !isAbsent(state, s)).length;
  const empty = weekdayIndex(state.date) === 0 && state.level >= 2 ? unmannedGates(state) : [];
  const warn: FeedItem[] = empty.length > 0 ? [{ icon: 'nguoi', text: `${empty.map((g) => g.name).join(', ')} chưa có Bảo vệ trực, học sinh dễ lẻn ra ngoài.`, tone: 'xau' }] : [];
  if (jam === 0) return { state: state.gateJam ? { ...state, gateJam: null } : state, feed: warn };
  const last = state.confessions.find((c) => c.templateId === 'don_cong')?.date, quiet = !last || diffDays(last, state.date) >= G.postWait;
  let next: SchoolState = {
    ...state, gateJam: { date: state.date, late: stuck, jam },
    happiness: clamp(state.happiness - between(G.joy, jam), 0, 100), wordOfMouth: Math.max(0, state.wordOfMouth - between(G.word, jam)),
  };
  if (quiet && hashId(state.date + state.seed, 144) < between(G.post, jam)) next = postNotice(next, 'don_cong', newRng(state, 35));
  // Ngày nào cũng ùn thì chỉ nhắc vào đầu tuần, hoặc hôm có chuyện khác thường.
  const tell = !state.gateJam || weekdayIndex(state.date) === 0 || causes.includes('mưa lớn');
  return { state: next, feed: tell ? [...warn, { icon: 'nguoi', text: `Dồn ứ cổng trường${stuck > 0 ? `, ${stuck} em vào trễ oan` : ''}: ${causes.join(', ')}. Khu phố bàn tán, Truyền miệng giảm.`, tone: 'xau' }] : warn };
}

/** Cổng mở mà không ai trực thì chuyện trốn tiết dễ xảy ra hơn mấy lần. */
export function truancy(state: GateState): number {
  return gatesOf(state).reduce((sum, g) => sum + (g.guarded ? 0 : G.truancy.unmanned) + (g.id !== 'chinh' && g.mode === 'suot_ngay' ? G.truancy.allDay * (g.guarded ? 0.5 : 2) : 0), 1) * (1 - scaled(GAME_CONFIG.roomEffects.counsel, state.rooms.find((r) => r.type === 'phong_tam_ly')?.level ?? 0) / 100);
}
/** Cổng phụ mở suốt ngày thì đi lại đỡ vòng vèo. */
export const gateJoy = (state: GateState): number => gatesOf(state).filter((g) => g.id !== 'chinh' && g.mode === 'suot_ngay' && g.guarded).length * G.openJoy;

export const GATE_MODES: Record<GateMode, string> = { cao_diem: 'Chỉ mở giờ cao điểm', suot_ngay: 'Mở suốt ngày học' };
export function setGateMode(state: SchoolState, id: string, mode: GateMode): ActionResult {
  const gate = gatesOf(state).find((g) => g.id === id && g.id !== 'chinh');
  if (!gate) return { state, ok: false, message: 'Không tìm thấy cổng này.' };
  if (gate.mode === mode) return { state, ok: false, message: 'Cổng đang để chế độ này rồi.' };
  return { state: { ...state, gateModes: { ...state.gateModes, [id]: mode } }, ok: true, message: `${gate.name}: ${GATE_MODES[mode].toLocaleLowerCase('vi')}.` };
}
