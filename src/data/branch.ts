import type { BranchAim, BranchWing } from '../types';

export const BRANCH_AIMS: readonly { id: BranchAim; name: string; note: string }[] = [
  { id: 'giam_tai', name: 'Giảm tải khối THPT', note: 'Lớp mới tràn sang khi trường chính hết phòng, cổng trường bớt đông' },
  { id: 'mui_nhon', name: 'Chuyên sâu mũi nhọn', note: 'Gom Lớp Chuyên, lớp chọn về khuôn viên yên tĩnh: học vào hơn, bớt áp lực' },
  { id: 'lien_cap', name: 'Dành cho THCS, Tiểu học', note: 'Các em nhỏ có khuôn viên riêng, không chung giờ ra chơi với THPT' },
];
export const BRANCH_WINGS: readonly { id: BranchWing; name: string }[] = [
  { id: 'phong_hoc', name: 'Phòng học' }, { id: 'chuc_nang', name: 'Phòng chức năng' }, { id: 'san_choi', name: 'Sân chơi' }, { id: 'nha_an', name: 'Căn tin, nhà ăn' }, { id: 'phong_gv', name: 'Phòng Giáo viên' },
];
