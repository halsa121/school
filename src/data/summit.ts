import type { StormId, SummitAct } from '../types';

export const STORM_NAME: Readonly<Record<StormId, string>> = { chay_suat: 'Tin đồn chạy suất vào Lớp Chuyên', ep_hoc: 'Tranh cãi ép học ở khối Chuyên', hoc_phi: 'Phụ huynh phản ứng học phí Liên cấp', an_toan: 'Sự cố bán trú, xe đưa đón' };

export const STORMS_LIST: readonly StormId[] = ['chay_suat', 'ep_hoc', 'hoc_phi', 'an_toan'];

/** Hệ quả nhìn thấy trước của những lựa chọn riêng Giai đoạn IV. */
export const ACT_TEXT: Readonly<Record<SummitAct, readonly { text: string; good: boolean }[]>> = {
  kem_ca_nhom: [{ text: 'Kèm riêng 10 tuần, 2 triệu mỗi em', good: true }],
  chuyen_ca_nhom: [{ text: 'Sang lớp cùng khối nhẹ hơn, hết áp lực', good: true }, { text: 'Lớp Chuyên bớt người', good: false }],
  minh_bach: [{ text: 'Giữ được Uy tín và điểm Kiểm định', good: true }],
  che_giau: [{ text: 'Có thể vỡ lở, mất nhiều Uy tín', good: false }, { text: 'Bị trừ khi Kiểm định cấp Quốc gia', good: false }],
  tin_moi_truong: [{ text: 'Hài lòng càng cao càng dễ ở lại', good: true }, { text: 'Có thể mất thầy cô trụ cột', good: false }],
  giu_danh_hieu: [{ text: 'Trao danh hiệu Nhà giáo Ưu tú của Trường', good: true }],
  dai_le_lon: [{ text: 'Mời đủ các khóa, quyên góp nhiều', good: true }],
  dai_le_nho: [{ text: 'Gặp mặt ấm cúng, quyên góp ít hơn', good: true }],
};
