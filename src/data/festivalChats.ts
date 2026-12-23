import type { FestivalId } from './festivals';

/** Chuyện học sinh nói với nhau trong mỗi dịp lễ. `{b}` là tên bạn, `{lop}` là lớp, `{gv}` là thầy cô chủ nhiệm. */
export const FESTIVAL_CHATS: Readonly<Record<FestivalId, readonly (readonly string[])[]>> = {
  khai_giang: [
    ['Áo đồng phục mới của cậu còn nguyên nếp gấp kìa.', 'Mẹ tớ là từ tối qua, bảo khai giảng phải thẳng thớm.', 'Trưa nay đá cầu xong thì khỏi thẳng.'],
    ['Hè vừa rồi cậu đi đâu?', 'Về quê bắt cua với ông.', 'Bảo sao đen thế, tớ suýt không nhận ra.'],
    ['Lúc đánh trống tự nhiên tớ nổi da gà.', 'Ừ, nghe tiếng trống mới thấy là đi học thật rồi.'],
    ['Năm nay tớ quyết tâm đi học đúng giờ.', 'Năm ngoái cậu cũng nói câu này.', 'Năm ngoái là nháp thôi.'],
    ['Bóng bay kia lát có cho mình thả không?', 'Không, {gv} bảo thả là vướng dây điện, giữ lại trang trí lớp.'],
  ],
  trung_thu: [
    ['Bánh nướng hay bánh dẻo?', 'Bánh nướng, nhân thập cẩm.', 'Cậu là người đầu tiên tớ biết thích thập cẩm đấy.'],
    ['Đèn ông sao này tớ tự làm.', 'Thật à? Sao có bốn cánh?', 'Cánh thứ năm em tớ ngồi lên mất rồi.'],
    ['Ai múa đầu lân đấy?', 'Bạn lớp bên. Còn người đuôi là bạn nào cao nhất đội.', 'Khổ thân, cúi cả buổi chắc gãy lưng.'],
    ['Hồi bé tớ sợ ông Địa lắm.', 'Giờ thì sao?', 'Giờ tớ được phân vai ông Địa.'],
    ['Lớn thế này rồi còn rước đèn, có trẻ con quá không?', 'Kệ, một năm được có một tối mà.'],
  ],
  phu_nu_vn: [
    ['Bó hoa này cậu gói đấy à?', 'Ừ, nhìn hơi giống bó rau.', 'Rau cũng được, miễn là tặng tớ.'],
    ['Sáng nay cậu chúc mẹ chưa?', 'Rồi, mẹ hỏi cần tiền làm gì.', 'Mẹ nào cũng vậy hết.'],
    ['Cả lớp nam hát tặng mà lệch tông từ câu đầu.', 'Lệch đều nhau nên nghe vẫn hay.'],
    ['{gv} nhận hoa xong quay mặt đi luôn.', 'Tớ thấy {gv} lau mắt mà.'],
  ],
  quan_doi: [
    ['Bác cựu chiến binh kể đoạn ăn củ sắn mà tớ thèm luôn.', 'Bác bảo ăn ba tháng thì hết thèm.'],
    ['Đội ngũ lớp mình đi đều chưa?', 'Đều, chỉ mỗi tớ là lệch chân.'],
    ['Ông nội tớ cũng từng đi bộ đội.', 'Hôm nào cho tớ qua nghe kể chuyện với.'],
    ['Chiếc mũ tai bèo này ấm thật.', 'Của bác cho mượn đấy, giữ cẩn thận nha.'],
  ],
  cho_xuan: [
    ['Bánh này vuông chưa?', 'Vuông, nếu nhìn nghiêng.', 'Thế thì đừng nhìn thẳng.'],
    ['Cho thêm đậu vào, đừng tiếc.', 'Tớ có tiếc đâu, tớ ăn vụng mất rồi.'],
    ['Đêm nay ai canh nồi bánh?', 'Bác bảo vệ với cả tổ tớ, có khoai nướng nữa.'],
    ['Bánh lớp mình tặng nhà nào vậy?', 'Tặng mấy bạn khó khăn, kèm một câu chúc viết tay.'],
  ],
  gio_to: [
    ['Bánh chưng tượng trưng cho đất, thế bánh giầy là gì?', 'Là trời. Còn cái bụng tớ là biển.'],
    ['Mai được nghỉ, cậu làm gì?', 'Về quê ăn giỗ, ông tớ kể chuyện vua Hùng năm nào cũng khác.'],
    ['Có đúng mười tám đời vua Hùng không?', 'Hỏi {gv} đi, {gv} kể được cả buổi.'],
    ['Lạc Long Quân dẫn năm mươi người con xuống biển.', 'Chắc tớ thuộc nhóm đó, tớ mê hải sản.'],
  ],
  nha_giao: [
    ['Lớp mình tặng {gv} cái gì đây?', 'Hoa với tấm thiệp cả lớp cùng ký.', 'Nhớ nhắc mấy bạn cuối lớp viết chữ cho đọc được.'],
    ['Báo tường lớp mình dán ngược một bài thơ rồi.', 'Để nguyên đi, người ta tưởng mình cố ý.'],
    ['Lát lên hát tớ run quá.', 'Cứ nhìn {gv} mà hát, đừng nhìn xuống sân.', 'Nhìn {gv} tớ còn run hơn.'],
    ['Sáng nay {gv} mặc áo dài đẹp ghê.', 'Ừ, mà vẫn nhớ hỏi bài tập hôm qua đấy.'],
    ['Tớ định về thăm cô giáo cũ cấp hai.', 'Cho tớ đi với, cô dạy tớ hồi lớp 7.'],
  ],
  giang_sinh: [
    ['Cây thông ở sảnh có treo cả bài kiểm tra của ai kìa.', 'Bài mười điểm của lớp trưởng, để lấy may mùa thi.'],
    ['Giáng sinh năm nay cậu ước gì?', 'Ước đề Toán dễ.', 'Ông già Noel chỉ phát quà, không ra đề đâu.'],
    ['Tối nay đi nhà thờ xem hang đá không?', 'Học nốt chương này đã, mai thi mà.', 'Vậy tám giờ, đi một vòng rồi về học tiếp.'],
    ['Bông tuyết giấy này cắt kiểu gì mà đều thế?', 'Gấp tờ giấy làm sáu, cắt xong mở ra. Hỏng năm tờ mới được một đấy.'],
  ],
  chuong_vang: [
    ['Câu vừa nãy cậu ghi đáp án gì?', 'Tớ ghi đúng, xong xóa đi ghi sai.', 'Trời ơi, tin vào mình một lần đi chứ!'],
    ['Lớp mình còn mấy bạn trên sân?', 'Còn một, mà bạn ấy đang ngồi vẽ con mèo lên bảng.'],
    ['Thi cái này có được điểm cộng không?', 'Không, được oai cả tuần thôi.', 'Oai cả tuần là lời rồi.'],
    ['Câu cuối nghe nói khó lắm.', 'Năm ngoái hỏi trường mình có bao nhiêu cây bàng, ai mà đếm.'],
  ],
  tet: [
    ['Bánh chưng lớp mình gói cái nào cũng méo.', 'Méo mới biết là nhà làm.', 'Cái của cậu tròn luôn rồi, đấy là bánh tét.'],
    ['Tết này cậu về quê hay ở lại?', 'Về từ hai bảy, xe khách đông lắm.', 'Nhớ mang quà quê lên cho tớ nhé.'],
    ['Năm nay lớn rồi, không biết có được lì xì nữa không.', 'Cứ khoanh tay chúc thật to, thế nào cũng được.'],
    ['{gv} bảo Tết nhớ mở sách ra xem.', 'Mở ra cho sách đỡ mốc cũng là mở.'],
    ['Thư pháp ghi chữ gì đấy?', 'Chữ Đỗ, xin cho anh tớ thi đại học.', 'Xin hộ tớ một chữ Qua môn với.'],
  ],
  phu_nu: [
    ['Sao hôm nay các bạn nam lau bảng kỹ thế?', 'Mồng Tám tháng Ba mà, lau cả tuần này luôn.', 'Tuần này hay chỉ hôm nay?', 'Để tớ hỏi lại các bạn đã.'],
    ['Hoa này ai để trong ngăn bàn tớ nhỉ?', 'Cả lớp bạn nữ nào cũng có một bông.', 'Ồ... thế mà tớ tưởng.'],
    ['Chiều nay về cậu mua gì tặng mẹ?', 'Tớ nấu cơm. Mẹ bảo thế quý hơn hoa.', 'Miễn là đừng cháy bếp.'],
    ['Cô chủ nhiệm khen thiệp lớp mình đẹp nhất.', 'Tại có đúng một bạn viết chữ đẹp, bọn tớ chỉ ký tên.'],
  ],
  hoi_trai: [
    ['Trại lớp mình nghiêng rồi kìa!', 'Không nghiêng, đấy là phong cách.', 'Phong cách sắp đổ vào đầu {gv} rồi.'],
    ['Kéo co mà đi dép lê à?', 'Tháo ra đi chân đất, bám sân mới chắc.'],
    ['Ai mang bếp nướng?', 'Có bếp rồi, thiếu than.', 'Tớ mang than, nhưng quên bật lửa.', 'Lớp mình đi trại hay đi tập nhịn đói thế?'],
    ['Cổng trại buộc bao nhiêu dây lạt vậy?', 'Hai trăm sợi, tay tớ phồng rộp đây này.', 'Mà đẹp thật, đáng công.'],
    ['Tối có đốt lửa trại không nhỉ?', 'Trường bảo thay bằng đèn cho an toàn. Vẫn hát được mà.'],
  ],
  thong_nhat: [
    ['Nghỉ lễ cậu đi đâu?', 'Nằm nhà. Đi đâu cũng đông hơn trường mình giờ ra chơi.'],
    ['Cờ treo dọc hàng rào đẹp ghê.', 'Bác bảo vệ treo từ năm giờ sáng đấy.'],
    ['Ông tớ hay kể chuyện ngày thống nhất lắm.', 'Kể lại đi, môn Sử tuần tới đang cần.', 'Để tớ rủ cậu sang nhà, ông kể hay hơn tớ nhiều.'],
    ['Nghỉ xong là gần thi cuối kỳ rồi.', 'Đừng nhắc, để tớ vui nốt mấy hôm.'],
  ],
  be_giang: [
    ['Ký vào áo tớ đi, chỗ tay còn trống này.', 'Viết gì bây giờ?', 'Viết gì cũng được, đừng viết công thức Lý.'],
    ['Hè này nhớ nhắn tin đấy.', 'Cậu mới là người hay đọc xong không trả lời.'],
    ['Tự nhiên thấy tiếc năm học này ghê.', 'Tiếc cả mấy buổi trực nhật không?', 'Tiếc hết, trừ bài kiểm tra Hóa.'],
    ['Đứng sát vào, tớ chụp cả cây phượng.', 'Khoan, tớ vừa chớp mắt!', 'Tấm nào cậu chẳng chớp mắt.'],
    ['Quyển lưu bút đến lượt ai rồi?', 'Đang ở chỗ {b}, giữ ba hôm nay chưa viết được chữ nào.'],
  ],
};

/** Chuyện thầy cô nói với nhau trong mỗi dịp lễ. `{a}` là tên người nghe. */
export const FESTIVAL_STAFF_CHATS: Readonly<Record<FestivalId, readonly (readonly string[])[]>> = {
  khai_giang: [['Nhìn các em lớp 10 xếp hàng, chị {a} có nhớ ngày mình đi dạy buổi đầu không?', 'Nhớ chứ, run tới mức đọc nhầm cả tên mình.']],
  trung_thu: [['Tối nay chị {a} ở lại xem múa lân không?', 'Có, tôi mang theo hai hộp bánh, chia cho các em luôn.']],
  phu_nu_vn: [['Hoa nhiều quá, chị {a} cắm vào đâu hết?', 'Cắm vào xô lau bảng đỡ, đẹp ra phết.']],
  quan_doi: [['Các em nghe kể chuyện mà im phăng phắc.', 'Giá tiết của tôi cũng được như thế, chị {a} nhỉ.']],
  cho_xuan: [['Chị {a} gói bánh khéo thế?', 'Mẹ tôi mà thấy thì chê ngay, nhưng cảm ơn nhé.']],
  gio_to: [['Mai nghỉ lễ chị {a} có về quê không?', 'Có, về thắp nén hương rồi lên chấm bài tiếp.']],
  nha_giao: [['Chị {a} đọc thiệp lớp {lop} chưa?', 'Đọc rồi. Có em viết "em hứa hết nói chuyện", tôi để dành làm bằng chứng.'], ['Năm nào nghe các em hát tôi cũng rưng rưng.', 'Tôi cũng thế, mà cứ bảo là bụi bay vào mắt.']],
  giang_sinh: [['Các em dựng cây thông ngay mùa thi.', 'Kệ chị {a} ạ, ngắm một phút rồi học tiếp cũng tốt.']],
  chuong_vang: [['Bộ câu hỏi chị {a} soạn khó quá, tôi còn sai hai câu.', 'Suỵt, đừng để các em nghe thấy.']],
  tet: [['Tết này chị {a} về quê ngày nào?', 'Chấm xong tập bài này là về.', 'Thế thì mang bài về quê mà chấm bên nồi bánh chưng.']],
  phu_nu: [['Các em nam lớp {lop} tự tay gói hoa đấy.', 'Gói bằng giấy nháp Toán, nhưng mà thương.']],
  hoi_trai: [['Lớp chị {a} dựng trại nhanh thế?', 'Nhanh thôi, còn đứng vững hay không thì để lát nữa mới biết.']],
  thong_nhat: [['Nghỉ lễ chị {a} đi đâu chơi không?', 'Ở nhà soạn đề cương, thi cuối kỳ tới nơi rồi.']],
  be_giang: [['Lại một khóa nữa sắp đi.', 'Cứ tưởng quen rồi mà năm nào cũng thấy hụt.']],
};
