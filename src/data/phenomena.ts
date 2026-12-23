/** Hiện tượng thời tiết xuất hiện trên cảnh. Chỉ để ngắm, không cộng trừ chỉ số. */
export type PhenomenonId =
  | 'suong_mu' | 'mua_bong_may' | 'cau_vong' | 'vung_nuoc' | 'sam_set' | 'mua_da' | 'nom_am' | 'nang_nong' | 'gio_lao' | 'gio_mua' | 'loc_la' | 'gio_bao' | 'rang_chieu' | 'ret_buot'
  | 'san_ngap' | 'bong_gon' | 'chuon_chuon' | 'bui_cuon' | 'moi_canh';

export interface PhenomenonDef {
  name: string;
  /** Giải thích trong (i). */
  note: string;
  /** Câu các em buột miệng khi nhìn thấy. */
  shouts: readonly string[];
}

export const PHENOMENA: Readonly<Record<PhenomenonId, PhenomenonDef>> = {
  suong_mu: { name: 'Sương mù', note: 'Sáng sớm mùa lạnh ở miền Bắc, miền Trung, tan dần trước 8:20.', shouts: ['Sương dày quá, không thấy cổng đâu luôn!', 'Đi giữa sân cứ như đi trong mây ấy.', 'Kính mờ hết rồi, ai dắt tớ với!'] },
  mua_bong_may: { name: 'Mưa bóng mây', note: 'Mưa rào ngắn mà trời vẫn nắng.', shouts: ['Ơ, đang nắng mà mưa kìa!', 'Mưa bóng mây thôi, tí là tạnh.'] },
  cau_vong: { name: 'Cầu vồng', note: 'Hiện chừng 35 phút sau vài cơn mưa rào, mưa giông.', shouts: ['Cầu vồng kìa! Ra đây mau!', 'Bảy màu thật này, tớ đếm đủ rồi.', 'Đứng yên, để tớ chụp với cầu vồng!', 'Ước nhanh đi, sắp tan rồi!'] },
  vung_nuoc: { name: 'Vũng nước', note: 'Đọng lại sau mưa to, trời càng nóng càng mau khô.', shouts: ['Đi vòng ra, vũng nước kìa!', 'Giày mới của tớ!', 'Đừng có nhảy, bắn hết lên quần rồi!'] },
  sam_set: { name: 'Sấm sét', note: 'Đi kèm mưa giông và bão.', shouts: ['Ối, giật cả mình!', 'Chớp rồi đấy, bịt tai vào!', 'Đứng xa cái cây ra, vào hiên mau!'] },
  mua_da: { name: 'Mưa đá', note: 'Hiếm, chỉ gặp đầu cơn giông từ tháng 3 tới tháng 6.', shouts: ['Mưa đá! Vào trong mau!', 'Viên to bằng hạt ngô này!', 'Che đầu lại, đau đấy!'] },
  nom_am: { name: 'Trời nồm', note: 'Miền Bắc từ tháng 2 tới tháng 4: sàn nhà, cửa kính đọng nước.', shouts: ['Sàn trơn lắm, đi từ từ thôi!', 'Tường cũng chảy mồ hôi luôn rồi.', 'Vở ẩm hết, viết chữ nào nhòe chữ nấy.'] },
  nang_nong: { name: 'Nắng nóng', note: 'Từ 36°C, mặt sân bốc hơi lung linh từ 10:00 tới 16:00.', shouts: ['Nóng chảy cả mỡ!', 'Vào bóng cây đứng đi, nắng cháy da.', 'Mặt sân nướng chín được quả trứng đấy.'] },
  gio_lao: { name: 'Gió Lào', note: 'Gió khô nóng ở miền Trung từ tháng 4 tới tháng 8.', shouts: ['Gió gì mà nóng như thổi từ bếp ra vậy.', 'Bụi vào mắt rồi!'] },
  gio_mua: { name: 'Gió mùa', note: 'Những ngày gió lạnh, rét đậm.', shouts: ['Gió lùa buốt cả tai!', 'Kéo khóa áo lên, cảm bây giờ.'] },
  loc_la: { name: 'Lá xoáy', note: 'Gió cuốn lá khô thành vòng giữa sân vào mùa thu và mùa khô.', shouts: ['Nhìn kìa, lá xoay tròn!', 'Lốc tí hon! Đuổi theo đi!'] },
  gio_bao: { name: 'Gió bão', note: 'Gió giật cả ngày, cây cối nghiêng ngả, có người bị lật ô.', shouts: ['Ô của tớ lật rồi!', 'Gió to quá, bám vào tớ này!', 'Đóng cửa sổ lại mau!'] },
  rang_chieu: { name: 'Ráng chiều', note: 'Vài buổi chiều trời đỏ rực quanh giờ tan học.', shouts: ['Trời đỏ đẹp chưa kìa!', 'Đứng đây ngắm một tí rồi hãy về.'] },
  san_ngap: { name: 'Sân ngập', note: 'Mưa to quá 25 phút thì sân đọng một lớp nước, soi bóng cả tòa nhà.', shouts: ['Sân thành cái ao rồi!', 'Xắn quần lên mà lội thôi.', 'Nhìn kìa, trường mình lộn ngược dưới nước!'] },
  bong_gon: { name: 'Bông gòn bay', note: 'Tháng 3, tháng 4, những ngày khô ráo.', shouts: ['Bông gòn bay như tuyết ấy!', 'Hắt xì! Dính vào mũi rồi.', 'Bắt được một cục này!'] },
  chuon_chuon: { name: 'Chuồn chuồn bay thấp', note: 'Khoảng một tiếng rưỡi trước cơn mưa, từ tháng 4 tới tháng 10.', shouts: ['Chuồn chuồn bay thấp thì mưa đấy!', 'Sắp mưa rồi, cất quần áo... à quên, đang ở trường.', 'Đừng bắt, để nó bay.'] },
  bui_cuon: { name: 'Bụi cuộn', note: 'Ngày nắng gắt, sân khô, gió xoáy cuốn bụi lên thành cột.', shouts: ['Nhắm mắt lại, bụi kìa!', 'Bụi vào hết cốc nước mía rồi.'] },
  moi_canh: { name: 'Mối cánh', note: 'Chập tối sau cơn mưa, từ tháng 4 tới tháng 7, bu quanh đèn hành lang.', shouts: ['Mối bay đầy đèn kìa!', 'Tắt bớt đèn đi, mối vào lớp bây giờ.'] },
  ret_buot: { name: 'Hơi thở trắng', note: 'Sáng sớm từ 14°C trở xuống.', shouts: ['Nhìn này, tớ phun ra khói!', 'Rét tê cả tay, cho tớ sưởi nhờ với.'] },
};
