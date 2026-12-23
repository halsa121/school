import type { LibraryItem, LibrarySection } from './kit';
import { PUPIL_ACTS, TEACHER_ACTS } from './activities';
import { BAGS, BAG_CHARMS } from './bags';
import { FEST_AUTUMN, FEST_SPRING, FEST_WINTER } from './festivals';
import { CLOTHES_MEN, CLOTHES_WOMEN, EXTRAS_MEN, EXTRAS_WOMEN, HAIR_MEN, HAIR_WOMEN, HAIR_WOMEN_EXTRA, JACKETS, VENDORS, WARM } from './people';
import { RIDES, SHED_DETAILS } from './rides';
import { BOOTHS, CARTS, ROVERS, STREET_PROPS, STREET_SCENES } from './street';
import { SKY_DETAILS, SKY_LIGHT, SKY_RAIN, SKY_WIND } from './weather';

/**
 * Toàn bộ kho đồ họa, gồm cả những món dành cho bản cập nhật sau. Món nào dùng tới thì mới được vẽ khi chơi.
 * Muốn đưa một món vào cảnh: `asset('kho/xe_day/banh_mi/0', () => libraryItem('xe_day', 'banh_mi').paint(0))`.
 */
export const LIBRARY: readonly LibrarySection[] = [
  { id: 'xe_day', label: 'Xe đẩy hàng ăn vặt', items: CARTS },
  { id: 'hang_rong', label: 'Xe đạp, xe máy, gánh hàng rong', items: ROVERS },
  { id: 'nguoi_ban', label: 'Cô chú bán hàng rong', items: VENDORS },
  { id: 'quay_via_he', label: 'Quầy tạm vỉa hè', items: BOOTHS },
  { id: 'do_via_he', label: 'Đạo cụ vỉa hè cổng trường', items: STREET_PROPS },
  { id: 'canh_via_he', label: 'Cảnh ghép sẵn ngoài cổng', items: STREET_SCENES },
  { id: 'hoc_sinh', label: 'Hoạt động của học sinh', items: PUPIL_ACTS },
  { id: 'giao_vien', label: 'Hoạt động của giáo viên', items: TEACHER_ACTS },
  { id: 'anh_sang', label: 'Nắng, mây và ánh sáng', items: SKY_LIGHT },
  { id: 'mua', label: 'Các kiểu mưa', items: SKY_RAIN },
  { id: 'gio_suong', label: 'Gió, sương theo mùa', items: SKY_WIND },
  { id: 'chi_tiet_thoi_tiet', label: 'Chi tiết theo thời tiết', items: SKY_DETAILS },
  { id: 'khai_giang', label: 'Khai giảng, Trung thu, 20/11', items: FEST_AUTUMN },
  { id: 'giang_sinh_tet', label: 'Giáng sinh và Tết', items: FEST_WINTER },
  { id: 'hoi_trai', label: 'Hội trại 26/3, 30/4, bế giảng', items: FEST_SPRING },
  { id: 'toc_co', label: 'Tóc cô giáo', items: HAIR_WOMEN },
  { id: 'mau_toc_co', label: 'Màu tóc và phụ kiện tóc cô giáo', items: HAIR_WOMEN_EXTRA },
  { id: 'toc_thay', label: 'Tóc thầy giáo', items: HAIR_MEN },
  { id: 'do_co', label: 'Trang phục cô giáo', items: CLOTHES_WOMEN },
  { id: 'phu_kien_co', label: 'Giày dép, phụ kiện cô giáo', items: EXTRAS_WOMEN },
  { id: 'do_thay', label: 'Trang phục thầy giáo', items: CLOTHES_MEN },
  { id: 'phu_kien_thay', label: 'Giày dép, phụ kiện thầy giáo', items: EXTRAS_MEN },
  { id: 'ao_khoac', label: 'Áo khoác mùa đông của học sinh', items: JACKETS },
  { id: 'giu_am', label: 'Phụ kiện giữ ấm', items: WARM },
  { id: 'cap_sach', label: 'Ba lô, cặp, túi', items: BAGS },
  { id: 'moc_treo', label: 'Phụ kiện gắn cặp', items: BAG_CHARMS },
  { id: 'xe_toi_truong', label: 'Cách tới trường', items: RIDES },
  { id: 'nha_xe', label: 'Chi tiết nhà gửi xe', items: SHED_DETAILS },
];
export function libraryItem(section: string, id: string): LibraryItem {
  const item = LIBRARY.find((s) => s.id === section)?.items.find((i) => i.id === id);
  if (!item) throw new Error(`Kho đồ họa không có món ${section}/${id}`);
  return item;
}
export type { LibraryItem, LibrarySection } from './kit';
