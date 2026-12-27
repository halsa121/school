import type { EventTrigger, GameEvent } from '../types';

const calm: EventTrigger = { months: [], weight: 0, cooldownDays: 0 };

/** Chuyện riêng của Giai đoạn IV; được gọi đúng lúc, không bốc ngẫu nhiên. */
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
];
