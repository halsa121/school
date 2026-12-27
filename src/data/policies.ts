import type { Policies, PolicyId } from '../types';

export interface PolicyOption<T extends string = string> {
  id: T; name: string;
  /** Một dòng tóm tắt tác động, hiện ngay dưới lựa chọn. */
  effect: string;
  happiness?: number; reputation?: number; conduct?: number;
  /** Cộng vào điểm mọi bài kiểm tra. */
  test?: number;
  /** % doanh thu Căn tin. */
  canteen?: number;
}
export interface PolicyDef<K extends PolicyId = PolicyId> { id: K; name: string; options: readonly PolicyOption<Policies[K]>[] }

export const DEFAULT_POLICIES: Policies = { ao_khoac: 'cho_phep', hang_rong: 'thoai_mai', toc: 'coi_mo', dien_thoai: 'tat_chuong', an_vat: 'cho_phep', cong_truong: 'bat_buoc', nghi_trua: 'tu_do', thu_hai: 'nghiem_trang', the_duc: 'ca_buoi', tu_do: 'bat', giay_dep: 'linh_hoat', phu_hieu: 'cong', mua_dong: 'nhiet_do', xu_phat: 'tieu_chuan' };

/** Bảy nội quy chung, mỗi điều chọn một mức; lựa chọn đứng đầu là mặc định. */
export const POLICIES: readonly PolicyDef[] = [
  { id: 'ao_khoac', name: 'Áo khoác ngoài mùa đông', options: [
    { id: 'cho_phep', name: 'Cho mặc khi dưới 15°C', effect: 'Ngày rét đậm các em vẫn ấm và vui' },
    { id: 'cam', name: 'Cấm mặc ngoài đồng phục', effect: 'Ngày rét Hạnh phúc tụt mạnh, nhiều em ốm, Góc tâm sự than phiền' },
  ] },
  { id: 'hang_rong', name: 'Hàng rong cổng trường', options: [
    { id: 'thoai_mai', name: 'Thoải mái cho mua', effect: 'Hạnh phúc +0,5, Căn tin bán ít đi 5%, đôi khi có em đau bụng', happiness: 0.5, canteen: -5 },
    { id: 'han_che', name: 'Nhắc hạn chế, giữ vệ sinh', effect: 'Căn tin bán thêm 20%, Uy tín +1,5, hết lo đau bụng, Hạnh phúc −1', happiness: -1, reputation: 1.5, canteen: 20 },
  ] },
  { id: 'toc', name: 'Tóc tai, ngoại hình', options: [
    { id: 'coi_mo', name: 'Cởi mở vừa phải', effect: 'Hạnh phúc +0,5, thỉnh thoảng phụ huynh khó tính góp ý', happiness: 0.5 },
    { id: 'nghiem', name: 'Nghiêm ngặt', effect: 'Uy tín +1,5, Hạnh kiểm hướng cao thêm 3, Hạnh phúc −1,5', happiness: -1.5, reputation: 1.5, conduct: 3 },
  ] },
  { id: 'dien_thoai', name: 'Điện thoại di động', options: [
    { id: 'tat_chuong', name: 'Mang theo, tắt chuông', effect: 'Cân bằng, không thêm không bớt' },
    { id: 'thu', name: 'Thu đầu giờ', effect: 'Điểm mọi bài +0,12, bớt gian lận và ngủ gật, Hạnh phúc −1, có em lén giấu máy', happiness: -1, conduct: 3, test: 0.12 },
    { id: 'tra_cuu', name: 'Cho tra cứu trong giờ', effect: 'Tin, Tiếng Anh, Công nghệ vào nhanh hơn 8%, Hạnh phúc +1, dễ lén chơi game', happiness: 1, conduct: -1.5 },
  ] },
  { id: 'an_vat', name: 'Ăn vặt trong lớp', options: [
    { id: 'cho_phep', name: 'Cho ăn nhẹ giờ ra chơi', effect: 'Hạnh phúc +0,5, Căn tin bán thêm 8%, lớp mau bẩn hơn', happiness: 0.5, canteen: 8 },
    { id: 'cam', name: 'Cấm mang đồ ăn vào lớp', effect: 'Lớp sạch lâu, lao công đỡ việc, em mê đồ ăn căn tin buồn hơn', happiness: -0.4 },
  ] },
  { id: 'cong_truong', name: 'Mũ bảo hiểm, dắt xe qua cổng', options: [
    { id: 'bat_buoc', name: 'Bắt buộc', effect: 'Uy tín +0,5, không lo va chạm, giờ cao điểm cổng dễ đông', reputation: 0.5 },
    { id: 'long', name: 'Quản lý lỏng', effect: 'Vào cổng nhanh, dễ xảy ra va chạm làm giảm Uy tín', reputation: -0.5 },
  ] },
  { id: 'nghi_trua', name: 'Giờ nghỉ trưa', options: [
    { id: 'tu_do', name: 'Cho ra ngoài ăn trưa', effect: 'Hạnh phúc +0,5, Căn tin đỡ đông, vài em vào muộn tiết đầu chiều', happiness: 0.5 },
    { id: 'o_lai', name: 'Ở lại trong trường', effect: 'Uy tín +1, Căn tin bán thêm 15%, lớp nóng hoặc Căn tin chật thì Hạnh phúc tụt mạnh', reputation: 1, canteen: 15 },
  ] },
];

/** Quy định mặc đồng phục, xếp theo nhóm như trên bảng Nội quy. */
export const DRESS_GROUPS: readonly { name: string; rules: readonly PolicyDef[] }[] = [
  { name: 'Lịch mặc trong tuần', rules: [
    { id: 'thu_hai', name: 'Sáng Thứ Hai chào cờ', options: [
      { id: 'nghiem_trang', name: 'Nghiêm trang: nữ áo dài, nam sơ mi quần âu', effect: 'Uy tín +1,2, thêm điểm khi đón Đoàn Thẩm định, Thứ Hai nắng gắt thì Hạnh phúc −2', reputation: 1.2 },
      { id: 'thuong', name: 'Đồng phục chính khóa thường', effect: 'Hạnh phúc giữ đều, không lo quên áo dài' },
    ] },
    { id: 'the_duc', name: 'Ngày có tiết Thể dục', options: [
      { id: 'ca_buoi', name: 'Mặc đồ thể dục cả buổi', effect: 'Hạnh phúc +0,3, bớt lỗi ngoài cổng', happiness: 0.3 },
      { id: 'dung_tiet', name: 'Tới tiết mới thay đồ', effect: 'Uy tín +0,8, nhiều em quên mang đồ', reputation: 0.8 },
    ] },
    { id: 'tu_do', name: 'Ngày trang phục tự do cuối tuần', options: [
      { id: 'bat', name: 'Bật: áo lớp hoặc đồ lịch sự', effect: 'Buổi học cuối tuần Hạnh phúc +3, cả lớp thân nhau hơn' },
      { id: 'tat', name: 'Tắt: đồng phục cả tuần', effect: 'Uy tín +0,6, Hạnh kiểm hướng cao thêm 1', reputation: 0.6, conduct: 1 },
    ] },
  ] },
  { name: 'Giày dép, phù hiệu', rules: [
    { id: 'giay_dep', name: 'Giày dép', options: [
      { id: 'linh_hoat', name: 'Linh hoạt ngày mưa lớn', effect: 'Mưa ngập cổng được đi dép lê, hôm đó Hạnh phúc +2,5' },
      { id: 'bat_buoc', name: 'Giày hoặc dép có quai hậu', effect: 'Uy tín +0,6, Hạnh kiểm hướng cao thêm 1, ngày mưa lớn nhiều em bị phạt', reputation: 0.6, conduct: 1 },
    ] },
    { id: 'phu_hieu', name: 'Phù hiệu, thẻ học sinh', options: [
      { id: 'cong', name: 'Kiểm tra hằng ngày ở cổng', effect: 'Đội Xung kích ghi lỗi ngay, Hạnh kiểm hướng cao thêm 0,5', conduct: 0.5 },
      { id: 'trong_lop', name: 'Nhắc nhẹ trong lớp', effect: 'Không trừ thi đua, Hạnh phúc +0,3', happiness: 0.3 },
    ] },
  ] },
  { name: 'Mùa đông', rules: [
    { id: 'mua_dong', name: 'Chuyển sang đồng phục mùa đông', options: [
      { id: 'nhiet_do', name: 'Theo nhiệt độ từng ngày', effect: 'Dưới 20°C thì mặc, các em luôn dễ chịu' },
      { id: 'lich_thang', name: 'Cố định Tháng 12 đến hết Tháng 2', effect: 'Uy tín +0,4, trời nóng lạnh trái lịch thì Hạnh phúc −2,5 và dễ ốm', reputation: 0.4 },
    ] },
  ] },
  { name: 'Xử phạt', rules: [
    { id: 'xu_phat', name: 'Khi mặc sai đồng phục', options: [
      { id: 'nhe', name: 'Nhẹ nhàng', effect: 'Chỉ nhắc nhở, trừ thi đua một nửa, Hạnh phúc +0,3, dễ tái phạm', happiness: 0.3 },
      { id: 'tieu_chuan', name: 'Tiêu chuẩn', effect: 'Trừ thi đua, tái phạm từ 2 lần một tuần thì ghi tên vào Sổ đầu bài' },
      { id: 'nghiem', name: 'Nghiêm khắc', effect: 'Trực nhật bù hoặc về thay đồ mới được vào lớp, gần như hết tái phạm, Hạnh phúc −5', happiness: -5, conduct: 1 },
    ] },
  ] },
];
export const DRESS_RULES: readonly PolicyDef[] = DRESS_GROUPS.flatMap((g) => g.rules);
/** Mọi điều nội quy, cả phần đồng phục. */
export const ALL_POLICIES: readonly PolicyDef[] = [...POLICIES, ...DRESS_RULES];
