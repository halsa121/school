import type { ScoredSubjectId } from '../types';

export const STAGE_LABEL = ['Chưa bộc lộ', 'Có dấu hiệu nổi trội', 'Đã lộ rõ'] as const;

interface SubjectInsight {
  /** Thầy cô bộ môn gợi ý nhẹ khi mới thấy dấu hiệu. */
  hint: string;
  /** Định hướng khi bậc tiềm năng từ Giỏi trở lên. */
  bright: string;
  /** Định hướng khi bậc tiềm năng Khá trở xuống. */
  modest: string;
}
export const SUBJECT_INSIGHT: Readonly<Record<ScoredSubjectId, SubjectInsight>> = {
  toan: { hint: 'Có khả năng tư duy tốt ở nhóm môn Tự nhiên', bright: 'Tiềm năng môn Toán rất cao, phù hợp chọn Tổ hợp Tự nhiên và bồi dưỡng đội tuyển Học sinh Giỏi.', modest: 'Vững nhất ở môn Toán, giữ đều nhịp là đủ chắc cho Tổ hợp Tự nhiên.' },
  van: { hint: 'Đọc hiểu sâu, viết có giọng riêng', bright: 'Có năng khiếu Ngữ văn, hợp Tổ hợp Xã hội, đội tuyển Học sinh Giỏi và nhóm Tranh biện.', modest: 'Viết ổn hơn hẳn các môn khác, nên cho vào nhóm Tranh biện để tự tin hơn.' },
  anh: { hint: 'Bắt nhịp nhanh với môn Ngoại ngữ', bright: 'Có năng khiếu Ngoại ngữ nổi trội, nên vào nhóm Ngoại ngữ và đội tuyển Tiếng Anh.', modest: 'Học Tiếng Anh vào nhanh nhất, thêm một lớp tối là lên rõ.' },
  ly: { hint: 'Nắm hiện tượng rất nhanh ở nhóm môn Tự nhiên', bright: 'Tiềm năng môn Vật lý rất cao, hợp Tổ hợp Tự nhiên, nhóm Khoa học Kỹ thuật và đội tuyển.', modest: 'Hợp môn Vật lý, cứ cho làm thí nghiệm nhiều là nhớ lâu.' },
  hoa: { hint: 'Nhạy với các môn có thí nghiệm', bright: 'Tiềm năng môn Hóa học rất cao, hợp Tổ hợp Tự nhiên và đội tuyển Học sinh Giỏi.', modest: 'Hợp môn Hóa học, nên theo Tổ hợp Tự nhiên và chăm vào phòng thí nghiệm.' },
  sinh: { hint: 'Quan sát kỹ, nhớ lâu ở nhóm môn Tự nhiên', bright: 'Tiềm năng môn Sinh học rất cao, nên giao việc ở Vườn Sinh học và bồi dưỡng đội tuyển.', modest: 'Hợp môn Sinh học, học ngoài vườn hiệu quả hơn ngồi chép.' },
  su: { hint: 'Kể lại sự kiện mạch lạc, nhớ mốc thời gian tốt', bright: 'Có năng khiếu Lịch sử, hợp Tổ hợp Xã hội và đội tuyển Học sinh Giỏi.', modest: 'Vững nhất ở môn Lịch sử, hợp Tổ hợp Xã hội.' },
  dia: { hint: 'Đọc bản đồ, số liệu nhanh ở nhóm môn Xã hội', bright: 'Có năng khiếu Địa lý, hợp Tổ hợp Xã hội và đội tuyển Học sinh Giỏi.', modest: 'Vững nhất ở môn Địa lý, hợp Tổ hợp Xã hội.' },
  ktpl: { hint: 'Lập luận chặt ở nhóm môn Xã hội', bright: 'Lập luận sắc bén, hợp Tổ hợp Xã hội, nhóm Tranh biện và các ngành luật, kinh tế.', modest: 'Hợp môn Kinh tế và Pháp luật, nên theo Tổ hợp Xã hội.' },
  tin: { hint: 'Làm quen máy tính rất nhanh', bright: 'Tiềm năng môn Tin học rất cao, hợp Tổ hợp Sáng tạo – Ứng dụng và nhóm Khoa học Kỹ thuật.', modest: 'Hợp môn Tin học, nên cho thực hành nhiều ở phòng máy.' },
  cong_nghe: { hint: 'Khéo tay, thích tự lắp ráp', bright: 'Có năng khiếu Công nghệ, hợp Tổ hợp Sáng tạo – Ứng dụng, Xưởng Thực hành và nhóm Khoa học Kỹ thuật.', modest: 'Hợp môn Công nghệ, làm tận tay thì tiến bộ nhanh.' },
};
