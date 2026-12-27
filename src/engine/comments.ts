import { COMMENTS, FRIEND_COMMENTS, REPLIES, SENSITIVE, TRAIT_COMMENTS_POST, topicOf } from '../data/postComments';
import { DRESS_COMMENTS } from '../data/confessionsDress';
import { MATERNITY_COMMENTS } from '../data/confessionsMaternity';
import { RETAKE_COMMENTS } from '../data/confessionsRetake';
import { DAILY_COMMENTS } from '../data/dailyComments';
import type { PostComment, SchoolState, Student } from '../types';
import type { Rng } from './rng';

const short = (s: Student): string => s.fullName.split(' ').slice(-2).join(' ');
/** Từ mức này là bạn thân, hay vào trêu nhau dưới bài đăng. */
const CLOSE = 70;

/** Hai đến năm bình luận của học sinh thật trong trường, đúng chủ đề bài; có thể kèm một câu trả lời. */
export function writeComments(state: Pick<SchoolState, 'students'>, templateId: string, lead: Student | undefined, rng: Rng): PostComment[] {
  const topic = topicOf(templateId), secret = SENSITIVE.has(topic), pool = state.students.filter((s) => s.classId && s.id !== lead?.id);
  if (pool.length < 2) return [];
  // Bài có bình luận riêng thì phần lớn lấy ở đó, vài câu còn lại theo cá tính người viết.
  const matched = DAILY_COMMENTS[templateId] ?? DRESS_COMMENTS[templateId] ?? RETAKE_COMMENTS[templateId] ?? MATERNITY_COMMENTS[templateId];
  const count = Math.min(rng.int(2, 5), pool.length), used = new Set<string>(), said = new Set<string>(), out: PostComment[] = [];
  const pals = lead && !secret ? pool.filter((s) => s.friends.some((f) => f.studentId === lead.id && f.affinity >= CLOSE)) : [];
  const sign = (s: Student): Pick<PostComment, 'by' | 'name'> => (secret && rng.chance(0.65) ? { by: null, name: 'Ẩn danh' } : { by: s.id, name: `${short(s)}, ${s.classId ?? ''}` });
  const fill = (text: string, s: Student) => text.replaceAll('{lop}', s.classId ?? '').replaceAll('{b}', lead ? short(lead).split(' ').slice(-1)[0] ?? '' : '');
  for (let guard = 0; out.length < count && guard < 40; guard++) {
    const friend = pals.length > 0 && out.length === 0 && rng.chance(0.7), s = rng.pick(friend ? pals : pool);
    if (used.has(s.id)) continue;
    const own = s.traits.flatMap((id) => { const line = TRAIT_COMMENTS_POST[id]; return line && (line.topics ? line.topics.includes(topic) : !secret && topic !== 'ky_luat') ? [line.text] : []; });
    const text = fill(friend ? rng.pick(FRIEND_COMMENTS) : own.length > 0 && rng.chance(matched ? 0.15 : 0.45) ? rng.pick(own) : rng.pick(matched ?? COMMENTS[topic]), s);
    if (said.has(text)) continue;
    used.add(s.id); said.add(text);
    out.push({ ...sign(s), text });
  }
  const answerer = pool.find((s) => !used.has(s.id)), first = out[0];
  if (first && answerer && rng.chance(0.45)) out[0] = { ...first, reply: { ...sign(answerer), text: rng.pick(REPLIES) } };
  return out;
}
