import type { RoomTypeId } from '../../types';
import { phongHoc } from '../classroom';
import type { Interior } from './common';
import { doiTuyen, thiNghiem, tinHoc, xuong } from './learn';
import { doanHoi, phatThanh, tamLy, truyenThong } from './social';
import { vuon } from './garden';
import { theChat } from './sport';
import { canTin, thuVien, yTe } from './service';
import { staffShed, studentShed } from './shed';
import { toilet } from './toilet';
import { giaoVien, giaoVu, hieuTruong } from './office';

/** Nội thất mười cấp của các phòng chức năng, vẽ thẳng theo kích thước thật của phòng. */
export const INTERIORS: Partial<Record<RoomTypeId, Interior>> = {
  phong_hoc: phongHoc, phong_giao_vien: giaoVien, phong_hieu_truong: hieuTruong, phong_giao_vu: giaoVu,
  nha_ve_sinh: toilet, lan_xe: studentShed, lan_xe_gv: staffShed,
  thu_vien: thuVien, can_tin: canTin, phong_y_te: yTe,
  lab_tin: tinHoc, lab_ly_hoa_sinh: thiNghiem, phong_doi_tuyen: doiTuyen, xuong_cong_nghe: xuong,
  vuon_sinh_hoc: vuon, nha_the_chat: theChat, phong_doan: doanHoi, phong_phat_thanh: phatThanh, phong_tam_ly: tamLy, phong_truyen_thong: truyenThong,
};
