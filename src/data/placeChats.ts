import type { LessonId } from '../types';

/** Nơi hai em đang đứng hoặc ngồi. */
export type ChatPlace = 'san' | 'lan_can' | 'san_thuong' | 'trong_lop' | 'can_tin' | 'thu_vien' | 'nha_xe' | 'y_te' | 'ky_tuc' | 'phong_doan' | 'phong_may' | 'nghe_thuat' | 'nha_the_chat';
/** Thời điểm trong ngày, trong tuần, trong năm. */
export type ChatTime = 'sang_som' | 'ra_choi' | 'nghi_trua' | 'cuoi_chieu' | 'buoi_toi' | 'thu_hai' | 'thu_sau' | 'thu_bay' | 'dau_nam' | 'sau_tet' | 'cuoi_nam' | 'lop_10' | 'lop_11' | 'lop_12';
/** Câu lẻ do {a} nói, câu chẵn do {b} nói. */
type Chats = readonly (readonly string[])[];

export const PLACE_CHATS: Readonly<Record<ChatPlace, Chats>> = {
  san: [
    ['Ra gốc cây ngồi đi, chỗ này nắng quá.', 'Chỗ đó có tổ kiến đấy.', 'Thế đứng vậy.', 'Đứng thì mỏi... thôi ra bồn hoa.'],
    ['Quả cầu bay lên mái rồi kìa.', 'Quả thứ mấy trong tuần rồi?', 'Ba. Trên đó chắc đủ mở cửa hàng.'],
    ['Cậu nhìn thấy lớp bên kia chơi gì không?', 'Hình như ô ăn quan.', 'Sang xin chơi ké đi.', 'Cậu nói trước nhé, tớ ngại.'],
    ['Lá rụng đầy sân thế này, chiều nay lớp nào quét nhỉ?', 'Lớp mình đấy.', 'Thôi, tớ rút lại câu hỏi.'],
    ['Hồi mới vào trường tớ thấy sân này rộng mênh mông.', 'Giờ thì sao?', 'Giờ thấy chỗ nào cũng có người quen.'],
    ['Đứng tránh ra, bóng bay tới kìa!', 'Ối! Suýt thì mất cái kính.', 'May mà tớ gọi kịp. Khao tớ chai nước đi.'],
  ],
  lan_can: [
    ['Đứng đây nhìn xuống sân thích thật.', 'Gió mát nữa. Mà đừng nhoài người ra thế, nguy hiểm.', 'Biết rồi, tớ tựa nhẹ thôi.'],
    ['Kia có phải bạn cùng bàn cậu không, cái đứa đang chạy ấy?', 'Đúng nó rồi, lại quên mua nước cho tớ.', 'Gọi với xuống đi!', 'Thôi, thầy cô phòng dưới nghe thấy hết.'],
    ['Ai để chậu cây trên lan can thế này, rơi trúng đầu người ta thì sao?', 'Bê xuống sát tường đi, tớ đỡ bên này.', 'Một, hai, ba... nặng phết.'],
    ['Từ đây nhìn thấy cả nhà tớ đấy.', 'Đâu?', 'Cái mái đỏ đằng xa, cạnh cột điện.', 'Gần thế mà sáng nào cũng suýt muộn!'],
    ['Này, hành lang rộng thế này mà cậu đi đứng kiểu gì va vào tớ?', 'Tại tớ mải nhìn trời.', 'Trời có gì?', 'Đám mây kia giống cái bánh bao.'],
    ['Trống sắp đánh rồi, vào lớp thôi.', 'Đợi tí, tớ hóng gió nốt ba giây.', 'Một, hai, ba. Đi!'],
  ],
  san_thuong: [
    ['Lên đây yên tĩnh thật.', 'Ừ, chỉ nghe tiếng gió với tiếng bồn nước chảy.', 'Lần sau buồn thì gọi tớ, mình lên đây ngồi.'],
    ['Mấy chậu cây này ai tưới thế nhỉ?', 'Bác lao công, sáng nào cũng lên.', 'Thế mình tưới hộ một hôm đi, cho bác nghỉ.'],
    ['Nhìn từ trên này xe cộ bé như đồ chơi.', 'Có cái xe kem kìa!', 'Mắt cậu chỉ thấy mỗi đồ ăn.'],
  ],
  trong_lop: [
    ['Ai vẽ mặt cười lên góc bảng thế?', 'Không phải tớ.', 'Tay cậu dính đầy phấn kìa.', 'Ơ... chắc là gió đấy.'],
    ['Cho tớ chép nốt hai dòng cuối với, {b} ơi.', 'Nhanh lên, sắp xóa bảng rồi.', 'Chữ cậu đẹp thế mà sao tớ đọc không ra?', 'Tại cậu cầm ngược vở.'],
    ['Ngăn bàn cậu có cái gì mà thơm thế?', 'Quả thị bà tớ cho.', 'Cho tớ ngửi ké.', 'Ngửi thôi nhé, đừng có bóp, hôm trước nát mất một quả rồi.'],
    ['Cái quạt trần này kêu lạch cạch, tớ ngồi dưới cứ thấy lo.', 'Nó kêu từ hồi các anh chị khóa trước rồi.', 'Thế hóa ra nó là học sinh lâu năm nhất lớp.'],
    ['Bàn mình ai khắc chữ "Cố lên" thế nhỉ?', 'Chắc anh chị khóa trước.', 'Tự nhiên thấy vui ghê.', 'Ừ, mà đừng có khắc thêm, {gv} phạt đấy.'],
    ['Chồng ghế cuối lớp sắp đổ kìa.', 'Để tớ xếp lại. Hôm nọ ai xếp ẩu thế không biết.', 'Cậu chứ ai.', 'À... thế thì xếp cũng được mà.'],
    ['Đổi chỗ cho tớ một tiết được không, chỗ tớ lóa bảng quá.', 'Đổi thì được, mà bàn tớ hay bị gọi trả lời lắm.', 'Thôi, tớ nheo mắt cũng được.'],
  ],
  can_tin: [
    ['Cô ơi cho cháu... ơ, cậu ăn gì để tớ gọi luôn?', 'Bánh mì trứng, không ớt.', 'Hôm nay tớ mời.', 'Có chuyện gì vui thế?', 'Mẹ mới cho tiền ăn sáng cả tuần!'],
    ['Trà đá ở đây uống bao nhiêu cũng được à?', 'Ừ, mà uống nhiều vào tiết ba là khổ đấy.', 'Kinh nghiệm xương máu hả?', 'Đừng hỏi nữa.'],
    ['Để dành miếng cuối cho cậu này.', 'Thật à? Hay là cậu no rồi?', 'Thật ra là rơi tương ớt vào, cay quá.'],
    ['Ngồi đây đi, còn đúng hai chỗ.', 'Khay cơm hôm nay có món gì thế?', 'Thịt kho với canh rau ngót.', 'Đổi cho tớ miếng thịt nạc, tớ cho cậu quả chuối.'],
  ],
  thu_vien: [
    ['Nói nhỏ thôi, thư viện đấy.', 'Tớ có nói gì đâu.', 'Bụng cậu kêu to quá.'],
    ['Quyển này có ai kẹp bông hoa khô ở giữa này.', 'Đẹp thế. Để nguyên đấy cho người mượn sau.', 'Ừ, ghi thêm tờ giấy "chào bạn" nhé.'],
    ['Cậu tìm sách gì thế?', 'Sách giải bài tập.', 'Thư viện làm gì có.', 'Thế đành phải tự giải vậy.'],
    ['Mượn được mấy quyển một lần nhỉ?', 'Hai quyển, một tuần.', 'Tuần trước tớ đọc xong có mỗi cái bìa.'],
  ],
  nha_xe: [
    ['Xe tớ ở đâu ấy nhỉ, toàn xe giống nhau.', 'Buộc cái nơ vào tay lái như tớ này.', 'Giờ cả dãy xe đều buộc nơ rồi còn gì.'],
    ['Lốp xe cậu hơi non đấy.', 'Thảo nào sáng nay đạp nặng thế.', 'Bác bảo vệ có cái bơm, ra mượn đi.'],
    ['Dựng xe cho thẳng hàng, bác lại nhắc bây giờ.', 'Rồi rồi. Ơ, chìa khóa đâu rồi?', 'Đang cắm trên ổ kìa.'],
  ],
  y_te: [['Đỡ đau đầu chưa?', 'Đỡ rồi, cô cho uống nước gừng.', 'Bài tớ chép hộ rồi, lát lên lớp cứ từ từ.'], ['Cậu ngã ở đâu thế?', 'Ở cầu thang, tại chạy nhanh quá.', 'Tớ đã bảo đi từ từ rồi mà. Đưa tay đây tớ dìu.']],
  ky_tuc: [['Tối nay phòng mình ai lấy nước?', 'Hôm qua tớ, hôm kia cũng tớ.', 'Thế nay cậu làm nốt cho quen.', 'Khôn thế!'], ['Nhớ nhà không?', 'Tối mới nhớ. Ban ngày đông vui nên quên mất.', 'Cuối tuần về nhà tớ ăn cơm đi, mẹ tớ quý cậu lắm.']],
  phong_doan: [['Băng rôn lần này viết chữ gì nhỉ?', 'Ngắn thôi, chữ dài lại dán lệch như lần trước.', 'Lần trước tại cậu đứng ghế bên trái cao hơn mà!'], ['Còn thiếu mấy bạn đăng ký hội trại?', 'Năm bạn. Rủ được ai thì rủ nhé.', 'Để tớ hỏi mấy đứa hay đá cầu xem.']],
  phong_may: [['Máy số tám lại đơ rồi.', 'Tắt đi bật lại xem.', 'Lên rồi này! Cậu giỏi thật.', 'Tớ biết mỗi cách đó thôi.'], ['Cậu gõ mười ngón được chưa?', 'Được hai ngón, mà nhanh.', 'Hai ngón mà gõ hết trang thì cũng nể.']],
  nghe_thuat: [['Pha màu xanh lá thế nào nhỉ?', 'Vàng với xanh dương.', 'Sao của tớ ra màu bùn?', 'Tại cậu chưa rửa bút.'], ['Đàn này chùng dây rồi.', 'Lên dây khéo thôi, đứt là mất toi buổi tập.', 'Cậu hát thử một câu lấy tông đi.', 'Đừng, đàn đứt thật đấy.']],
  nha_the_chat: [['Sân trong nhà mát thật.', 'Ừ, mà bóng nảy nghe to gấp đôi.', 'Tớ ném trượt nghe cũng to gấp đôi.'], ['Cho tớ vào đội với.', 'Đang thiếu người bắt bóng đấy.', 'Thôi, tớ nhận làm trọng tài cho lành.']],
};

export const TIME_CHATS: Readonly<Record<ChatTime, Chats>> = {
  sang_som: [
    ['Ăn sáng chưa {b}?', 'Rồi, ăn xôi. Cậu thì sao?', 'Tớ ăn được nửa cái bánh thì xe tới.', 'Nửa kia đâu?', 'Trong cặp, hình như bẹp rồi.'],
    ['Hôm nay cậu đến sớm thế?', 'Đồng hồ nhà tớ chạy nhanh hai mươi phút.', 'Thế mai cứ để thế đi, đừng chỉnh.'],
    ['Truy bài hỏi tớ trước nhé, tớ vừa học xong, sợ rơi mất.', 'Rồi, câu một.', 'Khoan, đừng hỏi câu một!'],
  ],
  ra_choi: [
    ['Hai mươi phút mà làm được bao nhiêu việc nhỉ?', 'Đi vệ sinh, mua nước, là hết.', 'Hôm qua tớ còn ngủ được một giấc.', 'Ngủ ngay trên vai tớ, tớ có dám nhúc nhích đâu.'],
    ['Đi rửa tay với tớ không?', 'Đi, tay tớ toàn mực.', 'Bút lại chảy à?', 'Cái bút này nó khóc hơi nhiều.'],
  ],
  nghi_trua: [
    ['Trưa nay cậu ngủ trên bàn hay trải chiếu?', 'Trên bàn, gối đầu lên quyển từ điển.', 'Có thuộc thêm từ nào không?', 'Thuộc mỗi vết hằn trên má.'],
    ['Hộp cơm cậu có gì đấy?', 'Trứng rán với dưa. Mẹ xếp thành mặt cười này.', 'Dễ thương thế, tớ không nỡ xin miếng nào.', 'Cầm lấy, tớ cho cái miệng.'],
  ],
  cuoi_chieu: [
    ['Còn tí nữa là được về rồi.', 'Về nhà cậu làm gì đầu tiên?', 'Cởi giày.', 'Tớ thì mở tủ lạnh.'],
    ['Chiều nay mẹ tớ đón muộn, ở lại chơi với tớ một lúc nhé?', 'Được, tớ gọi về nhà báo đã.', 'Cảm ơn cậu. Đứng một mình ở cổng buồn lắm.'],
  ],
  buoi_toi: [
    ['Học tối thế này về có sợ không?', 'Về chung thì không.', 'Thế đợi nhau ở cổng nhé.'],
    ['Trường buổi tối nhìn lạ ghê.', 'Ừ, nghe rõ cả tiếng dế.', 'Hay là tiếng bụng cậu?'],
  ],
  thu_hai: [
    ['Sao Chủ nhật trôi nhanh thế nhỉ?', 'Tớ mới ngủ dậy cái đã thấy thứ Hai.', 'Thôi, còn năm ngày nữa lại nghỉ.'],
    ['Nãy ngồi dưới sân, ghế tớ cứ bập bênh.', 'Chân ghế gãy một tí rồi, đổi cái khác đi.', 'Cái đó tớ khắc tên rồi, bỏ thì tiếc.'],
    ['Phù hiệu cậu đâu?', 'Đây... ơ, ở áo kia mất rồi.', 'Đứng nấp sau tớ, đội Xung kích đang đi tới.'],
  ],
  thu_sau: [
    ['Mai được ngủ nướng rồi!', 'Tớ hẹn giờ chín giờ, để dậy ngủ tiếp.', 'Dậy để ngủ tiếp á?', 'Cho nó sướng.'],
    ['Cuối tuần cậu có đi đâu không?', 'Về quê, giúp ông gặt lúa.', 'Mang cho tớ nắm rơm nhé, tớ làm bài mỹ thuật.'],
  ],
  thu_bay: [['Thứ Bảy mà vẫn ngồi đây, nể bọn mình thật.', 'Học xong sớm thì đi ăn kem.', 'Biết ngay là cậu có lý do.']],
  dau_nam: [
    ['Cậu nhớ hết tên cả lớp chưa?', 'Nhớ gần hết, còn bạn ngồi cạnh cửa sổ.', 'Đấy là tớ mà!', 'Ơ... tớ đùa đấy.'],
    ['Sách mới thơm thật.', 'Bọc chưa? Tớ bọc bằng lịch cũ.', 'Đẹp thế, bọc hộ tớ một quyển đi.'],
  ],
  sau_tet: [
    ['Tết được bao nhiêu lì xì?', 'Được kha khá, mẹ giữ hộ hết rồi.', 'Mẹ tớ cũng giữ hộ từ năm lớp một tới giờ.'],
    ['Ăn Tết xong tớ mặc quần chật cả bụng.', 'Tại bánh chưng rán đấy.', 'Nhà còn hai cái, mai mang cho cậu chật cùng.'],
  ],
  cuoi_nam: [
    ['Phượng nở rồi kìa, nhanh thật.', 'Ừ, nghe tiếng ve là thấy nao nao.', 'Hè này đừng quên nhau đấy.', 'Nhà cách có hai con phố, quên kiểu gì.'],
    ['Viết lưu bút cho tớ đi.', 'Viết mấy dòng?', 'Mấy trang cũng được, tớ chừa sẵn rồi.'],
  ],
  lop_10: [
    ['Cậu tìm được phòng thực hành chưa?', 'Hôm qua tớ đi nhầm sang phòng giáo viên.', 'Rồi sao?', 'Tớ chào mọi người, xong đi giật lùi ra.'],
    ['Lớp mình có mấy bạn cùng trường cũ với cậu?', 'Mỗi tớ thôi. Hôm đầu ăn trưa một mình.', 'Sao không gọi tớ?', 'Hôm đó tớ đã biết cậu là ai đâu.'],
    ['Cậu nhớ hết tên cả lớp chưa?', 'Còn thiếu hai bạn bàn cuối.', 'Hỏi luôn đi, để cuối năm mới hỏi thì kỳ lắm.'],
    ['Học cấp ba khác cấp hai nhiều quá.', 'Khác nhất là cái cặp nặng gấp đôi.', 'Mà vui hơn. Có cậu ngồi cạnh nữa.'],
    ['Phòng thực hành ở đâu nhỉ, tớ đi lạc hai lần rồi.', 'Cứ đi theo tớ.', 'Cậu biết đường à?', 'Không, nhưng lạc hai người đỡ sợ.'],
  ],
  lop_11: [
    ['Năm nay không phải đàn em, cũng chưa phải đàn anh.', 'Là lớp ở giữa, chuyên đi dọn sân.', 'Đúng thật, việc gì cũng tới tay lớp mười một.'],
    ['Lên lớp mười hai cậu định thi khối nào?', 'Còn cả năm, để tớ thở đã.', 'Hôm qua {gv} cũng hỏi tớ y câu đó.'],
  ],
  lop_12: [
    ['Còn mấy tháng nữa là hết ngồi cạnh nhau rồi.', 'Thì học cùng trường đại học đi.', 'Điểm cậu cao thế, tớ theo sao nổi.', 'Tớ kéo. Tối nay làm đề chung luôn.'],
    ['Cậu chốt nguyện vọng chưa?', 'Chốt rồi, mà đêm nào cũng muốn đổi.', 'Ngủ sớm đi, sáng dậy lại thấy như cũ thôi.'],
    ['Tớ dán tờ giấy đếm ngược lên tủ lạnh rồi.', 'Để có động lực à?', 'Để cả nhà nhìn vào mà nói khẽ.'],
  ],
};

/** `sau`: vừa học xong môn ấy. `truoc`: tiết tới là môn ấy. */
export const SUBJECT_CHATS: Readonly<Record<LessonId, { sau: Chats; truoc: Chats }>> = {
  toan: {
    sau: [['Tiết Toán vừa rồi cậu hiểu không?', 'Hiểu tới dòng thứ tư.', 'Bảng có mười hai dòng mà.', 'Thì hiểu được một phần ba còn gì.'], ['Bài {gv_mon} chữa lúc cuối giờ có cách ngắn hơn đấy.', 'Cách nào?', 'Để ý thấy tam giác cân là xong luôn.', 'Trời, thế mà tớ viết kín cả trang.']],
    truoc: [['Tiết tới Toán đấy, làm bài tập chưa?', 'Làm rồi, thiếu mỗi câu khó.', 'Câu khó là câu nào?', 'Từ câu hai trở đi.'], ['Cho tớ mượn máy tính, máy tớ hết pin.', 'Có một cái thôi. Tính xong thì chuyền qua gầm bàn nhé.', 'Đừng chuyền thế, {gv_mon} lại tưởng mình trao đổi bài.']],
  },
  van: {
    sau: [['Nãy {gv_mon} đọc bài văn mẫu, tớ nghe mà nghẹn.', 'Tớ cũng thế, phải cúi xuống nhặt bút.', 'Bút có rơi đâu.', 'Thì nhặt cho đỡ ngượng.'], ['Sao cậu phân tích được dài thế?', 'Tớ cứ tưởng tượng mình là nhân vật ấy.', 'Tớ tưởng tượng xong thì đói bụng.']],
    truoc: [['Sắp tới Văn rồi, thuộc thơ chưa?', 'Thuộc khổ một với khổ ba.', 'Khổ hai đâu?', 'Để dành cho cậu.'], ['Hôm nay trả bài viết đấy.', 'Tim tớ đập như trống trường này.', 'Bài cậu lần nào chẳng trên bảy.']],
  },
  anh: {
    sau: [['Nãy tớ nói tiếng Anh có ngọng không?', 'Không, nghe tự tin lắm.', 'Thế là đúng hết à?', 'Sai hai chỗ, mà sai rất tự tin.'], ['"Schedule" đọc thế nào ấy nhỉ?', 'Có hai cách, cậu đọc cách nào cũng được.', 'Tớ đọc cách thứ ba mất rồi.']],
    truoc: [['Kiểm tra từ mới đấy, đố tớ vài từ đi.', '"Environment"?', 'Môi trường. Dễ, từ khác.', '"Government"?', 'Ơ... thôi quay lại từ trước đi.'], ['Tiết tới nói theo cặp, cậu làm khách du lịch nhé.', 'Thế cậu làm gì?', 'Người chỉ đường, tớ chỉ thuộc mỗi "turn left".']],
  },
  ly: {
    sau: [['Thí nghiệm con lắc nãy hay nhỉ.', 'Hay, mà tớ đếm nhầm mất hai nhịp.', 'Bảo sao nhóm mình ra số lạ thế.'], ['Hóa ra xe phanh gấp mà người chúi về trước là do quán tính.', 'Hèn gì sáng nào đi xe buýt tớ cũng "học" Vật lý.']],
    truoc: [['Tiết sau Lý, cậu nhớ đổi ra mét chưa?', 'Nhớ. Tớ viết hẳn lên mu bàn tay đây.', 'Rửa tay đi, không {gv_mon} tưởng quay cóp.'], ['Công thức nhiều quá, tớ hát lên cho dễ nhớ.', 'Hát thử xem.', 'Ép bằng em nhân a...', 'Nghe cũng ra bài hát thật.']],
  },
  hoa: {
    sau: [['Ống nghiệm nãy đổi màu đẹp thế.', 'Nhóm tớ đổ quá tay, ra màu nước rửa bát.', 'Thế có được điểm không?', 'Được điểm vì cọ ống nghiệm sạch.'], ['Tay tớ vẫn còn mùi giấm.', 'Rửa xà phòng đi, bazơ gặp axit là hết.', 'Ơ, cậu nhớ bài thật kìa!']],
    truoc: [['Hôm nay có thí nghiệm không nhỉ?', 'Có, {gv_mon} dặn mang khăn lau mà.', 'Chết, tớ mang mỗi cái khăn quàng.'], ['Đọc cho tớ nghe hóa trị đi.', 'Kali, natri hóa trị một...', 'Khoan, đọc chậm thôi, tớ ghi ra giấy.']],
  },
  sinh: {
    sau: [['Soi lá qua kính hiển vi nhìn như viên gạch xếp ấy.', 'Tớ soi mãi thấy một sợi lông mi.', 'Của cậu à?', 'Chắc thế.'], ['Học xong bài di truyền tớ về nhìn tai cả nhà.', 'Rồi sao?', 'Mỗi mình tớ dái tai dính. Tớ hoang mang quá.', 'Là gen lặn thôi, đừng lo!']],
    truoc: [['Tiết sau Sinh, mang mẫu lá chưa?', 'Mang rồi, nhổ cả cây.', 'Chỉ cần lá thôi mà!'], ['Vẽ hình tế bào chưa?', 'Vẽ rồi mà ti thể nhìn giống con sâu.', 'Nó giống con sâu thật mà, yên tâm.']],
  },
  su: {
    sau: [['{gv_mon} kể chuyện cuốn thật, trống đánh mà tớ chưa muốn ra.', 'Đúng lúc hay nhất thì hết giờ.', 'Y như phim nhiều tập.'], ['Nếu sống ở thời đó cậu làm gì?', 'Tớ nấu cơm cho quân.', 'Sao không ra trận?', 'Đánh trận cũng phải ăn chứ.']],
    truoc: [['Hỏi tớ một câu Sử đi.', 'Chiến thắng Điện Biên Phủ ngày nào?', 'Mùng bảy tháng năm, năm 1954.', 'Chuẩn. Lên bảng cứ nói y thế.'], ['Tớ vẽ sơ đồ trận đánh cho dễ nhớ này.', 'Mũi tên này đi đâu đấy?', 'À, tớ vẽ thừa, hướng đó là nhà vệ sinh.']],
  },
  dia: {
    sau: [['Giờ tớ mới biết vì sao miền Trung hay lụt.', 'Sông ngắn, dốc, mưa lại dồn vào mấy tháng.', 'Thương mấy nhà ở đó thật.', 'Quyên góp sách vở thì rủ tớ với nhé.'], ['Cậu muốn tới tỉnh nào nhất?', 'Cà Mau, để đứng ở mũi cuối cùng.', 'Tớ thích Hà Giang, nhìn ruộng bậc thang.']],
    truoc: [['Có mang Atlat không?', 'Có, mà rách mất vùng Tây Nguyên rồi.', 'Thế hôm nay cầu cho đừng học Tây Nguyên.'], ['Biểu đồ về nhà cậu vẽ chưa?', 'Vẽ rồi, tô ba màu luôn.', 'Cho tớ xem để... học tập thôi.']],
  },
  ktpl: {
    sau: [['Học bài thuế xong tớ thấy thương bố mẹ hơn.', 'Tớ thì về hỏi mẹ giá điện, mẹ mừng quá.', 'Mừng gì?', 'Tưởng từ nay tớ biết tắt quạt.'], ['Vụ tranh chấp nãy, tớ vẫn thấy bà chủ nhà đúng.', 'Không có giấy tờ thì đúng cũng khó đòi.', 'Thế từ nay cậu vay tiền nhớ viết giấy nhé.']],
    truoc: [['Tiết sau thuyết trình về chi tiêu đấy.', 'Tớ ghi hết rồi, tháng này tiêu một nửa vào trà sữa.', 'Nói thật thế không ngại à?', 'Nói thật mới được điểm.']],
  },
  tin: {
    sau: [['Chương trình của cậu chạy được chưa?', 'Chạy rồi, mà chạy mãi không dừng.', 'Vòng lặp vô hạn à? {gv_mon} bảo phải có điều kiện thoát mà.', 'Tớ rút phích cắm, cũng là một điều kiện.'], ['Hóa ra lỗi chỉ vì thiếu một dấu ngoặc.', 'Mất bao lâu mới tìm ra?', 'Bốn mươi phút.', 'Còn năm phút cho cả bài. Căng thật.']],
    truoc: [['Tí vào phòng máy nhớ giành máy số ba nhé.', 'Sao lại máy số ba?', 'Phím cách của nó còn nảy.'], ['Cậu nhớ mật khẩu bài hôm trước không?', 'Nhớ, là "quenmatkhau".', 'Khôn thế.']],
  },
  cong_nghe: {
    sau: [['Mạch của nhóm tớ sáng đèn rồi đấy!', 'Nhóm tớ chỉ khói thôi.', 'Khói cũng là có điện mà.'], ['Tối nay về tớ thử thay cái ổ cắm.', 'Nhớ ngắt cầu dao, mà gọi người lớn đứng cạnh.', 'Biết rồi, {gv_mon} dặn ba lần rồi.']],
    truoc: [['Bản vẽ của cậu đâu?', 'Đây, vẽ cái ghế.', 'Sao có ba chân?', 'Chân thứ tư bị che khuất, nét đứt đấy.']],
  },
  the_chat: {
    sau: [['Chạy xong hai vòng mà chân tớ như bún.', 'Ngồi xuống duỗi chân ra, đừng nằm ngay.', 'Cậu nói y hệt {gv_mon}.'], ['Nãy cậu nhảy được bao nhiêu?', 'Bốn mét.', 'Ghê thế!', 'Hai lần cộng lại.']],
    truoc: [['Tiết tới Thể dục, mang giày chưa?', 'Mang rồi, mà mang hai chiếc cùng bên trái.', 'Trời đất ơi!'], ['Hôm nay kiểm tra chạy bền đấy.', 'Tớ ăn hai bát phở lấy sức rồi.', 'Thôi xong, chạy vòng đầu là đau bụng ngay.']],
  },
  quoc_phong: {
    sau: [['Nãy cả lớp quay phải, mỗi cậu quay trái.', 'Tớ thấy mặt mọi người mới biết mình sai.', 'Nhờ thế cả hàng được cười.'], ['Băng bó cho tớ mà cậu quấn cả vào ghế.', 'Để cậu khỏi chạy. Thương binh phải nằm yên chứ.']],
    truoc: [['Áo bỏ trong quần chưa, tí {gv_mon} kiểm tra đấy.', 'Rồi. Tóc tớ có dài quá không?', 'Hơi hơi. Đứng hàng sau đi.']],
  },
  trai_nghiem: {
    sau: [['Cậu viết điều tốt của tớ là gì thế?', '"Hay cho mượn bút."', 'Chỉ thế thôi à?', 'Với cả "không bao giờ đòi lại".'], ['Bài phỏng vấn nghề nghiệp cậu hỏi ai?', 'Bác sửa xe đầu ngõ. Bác kể hay lắm.', 'Mai kể lại tớ nghe với.']],
    truoc: [['Nhóm mình ai mang giấy màu?', 'Tớ. Cậu mang kéo chưa?', 'Tớ mang tinh thần.', 'Biết ngay...']],
  },
  sinh_hoat: {
    sau: [['Giờ sinh hoạt hôm nay nhẹ nhàng nhỉ.', 'Tại tuần này lớp mình được khen.', 'Cố thêm tuần nữa xem {gv} có khao không.'], ['Tổ mình lại đứng cuối rồi.', 'Tại ba lần quên trực nhật.', 'Tuần sau dán giấy nhắc lên cặp nhau đi.']],
    truoc: [['Lát sinh hoạt lớp, cậu có định nói chuyện cái quạt không?', 'Có chứ, nóng thế ai chịu được.', 'Cậu nói đi, tớ vỗ tay ủng hộ.']],
  },
};
/** Chuyện điểm miệng vừa được ghi trong Sổ đầu bài hôm nay. */
export const ORAL_CHATS: Readonly<Record<'cao' | 'kem', Chats>> = {
  cao: [['Nãy lên bảng được {mieng} điểm {mon} đấy!', 'Ghê thế! Học từ bao giờ?', 'Từ lúc {gv_mon} bước vào cửa.'], ['{mieng} điểm miệng môn {mon} luôn, sướng nhé.', 'May trúng câu hôm qua hai đứa mình ôn.', 'Thế thì nửa điểm là của cậu.']],
  kem: [['Nãy lên bảng môn {mon} được có {mieng}, xấu hổ quá.', 'Tớ thấy cậu run nên quên thôi.', 'Tớ quên từ tối qua cơ.', 'Tối nay gọi tớ, tớ hỏi lại cho mà nhớ.'], ['Sổ đầu bài ghi con {mieng} của tớ rồi.', 'Môn {mon} à? Lần sau giơ tay câu dễ là gỡ được.', 'Ừ, tớ sẽ rình câu dễ.']],
};
/** Môn em giỏi nhất: bạn bè hay nhờ chỉ bài. {mon} là môn ấy. */
export const BEST_CHATS: Chats = [
  ['Tớ thích nhất tiết {mon}, ngồi học không thấy lâu.', 'Còn tớ cứ tới {mon} là nhìn đồng hồ.', 'Đưa vở đây, tớ chỉ cho mấy mẹo.', 'Thật nhé? Đừng cười tớ hỏi ngu đấy.'],
  ['{mon} hôm nay có gì khó không {b}, tớ giảng cho.', 'Có, cả bài.', 'Thế bắt đầu từ cái đề bài đã.'],
  ['Hay hai đứa mình học đổi đi: tớ chỉ cậu {mon}, cậu chỉ tớ môn cậu giỏi.', 'Tớ giỏi mỗi... ngủ.', 'Thế thì tớ học cả hai môn.'],
];
