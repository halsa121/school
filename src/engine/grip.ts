import type { ToolId } from '../data/activities';
import type { FestProp } from './festivalScene';

/** Điểm tay cầm trên hình món đồ, và chỗ bàn tay so với chân nhân vật. */
export const GRIP: Readonly<Record<FestProp | ToolId, { grip: readonly [number, number]; hand: readonly [number, number] }>> = {
  den_cam_tay: { grip: [9, 30], hand: [11, -37] },
  bang_dap_an: { grip: [13, 15], hand: [3, -3] },
  bo_hoa: { grip: [8, 16], hand: [9, -20] },
  may_anh: { grip: [6, 6], hand: [11, -41] },
  choi: { grip: [8, 8], hand: [7, -27] },
  sot_rac: { grip: [10, 8], hand: [15, -21] },
  gie_lau: { grip: [11, 9], hand: [13, -35] },
  nuoc_rua: { grip: [10, 9], hand: [13, -21] },
  ghe_nhua: { grip: [16, 21], hand: [0, 1] },
  bai_cham: { grip: [7, 12], hand: [19, -21] },
  hoi_tra: { grip: [8, 23], hand: [36, -40] },
  giao_an: { grip: [7, 10], hand: [7, -23] },
  dong_ho: { grip: [6, 11], hand: [11, -35] },
  binh_tuoi: { grip: [8, 6], hand: [8, -26] },
  vun_banh: { grip: [2, 5], hand: [11, -36] },
  coc_nuoc: { grip: [4, 6], hand: [9, -27] },
  choi_tre: { grip: [8, 8], hand: [7, -30] },
  cay_lau: { grip: [8, 8], hand: [7, -30] },
  chum_chia_khoa: { grip: [8, 2], hand: [11, -36] },
  gay_chi_duong: { grip: [9, 26], hand: [11, -40] },
  khay_com: { grip: [6, 17], hand: [6, -24] },
  hop_cuu_thuong: { grip: [12, 2], hand: [10, -21] },
  con_dau: { grip: [19, 3], hand: [14, -31] },
  hop_do_nghe: { grip: [10, 10], hand: [11, -34] },
  ong_nghiem: { grip: [5, 14], hand: [11, -36] },
};
