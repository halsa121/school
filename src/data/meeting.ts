import type { ConcernId, FamilyBackgroundId, FaceExpression } from '../types';

export interface MeetingReply {
  id: string;
  /** Lời Hiệu trưởng. */
  text: string;
  /** Phụ huynh đáp lại. */
  answer: string;
  reputation: number;
  /** Tác động lên chính con của phụ huynh này. */
  drive?: number;
  conduct?: number;
  /** Cộng sức học môn yếu nhất. */
  tutor?: number;
  fund?: number;
  /** Nhóm gia cảnh đặc biệt hợp hoặc không hợp với câu trả lời. */
  likes?: readonly FamilyBackgroundId[];
  dislikes?: readonly FamilyBackgroundId[];
}
export interface Concern { id: ConcernId; mood: FaceExpression; texts: readonly string[]; replies: readonly MeetingReply[] }

/** Biến: {con} tên em, {tb} điểm trung bình, {mon} môn yếu nhất, {diem} điểm môn đó, {gioi} môn mạnh nhất, {nghi} số ngày nghỉ, {gvcn}. */
export const CONCERNS: readonly Concern[] = [
  {
    id: 'diem_tut', mood: 'buon',
    texts: ['Trung bình của {con} có {tb}, môn {mon} được {diem}. Tối nào tôi cũng thấy cháu ngồi vào bàn, mà sao điểm cứ vậy hả Hiệu trưởng?', 'Tôi cầm phiếu điểm của {con} mà không biết nói gì. {tb} điểm. Nhà trường tính sao giúp gia đình?'],
    replies: [
      { id: 'kem_rieng', text: 'Trường sẽ xếp người kèm {con} môn {mon} hai buổi mỗi tuần, gia đình chỉ cần cho cháu ngủ đủ.', answer: 'Được vậy thì tốt quá. Tôi sẽ canh cho cháu đi ngủ trước mười một giờ.', reputation: 2, tutor: 0.35, drive: 4, fund: -800_000 },
      { id: 'cung_nhau', text: 'Mời anh chị xem vở của cháu. Cháu chép đủ nhưng hổng phần gốc, mình cùng lấp lại từ bài dễ.', answer: 'À, ra là hổng từ gốc. Để tối nay tôi ngồi xem lại cùng cháu.', reputation: 1.75, tutor: 0.2, drive: 6, likes: ['tri_thuc', 'binh_di'] },
      { id: 'co_gang', text: 'Cháu cần cố gắng hơn nữa, trường đã dạy đủ chương trình rồi.', answer: 'Vâng... tôi hiểu rồi. Tôi về nói cháu.', reputation: -2.25, drive: -5 },
    ],
  },
  {
    id: 'mon_yeu', mood: 'binh_thuong',
    texts: ['Các môn khác của {con} ổn cả, riêng {mon} chỉ {diem}. Cháu bảo cứ tới tiết đó là đầu óc trống trơn.', 'Tôi không hiểu sao {con} giỏi {gioi} vậy mà {mon} lại có {diem} điểm.'],
    replies: [
      { id: 'doi_cach', text: 'Tôi sẽ nhờ giáo viên {mon} dạy cháu bằng ví dụ gần với môn {gioi} mà cháu thích.', answer: 'Hay quá, cháu mê {gioi} lắm. Biết đâu lại thông.', reputation: 2.25, tutor: 0.3, drive: 4 },
      { id: 'du_diem', text: 'Không ai giỏi hết mọi môn. Mình giữ {mon} ở mức đủ, để cháu dồn sức cho môn sở trường.', answer: 'Nghe cũng nhẹ người. Nhà tôi cũng không ép cháu.', reputation: 0.75, drive: 8, likes: ['binh_di', 'tu_lap', 'kinh_doanh'], dislikes: ['tri_thuc'] },
      { id: 'hoc_them', text: 'Cháu nên học thêm {mon} mỗi tối cho tới khi theo kịp.', answer: 'Mỗi tối luôn hả thầy cô? Thôi được, để tôi sắp xếp.', reputation: 0, tutor: 0.35, drive: -5, likes: ['tri_thuc'] },
    ],
  },
  {
    id: 'hoc_tot', mood: 'vui',
    texts: ['Gia đình tôi cảm ơn nhà trường. {con} được {tb}, về nhà còn dạy lại cho em. Trường có định hướng gì thêm cho cháu không?', '{con} đạt {tb}, cả nhà mừng lắm. Tôi chỉ sợ cháu học quá sức thôi.'],
    replies: [
      { id: 'doi_tuyen', text: 'Trường muốn mời cháu vào nhóm ôn Học sinh Giỏi môn {gioi}, một tuần hai buổi.', answer: 'Vinh dự quá. Để tôi hỏi ý cháu, chắc cháu gật ngay.', reputation: 3, tutor: 0, drive: 5, likes: ['tri_thuc'] },
      { id: 'giu_vui', text: 'Cháu đang học bằng niềm vui, mình cứ giữ nhịp này, cuối tuần cho cháu đi chơi.', answer: 'Nghe Hiệu trưởng nói vậy tôi yên tâm hẳn.', reputation: 2.25, drive: 9 },
      { id: 'cao_hon', text: '{tb} là tốt, nhưng cháu có thể hơn thế. Gia đình đốc thúc thêm giúp trường.', answer: 'Vâng... mà tôi thấy cháu cũng gầy đi rồi đấy ạ.', reputation: 0.25, drive: -6, likes: ['tri_thuc'] },
    ],
  },
  {
    id: 'hanh_kiem', mood: 'gian',
    texts: ['Tôi nghe {gvcn} nói {con} hay vi phạm nội quy. Ở nhà cháu ngoan lắm, hay là ở trường có bạn nào rủ rê?', 'Hạnh kiểm của {con} thế này thì gia đình xấu hổ quá. Nhà trường cứ phạt nặng vào giúp tôi!'],
    replies: [
      { id: 'lang_nghe', text: 'Cháu không hư, cháu đang cần người nghe. Tuần này tôi sẽ gọi cháu lên uống nước, nói chuyện.', answer: 'Tôi cũng ít hỏi chuyện cháu thật. Cảm ơn Hiệu trưởng.', reputation: 2.25, conduct: 7, drive: 4 },
      { id: 'cam_ket', text: 'Gia đình và nhà trường cùng ký một bản cam kết ba điều, cháu tự viết ba điều đó.', answer: 'Tự nó viết à? Được, để xem nó hứa gì.', reputation: 2, conduct: 9, likes: ['tri_thuc', 'kinh_doanh'] },
      { id: 'phat_nang', text: 'Trường sẽ phạt đúng nội quy, vi phạm lần nữa là đình chỉ.', answer: 'Vâng, sai thì phải chịu. Chỉ mong cháu đừng chán học.', reputation: -0.5, conduct: 10, drive: -8 },
    ],
  },
  {
    id: 'ap_luc', mood: 'binh_thuong',
    texts: ['{con} được {tb}. Nhà tôi ba đời học giỏi, con số này tôi chưa hài lòng. Trường có lớp nâng cao không?', 'Sao {con} chỉ {tb}? Con đồng nghiệp tôi được 9,2 cơ đấy.'],
    replies: [
      { id: 'binh_tinh', text: 'Cháu tiến bộ đều, chỉ là đang mệt. Anh chị thử một tuần không hỏi điểm xem sao.', answer: 'Một tuần không hỏi điểm... khó đấy. Nhưng tôi sẽ thử.', reputation: 0.75, drive: 11, dislikes: [] },
      { id: 'lo_trinh', text: 'Đây là lộ trình từng môn đến cuối năm. Mỗi tháng trường gửi anh chị một phiếu theo dõi.', answer: 'Rõ ràng, khoa học. Tôi thích cách làm này.', reputation: 2.75, tutor: 0.12, likes: ['tri_thuc'] },
      { id: 'hua_diem', text: 'Trường hứa học kỳ sau cháu sẽ trên 9.', answer: 'Hiệu trưởng nói thì tôi nhớ đấy nhé.', reputation: 0.5, drive: -7 },
    ],
  },
  {
    id: 'hoc_phi', mood: 'buon',
    texts: ['Dạo này việc nhà khó quá, tôi xin đóng học phí trễ được không? {con} nó đòi nghỉ học đi làm phụ gia đình.', 'Tôi chỉ sợ không lo nổi cho {con} học hết cấp ba. Cháu nó ham học lắm.'],
    replies: [
      { id: 'giup_do', text: 'Cháu cứ đi học. Trường hỗ trợ một phần, phần còn lại gia đình đóng khi nào tiện.', answer: 'Tôi... tôi không biết nói gì hơn. Cảm ơn thầy cô nhiều lắm.', reputation: 4, drive: 12, fund: -3_000_000 },
      { id: 'tra_gop', text: 'Mình chia học phí thành từng đợt nhỏ, kế toán sẽ làm lịch cùng gia đình.', answer: 'Vậy là nhà tôi xoay được. Cảm ơn Hiệu trưởng.', reputation: 1.25, drive: 5 },
      { id: 'dung_han', text: 'Trường cũng khó, mong gia đình đóng đúng hạn giúp.', answer: 'Vâng... để tôi về vay thêm.', reputation: -3.5, drive: -10 },
    ],
  },
  {
    id: 'ban_ron', mood: 'binh_thuong',
    texts: ['Vợ chồng tôi buôn bán cả ngày, {con} toàn ăn cơm một mình. Trường giữ cháu ở lại chiều được không, tốn bao nhiêu cũng được.', 'Tôi bận quá, nói thật giờ mới biết {con} học lớp nào. Trường cần tài trợ gì cứ nói, để ý cháu giúp tôi.'],
    replies: [
      { id: 'nhom_chieu', text: 'Buổi chiều có nhóm sinh hoạt, cháu tham gia sẽ vui. Còn bữa tối, mong anh chị về ăn với cháu vài hôm.', answer: 'Bữa tối à... Ừ, tuần này tôi sẽ đóng cửa hàng sớm.', reputation: 2.25, drive: 9 },
      { id: 'nhan_tai_tro', text: 'Trường xin nhận khoản tài trợ cho quỹ lớp, công khai thu chi, còn mọi em đều được để ý như nhau.', answer: 'Sòng phẳng, tôi thích. Mai tôi chuyển.', reputation: 1.25, fund: 5_000_000, likes: ['kinh_doanh'] },
      { id: 'uu_ai', text: 'Anh chị yên tâm, trường sẽ ưu ái cháu hơn các bạn.', answer: 'Thế thì tốt quá! Có qua có lại mà.', reputation: -4, fund: 8_000_000, conduct: -4 },
    ],
  },
  {
    id: 'nghi_nhieu', mood: 'buon',
    texts: ['{con} yếu người, năm nay nghỉ {nghi} buổi rồi. Tôi lo cháu không theo kịp các bạn.'],
    replies: [
      { id: 'chep_bai', text: 'Lớp sẽ cử hai bạn chép bài và gọi điện giảng lại mỗi khi cháu nghỉ.', answer: 'Các cháu tốt bụng quá. {con} nghe chắc khỏe liền.', reputation: 2.25, tutor: 0.2, drive: 7 },
      { id: 'kham_suc_khoe', text: 'Mời gia đình cho cháu khám tổng quát, trường giảm giờ thể dục cho cháu một tháng.', answer: 'Đúng là tôi chần chừ mãi. Mai tôi đưa cháu đi khám.', reputation: 1.75, drive: 3 },
      { id: 'chuyen_can', text: 'Nghỉ nhiều sẽ ảnh hưởng xếp loại, mong gia đình cho cháu đi học đều.', answer: 'Cháu ốm thật chứ có trốn đâu ạ.', reputation: -1, drive: -4 },
    ],
  },
  {
    id: 'xa_nha', mood: 'buon',
    texts: ['Tôi đi xe từ bốn giờ sáng mới kịp giờ họp. {con} ở một mình trên này, gọi về lúc nào cũng nói ổn, mà giọng thì tôi nghe ra hết.', 'Nhà xa quá, hai ba tháng tôi mới gặp {con} một lần. Cháu ăn uống, ngủ nghê ra sao trường có biết không?'],
    replies: [
      { id: 'tham_tro', text: 'Mỗi tháng {gvcn} sẽ ghé chỗ ở của cháu một lần, rồi gọi về kể cho gia đình nghe.', answer: 'Trời ơi, được vậy thì đêm nay tôi ngủ ngon. Cảm ơn nhà trường nhiều lắm.', reputation: 2.75, drive: 8, conduct: 4 },
      { id: 'nhom_dong_huong', text: 'Trường gom các em xa nhà thành một nhóm, cuối tuần nấu ăn chung cho đỡ nhớ.', answer: 'Hay quá, để tôi gửi lên ít cá khô cho tụi nhỏ.', reputation: 2.25, drive: 9, likes: ['binh_di', 'vuot_kho'] },
      { id: 'tu_lo', text: 'Cháu lớn rồi, tập tự lo cho quen. Gia đình đừng gọi nhiều quá.', answer: 'Vâng... mà mười lăm tuổi thì đã lớn gì đâu ạ.', reputation: -1.5, drive: -5 },
    ],
  },
  {
    id: 'tien_bo', mood: 'vui',
    texts: ['Dạo này {con} vui hẳn, về nhà kể chuyện trường suốt bữa cơm. Tôi đến chỉ để cảm ơn thôi.', '{con} mới khoe với tôi là thích đi học. Lần đầu tiên trong đời cháu nói câu đó.'],
    replies: [
      { id: 'cam_on', text: 'Công lớn là của cháu và {gvcn}. Tôi sẽ chuyển lời tới cả phòng giáo viên.', answer: 'Vâng, nhờ Hiệu trưởng chuyển lời giúp tôi.', reputation: 2.5, drive: 5 },
      { id: 'chia_se', text: 'Anh chị kể câu chuyện này cho các phụ huynh khác nghe được không?', answer: 'Được chứ, tôi kể từ đầu ngõ tới cuối chợ luôn!', reputation: 2.5, likes: ['binh_di', 'kinh_doanh'] },
      { id: 'xin_gop_y', text: 'Trường còn thiếu gì, anh chị cứ nói thẳng để chúng tôi sửa.', answer: 'Hiếm khi được hỏi vậy lắm. Tôi thấy trường mình đang đi đúng đường.', reputation: 2.75, likes: ['tri_thuc'] },
    ],
  },
];
export const getConcern = (id: ConcernId): Concern => CONCERNS.find((c) => c.id === id) ?? (CONCERNS[CONCERNS.length - 1] as Concern);
