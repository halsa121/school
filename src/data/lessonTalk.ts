import type { LessonId } from '../types';
import { MORE_ASIDE, MORE_OPEN } from './lessonTalkMore';

type PerSubject = Readonly<Record<LessonId, readonly string[]>>;
const join = (a: PerSubject, b: PerSubject): PerSubject => Object.fromEntries((Object.keys(a) as LessonId[]).map((id) => [id, [...a[id], ...b[id]]])) as unknown as PerSubject;

/** Câu mở đầu riêng của từng môn, dùng xen với câu mở đầu theo tính nết của thầy cô. */
const FIRST_OPEN: PerSubject = {
  toan: ['Bỏ máy tính sang một bên đã, câu đầu mình nhẩm tay.', 'Cả lớp lấy thước với com-pa ra, hôm nay có vẽ hình.', 'Bài về nhà hôm trước câu mấy khó nhất? {thay} chữa câu đó trước.'],
  van: ['Trước khi học, ai đọc giúp {thay} đoạn đầu cho diễn cảm nào.', 'Gấp sách lại. Kể cho {thay} nghe hôm trước mình học tới đâu, bằng lời của em thôi.', '{thay} chấm bài viết rồi. Có một bài {thay} đọc mà phải đứng dậy đi rót nước.'],
  anh: ['Good morning, class! Ngồi xuống đi nào. Hôm nay ai nói tiếng Anh sai cũng được khen.', 'Kiểm tra từ mới đã nhé, {thay} đọc tiếng Việt, cả lớp nói tiếng Anh.', 'Quay sang bạn bên cạnh, hỏi bạn tối qua làm gì, bằng tiếng Anh. Một phút thôi.'],
  ly: ['Hôm nay {thay} mang theo cái này, đố cả lớp biết để làm gì.', 'Trước khi viết công thức, mình thử nghĩ xem ngoài đời nó xảy ra thế nào đã.', 'Bạn nào hôm trước đổi sai đơn vị thì hôm nay ngồi thẳng lưng lên nhé.'],
  hoa: ['Hôm nay có thí nghiệm, tóc dài buộc lại, không ai được nếm thử gì hết.', 'Ai lên cân bằng cho {thay} phương trình này để khởi động nào.', 'Cả lớp ngửi thấy mùi gì không? Mùi giấm đấy, lát nữa sẽ rõ.'],
  sinh: ['Hôm nay {thay} mang theo mấy cái lá, chuyền tay nhau xem giúp {thay}.', 'Bài này nói về chính cơ thể các em, nên chăm chú vào nhé.', 'Ai có trồng cây ở nhà thì giơ tay {thay} xem.'],
  su: ['Hôm nay {thay} không đọc chép. {thay} kể chuyện, các em ghi ý chính.', 'Nhắm mắt lại, tưởng tượng mình đang sống cách đây mấy trăm năm.', 'Hôm trước mình dừng ở đúng đoạn gay cấn, ai nhớ tới đâu rồi?'],
  dia: ['Mở Atlat ra, trang nào thì nhìn lên bảng.', 'Trước khi học, ai nói được hôm nay gió thổi hướng nào?', 'Lên chỉ giúp {thay} trên bản đồ xem quê em ở đâu.'],
  ktpl: ['Sáng nay ai đi chợ hoặc mua đồ ăn sáng thì giơ tay, {thay} hỏi giá một chút.', 'Bài hôm nay là chuyện tiền nong với luật lệ, học xong dùng được ngay.', '{thay} kể một tình huống có thật, các em nghĩ xem ai đúng ai sai.'],
  tin: ['Bật máy lên đi, máy nào không lên thì ngồi ghép với bạn.', 'Đóng hết trò chơi lại, {thay} ngồi trên này nhìn thấy cả đấy.', 'Nhớ lưu bài trước khi chạy. Hôm trước mất điện là khóc mấy bạn rồi.'],
  cong_nghe: ['Hôm nay mình học cái dùng được ngay ở nhà.', 'Kéo với kìm để {thay} phát, dùng xong đếm đủ mới được về.', 'Bạn nào hay sửa đồ giúp bố thì hôm nay ngồi bàn đầu nhé.'],
  the_chat: ['Tập hợp bốn hàng ngang, giãn cách một sải tay!', 'Ai đau chân, mệt trong người thì báo {thay} trước khi chạy.', 'Uống ngụm nước đi rồi khởi động, nắng thế này không đùa được đâu.'],
  quoc_phong: ['Nghiêm! Nghỉ! Lớp trưởng báo cáo sĩ số.', 'Hàng ngũ xiêu vẹo quá, nhìn gáy bạn đằng trước mà đứng cho thẳng.', 'Vào lớp là tác phong nhanh gọn, áo bỏ trong quần cho {thay}.'],
  trai_nghiem: ['Kê bàn thành vòng tròn đi, hôm nay mình ngồi nói chuyện.', 'Tiết này không có đúng sai, chỉ có thật lòng hay không thôi.', 'Chia nhóm bốn người, nhớ rủ cả bạn nào chưa có nhóm.'],
  sinh_hoat: ['Cả lớp cất sách đi, giờ này mình nói chuyện của lớp mình.', 'Tuần qua thế nào? Ai có chuyện vui thì kể trước, chuyện phê bình để sau.', 'Lớp trưởng với các tổ trưởng chuẩn bị báo cáo nhé.'],
};

export const SUBJECT_OPEN = join(FIRST_OPEN, MORE_OPEN);

/** Câu nói thầm hợp với môn đang học. */
const FIRST_ASIDE: PerSubject = {
  toan: ['Dòng ba sao tự nhiên lại ra số âm thế?', 'Cậu bấm máy ra bao nhiêu? Tớ ra số lẻ, sợ quá.', 'Cho tớ mượn com-pa, của tớ gãy ngòi rồi.'],
  van: ['Tớ viết được đúng một câu mở bài, đọc lại thấy cũng hay.', '{gv} đọc đoạn này hay thật, tớ quên cả chép.', 'Dẫn chứng này cậu nhớ nguyên văn à? Tớ chỉ nhớ ý thôi.'],
  anh: ['Từ này đọc sao ấy nhỉ, đừng để {gv} gọi trúng tớ.', 'Tớ nghe ra mỗi chữ "and".', 'Cậu làm vai A đi, vai A ít thoại hơn.'],
  ly: ['Đơn vị là gì ấy nhỉ, Niu-tơn hay Jun?', 'Vẽ lực kiểu gì mà bốn mũi tên chỉ bốn phía thế này?', 'Cái con lắc kia nhìn lâu buồn ngủ quá.'],
  hoa: ['Phương trình này cân bằng hộ tớ với, lệch mất một oxi.', 'Đừng nghiêng ống nghiệm về phía tớ!', 'Hóa trị của sắt là hai hay ba, sao lúc nào cũng có hai đáp án thế?'],
  sinh: ['Con giun trong hình trông cứ như mì ống ấy.', 'Tớ vẽ tế bào mà ra quả trứng ốp la rồi.', 'Bảo sao tớ giống bố, hóa ra là tại gen.'],
  su: ['Đoạn này mà dựng phim thì hay phải biết.', 'Năm bao nhiêu ấy, nhắc tớ với.', 'Tớ nhớ hết chuyện rồi, chỉ không nhớ năm thôi.'],
  dia: ['Quê cậu ở trang này này, bé bằng cái móng tay.', 'Tớ tô nhầm biển thành đồng bằng rồi.', 'Cho tớ mượn bút chì màu xanh lá, tô rừng.'],
  ktpl: ['Thế cậu nợ tớ mười nghìn thì có tính lãi không?', 'Vụ này chắc chắn anh hàng xóm sai.', 'Cô bán nước ngoài cổng mà nghe bài này chắc giảng hay hơn.'],
  tin: ['Máy tớ báo lỗi dòng tám, mà tớ viết có bảy dòng.', 'Cậu quên dấu hai chấm kìa.', 'Đợi tí, máy tớ đang khởi động... từ đầu giờ.'],
  cong_nghe: ['Quạt nhà tớ hỏng đúng chỗ này, tối về thử luôn.', 'Vẽ hình chiếu cạnh là nhìn từ bên nào ấy nhỉ?', 'Đưa tớ cái tua vít, không phải cái đấy.'],
  the_chat: ['Chạy chậm thôi, đợi tớ với!', 'Hai vòng rồi à? Tớ tưởng mới một.', 'Dây giày tuột rồi, đứng chắn cho tớ buộc với.'],
  quoc_phong: ['Bên phải quay là quay bên này mà!', 'Đứng im, {gv} đang nhìn hàng mình.', 'Băng kiểu này thì tớ giống xác ướp quá.'],
  trai_nghiem: ['Cậu viết điều tốt của tớ hộ tớ đi, tớ ngại.', 'Nhóm mình ai thuyết trình? Đừng nhìn tớ.', 'Sau này tớ làm nghề gì cũng được, miễn không phải dậy sớm.'],
  sinh_hoat: ['Tuần này tổ mình bị trừ mấy điểm ấy nhỉ?', 'Cầu trời đừng nhắc tới cái ghế gãy.', 'Đứa nào kể chuyện hôm qua với {gv} rồi thế?'],
};
export const SUBJECT_ASIDE = join(FIRST_ASIDE, MORE_ASIDE);

/** Lời gọi lên bảng, lên làm mẫu theo môn; môn không ghi ở đây thì dùng câu chung. */
export const SUBJECT_CALL: Readonly<Partial<Record<LessonId, readonly string[]>>> = {
  toan: ['{em} lên bảng làm cho cả lớp xem.', '{em} nhẩm nhanh giúp {thay} nào.'], van: ['{em} nói theo cảm nhận của em thôi.', '{em} đứng lên đọc to rồi trả lời giúp {thay}.'], anh: ['{em}, try it! Nói to lên nhé.', '{em} nói cả câu, đừng nói mỗi một từ.'],
  ly: ['{em} đoán trước đi, lát mình thử lại.', '{em} lên bảng viết lời giải nào.'], hoa: ['{em} lên viết phương trình giúp {thay}.', '{em} nhìn ống nghiệm rồi trả lời xem.'], su: ['{em} kể lại cho cả lớp nghe.', '{em} nhớ không?'], dia: ['{em} lên chỉ bản đồ rồi trả lời nhé.', '{em} nhìn Atlat trả lời {thay} nào.'],
  tin: ['{em} gõ thử lên máy chiếu xem.', '{em} đọc dòng lệnh rồi đoán giúp {thay}.'], the_chat: ['{em} bước lên làm mẫu xem nào.', '{em} vừa làm vừa nói cho các bạn nghe.'], quoc_phong: ['{em} bước lên một bước, trả lời!', '{em} trả lời, nói to, rõ!'],
};
