import { ROOM_DEFS, ROOM_LEVELS, ROOM_TYPE_IDS } from '../data/rooms';
import type { RoomTypeId } from '../types';

export const COMMON_ROOM_LEVELS = ROOM_LEVELS.length;
/** Mọi phòng soi được trong bảng thử nghiệm: phòng trong tòa nhà và sân thể dục. */
export const LAB_ROOMS: readonly RoomTypeId[] = ROOM_TYPE_IDS.filter((id) => ROOM_DEFS[id].size !== null || id === 'san_the_duc');

const COVER = [['mai', 'Lộ thiên có mái'], ['gam', 'Dưới gầm nhà']] as const;
const LOOKS: Partial<Record<RoomTypeId, readonly (readonly [string, string])[]>> = {
  phong_hoc: [['', 'Lớp thường'], ['toan_tin', 'Toán – Tin'], ['ngoai_ngu', 'Ngoại ngữ'], ['tu_nhien', 'Tự nhiên'], ['xa_hoi', 'Xã hội']],
  nha_ve_sinh: [['hs_nam', 'Học sinh nam'], ['hs_nu', 'Học sinh nữ'], ['gv_nam', 'Giáo viên nam'], ['gv_nu', 'Giáo viên nữ'], ['hs_chung', 'Học sinh dùng chung'], ['gv_chung', 'Giáo viên dùng chung']],
  lan_xe: COVER, lan_xe_gv: COVER,
  vuon_sinh_hoc: [['xuan', 'Xuân'], ['he', 'Hạ'], ['thu', 'Thu'], ['dong', 'Đông']],
};
export const looksFor = (type: RoomTypeId): readonly (readonly [string, string])[] => LOOKS[type] ?? [];
