import type { TeacherStatKey, Trait, TraitEffect } from '../types';
import { FIELD_LABEL, getSubject } from './subjects';

export const TEACHER_STAT_LABELS: Record<TeacherStatKey, string> = {
  chuyenMon: 'Chuyên môn',
  truyenCamHung: 'Truyền cảm hứng',
  kyLuat: 'Kỷ luật',
  doBen: 'Độ bền',
  haiLong: 'Hài lòng',
};

/** 38 cá tính học sinh, chia bốn nhóm: học tập, giao tiếp, đời sống, tâm lý và năng khiếu. Luật khớp nằm ở `traitFit.ts`. */
export const STUDENT_TRAITS: readonly Trait[] = [
  // --- Học tập ---
  { id: 'hoc_gioi_huong_noi', name: 'Học giỏi hướng nội', tone: 'tot', description: 'Ngồi góc lớp, làm hết đề trước khi cô kịp chép lên bảng.', initial: { renLuyen: 4 }, effects: [{ kind: 'learn', field: 'toan_dien', percent: 12 }, { kind: 'test', when: 'mieng', value: -0.4 }, { kind: 'friendship', value: -6 }], talent: true, excludes: ['hoa_dong', 'cay_hai_cua_lop'], mottos: ['Yên tĩnh cũng là một kiểu hạnh phúc.', 'Em đang làm dở bài cuối, chờ em năm phút.'] },
  { id: 'can_cu', name: 'Cần cù bù thông minh', tone: 'tot', description: 'Không giỏi nhất, nhưng chưa bao giờ nộp bài muộn.', initial: { renLuyen: 10 }, effects: [{ kind: 'learn', field: 'toan_dien', percent: 10 }, { kind: 'conductDaily', value: 0.2 }], excludes: ['thong_minh_luoi', 'nuoc_den_chan'], mottos: ['Chậm mà chắc, miễn là đừng dừng.', 'Vở em sạch, chữ em đẹp, em cho mượn.'] },
  { id: 'thong_minh_luoi', name: 'Thông minh nhưng lười', tone: 'trung_tinh', description: 'Nghe một lần là hiểu, còn chép bài thì để mai.', initial: { renLuyen: -8 }, effects: [{ kind: 'learn', field: 'toan_dien', percent: -10 }, { kind: 'test', when: 'p15', value: -0.6 }, { kind: 'test', when: 'cuoi_ky', value: 0.4 }, { kind: 'conductDaily', value: -0.2 }], talent: true, excludes: ['can_cu', 'lop_truong_guong_mau'], mottos: ['Em hiểu rồi, em chỉ chưa làm thôi.', 'Bài này dễ, để tối em làm.'] },
  { id: 'mot_sach', name: 'Mọt sách thư viện', tone: 'tot', description: 'Cặp nặng vì truyện chứ không phải vì sách giáo khoa.', initial: {}, effects: [{ kind: 'learn', field: 'xa_hoi', percent: 15 }, { kind: 'learn', field: 'the_chat', percent: -10 }], mottos: ['Đọc nốt chương này rồi em ra chơi.', 'Đời người ngắn quá, sách thì dài.'] },
  { id: 'nuoc_den_chan', name: 'Học tủ trước ngày thi', tone: 'trung_tinh', description: 'Cả kỳ thong thả, trúng phần nào học kỹ thì điểm cao phần đó.', initial: { renLuyen: -4 }, effects: [{ kind: 'test', when: 'p15', value: -0.8 }, { kind: 'test', when: 'p45', value: 0.5 }, { kind: 'test', when: 'cuoi_ky', value: 0.5 }], excludes: ['can_cu'], mottos: ['Còn hai ngày nữa cơ mà.', 'Áp lực tạo kim cương, em đang chờ áp lực.'] },
  { id: 'hoc_lech', name: 'Học lệch rõ rệt', tone: 'trung_tinh', description: 'Hai môn sở trường thì xuất sắc, mấy môn còn lại thì cầu may.', initial: {}, effects: [{ kind: 'lopsided', strong: 1.1, weak: -0.6 }], talent: true, mottos: ['Môn em thích thì học cả đêm cũng được.', 'Mấy môn kia em xin đủ điểm qua thôi ạ.'] },
  { id: 'chep_bai_dep', name: 'Chép bài sạch đẹp', tone: 'tot', description: 'Vở có gạch chân hai màu, ai nghỉ ốm cũng tìm tới mượn.', initial: { renLuyen: 5 }, effects: [{ kind: 'test', when: 'p15', value: 0.2 }, { kind: 'mateLearn', percent: 0.4 }, { kind: 'conductDaily', value: 0.1 }], excludes: ['hay_quen', 'thong_minh_luoi'], mottos: ['Chép đẹp thì lúc ôn đỡ ngại mở vở.', 'Mượn vở thì được, đừng làm quăn góc nha.'] },
  { id: 'dung_gio', name: 'Kỹ tính, đúng giờ', tone: 'tot', description: 'Đồng hồ chạy sớm năm phút, chưa bao giờ để cổng khép trước mặt.', initial: { renLuyen: 8 }, effects: [{ kind: 'conductDaily', value: 0.25 }, { kind: 'slip', what: 'di_muon', percent: -1 }, { kind: 'learn', field: 'toan_dien', percent: 3 }], excludes: ['hay_quen', 'lach_noi_quy', 'nuoc_den_chan'], mottos: ['Hẹn bảy giờ là bảy giờ kém năm.', 'Trễ một phút cũng là trễ.'] },
  { id: 'ro_muc_tieu', name: 'Rõ mục tiêu nghề nghiệp', tone: 'tot', description: 'Tên ngành, tên trường viết sẵn ở trang đầu cuốn sổ tay.', initial: { renLuyen: 3 }, effects: [{ kind: 'learn', field: 'toan_dien', percent: 8 }, { kind: 'test', when: 'cuoi_ky', value: 0.2 }], excludes: ['thong_minh_luoi'], mottos: ['Biết mình đi đâu thì đường xa mấy cũng tới.', 'Em học vì cái nghề em chọn.'] },
  { id: 'cang_vap', name: 'Càng vấp càng cố gắng', tone: 'tot', description: 'Bài điểm kém được dán ngay trước bàn học để nhớ mà làm lại.', initial: { renLuyen: 3 }, effects: [{ kind: 'learn', field: 'toan_dien', percent: 7 }, { kind: 'remindPenalty', percent: -60 }], excludes: ['hay_tui_than'], mottos: ['Sai thì làm lại, có sao đâu.', 'Lần trước năm điểm, lần này em gỡ.'] },
  { id: 'thuc_hanh', name: 'Ưa thực hành hơn lý thuyết', tone: 'tot', description: 'Đọc ba trang không vào, cầm tua vít mười phút là hiểu.', initial: {}, effects: [{ kind: 'learn', field: 'tu_nhien', percent: 8 }, { kind: 'learn', field: 'sang_tao', percent: 12 }, { kind: 'learn', field: 'xa_hoi', percent: -5 }], mottos: ['Cho em làm thử một lần là nhớ liền.', 'Công thức thì quên, chứ mạch điện thì không.'] },
  { id: 'hay_quen', name: 'Hay quên đồ lặt vặt', tone: 'xau', description: 'Hôm nay quên thước, hôm qua quên vở, hôm kia quên cả cặp.', initial: { renLuyen: -4 }, effects: [{ kind: 'test', when: 'p15', value: -0.3 }, { kind: 'conductDaily', value: -0.15 }], excludes: ['chep_bai_dep', 'dung_gio', 'lop_truong_guong_mau'], mottos: ['Ủa, em để nó ở đâu rồi ta?', 'Cho mượn cây bút, mai em trả. Nếu em nhớ.'] },
  { id: 'nong_ret', name: 'Dễ mất tập trung khi nóng, rét', tone: 'xau', description: 'Trời oi thì quạt vở, trời rét thì xoa tay, bài trôi qua lúc nào không hay.', initial: {}, effects: [{ kind: 'weather', percent: -35 }, { kind: 'learn', field: 'toan_dien', percent: -3 }], mottos: ['Nóng vậy chữ nó chảy hết ra rồi cô ơi.', 'Để em ấm tay cái đã rồi em viết.'] },
  // --- Giao tiếp và tập thể ---
  { id: 'cay_hai_cua_lop', name: 'Cây hài của lớp', tone: 'tot', description: 'Tiết nào căng quá là có người pha trò.', initial: { renLuyen: -4 }, effects: [{ kind: 'joy', value: 0.6 }, { kind: 'friendship', value: 10 }, { kind: 'conductDaily', value: -0.2 }], excludes: ['hoc_gioi_huong_noi', 'tram_lang'], mottos: ['Cười lên cái coi, mai mới kiểm tra mà.', 'Em không nói chuyện, em đang tấu hài ạ.'] },
  { id: 'lop_truong_guong_mau', name: 'Có trách nhiệm, công tâm', tone: 'tot', description: 'Sổ đầu bài, sĩ số, quỹ lớp đều gọn gàng.', initial: { renLuyen: 14 }, effects: [{ kind: 'mateConduct', value: 0.2 }, { kind: 'conductDaily', value: 0.3 }], excludes: ['buong_binh', 'thong_minh_luoi', 'lach_noi_quy', 'hay_quen'], mottos: ['Cả lớp trật tự, cô vào!', 'Bạn nào chưa đóng quỹ lớp thì gặp mình nha.'] },
  { id: 'hoa_dong', name: 'Hòa đồng, bắt chuyện nhanh', tone: 'tot', description: 'Đi đâu cũng có người vẫy tay gọi.', initial: { renLuyen: 4 }, effects: [{ kind: 'friendship', value: 12 }, { kind: 'joy', value: 0.3 }, { kind: 'mateLearn', percent: 0.6 }], excludes: ['hoc_gioi_huong_noi', 'tram_lang', 'rieng_tu'], mottos: ['Ngồi đây đi, còn chỗ nè!', 'Chỗ nào chưa hiểu, để mình chỉ cho.'] },
  { id: 'tram_lang', name: 'Trầm lặng ít nói', tone: 'trung_tinh', description: 'Biết câu trả lời nhưng chỉ nói thầm với bạn cùng bàn.', initial: { renLuyen: 5 }, effects: [{ kind: 'test', when: 'mieng', value: -0.7 }, { kind: 'test', when: 'p45', value: 0.3 }, { kind: 'friendship', value: -5 }], excludes: ['hoa_dong', 'cay_hai_cua_lop', 'thao_tin', 'dau_tau_phong_trao', 'da_tai_nghe_thuat'], mottos: ['Em... em xin phép viết ra giấy ạ.', 'Nghe cũng là một cách nói chuyện.'] },
  { id: 'trong_tinh_cam', name: 'Trọng tình cảm', tone: 'trung_tinh', description: 'Nhận ra bạn buồn trước cả khi bạn kịp nói.', initial: {}, effects: [{ kind: 'encouragePower', percent: 50 }, { kind: 'remindPenalty', percent: 100 }, { kind: 'friendship', value: 6 }], mottos: ['Có những điều nhỏ xíu mà em nhớ rất lâu.', 'Hôm nay cô buồn phải không ạ?'] },
  { id: 'thao_tin', name: 'Mê hóng chuyện học đường', tone: 'trung_tinh', description: 'Chuyện chưa kịp xảy ra mà em đã biết rồi.', initial: { renLuyen: -4 }, effects: [{ kind: 'friendship', value: 6 }, { kind: 'joy', value: 0.2 }, { kind: 'conductDaily', value: -0.15 }], excludes: ['tram_lang'], mottos: ['Tin nóng đây, còn nguyên hơi!', 'Kể nốt câu này rồi mình học.'] },
  { id: 'giup_ban', name: 'Thích giúp bạn cùng bàn', tone: 'tot', description: 'Giảng lại cho bạn đến lần thứ ba vẫn chưa cáu.', initial: { renLuyen: 4 }, effects: [{ kind: 'mateLearn', percent: 0.8 }, { kind: 'friendship', value: 8 }], excludes: ['rieng_tu', 'tram_lang', 'hoc_gioi_huong_noi'], mottos: ['Chỗ này cậu làm thế này nè.', 'Giảng cho bạn xong thì mình cũng nhớ luôn.'] },
  { id: 'kheo_ngoai_giao', name: 'Khéo léo ngoại giao', tone: 'tot', description: 'Hai lớp tranh nhau cái sân, em nói vài câu là chia được giờ.', initial: { renLuyen: 3 }, effects: [{ kind: 'friendship', value: 8 }, { kind: 'mateConduct', value: 0.1 }, { kind: 'festival', percent: 10 }], excludes: ['tram_lang', 'rieng_tu', 'so_len_bang'], mottos: ['Từ từ nói chuyện, chỗ nào cũng thương lượng được.', 'Nói sao cho ai cũng thấy vui.'] },
  { id: 'rieng_tu', name: 'Thích sống riêng tư', tone: 'trung_tinh', description: 'Giờ ra chơi có một góc hành lang quen, một mình cũng thấy đủ.', initial: { renLuyen: 2 }, effects: [{ kind: 'learn', field: 'toan_dien', percent: 4 }, { kind: 'friendship', value: -8 }], excludes: ['hoa_dong', 'thao_tin', 'cay_hai_cua_lop', 'dau_tau_phong_trao', 'da_tai_nghe_thuat'], mottos: ['Mình cần một chỗ ngồi yên.', 'Không phải buồn đâu, mình đang nghĩ thôi.'] },
  { id: 'so_len_bang', name: 'Sợ bị gọi lên bảng', tone: 'xau', description: 'Làm bài giấy thì đúng, nghe đọc tới tên mình là quên sạch.', initial: {}, effects: [{ kind: 'test', when: 'mieng', value: -1.4 }, { kind: 'encouragePower', percent: 40 }], excludes: ['hoa_dong', 'cay_hai_cua_lop', 'da_tai_nghe_thuat', 'lop_truong_guong_mau'], mottos: ['Cô ơi, cô gọi bạn khác trước được không ạ?', 'Ở dưới em nhớ hết, lên bảng là bay sạch.'] },
  // --- Đời sống và hoàn cảnh ---
  { id: 'cu_dem', name: 'Cú đêm', tone: 'xau', description: 'Hai giờ sáng còn tỉnh như sáo, bảy giờ sáng gục trên bàn.', initial: { renLuyen: -5 }, effects: [{ kind: 'slip', what: 'ngu_gat', percent: 11 }, { kind: 'learn', field: 'sang_tao', percent: 10 }, { kind: 'test', when: 'mieng', value: -0.3 }], excludes: ['the_thao'], mottos: ['Thêm một chút nữa thôi rồi em ngủ.', 'Em không ngủ gật, em nhắm mắt cho đỡ mỏi.'] },
  { id: 'buong_binh', name: 'Bướng bỉnh trọng tình bạn', tone: 'trung_tinh', description: 'Cãi thầy cô thì có, bỏ bạn bè thì không.', initial: { renLuyen: -12 }, effects: [{ kind: 'conductDaily', value: -0.4 }, { kind: 'friendship', value: 12 }, { kind: 'remindPenalty', percent: 50 }], excludes: ['lop_truong_guong_mau'], mottos: ['Ai bắt nạt bạn tui thì gặp tui.', 'Nội quy có thể thương lượng, bạn bè thì không.'] },
  { id: 'the_thao', name: 'Yêu thích thể thao', tone: 'tot', description: 'Trống ra chơi vừa dứt là đã có mặt ngoài sân.', initial: {}, effects: [{ kind: 'learn', field: 'the_chat', percent: 30 }, { kind: 'absence', percent: -50 }, { kind: 'joy', value: 0.2 }], talent: true, excludes: ['hay_om_vat', 'cu_dem'], mottos: ['Thua keo này ta bày keo khác.', 'Ai thiếu người thì gọi em một tiếng.'] },
  { id: 'me_an_can_tin', name: 'Mê hàng rong cổng trường', tone: 'trung_tinh', description: 'Thuộc giờ dọn hàng của từng cô bán rong hơn thuộc bảng tuần hoàn.', initial: {}, effects: [{ kind: 'canteen', value: 0.5 }, { kind: 'friendship', value: 4 }], excludes: ['truong_thanh_som'], mottos: ['Có thực mới vực được đạo.', 'Hôm nay có mì trộn, em chạy trước nha!'] },
  { id: 'hay_om_vat', name: 'Hay ốm vặt', tone: 'xau', description: 'Trời vừa trở gió là đã có giấy xin nghỉ học.', initial: {}, effects: [{ kind: 'absence', percent: 400 }], excludes: ['the_thao'], mottos: ['Em mặc ba lớp áo rồi mà vẫn hắt hơi.', 'Cô ơi, cho em xin viên kẹo gừng.'] },
  { id: 'truong_thanh_som', name: 'Tiết kiệm, biết lo toan', tone: 'tot', description: 'Sáng phụ nhà, chiều đi học, tối tự soạn bài cho em nhỏ.', initial: { renLuyen: 8 }, effects: [{ kind: 'conductDaily', value: 0.25 }, { kind: 'remindPenalty', percent: -50 }, { kind: 'learn', field: 'toan_dien', percent: 4 }], mottos: ['Việc nhà xong rồi em mới học được.', 'Lo được cho mình là đỡ cho mẹ.'] },
  { id: 'sach_se', name: 'Ưa sạch sẽ, ngăn nắp', tone: 'tot', description: 'Ngăn bàn không có một mẩu giấy vụn, bút xếp theo màu.', initial: { renLuyen: 6 }, effects: [{ kind: 'conductDaily', value: 0.15 }, { kind: 'joy', value: 0.2 }, { kind: 'absence', percent: -20 }], excludes: ['hay_quen'], mottos: ['Bàn gọn thì đầu óc cũng gọn.', 'Ai bỏ vỏ kẹo ở đây vậy?'] },
  { id: 'lach_noi_quy', name: 'Thích lách nội quy nhẹ', tone: 'xau', description: 'Áo bỏ ngoài quần, huy hiệu trong túi, gặp thầy cô mới đeo.', initial: { renLuyen: -9 }, effects: [{ kind: 'conductDaily', value: -0.35 }, { kind: 'slip', what: 'di_muon', percent: 3 }, { kind: 'joy', value: 0.2 }], excludes: ['lop_truong_guong_mau', 'dung_gio'], mottos: ['Nội quy ghi là cấm chạy, em đi nhanh thôi mà.', 'Chưa ai thấy thì chưa tính.'] },
  // --- Tâm lý và năng khiếu ---
  { id: 'hay_tui_than', name: 'Hay tủi thân, dễ lo âu', tone: 'xau', description: 'Một lời nhắc nhẹ cũng đủ khiến em nghĩ cả buổi chiều.', initial: {}, effects: [{ kind: 'remindPenalty', percent: 80 }, { kind: 'encouragePower', percent: 60 }, { kind: 'test', when: 'cuoi_ky', value: -0.2 }], excludes: ['cang_vap', 'vung_tam_ly', 'cay_hai_cua_lop'], mottos: ['Chắc tại mình nên mọi người mới im lặng.', 'Hỏi em một câu thôi là em đỡ rồi.'] },
  { id: 'ap_luc_gia_dinh', name: 'Áp lực gia đình', tone: 'xau', description: 'Mỗi con điểm đều được hỏi thăm trong bữa cơm.', initial: { renLuyen: 5 }, effects: [{ kind: 'test', when: 'p45', value: -0.3 }, { kind: 'test', when: 'cuoi_ky', value: -0.4 }, { kind: 'learn', field: 'toan_dien', percent: 7 }, { kind: 'encouragePower', percent: 25 }], excludes: ['vung_tam_ly'], mottos: ['Con sẽ cố hơn, bố mẹ đừng lo.', 'Chín điểm rồi mà vẫn bị hỏi sao không mười.'] },
  { id: 'da_tai_nghe_thuat', name: 'Mê sân khấu, thích biểu diễn', tone: 'tot', description: 'Hát, đệm đàn, dựng phông đều đến tay, có mi-crô là quên giờ về.', initial: {}, effects: [{ kind: 'learn', field: 'sang_tao', percent: 20 }, { kind: 'learn', field: 'tu_nhien', percent: -5 }, { kind: 'festival', percent: 15 }], talent: true, mottos: ['Lề vở là triển lãm riêng của em.', 'Cho em mượn cây đàn, em hát cho nghe.'] },
  { id: 'vung_tam_ly', name: 'Vững tâm lý phòng thi', tone: 'tot', description: 'Trống báo hết giờ còn thong thả soát lại lần ba.', initial: {}, effects: [{ kind: 'steady', value: 0.2 }], excludes: ['ap_luc_gia_dinh', 'cau_toan_so_sai'], mottos: ['Hít sâu, đọc kỹ đề, làm từ câu dễ.', 'Thi cũng như bài tập về nhà thôi.'] },
  { id: 'cau_toan_so_sai', name: 'Cầu toàn sợ sai', tone: 'xau', description: 'Tẩy đến thủng giấy vì chữ cuối chưa đẹp.', initial: {}, effects: [{ kind: 'learn', field: 'toan_dien', percent: 9 }, { kind: 'test', when: 'mieng', value: -0.4 }, { kind: 'test', when: 'cuoi_ky', value: -0.3 }], excludes: ['vung_tam_ly'], mottos: ['Để em làm lại, chưa đẹp.', 'Rõ ràng tối qua em kiểm tra ba lần rồi mà!'] },
  { id: 'dau_tau_phong_trao', name: 'Đầu tàu phong trào', tone: 'tot', description: 'Có hội trại, có văn nghệ là có tên em đầu danh sách.', initial: { renLuyen: 4 }, effects: [{ kind: 'festival', percent: 25 }, { kind: 'mateConduct', value: 0.1 }, { kind: 'joy', value: 0.3 }], excludes: ['tram_lang'], mottos: ['Lớp mình đăng ký hết nha!', 'Ai rảnh tay thì ra căng dây với tớ.'] },
  { id: 'uoc_mo_du_hoc', name: 'Ước mơ du học', tone: 'tot', description: 'Bản đồ thế giới dán đầu giường, có ba cây đinh ghim.', initial: {}, effects: [{ kind: 'learnSubject', subject: 'anh', percent: 35 }, { kind: 'learn', field: 'tu_nhien', percent: 5 }], talent: true, mottos: ['Năm năm nữa em sẽ ăn phở ở một thành phố có tuyết.', 'Mỗi ngày hai mươi từ mới, không trừ Chủ nhật.'] },
];

/** 12 cá tính giáo viên. */
export const TEACHER_TRAITS: readonly Trait[] = [
  { id: 'tam_ly', name: 'Tâm lý gần gũi', tone: 'tot', description: 'Học trò có chuyện gì cũng tìm đến kể.', initial: { truyenCamHung: 8, kyLuat: -4 }, effects: [{ kind: 'classJoy', value: 1.5 }, { kind: 'classConduct', value: 0.1 }], mottos: ['Trò nào cũng có một chiếc chìa khóa riêng.', 'Buồn thì ghé phòng giáo viên, có trà nóng.'] },
  { id: 'nghiem_khac', name: 'Nghiêm khắc kỷ luật', tone: 'trung_tinh', description: 'Bước vào lớp là cả lớp ngồi thẳng lưng.', initial: { kyLuat: 16, truyenCamHung: -5 }, effects: [{ kind: 'classConduct', value: 0.6 }, { kind: 'classJoy', value: -0.8 }, { kind: 'teachingPower', percent: 6 }], excludes: ['vui_tinh'], mottos: ['Kỷ luật hôm nay, tự do ngày mai.', 'Trống vào lớp là vào lớp.'] },
  { id: 'nghien_ca_phe', name: 'Thích uống cà phê', tone: 'trung_tinh', description: 'Ly cà phê sữa đá là giáo án không thể thiếu.', initial: { doBen: 8, haiLong: -2 }, effects: [{ kind: 'staminaCost', percent: -15 }, { kind: 'teacherDaily', stat: 'haiLong', value: -0.1 }], mottos: ['Chờ tôi xin ngụm cà phê rồi mình vào bài.', 'Không cà phê, không tích phân.'] },
  { id: 'tan_tam', name: 'Tận tâm với nghề', tone: 'tot', description: 'Ở lại sau giờ để kèm thêm cho em cuối lớp.', initial: { haiLong: 6, truyenCamHung: 5 }, effects: [{ kind: 'teachingPower', percent: 10 }, { kind: 'staminaCost', percent: 10 }], excludes: ['coi_trong_dai_ngo'], mottos: ['Còn một em chưa hiểu là còn giảng.', 'Nghề này không giàu tiền, nhưng giàu học trò.'] },
  { id: 'giang_de_hieu', name: 'Giảng bài dễ hiểu', tone: 'tot', description: 'Bài khó mấy cũng kể được thành chuyện đi chợ.', initial: { chuyenMon: 4, truyenCamHung: 6 }, effects: [{ kind: 'teachingPower', percent: 12 }], mottos: ['Tưởng tượng các em đang chia một cái bánh.', 'Chưa hiểu thì thầy cô nói cách khác.'] },
  { id: 'cham_chat', name: 'Khó tính chấm điểm chặt', tone: 'trung_tinh', description: 'Thiếu một dấu phẩy cũng là thiếu.', initial: { chuyenMon: 6, kyLuat: 6, haiLong: -3 }, effects: [{ kind: 'marks', value: -0.3 }, { kind: 'teachingPower', percent: 9 }, { kind: 'classConduct', value: 0.2 }], mottos: ['Điểm mười của tôi phải là điểm mười thật.', 'Trình bày lại, lần này đẹp hơn.'] },
  { id: 'vui_tinh', name: 'Vui tính dí dỏm', tone: 'tot', description: 'Giảng định luật mà cả lớp cười như xem hài.', initial: { truyenCamHung: 10, kyLuat: -6 }, effects: [{ kind: 'classJoy', value: 1.8 }, { kind: 'classConduct', value: -0.1 }], excludes: ['nghiem_khac'], mottos: ['Cười đi rồi mình chép bài.', 'Bài này dễ lắm, thầy cô cũng từng sai.'] },
  { id: 'mat_tay_doi_tuyen', name: 'Mát tay ôn đội tuyển', tone: 'tot', description: 'Tủ kính nhà trường nên chừa sẵn chỗ.', initial: { chuyenMon: 10, doBen: -4 }, effects: [{ kind: 'contest', value: 0.35 }, { kind: 'teachingPower', percent: 4 }], mottos: ['Đề nào tôi cũng gặp rồi.', 'Giải ở trong đầu em, tôi chỉ gõ cửa thôi.'] },
  { id: 'nhiet_huyet_tuoi_tre', name: 'Nhiệt huyết tuổi trẻ', tone: 'tot', description: 'Mới ra trường, đầy ý tưởng và bài giảng nào cũng có tranh minh họa.', initial: { chuyenMon: -5, truyenCamHung: 10, doBen: 12 }, effects: [{ kind: 'staminaCost', percent: -10 }, { kind: 'teacherDaily', stat: 'chuyenMon', value: 0.03 }], mottos: ['Tiết này mình học ngoài sân nhé!', 'Mới hôm nào mình còn ngồi dưới kia thôi.'] },
  { id: 'diem_dam', name: 'Điềm đạm công bằng', tone: 'tot', description: 'Hai phe cãi nhau, nghe xong ai cũng gật đầu.', initial: { kyLuat: 7, haiLong: 4 }, effects: [{ kind: 'classConduct', value: 0.4 }, { kind: 'classJoy', value: 0.6 }], mottos: ['Từ từ, từng bạn nói một.', 'Em nào cũng được gọi, không ai bị bỏ quên.'] },
  { id: 'sang_tao_day_hoc', name: 'Sáng tạo trong giảng dạy', tone: 'tot', description: 'Tiết Sử có phiên tòa, tiết Hóa có nồi chè.', initial: { truyenCamHung: 12 }, effects: [{ kind: 'teachingPower', percent: 7 }, { kind: 'classJoy', value: 0.8 }, { kind: 'staminaCost', percent: 5 }], mottos: ['Hôm nay mình học bằng đất nặn.', 'Muốn biết đoạn sau thì mai đi học đủ.'] },
  { id: 'coi_trong_dai_ngo', name: 'Coi trọng đãi ngộ', tone: 'trung_tinh', description: 'Dạy tốt, và nhớ rất rõ ngày trả lương.', initial: { chuyenMon: 6 }, effects: [{ kind: 'pay', percent: 60 }, { kind: 'teachingPower', percent: 4 }], excludes: ['tan_tam'], mottos: ['Có thực mới vực được bài giảng.', 'Hợp đồng rõ ràng thì tình cảm bền lâu.'] },
];

/** Mã cá tính trong bản lưu cũ đã đổi tên. */
export const LEGACY_TRAITS: Readonly<Record<string, string>> = {
  hoc_ba_huong_noi: 'hoc_gioi_huong_noi', lang_le_ma_gioi: 'hoc_gioi_huong_noi', cham_chi_can_cu: 'can_cu', de_mat_tap_trung: 'thong_minh_luoi', hay_di_muon: 'nuoc_den_chan', ngu_gat_co_tieng: 'cu_dem', cu_dem_me_game: 'cu_dem',
  kheo_an_noi: 'hoa_dong', thich_giup_ban: 'hoa_dong', nhut_nhat: 'tram_lang', nhay_cam_tinh_te: 'trong_tinh_cam', mau_nuoc_mat: 'trong_tinh_cam', hay_noi_chuyen: 'thao_tin', noi_loan_nghia_khi: 'buong_binh', nang_no_the_thao: 'the_thao',
  cuong_khi_thi: 'cau_toan_so_sai', hieu_thang: 'dau_tau_phong_trao', to_mo_kham_pha: 'uoc_mo_du_hoc',
  hai_huoc: 'vui_tinh', nong_tinh: 'cham_chat', cau_toan: 'cham_chat', kinh_nghiem_day_dan: 'mat_tay_doi_tuyen', nho_ten_hoc_tro: 'diem_dam', ke_chuyen_cuon_hut: 'sang_tao_day_hoc', chu_dep_bang_gon: 'giang_de_hieu',
};

export const ALL_TRAITS: readonly Trait[] = [...STUDENT_TRAITS, ...TEACHER_TRAITS];

const TRAIT_MAP = new Map(ALL_TRAITS.map((t) => [t.id, t]));

export function getTrait(id: string): Trait {
  const trait = TRAIT_MAP.get(id);
  if (!trait) throw new Error(`Không có cá tính ${id}`);
  return trait;
}

/** Hai cá tính trái ngược nhau thì không ở chung một người. */
export const traitsClash = (a: string, b: string): boolean => a === b || (getTrait(a).excludes?.includes(b) ?? false) || (getTrait(b).excludes?.includes(a) ?? false);
/** Đổi mã cũ sang mã mới, bỏ cá tính trùng hoặc trái ngược. */
export function modernTraits(ids: readonly string[]): string[] {
  const out: string[] = [];
  for (const raw of ids) { const id = LEGACY_TRAITS[raw] ?? raw; if (!out.some((o) => traitsClash(o, id))) out.push(id); }
  return out;
}

const vnNumber = (n: number) => String(Math.abs(n)).replace('.', ',');
const signed = (n: number) => `${n > 0 ? '+' : '−'}${vnNumber(n)}`;
const TEST_LABEL = { mieng: 'kiểm tra miệng', p15: 'kiểm tra 15 phút', p45: 'kiểm tra 45 phút', cuoi_ky: 'thi cuối kỳ', tat_ca: 'mọi bài kiểm tra' } as const;

/** Diễn giải tác động định lượng thành tiếng Việt. */
export function describeEffect(effect: TraitEffect): string {
  switch (effect.kind) {
    case 'learn': return `${signed(effect.percent)}% tốc độ tiến bộ ${effect.field === 'toan_dien' ? 'mọi môn' : `nhóm ${FIELD_LABEL[effect.field]}`}`;
    case 'test': return `${signed(effect.value)} điểm ${TEST_LABEL[effect.when]}`;
    case 'conductDaily': return `${signed(effect.value)} điểm rèn luyện mỗi ngày học`;
    case 'mateConduct': return `Cả lớp ${signed(effect.value)} điểm rèn luyện mỗi ngày học`;
    case 'mateLearn': return `Bạn cùng lớp ${signed(effect.percent)}% tốc độ tiến bộ`;
    case 'joy': return `${signed(effect.value)} Hạnh phúc của lớp`;
    case 'absence': return `${signed(effect.percent)}% khả năng nghỉ học`;
    case 'slip': return `${signed(effect.percent)}% khả năng ${effect.what === 'ngu_gat' ? 'ngủ gật' : 'đi muộn'} mỗi ngày`;
    case 'weather': return `${signed(effect.percent)}% tốc độ tiến bộ khi trời trên 35°C hoặc rét dưới 15°C`;
    case 'encouragePower': return `${signed(effect.percent)}% hiệu quả khi được động viên`;
    case 'remindPenalty': return `${signed(effect.percent)}% thời gian buồn khi bị nhắc nhở`;
    case 'friendship': return `${signed(effect.value)} thiện cảm ban đầu với bạn cùng lớp`;
    case 'teachingPower': return `${signed(effect.percent)}% hiệu quả giảng dạy`;
    case 'classConduct': return `Lớp phụ trách ${signed(effect.value)} điểm rèn luyện mỗi ngày học`;
    case 'classJoy': return `${signed(effect.value)} Hạnh phúc ở lớp phụ trách`;
    case 'teacherDaily': return `${signed(effect.value)} ${TEACHER_STAT_LABELS[effect.stat]} mỗi ngày học`;
    case 'learnSubject': return `${signed(effect.percent)}% tốc độ tiến bộ môn ${getSubject(effect.subject).name}`;
    case 'lopsided': return `Hai môn sở trường ${signed(effect.strong)} trần sức học, các môn khác ${signed(effect.weak)}`;
    case 'steady': return `${signed(effect.value)} điểm và không tụt phong độ ở bài 45 phút, cuối kỳ, thi Học sinh Giỏi`;
    case 'canteen': return `${signed(effect.value)} Hạnh phúc của lớp khi có căn tin, ngược lại thì giảm`;
    case 'festival': return `${signed(effect.percent)}% thành quả của lớp ở 20/11, 8/3 và 26/3`;
    case 'marks': return `${signed(effect.value)} điểm miệng và 15 phút các bài do mình chấm`;
    case 'contest': return `${signed(effect.value)} điểm cho học sinh thi Học sinh Giỏi các môn trong tổ`;
    case 'pay': return `${signed(effect.percent)}% ảnh hưởng của lương tới Hài lòng`;
    case 'staminaCost': return `${signed(effect.percent)}% Độ bền hao mỗi tiết`;
  }
}

/** Cộng dồn một loại tác động trên danh sách cá tính. */
export function sumEffect<K extends TraitEffect['kind']>(traits: readonly string[], kind: K, value: (e: Extract<TraitEffect, { kind: K }>) => number): number {
  let total = 0;
  for (const id of traits) for (const e of getTrait(id).effects) if (e.kind === kind) total += value(e as Extract<TraitEffect, { kind: K }>);
  return total;
}

/** Tổng % của một loại tác động trên danh sách cá tính. */
export const sumTraitPercent = (traits: readonly string[], kind: 'encouragePower' | 'remindPenalty' | 'teachingPower' | 'staminaCost' | 'absence' | 'mateLearn'): number => sumEffect(traits, kind, (e) => e.percent);
