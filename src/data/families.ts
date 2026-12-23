import type { FamilyBackground, FamilyBackgroundId } from '../types';

/** Năm nhóm gia cảnh. */
export const FAMILY_BACKGROUNDS: readonly FamilyBackground[] = [
  {
    id: 'tri_thuc',
    label: 'Tri thức kỳ vọng cao',
    details: ['Mẹ là dược sĩ, bố làm kỹ sư xây dựng', 'Bố mẹ đều dạy học, tối nào cũng hỏi bài', 'Bố là bác sĩ, mong con nối nghề', 'Mẹ làm ở viện nghiên cứu, nhà đầy sách'],
    away: ['Bố mẹ dạy học ở quê, tối nào cũng gọi hỏi bài', 'Bố làm kỹ sư theo công trình, gửi con lên đây học', 'Mẹ là y sĩ trạm xá, mỗi tháng lên thăm một lần'],
    tuitionRange: { min: 3_300_000, max: 3_450_000 },
    weight: 20,
  },
  {
    id: 'kinh_doanh',
    label: 'Khá giả kinh doanh',
    details: ['Gia đình có chuỗi cửa hàng vật liệu xây dựng', 'Bố mẹ buôn bán bận rộn, hay ăn cơm một mình', 'Nhà có khách sạn nhỏ gần khu du lịch', 'Bố mẹ mở xưởng may, xe hàng ra vào suốt ngày'],
    away: ['Nhà có vựa trái cây ở quê, thuê hẳn cho con một phòng riêng', 'Bố mẹ có đội xe tải, đi ngang là ghé đưa đồ ăn', 'Nhà mở đại lý vật liệu ở huyện, gửi tiền lên đều đặn'],
    tuitionRange: { min: 3_400_000, max: 3_500_000 },
    weight: 13,
  },
  {
    id: 'binh_di',
    label: 'Bình dị đầm ấm',
    details: ['Nhà bán bún đầu ngõ, sáng nào cũng phụ mẹ dọn hàng', 'Bố làm thợ điện, mẹ may gia công tại nhà', 'Gia đình làm vườn, cuối tuần về phụ thu hoạch', 'Bố mẹ mở tiệm sửa xe gần chợ', 'Bố mẹ là công nhân viên, nhà gần trường'],
    away: ['Nhà làm vườn, tháng nào cũng gửi lên một thùng rau quả', 'Bố mẹ nuôi tôm ở quê, cuối tháng mới gọi được lâu', 'Mẹ may gia công, bố làm thợ hồ, dành dụm cho con lên đây học', 'Nhà có tiệm sửa xe ở quê, hè nào cũng về phụ'],
    tuitionRange: { min: 3_150_000, max: 3_350_000 },
    weight: 40,
  },
  {
    id: 'vuot_kho',
    label: 'Khó khăn vượt khó',
    details: ['Sống với bà ngoại, mẹ làm công nhân xa nhà', 'Bố chạy xe ôm, ba anh em cùng đi học', 'Mẹ bán vé số nuôi hai chị em ăn học', 'Nhà mới bị bão làm tốc mái, vừa học vừa phụ gia đình'],
    away: ['Mẹ làm công nhân, gửi tiền trọ theo từng kỳ lương', 'Bố chạy xe ôm ở quê, ba anh em cùng đi học', 'Bà ngoại bán rau nuôi ăn học, mỗi tháng gửi lên một ít gạo', 'Bão làm tốc mái nhà ở quê, tiền trọ tháng nào cũng phải tính kỹ'],
    tuitionRange: { min: 3_000_000, max: 3_100_000 },
    weight: 17,
  },
  {
    id: 'tu_lap',
    label: 'Tự lập sớm',
    details: ['Bố mẹ đi làm xa, tự nấu cơm và chăm em nhỏ', 'Sống với anh trai, chiều phụ quán ăn', 'Sống với ông bà, tự lo sách vở từ lớp 6'],
    away: ['Ở trọ cùng anh trai, chiều phụ quán ăn', 'Bố mẹ đi làm xa, tự nấu cơm và lo tiền phòng', 'Ở ghép với hai bạn cùng quê, tối phụ rửa chén quán phở'],
    tuitionRange: { min: 3_050_000, max: 3_250_000 },
    weight: 10,
  },
];

export function getFamilyBackground(id: FamilyBackgroundId): FamilyBackground {
  const found = FAMILY_BACKGROUNDS.find((f) => f.id === id);
  if (!found) throw new Error(`Không có gia cảnh ${id}`);
  return found;
}

/** Nhóm gia cảnh trong bản lưu cũ. */
export const LEGACY_FAMILY: Readonly<Record<string, FamilyBackgroundId>> = { kho_khan: 'vuot_kho', binh_dan: 'binh_di', trung_luu: 'tri_thuc', kha_gia: 'kinh_doanh' };
