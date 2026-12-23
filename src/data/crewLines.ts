import type { WorkerRole } from '../types';

/** Việc của nhân viên trường trong ngày. */
export type CrewJob =
  | 'truc_cong' | 'danh_trong' | 'chi_duong' | 'khoa_phong' | 'khoa_cong' | 'trong_xe'
  | 'quet_san' | 'lau_nha' | 'tuoi_cay' | 'sua_chua'
  | 'ban_hang' | 'bung_khay' | 'rua_bat' | 'dong_dau' | 'truc_y_te' | 'ra_san';

/** Tên việc hiện trong ô thông tin. */
export const CREW_JOBS: Readonly<Record<CrewJob, { name: string; lines: readonly string[]; /** Câu nói lúc trường không còn học sinh nào. */ alone?: readonly string[] }>> = {
  truc_cong: { name: 'Trực cổng', alone: ['Vắng bọn trẻ, sân trường rộng hẳn ra.', 'Hôm nay êm. Êm là tốt.', 'Đi một vòng xem cửa nẻo đã.'], lines: ['Cậu kia, tháo tai nghe ra rồi hãy qua đường.', 'Đơn hàng để đây, tan học ra lấy nhé.', 'Quên thẻ à? Đọc tên, lớp bác ghi cho.', 'Hôm nay êm. Êm là tốt.'] },
  danh_trong: { name: 'Đánh trống', lines: ['Trống rồi đấy, vào lớp đi các cháu!', 'Tay trống này mười hai năm rồi, chưa trễ phút nào.'] },
  chi_duong: { name: 'Chỉ đường giờ cao điểm', lines: ['Từ từ thôi! Xe đạp đi sát lề nào.', 'Dừng xe lại cho các cháu sang đường đã!', 'Mũ bảo hiểm đâu? Đội vào rồi hãy đi.', 'Bố mẹ đón con đỗ gọn vào giúp với ạ.'] },
  khoa_phong: { name: 'Đi khóa phòng', lines: ['Lớp nào về mà không tắt quạt thế này...', 'Còn ai trong phòng không? Bác khóa cửa đây!', 'Lại một cái áo khoác để quên. Mai trả.'] },
  khoa_cong: { name: 'Khóa cổng', lines: ['Hết người rồi. Khóa cổng thôi.', 'Cháu nào chưa về thì ra nhanh, bác khóa nhé!'] },
  trong_xe: { name: 'Trông xe', alone: ['Nhà xe trống trơn, quét một thể cho sạch.'], lines: ['Dắt bộ vào, đừng phóng trong nhà xe.', 'Xe ai chưa khóa cổ đây?', 'Dựng sát vào cho bạn sau còn chỗ.'] },
  quet_san: { name: 'Quét sân', lines: ['Quét xong góc này thì góc kia lại rụng.', 'Vỏ kẹo nào cũng nhét vào gốc cây là sao?', 'Lá bàng mùa này nhiều thật.'] },
  lau_nha: { name: 'Lau hành lang', lines: ['Đi men tường nhé, sàn còn ướt!', 'Vừa lau xong đấy, các con ơi...', 'Vết giày này chắc của đội bóng.'] },
  tuoi_cay: { name: 'Tưới cây', lines: ['Bồn này đất khô nhanh quá.', 'Mấy đứa đừng bẻ cành, để dành mà ngắm.', 'Trưa nắng thì đừng tưới, héo hết.'] },
  sua_chua: { name: 'Sửa đồ hỏng', lines: ['Con ốc này trờn ren rồi, phải thay.', 'Bản lề kêu cót két, tra dầu là xong.', 'Lớp nào lại đu lên cánh cửa thế không biết.'] },
  ban_hang: { name: 'Bán hàng', lines: ['Bánh mì trứng hay pa tê hả con?', 'Đứa nào cũng đòi trước, thế ai đứng sau?', 'Có tiền lẻ không, cô hết tiền thối rồi.'] },
  bung_khay: { name: 'Bưng đồ ăn', lines: ['Tránh đường, đồ nóng đây!', 'Ăn xong nhớ mang khay lại cho cô nhé.'] },
  rua_bat: { name: 'Dọn rửa', lines: ['Trưa nay hết sạch cơm, vui ghê.', 'Còn nguyên miếng trứng thế này, phí quá.'] },
  dong_dau: { name: 'Đóng dấu sách mới', lines: ['Sách mới về, đóng dấu xong là mượn được.', 'Nói nhỏ thôi các em.', 'Cuốn này trễ hạn hai tuần rồi nhé.'] },
  truc_y_te: { name: 'Trực phòng y tế', lines: ['Ngồi xuống đây cô xem nào.', 'Chưa ăn sáng phải không? Bảo sao chóng mặt.', 'Dầu gió dùng xong nhớ để lại chỗ cũ.'] },
  ra_san: { name: 'Mang hộp cứu thương ra sân', lines: ['Ngã trầy gối thì ra đây, đừng giấu.', 'Uống nước đi rồi hãy chạy tiếp.', 'Nắng thế này đội mũ vào các em.'] },
};
/** Lúc hỏi thăm trong ô thông tin. */
export const CREW_SMALL_TALK: Readonly<Record<WorkerRole, readonly string[]>> = {
  bao_ve: ['Tôi nhớ mặt gần hết các cháu rồi. Nhớ tên thì chưa.', 'Đêm qua có con mèo làm tôi đi soi đèn một vòng.', 'Giờ tan học mà đông quá thì cho tôi thêm một người với.'],
  lao_cong: ['Các cháu trực nhật chịu khó là tôi nhẹ việc hẳn.', 'Chổi cũ mòn rồi, nhưng dùng còn tốt.', 'Sáng sớm sân trường vắng, quét lá nghe vui tai lắm.'],
  can_tin: ['Hôm nào có xôi gấc là hết trước bảy giờ.', 'Có em ăn đúng một món suốt cả học kỳ.', 'Rau tôi rửa ba nước, yên tâm.'],
  bep_ktx: ['Tối nay có canh chua, các cháu ăn nhiều vào.', 'Nấu cho cả khu quen tay, nấu ở nhà lần nào cũng thừa.', 'Đứa nào bỏ bữa sáng là tôi nhớ mặt.'],
  tap_hoa_ktx: ['Mì gói với bút bi bán chạy nhất.', 'Gần 22:00 là tôi giục về phòng rồi.', 'Thiếu tiền lẻ thì tôi ghi sổ, mai trả.'],
  thu_thu: ['Truyện trinh thám mượn nhiều nhất, sách bài tập thì chờ mãi.', 'Có em để quên lá thư trong sách. Tôi cất hộ rồi.', 'Phòng đọc mà yên là tôi vui cả ngày.'],
  y_te: ['Mùa thi các em đau bụng nhiều hơn hẳn.', 'Đa số chỉ cần cốc nước ấm và mười phút nằm nghỉ.', 'Tủ thuốc tuần này vẫn đủ.'],
};
