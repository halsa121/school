/** Các kiểu ảnh kỷ yếu của lớp. Cách vẽ từng kiểu nằm ở `src/art/yearbook.ts`. */
export type PhotoGroup = 'hoc_duong' | 'hoai_co' | 'nghich_ngom';
export const PHOTO_GROUPS: Readonly<Record<PhotoGroup, string>> = { hoc_duong: 'Truyền thống và học đường', hoai_co: 'Hoài cổ và văn hóa Việt', nghich_ngom: 'Nghịch ngợm và sáng tạo' };
const style = (group: PhotoGroup) => (name: string, line: string): { group: PhotoGroup; name: string; line: string } => ({ group, name, line });
const hoc = style('hoc_duong'), co = style('hoai_co'), vui = style('nghich_ngom');
export const PHOTO_STYLES = {
  ao_dai_vet: hoc('Áo dài trắng, vét đen', 'Cả lớp chưa bao giờ đứng ngay ngắn đến thế.'),
  tung_mu: hoc('Áo cử nhân tung mũ', 'Đếm tới ba, mũ bay hết lên trời.'),
  giua_lop: hoc('Bất chợt giữa lớp', 'Chụp trộm lúc cô chưa vào.'),
  bang_phan: hoc('Bảng phấn chia tay', 'Bảng này trực nhật xin phép không lau.'),
  tren_cao: hoc('Xếp hình nhìn từ trên cao', 'Đứng yên mười phút, nắng cháy cả gáy.'),
  cong_truong: hoc('Dạo bước qua cổng trường', 'Vào cổng này ba năm, hôm nay mới đi chậm.'),
  thap_nien_90: co('Thời áo hoa, quần loe', 'Mượn đồ của bố mẹ, vừa in.'),
  viet_phuc: co('Việt phục', 'Khăn đóng, áo gấm, dáng đi cũng khác.'),
  ao_ba_ba: co('Áo bà ba, nón lá', 'Về quê một buổi, muỗi đốt cả ngày.'),
  phim_xua: co('Phim xưa đèn màu', 'Tối xuống phố, ai cũng ra dáng tài tử.'),
  bot_mau: vui('Ném bột màu', 'Giặt ba lần vẫn chưa sạch.'),
  sung_nuoc: vui('Đại chiến súng nước', 'Người cầm máy ảnh cũng ướt.'),
  may_bay_giay: vui('Thả máy bay giấy', 'Mỗi chiếc gấp từ một tờ đề cũ.'),
  doi_do: vui('Đổi đồng phục cho nhau', 'Mặc thử mới biết vạt áo dài vướng cỡ nào.'),
} as const satisfies Record<string, { group: PhotoGroup; name: string; line: string }>;
export type PhotoStyle = keyof typeof PHOTO_STYLES;
export const PHOTO_IDS = Object.keys(PHOTO_STYLES) as PhotoStyle[];
