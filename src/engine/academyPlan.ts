import type { Pose } from '../art/character';
import type { AcademyWing } from '../types';
import { ROOM_H, WORLD } from './worldLayout';

/** Bản vẽ Học viện Tinh Hoa: lâu đài năm gian, đại sảnh ở giữa, đường xe vào ngay trước thềm. */
export type SalonId = 'dai_sanh' | 'phong_tiec' | 'tu_van' | 'ngon_ngu' | 'ho_boi' | 'thu_vien' | 'hoa_nhac' | 'lop' | 'phong_nghi' | 'trung_bay' | 'thien_van';
export const MANOR = { x: 620, wall: 14, roomW: 250, hallW: 330, gap: 10, slab: 26, gateX: 96, fountainX: 400, gardenX: 2120, width: 2560, curb: 714, lane: 784, hedge: 820, stairY: 704, /** Thảm cỏ vẽ thêm dưới hàng rào. */ lawn: 140 } as const;
export const MANOR_STRIDE = ROOM_H + MANOR.slab;
export interface Spot { x: number; y: number; pose: Pose; facing: 1 | -1; /** Ngập dưới nước chừng này điểm ảnh. */ sunk?: number }
export interface SalonCell { key: string; salon: SalonId; /** Lớp thứ mấy, với phòng lớp học. */ klass?: number; x: number; y: number; w: number; h: number; floor: number }

const widthOfCol = (col: number): number => (col === 2 ? MANOR.hallW : MANOR.roomW);
export const colX = (col: number): number => { let x = MANOR.x + MANOR.wall; for (let i = 0; i < col; i++) x += widthOfCol(i) + MANOR.gap; return x; };
export const manorRight = colX(4) + MANOR.roomW + MANOR.wall;
export const hallX = colX(2) + MANOR.hallW / 2;
/** Mỗi tầng trên là một khóa lớp: thêm một lớp mỗi khối thì lâu đài cao thêm một tầng. */
export const manorFloors = (streams: number): number => 1 + Math.max(1, Math.min(3, streams));
const UPPER: readonly (readonly SalonId[])[] = [['lop', 'thu_vien', 'hoa_nhac', 'lop', 'lop'], ['lop', 'phong_nghi', 'trung_bay', 'lop', 'lop'], ['lop', 'lop', 'thien_van', 'lop', 'phong_nghi']];
export function salonCells(streams: number): SalonCell[] {
  const rows: (readonly SalonId[])[] = [['phong_tiec', 'tu_van', 'dai_sanh', 'ngon_ngu', 'ho_boi'], ...UPPER.slice(0, manorFloors(streams) - 1)];
  let klass = 0;
  return rows.flatMap((row, f) => row.map((salon, col): SalonCell => {
    const own = salon === 'lop' ? { klass: klass++ } : {};
    return { key: `${f + 1}-${col}`, salon, ...own, x: colX(col), y: WORLD.baseY - f * MANOR_STRIDE - ROOM_H, w: widthOfCol(col), h: ROOM_H, floor: f + 1 };
  }));
}
/** Khu nâng cấp của từng phòng; phòng chung ăn theo bậc phòng học hoặc phòng tiệc. */
export const wingOf = (salon: SalonId): AcademyWing => ({ dai_sanh: 'phong_tiec', phong_tiec: 'phong_tiec', tu_van: 'tu_van', ngon_ngu: 'ngon_ngu', ho_boi: 'ho_boi', thu_vien: 'thu_vien', hoa_nhac: 'hoa_nhac', lop: 'lop', phong_nghi: 'phong_tiec', trung_bay: 'hoa_nhac', thien_van: 'thu_vien' } as const)[salon];

const at = (x: number, y: number, pose: Pose, facing: 1 | -1 = 1, sunk?: number): Spot => ({ x, y, pose, facing, ...(sunk === undefined ? {} : { sunk }) });
/** Chỗ của học sinh trong từng phòng, tọa độ tính trong phòng. Đồ đạc vẽ theo đúng các chỗ này. */
export const SALON_SPOTS: Readonly<Record<SalonId, readonly Spot[]>> = {
  dai_sanh: [at(62, 182, 'talk'), at(88, 182, 'talk', -1), at(246, 184, 'talk'), at(272, 184, 'talk', -1), at(120, 190, 'read'), at(212, 190, 'idle', -1)],
  phong_tiec: [...[44, 74, 104, 134, 164, 194].map((x, i) => at(x, 160, 'sit_chat', i % 2 ? -1 : 1)), ...[44, 74, 104, 134, 164, 194].map((x) => at(x, 191, 'sit_back'))],
  tu_van: [at(86, 180, 'sit_side'), at(150, 180, 'sit_side', -1), at(196, 168, 'read', -1), at(224, 186, 'idle', -1)],
  ngon_ngu: [at(50, 174, 'sit_side'), at(98, 174, 'sit_side', -1), at(150, 184, 'sit_side'), at(198, 184, 'sit_side', -1), at(126, 156, 'talk'), at(216, 158, 'read', -1)],
  ho_boi: [at(84, 199, 'idle', 1, 27), at(128, 212, 'idle', -1, 27), at(168, 197, 'idle', 1, 27), at(214, 209, 'idle', -1, 27), at(34, 152, 'idle')],
  thu_vien: [at(64, 190, 'sit_back'), at(98, 190, 'sit_back'), at(132, 190, 'sit_back'), at(166, 190, 'sit_back'), at(204, 158, 'read', -1), at(34, 162, 'back')],
  hoa_nhac: [at(118, 166, 'sit_side'), at(196, 172, 'sit_chat', -1), at(226, 176, 'sit_chat', -1), at(66, 182, 'talk'), at(262, 182, 'read', -1), at(164, 190, 'back')],
  lop: [46, 78, 110, 142, 174, 206].flatMap((x) => [at(x, 166, 'sit_back'), at(x, 191, 'sit_back')]),
  phong_nghi: [at(52, 178, 'sit_side'), at(104, 178, 'sit_side', -1), at(168, 176, 'sit_chat'), at(194, 176, 'sit_chat', -1), at(138, 156, 'talk', -1)],
  trung_bay: [at(70, 176, 'back'), at(150, 182, 'talk'), at(176, 182, 'talk', -1), at(258, 176, 'back')],
  thien_van: [at(120, 176, 'hold_up'), at(232, 182, 'read', -1), at(66, 182, 'talk'), at(92, 182, 'talk', -1)],
};
/** Ngoài vườn: tọa độ thật trong cảnh. */
export const GARDEN_SPOTS: readonly Spot[] = [at(MANOR.gardenX - 26, 692, 'talk'), at(MANOR.gardenX, 692, 'talk', -1), at(MANOR.gardenX + 60, 694, 'sit_chat'), at(MANOR.gardenX + 86, 694, 'sit_chat', -1), at(MANOR.gardenX + 190, 692, 'read', -1), at(MANOR.fountainX - 74, 696, 'talk'), at(MANOR.fountainX - 48, 696, 'talk', -1), at(MANOR.fountainX + 78, 694, 'read', -1)];
/** Chỗ thầy cô đứng dạy, tọa độ trong phòng. */
export const TEACH_SPOTS: Partial<Record<SalonId, Spot>> = { lop: at(54, 140, 'teach'), ngon_ngu: at(72, 150, 'teach'), tu_van: at(118, 152, 'talk', -1), hoa_nhac: at(88, 158, 'teach'), ho_boi: at(50, 150, 'hold_up'), thu_vien: at(226, 176, 'idle', -1) };
