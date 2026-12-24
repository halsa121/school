import type { LessonGrade, LessonId } from '../types';

/**
 * Lời nhận xét Sổ đầu bài, viết đúng giọng thầy cô ghi sổ: ngắn, cụ thể. Mỗi câu được lưu bằng số thứ tự
 * nên trong từng danh sách chỉ được thêm vào cuối, không đổi chỗ, không xóa.
 */
type Notes = readonly string[];
type ByGrade = readonly [a: Notes, b: Notes, c: Notes];

/** Riêng từng môn: tiết Tốt, tiết Khá, tiết Trung bình trở xuống. Thứ tự môn cũng không được đổi. */
export const SUBJECT_NOTES: readonly (readonly [LessonId, ByGrade])[] = [
  ['toan', [['Làm bài tập đủ, trình bày sạch', 'Ba em giải được câu khó trên bảng', 'Nắm chắc công thức, áp dụng nhanh', 'Tự tìm ra cách giải thứ hai', 'Vẽ hình chính xác'], ['Hiểu bài nhưng tính toán còn ẩu', 'Còn quên điều kiện xác định', 'Hình vẽ chưa có ký hiệu', 'Nhiều em bấm máy trước khi nghĩ'], ['Hổng kiến thức lớp dưới, cần ôn lại', 'Chép lời giải của nhau', 'Nhiều em không mang máy tính, thước']]],
  ['van', [['Soạn bài kỹ, thảo luận hay', 'Đọc diễn cảm, cảm thụ tốt', 'Nhiều ý kiến riêng, có lý lẽ', 'Bài viết tại lớp có cảm xúc thật', 'Tranh luận sôi nổi mà vẫn lịch sự'], ['Soạn bài còn sơ sài', 'Hiểu văn bản, diễn đạt còn lủng củng', 'Viết đoạn còn thiếu dẫn chứng', 'Đọc nhỏ, còn ngại nêu cảm nhận'], ['Chưa đọc trước văn bản', 'Dùng sách văn mẫu, phải viết lại', 'Nhiều em ngủ gà ngủ gật khi nghe đọc']]],
  ['anh', [['Nói tiếng Anh mạnh dạn', 'Thuộc từ mới, phát âm rõ', 'Đóng vai hội thoại rất vui', 'Nghe được gần hết bài', 'Viết câu đúng ngữ pháp'], ['Còn ngại nói trước lớp', 'Từ vựng nhớ được một nửa', 'Nghe còn chậm, phải mở lại ba lần', 'Phát âm thiếu âm cuối'], ['Không học từ mới', 'Dùng điện thoại dịch cả bài', 'Nói tiếng Việt suốt giờ luyện nói']]],
  ['ly', [['Làm thí nghiệm gọn, số liệu đẹp', 'Giải thích được hiện tượng thực tế', 'Vẽ đúng các lực tác dụng', 'Đổi đơn vị cẩn thận', 'Đặt câu hỏi hay, cả lớp cùng tranh luận'], ['Thuộc công thức, chưa hiểu bản chất', 'Hay quên đổi đơn vị', 'Đọc số trên đồng hồ đo còn sai', 'Làm thí nghiệm chậm, thiếu giờ kết luận'], ['Nghịch dụng cụ thí nghiệm', 'Không ghi số liệu', 'Áp công thức bừa']]],
  ['hoa', [['Thí nghiệm an toàn, dọn bàn sạch', 'Cân bằng phương trình nhanh', 'Quan sát kỹ, ghi hiện tượng đủ', 'Nhớ tính chất, liên hệ thực tế tốt', 'Làm bài tính lượng chất tốt'], ['Viết phương trình còn quên cân bằng', 'Nhầm hóa trị vài chỗ', 'Còn lúng túng khi tính nồng độ', 'Ghi hiện tượng còn thiếu màu sắc, mùi'], ['Trộn hóa chất khi chưa được phép', 'Chưa thuộc bảng tuần hoàn', 'Làm vỡ hai ống nghiệm vì đùa nghịch']]],
  ['sinh', [['Quan sát mẫu vật rất kỹ', 'Vẽ sơ đồ rõ, chú thích đủ', 'Làm được bài tập di truyền khó', 'Mang đủ mẫu lá, mẫu rễ', 'Hỏi nhiều câu thú vị về cơ thể người'], ['Còn nhầm nguyên phân với giảm phân', 'Thiếu mẫu vật ở hai nhóm', 'Thuộc bài, chưa biết vận dụng', 'Hình vẽ tế bào còn sơ sài'], ['Không mang mẫu vật', 'Cười đùa khi xem tranh cơ thể người', 'Kính hiển vi dùng xong không cất']]],
  ['su', [['Kể lại trận đánh mạch lạc', 'Nắm chắc mốc thời gian', 'Phân tích được nguyên nhân, ý nghĩa', 'Sưu tầm tư liệu phong phú', 'Nghe chăm chú, ghi ý chính tốt'], ['Nhớ chuyện, chưa nhớ năm', 'Còn lẫn thứ tự các sự kiện', 'Trả lời đúng nhưng còn ngắn', 'Ít em xem trước lược đồ'], ['Chưa thuộc bài cũ', 'Học vẹt, hỏi khác đi là không trả lời được', 'Làm bài môn khác trong giờ']]],
  ['dia', [['Dùng Atlat thành thạo', 'Vẽ biểu đồ đúng, đẹp', 'Nhận xét bảng số liệu tốt', 'Liên hệ được với địa phương', 'Thuyết trình về vùng miền rất sinh động'], ['Biểu đồ còn thiếu tên, thiếu chú giải', 'Đọc bản đồ còn chậm', 'Còn lẫn hướng gió mùa', 'Tính tỉ lệ phần trăm chưa đều'], ['Nhiều em không mang Atlat', 'Không làm bài thực hành', 'Chỉ sai vị trí trên bản đồ']]],
  ['ktpl', [['Xử lý tình huống có lý có tình', 'Liên hệ chuyện mua bán rất thật', 'Đóng vai người bán, người mua sinh động', 'Nắm được quyền và nghĩa vụ'], ['Còn trả lời theo cảm tính', 'Nêu được ý, chưa dẫn được quy định', 'Thảo luận nhóm còn lệch vài bạn làm hết'], ['Coi là môn phụ, thiếu chú ý', 'Chưa đọc tình huống ở nhà']]],
  ['tin', [['Chương trình chạy đúng ngay lần đầu', 'Tự tìm và sửa lỗi', 'Giúp nhau thực hành tốt', 'Tắt máy, xếp ghế gọn trước khi về', 'Làm thêm được bài nâng cao'], ['Còn quên lưu bài', 'Gõ được, chưa hiểu từng dòng lệnh', 'Vài máy hỏng, phải ngồi ghép', 'Thụt dòng sai nhiều'], ['Mở trò chơi trong giờ thực hành', 'Chép chương trình của bạn', 'Để đồ ăn cạnh bàn phím']]],
  ['cong_nghe', [['Bản vẽ đúng tỉ lệ, sạch', 'Lắp mạch an toàn, đèn sáng', 'Khéo tay, làm xong sớm', 'Trả đủ dụng cụ, dọn xưởng sạch'], ['Bản vẽ còn thiếu kích thước', 'Lắp đúng nhưng còn chậm', 'Dụng cụ thiếu, hai nhóm dùng chung'], ['Dùng kìm, tua vít để đùa', 'Không mang giấy vẽ, bút chì']]],
  ['the_chat', [['Khởi động nghiêm túc, ra sân nhanh', 'Kỹ thuật tiến bộ rõ', 'Cổ vũ bạn chạy cuối tới đích', 'Mang giày và đồng phục đủ', 'Thi đấu hăng mà vẫn đẹp'], ['Vài em quên giày', 'Khởi động còn qua loa', 'Chạy bền còn đuối', 'Xếp hàng còn chậm'], ['Nhiều em xin ngồi ngoài', 'Mặc sai đồng phục thể dục', 'Đá bóng khi chưa có hiệu lệnh']]],
  ['quoc_phong', [['Đội hình đều, khẩu lệnh rõ', 'Tác phong nhanh nhẹn, nghiêm túc', 'Băng bó đúng thao tác', 'Tập hợp chưa tới một phút'], ['Quay phải, quay trái còn lệch vài em', 'Hô khẩu lệnh còn nhỏ', 'Động tác đúng nhưng chưa dứt khoát'], ['Cười đùa trong hàng', 'Đi dép lê ra thao trường']]],
  ['trai_nghiem', [['Chia sẻ chân thành, biết lắng nghe', 'Sản phẩm nhóm sáng tạo', 'Mọi thành viên đều có việc', 'Trình bày tự tin'], ['Vài nhóm chuẩn bị sát giờ', 'Còn ngại nói về bản thân', 'Ý tưởng hay, trình bày còn rối'], ['Hai nhóm chưa có sản phẩm', 'Đùn việc cho nhóm trưởng']]],
  ['sinh_hoat', [['Tự nhận lỗi, bàn cách sửa rất tốt', 'Lớp trưởng điều hành gọn', 'Cả lớp góp quà cho bạn ốm', 'Lên kế hoạch tuần tới rõ ràng', 'Không khí ấm áp'], ['Các tổ báo cáo còn dài', 'Ít bạn góp ý kiến', 'Còn né việc trực nhật'], ['Ồn, tranh cãi về điểm thi đua', 'Nhiều em mong về sớm, không tập trung']]],
];

/** Riêng từng khối 10, 11, 12; chỉ dùng cho tiết Tốt, Khá và Trung bình trở xuống. */
export const YEAR_NOTES: readonly ByGrade[] = [
  [['Bắt nhịp cách học cấp ba khá nhanh', 'Đã mạnh dạn hơn đầu năm nhiều', 'Bạn bè giúp nhau ghi bài', 'Vở ghi sạch, biết tự gạch ý chính', 'Hỏi lại ngay chỗ chưa hiểu'], ['Còn quen thầy cô đọc cho chép', 'Ghi chậm, hay hỏi "có phải ghi không ạ"', 'Còn rụt rè, phải gọi tên mới nói', 'Chưa quen học hai tiết liền'], ['Còn đùa như hồi cấp hai', 'Chưa biết tự học, chờ nhắc', 'Quên thời khóa biểu, mang nhầm sách']],
  [['Tự học tốt, đọc trước cả bài sau', 'Tranh luận có lý lẽ', 'Biết liên hệ với phần đã học ở lớp 10', 'Nhóm học tập làm việc hiệu quả', 'Giữ được nhịp giữa năm'], ['Bắt đầu chểnh mảng, cần nhắc', 'Khá đều, thiếu người bứt lên', 'Làm bài đủ nhưng đối phó', 'Mải lo hoạt động phong trào'], ['Nghĩ còn lâu mới thi nên lơ là', 'Nợ bài tập cả tuần', 'Rủ nhau ngồi cuối lớp làm việc riêng']],
  [['Làm đề đúng giờ, tập trung cao', 'Ý thức ôn thi rất tốt', 'Tự lập bảng lỗi hay sai', 'Bạn khá kèm bạn yếu ôn thi', 'Hỏi bài tới tận sau trống'], ['Có em mệt vì thức khuya', 'Chỉ chăm môn trong tổ hợp thi', 'Sốt ruột luyện đề, bỏ qua lý thuyết', 'Giữ được nề nếp, còn căng thẳng'], ['Nhiều em mất ngủ, học không vào', 'Bỏ hẳn môn không thi', 'Bàn chuyện nguyện vọng trong giờ']],
];

/** Chuyện hôm đó mới có: câu chỉ được chọn khi hoàn cảnh đúng thật. */
export const EVENT_NOTES = [
  ['du_si_so', 'Đi học đủ, không vắng em nào'], ['du_si_so', 'Sĩ số đủ, nề nếp tốt'], ['vang_nhieu', 'Vắng nhiều, cần chép bài hộ bạn'], ['vang_nhieu', 'Lớp thưa, dạy chậm lại chờ các bạn'],
  ['tiet_dau', 'Vào lớp đúng giờ, truy bài tốt'], ['tiet_dau', 'Đầu giờ còn ngái ngủ, sau tỉnh dần'], ['tiet_cuoi', 'Tiết cuối mà vẫn tập trung'], ['tiet_cuoi', 'Cuối buổi đói và mệt, vẫn cố nghe'],
  ['nong', 'Trời nóng, lớp cố gắng giữ trật tự'], ['nong', 'Nóng quá, cho nghỉ uống nước giữa tiết'], ['ret', 'Trời rét, lớp vẫn đi học đủ sớm'], ['mua', 'Mưa to, phải giảng lớn tiếng, lớp vẫn chú ý'],
  ['sap_thi', 'Ôn tập nghiêm túc trước kỳ thi'], ['sap_thi', 'Hỏi nhiều về cấu trúc đề thi'], ['sap_nghi', 'Sắp nghỉ lễ, lòng đã ở nhà'], ['sap_nghi', 'Trước ngày nghỉ mà vẫn học nghiêm túc'],
  ['thu_hai', 'Đầu tuần khí thế tốt'], ['thu_bay', 'Thứ 7 học nhẹ nhàng, hiệu quả'], ['hoc_thay', 'Học với giáo viên dạy thay, vẫn ngoan'], ['phu_dao', 'Các em yếu đã làm được bài cơ bản'], ['phu_dao', 'Phụ đạo sát từng em, tiến bộ rõ'], ['phu_dao', 'Chữa hết bài sai tuần trước'], ['phu_dao', 'Ít người nên hỏi được nhiều'], ['thu_hai', 'Chào cờ xong vào học ngay, không ồn'], ['thu_bay', 'Cuối tuần vẫn học chăm'], ['ret', 'Đóng cửa sổ cho ấm, học rất yên'], ['mua', 'Áo mưa xếp gọn, sàn lớp khô ráo'], ['hoc_thay', 'Hợp tác tốt với giáo viên dạy thay'],
] as const satisfies readonly (readonly [string, string])[];
export type NoteEvent = (typeof EVENT_NOTES)[number][0];

const TIER = 20, BLOCK = 100, SUBJECT_BASE = 1000, YEAR_BASE = 4000, EVENT_BASE = 5000;
const tierOf = (xl: LessonGrade): 0 | 1 | 2 => (xl === 'A' ? 0 : xl === 'B' ? 1 : 2);
const codes = (base: number, block: number, xl: LessonGrade, notes: ByGrade | undefined): number[] => { const tier = tierOf(xl); return (notes?.[tier] ?? []).map((_, i) => base + block * BLOCK + tier * TIER + i); };
export const subjectCodes = (subject: LessonId, xl: LessonGrade): number[] => { const i = SUBJECT_NOTES.findIndex(([id]) => id === subject); return codes(SUBJECT_BASE, i, xl, SUBJECT_NOTES[i]?.[1]); };
export const yearCodes = (grade: number, xl: LessonGrade): number[] => codes(YEAR_BASE, grade - 10, xl, YEAR_NOTES[grade - 10]);
export const eventCodes = (events: ReadonlySet<NoteEvent>): number[] => EVENT_NOTES.flatMap(([when], i) => (events.has(when) ? [EVENT_BASE + i] : []));
/** Đọc lại câu nhận xét từ số đã lưu; số nhỏ thuộc danh sách chung nên trả về `null`. */
export function readCode(code: number): string | null {
  if (code < SUBJECT_BASE) return null;
  if (code >= EVENT_BASE) return EVENT_NOTES[code - EVENT_BASE]?.[1] ?? '';
  const year = code >= YEAR_BASE, rest = code - (year ? YEAR_BASE : SUBJECT_BASE), block = Math.floor(rest / BLOCK), notes = year ? YEAR_NOTES[block] : SUBJECT_NOTES[block]?.[1];
  return notes?.[Math.floor((rest % BLOCK) / TIER)]?.[rest % TIER] ?? '';
}
