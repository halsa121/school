import type { AcademicRank, Conduct } from '../types';

/** Lời phê cuối năm của giáo viên chủ nhiệm theo học lực. */
export const RANK_COMMENTS: Record<AcademicRank, readonly string[]> = {
  gioi: ['Em học vững đều các môn, tiếp thu nhanh và tự giác.', 'Sức học tốt, bài làm sáng ý, trình bày chặt chẽ.', 'Em luôn chủ động tìm bài khó để thử sức.'],
  kha: ['Em học khá, có tiến bộ rõ qua từng học kỳ.', 'Nắm chắc kiến thức cơ bản, cần mạnh dạn hơn với bài nâng cao.', 'Em chăm, bài vở đầy đủ, nên phân bổ thời gian đều hơn cho các môn.'],
  trung_binh: ['Em có cố gắng nhưng kết quả chưa đều, cần ôn lại phần gốc.', 'Khả năng của em còn hơn thế, hãy hỏi thầy cô khi chưa hiểu.', 'Cần luyện tập đều mỗi ngày thay vì dồn vào sát kỳ thi.'],
  yeu: ['Em còn hổng nhiều kiến thức, hè này cần phụ đạo nghiêm túc.', 'Gia đình và nhà trường cần cùng kèm em sát hơn trong năm tới.', 'Em đừng nản, bắt đầu lại từ những bài dễ nhất.'],
};
export const CONDUCT_COMMENTS: Record<Conduct, readonly string[]> = {
  tot: ['Ngoan, lễ phép, được bạn bè quý.', 'Nền nếp tốt, có trách nhiệm với tập thể.', 'Chấp hành nội quy tốt, hay giúp đỡ bạn.'],
  kha: ['Nhìn chung ngoan, đôi lúc còn mất tập trung.', 'Có ý thức tập thể, cần đúng giờ hơn.'],
  trung_binh: ['Còn nói chuyện riêng, cần sửa để không ảnh hưởng tới lớp.', 'Cần nghiêm túc hơn với nội quy của trường.'],
  yeu: ['Vi phạm nội quy nhiều lần, cần thay đổi trong năm tới.'],
};
/** Câu nhắc riêng theo cá tính nổi bật. */
export const TRAIT_COMMENTS: Readonly<Record<string, string>> = {
  hoc_gioi_huong_noi: 'Mong em nói ra suy nghĩ của mình nhiều hơn.', can_cu: 'Sự bền bỉ của em là điều thầy cô quý nhất.', thong_minh_luoi: 'Em chỉ cần chăm thêm một chút là đi rất xa.', mot_sach: 'Vốn đọc của em rất đáng nể.',
  nuoc_den_chan: 'Năm sau thử học trước ba tuần thay vì ba đêm nhé.', hoc_lech: 'Giữ lửa với môn mình thích, nhưng đừng bỏ rơi các môn còn lại.', cay_hai_cua_lop: 'Lớp vui hẳn nhờ có em.', lop_truong_guong_mau: 'Là chỗ dựa của cả lớp.',
  hoa_dong: 'Nhiều bạn tiến bộ nhờ em kèm.', tram_lang: 'Hãy giơ tay, câu trả lời của em thường đúng.', trong_tinh_cam: 'Em biết quan tâm, đó là món quà quý.', thao_tin: 'Chuyện vui để dành giờ ra chơi em nhé.',
  cu_dem: 'Em nhớ ngủ sớm, bàn học không phải là gối.', buong_binh: 'Thẳng thắn là tốt, em học thêm cách góp ý khéo.', the_thao: 'Tinh thần trên sân của em rất đáng khen.', me_an_can_tin: 'Ăn khỏe, học khỏe, em cân bằng hai việc nhé.',
  hay_om_vat: 'Chú ý giữ sức khỏe và ăn sáng đều.', truong_thanh_som: 'Em gánh vác giỏi, nhớ dành phần cho tuổi học trò.', ap_luc_gia_dinh: 'Em đã cố gắng nhiều rồi, nhớ dành thời gian cho mình.', da_tai_nghe_thuat: 'Báo tường và văn nghệ của lớp in dấu tay em.',
  vung_tam_ly: 'Bản lĩnh trong phòng thi rất tốt.', cau_toan_so_sai: 'Sai một câu không sao, em làm được mà.', dau_tau_phong_trao: 'Phong trào của lớp có em là có lửa.', uoc_mo_du_hoc: 'Ước mơ đẹp, thầy cô chờ bưu thiếp của em.',
  chep_bai_dep: 'Vở của em luôn được chuyền tay làm mẫu.', dung_gio: 'Đúng giờ, đúng hẹn, thầy cô rất yên tâm.', ro_muc_tieu: 'Em biết mình muốn gì, cứ thế mà đi.', cang_vap: 'Điểm kém không làm em nản, đó là điều đáng quý.',
  thuc_hanh: 'Giờ thực hành em rất sáng, phần lý thuyết nhớ đọc kỹ thêm.', hay_quen: 'Tối soạn cặp trước khi ngủ em nhé.', nong_ret: 'Trời khó chịu mấy cũng cố giữ sự chú ý em nhé.', giup_ban: 'Bạn cùng bàn tiến bộ có công lớn của em.',
  kheo_ngoai_giao: 'Em biết cách làm cho mọi người nghe nhau.', rieng_tu: 'Khi cần, em cứ tìm thầy cô nói chuyện.', so_len_bang: 'Bài viết của em tốt, chỉ cần mạnh dạn hơn khi lên bảng.', sach_se: 'Góc học tập của em là góc gọn nhất lớp.',
  lach_noi_quy: 'Em thông minh, đừng dùng nó để lách nội quy.', hay_tui_than: 'Em làm tốt hơn em nghĩ nhiều.',
};
