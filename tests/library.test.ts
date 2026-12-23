import { describe, expect, it } from 'vitest';
import { ADULT_CUTS } from '../src/art/hairAdult';
import { caption, measure } from '../src/art/library/glyphs';
import { LIBRARY, libraryItem } from '../src/art/library';
import { finePx, type Px } from '../src/art/px';
import { ADULT_HAIR } from '../src/data/looksAdult';
import { modernize } from '../src/engine/appearance';

const filled = (px: Px) => px.data.reduce((n, v) => n + (v >>> 24 ? 1 : 0), 0);
const digest = (px: Px) => px.data.reduce((h, v) => Math.imul(h ^ v, 16777619) >>> 0, 2166136261);

describe('kho đồ họa cho các bản sau', () => {
  it('đủ số món theo hai tài liệu', () => {
    // Mỗi con số là số mục được nêu trong tài liệu hàng rong, sinh hoạt, thời tiết, lễ hội và tài liệu trang phục.
    expect(Object.fromEntries(LIBRARY.map((s) => [s.id, s.items.length]))).toEqual({
      xe_day: 10, hang_rong: 8, nguoi_ban: 6, quay_via_he: 6, do_via_he: 12, canh_via_he: 2, hoc_sinh: 19, giao_vien: 11,
      anh_sang: 5, mua: 5, gio_suong: 6, chi_tiet_thoi_tiet: 9, khai_giang: 13, giang_sinh_tet: 8, hoi_trai: 11,
      toc_co: 22, mau_toc_co: 10, toc_thay: 36, do_co: 32, phu_kien_co: 12, do_thay: 30, phu_kien_thay: 12,
      ao_khoac: 16, giu_am: 6, cap_sach: 24, moc_treo: 7, xe_toi_truong: 22, nha_xe: 8,
    });
  });
  it('món nào cũng có hình, tên tiếng Việt và không trùng nhau', () => {
    for (const { id, items } of LIBRARY) {
      expect(new Set(items.map((i) => i.id)).size, id).toBe(items.length);
      const seen = new Map<number, string>();
      for (const item of items) {
        const px = item.paint(0), print = digest(px);
        expect(filled(px), `${id}/${item.id}`).toBeGreaterThan(80);
        expect(item.label, item.id).toMatch(/^[A-ZÀ-ỸĐ]/);
        expect(item.id).toMatch(/^[a-z0-9_]+$/);
        expect(seen.get(print), `${id}/${item.id} giống hệt món khác`).toBeUndefined();
        seen.set(print, item.id);
      }
    }
  }, 120_000);
  it('hoạt cảnh có đổi hình và giữ nguyên khổ', () => {
    for (const { id, items } of LIBRARY) for (const item of items.filter((i) => i.frames > 1)) {
      const frames = Array.from({ length: item.frames }, (_, i) => item.paint(i));
      expect(new Set(frames.map(digest)).size, `${id}/${item.id}`).toBeGreaterThan(1);
      expect(new Set(frames.map((p) => `${p.pw}x${p.ph}`)).size, `${id}/${item.id}`).toBe(1);
    }
  }, 240_000);
  it('chữ trên biển có đủ dấu và nằm gọn trong khung', () => {
    expect(measure('TẤN').up).toBeGreaterThan(measure('TÂN').up);
    for (const text of ['BÁNH TRÁNG\nNƯỚNG', 'LỄ KHAI GIẢNG', 'ĐÊM VĂN NGHỆ', 'CHÚC MỪNG NĂM MỚI', 'NGÀY NHỘN NHỊP']) {
      const px = finePx(120, 40);
      caption(px, text, 10, 10, 100, 20, 0x112233);
      for (let y = 0; y < px.ph; y++) for (let x = 0; x < px.pw; x++) if ((px.data[y * px.pw + x] ?? 0) >>> 24) { expect(x >= 20 && x < 220, text).toBe(true); expect(y >= 20 && y < 60, text).toBe(true); }
      expect(filled(px)).toBeGreaterThan(60);
    }
  });
  it('kiểu tóc người lớn khai báo khớp cách vẽ và không bị đổi khi đọc bản lưu', () => {
    expect(Object.keys(ADULT_CUTS).sort()).toEqual(Object.keys(ADULT_HAIR).sort());
    expect(modernize({ gender: 'nam', hairStyle: 'gvm_hoi_tran' }).hairStyle).toBe('gvm_hoi_tran');
    expect(modernize({ gender: 'nu', hairStyle: 'gvm_hoi_tran' }).hairStyle).not.toBe('gvm_hoi_tran');
    expect(libraryItem('xe_day', 'banh_mi').label).toBe('Xe bánh mì tủ kính');
  });
});
