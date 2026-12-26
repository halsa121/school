import { ADULT_RISE, SHRUNK, withStature, type Costume, type Mood, type Pose } from '../art/character';
import type { Actor } from '../engine/actors';
import type { Dweller } from '../engine/campusScene';
import { crewLook } from '../engine/crew';
import { isFormalDay } from '../engine/festive';
import { hashId } from '../engine/hash';
import { adultLook } from '../engine/traffic';
import { weatherToday } from '../engine/weather';
import { upsetAs } from './feelings';
import type { Appearance, Gender, Person, RoomTypeId, SchoolState, StaffGear } from '../types';

/**
 * Phân vai cho lớp vẽ: nét mặt theo việc đang làm, chiều cao theo khối lớp, đồ đeo theo vai trò.
 * Chỉ suy ra từ trạng thái mô phỏng để vẽ, không ghi ngược lại điều gì.
 */

const FOCUSED: ReadonlySet<Pose> = new Set<Pose>(['read', 'mark', 'write', 'sit_back', 'push']);
const NERVOUS: ReadonlySet<string> = new Set(['nhoi_bai', 'xem_phong_thi', 'chay_muon', 'be_vo', 'viet_kiem_diem', 'xoa_hinh', 'tim_sach']);
/** Nét mặt đang hiện: mười kiểu của bộ nhân vật, suy từ tư thế, chỗ đứng và tâm trạng. */
export function moodOf(a: Pick<Actor, 'personId' | 'kind' | 'pose' | 'task' | 'rush' | 'bubble' | 'expression' | 'zone'>, where: RoomTypeId | null, testing: boolean): Mood {
  // Bong bóng buồn thì mặt buồn, bong bóng bực thì mặt cau.
  if (a.expression === 'gian') return upsetAs(a.personId) === 'gan_do' ? 'gian' : 'buon';
  if (where === 'phong_y_te' && a.kind === 'student') return a.pose === 'lie' ? 'om' : a.pose === 'sit_chat' ? 'dau' : a.expression;
  if (a.bubble?.kind === 'tim') return 'ngai';
  if (a.kind === 'student' && (a.rush || (a.task !== null && NERVOUS.has(a.task)) || (testing && where !== null && hashId(a.personId, 171) < 0.3))) return 'lo_au';
  if (a.expression === 'met' || a.expression === 'buon') return a.expression;
  return FOCUSED.has(a.pose) || a.task === 'coi_thi' || a.task === 'cham_bai' ? 'tap_trung' : a.expression;
}

const ELDER = /bac|muoi_tieu/;
export type AgeGroup = 'tre' | 'trung_nien' | 'lon_tuoi';
/** Lứa tuổi của thầy cô, tính tới ngày đang chơi. */
export function ageGroupOf(person: Pick<Person, 'birthDate' | 'appearance'>, date: string): AgeGroup {
  const years = Number(date.slice(0, 4)) - Number(person.birthDate.slice(0, 4));
  return years >= 50 || ELDER.test(person.appearance.hairColor) ? 'lon_tuoi' : years >= 35 ? 'trung_nien' : 'tre';
}

const geared = new WeakMap<Appearance, Map<string, Appearance>>();
/** Thêm đồ đeo theo vai trò; cùng đầu vào luôn trả về cùng một đối tượng để kho hình nhận ra. */
export function withGear(look: Appearance, extra: readonly StaffGear[]): Appearance {
  if (extra.length === 0) return look;
  let table = geared.get(look);
  if (!table) geared.set(look, (table = new Map()));
  const key = extra.join();
  let out = table.get(key);
  if (!out) table.set(key, (out = { ...look, gear: [...(look.gear ?? []), ...extra] }));
  return out;
}

const SPORTS: ReadonlySet<Costume> = new Set<Costume>(['gv_the_thao', 'co_the_thao', 'co_polo_the_duc', 'th_the_thao', 'th_polo_the_duc']);
const LENSES: readonly StaffGear[] = ['kinh_lao'], WHISTLE: readonly StaffGear[] = ['coi'], RED_BAND: readonly StaffGear[] = ['bang_xung_kich'];
/** Khối 10 thấp hơn đàn anh một điểm ảnh; thầy cô lớn tuổi đeo kính lão; trực Xung kích đeo băng đỏ. */
export function castLook(look: Appearance, person: Person, costume: Costume, task: Actor['task'], date: string): Appearance {
  if (person.kind === 'student') return withStature(task === 'xung_kich' ? withGear(look, RED_BAND) : look, person.classId?.startsWith('10') ? -1 : 0);
  return withGear(look, SPORTS.has(costume) ? WHISTLE : ageGroupOf(person, date) === 'lon_tuoi' && !look.accessories.includes('kinh') ? LENSES : []);
}

/** Bộ đồ của Hiệu trưởng: thầy mặc vét sẫm, mùa nóng sơ mi trắng dài tay thắt cà vạt; cô mặc áo dài lụa ngày lễ và sáng Thứ 2, còn lại mặc vét. */
export function principalCostume(state: Pick<SchoolState, 'principal' | 'date' | 'seed' | 'place'>): Costume {
  const formal = isFormalDay(state.date) || new Date(`${state.date}T00:00:00Z`).getUTCDay() === 1, { temp } = weatherToday(state);
  if (state.principal === 'nu') return formal ? 'co_dai_lua' : temp < 20 ? 'co_bo_vest' : 'co_vest_quan';
  return formal || temp < 28 ? 'th_vest_than' : 'th_ca_vat';
}

/** Người ở khu nội trú mặc gì vào giờ này. */
export function dwellerWear(d: Pick<Dweller, 'id' | 'role' | 'home' | 'where'>, worker: { id: string; gender: Gender } | null, cold: boolean, minute: number): { look: Appearance | null; costume: Costume | null } {
  if (d.role === 'bep') return { look: worker ? crewLook(worker, ['luoi_trum_toc', 'khau_trang', 'gang_trong']) : adultLook(d.id), costume: 'ct_chia_com' };
  if (d.role === 'tap_hoa') return { look: worker ? crewLook(worker, ['mu_vai']) : adultLook(d.id), costume: cold ? 'ct_ni_dong' : 'ct_polo_tap_de' };
  // Tối về phòng thì thay đồ ngủ, sáng dậy mới thay đồng phục.
  return { look: null, costume: d.role === 'hoc_sinh' && d.home && (minute >= 1200 || minute < 360) && d.where !== 'duong' ? 'ngu_ktx' : null };
}

const STANDING: ReadonlySet<Pose> = new Set<Pose>(['idle', 'walk', 'run', 'cheer', 'read', 'teach', 'racket', 'back', 'walk_back', 'kick', 'jump', 'turn', 'wave', 'talk', 'throw', 'write', 'sweep', 'push', 'stretch', 'hands_back', 'hold_up', 'umbrella', 'umbrella_walk', 'snack', 'drum', 'cymbal', 'punch', 'tiptoe', 'arm_over', 'sack', 'clap', 'don_coat']);
/** Món đồ cầm tay canh theo người cao kiểu cũ: người đứng nay thấp hơn nên bàn tay hạ xuống chừng này. */
export const handDrop = (pose: Pose, up: number, grown: boolean): number => (up > -12 ? 0 : STANDING.has(pose) ? SHRUNK - (grown ? ADULT_RISE - 1 : 0) : 1);
/** Đỉnh đầu cách chân bao xa, để đặt bong bóng và lời nói sát trên tóc. */
export const headTop = (pose: Pose): number => (pose === 'lie' ? 34 : pose === 'sit_floor' || pose === 'squat' ? 41 : pose === 'sit_back' || pose === 'sleep_back' || pose === 'ride' ? 48 : pose === 'sit_chat' || pose === 'guitar' ? 50 : pose === 'bike' || pose === 'bike_eat' ? 58 : pose.startsWith('sit') || pose === 'eat' || pose === 'mark' ? 53 : 47);

export interface Visitor { look: Appearance; costume: Costume; pose: Pose; x: number; y: number; flip?: boolean; prop: 'giao_an' | 'bo_hoa' }
const guestLook = (id: string, gender: Gender, hairStyle: Appearance['hairStyle'], gear: readonly StaffGear[]): Appearance => ({ ...adultLook(id, gender), hairStyle, ...(gear.length > 0 ? { gear } : {}) });
const INSPECTORS: readonly Visitor[] = [
  { look: guestLook('thanh-tra-1', 'nam', 'gvm_vuot_bong', ['the_ten']), costume: 'th_vest_xam', pose: 'idle', x: 652, y: 476, prop: 'giao_an' },
  { look: guestLook('thanh-tra-2', 'nu', 'gvn_cuon_dung', ['the_ten', 'kinh_tron']), costume: 'co_bo_vest', pose: 'talk', x: 688, y: 480, flip: true, prop: 'giao_an' },
];
const ALUMNI: readonly Visitor[] = [
  { look: guestLook('cuu-hs-1', 'nu', 'gvn_nua_kep', []), costume: 'co_nhat_vay_xoe', pose: 'idle', x: 652, y: 476, prop: 'bo_hoa' },
  { look: guestLook('cuu-hs-2', 'nam', 'gvm_dau_phay', []), costume: 'th_xanh_nhat', pose: 'idle', x: 686, y: 480, flip: true, prop: 'bo_hoa' },
];
/** Khách đứng cạnh thềm sảnh: Đoàn Thẩm định trong ngày hẹn, cựu học sinh về thăm thầy cô ngày 20/11. */
export function visitorsAt(state: Pick<SchoolState, 'date' | 'accreditation' | 'alumni'>, minute: number): readonly Visitor[] {
  if (state.accreditation.on === state.date) return minute >= 450 && minute < 660 ? INSPECTORS : [];
  return state.date.endsWith('-11-20') && state.alumni.length > 0 && minute >= 435 && minute < 690 ? ALUMNI : [];
}
