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

export const DEFAULT_POLICIES: Policies = { ao_khoac: 'cho_phep', hang_rong: 'thoai_mai', toc: 'coi_mo', dien_thoai: 'tat_chuong', dong_phuc: 'linh_hoat', an_vat: 'cho_phep', cong_truong: 'bat_buoc', nghi_trua: 'tu_do' };

/** Tám nội quy, mỗi điều chọn một mức; lựa chọn đứng đầu là mặc định. */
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
  { id: 'dong_phuc', name: 'Sơ vin, phù hiệu, áo dài Thứ Hai', options: [
    { id: 'linh_hoat', name: 'Linh hoạt theo thời tiết', effect: 'Ngày nắng gắt các em vẫn dễ chịu' },
    { id: 'nghiem', name: 'Nghiêm túc tuyệt đối', effect: 'Uy tín +1, thêm điểm khi đón Đoàn Thẩm định, trên 35°C Hạnh phúc −2,5', reputation: 1, conduct: 1 },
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
