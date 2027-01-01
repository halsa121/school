import type { PhenomenonId } from './phenomena';
/**
 * Câu thoại dùng chung cho cảnh trường và hộp thoại. Viết như người ta nói thật: có tiếng đệm, có ngập ngừng, có câu hỏi lại.
 * Biến: {a} {b} tên hai người, {gv} tên giáo viên, {lop}, {mon}, {diem}, {ngay}; {thay} thầy hoặc cô, {ht} thầy hoặc cô Hiệu trưởng;
 * trong lớp còn có {bai} tên bài và {em} tên học sinh được gọi.
 */

type ByTrait = Readonly<Record<string, readonly string[]>>;

/** Câu vào lớp của thầy cô theo cá tính. */
export const TEACHER_OPEN: ByTrait = {
  tam_ly: ['Sao hôm nay trông mấy đứa mệt thế? Tối qua thức khuya lắm đúng không?', 'Chào cả lớp. Bạn nào trong người không khỏe thì cứ nói {thay} nhé, đừng cố.'],
  nghiem_khac: ['Cả lớp ngồi xuống. Bàn cuối nói chuyện xong chưa, để {thay} còn bắt đầu?', 'Cất hết sách môn khác vào ngăn bàn đi. {thay} không nhắc lần hai đâu đấy.'],
  nghien_ca_phe: ['Đợi {thay} uống nốt ngụm cà phê đã nhé... Rồi, mở vở ra nào các em.', 'Sáng nay {thay} mới uống có một ly thôi, nên lớp mình đừng ồn quá nhé.'],
  tan_tam: ['Hôm trước {thay} thấy nhiều em làm sai bài cuối, để tí nữa {thay} chữa lại cho kỹ.', 'Vở bài tập {thay} chấm xong hết rồi, cuối giờ lớp trưởng lên lấy trả các bạn nhé.'],
  giang_de_hieu: ['Bài hôm nay nghe tên thì ghê thôi, chứ học vào dễ lắm, các em cứ yên tâm.', 'Khoan ghi đã nhé. Nghe {thay} nói hết một lượt cho hiểu rồi hẵng ghi.'],
  cham_chat: ['Các em nhớ kẻ lề, ghi ngày tháng cho đàng hoàng. {thay} đi một vòng {thay} xem đấy.', 'Bài trước còn mấy bạn viết ẩu quá, {thay} đọc không ra. Hôm nay viết cẩn thận vào nhé.'],
  vui_tinh: ['Hôm nay không kiểm tra miệng đâu, thở ra đi! Mà này, {thay} mới nói hôm nay thôi nhé.', 'Ủa, sao hôm nay lớp mình ngoan thế? Có đứa nào làm vỡ cái gì phải không?'],
  mat_tay_doi_tuyen: ['Phần này đề thi hay hỏi lắm, các em để ý giúp {thay}.', 'Lát nữa có một câu hơi khó, bạn nào làm được thì cuối giờ gặp {thay} một chút nhé.'],
  nhiet_huyet_tuoi_tre: ['Chào cả lớp! Hôm nay {thay} chuẩn bị cái này hay lắm, đảm bảo không buồn ngủ đâu!', 'Đứng dậy vươn vai cái đã nào cả lớp. Rồi, tỉnh chưa? Mình học nhé!'],
  diem_dam: ['Các em ổn định đi nhé, không phải vội, {thay} đợi.', 'Hôm nay mình đi chậm thôi. Chỗ nào chưa rõ thì cứ giơ tay hỏi {thay}.'],
  sang_tao_day_hoc: ['Hôm nay khoan mở sách vội. {thay} đố cả lớp một câu trước nhé.', 'Tiết này mình chia nhóm học cho vui, bốn bạn một nhóm, quay bàn lại với nhau đi.'],
  coi_trong_dai_ngo: ['Trống rồi đấy, vào bài luôn nhé các em, không lại hết giờ.', 'Mình tranh thủ học cho xong bài, để cuối giờ khỏi phải ngồi lại.'],
};
/** Câu giới thiệu bài. */
export const LESSON_INTRO: readonly string[] = [
  'Hôm nay lớp mình học bài {bai} nhé.', 'Rồi, các em ghi tên bài vào vở cho {thay}: {bai}.', 'Mình sang bài mới nhé. Bài hôm nay là {bai}.', 'Hôm trước mình học xong phần kia rồi, hôm nay tới {bai}.', 'Bài hôm nay tên là {bai}, nghe tên đoán thử xem nói về cái gì nào.', 'Gạch ngang bài cũ đi, bài mới của mình là {bai}.', '{bai}, bài này ngắn mà hay, các em nghe kỹ nhé.', 'Hai tuần nay chờ mãi mới tới bài này: {bai}.'];
/** Câu gọi một em trả lời. */
export const TEACHER_CALL: readonly string[] = ['{em} trả lời {thay} xem nào.', 'Ai biết nào? Không ai giơ tay à? Thế {em} nhé.', '{em}, em thử nói xem, sai cũng không sao.', 'Để xem... {em} đi. Em nghĩ thế nào?', 'Hôm nay ngày bao nhiêu nhỉ? Thôi, khỏi tính, {em} đi.', '{em} đang nhìn ra cửa sổ kìa. Quay vào giúp {thay} câu này nhé.', 'Bạn nào chưa nói câu nào từ đầu giờ? À, {em}.', '{em} thử trước, sai thì cả lớp cùng sửa.'];
/** Câu nhờ bạn khác giúp khi em trước trả lời chưa đúng. */
export const TEACHER_PASS: readonly string[] = ['{em} giúp bạn một chút nào.', '{em} thấy bạn nói thế đã đúng chưa?', 'Bạn nào giúp bạn được không? À, {em} giơ tay kìa, mời em.', '{em} thì sao, em có ý khác không?', '{em} gật đầu nãy giờ, chắc là biết rồi. Nói xem nào.', 'Ai có đáp án khác? {em} nói thử.', '{em} cứu bạn một câu đi.'];
/** Câu gọi một em đang gà gật. */
export const TEACHER_WAKE: readonly string[] = ['{em} ơi, dậy đi em. Ra rửa mặt cho tỉnh rồi vào học tiếp nhé.', 'Bạn nào ngồi cạnh gọi {em} dậy hộ {thay} với.', '{em}, tối qua mấy giờ em mới ngủ đấy?', '{em} ơi, bài hay thế này mà ngủ thì phí quá.', 'Cả lớp nói khẽ thôi kẻo {em} giật mình. Rồi, dậy đi em.'];

/** Phản ứng khi trò trả lời đúng. */
export const TEACHER_PRAISE: ByTrait = {
  tam_ly: ['Đúng rồi em. Thấy chưa, em biết đấy chứ, lần sau cứ mạnh dạn lên nhé.', 'Đúng rồi. Em run mà vẫn nói hết câu, {thay} thích thế.', 'Chính xác. Về kể với bố mẹ là hôm nay em trả lời được câu khó nhé.'], nghiem_khac: ['Ừ, đúng. Em ngồi xuống đi.', 'Đúng. Lần sau nói to hơn.', 'Được. Câu này {thay} không có gì để chê.'], nghien_ca_phe: ['Chuẩn rồi! Nghe câu này tỉnh cả người.', 'Đúng! Câu này đáng giá một ly cà phê đấy.', 'Chuẩn. {thay} yên tâm uống nốt ngụm này rồi.'], tan_tam: ['Đúng rồi. Tối qua em có xem lại bài phải không? {thay} biết ngay mà.', 'Đúng rồi. Tháng trước em còn sai chỗ này, {thay} nhớ mà.', 'Tốt lắm. Tí nữa em chỉ lại cho bạn ngồi cạnh giúp {thay}.'],
  giang_de_hieu: ['Đúng rồi, em giải thích thế là cả lớp dễ hiểu hơn {thay} nói đấy.', 'Đúng. Cả lớp nghe rõ chưa? Bạn nói gọn hơn {thay} đấy.', 'Chính nó. Hiểu tới đó là nắm được cả bài rồi.'], cham_chat: ['Đúng, nhưng lúc viết vào bài thì nhớ trình bày cho đủ ý nhé.', 'Đúng. Nhưng thiếu đơn vị, thiếu dấu chấm là {thay} vẫn trừ nhé.', 'Được. Viết lại câu đó lên bảng cho ngay ngắn.'], vui_tinh: ['Ôi đúng luôn! Cả lớp cho bạn một tràng pháo tay nào.', 'Đúng rồi! Hôm nay ai cho em ăn gì mà thông minh thế?', 'Trời, trả lời thế này thì {thay} thất nghiệp mất.'], mat_tay_doi_tuyen: ['Tốt lắm. Em có thích môn này không, hôm nào rảnh {thay} đưa thêm bài cho làm.', 'Đúng. Giờ {thay} đổi đề một chút, em còn làm được không?', 'Khá lắm. Cách này gọn, đi thi tiết kiệm được hai phút.'],
  nhiet_huyet_tuoi_tre: ['Giỏi quá! Đấy, {thay} nói rồi, lớp mình làm được hết mà!', 'Quá đỉnh! Cả lớp vỗ tay to lên nào!', 'Đúng luôn! Đập tay với {thay} cái nào!'], diem_dam: ['Ừ, đúng rồi em. Cảm ơn em nhé.', 'Đúng. Em nghĩ kỹ rồi mới nói, thế là tốt.', 'Phải rồi. Ngồi xuống đi em.'], sang_tao_day_hoc: ['Chính xác! Nhóm bạn được cộng một điểm nhé, ghi lên bảng đi.', 'Đúng! Bây giờ em đổi vai, làm thầy cô hỏi lại một bạn đi.', 'Chính xác, dán câu trả lời của em lên góc bảng kia nhé.'], coi_trong_dai_ngo: ['Đúng rồi. Cho em điểm cộng, lớp phó ghi vào sổ giúp {thay}.', 'Đúng. Làm tốt thì phải được ghi nhận, {thay} cộng điểm luôn.', 'Tốt. Công ra công, điểm ra điểm.'],
};
/** Phản ứng khi trò trả lời chưa đúng. */
export const TEACHER_CORRECT: ByTrait = {
  tam_ly: ['Chưa đúng em ạ, nhưng không sao đâu, nhiều bạn cũng hay nhầm chỗ này.', 'Chưa phải, nhưng {thay} hiểu vì sao em nghĩ thế. Ngồi xuống nghe tiếp nhé.'], nghiem_khac: ['Chưa đúng. Em đứng đấy nghe bạn trả lời rồi nhắc lại cho {thay}.', 'Sai. Mở vở ra, bài hôm trước em ghi ở đâu?'], nghien_ca_phe: ['Ơ... không phải rồi. Nãy {thay} vừa nói xong mà em.', 'Chưa đúng. Câu này chắc phải thêm ngụm cà phê nữa mới giảng nổi.'], tan_tam: ['Chưa đúng rồi. Cuối giờ em ở lại một tí, {thay} chỉ lại cho nhé.', 'Chưa đúng, để {thay} vẽ lại hình khác cho dễ thấy.'],
  giang_de_hieu: ['Gần đúng rồi đấy. Để {thay} nói lại chỗ này theo cách khác.', 'Chưa phải, em đang nhầm hai cái giống nhau. Nhiều người nhầm lắm.'], cham_chat: ['Không phải. Em xem lại dòng {thay} vừa gạch chân trên bảng đi.', 'Sai rồi. Đọc lại đề, đọc chậm, từng chữ một.'], vui_tinh: ['Trời ơi, câu này mà {thay} kể ở phòng giáo viên thì ai cũng cười mất!', 'Câu trả lời hay, tiếc là của một câu hỏi khác.'], mat_tay_doi_tuyen: ['Sai rồi, mà sai đúng chỗ đề thi hay gài đấy. Các em nhớ nhé.', 'Chưa đúng, thiếu một bước thôi. Bước đó đi thi mất nửa điểm.'],
  nhiet_huyet_tuoi_tre: ['Chưa đúng, nhưng em dám trả lời là tốt rồi! Thử lại xem nào?', 'Suýt nữa thì đúng! Ai cứu bạn một tay nào?'], diem_dam: ['Chưa đúng em ạ. Em cứ ngồi xuống, nghe bạn nói rồi nghĩ lại nhé.', 'Chưa phải. Không vội, nghe thêm rồi trả lời lại {thay} sau.'], sang_tao_day_hoc: ['Ý này lạ đấy, nhưng chưa phải. Các nhóm khác có ai muốn phản đối không?', 'Chưa đúng, nhưng giữ ý đó lại, cuối giờ mình xem nó hợp với câu nào.'], coi_trong_dai_ngo: ['Chưa đúng rồi. Tập trung một chút đi em, sắp hết giờ rồi.', 'Chưa được. Câu sau trả lời đúng thì {thay} gỡ điểm cho.'],
};

/** Câu học sinh nói thầm giữa giờ học theo cá tính. */
export const STUDENT_ASIDE: ByTrait = {
  hoc_gioi_huong_noi: ['(Câu này mình biết... mà thôi, giơ tay ngại lắm.)'], can_cu: ['Khoan, dòng đầu {gv} ghi chữ gì thế? Tớ chép không kịp.'], thong_minh_luoi: ['Hiểu rồi, khỏi ghi. Tối mượn vở cậu chụp lại nhé.'], mot_sach: ['Cái này tớ đọc rồi, trong thư viện có quyển viết kỹ lắm.'],
  nuoc_den_chan: ['Còn lâu mới kiểm tra mà, từ từ học.'], hoc_lech: ['Sao hôm nay không phải tiết môn tớ thích nhỉ, chán ghê.'], cay_hai_cua_lop: ['Ê, nhìn cái hình {gv} vẽ kìa, giống củ khoai không?'], lop_truong_guong_mau: ['Mấy bạn cuối lớp nói nhỏ thôi, {gv} nhìn xuống kìa.'],
  hoa_dong: ['Không hiểu chỗ nào thì hỏi tớ nhé, tớ chỉ cho.'], tram_lang: ['...Cho tớ mượn cây thước với.'], trong_tinh_cam: ['Hôm nay {gv} bị khàn tiếng hay sao ấy, tội quá.'], thao_tin: ['Này, nghe bảo tuần sau kiểm tra đấy. Thật, lớp bên nói mà.'],
  cu_dem: ['Tớ buồn ngủ quá... {gv} xuống thì gọi tớ dậy nhé.'], buong_binh: ['Sao phải làm kiểu này nhỉ, tớ làm cách khác cũng ra mà.'], the_thao: ['Mấy giờ rồi? Còn lâu mới ra chơi hả trời.'], me_an_can_tin: ['Đói quá, cậu còn cái bánh nào không?'],
  hay_om_vat: ['Hắt xì! ...Có ai có khăn giấy không?'], truong_thanh_som: ['Tớ làm luôn bài tập đây, chiều về còn phải đón em.'], ap_luc_gia_dinh: ['Bài trước tớ sai có một câu mà mẹ nói cả buổi tối.'], da_tai_nghe_thuat: ['Suỵt, tớ đang vẽ {gv}. Nhìn này, giống không?'],
  vung_tam_ly: ['Cứ bình tĩnh, đọc lại đề đi, câu này không khó đâu.'], cau_toan_so_sai: ['Chết, viết sai một chữ rồi. Cho tớ mượn bút xóa.'], dau_tau_phong_trao: ['Chiều nay ở lại tập văn nghệ nhé, thiếu người lắm rồi đấy!'], uoc_mo_du_hoc: ['Từ này tiếng Anh nói thế nào nhỉ, để tớ tra cái đã.'],
  chep_bai_dep: ['Đừng tựa vào vở tớ, mực chưa khô.'], dung_gio: ['Còn bốn phút nữa hết giờ, làm nhanh lên cậu.'], ro_muc_tieu: ['Phần này sau này ngành tớ chọn dùng nhiều lắm.'], cang_vap: ['Bài này hôm trước tớ sai, giờ làm lại xem sao.'],
  thuc_hanh: ['Ước gì tiết này được xuống phòng thí nghiệm nhỉ.'], hay_quen: ['Chết, tớ quên thước rồi. Cho tớ mượn với.'], nong_ret: ['Trời kiểu này tớ chẳng nghĩ được gì cả.'], giup_ban: ['Chỗ này cậu đổi dấu là ra, để tớ viết cho xem.'],
  kheo_ngoai_giao: ['Để tớ xin {gv} lùi hạn nộp cho cả tổ.'], rieng_tu: ['Tớ ngồi yên một lát nhé.'], so_len_bang: ['Trời ơi, {gv} đang nhìn danh sách kìa... đừng gọi tớ.'], sach_se: ['Cậu lau cái bàn đi, phấn dính hết tay áo rồi.'],
  lach_noi_quy: ['Suỵt, {gv} quay lên bảng rồi, ăn nhanh đi.'], hay_tui_than: ['Nãy {gv} nhìn tớ, chắc tớ làm sai gì rồi.'],
};

/** Hoàn cảnh để chọn đoạn trò chuyện. */
export type ChatWhen = PhenomenonId | 'luon_co' | 'xich_mich' | 'tri_ky' | 'cam_nang' | 'cap_doi' | 'sap_thi' | 'dang_thi' | 'nong' | 'ret' | 'mua' | 'co_can_tin' | 'thieu_can_tin' | 'diem_cao' | 'diem_thap' | 'sap_le' | 'co_nhom' | 'co_noi_quy' | 'chu_nhiem';
export interface ChatScript { id: string; when: ChatWhen; /** Chỉ hợp với cá tính này của người mở lời. */ trait?: string; lines: readonly string[] }
/** Câu lẻ do {a} nói, câu chẵn do {b} nói. */
export const STUDENT_CHATS: readonly ChatScript[] = [
  { id: 'an_trua', when: 'luon_co', lines: ['Trưa nay ăn gì đây {b}?', 'Tớ sao cũng được, cậu chọn đi.', 'Thế bún chả nhé?', 'Thôi, hôm qua vừa ăn bún xong.', 'Đấy, bảo sao cũng được mà!'] },
  { id: 'bai_tap', when: 'luon_co', lines: ['{b} ơi, làm bài tập chưa?', 'Bài nào cơ?', 'Bài {gv} giao hôm thứ Năm ấy!', 'Chết, tớ quên mất tiêu. Cậu làm chưa?', 'Tớ cũng chưa, nên mới hỏi cậu đây này.'] },
  { id: 'cay_but', when: 'luon_co', lines: ['Cho tớ mượn cái bút với.', 'Cái hôm trước cậu mượn đâu rồi?', 'Ơ... tớ tưởng trả rồi mà?', 'Chưa nhé! Thôi cầm tạm cái này đi, nhớ trả đấy.'] },
  { id: 'con_meo', when: 'luon_co', lines: ['Con mèo vàng lại nằm trước phòng giáo viên kìa.', 'Hôm qua tớ cho nó nửa cái xúc xích, giờ nó nhớ mặt tớ luôn.', 'Hèn gì sáng nay nó cứ đi theo cậu.'] },
  { id: 've_chung', when: 'luon_co', lines: ['Chiều về chung không?', 'Có, mà đợi tớ trực nhật xong đã nhé.', 'Lâu không đấy?', 'Mười phút thôi. Cậu quét giúp thì năm phút.', 'Biết ngay mà. Đưa cái chổi đây.'] },
  { id: 'tuong_lai', when: 'luon_co', lines: ['Sau này cậu định học ngành gì?', 'Chưa biết nữa. Mẹ tớ thích tớ làm kế toán.', 'Thế cậu thích gì?', 'Tớ thích nấu ăn cơ... mà chưa dám nói.', 'Thì nói thử đi, biết đâu mẹ cậu lại ủng hộ.'] },
  { id: 'phim_toi_qua', when: 'luon_co', lines: ['Tối qua cậu xem tập mới chưa?', 'Chưa! Đừng kể nhé!', 'Tớ có nói gì đâu... mà tập này buồn lắm.', 'Đã bảo đừng kể mà!'] },
  { id: 'hoi_bai', when: 'luon_co', lines: ['Bài ba làm kiểu gì vậy, tớ ngồi mãi không ra.', 'Đâu, đưa tớ xem. À, cậu quên đổi dấu ở dòng này.', 'Trời, có mỗi cái dấu mà mất cả buổi tối.', 'Hôm trước tớ cũng y như thế đấy.'] },
  { id: 'xe_dap', when: 'luon_co', lines: ['Xe tớ lại tuột xích rồi.', 'Để ra chơi tớ ngó cho. Có mang găng tay không?', 'Có cái khăn giấy thôi.', 'Thôi cũng được, tí rửa tay sau.'] },
  { id: 'day_muon', when: 'luon_co', lines: ['Sáng nay suýt nữa tớ muộn học.', 'Lại ngủ quên à?', 'Không, tớ dậy sớm mà. Tại tìm mãi không thấy cái khăn quàng.', 'Cậu đang để trong cặp kìa.', 'Ơ... thật này.'] },
  { id: 'cay_hai', when: 'luon_co', trait: 'cay_hai_cua_lop', lines: ['Đố {b} nhé, con gì học giỏi nhất?', 'Con gì... con cú à?', 'Sai, con nhà người ta!', 'Trời ơi, câu này mẹ tớ mà nghe được chắc thích lắm.'] },
  { id: 'thao_tin_1', when: 'luon_co', trait: 'thao_tin', lines: ['Này này, biết tin gì chưa?', 'Tin gì, nói nhanh đi.', 'Nghe bảo sắp có đợt kiểm tra vở đấy.', 'Ai bảo thế?', 'Lớp trưởng nghe cô nói, chuẩn luôn. Về chép bù đi là vừa.'] },
  { id: 'mot_sach_1', when: 'luon_co', trait: 'mot_sach', lines: ['Quyển cậu cho mượn tớ đọc xong rồi, hay thật ấy.', 'Đọc gì nhanh thế? Tớ mất cả tháng.', 'Tại đọc tới đoạn giữa là không bỏ xuống được.', 'Thế mai tớ mang tập hai cho.'] },
  { id: 'the_thao_1', when: 'luon_co', trait: 'the_thao', lines: ['Ra đá với tụi tớ đi, đang thiếu một người.', 'Thôi, tớ đá dở lắm.', 'Có ai giỏi đâu, vui là chính mà.', 'Thế cho tớ bắt gôn nhé, đỡ phải chạy.'] },
  { id: 'cu_dem_1', when: 'luon_co', trait: 'cu_dem', lines: ['Buồn ngủ quá...', 'Hôm qua cậu ngủ lúc mấy giờ?', 'Hình như hai giờ sáng.', 'Lại thức chơi game à?', 'Đâu, làm bài thật mà. Làm xong mới chơi tí thôi.'] },
  { id: 'du_hoc_1', when: 'luon_co', trait: 'uoc_mo_du_hoc', lines: ['Mỗi ngày tớ học hai mươi từ mới đấy.', 'Ghê vậy, có nhớ hết không?', 'Sáng dậy thì quên mất một nửa.', 'Thế vẫn hơn tớ, tớ quên từ lúc chưa ngủ.'] },
  { id: 'dau_tau_1', when: 'luon_co', trait: 'dau_tau_phong_trao', lines: ['{b} ơi, đăng ký chạy tiếp sức cho lớp nhé?', 'Tớ chạy chậm lắm, thôi đừng.', 'Không sao, thiếu đúng một người là lớp mình khỏi thi luôn đấy.', 'Rồi rồi, ghi tên tớ vào đi.', 'Biết ngay là {b} tốt bụng mà!'] },
  { id: 'nghe_thuat_1', when: 'luon_co', trait: 'da_tai_nghe_thuat', lines: ['Ngồi yên một tí, tớ đang vẽ cậu.', 'Thật á? Nhớ vẽ đẹp vào đấy.', 'Vẽ xong rồi này.', 'Ơ, sao mũi tớ to thế!', 'Tại nó to thật mà.'] },
  { id: 'lop_truong_1', when: 'luon_co', trait: 'lop_truong_guong_mau', lines: ['Hôm nay tổ cậu trực nhật nhớ không?', 'Nhớ chứ, tí tớ lau bảng.', 'Tuần trước cũng nói thế rồi mình tớ lau đấy nhé.', 'Lần này thật mà, tớ lau ngay đây.'] },
  { id: 'gia_dinh_1', when: 'luon_co', trait: 'ap_luc_gia_dinh', lines: ['Tối nay bố tớ lại hỏi điểm cho xem.', 'Bài đó cậu được mấy?', 'Bảy rưỡi.', 'Thế là cao mà!', 'Nhà tớ thì phải trên tám mới tính là cao.'] },
  { id: 'don_em_1', when: 'luon_co', trait: 'truong_thanh_som', lines: ['Tan học tớ phải về luôn, còn đón em nữa.', 'Em cậu học lớp mấy rồi?', 'Lớp hai. Hôm nào cũng đòi mua kem.', 'Dễ thương thế. Hôm nào cho tớ đi đón cùng với.'] },
  { id: 'me_an_1', when: 'co_can_tin', trait: 'me_an_can_tin', lines: ['Xuống căn tin không, còn kịp đấy.', 'Cậu vừa ăn bánh mì xong mà?', 'Bánh mì là ăn sáng. Giờ là ăn giữa buổi.', 'Chịu cậu luôn. Mua hộ tớ chai nước nhé.'] },
  { id: 'gian_1', when: 'xich_mich', lines: ['Cho tớ đi nhờ.', 'Thì đi đi, ai cản đâu.', 'Cậu nói chuyện kiểu gì đấy?', 'Thôi, tớ không muốn cãi nhau nữa.'] },
  { id: 'gian_2', when: 'xich_mich', lines: ['Hôm nay đến lượt cậu lau bảng mà.', 'Hôm qua tớ lau rồi.', 'Hôm qua là {gv} nhờ, có phải trực đâu.', 'Sao lúc nào cậu cũng nhắm vào tớ thế nhỉ?'] },
  { id: 'gian_3', when: 'xich_mich', lines: ['Này... chuyện hôm trước ấy.', 'Chuyện gì?', 'Thôi, không có gì.', 'Ừ. Không có gì thì thôi.'] },
  { id: 'tri_ky_1', when: 'tri_ky', lines: ['Hôm nay cậu sao thế?', 'Có sao đâu.', 'Thôi đi, nhìn mặt là biết rồi. Kể tớ nghe xem.', 'Ừ thì... tối qua bố mẹ tớ cãi nhau.', 'Ra ghế đá ngồi đi, tớ mua nước cho.'] },
  { id: 'tri_ky_2', when: 'tri_ky', lines: ['Phần của cậu này, tớ bảo cô bỏ hành rồi.', 'Sao cậu nhớ hay vậy?', 'Ngồi nhặt hành cho cậu cả năm rồi còn gì.'] },
  { id: 'tri_ky_3', when: 'tri_ky', lines: ['Thứ Bảy qua nhà tớ không? Mẹ tớ nấu chè.', 'Có chứ! Mà mẹ cậu có biết tớ ăn mấy bát không?', 'Biết, nên nấu hẳn một nồi to rồi.'] },
  { id: 'cam_nang_1', when: 'cam_nang', lines: ['Ơ... cậu làm rơi cục tẩy này.', 'Tẩy của tớ đây mà, có rơi đâu.', 'À... thế à. Thế... cậu cầm luôn cục này đi.', 'Hả? Ờ... cảm ơn cậu.'] },
  { id: 'cam_nang_2', when: 'cam_nang', lines: ['Mai hình như trời mưa đấy.', 'Thế à, tớ không xem dự báo.', 'Nhớ mang ô nhé. Mà quên cũng được... tớ mang ô to.', 'Ừ, thế... mai gặp nhé.'] },
  { id: 'cap_doi_1', when: 'cap_doi', lines: ['Câu ba cậu ra bao nhiêu?', 'Mười hai. Cậu thì sao?', 'Tớ ra mười ba... thôi chết, chắc tớ sai rồi.', 'Để xem cùng nhau đi, biết đâu tớ mới là người sai.'] },
  { id: 'cap_doi_2', when: 'cap_doi', lines: ['Kỳ này hai đứa mình cố trên tám nhé?', 'Ừ. Tối nào tớ cũng gọi cậu dậy học đấy.', 'Đừng gọi lúc năm giờ sáng như hôm trước nha.', 'Hôm đó cậu được chín còn gì!'] },
  { id: 'sap_thi_1', when: 'sap_thi', lines: ['Còn có {ngay} ngày nữa là kiểm tra rồi.', 'Đừng nhắc nữa, nghe mà run.', 'Đề cương cậu học tới đâu rồi?', 'Mới in ra thôi... Cậu thì sao?', 'Tớ còn chưa in.'] },
  { id: 'sap_thi_2', when: 'sap_thi', lines: ['Chiều nay ôn chung không?', 'Có. Mà ôn thật đấy nhé, đừng như lần trước.', 'Lần trước cũng mở sách mà.', 'Mở được mười phút xong ngồi ăn khoai lắc tới tối.'] },
  { id: 'dang_thi_1', when: 'dang_thi', lines: ['Câu cuối cậu làm được không?', 'Không, tớ ghi được mỗi công thức.', 'Tớ cũng thế. Hy vọng được cho nửa điểm.', 'Thôi đừng bàn nữa, còn môn sau kìa.'] },
  { id: 'nong_1', when: 'nong', lines: ['Nóng quá, ngồi không cũng chảy mồ hôi.', 'Cậu lấy quyển vở quạt đi.', 'Quạt nãy giờ mỏi cả tay rồi.', 'Đổi chỗ không? Bàn tớ gần cửa sổ, có tí gió.'] },
  { id: 'ret_1', when: 'ret', lines: ['Lạnh quá, tay tớ cứng đơ không viết nổi.', 'Cho cậu mượn một bên găng này.', 'Thế còn cậu?', 'Tớ đút tay túi áo là được rồi.'] },
  { id: 'mua_1', when: 'mua', lines: ['Mưa to thế này về kiểu gì đây?', 'Tớ có ô, đi chung đi.', 'Ô bé tí thế kia thì ướt cả hai đứa.', 'Thì mỗi đứa ướt một nửa, còn hơn ướt hết.'] },
  { id: 'cau_vong_1', when: 'cau_vong', lines: ['Cầu vồng kìa, nhìn từ cửa sổ này rõ nhất.', 'Hồi bé tớ tưởng dưới chân cầu vồng có hũ vàng.', 'Thế giờ còn tin không?', 'Còn chứ, mà xa quá, tớ lười đi.'] },
  { id: 'suong_mu_1', when: 'suong_mu', lines: ['Sáng nay sương mù dày, mẹ tớ bật đèn xe suốt đường.', 'Tớ đi bộ mà suýt chào nhầm cái cột điện.', 'Thật á?', 'Thật, tưởng {gv} đứng đó.'] },
  { id: 'nom_1', when: 'nom_am', lines: ['Nồm quá, áo phơi ba ngày chưa khô.', 'Nhà tớ phải lấy máy sấy tóc ra sấy tất.', 'Khôn thế, sao tớ không nghĩ ra nhỉ?', 'Nhưng mà khét một chiếc rồi.'] },
  { id: 'set_1', when: 'sam_set', lines: ['Nãy sét đánh to quá, tớ rơi cả bút.', 'Tớ thấy rồi, cậu nhảy lên luôn.', 'Cậu cũng bịt tai còn gì!', 'Ừ thì... phòng xa thôi.'] },
  { id: 'mua_da_1', when: 'mua_da', lines: ['Mưa đá thật kìa! Lần đầu tớ thấy đấy.', 'Nhặt một viên bỏ vào cốc nước mía được không?', 'Thôi, đau bụng đấy.', 'Hỏi cho vui thế mà.'] },
  { id: 'gio_lao_1', when: 'gio_lao', lines: ['Gió Lào về rồi, mở cửa còn nóng hơn đóng.', 'Bà tớ bảo mùa này phải uống nước chè xanh.', 'Đỡ thật không?', 'Đỡ khát thôi, chứ nóng thì vẫn nóng.'] },
  { id: 'bao_1', when: 'gio_bao', lines: ['Gió giật ghê quá, cây ngoài sân ngả hết sang một bên.', 'Sáng nay ô của tớ lật ngược, hỏng luôn hai cái nan.', 'Thế về bằng gì?', 'Bố tớ đến đón, bảo ngồi yên trong lớp mà đợi.'] },
  { id: 'rang_1', when: 'rang_chieu', lines: ['Chiều nay trời đỏ đẹp thật.', 'Bà tớ bảo ráng vàng thì gió, ráng đỏ thì mưa.', 'Vậy mai nhớ mang ô nhé.', 'Nhớ, mà cậu nhắc tớ lại lần nữa đi.'] },
  { id: 'vung_nuoc_1', when: 'vung_nuoc', lines: ['Tớ vừa giẫm phải vũng nước to đùng.', 'Ướt tất chưa?', 'Ướt cả hai bên. Đi cứ kêu óp ép.', 'Để giày ra hiên một lúc đi, tớ canh cho.'] },
  { id: 'ret_buot_1', when: 'ret_buot', lines: ['Nhìn này, thở ra khói luôn.', 'Hà hơi vào kính vẽ được hình đấy.', 'Cậu vẽ cái gì kia?', 'Con mèo. Ừ thì... hơi giống củ khoai.'] },
  { id: 'can_tin_1', when: 'co_can_tin', lines: ['Hết mì trộn rồi!', 'Ủa, mới ra chơi mà?', 'Lớp bên được ra sớm, mua hết sạch.', 'Thôi ăn bánh mì vậy. Mai chạy nhanh hơn.'] },
  { id: 'doi_1', when: 'thieu_can_tin', lines: ['Vừa rồi bụng cậu kêu đấy à?', 'Cậu nghe thấy á?', 'Cả tổ nghe thấy luôn.', 'Sáng nay dậy muộn, chưa kịp ăn gì... Giá mà trường có căn tin.'] },
  { id: 'diem_cao_1', when: 'diem_cao', lines: ['Cậu trung bình tận {diem} cơ à? Học kiểu gì thế?', 'Tớ làm lại mấy bài sai thôi, không có gì đâu.', 'Chỉ tớ với, tớ mất gốc rồi.', 'Ừ, chiều nay ở lại thư viện đi, tớ xem cho.'] },
  { id: 'diem_thap_1', when: 'diem_thap', lines: ['Trung bình tớ có {diem} thôi...', 'Chưa hết kỳ mà, còn gỡ được.', 'Nhưng tớ không biết bắt đầu từ đâu.', 'Bắt đầu từ bài hôm nay. Tớ ngồi học cùng cậu.'] },
  { id: 'sap_le_1', when: 'sap_le', lines: ['Lớp mình diễn tiết mục gì ấy nhỉ?', 'Hát tốp ca, mà chưa có ai lĩnh xướng.', 'Hay là cậu đi, cậu hát hay mà.', 'Ai đồn thế? Tớ hát là cả trường về hết đấy.'] },
  { id: 'nhom_1', when: 'co_nhom', lines: ['Chiều nay nhóm mình tập, nhớ ở lại nhé.', 'Nhớ rồi. Có cần mang gì không?', 'Mang nước thôi. À, rủ thêm bạn cậu đi, cho đông.', 'Để tớ hỏi thử xem nó có rảnh không.'] },
  { id: 'dien_thoai', when: 'co_noi_quy', lines: ['Cậu cất điện thoại vào hộp chưa?', 'Rồi. Thỉnh thoảng cứ sờ túi quần xong mới nhớ.', 'Tớ cũng vậy. Mà không có điện thoại ra chơi lại vui hơn.', 'Ừ, hôm qua đá cầu quên cả giờ vào lớp.'] },
  { id: 'chu_nhiem_1', when: 'chu_nhiem', lines: ['Hôm nay {gv} hỏi mẹ tớ đỡ ốm chưa.', 'Cậu kể với {gv} à?', 'Kể từ tuần trước cơ, tớ còn tưởng quên rồi.', '{gv} nhớ dai lắm. Tớ quên vở hồi đầu năm mà giờ vẫn bị trêu.'] },
];

/** Thầy cô nói chuyện trong phòng giáo viên. {a} là người đang nghe. */
export const STAFF_CHATS: readonly (readonly string[])[] = [
  ['Lớp {lop} dạo này thế nào chị?', 'Cũng ngoan, mỗi tội hay nói chuyện riêng.', 'Tiết tôi cũng thế. Hôm nào phải đổi chỗ mấy em ngồi cuối.'],
  ['Trà nguội mất rồi, để tôi pha ấm khác.', 'Thôi chị ngồi nghỉ đi, tôi chấm nốt hai bài rồi pha cho.', 'Chị nói hai bài từ lúc nãy rồi đấy.'],
  ['Chị xem bài này này, em nó viết "em không biết, em xin lỗi thầy cô".', 'Thương thế! Rồi chị chấm sao?', 'Tôi gọi lên hỏi thì hóa ra em ấy biết làm, chỉ là run quá.'],
  ['Tuần này ai trực cổng ấy nhỉ?', 'Hình như là chị đấy.', 'Ơ, tôi tuần trước rồi mà? Để tôi xem lại lịch.'],
  ['Mai chị đổi cho tôi tiết đầu được không? Tôi phải đưa con đi khám.', 'Được chứ, cháu bị sao thế?', 'Ho mấy hôm nay rồi. Cảm ơn chị nhé.'],
  ['Dạo này trông chị gầy đi đấy, ăn uống sao không?', 'Tại đợt này chấm bài khuya quá.', 'Đưa bớt cho tôi một tập, tiết sau tôi trống.'],
  ['Hôm qua phụ huynh lớp {lop} gọi cho chị à?', 'Ừ, hỏi chuyện con hay ngủ gật. Nói chuyện một lúc mới biết nhà đang sửa.', 'Hèn gì. Thế thì để em ngồi chỗ thoáng cho tỉnh.'],
  ['Cuối tuần này chị có về quê không?', 'Chắc có. Mẹ tôi gọi mấy lần rồi, bảo cam trong vườn chín hết.', 'Thế nhớ mang lên cho cả phòng với nhé!'],
];
/** Hiệu trưởng ngồi trà với một thầy cô; câu lẻ của Hiệu trưởng. */
export const OFFICE_CHATS: readonly (readonly string[])[] = [
  ['{a} vào đi, tôi vừa pha trà xong.', 'Vâng, tôi xin. Tôi cũng đang định lên báo chuyện lớp {lop} đây.', 'Lớp có chuyện gì à?', 'Không, chuyện vui thôi. Mấy em học hẳn lên từ hồi đổi chỗ ngồi.'],
  ['Dạo này {a} có ngủ được không, trông hơi mệt đấy.', 'Mấy hôm chấm bài nên thức hơi khuya, qua đợt này là đỡ thôi ạ.', 'Thôi, tuần này khỏi trực cổng nhé. Để tôi trực cho.', 'Thế thì ngại quá... Vâng, tôi cảm ơn.'],
  ['Cái quạt trong lớp {lop} sửa chưa {a}?', 'Chưa ạ, vẫn kêu to lắm. Các em bảo nghe mãi quen rồi.', 'Quen gì mà quen, để tôi gọi thợ chiều nay.'],
  ['Đợt này phụ huynh có gọi cho {a} nhiều không?', 'Có mấy người hỏi điểm. À, có một bác gọi chỉ để cảm ơn, tôi mừng cả buổi.', 'Quý thật đấy. Lần sau có thì kể cho cả phòng nghe với.'],
  ['{a} thấy lớp {lop} đang thiếu cái gì nhất?', 'Nói thật là các em hơi thiếu ngủ ạ. Bài về nhà nhiều môn dồn vào một hôm.', 'Để tôi nói với các tổ giãn bớt ra. Cảm ơn {a} đã nói thẳng.'],
  ['Hôm qua đi ngang lớp, tôi nghe tiết của {a} cười vui lắm.', 'Chết, có ồn sang phòng bên không ạ?', 'Không, tôi đứng ngoài nghe một lúc còn thấy cuốn đấy chứ.'],
  ['{a} uống trà hay để tôi pha cà phê?', 'Trà thôi ạ. Sáng giờ tôi uống hai ly cà phê rồi, tay run hết cả.', 'Vậy tôi pha loãng thôi. Ngồi nghỉ một lúc đã, chưa có tiết đúng không?', 'Vâng, tiết sau tôi trống.'],
  ['Lớp {lop} có em nào cần tôi để ý không {a}?', 'Có một em dạo này hay ngồi một mình. Tôi hỏi thì em chỉ bảo không sao.', 'Khi nào tiện {a} cứ bảo em ghé đây chơi, tôi không hỏi chuyện học đâu.', 'Vâng, để tôi lựa lời nói với em.'],
];
/** Hiệu trưởng trò chuyện, động viên một em. Câu lẻ của Hiệu trưởng, câu chẵn của em. */
export const ENCOURAGE_CHATS: Readonly<Record<'buon' | 'diem_thap' | 'diem_cao' | 'thuong', readonly (readonly string[])[]>> = {
  buon: [
    ['{a} vào đi em, ngồi xuống đây. Dạo này {ht} thấy em ít cười hẳn.', 'Dạ... em không sao đâu {thay}.', 'Không muốn kể cũng được. {ht} chỉ muốn hỏi thăm thế thôi.', 'Dạ, tại em với bạn thân giận nhau, cả tuần nay không nói câu nào.', 'Thế em có muốn làm lành không?', 'Dạ có... mà em không biết mở lời kiểu gì.', 'Thì cứ rủ bạn đi ăn sáng thôi, chưa cần xin lỗi vội. Có gì lên đây kể tiếp nhé.', 'Dạ, em cảm ơn {thay}. Nói ra xong em thấy nhẹ cả người.'],
    ['Nãy ra chơi {ht} thấy em ngồi ghế đá một mình. Uống miếng nước đi em.', 'Dạ, em cảm ơn {thay}. Em chỉ hơi mệt thôi ạ.', 'Mệt vì học hay mệt vì chuyện ở nhà?', 'Dạ... chắc cả hai. Nhà em đang có chuyện, tối em không học vào được.', 'Ừ, thế thì mấy hôm này em cứ học ở thư viện tới năm giờ rồi hẵng về, {ht} dặn bác bảo vệ cho.', 'Thật ạ? Em cảm ơn {thay} nhiều lắm.'],
  ],
  diem_thap: [
    ['{a} ngồi đi. Đừng lo, {ht} không gọi em lên để mắng đâu.', 'Dạ... em biết điểm em thấp ạ.', 'Môn nào làm em thấy oải nhất?', 'Dạ môn {mon}. Trên lớp nghe thì hiểu, mà về nhà mở ra là không làm được.', 'Thế mỗi tối em làm lại đúng một bài trên lớp thôi nhé, đừng làm bài mới vội.', 'Một bài thì em làm được ạ. Để em thử.', 'Cuối tuần mang vở lên đây cho {ht} xem, khoe thôi chứ không chấm.', 'Dạ, em nhớ rồi ạ.'],
    ['Phiếu điểm này em xem rồi đúng không? Em thấy sao?', 'Dạ em buồn ạ. Em chưa dám đưa cho mẹ.', '{ht} hiểu. Hồi đi học {ht} cũng từng giấu một lần, giấu xong còn khổ hơn.', '{thay} cũng từng bị điểm kém ạ?', 'Có chứ, đúng môn {mon} luôn. Em cứ đưa mẹ xem, rồi nói thêm là đã nhờ bạn kèm rồi.', 'Dạ... tối nay em nói. Nói thế chắc mẹ em đỡ giận hơn.'],
  ],
  diem_cao: [
    ['Điểm của em kỳ này đẹp lắm, {ht} mừng cho em. Mà học thế có mệt không?', 'Dạ cũng hơi mệt, nhưng em thích ạ.', 'Mỗi ngày em ngủ được mấy tiếng?', 'Dạ... khoảng sáu tiếng ạ.', 'Ít quá đấy. Hứa với {ht} là ngủ trước mười một giờ nhé, điểm tụt một tí cũng không sao.', 'Dạ vâng, em sẽ cố ngủ sớm ạ.'],
    ['{a} có bí quyết gì mà học đều các môn thế, kể {ht} nghe với.', 'Dạ không có gì đâu ạ, em hay giảng lại cho bạn bên cạnh, giảng xong tự nhiên em nhớ luôn.', 'Hay đấy! Hôm nào em nói cho cả lớp nghe cách này được không?', 'Ôi, đứng trước lớp em run lắm {thay} ơi.', 'Thế thì nói với tổ em trước đã, bốn năm người thôi.', 'Dạ, thế thì được ạ.'],
  ],
  thuong: [
    ['Ơ, {a} à? Vào đi em, có chuyện gì không?', 'Dạ không ạ, em đi ngang thấy cửa mở nên chào {thay} thôi.', 'Vào ăn cái kẹo đã. Lớp dạo này thế nào?', 'Dạ vui ạ. Mà {thay} ơi, sân bóng mình có thêm được cái lưới mới không ạ?', 'À, ra là có việc! Được rồi, để {ht} xem quỹ còn bao nhiêu nhé.', 'Hì, em cảm ơn {thay}!'],
    ['Hôm qua {ht} thấy em ở lại xếp ghế cho lớp, đúng không?', 'Ơ, {thay} thấy ạ? Em tưởng không còn ai ở trường nữa.', 'Lúc đó {ht} đang khóa phòng. Sao em làm một mình thế?', 'Dạ các bạn bận về, em ở gần nên làm luôn cho nhanh ạ.', 'Em tốt quá. Nhưng lần sau nhớ gọi thêm bạn, đừng ôm hết việc nhé.', 'Dạ, em nhớ rồi ạ.'],
  ],
};
