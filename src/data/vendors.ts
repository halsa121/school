import type { Costume } from '../art/outfits';
import type { WornId } from '../art/library/worn';
import type { AnyHair, Fringe } from './looks';
import type { Gender } from '../types';

/** Buổi bán: trước giờ vào học, nghỉ trưa, lúc tan trường, và tối có lớp học thêm. */
export type ShiftId = 'sang' | 'trua' | 'chieu' | 'toi';
/** Món cầm trên tay sau khi mua. */
export type SnackId = 'banh_mi' | 'xien' | 'ly' | 'goi' | 'banh' | 'kem' | 'keo_bong' | 'bong_bay' | 'trai_cay' | 'ngo' | 'bim_bim' | 'tui' | 'ca_vang';
export const FOOD: ReadonlySet<SnackId> = new Set(['banh_mi', 'xien', 'ly', 'goi', 'banh', 'kem', 'keo_bong', 'trai_cay', 'ngo', 'bim_bim']);

export interface VendorDef {
  id: string;
  name: string;
  /** Cách học trò gọi người bán. */
  seller: string;
  /** Hình quầy trong kho đồ họa: mục và mã. */
  art: readonly [section: 'xe_day' | 'hang_rong' | 'quay_via_he', id: string];
  look: { gender: Gender; hair: AnyHair; fringe: Fringe; costume: Costume; worn: readonly WornId[]; skin?: 'sang' | 'vang' | 'ngam'; gray?: true };
  /** Chỗ người bán đứng so với tâm quầy. Đứng sau quầy thì chỉ thấy từ vai trở lên. */
  stand: { dx: number; behind: boolean };
  shifts: readonly ShiftId[];
  /** Hệ số hay gặp theo trời: nóng, lạnh, mưa. Trời mưa mà không ghi thì nghỉ bán. */
  mood?: { hot?: number; cold?: number; wet?: number };
  /** Chỉ hay ra vào ngày lễ. */
  festive?: number;
  /** Mỗi buổi không có hai hàng cùng nhóm. */
  group: 'com_sang' | 'chien_nuong' | 'nuoc_ngot' | 'banh_trang' | 'qua_vat' | 'do_choi' | 'do_dung';
  snack: SnackId;
  /** Tên món và giá, tính bằng nghìn đồng. Món đầu là món hay mua mời cả lớp. */
  menu: readonly (readonly [string, number])[];
  cries: readonly string[];
  orders: readonly string[];
  /** Lời hỏi thăm khi Hiệu trưởng ghé quầy. */
  chats: readonly string[];
}

const BEHIND = (dx: number) => ({ dx, behind: true }), BESIDE = { dx: -47, behind: false };
const nonLa = { gender: 'nu', hair: 'gvn_duoi_thap', fringe: 'ngoi_giua', costume: 'bh_ao_chong_nang', worn: ['non_la'] } as const;
const daoBo = { gender: 'nu', hair: 'gvn_bui_gay', fringe: 'ngoi_giua', costume: 'bh_do_bo', worn: ['tui_bao_tu'], gray: true } as const;
const poloNam = { gender: 'nam', hair: 'gvm_chai_ngang', fringe: 'mai_nam_cheo', costume: 'bh_polo_tap_de', worn: [], skin: 'ngam' } as const;
const tapDeNam = { gender: 'nam', hair: 'gvm_ngan_tia', fringe: 'mai_nam_tia', costume: 'bh_tap_de_den', worn: ['mu_luoi_trai'] } as const;
const banBong = { gender: 'nam', hair: 'gvm_vien_gon', fringe: 'mai_nam_khong', costume: 'bh_ban_bong', worn: ['mu_vanh', 'tui_bao_tu'], skin: 'ngam' } as const;
const chiGai = { gender: 'nu', hair: 'gvn_duoi_vua', fringe: 'mai_bay', costume: 'bh_polo_tap_de', worn: [], skin: 'sang' } as const;

export const VENDORS: readonly VendorDef[] = [
  { id: 'banh_mi', name: 'Bánh mì cô Lụa', seller: 'Cô Lụa', art: ['xe_day', 'banh_mi'], look: nonLa, stand: BESIDE, shifts: ['toi', 'sang', 'trua'], mood: { wet: 1 }, group: 'com_sang', snack: 'banh_mi',
    menu: [['Bánh mì trứng', 15], ['Bánh mì chả lụa', 18], ['Bánh mì đủ thứ', 25]],
    cries: ['Bánh mì nóng giòn đây các con ơi!', 'Ổ nào cũng mới ra lò nha!', 'Ăn sáng đi rồi hãy vào học con ơi!'],
    orders: ['Cô ơi, cho con một ổ trứng, không hành nha cô!', 'Con lấy ổ chả lụa, nhiều dưa leo cô nhé!', 'Cô cho con ổ như mọi hôm ạ!'],
    chats: ['Tụi nhỏ trường mình ngoan lắm, đứa nào mua xong cũng cảm ơn.', 'Có đứa quên tiền, tôi cứ cho ăn trước. Hôm sau nó chạy ra trả liền à.', 'Tôi dậy từ ba giờ sáng để kịp mẻ bánh đầu đó.'] },
  { id: 'xoi', name: 'Xôi chị Thắm', seller: 'Chị Thắm', art: ['hang_rong', 'xe_may_xoi'], look: { ...nonLa, costume: 'bh_do_bo', worn: ['non_la'] }, stand: BEHIND(16), shifts: ['sang'], mood: { cold: 1.6 }, group: 'com_sang', snack: 'goi',
    menu: [['Xôi đậu xanh', 10], ['Xôi gấc', 10], ['Xôi mặn', 20]],
    cries: ['Xôi gấc, xôi đậu, xôi mặn còn nóng đây!', 'Ai ăn xôi không, chị gói lá chuối nè!', 'Ăn xôi chắc bụng, học tới trưa luôn!'],
    orders: ['Chị cho em gói xôi gấc, thêm muối vừng với ạ!', 'Em lấy xôi mặn, nhiều hành phi nha chị!', 'Hôm nay kiểm tra, chị cho em xôi đậu lấy hên!'],
    chats: ['Hôm nào thi là xôi đậu hết trước tiên, tụi nó bảo ăn cho đậu.', 'Bán tới bảy giờ là tôi về, còn chở con đi học nữa.', 'Xôi của tôi nấu nếp mới, để tới trưa vẫn dẻo.'] },
  { id: 'banh_bao', name: 'Bánh bao chú Phát', seller: 'Chú Phát', art: ['xe_day', 'banh_bao'], look: poloNam, stand: BESIDE, shifts: ['toi', 'sang', 'chieu'], mood: { cold: 2.2, wet: 2 }, group: 'com_sang', snack: 'banh',
    menu: [['Bánh bao chay', 8], ['Bánh bao trứng muối', 18], ['Xôi trắng ruốc', 15]],
    cries: ['Bánh bao nóng hổi vừa thổi vừa ăn!', 'Bao chay, bao thịt, bao trứng muối đây!', 'Mở nắp ra là khói nghi ngút nè!'],
    orders: ['Chú ơi, con lấy bánh bao có trứng muối!', 'Cho con hai cái, một cái con mang cho bạn ạ.', 'Chú lấy giúp con cái nóng nhất nha!'],
    chats: ['Trời càng lạnh hàng tôi càng đắt, tụi nó mua cầm cho ấm tay.', 'Trường mình đông lên thấy rõ, tôi hấp thêm được hai xửng.', 'Có em tháng nào cũng dành tiền mua cho bác bảo vệ một cái.'] },
  { id: 'tau_hu', name: 'Tàu hũ bà Sáu', seller: 'Bà Sáu', art: ['hang_rong', 'ganh_tau_hu'], look: { ...daoBo, worn: ['non_la'] }, stand: BEHIND(0), shifts: ['toi', 'sang', 'chieu'], mood: { cold: 1.8 }, group: 'nuoc_ngot', snack: 'ly',
    menu: [['Tàu hũ nước đường gừng', 10], ['Tàu hũ nước cốt dừa', 12]],
    cries: ['Tàu hũ nóng hông con?', 'Tàu hũ nước đường gừng đây!', 'Bà múc cho chén đầy nè!'],
    orders: ['Bà ơi, cho con một chén nhiều gừng ạ!', 'Con lấy nước cốt dừa nha bà!', 'Bà ngồi nghỉ đi, con tự lấy muỗng được rồi.'],
    chats: ['Tôi gánh từ hồi cổng này còn là bãi đất trống lận.', 'Mấy đứa cao nghều vậy chứ vẫn gọi tôi bằng bà ngọt xớt.', 'Có thằng bé ngày nào cũng xách phụ tôi cái thúng qua đường.'] },
  { id: 'nuoc_mia', name: 'Nước mía anh Tí', seller: 'Anh Tí', art: ['xe_day', 'nuoc_mia'], look: tapDeNam, stand: BEHIND(4), shifts: ['toi', 'trua', 'chieu'], mood: { hot: 2.4, cold: 0.1 }, group: 'nuoc_ngot', snack: 'ly',
    menu: [['Nước mía tắc', 10], ['Nước mía sầu riêng', 15]],
    cries: ['Nước mía mát lạnh đây!', 'Mía ép tại chỗ, thơm mùi tắc nè!', 'Nắng vầy làm ly nước mía là hết xảy!'],
    orders: ['Anh ơi, một ly ít đá nha!', 'Cho em hai ly, em bao bạn em!', 'Anh ép thêm trái tắc giùm em với!'],
    chats: ['Bữa nào nắng gắt là em ép không kịp thở luôn.', 'Ly xài rồi em gom hết, không để bay vô sân trường đâu ạ.', 'Hồi trước em cũng học trường này, ngồi bàn cuối ấy.'] },
  { id: 'tra_sua', name: 'Trà sữa chị Ngân', seller: 'Chị Ngân', art: ['xe_day', 'tra_sua'], look: chiGai, stand: BEHIND(14), shifts: ['toi', 'chieu'], mood: { hot: 1.5, cold: 0.5 }, group: 'nuoc_ngot', snack: 'ly',
    menu: [['Trà tắc', 10], ['Trà sữa trân châu', 20], ['Trà đào', 20]],
    cries: ['Trà sữa trân châu mới nấu nè!', 'Trà tắc khổng lồ mười ngàn thôi!', 'Hôm nay có trà đào nha mấy đứa!'],
    orders: ['Chị cho em ly ít đường, nhiều trân châu!', 'Trà tắc nha chị, đừng bỏ ống hút, em có rồi!', 'Hai trà đào, một ly để dành cho nhỏ bạn em.'],
    chats: ['Em nấu trân châu mỗi ngày, bán không hết là đổ.', 'Mấy bé tan học ra ríu rít, nghe vui lắm ạ.', 'Có bé hỏi em ít đường được không, chắc nghe thầy cô dặn.'] },
  { id: 'che', name: 'Chè đá bào cô Út', seller: 'Cô Út', art: ['xe_day', 'che_da_bao'], look: { ...nonLa, costume: 'bh_polo_tap_de' }, stand: BESIDE, shifts: ['toi', 'trua', 'chieu'], mood: { hot: 2.2, cold: 0.1 }, group: 'nuoc_ngot', snack: 'ly',
    menu: [['Chè ba màu', 12], ['Đá bào xi rô', 8], ['Chè khúc bạch', 20]],
    cries: ['Chè ba màu, đá bào xi rô đây!', 'Ăn chè cho mát rồi vô học con!', 'Đá bào mịn như tuyết nè!'],
    orders: ['Cô ơi, một chè ba màu nhiều đậu đỏ ạ!', 'Con lấy đá bào vị dâu nha cô!', 'Cô cho con thêm nước cốt dừa với!'],
    chats: ['Nước đá tôi lấy chỗ quen, nấu sôi để nguội đàng hoàng.', 'Trưa nào cũng có mấy đứa ngồi ăn rồi kể chuyện lớp cho nghe.', 'Mùa thi là tôi nấu thêm đậu xanh cho tụi nó mát người.'] },
  { id: 'ca_vien', name: 'Cá viên chiên chú Bảy', seller: 'Chú Bảy', art: ['xe_day', 'ca_vien'], look: { ...poloNam, costume: 'bh_tap_de_den', worn: ['mu_luoi_trai'] }, stand: BEHIND(-17), shifts: ['chieu'], mood: { cold: 1.4, wet: 0.7 }, group: 'chien_nuong', snack: 'xien',
    menu: [['Xiên cá viên', 10], ['Xiên tôm viên', 12], ['Hồ lô nướng', 15]],
    cries: ['Cá viên chiên nóng giòn đây!', 'Xiên nào cũng chấm tương ớt thả ga!', 'Bò viên, tôm viên, hồ lô đủ hết nè!'],
    orders: ['Chú ơi, hai xiên cá viên, nhiều tương ớt!', 'Con lấy hồ lô, đừng cay quá nha chú!', 'Chú cho con thiếu một xiên, mai con trả!'],
    chats: ['Dầu tôi thay mỗi ngày, thầy cô cứ ra xem.', 'Que xiên tôi có xô riêng, dặn tụi nhỏ đừng quăng bậy.', 'Đứa nào điểm cao khoe tôi là tôi tặng thêm một viên.'] },
  { id: 'banh_trang_nuong', name: 'Bánh tráng nướng dì Hoa', seller: 'Dì Hoa', art: ['xe_day', 'banh_trang_nuong'], look: { ...daoBo, worn: ['tui_bao_tu', 'non_la'] }, stand: BEHIND(16), shifts: ['chieu'], mood: { cold: 1.7 }, group: 'banh_trang', snack: 'goi',
    menu: [['Bánh tráng nướng trứng', 15], ['Bánh tráng phô mai', 22]],
    cries: ['Bánh tráng nướng than đây!', 'Trứng cút, hành lá, tép khô đủ vị nè!', 'Đợi xíu nha, bánh đang phồng!'],
    orders: ['Dì ơi, con lấy cái nhiều phô mai!', 'Cho con một cái cắt làm bốn, tụi con ăn chung.', 'Dì nướng giòn giòn giúp con nha!'],
    chats: ['Tụi nhỏ hay hùn tiền mua một cái rồi chia nhau, thấy thương.', 'Than tôi để gọn vô trong, không sợ mấy đứa đụng trúng.', 'Chiều nào hết bột sớm là biết trường mình đi học đủ.'] },
  { id: 'banh_trang_tron', name: 'Bánh tráng trộn chị My', seller: 'Chị My', art: ['xe_day', 'banh_trang_tron'], look: { ...chiGai, costume: 'bh_tap_de_den' }, stand: BEHIND(18), shifts: ['trua', 'chieu'], group: 'banh_trang', snack: 'goi',
    menu: [['Bánh tráng trộn', 15], ['Bánh tráng cuốn', 18]],
    cries: ['Bánh tráng trộn khô bò, xoài xanh đây!', 'Trộn tại chỗ, thơm rau răm nè!', 'Ai ăn cay, ai không cay nói chị nha!'],
    orders: ['Chị ơi, một bịch không cay, nhiều xoài!', 'Em lấy bịch đầy đủ, thêm đậu phộng ạ!', 'Chị trộn kỹ kỹ giùm em nha!'],
    chats: ['Bí quyết của em là xoài phải chua, khô bò phải mềm.', 'Có nhóm con gái chiều nào cũng ghé, vừa ăn vừa ôn bài.', 'Em bán đúng tới sáu giờ là dọn, quét sạch chỗ này rồi mới về.'] },
  { id: 'banh_ran', name: 'Bánh rán bác Tư', seller: 'Bác Tư', art: ['xe_day', 'banh_ran'], look: { ...poloNam, hair: 'gvm_vien_gon', fringe: 'mai_nam_khong', gray: true }, stand: BEHIND(-17), shifts: ['sang', 'chieu'], mood: { cold: 2, wet: 0.8 }, group: 'chien_nuong', snack: 'banh',
    menu: [['Bánh rán đường', 5], ['Chuối chiên', 7], ['Bánh rán mặn', 8]],
    cries: ['Bánh rán, chuối chiên giòn rụm đây!', 'Năm ngàn một cái, nóng hổi luôn!', 'Mẻ mới vớt ra nè mấy đứa!'],
    orders: ['Bác ơi, cho con hai cái bánh rán đường!', 'Con lấy chuối chiên, miếng nào giòn nhất ạ!', 'Mười ngàn được mấy cái vậy bác?'],
    chats: ['Tôi bán năm ngàn từ mấy năm nay, học trò thì lấy lời nhiều làm gì.', 'Tụi nó đi ngang là khoanh tay chào, trường dạy khéo thiệt.', 'Con gái tôi hồi đó đi học cũng nhờ chảo bánh này.'] },
  { id: 'ngo_xao', name: 'Ngô xào bơ anh Khoa', seller: 'Anh Khoa', art: ['xe_day', 'ngo_xao'], look: { ...tapDeNam, worn: [], skin: 'sang' }, stand: BEHIND(-2), shifts: ['toi', 'chieu'], mood: { cold: 1.6 }, group: 'chien_nuong', snack: 'ngo',
    menu: [['Ngô xào bơ tép', 15], ['Trứng cút chiên', 15]],
    cries: ['Ngô xào bơ thơm lừng đây!', 'Trứng cút chiên trứng cút nướng nè!', 'Hành lá, tép khô, bơ đầy chảo luôn!'],
    orders: ['Anh ơi, một ly ngô nhiều tép nha!', 'Em lấy trứng cút, cho em thêm sốt me!', 'Thơm quá, cho em một phần mang về với!'],
    chats: ['Mùi bơ bay tới tận lớp học là em ngại ghê, mà tụi nhỏ lại khoái.', 'Em đang để dành tiền học tiếp đại học buổi tối ạ.', 'Mỗi ngày em xào chừng năm ký ngô, tan học một tiếng là hết.'] },
  { id: 'kem', name: 'Kem xe đạp chú Ba', seller: 'Chú Ba', art: ['hang_rong', 'xe_dap_kem'], look: banBong, stand: BEHIND(6), shifts: ['trua', 'chieu'], mood: { hot: 2.6, cold: 0.05 }, group: 'nuoc_ngot', snack: 'kem',
    menu: [['Kem ốc quế', 8], ['Kem đậu xanh', 7]],
    cries: ['Leng keng, leng keng, kem đây!', 'Kem đậu xanh, kem dừa, kem dâu!', 'Mua lẹ kẻo chảy hết con ơi!'],
    orders: ['Chú ơi, cho con cây kem dừa!', 'Con lấy ốc quế hai viên nha chú!', 'Trời ơi nóng quá, chú cho con kem liền đi ạ!'],
    chats: ['Nghe tiếng chuông leng keng là tụi nó chạy ra liền.', 'Tôi đạp xe bán kem cũng hai chục năm rồi đó.', 'Mùa lạnh tôi về quê làm ruộng, nắng lên lại ra đây.'] },
  { id: 'keo_bong', name: 'Kẹo bông chú Hiền', seller: 'Chú Hiền', art: ['hang_rong', 'xe_dap_keo_bong'], look: { ...banBong, worn: ['mu_vanh'], skin: 'vang' }, stand: BEHIND(8), shifts: ['trua', 'chieu'], festive: 5, group: 'do_choi', snack: 'keo_bong',
    menu: [['Kẹo bông', 10]],
    cries: ['Kẹo bông gòn đủ màu đây!', 'Nhẹ như mây, ngọt như đường nè!', 'Xem chú quay kẹo không mấy đứa?'],
    orders: ['Chú cho con cây màu hồng nha!', 'Lớn rồi mà vẫn mê kẹo bông, cho em một cây ạ!', 'Chú quay thiệt to giùm con!'],
    chats: ['Học sinh cấp ba rồi mà thấy kẹo bông mắt vẫn sáng rỡ.', 'Ngày lễ là tôi quay mỏi cả tay.', 'Cái máy này tôi tự chế từ mô tơ quạt cũ đó.'] },
  { id: 'bong_bay', name: 'Bóng bay chú Tâm', seller: 'Chú Tâm', art: ['hang_rong', 'xe_dap_bong_bay'], look: banBong, stand: BEHIND(14), shifts: ['trua', 'chieu'], mood: { hot: 0.6 }, festive: 8, group: 'do_choi', snack: 'bong_bay',
    menu: [['Bóng bay', 15]],
    cries: ['Bóng bay đủ màu đây!', 'Mua bóng chụp hình lớp không con?', 'Cầm chắc dây nha, bay mất là tiếc lắm!'],
    orders: ['Chú ơi, con lấy trái màu xanh!', 'Cho con chùm ba trái chụp hình với lớp ạ!', 'Con mua cho em con ở nhà.'],
    chats: ['Lễ khai giảng năm nào tôi cũng có mặt ở cổng này.', 'Bóng tôi bơm bằng khí an toàn, thầy cô yên tâm.', 'Tụi nhỏ mua bóng chụp hình xong còn tặng lại tôi một tấm.'] },
  { id: 'trai_cay', name: 'Trái cây dầm cô Mười', seller: 'Cô Mười', art: ['hang_rong', 'xe_dap_trai_cay'], look: { ...nonLa, worn: ['non_la', 'khau_trang'] }, stand: BEHIND(18), shifts: ['trua', 'chieu'], mood: { hot: 1.6, cold: 0.6 }, group: 'qua_vat', snack: 'trai_cay',
    menu: [['Xoài xanh muối ớt', 12], ['Cóc dầm', 10], ['Trái cây dĩa', 20]],
    cries: ['Xoài xanh, cóc, ổi, mận đây!', 'Muối ớt cô tự giã, ăn là ghiền!', 'Trái cây sáng nay mới hái nè!'],
    orders: ['Cô ơi, cho con bịch xoài nhiều muối ớt!', 'Con lấy cóc dầm, chua chua ngọt ngọt!', 'Một phần ổi với mận nha cô!'],
    chats: ['Vườn nhà trồng, ngày nào hái ngày đó bán.', 'Tôi gọt tới đâu tụi nó đứng nuốt nước miếng tới đó.', 'Ăn trái cây cho khỏe, tôi cứ dặn tụi nó vậy.'] },
  { id: 'bong_ngo', name: 'Bỏng ngô anh Tuấn', seller: 'Anh Tuấn', art: ['hang_rong', 'xe_may_bong_ngo'], look: tapDeNam, stand: BEHIND(24), shifts: ['trua', 'chieu'], mood: { cold: 1.3 }, festive: 1.6, group: 'qua_vat', snack: 'bim_bim',
    menu: [['Bỏng ngô bơ', 10], ['Bim bim', 6]],
    cries: ['Bỏng ngô bơ, bim bim đủ loại đây!', 'Mười ngàn một bịch to đùng luôn!', 'Mua bỏng về coi đá banh nè!'],
    orders: ['Anh ơi, một bịch bỏng ngô bơ!', 'Em lấy hai gói bim bim, mai liên hoan lớp!', 'Còn vị phô mai không anh?'],
    chats: ['Bịch của em dán kín, mua về để dành được cả tuần.', 'Hôm nào có đá bóng là em bán gấp đôi.', 'Em chạy ba trường, trường này là vui nhất.'] },
  { id: 'ganh_qua_vat', name: 'Gánh quà vặt cô Năm', seller: 'Cô Năm', art: ['hang_rong', 'ganh_qua_vat'], look: { ...nonLa, costume: 'bh_do_bo' }, stand: BEHIND(0), shifts: ['sang', 'trua'], group: 'qua_vat', snack: 'banh',
    menu: [['Bánh cam', 5], ['Bánh tiêu', 5], ['Đậu phộng luộc', 10]],
    cries: ['Bánh cam, bánh tiêu, đậu phộng luộc đây!', 'Năm ngàn một cái thôi con ơi!', 'Mua mở hàng cho cô đi con!'],
    orders: ['Cô ơi, con lấy hai bánh cam!', 'Cho con bịch đậu phộng ngồi ăn với bạn ạ.', 'Con mở hàng cho cô nha!'],
    chats: ['Cái gánh này nuôi hai đứa con tôi ăn học đó.', 'Bảo vệ trường mình hiền, còn kéo ghế cho tôi ngồi.', 'Đứa nào mở hàng mát tay là hôm đó hết sớm.'] },
  { id: 'khoai_nuong', name: 'Khoai nướng bà Tám', seller: 'Bà Tám', art: ['quay_via_he', 'khoai_nuong'], look: { ...daoBo, costume: 'bh_ao_chong_nang', worn: ['non_la'] }, stand: BEHIND(4), shifts: ['toi', 'chieu', 'sang'], mood: { hot: 0.02, cold: 4 }, group: 'chien_nuong', snack: 'ngo',
    menu: [['Khoai lang nướng', 10], ['Ngô nướng mỡ hành', 15]],
    cries: ['Khoai nướng, ngô nướng nóng đây!', 'Lại đây hơ tay cho ấm nè con!', 'Khoai mật dẻo quẹo luôn!'],
    orders: ['Bà ơi, cho con củ khoai to nhất ạ!', 'Con lấy trái ngô nhiều mỡ hành!', 'Lạnh quá, bà cho con đứng ké bếp than xíu nha!'],
    chats: ['Trời trở lạnh tôi mới ra, nóng thì ai ăn khoai nướng.', 'Tụi nhỏ xúm quanh bếp than, chuyện trò rôm rả lắm.', 'Than hồng tôi trông kỹ, không cho đứa nào nghịch đâu.'] },
  { id: 'van_phong_pham', name: 'Văn phòng phẩm cô Hạnh', seller: 'Cô Hạnh', art: ['quay_via_he', 'van_phong_pham'], look: { ...chiGai, hair: 'gvn_bui_gay', fringe: 'ngoi_giua' }, stand: BEHIND(2), shifts: ['sang', 'chieu'], group: 'do_dung', snack: 'tui',
    menu: [['Bút bi', 5], ['Vở trăm trang', 12], ['Hình dán', 8]],
    cries: ['Bút, thước, vở, hình dán đây!', 'Quên bút thì ghé cô nè!', 'Hình dán mới về dễ thương lắm!'],
    orders: ['Cô ơi, con quên bút, bán con một cây!', 'Cho con cuốn vở kẻ ngang ạ!', 'Con lấy tờ hình dán con mèo này nha cô!'],
    chats: ['Sáng nào cũng có đứa quên bút, hôm nào thi thì cả chục đứa.', 'Tôi để sẵn hộp bút cho mượn, trả lúc nào cũng được.', 'Đầu năm học là vui nhất, vở mới thơm mùi giấy.'] },
  { id: 'kep_toc', name: 'Kẹp tóc chị Thu', seller: 'Chị Thu', art: ['quay_via_he', 'kep_toc'], look: { ...chiGai, hair: 'gvn_nua_kep' }, stand: { dx: -45, behind: false }, shifts: ['chieu'], mood: { hot: 0.8 }, group: 'do_dung', snack: 'tui',
    menu: [['Kẹp tóc', 8], ['Cột tóc nhung', 10]],
    cries: ['Kẹp tóc, cột tóc xinh xinh đây!', 'Mẫu nơ mới về nè mấy em!', 'Mua hai tặng một nha!'],
    orders: ['Chị ơi, em lấy cái nơ đỏ này!', 'Cái nào hợp với tóc ngắn vậy chị?', 'Em mua tặng sinh nhật bạn em, chị gói giúp em nhé!'],
    chats: ['Có cậu đứng ngắm mãi mới dám hỏi mua kẹp tặng bạn.', 'Đồ em tự làm hết đó, tối nào cũng ngồi dán nơ.', 'Mấy bé hay rủ nhau mua giống nhau cả nhóm.'] },
  { id: 'ca_vang', name: 'Cá vàng bác Quý', seller: 'Bác Quý', art: ['quay_via_he', 'ca_vang'], look: { ...banBong, worn: ['mu_vanh'], gray: true }, stand: { dx: -49, behind: false }, shifts: ['chieu'], mood: { cold: 0.5 }, festive: 1.5, group: 'do_choi', snack: 'ca_vang',
    menu: [['Cá vàng', 15], ['Cá bảy màu', 8]],
    cries: ['Cá vàng, cá bảy màu khỏe re đây!', 'Mua về nuôi cho lớp học thêm vui!', 'Xem thôi cũng được, đừng gõ vô bịch nha con!'],
    orders: ['Bác ơi, con này ăn gì vậy bác?', 'Cho con mua một cặp nuôi trong lớp ạ!', 'Con lấy con đuôi dài nhất nha bác!'],
    chats: ['Tôi dặn kỹ, nuôi thì phải thay nước, đừng mua về rồi bỏ.', 'Có lớp nuôi con cá từ đầu năm tới giờ, mập ú.', 'Tụi nhỏ ngồi xem cả buổi, mua hay không tôi cũng vui.'] },
  { id: 'ao_mua', name: 'Áo mưa chú Lâm', seller: 'Chú Lâm', art: ['quay_via_he', 'ao_mua_mot_lan'], look: { ...poloNam, costume: 'bh_ao_mua' }, stand: { dx: -48, behind: false }, shifts: ['sang', 'trua', 'chieu'], mood: { hot: 0, cold: 0, wet: 30 }, group: 'do_dung', snack: 'tui',
    menu: [['Áo mưa mỏng', 10], ['Ô gấp', 60]],
    cries: ['Áo mưa mười ngàn đây!', 'Mặc vô đi con, kẻo ướt hết tập vở!', 'Trú vô đây cho đỡ ướt nè!'],
    orders: ['Chú ơi, bán con cái áo mưa màu vàng!', 'Con mua hai cái, một cái cho bạn con.', 'May quá có chú, con quên mang ô!'],
    chats: ['Trời chuyển mưa là tôi chạy ra đây liền.', 'Đứa nào không mang tiền tôi vẫn cho mượn áo mặc về.', 'Tôi có xô gom áo cũ, đỡ trôi xuống cống.'] },
];
const byId = new Map(VENDORS.map((v) => [v.id, v]));
export const getVendor = (id: string): VendorDef => byId.get(id) ?? (VENDORS[0] as VendorDef);
