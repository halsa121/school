import type { ScoredSubjectId } from '../types';

/** Chuyện các em hỏi nhau ngay khi vừa nộp bài, theo từng môn. Câu lẻ do {a} nói, câu chẵn do {b} nói. */
export const PAPER_CHATS: Readonly<Record<ScoredSubjectId, readonly (readonly string[])[]>> = {
  van: [
    ['Cậu viết được mấy mặt giấy?', 'Bốn mặt, viết xong tay tớ không duỗi ra được nữa.', 'Tớ có hai mặt rưỡi thôi...', 'Ít mà đúng ý là được rồi, tớ toàn viết lan man.'],
    ['Câu nghị luận cậu lấy ví dụ ai thế?', 'Tớ lấy bà ngoại tớ.', 'Được lấy người nhà à?', 'Đề bảo người truyền cảm hứng chứ có bảo người nổi tiếng đâu.'],
    ['Đoạn thơ trong đề tớ đọc mà nổi da gà.', 'Hay thế cơ à?', 'Không, tại hôm qua tớ bỏ đúng bài đó.'],
  ],
  su: [
    ['Cậu nhớ được mấy ý nghĩa của câu hai?', 'Ba. Còn một ý tớ nhớ nó nằm góc trái trang sách mà không nhớ chữ gì.', 'Trời ơi, tớ cũng nhớ y như thế!'],
    ['Tớ ghi nhầm năm rồi hay sao ấy.', 'Cậu ghi năm nào?', 'Thôi đừng nói, để tớ hy vọng tới lúc trả bài.'],
  ],
  toan: [
    ['Câu cuối cậu ra bao nhiêu?', 'Căn ba trên hai. Cậu thì sao?', 'Tớ ra âm bảy.', 'Ơ... độ dài đoạn thẳng mà âm á?', 'Thôi xong tớ rồi.'],
    ['Bài hình cậu có kẻ thêm đường phụ không?', 'Có, kẻ bốn đường, nhìn như mạng nhện.', 'Thế có ra không?', 'Ra được cái mạng nhện.'],
    ['Tớ làm xong còn thừa mười phút soát lại đấy.', 'Soát có thấy sai không?', 'Thấy, mà sửa xong lại không chắc cái nào đúng hơn.'],
  ],
  dia: [
    ['Biểu đồ cậu vẽ cột hay vẽ tròn?', 'Tròn, đề hỏi cơ cấu mà.', 'Chết tớ rồi, tớ vẽ cột mà tô màu đẹp lắm.', 'Chắc {gv} thương tình cho điểm trình bày.'],
    ['Câu gió mùa cậu làm được không?', 'Được, tớ cứ nghĩ tới hôm phơi áo ba ngày không khô là nhớ ra hết.'],
  ],
  anh: [
    ['Bài nghe cậu nghe kịp không?', 'Kịp mỗi câu chào với câu tạm biệt.', 'Tớ thì nghe rõ tiếng ve ngoài cửa sổ hơn.'],
    ['Câu mười hai là "since" hay "for"?', '"For" chứ, ba năm là khoảng thời gian mà.', 'May quá, tớ sửa đúng phút cuối luôn!'],
  ],
  ly: [
    ['Cậu lấy g bằng mười hay chín phẩy tám?', 'Mười, đề cho mà.', 'Đề cho á? Tớ có thấy đâu!', 'Dòng cuối cùng, chữ nhỏ xíu ấy.'],
    ['Quên đổi ra mét rồi, kết quả của tớ là xe chạy nhanh hơn máy bay.', 'Thế có thấy lạ không?', 'Có, mà nghĩ chắc xe xịn.'],
  ],
  hoa: [
    ['Câu nhận biết cậu dùng quỳ tím à?', 'Ừ, rồi tới bạc nitrat. Cậu thì sao?', 'Tớ ghi ngửi thử.', 'Cậu mà làm thật là {gv} ngất luôn đấy.'],
    ['Phương trình ba cân bằng kiểu gì cũng lệch một oxi.', 'Tớ cân được rồi, đặt hệ số bảy ở đầu ấy.', 'Bảy á? Ai mà nghĩ ra nổi.'],
  ],
  ktpl: [
    ['Câu tình huống cậu xử cho ai đúng?', 'Anh hàng xóm. Có hợp đồng viết tay rõ ràng mà.', 'Tớ bênh bác chủ nhà, tại thấy tội.', 'Luật với tội là hai chuyện khác nhau rồi.'],
    ['Phần thuế cậu tính ra bao nhiêu?', 'Ra số lẻ tới ba chữ số, tớ biết ngay là sai.', 'Tớ cũng lẻ, mà giống cậu. Biết đâu cả hai cùng đúng.'],
  ],
  sinh: [
    ['Bài di truyền cậu ra tỉ lệ mấy?', 'Chín ba ba một, đẹp như trong sách.', 'Tớ ra bảy một... thế là sai rồi nhỉ?', 'Có đề phụ mà, chắc đề cậu khác.'],
    ['Cậu vẽ sơ đồ tế bào có chú thích đủ không?', 'Đủ, mà vẽ xong nhìn giống quả trứng ốp.', 'Thế tớ vẽ giống bánh bao, hai đứa mình mở quán được đấy.'],
  ],
  tin: [
    ['Câu vòng lặp chạy mấy lần cậu?', 'Mười lần, đếm từ không tới chín.', 'Tớ ghi chín. Lần nào cũng thiếu đúng một!'],
    ['Hỏi chương trình in ra gì, tớ ghi "báo lỗi".', 'Tự tin thế?', 'Máy tớ ở nhà gõ gì cũng báo lỗi mà.'],
  ],
  cong_nghe: [
    ['Bản vẽ hình chiếu cậu có vẽ nét đứt không?', 'Có, cạnh khuất phải nét đứt chứ.', 'Hèn gì tớ thấy cái hộp của tớ trong suốt.'],
    ['Câu mạch điện cậu mắc nối tiếp à?', 'Song song. Nối tiếp thì hỏng một bóng là tối cả nhà.', 'À, giống nhà tớ hôm trước. Biết thế tớ nhớ ra rồi.'],
  ],
};
/** Vừa rời phòng thi, môn nào cũng nói được. {mon} là môn vừa thi. */
export const AFTER_PAPER: readonly (readonly string[])[] = [
  ['Làm được bài không {b}?', 'Cũng tạm. Còn cậu?', 'Tớ làm hết, còn đúng hay không thì chưa biết.'],
  ['Khoan, đừng dò đáp án! Tớ còn muốn ăn trưa ngon miệng.', 'Hỏi đúng một câu thôi mà.', 'Một câu cũng không. Đi ăn đã.'],
  ['{mon} năm nay dễ hơn đề cương nhỉ?', 'Dễ á? Tớ với cậu có thi chung một đề không vậy?'],
  ['Giám thị phòng cậu là ai?', 'Người đi suốt chín mươi phút không ngồi xuống lần nào ấy.', 'Phòng tớ thì đứng ngay sau lưng tớ, tớ run không viết nổi.'],
  ['Cậu ngồi phòng nào mà tớ tìm mãi không thấy?', 'Phòng bên kia, toàn bạn lớp khác, chẳng quen ai.', 'Thế lại hay, đỡ nói chuyện.'],
  ['Tớ quên ghi số báo danh thì có sao không?', 'Cái gì cơ? Chạy lên hỏi {gv} ngay đi!', 'À thôi, nhớ ra rồi, tớ ghi rồi.', 'Cậu làm tớ đứng cả tim.'],
];
/** Còn một môn nữa mới xong buổi thi. {sau} là môn sắp thi. */
export const BETWEEN_PAPERS: readonly (readonly string[])[] = [
  ['Còn {sau} nữa, cậu ôn lại chưa?', 'Đang nhẩm đây, đừng nói chuyện với tớ, rơi hết chữ bây giờ.'],
  ['Đưa tớ xem lại tờ tóm tắt {sau} một phút thôi.', 'Đây, mà nhớ cất trước khi vào phòng nhé, kẻo người ta tưởng phao.'],
  ['Ăn miếng bánh đi rồi vào thi {sau} tiếp.', 'Cảm ơn cậu. Bụng đói tớ tính toán sai hết.'],
];
/** Mấy ngày sau khi cả đợt thi đã xong. */
export const AFTER_EXAMS: readonly (readonly string[])[] = [
  ['Có điểm rồi đấy, cậu xem chưa?', 'Xem rồi. Trung bình {diem}, cũng không đến nỗi.', 'Hôm trước ai bảo trượt chắc rồi ấy nhỉ?', 'Thì nói trước cho đỡ buồn chứ.'],
  ['Thi xong mà sáng nay tớ vẫn giật mình dậy lúc năm giờ.', 'Tớ cũng thế, nằm một lúc mới nhớ ra không phải ôn nữa.'],
  ['Môn nào kỳ này làm cậu tiếc nhất?', 'Môn dễ nhất. Khó thì sai không tiếc, dễ mà sai mới tức.', 'Chuẩn luôn.'],
  ['Tờ đề cương mười bốn trang giờ làm gì đây?', 'Để dành kỳ sau.', 'Kỳ sau học bài khác mà?', 'Thế thì gấp máy bay.'],
  ['Mẹ tớ hứa thi xong cho đi ăn lẩu.', 'Phải trên mấy điểm mới được đi?', 'Mẹ bảo cứ cố hết sức là được đi. Tớ nghe mà suýt khóc.'],
];
/** Thầy cô chuyện trò sau buổi coi thi. */
export const PROCTOR_CHATS: readonly (readonly string[])[] = [
  ['Phòng chị coi có ổn không?', 'Ổn, các em làm nghiêm túc lắm. Có một em xin giấy nháp tới ba lần.', 'Chắc tính nhầm rồi làm lại đấy. Phòng tôi cũng có một em như thế.'],
  ['Đề môn này có dài quá không chị?', 'Hơi dài. Hết giờ mà nửa phòng còn cắm cúi viết.', 'Để họp tổ tôi góp ý bớt lại một câu.'],
  ['Chấm xong tập đầu chưa chị?', 'Mới mười bài. Có bài viết đẹp quá, tôi đọc lại hai lần.', 'Để dành cho tôi đọc với nhé.'],
];
