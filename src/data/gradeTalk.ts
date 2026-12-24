import type { Grade } from '../types';

/** Lời nói riêng của từng khối: lớp 10 còn bỡ ngỡ, lớp 11 đã quen trường, lớp 12 sắp thi và sắp xa nhau. */
type PerGrade<T> = Readonly<Record<Grade, readonly T[]>>;

/** Thầy cô mở đầu tiết học. {thay} là thầy hoặc cô. */
export const GRADE_OPEN: PerGrade<string> = {
  10: ['Lên cấp ba rồi, {thay} không đọc cho chép nữa đâu, tự nghe tự ghi nhé.', 'Bạn nào hồi cấp hai chưa học kỹ phần này thì đừng ngại, giơ tay {thay} nhắc lại.', 'Lớp mình chơi với nhau thân quá nhỉ, {thay} đứng ngoài cửa đã nghe thấy. Thân thì thân, vào học đã.', 'Vở chia làm hai cột cho {thay}, một bên ghi ý chính, một bên ghi câu hỏi.', 'Các em đừng sợ sai. Lớp 10 là năm để sai cho nhiều vào.', 'Từ nay mỗi tuần {thay} gọi ba bạn chưa phát biểu bao giờ. {thay} nhớ mặt hết đấy.'],
  11: ['Lớp 11 rồi, quen trường quen thầy cô rồi, đừng để quen luôn cả thói lười.', 'Phần hôm nay nối với bài lớp 10. Ai còn nhớ thì nhắc giúp cả lớp nào.', '{thay} giao cho các em tự đọc trước, giờ bạn nào giảng lại thay {thay} được một đoạn?', 'Năm nay kiến thức nặng nhất trong ba năm, chịu khó một chút là sang năm nhàn hẳn.', 'Hội diễn, bóng đá, câu lạc bộ, {thay} ủng hộ hết. Nhưng bài tập thì vẫn phải nộp.', 'Lớp mình dạo này im quá. Im vì hiểu hết hay im vì chưa hiểu gì?'],
  12: ['Còn từng này tuần nữa thôi, mình học tới đâu chắc tới đó, không chạy đua với ai cả.', 'Bài này năm nào cũng có trong đề. {thay} không dọa đâu, giở lại đề cũ mà xem.', 'Ai tối qua thức quá mười hai giờ thì giơ tay. {thay} không mắng, {thay} chỉ lo thôi.', 'Hôm nay mình học bài mới nửa tiết, còn nửa tiết chữa đề.', 'Các em ghi ngày thi ở góc bảng làm gì, xóa đi, nhìn chỉ thêm run.', 'Môn này có bạn không chọn thi, nhưng ngồi trong lớp thì vẫn nghe giúp {thay} nhé.'],
};
/** Thầy cô dặn dò trước khi hết tiết. */
export const GRADE_END: PerGrade<string> = {
  10: ['Về nhà đọc lại vở ngay tối nay, để tới cuối tuần là quên sạch đấy.', 'Bài tập làm được tới đâu thì làm, chỗ nào bí thì đánh dấu hỏi thật to cho {thay}.', 'Bạn nào chưa kịp ghi thì mượn vở bạn bên cạnh, đừng chụp ảnh rồi để đó.', 'Tuần sau kiểm tra 15 phút, {thay} báo trước cho khỏi bỡ ngỡ.', 'Có gì chưa hiểu thì giờ ra chơi lên hỏi {thay}, không ai cười đâu.'],
  11: ['Về đọc trước bài sau, giờ tới {thay} chỉ giải đáp thôi.', 'Mỗi bạn tự ra cho {thay} một câu hỏi về bài hôm nay, câu nào hay {thay} đưa vào đề.', 'Nhóm nào chưa xong phần của mình thì tối nay hoàn thành, đừng để một bạn gánh.', 'Ai định thi học sinh giỏi thì ở lại gặp {thay} hai phút.', 'Phần này sang năm gặp lại, giữ vở cẩn thận nhé.'],
  12: ['Tối nay làm một đề thôi, làm xong chữa cho kỹ, rồi đi ngủ.', 'Câu nào sai thì chép vào sổ lỗi, trước ngày thi chỉ cần giở sổ đó ra.', 'Về nhớ ăn tối đàng hoàng, đừng vừa ăn vừa giải đề.', 'Mệt quá thì nghỉ một buổi, {thay} cho phép. Khỏe rồi học tiếp.', 'Bạn nào phân vân chọn trường thì cuối giờ ở lại, {thay} ngồi nói chuyện.'],
};
/** Lời nói thầm trong giờ. */
export const GRADE_ASIDE: PerGrade<string> = {
  10: ['Cái này có phải ghi vào vở không cậu?', 'Hồi cấp hai tớ được chín phẩy môn này cơ mà, sao giờ khó thế?', 'Cậu học trường nào hồi trước ấy nhỉ?', 'Cấp ba mà vẫn phải kẻ lề à cậu?', 'Hết tiết này là tiết gì, ở phòng nào?', '{gv} có hay gọi lên bảng không cậu?', 'Tớ ghi không kịp, cho tớ nhìn với.', 'Ở cấp ba một tiết trôi nhanh thật.'],
  11: ['Phần này năm ngoái học rồi mà tớ quên sạch.', 'Chiều nay tập văn nghệ, cậu nhớ mang loa nhé.', 'Lớp 11 mà bài đã thế này thì sang năm sống sao.', 'Cậu làm bài tập chưa? Tớ làm được đúng câu một.', 'Bên lớp kia học tới bài sau rồi đấy.', 'Tớ tính xin vào câu lạc bộ, cậu đi cùng đi.', '{gv} nói sang năm gặp lại phần này, nghe mà lạnh gáy.', 'Hôm nay ai trực nhật thế, bảng chưa lau kìa.'],
  12: ['Câu này giống hệt đề luyện hôm nọ.', 'Tớ khoanh vào sổ lỗi rồi, sai lần thứ ba.', 'Cậu chốt nguyện vọng một chưa?', 'Ngồi học mà cứ nghĩ sắp hết được ngồi đây.', 'Tối qua cậu ngủ lúc mấy giờ, mắt thâm thế?', 'Mẹ tớ ngày nào cũng hầm óc heo, tớ sắp chịu hết nổi.', 'Môn này tớ không thi, mà nghe vẫn thấy hay.', 'Bao giờ cậu nộp ảnh thẻ, đi chụp cùng tớ nhé.'],
};
/** Câu lẻ do {a} nói, câu chẵn do {b} nói. */
export const GRADE_CHATS: PerGrade<readonly string[]> = {
  10: [
    ['Anh chị lớp 12 trông người lớn thật.', 'Ừ, tớ suýt gọi một anh là thầy.', 'Tớ gọi luôn rồi, anh ấy còn "ừ" cơ.'],
    ['Hồi cấp hai tớ đứng nhất lớp đấy.', 'Ở đây ai chả từng đứng nhất lớp.', 'Ừ... thế mới đau.'],
    ['Cậu vào câu lạc bộ nào chưa?', 'Tớ đang chọn giữa ba cái.', 'Coi chừng ôm hết rồi không kịp làm bài tập.'],
    ['Tớ xin mẹ tự đi xe tới trường rồi.', 'Mẹ cậu có cho không?', 'Cho, với điều kiện tới nơi phải nhắn tin.', 'Thế sáng nay cậu nhắn chưa?', 'Chết, quên!'],
    ['Cấp ba nhiều môn thật, cặp tớ nặng như đeo đá.', 'Soạn theo thời khóa biểu thôi, ai bảo cậu mang hết.', 'Tớ sợ quên nên mang hết cho chắc.'],
    ['Cậu ghi bài kiểu gì mà gọn thế?', 'Tớ chỉ ghi chỗ mình chưa biết thôi.', 'Thế thì vở tớ phải ghi hết cả quyển.'],
    ['Đề kiểm tra cấp ba dài thế nhỉ.', 'Tớ vừa đọc xong đề đã hết mười phút.', 'Lần sau mình tập đọc nhanh thôi.'],
    ['Mẹ tớ hỏi thầy cô có nghiêm không.', 'Cậu bảo sao?', 'Tớ bảo có. Để hôm nào điểm kém còn có cớ.'],
  ],
  11: [
    ['Năm ngoái giờ này mình còn đi lạc trong trường.', 'Giờ thì cậu chỉ đường cho lớp 10 rồi.', 'Mà tớ chỉ nhầm một lần, tội em ấy.'],
    ['Cậu tính sang năm thi khối nào?', 'Chưa biết. Bố bảo một đằng, tớ thích một nẻo.', 'Thế nói với bố chưa?', 'Tối nay. Tối nào tớ cũng bảo là tối nay.'],
    ['Lớp 11 người ta bảo là năm vui nhất đấy.', 'Vui thật, chỉ có bảng điểm là không vui.', 'Kéo lên một chút là vui đủ bộ.'],
    ['Đội tuyển gọi cậu à?', 'Ừ, mà học thêm mấy buổi nữa thì tớ sợ bỏ bê môn khác.', 'Tớ chép bài hộ cho, cậu cứ đi.', 'Thật nhé? Tớ mời cậu trà sữa cả tháng.'],
    ['Em lớp 10 kia vừa gọi tớ là chị kìa.', 'Chị thì chị, lên cấp rồi.', 'Tự nhiên thấy mình phải đi đứng cho đàng hoàng.'],
    ['Lớp mình diễn tiết mục gì?', 'Kịch. Tớ đóng cái cây.', 'Có thoại không?', 'Có, tớ xin được một câu "xào xạc".'],
    ['Bài lớp 11 khó hơn hẳn nhỉ.', 'Tớ phải mở lại vở lớp 10 mới hiểu.', 'Cậu còn giữ à? Tớ cho em họ rồi.', 'Sang nhà tớ, học chung.'],
    ['Cuối tuần này đi sách cũ không?', 'Mua sách hay ngắm mèo của bác bán sách?', 'Cả hai.'],
  ],
  12: [
    ['Nguyện vọng một cậu để trường nào?', 'Trường tớ thích từ hồi lớp 9.', 'Đủ điểm không?', 'Thiếu một chút. Mà một chút thì còn cố được.'],
    ['Tớ vừa nhận ra đây là năm cuối mình đứng ở chỗ này.', 'Đừng nói nữa, tớ còn ba đề Toán chưa làm.', 'Thì đứng thêm một phút rồi làm.'],
    ['Cậu mà đỗ thì đi xa lắm nhỉ.', 'Bốn tiếng xe khách thôi.', 'Cuối tuần về không?', 'Về chứ, tớ còn nợ cậu hai chầu chè.'],
    ['Sổ lỗi của cậu dày thế?', 'Ngày trước tớ xấu hổ, giờ thấy yên tâm.', 'Sao yên tâm?', 'Sai ở đây thì vào phòng thi đỡ sai.'],
    ['Mẹ tớ không giục học nữa, mẹ giục đi ngủ.', 'Mẹ tớ thì cứ mười phút lại mang hoa quả vào.', 'Đổi mẹ cho nhau một tuần không?', 'Thôi, hoa quả ngon lắm.'],
    ['Chụp ảnh kỷ yếu cậu mặc gì?', 'Áo trắng thôi. Sau này nhìn lại vẫn nhận ra mình.', 'Thế tớ cũng áo trắng.'],
    ['Điểm kiểm tra của tớ tụt rồi.', 'Tụt môn nào?', 'Môn tớ tự tin nhất.', 'Thế càng tốt, biết trước còn sửa. Tối gọi tớ, làm lại đề ấy.'],
    ['Ra trường rồi chắc mỗi đứa một nơi.', 'Nhóm chat vẫn còn đấy thôi.', 'Nhóm chat nào chả im dần.', 'Thì tớ nhắn mỗi ngày một câu, cho cậu phiền.'],
  ],
};
