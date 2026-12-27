import { BONUS_MAX, NATION_FAIR, WORLD_FAIR, PRIZE_POINTS, bandText, certMark } from '../data/elite';
import { getSubject, scoredIndex } from '../data/subjects';
import { UNIVERSITIES, getMajor } from '../data/universities';
import type { AdmissionBonus, LearnField, ScoredSubjectId, SchoolState, Student, Wish } from '../types';
import { societiesOfStudent } from './societyCore';
import { prizeOf, prizesOf } from './teamCore';
import { getSociety } from '../data/societies';

export const BLOCKS: Record<LearnField, readonly ScoredSubjectId[]> = { tu_nhien: ['toan', 'ly', 'hoa'], xa_hoi: ['van', 'su', 'dia'], sang_tao: ['toan', 'anh', 'tin'], toan_dien: ['toan', 'van', 'anh'], the_chat: ['toan', 'van', 'anh'] };

// ---------------------------------------------------------------------------
// Diện Tuyển thẳng: chỉ hai thành tích cấp Quốc gia
// ---------------------------------------------------------------------------

export interface DirectRight { reason: string; fields: readonly LearnField[] }
const fieldsOf = (subject: ScoredSubjectId): LearnField[] => (Object.keys(BLOCKS) as LearnField[]).filter((f) => f !== 'the_chat' && (BLOCKS[f].includes(subject) || getSubject(subject).field === f));
/** Giải Ba Quốc gia trở lên (kể cả thi vượt cấp năm lớp 11), hoặc giải Khoa học Kỹ thuật cấp Quốc gia. */
export function directRight(s: Pick<Student, 'awards'>): DirectRight | null {
  // Huy chương Olympic và giải Khoa học Kỹ thuật Quốc tế giữ chắc suất nhất.
  const world = prizesOf(s).find((p) => (p.contest === 'olympic' || p.contest === 'olympic_kv') && p.subject), medal = world && s.awards.find((a) => a.title.includes('Olympic') && prizeOf(a)?.subject === world.subject);
  if (world?.subject && medal) return { reason: medal.title, fields: fieldsOf(world.subject) };
  const lab = s.awards.find((a) => a.title.startsWith('Giải ') && a.title.endsWith(WORLD_FAIR));
  if (lab) return { reason: lab.title, fields: ['tu_nhien', 'sang_tao'] };
  const best = prizesOf(s).filter((p) => p.contest === 'quoc_gia' && p.place <= 2 && p.subject).sort((a, b) => a.place - b.place)[0];
  if (best?.subject) return { reason: `Giải ${['Nhất', 'Nhì', 'Ba'][best.place]} môn ${getSubject(best.subject).name}, Học sinh Giỏi Quốc gia`, fields: fieldsOf(best.subject) };
  const fair = s.awards.find((a) => a.title.startsWith('Giải ') && a.title.endsWith(NATION_FAIR));
  return fair ? { reason: fair.title, fields: ['tu_nhien', 'sang_tao'] } : null;
}
export const fitsDirect = (right: DirectRight, w: Wish): boolean => right.fields.includes(getMajor(w.major)?.field ?? 'the_chat');
/** Nguyện vọng 1 giữ nguyên nếu đúng chuyên môn; lệch ngành thì đổi sang ngành hợp giải ở trường tốt nhất trong vùng. */
export function directWish(right: DirectRight, first: Wish, region: string): Wish {
  if (fitsDirect(right, first)) return first;
  const options = UNIVERSITIES.filter((u) => u.region === region || u.region === 'ca_nuoc').flatMap((u) => u.majors.map((m) => ({ school: u.id, major: m, base: u.base }))).filter((w) => fitsDirect(right, w));
  const best = options.sort((a, b) => b.base - a.base)[0];
  return best ? { school: best.school, major: best.major } : first;
}

// ---------------------------------------------------------------------------
// Diện xét tuyển kết hợp: cộng điểm, không chắc suất
// ---------------------------------------------------------------------------

/** Điểm cộng của em khi xét tuyển kết hợp, thang 30. Nhiều giải thì chỉ tính giải cao nhất. */
export function bonusOf(state: Pick<SchoolState, 'societies'>, s: Student): AdmissionBonus {
  const parts: string[] = [];
  let points = 0;
  const best = prizesOf(s).filter((p) => p.contest === 'tinh' || p.contest === 'quoc_gia' || p.contest.startsWith('cum_')).sort((a, b) => a.place - b.place)[0], fair = s.awards.some((a) => a.title.startsWith('Giải ') && a.title.includes('Khoa học Kỹ thuật'));
  if (best) { const n = PRIZE_POINTS[best.place] ?? 0; points += n; parts.push(`Giải Học sinh Giỏi +${text(n)}`); } else if (fair) { points += 0.75; parts.push('Giải Khoa học Kỹ thuật +0,75'); }
  const band = s.certs?.reduce((m, c) => Math.max(m, c.band), 0) ?? 0;
  if (certMark(band) > 0) parts.push(`Chứng chỉ Ngoại ngữ ${bandText(band)}, tính ${text(certMark(band))} điểm`);
  const clubs = societiesOfStudent(state, s.id), lead = clubs.find((c) => state.societies[c]?.leaderId === s.id);
  if (lead) { points += 0.5; parts.push(`Chủ nhiệm ${getSociety(lead).name} +0,5`); } else if (clubs[0]) { points += 0.2; parts.push(`${getSociety(clubs[0]).name} +0,2`); }
  return { points: Math.min(BONUS_MAX, Math.round(points * 100) / 100), parts, ...(band > 0 ? { band } : {}) };
}
const text = (n: number): string => String(n).replace('.', ',');
/** Tổng ba môn đã quy đổi chứng chỉ và cộng điểm khuyến khích, thang 30. Trường top đầu cho chứng chỉ bậc cao thay môn thấp nhất, trừ môn chính. */
export function totalWith(marks: readonly number[], field: LearnField, bonus: AdmissionBonus | undefined, top = false): number {
  const cert = certMark(bonus?.band), list = BLOCKS[field].map((id) => Math.max(marks[scoredIndex(id)] ?? 0, id === 'anh' ? cert : 0));
  if (top && (bonus?.band ?? 0) >= 6.5 && !BLOCKS[field].includes('anh')) { const low = (list[2] ?? 0) < (list[1] ?? 0) ? 2 : 1; list[low] = Math.max(list[low] ?? 0, cert); }
  const raw = list.reduce((sum, n) => sum + n, 0);
  return Math.min(30, Math.round((raw + (bonus?.points ?? 0)) * 100) / 100);
}
