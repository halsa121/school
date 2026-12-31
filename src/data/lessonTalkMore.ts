import type { LessonId } from '../types';

type PerSubject<T> = Readonly<Record<LessonId, readonly T[]>>;

/** Câu mở đầu thêm cho từng môn. */
export const MORE_OPEN: PerSubject<string> = {
  toan: ['Hôm qua có bạn nhắn {thay} lúc mười giờ đêm hỏi bài. {thay} vui, nhưng lần sau hỏi sớm hơn nhé.', 'Ai làm được bài về nhà bằng cách khác thì lên bảng, {thay} thích xem cách khác.', 'Viết nháp thì cứ viết to ra, đừng tiếc giấy.'],
  van: ['Hôm nay mình không ghi vội. Đọc xong cứ ngồi im một phút đã.', 'Mở sách ra đi, bạn nào quên sách thì ngồi chung, đọc bằng một giọng thôi nhé.', 'Có bạn viết "em rất thích bài thơ này" mà không nói vì sao. Hôm nay mình đi tìm cái vì sao ấy.'],
  anh: ['Tiết này ai lỡ nói chuyện riêng bằng tiếng Việt thì đứng lên hát một câu tiếng Anh.', 'Ai xem phim tối qua mà học được câu nào hay thì đọc cho cả lớp nghe.', 'Open your books, please. Chưa thấy ai mở cả, {thay} nói lại nhé: mở sách ra.'],
  ly: ['Đố cả lớp: thả hòn đá với tờ giấy vo tròn, cái nào chạm đất trước?', 'Cái công thức hôm trước, ai giải thích được bằng lời mà không dùng chữ cái nào?', 'Bạn nào bảo Vật lý khô khan thì hôm nay ngồi bàn đầu, {thay} cho xem cái này.'],
  hoa: ['Cất đồ ăn đi. Vào giờ Hóa là không ai được ăn, kể cả kẹo.', 'Hôm trước lớp mình làm vỡ hai ống nghiệm, {thay} ghi sổ rồi đấy nhé.', 'Bảng tuần hoàn treo kia không phải để che vết nứt trên tường đâu, nhìn lên đi các em.'],
  sinh: ['Hít vào một hơi thật sâu cho tỉnh đi, rồi mình vào bài.', 'Ai hôm qua tưới cây thí nghiệm rồi? Không ai à? Thế thì biết vì sao nó héo.', 'Hôm nay có hình hơi ghê một chút, bạn nào sợ thì nhìn chữ thôi.'],
  su: ['Ông bà bạn nào còn hay kể chuyện xưa thì hôm nay đem ra đối chiếu với sách.', 'Đừng hỏi {thay} năm nào vội. Hỏi vì sao trước, năm tự khắc nhớ.', 'Nhìn tấm ảnh này đi. Ai đoán được người trong ảnh đang làm gì?'],
  dia: ['Nhìn ra cửa sổ xem mây hôm nay bay hướng nào. Đấy, bài học ở ngoài đó.', 'Hè vừa rồi bạn nào đi đâu xa thì chỉ lên bản đồ cho cả lớp biết.', 'Ai quên Atlat thì ghép với bạn. Môn này mà thiếu bản đồ thì như đi đường thiếu đèn.'],
  ktpl: ['Tờ hóa đơn này {thay} nhặt được trong ví mình. Cả lớp đọc xem có mấy dòng.', 'Hôm nay chia lớp làm hai phe, một phe bênh, một phe cãi. Cãi có lý mới tính.', 'Sáng nay đọc báo có vụ này, nghe xong các em xử giúp {thay}.'],
  tin: ['Ai lưu bài ngoài màn hình thì dọn vào thư mục giúp {thay}, nhìn rối cả mắt.', 'Hôm nay viết ít thôi, đọc nhiều. Đọc bài người khác cũng là học.', 'Máy bàn cuối hôm nay lại kêu, bạn nào ngồi đó thì vỗ nhẹ thôi, đừng đá.'],
  cong_nghe: ['Đồ trên bàn chưa ai được đụng vào, nghe {thay} nói hết đã.', 'Bạn nào tuần trước sửa được cái ổ khóa ở nhà thì kể cho cả lớp nghe.', 'Đo hai lần, cắt một lần. Câu này ghi lên đầu trang vở.'],
  the_chat: ['Cởi đồng hồ, bỏ chìa khóa ra khỏi túi rồi mới vào hàng.', 'Hôm nay ai chạy chậm nhất cũng được, miễn là không đi bộ.', 'Buộc lại dây giày hết đi. {thay} đợi.'],
  quoc_phong: ['Tập hợp ba hàng ngang! Mười giây thôi nhé, {thay} đếm đây.', 'Hôm nay tập chậm mà đều, không cần nhanh.', 'Mũ đội ngay ngắn lại. Đứng nghiêm là đứng từ gót chân.'],
  trai_nghiem: ['Hôm nay {thay} chỉ ra đề thôi, còn lại các em tự xoay.', 'Đổi chỗ đi, ngồi cạnh bạn nào mà tuần này chưa nói chuyện câu nào ấy.', 'Lấy tờ giấy trắng ra, không cần ghi tên.'],
  sinh_hoat: ['Tuần này lớp mình có ba chuyện, hai vui một buồn. Nghe chuyện nào trước?', 'Thủ quỹ báo cáo trước nhé, còn bao nhiêu tiền thì nói bấy nhiêu.', 'Trước khi nói chuyện lớp, bạn nào có sinh nhật tuần này thì đứng lên cho cả lớp hát.'],
};
/** Lời nói thầm thêm cho từng môn. */
export const MORE_ASIDE: PerSubject<string> = {
  toan: ['Tớ ra đáp án rồi mà không biết vì sao nó đúng.', 'Chỗ này chuyển vế phải đổi dấu, cậu quên kìa.', 'Hình này tớ vẽ ra lại thành cái lều.'],
  van: ['Nghe đoạn này tự nhiên tớ nhớ bà ngoại.', 'Cậu gạch chân hết cả trang thì còn gì là ý chính.', 'Tớ thuộc thơ mà cứ tới câu thứ năm là tịt.'],
  anh: ['Tớ hiểu {gv} nói gì, chỉ không biết trả lời thôi.', 'Chữ này có hai chữ l hay một chữ l?', 'Cậu đọc hay thế, bật phụ đề hộ tớ với.'],
  ly: ['Vẽ hình to ra đi, bé thế ai nhìn được.', 'Công thức này tớ nhớ được chữ đầu, hai chữ sau trôi đâu mất.', 'Hóa ra mấy thứ nhìn hằng ngày đều có lý do cả.'],
  hoa: ['Hôm trước làm thí nghiệm, bàn tớ là bàn duy nhất không đổ gì đấy.', 'Tớ nhớ được tới nguyên tố thứ hai mươi, sau đó là sương mù.', 'Chữ số nhỏ dưới chân kia là 2 hay 3 đấy cậu?'],
  sinh: ['Chữ này lạ quá, đọc vấp cả lưỡi.', 'Cái này lên thi có bắt vẽ không cậu?', 'Tớ vẽ sơ đồ ra rồi, nhìn như bản đồ xe buýt.'],
  su: ['Tớ mà sống hồi ấy chắc chẳng có tên trong sách.', 'Tên người với tên đất nhiều quá, tớ kẻ bảng ra đây này.', 'Giá mà được quay lại đó xem một ngày nhỉ.'],
  dia: ['Tớ cứ nhầm kinh độ với vĩ độ mãi.', 'Chỗ này xa thế, đi xe đạp chắc mất cả năm.', 'Biểu đồ của cậu đẹp thế, của tớ như cái bánh bị ai cắn.'],
  ktpl: ['Theo bài này thì mẹ tớ cầm tiền lì xì hộ tớ là đúng hay sai?', 'Tớ thấy cả hai bên đều có lý, làm sao giờ.', 'Học xong bài này chắc tớ cãi thắng được anh tớ.'],
  tin: ['Chạy được rồi! Tớ chẳng biết vì sao nhưng chạy được rồi!', 'Đừng tắt, tớ chưa lưu!', 'Cậu thụt đầu dòng lệch một ô, nó báo lỗi là phải.'],
  cong_nghe: ['Bản vẽ của tớ nhìn thế nào cũng ra cái hộp.', 'Bài này mà được tháo lắp thật thì thích.', 'Về nhà tớ mà tháo cái này ra chắc bố tớ ngất.'],
  the_chat: ['Tớ thở không ra hơi nữa rồi.', 'Đứng dịch sang kia đi, che hết tớ rồi.', 'Lát nữa đấu chung đội nhé.'],
  quoc_phong: ['Tớ bước chân nào trước ấy nhỉ?', 'Đừng chọc tớ cười, đang đứng nghiêm.', 'Hàng mình thẳng nhất rồi đấy, giữ nguyên nhé.'],
  trai_nghiem: ['Cậu nói trước đi, rồi tớ nói theo.', 'Hóa ra bạn ấy cũng ngại y như mình.', 'Nhóm bên kia vẽ đẹp thế, mình thêm màu vào đi.'],
  sinh_hoat: ['Tổ mình mà nhất tuần này thì tớ khao nước mía.', 'Lớp trưởng ghi gì mà dài thế?', 'Đừng nhìn tớ, hôm đó tớ có trực nhật đàng hoàng.'],
};
/** Trò hỏi, thầy cô đáp; câu nào cũng hợp với mọi bài của môn đó. {thay} là thầy hoặc cô. */
export const SUBJECT_QUESTIONS: PerSubject<readonly [hoi: string, dap: string]> = {
  toan: [
    ['Thưa {thay}, bài kiểu này mình trình bày tắt được không ạ?', 'Nháp thì tắt thoải mái, còn bài nộp thì mỗi dòng phải từ dòng trên mà ra.'],
    ['Thưa {thay}, em bấm máy ra đáp án luôn thì có được tính không ạ?', 'Máy cho em con số, không cho em lý do. Bài tự luận thì phải có lý do.'],
    ['Thưa {thay}, học phần này sau này có dùng vào việc gì không ạ?', 'Có thể em không dùng đúng công thức này. Nhưng cách nghĩ từng bước thì ngày nào em cũng dùng.'],
    ['Thưa {thay}, sao em làm theo mẫu thì được, đổi đề là chịu ạ?', 'Vì em đang nhớ mẫu chứ chưa nhớ ý. Tối về che lời giải đi, làm lại từ trang trắng.'],
  ],
  van: [
    ['Thưa {thay}, em nghĩ khác trong sách thì có bị trừ điểm không ạ?', 'Không. Nghĩ khác mà chỉ ra được chữ nào trong bài khiến em nghĩ thế thì {thay} còn cộng thêm.'],
    ['Thưa {thay}, làm sao viết dài ra được ạ?', 'Đừng hỏi làm sao cho dài, hỏi "vì sao" ba lần liền. Trả lời xong là đủ dài.'],
    ['Thưa {thay}, có bài em đọc xong thấy buồn mà không biết viết gì ạ.', 'Thì bắt đầu đúng từ đó: em buồn ở câu nào? Trích câu ấy ra trước.'],
    ['Thưa {thay}, có cần thuộc lòng dẫn chứng không ạ?', 'Thuộc câu ngắn và đắt thôi. Còn lại hiểu ý, kể bằng lời mình.'],
  ],
  anh: [
    ['Thưa {thay}, làm sao để nhớ từ mới lâu ạ?', 'Đặt một câu về chính em có từ đó. Từ dính vào chuyện của mình thì khó quên lắm.'],
    ['Thưa {thay}, em nói sai ngữ pháp thì người ta có hiểu không ạ?', 'Phần lớn là hiểu. Cứ nói đi đã, sửa sau. Im lặng mới là không ai hiểu.'],
    ['Thưa {thay}, em xem phim tiếng Anh mà nghe không kịp ạ.', 'Đừng cố bắt từng chữ. Bắt chữ nào được nhấn mạnh, ghép lại là ra ý.'],
  ],
  ly: [
    ['Thưa {thay}, sao thí nghiệm hôm trước của nhóm em lệch với sách ạ?', 'Lệch một chút mới là thật. Tìm xem sai số ở đâu ra, đó mới là phần hay nhất.'],
    ['Thưa {thay}, làm sao biết bài nào dùng công thức nào ạ?', 'Vẽ hình, ghi cái đã cho, cái cần tìm. Nhìn hai cột đó thì công thức tự lộ ra.'],
    ['Thưa {thay}, ngoài đời có đúng y như thế không ạ?', 'Ngoài đời có thêm gió, thêm ma sát. Mình bỏ bớt cho dễ thấy cái chính, rồi mới thêm vào dần.'],
  ],
  hoa: [
    ['Thưa {thay}, bài về nhà có phương trình em cân bằng mãi không ra ạ.', 'Để oxi với hydro lại sau cùng. Cân kim loại, phi kim trước, đỡ rối hẳn.'],
    ['Thưa {thay}, nhiều phương trình thế này làm sao nhớ hết ạ?', 'Đừng nhớ từng cái. Nhớ loại chất nào hay phản ứng với loại nào, rồi tự viết ra được.'],
    ['Thưa {thay}, trong phòng thí nghiệm thì chất nào độc ạ?', 'Cứ coi như chất nào cũng độc. Đeo găng, không ngửi trực tiếp, xong thì rửa tay.'],
  ],
  sinh: [
    ['Thưa {thay}, môn này toàn học thuộc phải không ạ?', 'Vẽ sơ đồ ra thì không phải thuộc. Hiểu cái gì sinh ra cái gì là nhớ được cả chuỗi.'],
    ['Thưa {thay}, sao cùng bố mẹ mà em với đứa em út nhà em khác nhau thế ạ?', 'Vì mỗi lần là một lần xáo bài lại. Mỗi người con là một ván bài khác nhau.'],
    ['Thưa {thay}, nhìn qua kính hiển vi có đẹp như hình trong sách không ạ?', 'Không rõ màu như thế đâu, trong sách người ta nhuộm rồi. Nhưng tự mắt mình thấy thì thích hơn nhiều.'],
  ],
  su: [
    ['Thưa {thay}, nếu hồi đó họ làm khác đi thì sao ạ?', 'Không ai biết chắc. Nhưng hỏi như thế là em đã hiểu họ từng có nhiều đường để chọn.'],
    ['Thưa {thay}, sao mỗi sách kể một khác ạ?', 'Vì mỗi người đứng một chỗ mà nhìn. Đọc hai ba nguồn rồi so lại, đó chính là làm sử.'],
    ['Thưa {thay}, làm sao nhớ được nhiều năm thế ạ?', 'Nhớ vài mốc lớn thôi, việc khác thì nhớ nó xảy ra trước hay sau mốc ấy.'],
  ],
  dia: [
    ['Thưa {thay}, số liệu trong sách năm nào cũng đổi thì học làm gì ạ?', 'Con số thì đổi, còn vì sao nó tăng, nó giảm thì ít đổi. Học cái vì sao ấy.'],
    ['Thưa {thay}, quê em không có tên trên bản đồ ạ.', 'Bản đồ nhỏ thì phải lược bớt thôi. Em chỉ con sông gần nhà đi, lần theo đó là ra.'],
    ['Thưa {thay}, có được mang Atlat vào phòng thi không ạ?', 'Quy chế mỗi năm một khác, cứ đọc kỹ thông báo. Còn bây giờ thì tập nhìn cho quen mắt đã.'],
  ],
  ktpl: [
    ['Thưa {thay}, em chưa đủ mười tám tuổi thì luật có áp dụng với em không ạ?', 'Có chứ, có quyền mà cũng có trách nhiệm. Mức nào thì tùy tuổi, mình sẽ học từng phần.'],
    ['Thưa {thay}, không biết luật mà làm sai thì có được bỏ qua không ạ?', 'Không. Vì thế mới có tiết học này đấy em.'],
    ['Thưa {thay}, làm sao biết giá thế nào là đắt ạ?', 'Hỏi thêm hai chỗ nữa rồi so. Người mua chịu khó hỏi thì người bán khó nói quá.'],
  ],
  tin: [
    ['Thưa {thay}, hôm trước em chép y bài mẫu mà vẫn lỗi ạ.', 'Đọc dòng báo lỗi đi, nó chỉ luôn dòng mấy rồi. Chín phần mười là thiếu dấu hoặc lệch đầu dòng.'],
    ['Thưa {thay}, em hỏi máy trả lời hộ rồi chép vào được không ạ?', 'Hỏi thì được, nhưng phải giải thích được từng dòng cho {thay}. Không giải thích được thì coi như chưa làm.'],
    ['Thưa {thay}, gõ mười ngón có cần thiết không ạ?', 'Mỗi ngày tập mười phút, một tháng là quen. Sau này tiết kiệm cho em cả năm trời.'],
  ],
  cong_nghe: [
    ['Thưa {thay}, làm hỏng thì có phải đền không ạ?', 'Làm đúng hướng dẫn mà hỏng thì thôi, đó là học phí. Nghịch mà hỏng thì mình nói chuyện khác.'],
    ['Thưa {thay}, sao không mua cái mới cho nhanh ạ?', 'Mua thì nhanh, còn sửa được thì em hiểu nó. Hiểu rồi thì lần sau mua cũng không bị hớ.'],
    ['Thưa {thay}, em vụng tay lắm, có học được không ạ?', 'Được. Vụng thì làm chậm, đo kỹ. {thay} sợ bạn khéo mà ẩu hơn là bạn vụng mà cẩn thận.'],
  ],
  the_chat: [
    ['Thưa {thay}, em chạy cứ bị xóc hông ạ.', 'Chạy chậm lại, thở ra thật dài. Lần sau đừng ăn no sát giờ học.'],
    ['Thưa {thay}, em yếu môn này thì có qua được không ạ?', '{thay} chấm em so với chính em tháng trước. Tiến bộ là qua.'],
    ['Thưa {thay}, hôm nay có được chơi tự do không ạ?', 'Tập xong phần này nghiêm túc thì mười phút cuối là của các em.'],
  ],
  quoc_phong: [
    ['Báo cáo {thay}, em cứ quay nhầm bên ạ!', 'Tay nào cầm bút là bên phải, bạn nào thuận tay trái thì ngược lại. Nhớ thế rồi quay chậm thôi.'],
    ['Báo cáo {thay}, sao phải đứng đều thế ạ?', 'Đều là để tin nhau. Biết chắc bạn bên cạnh cùng bước với mình thì việc khó cũng làm được.'],
    ['Báo cáo {thay}, mỏi chân quá, cho lớp nghỉ một lát được không ạ?', 'Được. Cả lớp nghe lệnh: nghỉ tại chỗ hai phút, không ai ngồi bệt!'],
  ],
  trai_nghiem: [
    ['Thưa {thay}, em chẳng thấy mình giỏi gì cả.', 'Hỏi ba bạn ngồi quanh em xem họ hay nhờ em việc gì. Câu trả lời ở đó đấy.'],
    ['Thưa {thay}, làm sai thì có bị chấm điểm không ạ?', 'Tiết này {thay} chỉ chấm một thứ: em có thử hay không.'],
    ['Thưa {thay}, nhóm em cãi nhau rồi ạ.', 'Tốt, cãi nhau là vì ai cũng muốn làm. Giờ mỗi người nói một phút, những người khác chỉ nghe.'],
  ],
  sinh_hoat: [
    ['Thưa {thay}, tuần sau lớp mình đổi chỗ được không ạ?', 'Viết giấy cho {thay}, ghi rõ lý do. Lý do "ngồi cạnh bạn thân" thì {thay} biết trước rồi.'],
    ['Thưa {thay}, cuối kỳ lớp mình liên hoan không ạ?', 'Có, nếu cả lớp không ai bị ghi tên từ giờ tới lúc đó. Tính ra khó đấy, cố lên.'],
    ['Thưa {thay}, em muốn xin lỗi cả lớp chuyện hôm trước ạ.', 'Em cứ nói. Cả lớp nghe bạn, và nghe xong thì chuyện ấy khép lại ở đây nhé.'],
  ],
};
/** Câu thầy cô chen vào giữa bài: dừng cho cả lớp kịp ghi, kịp nghĩ. */
export const TEACHER_PAUSE: readonly string[] = [
  'Ghi kịp chưa? Chưa kịp thì giơ tay, {thay} đợi.', 'Dừng bút một chút, nhìn lên bảng đã.', 'Chỗ này quan trọng, lấy bút khác màu ra gạch chân.', 'Tới đây có ai lạc chưa? Lạc thì nói, {thay} quay lại đón.', 'Quay sang giảng lại cho bạn bên cạnh trong một phút xem nào.', 'Bàn cuối nghe rõ không? Không rõ thì {thay} nói to hơn.', 'Khoan chép, nghe đã. Chép mà không nghe thì tối về đọc như đọc thư của người khác.',
];
