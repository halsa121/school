import { GAME_CONFIG } from '../config/gameConfig';
import type { EventChoice, EventTrigger, GameEvent, StormId } from '../types';

const calm: EventTrigger = { months: [], weight: 0, cooldownDays: 0 };

/** Chuyện riêng của Giai đoạn IV; được gọi đúng lúc, không bốc ngẫu nhiên. */
const FEES = GAME_CONFIG.summit.storm.open.cost;
/** Hai lối xử lý chung của mọi chuyện dư luận: nói thật và sửa tận gốc, hoặc im lặng cho qua. */
const storm = (id: StormId, title: string, description: string, open: { label: string; outcome: string }, hide: { label: string; outcome: string }): GameEvent => ({
  id: `bao_${id}`, title, description, involves: { students: 0, teachers: 0 }, trigger: calm, start: [{ kind: 'post', template: `v5d_${id}` }],
  choices: [
    { id: 'minh_bach', ...open, effects: [{ kind: 'fund', amount: -FEES[id] }, { kind: 'summit', act: 'minh_bach' }] },
    { id: 'che_giau', ...hide, effects: [{ kind: 'summit', act: 'che_giau' }] },
  ],
});
const raise: EventChoice = { id: 'tang_luong', label: 'Tăng 20% lương, thêm phụ cấp thâm niên', outcome: '{gv} gấp lá thư mời lại, bảo chiều nay vẫn dạy đội tuyển như thường.', effects: [{ kind: 'salaryRaise', percent: 20 }, { kind: 'teacherStat', target: 'involved', stat: 'haiLong', value: 16 }, { kind: 'stay' }] };
const trust: EventChoice = { id: 'tin_tuong', label: 'Nói thật lòng, mong {gv} ở lại', outcome: '{gv} xin một buổi tối để nghĩ.', effects: [{ kind: 'summit', act: 'tin_moi_truong' }] };
const farewell: EventChoice = { id: 'de_di', label: 'Chúc mừng và để {gv} đi', outcome: '{gv} hẹn sẽ bàn giao từng cuốn sổ ghi chép.', effects: [{ kind: 'post', template: 'v5t_ra_di' }] };
const honour: EventChoice = { id: 'danh_hieu', label: 'Trao danh hiệu Nhà giáo Ưu tú của Trường', outcome: 'Cả sân trường đứng dậy vỗ tay. {gv} nói ngắn gọn: tôi ở lại.', effects: [{ kind: 'summit', act: 'giu_danh_hieu' }, { kind: 'stay' }] };
const poach = (id: string, choices: EventChoice[]): GameEvent => ({
  id, title: '{doi_thu} muốn mời {gv}', involves: { students: 0, teachers: 1 }, trigger: calm, choices,
  description: '{doi_thu} trả gấp rưỡi, hứa giao cả tổ {to} cho {gv}. Thư mời để trên bàn từ hôm qua, {gv} đem nguyên phong bì tới gặp bạn. Nếu nhận lời, ngày cuối ở đây là {ngay}.',
});

export const SUMMIT_EVENTS: readonly GameEvent[] = [
  {
    id: 'bao_cao_lop_chuyen', title: 'Báo cáo Lớp Chuyên cuối Học kỳ {ky}', involves: { students: 1, teachers: 0 }, trigger: calm,
    description: 'Giáo viên chủ nhiệm các Lớp Chuyên gửi danh sách {so} em đang quá sức. Đầu danh sách là {hs1}, lớp {lop}: {ly_do}. Thầy cô mong nhà trường tính sớm, đừng để các em gồng thêm một học kỳ.',
    choices: [
      { id: 'kem', label: 'Kèm riêng và tư vấn cho cả nhóm', outcome: 'Lịch kèm dán kín cửa Phòng giáo viên. {hs1} ra về với một tờ giấy ghi đúng ba việc cần làm tuần này.', effects: [{ kind: 'summit', act: 'kem_ca_nhom' }, { kind: 'happiness', value: 1.5 }] },
      { id: 'chuyen', label: 'Cho các em tự nguyện chuyển lớp', outcome: 'Phụ huynh ký đơn, không ai trách ai. Hôm sau {hs1} ngồi bàn mới, lần đầu tiên sau nhiều tháng thấy cười trong giờ ra chơi.', effects: [{ kind: 'summit', act: 'chuyen_ca_nhom' }, { kind: 'happiness', value: 1 }] },
      { id: 'tung_em', label: 'Để tôi xem từng em một', outcome: 'Danh sách nằm sẵn trong bảng Trường Chuyên, thẻ Lớp Chuyên.', effects: [] },
    ],
  },
  storm('chay_suat', 'Tin đồn chạy suất vào Lớp Chuyên', 'Một bài viết nói có người trả tiền để con vào Lớp Chuyên của {truong}. Không tên, không chứng cứ, nhưng đã có hơn hai nghìn lượt chia sẻ. Phụ huynh gọi liên tục từ sáng.',
    { label: 'Mở bài thi cho phụ huynh xem, mời Sở vào chấm lại', outcome: 'Ba ngày đối chiếu từng bài, điểm khớp hết. Có phụ huynh ở lại phụ dọn ghế.' }, { label: 'Không trả lời báo chí, gỡ bài trên trang trường', outcome: 'Bài viết lắng xuống sau một tuần. Ảnh chụp màn hình thì vẫn còn đó.' }),
  storm('ep_hoc', 'Khối Chuyên học tới mười giờ đêm', 'Một phụ huynh Lớp Chuyên đăng thời khóa biểu của con: ngày mười tiết, tối thêm hai ca. Bên dưới, cựu học sinh kể tiếp chuyện của mình. Các em trong lớp đọc hết, không em nào nói gì.',
    { label: 'Họp với cả khối, cắt bớt giờ và mời chuyên viên tâm lý', outcome: 'Các em viết ra giấy những giờ muốn bỏ. Hôm sau, đèn khối Chuyên tắt lúc tám giờ.' }, { label: 'Bảo giáo viên nhắc các em đừng đăng bài nữa', outcome: 'Không còn bài nào mới. Lớp im hơn, và không phải kiểu im của giờ học.' }),
  storm('hoc_phi', 'Phụ huynh Liên cấp hỏi về học phí', 'Hơn sáu mươi phụ huynh đứng trước Phòng Giáo vụ với bảng thu tháng này. Có người đã cộng lại từng khoản bán trú, xe đưa đón và đồng phục, chênh gần gấp đôi năm ngoái.',
    { label: 'Công khai từng khoản, đưa học phí về mức vừa', outcome: 'Bảng thu chi dán ngay cửa. Một phụ huynh chỉ ra chỗ cộng nhầm, Kế toán xin lỗi và sửa tại chỗ.' }, { label: 'Hẹn trả lời sau, không nói lý do', outcome: 'Mọi người ra về, nhóm phụ huynh lập thêm một nhóm mới không có giáo viên.' }),
  storm('an_toan', 'Chuyện của các em nhỏ lên báo', 'Báo tỉnh gọi tới hỏi về sự cố bán trú, xe đưa đón vừa rồi. Phụ huynh các lớp nhỏ đang đợi một câu trả lời. Người phụ trách bếp và đội xe đã ngồi sẵn trong phòng.',
    { label: 'Xin lỗi công khai, kiểm mẫu mọi bữa, xe nào cũng có người trông', outcome: 'Bạn đứng ở cổng ba buổi sáng liền để nhận câu hỏi. Tới ngày thứ tư, phụ huynh bắt đầu chào trước.' }, { label: 'Nói là chuyện nhỏ, đã xử lý nội bộ', outcome: 'Bài báo chỉ còn ba dòng. Có một phụ huynh giữ lại tờ giấy khám bệnh.' }),
  poach('san_chat_xam', [honour, raise, trust, farewell]),
  poach('san_chat_xam_2', [raise, trust, farewell]),
  {
    id: 'chuan_bi_dai_le', title: 'Đại lễ {nam} năm thành lập trường', involves: { students: 0, teachers: 0 }, trigger: calm,
    description: 'Ngày 05/09 tới, {truong} tròn {nam} năm. Ban liên lạc cựu học sinh đã gửi danh sách các khóa, thầy cô về hưu hỏi năm nay có hát lại bài cũ không.',
    choices: [
      { id: 'lon', label: 'Mời đủ các khóa, làm thật lớn', outcome: 'Thư mời gửi đi khắp nơi. Có người đặt vé máy bay ngay trong đêm.', effects: [{ kind: 'fund', amount: -GAME_CONFIG.summit.jubilee.cost.lon }, { kind: 'summit', act: 'dai_le_lon' }] },
      { id: 'nho', label: 'Gặp mặt ấm cúng', outcome: 'Một sân khấu nhỏ, thật nhiều ghế và một nồi chè lớn.', effects: [{ kind: 'fund', amount: -GAME_CONFIG.summit.jubilee.cost.nho }, { kind: 'summit', act: 'dai_le_nho' }] },
    ],
  },
];
