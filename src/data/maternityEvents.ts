import type { ChoiceNeed, EventChoice, EventEffect, GameEvent, LifeAct } from '../types';

const act = (what: LifeAct): EventEffect => ({ kind: 'life', act: what });
const mood = (value: number, target: 'all' | 'involved' = 'involved'): EventEffect => ({ kind: 'teacherStat', target, stat: 'haiLong', value });
const pick = (id: string, label: string, outcome: string, effects: EventEffect[], needs?: ChoiceNeed): EventChoice => ({ id, label, outcome, effects, ...(needs ? { needs } : {}) });
const story = (id: string, title: string, description: string, choices: EventChoice[]): GameEvent => ({ id, side: true, title, description, choices, involves: { students: 0, teachers: 1 }, trigger: { months: [], weight: 0, cooldownDays: 0 } });

/** Chuyện nghỉ thai sản và trở lại công tác: tới theo lịch của từng cô, không bốc ngẫu nhiên. */
export const MATERNITY_EVENTS: readonly GameEvent[] = [
  story('ts_bao_truoc', '{gv} sắp nghỉ thai sản', '{gv} đặt lên bàn tờ đơn viết nắn nót: "Em xin nghỉ sinh từ {ngay}, dự kiến {ngay_ve} em quay lại." Cả phòng giáo viên đang bàn xem bé giống ai.', [
    pick('qua', 'Trích {qua} làm quà thăm hỏi thai sản', '{gv} ôm giỏ quà, nói mãi mới thành lời cảm ơn. Trong phòng giáo viên ai cũng cười.', [act('ts_qua')]),
    pick('chuc', 'Chúc cô mẹ tròn con vuông', '{gv} cảm ơn, hẹn bàn giao sổ sách cẩn thận trước ngày nghỉ.', [mood(3)]),
  ]),
  story('ts_ban_giao', '{gv} nghỉ thai sản từ hôm nay', '{gv} để lại một chồng giáo án có dán giấy nhớ từng trang. Tiết dạy của cô cần người lo tới {ngay_ve}. Chỗ của cô trong biên chế vẫn được giữ.', [
    pick('thue', 'Thuê giáo viên hợp đồng ngắn hạn dạy thay', 'Sáng hôm sau, người dạy thay đã đứng trước lớp, tay cầm chồng giáo án có dán giấy nhớ.', [act('ts_thue')]),
    pick('to', 'Nhờ thầy cô cùng tổ dạy tăng tiết', 'Cả tổ chia nhau từng tiết. Bình trà trong phòng giáo viên từ hôm đó pha đặc hơn.', [act('ts_to')], 'cung_to'),
  ]),
  story('ts_xin_them', '{gv} xin nghỉ thêm {thang} tháng', '{gv} gọi điện, bên kia có tiếng em bé khóc: "Bé còn yếu, em xin nghỉ thêm {thang} tháng không lương được không ạ?"', [
    pick('dong_y', 'Đồng ý, để cô yên tâm chăm con', '{gv} im lặng một lúc rồi nói: "Em sẽ không quên đâu ạ."', [act('ts_gia_han')]),
    pick('dung_han', 'Mong cô thu xếp về đúng hạn vì trường thiếu người', '{gv} vâng nhỏ, hứa sẽ nhờ bà ngoại lên trông cháu.', [act('ts_giu_han')]),
  ]),
  story('ts_xin_thoi', '{gv} xin thôi việc để chăm con', '{gv} bế con tới trường, ngồi rất lâu mới nói: "Nhà neo người quá, em đành xin nghỉ hẳn."', [
    pick('giu_thay', 'Chia tay cô, mời người dạy thay vào biên chế', 'Người dạy thay nhận tủ hồ sơ của {gv}, hứa giữ gìn chồng giáo án cũ.', [act('ts_giu_thay')], 'co_nguoi_thay'),
    pick('tuyen_moi', 'Chia tay cô, sẽ tuyển giáo viên cơ hữu mới', '{gv} đi một vòng quanh sân trường rồi mới ra cổng.', [act('ts_tuyen_moi')]),
  ]),
  story('ts_don_ve', '{co_ve} trở lại, còn {gv} thì sao?', 'Hôm nay {co_ve} đi dạy lại, hợp đồng dạy thay của {gv} cũng vừa hết. {gv} đã trả đủ sổ sách và đang đợi ở hành lang.', [
    pick('ket_thuc', 'Kết thúc hợp đồng đúng hạn', 'Học trò tặng {gv} một tấm thiệp ký kín tên.', [act('ts_ket_thuc')]),
    pick('day_them', 'Mời ở lại dạy bổ sung và lớp học thêm tối', '{gv} gật đầu ngay: "Buổi tối tôi rảnh."', [act('ts_day_them')], 'con_suat'),
    pick('hop_dong', 'Mời ký hợp đồng một năm học', '{gv} ký tên, xin giữ nguyên ngăn bàn cũ.', [act('ts_hop_dong')], 'con_suat'),
    pick('co_huu', 'Mời vào biên chế cơ hữu', '{gv} đọc đi đọc lại tờ quyết định rồi gọi ngay về nhà.', [act('ts_co_huu')], 'con_suat'),
  ]),
  story('ts_con_om', '{gv} xin nghỉ phép vì con ốm', 'Đêm qua bé sốt, {gv} thức trắng. Lịch tuần này của cô lại kín, có hôm về tới nhà thì con đã ngủ.', [
    pick('cho_nghi', 'Cho cô nghỉ 3 ngày, cử người dạy thay', '{gv} nhắn tin buổi tối: "Cháu hạ sốt rồi ạ."', [{ kind: 'restTeacher', days: 3 }, mood(8)]),
    pick('khong', 'Đề nghị cô thu xếp vì đang thiếu người', '{gv} vẫn lên lớp, nhưng cả buổi cứ nhìn điện thoại.', [mood(-9), { kind: 'teacherStat', target: 'involved', stat: 'doBen', value: -10 }]),
  ]),
];
