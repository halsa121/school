import type { WorkerAttitude, WorkerRole } from '../types';

export interface WorkerDef {
  id: WorkerRole;
  name: string;
  /** Việc trong ngày. */
  duty: string;
  /** Lương tháng thấp nhất và cao nhất. */
  salary: readonly [number, number];
  /** Tỉ lệ chọn thầy cô nam; chỉ để tên và giới tính cho tự nhiên. */
  men: number;
}
export const WORKER_DEFS: readonly WorkerDef[] = [
  { id: 'bao_ve', name: 'Bảo vệ', duty: 'Trực cổng, trông nhà xe, điều phối giờ tan học, nhắc hàng rong và mũ bảo hiểm', salary: [3_800_000, 7_200_000], men: 0.92 },
  { id: 'lao_cong', name: 'Lao công', duty: 'Dọn hành lang, phòng học, nhà vệ sinh mỗi ngày', salary: [3_400_000, 6_200_000], men: 0.2 },
  { id: 'can_tin', name: 'Nhân viên căn tin', duty: 'Nấu nướng, bán hàng nhanh và sạch, tăng doanh thu căn tin', salary: [3_600_000, 6_800_000], men: 0.3 },
  { id: 'bep_ktx', name: 'Nhân viên Nhà ăn Ký túc xá', duty: 'Nấu ba bữa mỗi ngày cho khu nội trú', salary: [3_800_000, 7_000_000], men: 0.3 },
  { id: 'tap_hoa_ktx', name: 'Nhân viên Tạp hóa Ký túc xá', duty: 'Trông quầy sáng sớm, chiều tối và giữa giờ tự học', salary: [3_500_000, 6_000_000], men: 0.3 },
  { id: 'thu_thu', name: 'Thủ thư', duty: 'Giữ sách, giữ yên tĩnh, giúp giờ tự học hiệu quả hơn', salary: [4_200_000, 7_600_000], men: 0.25 },
  { id: 'y_te', name: 'Nhân viên y tế', duty: 'Chăm em ốm mệt, bớt nghỉ học, xử lý êm chuyện đau bụng', salary: [4_800_000, 8_600_000], men: 0.25 },
];
export const workerDef = (role: WorkerRole): WorkerDef => WORKER_DEFS.find((d) => d.id === role) as WorkerDef;

/** Thái độ phục vụ: cộng, trừ vào chất lượng công việc và Hạnh phúc của trường. */
export const ATTITUDES: Record<WorkerAttitude, { name: string; quality: number; joy: number; weight: number }> = {
  nhiet_tinh: { name: 'Nhiệt tình', quality: 6, joy: 0.3, weight: 22 },
  tan_tuy: { name: 'Tận tụy', quality: 8, joy: 0.2, weight: 18 },
  can_than: { name: 'Cẩn thận', quality: 5, joy: 0, weight: 20 },
  vui_ve: { name: 'Vui vẻ', quality: 2, joy: 0.4, weight: 16 },
  kho_tinh: { name: 'Hơi khó tính', quality: 0, joy: -0.4, weight: 14 },
  lo_la: { name: 'Lơ là', quality: -12, joy: -0.3, weight: 10 },
};
