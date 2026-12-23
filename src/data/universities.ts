import type { LearnField, Region } from '../types';

/** Bốn nhóm trường, từ khó tới dễ. */
export type SchoolGroup = 'top' | 'kha' | 'vung' | 'cao_dang';
export const SCHOOL_GROUPS: readonly { id: SchoolGroup; name: string }[] = [
  { id: 'top', name: 'Đại học top đầu' },
  { id: 'kha', name: 'Đại học nhóm khá' },
  { id: 'vung', name: 'Đại học vùng, địa phương' },
  { id: 'cao_dang', name: 'Cao đẳng' },
];
export const groupName = (id: SchoolGroup): string => SCHOOL_GROUPS.find((g) => g.id === id)?.name ?? '';

export interface Major {
  id: string; name: string;
  /** Khối thi: Toán – Lý – Hóa, Văn – Sử – Địa, Toán – Anh – Tin hoặc Toán – Văn – Anh. */
  field: LearnField;
  /** Chênh so với điểm chuẩn chung của trường, thang 30. */
  offset: number;
  /** Nghề về sau: khi thành đạt và khi bình thường. */
  star: string; job: string;
}
const major = (id: string, name: string, field: LearnField, offset: number, star: string, job: string): Major => ({ id, name, field, offset, star, job });
export const MAJORS: readonly Major[] = [
  major('cntt', 'Công nghệ thông tin', 'sang_tao', 1, 'Trưởng nhóm phần mềm', 'Lập trình viên'),
  major('tu_dong', 'Kỹ thuật điều khiển và tự động hóa', 'tu_nhien', 0.6, 'Kỹ sư trưởng nhà máy', 'Kỹ sư tự động hóa'),
  major('xay_dung', 'Kỹ thuật xây dựng', 'tu_nhien', -0.8, 'Chủ nhiệm công trình cầu', 'Kỹ sư công trường'),
  major('co_khi', 'Kỹ thuật cơ khí', 'tu_nhien', -0.3, 'Giám đốc xưởng cơ khí', 'Kỹ sư cơ khí'),
  major('y_khoa', 'Y khoa', 'tu_nhien', 1.2, 'Bác sĩ phẫu thuật tim', 'Bác sĩ đa khoa'),
  major('duoc', 'Dược học', 'tu_nhien', 0, 'Chủ chuỗi nhà thuốc', 'Dược sĩ bệnh viện'),
  major('dieu_duong', 'Điều dưỡng', 'tu_nhien', -1, 'Điều dưỡng trưởng', 'Điều dưỡng'),
  major('su_pham_toan', 'Sư phạm Toán', 'tu_nhien', 0.8, 'Giáo viên dạy giỏi cấp quốc gia', 'Giáo viên Toán'),
  major('su_pham_van', 'Sư phạm Ngữ văn', 'xa_hoi', 0.8, 'Tác giả sách giáo khoa', 'Giáo viên Ngữ văn'),
  major('tieu_hoc', 'Giáo dục Tiểu học', 'toan_dien', 0, 'Hiệu trưởng trường tiểu học', 'Giáo viên tiểu học'),
  major('ngon_ngu_anh', 'Ngôn ngữ Anh', 'toan_dien', 0, 'Phiên dịch hội nghị', 'Biên dịch viên'),
  major('kinh_te', 'Kinh tế quốc tế', 'toan_dien', 0.8, 'Giám đốc xuất nhập khẩu', 'Chuyên viên kinh doanh'),
  major('ke_toan', 'Kế toán', 'toan_dien', -0.3, 'Kế toán trưởng', 'Kế toán'),
  major('ngan_hang', 'Tài chính – Ngân hàng', 'toan_dien', 0, 'Giám đốc chi nhánh ngân hàng', 'Nhân viên ngân hàng'),
  major('luat', 'Luật', 'xa_hoi', 0.6, 'Luật sư', 'Chuyên viên pháp lý'),
  major('bao_chi', 'Báo chí', 'xa_hoi', 0.8, 'Phóng viên thường trú', 'Biên tập viên'),
  major('lich_su', 'Lịch sử và Bảo tàng', 'xa_hoi', -1.2, 'Nhà nghiên cứu lịch sử', 'Hướng dẫn viên bảo tàng'),
  major('du_lich', 'Quản trị du lịch', 'xa_hoi', -0.3, 'Chủ khu nghỉ dưỡng', 'Hướng dẫn viên du lịch'),
  major('kien_truc', 'Kiến trúc', 'sang_tao', 0.3, 'Kiến trúc sư công trình công cộng', 'Kiến trúc sư'),
  major('thiet_ke', 'Thiết kế đồ họa', 'sang_tao', 0, 'Giám đốc sáng tạo', 'Họa sĩ thiết kế'),
  major('nong_nghiep', 'Nông nghiệp công nghệ cao', 'tu_nhien', -1.5, 'Chủ trang trại công nghệ cao', 'Kỹ sư nông nghiệp'),
  major('moi_truong', 'Khoa học môi trường', 'tu_nhien', -1.2, 'Chuyên gia khí hậu', 'Cán bộ môi trường'),
  major('o_to', 'Công nghệ ô tô', 'tu_nhien', 0.5, 'Chủ xưởng ô tô', 'Kỹ thuật viên ô tô'),
  major('dien', 'Điện công nghiệp', 'tu_nhien', 0, 'Chủ công ty điện máy', 'Thợ điện bậc cao'),
  major('bep', 'Kỹ thuật chế biến món ăn', 'xa_hoi', 0, 'Bếp trưởng khách sạn', 'Đầu bếp'),
  major('cham_soc', 'Chăm sóc sắc đẹp', 'toan_dien', -0.5, 'Chủ tiệm tóc nổi tiếng', 'Thợ làm tóc'),
  major('mam_non', 'Giáo dục Mầm non', 'xa_hoi', 0.3, 'Chủ trường mầm non', 'Giáo viên mầm non'),
  major('web', 'Lập trình ứng dụng', 'sang_tao', 0.5, 'Chủ công ty phần mềm nhỏ', 'Lập trình viên web'),
];

export interface University { id: string; name: string; group: SchoolGroup; region: Region | 'ca_nuoc'; base: number; majors: readonly string[] }
const uni = (id: string, name: string, group: SchoolGroup, region: University['region'], base: number, majors: string): University => ({ id, name, group, region, base, majors: majors.split(' ') });
/** `base` là điểm chuẩn chung, thang 30. */
export const UNIVERSITIES: readonly University[] = [
  uni('bkhn', 'Đại học Bách khoa Hà Nội', 'top', 'bac', 26.6, 'cntt tu_dong co_khi'),
  uni('dhqghn', 'Đại học Quốc gia Hà Nội', 'top', 'bac', 26, 'cntt luat ngon_ngu_anh kinh_te'),
  uni('yhn', 'Đại học Y Hà Nội', 'top', 'bac', 26.4, 'y_khoa dieu_duong'),
  uni('ngoai_thuong', 'Trường Đại học Ngoại thương', 'top', 'ca_nuoc', 26.6, 'kinh_te ngan_hang'),
  uni('ktqd', 'Đại học Kinh tế Quốc dân', 'top', 'bac', 26.2, 'kinh_te ke_toan ngan_hang'),
  uni('dhqghcm', 'Đại học Quốc gia TP. Hồ Chí Minh', 'top', 'nam', 26, 'cntt luat bao_chi ngon_ngu_anh'),
  uni('ydhcm', 'Đại học Y Dược TP. Hồ Chí Minh', 'top', 'nam', 26.4, 'y_khoa duoc'),
  uni('bkhcm', 'Trường Đại học Bách khoa TP. Hồ Chí Minh', 'top', 'nam', 26.2, 'cntt tu_dong xay_dung'),
  uni('kthcm', 'Đại học Kinh tế TP. Hồ Chí Minh', 'top', 'nam', 26, 'kinh_te ke_toan ngan_hang'),
  uni('sphn', 'Trường Đại học Sư phạm Hà Nội', 'kha', 'bac', 24, 'su_pham_toan su_pham_van tieu_hoc'),
  uni('luathn', 'Trường Đại học Luật Hà Nội', 'kha', 'bac', 23.8, 'luat'),
  uni('gtvt', 'Trường Đại học Giao thông Vận tải', 'kha', 'ca_nuoc', 23, 'xay_dung cntt co_khi'),
  uni('thuong_mai', 'Trường Đại học Thương mại', 'kha', 'bac', 23.6, 'ke_toan kinh_te du_lich'),
  uni('kien_truc_hn', 'Trường Đại học Kiến trúc Hà Nội', 'kha', 'bac', 23, 'kien_truc thiet_ke xay_dung'),
  uni('bao_chi_tt', 'Học viện Báo chí và Tuyên truyền', 'kha', 'bac', 24, 'bao_chi'),
  uni('bkdn', 'Trường Đại học Bách khoa, Đại học Đà Nẵng', 'kha', 'trung', 23.6, 'cntt tu_dong xay_dung'),
  uni('ktdn', 'Trường Đại học Kinh tế, Đại học Đà Nẵng', 'kha', 'trung', 23.4, 'kinh_te ke_toan du_lich'),
  uni('yhue', 'Trường Đại học Y – Dược, Đại học Huế', 'kha', 'trung', 24.4, 'y_khoa duoc dieu_duong'),
  uni('sphue', 'Trường Đại học Sư phạm, Đại học Huế', 'kha', 'trung', 23, 'su_pham_toan su_pham_van tieu_hoc'),
  uni('sphcm', 'Trường Đại học Sư phạm TP. Hồ Chí Minh', 'kha', 'nam', 24, 'su_pham_toan su_pham_van tieu_hoc'),
  uni('spkt', 'Trường Đại học Sư phạm Kỹ thuật TP. Hồ Chí Minh', 'kha', 'nam', 23.4, 'tu_dong co_khi thiet_ke'),
  uni('luathcm', 'Trường Đại học Luật TP. Hồ Chí Minh', 'kha', 'nam', 23.6, 'luat'),
  uni('kien_truc_hcm', 'Trường Đại học Kiến trúc TP. Hồ Chí Minh', 'kha', 'nam', 23.2, 'kien_truc thiet_ke'),
  uni('can_tho', 'Đại học Cần Thơ', 'kha', 'nam', 22.8, 'su_pham_van cntt nong_nghiep luat'),
  uni('thai_nguyen', 'Đại học Thái Nguyên', 'vung', 'bac', 20, 'su_pham_toan nong_nghiep co_khi dieu_duong'),
  uni('tay_bac', 'Trường Đại học Tây Bắc', 'vung', 'bac', 19.2, 'tieu_hoc nong_nghiep lich_su'),
  uni('hai_phong', 'Trường Đại học Hải Phòng', 'vung', 'bac', 19.8, 'ke_toan ngon_ngu_anh xay_dung'),
  uni('ha_long', 'Trường Đại học Hạ Long', 'vung', 'bac', 19.6, 'du_lich ngon_ngu_anh thiet_ke'),
  uni('vinh', 'Trường Đại học Vinh', 'vung', 'trung', 20, 'su_pham_toan su_pham_van cntt luat'),
  uni('quy_nhon', 'Trường Đại học Quy Nhơn', 'vung', 'trung', 19.8, 'su_pham_van ke_toan cntt'),
  uni('nha_trang', 'Trường Đại học Nha Trang', 'vung', 'trung', 19.6, 'du_lich co_khi ke_toan'),
  uni('tay_nguyen', 'Trường Đại học Tây Nguyên', 'vung', 'trung', 19.4, 'nong_nghiep dieu_duong tieu_hoc'),
  uni('da_lat', 'Trường Đại học Đà Lạt', 'vung', 'trung', 19.6, 'lich_su moi_truong ngon_ngu_anh cntt'),
  uni('an_giang', 'Trường Đại học An Giang', 'vung', 'nam', 19.6, 'nong_nghiep tieu_hoc luat cntt'),
  uni('dong_thap', 'Trường Đại học Đồng Tháp', 'vung', 'nam', 19.4, 'su_pham_van su_pham_toan ke_toan lich_su'),
  uni('tra_vinh', 'Trường Đại học Trà Vinh', 'vung', 'nam', 19.4, 'dieu_duong thiet_ke luat moi_truong'),
  uni('thu_dau_mot', 'Trường Đại học Thủ Dầu Một', 'vung', 'nam', 19.8, 'ngan_hang thiet_ke tu_dong ngon_ngu_anh'),
  uni('cd_hn', 'Cao đẳng nghề Công nghiệp Hà Nội', 'cao_dang', 'bac', 15, 'o_to dien web'),
  uni('cd_dl_hn', 'Cao đẳng Du lịch Hà Nội', 'cao_dang', 'bac', 15, 'bep du_lich'),
  uni('cd_hue', 'Cao đẳng Du lịch Huế', 'cao_dang', 'trung', 14.8, 'bep du_lich'),
  uni('cd_dn', 'Cao đẳng nghề Đà Nẵng', 'cao_dang', 'trung', 14.8, 'o_to dien web cham_soc'),
  uni('cd_ct', 'Cao đẳng nghề Cần Thơ', 'cao_dang', 'nam', 14.6, 'o_to dien web'),
  uni('cd_ck', 'Cao đẳng Kỹ thuật Cao Thắng', 'cao_dang', 'nam', 15.4, 'o_to dien web'),
  uni('cd_sp', 'Cao đẳng Sư phạm Trung ương', 'cao_dang', 'ca_nuoc', 15, 'mam_non cham_soc'),
];
const schools = new Map(UNIVERSITIES.map((u) => [u.id, u])), majors = new Map(MAJORS.map((m) => [m.id, m]));
export const getUniversity = (id: string): University | undefined => schools.get(id);
export const getMajor = (id: string): Major | undefined => majors.get(id);
export const BLOCK_NAME: Record<LearnField, string> = { tu_nhien: 'Toán, Lý, Hóa', xa_hoi: 'Văn, Sử, Địa', sang_tao: 'Toán, Anh, Tin', toan_dien: 'Toán, Văn, Anh', the_chat: 'Toán, Văn, Anh' };
