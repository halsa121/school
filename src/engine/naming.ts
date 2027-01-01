import { KINH, MINORITIES, type Ethnicity } from '../data/ethnicities';
import { HOUSE_CLANS } from '../data/academyNames';
import { FEMALE_GIVEN_NAMES, FEMALE_MIDDLE_NAMES, KINH_SURNAMES, MALE_GIVEN_NAMES, MALE_MIDDLE_NAMES } from '../data/namesVN';
import { PROVINCES_34 } from '../data/provinces34';
import type { Gender, Place } from '../types';
import { scaleOf, type ScaleGroup } from '../data/provinceScale';
import { DAILY_KM, getProvince, wardKm, wardsOf, type Ward } from './place';
import type { Rng } from './rng';


/** Họ phổ biến chiếm phần lớn; các họ còn lại vẫn có mặt nhưng hiếm. */
const COMMON_SURNAMES: Record<string, number> = {
  Nguyễn: 31, Trần: 11, Lê: 9, Phạm: 6, Hoàng: 3, Huỳnh: 3, Phan: 3, Vũ: 2.5, Võ: 2.5, Đặng: 2.2, Bùi: 2, Đỗ: 2, Hồ: 1.4, Ngô: 1.4, Dương: 1.2, Lý: 0.8,
};
const KINH_WEIGHTED = KINH_SURNAMES.map((value, i) => ({ value, weight: COMMON_SURNAMES[value] ?? (i < 46 ? 0.45 : 0.08) }));
/** Họ kép ghép từ hai họ, ví dụ Nguyễn Trần, chỉ dùng các họ quen thuộc. */
const DOUBLE_SURNAMES = Object.entries(COMMON_SURNAMES).map(([value, weight]) => ({ value, weight: Math.sqrt(weight) }));
/** Trong một tỉnh, gần như chỉ gặp những dân tộc sinh sống lâu đời ở đó. */
const minoritiesOf = (province: string) => MINORITIES.map((e) => ({ value: e, weight: e.people ** 0.6 * (e.provinces.includes(province) ? 1 : 0.01) }));

/** Chữ hay gặp hơn trong thực tế. */
const COMMON: Record<Gender, { middle: ReadonlySet<string>; given: ReadonlySet<string> }> = {
  nam: {
    middle: new Set('Văn Minh Đức Gia Quốc Anh Hoàng Quang Hữu Thanh Bảo Ngọc Duy Tuấn Đình Xuân Công Thành Nhật Khánh Trọng'.split(' ')),
    given: new Set('Anh Bảo Cường Duy Dũng Dương Đạt Đức Hải Hiếu Hoàng Huy Hùng Hưng Khang Khoa Khôi Kiên Kiệt Lâm Long Minh Nam Nghĩa Nguyên Nhân Phát Phong Phúc Quân Quang Sơn Tài Thắng Thành Thiện Thịnh Tiến Trí Trung Tú Tuấn Tùng Việt Vinh'.split(' ')),
  },
  nu: {
    middle: new Set('Thị Ngọc Thanh Minh Phương Thu Kim Mỹ Bảo Bích Thúy Thảo Khánh Gia Quỳnh Hồng Diễm Hoài Yến Tường Ánh'.split(' ')),
    given: new Set('An Anh Ánh Châu Chi Diệp Duyên Dương Giang Hà Hân Hằng Hiền Hoa Hương Huyền Khanh Lam Lan Linh Ly Mai My Nga Ngân Ngọc Nhi Như Nhung Oanh Phương Quỳnh Thảo Thu Thư Thủy Thúy Tiên Trà Trâm Trang Trinh Trúc Tú Tuyết Uyên Vân Vy Yến'.split(' ')),
  },
};
const weigh = (words: readonly string[], common: ReadonlySet<string>) => words.map((value) => ({ value, weight: common.has(value) ? 6 : 1 }));
const MIDDLE = { nam: weigh(MALE_MIDDLE_NAMES, COMMON.nam.middle), nu: weigh(FEMALE_MIDDLE_NAMES, COMMON.nu.middle) };
const GIVEN = { nam: weigh(MALE_GIVEN_NAMES, COMMON.nam.given), nu: weigh(FEMALE_GIVEN_NAMES, COMMON.nu.given) };

/** Cặp chữ đứng cạnh nhau thành từ khác nghĩa hoặc gây cười, không ai đặt cho con. */
const AWKWARD = new Set([
  'Công An', 'Công Viên', 'Công Phi', 'Công Dân', 'Công Pháp', 'Bá Đạo', 'Bá Vương', 'Bá Quyền', 'An Toàn', 'An Ninh', 'An Phận',
  'Đại Lý', 'Đại Điền', 'Đại Lượng', 'Chính Quyền', 'Chính Diễn', 'Dân Quyền', 'Gia Cảnh', 'Gia Công', 'Gia Sinh', 'Gia Chánh', 'Hoàn Cảnh', 'Hoàn Thành', 'Hoàn Toàn', 'Hoàn Công',
  'Nhân Viên', 'Nhân Dân', 'Nhân Sĩ', 'Nhân Quyền', 'Phi Công', 'Phi Pháp', 'Phi Lý', 'Phi Nghĩa', 'Phi Cảnh', 'Phi Thường', 'Phi Nhân', 'Phong Cảnh', 'Quốc Pháp', 'Quý Nhân', 'Quý Sĩ', 'Quý Phi', 'Quý Nữ',
  'Tài Chính', 'Tài Năng', 'Tài Sáng', 'Tâm Thần', 'Tâm Lý', 'Thành Viên', 'Thái Lan', 'Thái Giao', 'Thế Lực', 'Thế Kỳ', 'Thế Giao', 'Trung Bình', 'Trung Tâm', 'Trung Đoàn', 'Trung Đông', 'Trung Lập', 'Trường Học', 'Trường Kỳ', 'Việt Nam', 'Việt Văn', 'Vĩnh Viễn',
  'Kỳ Thi', 'Kim Tiền', 'Kiến Thức', 'Kiến Nghị', 'Hiền Hậu', 'Đông Nam', 'Đông Bắc', 'Đình Chiến', 'Đình Công', 'Đình Đám', 'Nam Bắc', 'Nam Vương', 'Bình Thường', 'Bình Thường', 'Bình Luận',
  'Danh Lợi', 'Danh Dự', 'Danh Nghĩa', 'Danh Sĩ', 'Danh Sinh', 'Văn Chương', 'Văn Bằng', 'Văn Hóa', 'Ngọc Hoàng', 'Quang Cảnh', 'Tất Nhiên', 'Tất Yếu', 'Tân Binh', 'Tiến Trình', 'Tiến Sĩ', 'Tiến Hành', 'Chiến Sĩ', 'Trí Thức', 'Trí Lực', 'Tín Đồng', 'Thuận Lợi', 'Phương Pháp', 'Phương Tiện', 'Cao Thủ', 'Cao Đạo',
  'Thị Phi', 'Thị Nữ', 'Thị Trường', 'Thị Sát', 'Mỹ Nữ', 'Mỹ Thuật', 'Tố Nữ', 'Thục Nữ', 'Kiều Nữ', 'Ngọc Nữ', 'Tuyết Nữ', 'Hoa Hậu', 'Hoa Lài', 'Hoa Sen', 'Mộng Mơ', 'Mộng Du', 'Mộng Mây', 'Phượng Hoàng', 'Thảo Mai', 'Hương Liễu', 'Tâm Tình', 'Tâm Tư', 'Khả Thi', 'Song Hoan', 'Song Phi', 'Thanh Lý', 'Thư Sinh', 'Huyền Mơ', 'Trang Trinh', 'Nguyệt San', 'Xuân Tình', 'Xuân Sắc', 'Thái Tử', 'Mai Mối', 'Giáng Sinh', 'Giáng Phàm', 'Đào Hoa', 'Ý Tình', 'Ý Vui', 'Linh Đài', 'Ly Hoan', 'Lệ Thường', 'Lệ Phí',
]);

const plain = (word: string) => word.toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** Ghép được khi không lặp âm liền nhau và không rơi vào cặp chữ trớ trêu. */
export function soundsRight(words: readonly string[]): boolean {
  return words.every((word, i) => {
    const next = words[i + 1];
    return next === undefined || (plain(word) !== plain(next) && !AWKWARD.has(`${word} ${next}`));
  });
}

export interface PersonName {
  fullName: string;
  ethnicity: string;
  hometown: string;
}

function middleName(rng: Rng, gender: Gender, formal: boolean): string {
  // Lớp người lớn tuổi hơn mang đệm Thị, Văn nhiều hẳn.
  if (formal && rng.chance(0.4)) return gender === 'nu' ? 'Thị' : 'Văn';
  return rng.weighted(MIDDLE[gender]).value;
}

/**
 * Người Kinh có bốn dạng: họ + đệm + tên, họ + họ + đệm + tên, họ + đệm + đệm + tên, họ + tên.
 */
function kinhWords(rng: Rng, gender: Gender, formal: boolean): string[] {
  const surname = rng.weighted(KINH_WEIGHTED.filter((s) => gender === 'nam' || s.value !== 'Tôn Thất')).value;
  const given = rng.weighted(GIVEN[gender]).value;
  const roll = rng.next();
  const middle = middleName(rng, gender, formal);
  if (roll < 0.08) return [surname, given];
  if (roll < 0.2 && surname in COMMON_SURNAMES) return [surname, rng.weighted(DOUBLE_SURNAMES).value, middle, given];
  if (roll < 0.38) {
    const second = rng.weighted(MIDDLE[gender].filter((m) => !['Thị', 'Văn'].includes(m.value))).value;
    return [surname, middle, second, given];
  }
  return [surname, middle, given];
}

/** Các dân tộc còn lại: họ + đệm + tên hoặc họ + tên. */
function minorityWords(rng: Rng, gender: Gender, formal: boolean, ethnicity: Ethnicity): string[] {
  const given = rng.weighted(GIVEN[gender]).value;
  // Ba Na, Xơ Đăng, Giẻ Triêng, Hrê, Co: nam mang họ A, nữ mang họ Y.
  const surname = ethnicity.custom === 'ba_na' && rng.chance(0.5) ? (gender === 'nam' ? 'A' : 'Y') : rng.pick(ethnicity.surnames);
  // Cơ Ho, Mạ: tên có tiền tố K' cho nam và Ka cho nữ.
  if (ethnicity.custom === 'co_ho') return gender === 'nam' ? [surname, `K'${given}`] : [surname, 'Ka', given];
  return rng.chance(0.25) ? [surname, given] : [surname, middleName(rng, gender, formal), given];
}

/** Sinh tên, dân tộc và quê quán theo địa bàn của trường. `used` giữ các cặp đệm + tên đã có trong đợt. */
export function createName(rng: Rng, gender: Gender, used: Set<string>, place: Place, formal = false, afar = false): PersonName {
  const province = getProvince(place.provinceId);
  const ethnicity = rng.chance(province.minority / 100) ? rng.weighted(minoritiesOf(province.name)).value : KINH;
  let words: string[] = [];
  for (let attempt = 0; attempt < 200; attempt++) {
    words = ethnicity === KINH ? kinhWords(rng, gender, formal) : minorityWords(rng, gender, formal, ethnicity);
    if (soundsRight(words) && !used.has(words.slice(-2).join(' '))) break;
  }
  used.add(words.slice(-2).join(' '));
  return { fullName: words.join(' '), ethnicity: ethnicity.id, hometown: createHometown(rng, place, afar) };
}

/** Tên học sinh Học viện: họ chia đều hơn trường thường, họ nào đã có nhiều em thì ít gặp lại. */
export function createHeirName(rng: Rng, gender: Gender, used: Set<string>, place: Place): string {
  const { fullName, ethnicity } = createName(rng, gender, used, place), words = fullName.split(' ');
  let name = fullName;
  if (ethnicity === KINH.id && !fullName.startsWith('Tôn Thất ')) {
    const taken = new Map<string, number>();
    for (const other of used) { const all = other.split(' '); if (all.length > 2) taken.set(all[0]!, (taken.get(all[0]!) ?? 0) + 1); }
    const clans = HOUSE_CLANS.map((value, i) => ({ value, weight: (i < 4 ? 6 : i < 30 ? 2 : 1) / (1 + (taken.get(value) ?? 0)) ** 1.5 })).filter((c) => soundsRight([c.value, ...words.slice(1)]));
    name = [rng.weighted(clans).value, ...words.slice(1)].join(' ');
  }
  used.add(name);
  return name;
}

/** Tỉ lệ người từ xã xa trong tỉnh và từ tỉnh khác, theo bốn nhóm quy mô. Miền núi ít trường nên nhiều em phải đi học xa. */
const FROM_AFAR: Record<ScaleGroup, { far: number; other: number }> = { 1: { far: 0.03, other: 0.15 }, 2: { far: 0.05, other: 0.1 }, 3: { far: 0.08, other: 0.1 }, 4: { far: 0.2, other: 0.12 } };
/** Quê quán: phần lớn ở phường, xã có trường và quanh đó, một ít ở xã xa hoặc tỉnh bạn. */
function createHometown(rng: Rng, place: Place, afar = false): string {
  const province = getProvince(place.provinceId), wards = wardsOf(place.provinceId).filter((w) => !w.closed), remote = (w: Ward) => wardKm(province.id, place.ward, w.index) > DAILY_KM;
  const { far, other } = afar ? (wards.some(remote) ? { far: 0.4, other: 0.6 } : { far: 0, other: 1 }) : FROM_AFAR[scaleOf(place.provinceId).group];
  const roll = rng.next(), pick = rng.next(), name = (w: Ward) => `${w.name}, ${province.name}`;
  if (roll > 1 - other) {
    // Tỉnh cùng miền thì gần hơn, đông người sang học hơn.
    const list = PROVINCES_34.filter((p) => p.id !== province.id).flatMap((p) => (p.region === province.region ? [p, p, p, p] : [p])), from = list[Math.floor(pick * list.length)] ?? province;
    const theirs = wardsOf(from.id).filter((w) => !w.closed), at = theirs[Math.floor(rng.next() * theirs.length)];
    return at ? `${at.name}, ${from.name}` : from.name;
  }
  const own = wards.find((w) => w.index === place.ward) ?? wards[0];
  if (!own) return province.name;
  if (roll < 0.34 && !afar) return name(own);
  const distant = roll > 1 - other - far, pool = wards.filter((w) => remote(w) === distant);
  // Càng gần trường càng nhiều em.
  const around = distant ? pool : [...pool].sort((a, b) => wardKm(province.id, place.ward, a.index) - wardKm(province.id, place.ward, b.index));
  return name(around[Math.floor((distant ? pick : pick * pick) * around.length)] ?? own);
}
