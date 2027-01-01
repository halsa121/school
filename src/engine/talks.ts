import type { ChatPlace } from '../data/placeChats';
import type { RoomTypeId, SchoolState, Student, Teacher } from '../types';
import type { Actor, Zone } from './actors';
import { GUEST_ID, parentScript, remindScript, taskScript, type ParentVisit, type remindPair } from './activities';
import { groupByClass } from './classLife';
import { chatScript, lessonScript, officeCallScript, officeScript, staffScript, type Line } from './dialogue';
import { hashId } from './hash';
import { PRINCIPAL_ID } from './principal';
import { officeVisit } from './guests';
import type { Rng } from './rng';
import type { Lesson } from './timetable';

interface Pairs { visit: ParentVisit | null; remind: ReturnType<typeof remindPair>; /** Khách và Hiệu trưởng đã ngồi yên chỗ. */ seated: ReadonlySet<string> }
export interface Speech { text: string; whisper: boolean }
interface Talk { lines: readonly Line[]; at: number; left: number }

/** Thời gian đọc một câu, tính bằng giây thật. */
const readTime = (text: string) => 1.5 + text.length * 0.048;
/** Nghỉ giữa hai câu cho dễ theo dõi. */
const GAP = 0.35;
const MAX_CHATS = 9;
/** Trong tiết học chỉ vài người ngoài lớp nói khẽ, để không lấn lời giảng. */
const QUIET_CHATS = 2;
const CHATTY = new Set(['talk', 'sit_chat', 'idle', 'read', 'write']);

const ROOM_PLACE: Partial<Record<RoomTypeId, ChatPlace>> = {
  phong_hoc: 'trong_lop', can_tin: 'can_tin', thu_vien: 'thu_vien', lan_xe: 'nha_xe', phong_y_te: 'y_te', ky_tuc_xa: 'ky_tuc', phong_doan: 'phong_doan', lab_tin: 'phong_may', phong_nghe_thuat: 'nghe_thuat', nha_the_chat: 'nha_the_chat',
};
/** Hai em đang đứng ở đâu; tầng trệt không có lan can nên không tính. */
export function placeOf(state: Pick<SchoolState, 'rooms'>, zone: Zone): ChatPlace | null {
  if (zone === 'yard') return 'san';
  if (zone === 'roof') return 'san_thuong';
  if (zone.startsWith('hall:')) return zone === 'hall:1' ? null : 'lan_can';
  const room = zone.startsWith('room:') ? state.rooms.find((r) => r.id === zone.slice(5)) : undefined;
  return room ? ROOM_PLACE[room.type] ?? null : null;
}

/**
 * Điều khiển lời nói trên cảnh: mỗi lớp đang học có một đoạn giảng bài,
 * giờ ra chơi thì vài cặp đứng gần nhau trò chuyện. Chỉ lo chữ, không đổi trạng thái trường.
 */
export class TalkDirector {
  /** Ai đang nói câu gì. */
  readonly speeches = new Map<string, Speech>();
  private lessons = new Map<string, Talk>();
  private chats: Talk[] = [];
  private taught = new Set<string>();
  private spoken = new Set<string>();
  /** Câu mở đầu của những chuyện vừa nghe, để không gặp lại ngay. */
  private recent: string[] = [];
  private heard = new Set<string>();
  private wait = 1;
  private turn = 0;

  clear(): void {
    this.speeches.clear();
    this.lessons.clear();
    this.chats = [];
    this.taught.clear();
    this.spoken.clear();
    this.heard.clear();
    this.wait = 1.2;
  }

  /** `dt` là giây thật, không nhân tốc độ game, để chữ luôn đọc kịp. */
  step(dt: number, state: SchoolState, actors: readonly Actor[], lessons: readonly Lesson[], period: number, resting: boolean, officeId: string | null, rng: Rng, pairs: Pairs = { visit: null, remind: null, seated: new Set() }): void {
    this.speeches.clear();
    for (const lesson of lessons) this.teach(state, lesson, period, actors);
    for (const [key, talk] of this.lessons) if (!this.advance(talk, dt)) this.lessons.delete(key);
    this.wait -= dt;
    if (this.wait <= 0) {
      this.wait = 0.9;
      this.meet(state, actors, pairs);
      if (this.chats.length < (resting ? MAX_CHATS : QUIET_CHATS) && !((!resting || rng.chance(0.4)) && this.work(state, actors, rng)) && resting) this.startChat(state, actors, officeId, rng);
    }
    this.chats = this.chats.filter((talk) => this.advance(talk, dt));
  }

  private advance(talk: Talk, dt: number): boolean {
    const line = talk.lines[talk.at];
    if (!line) return false;
    if (talk.left > GAP) this.speeches.set(line.speakerId, { text: line.text, whisper: line.whisper ?? false });
    talk.left -= dt;
    if (talk.left <= 0) { talk.at++; talk.left = readTime(talk.lines[talk.at]?.text ?? '') + GAP; }
    return true;
  }
  private open = (lines: readonly Line[]): Talk => ({ lines, at: 0, left: readTime(lines[0]?.text ?? '') + GAP });

  private teach(state: SchoolState, lesson: Lesson, period: number, actors: readonly Actor[]): void {
    const { teacher } = lesson;
    if (!teacher || this.taught.has(lesson.classId)) return;
    // Thầy cô vào tới bục giảng mới bắt đầu nói.
    const actor = actors.find((a) => a.personId === teacher.id);
    if (!actor || actor.route.length > 0 || (actor.pose !== 'teach' && actor.task !== 'khoi_dong' && actor.task !== 'bam_gio')) return;
    this.taught.add(lesson.classId);
    const inside = new Set(actors.filter((a) => a.zone === actor.zone && a.route.length === 0).map((a) => a.personId));
    const mates = (groupByClass(state.students).get(lesson.classId) ?? []).filter((s) => inside.has(s.id));
    const { lines } = lessonScript(state, lesson, period, mates, true);
    if (lines.length > 0) this.lessons.set(lesson.classId, this.open(lines));
  }

  /** Hai cuộc hẹn riêng: phụ huynh với chủ nhiệm, chủ nhiệm với em vừa mắc lỗi. Mỗi cuộc nói một lần, khi cả hai đã ngồi vào chỗ. */
  private meet(state: SchoolState, actors: readonly Actor[], { visit, remind, seated }: Pairs): void {
    const ready = (id: string, task: Actor['task']) => actors.some((a) => a.personId === id && a.task === task && a.route.length === 0 && a.delay <= 0);
    if (visit && seated.has(GUEST_ID) && !this.heard.has('khach') && ready(visit.teacher.id, 'tiep_phu_huynh')) { this.heard.add('khach'); this.begin(parentScript(state, visit), [visit.teacher.id]); }
    const caller = officeVisit(state), parentId = caller ? `ph_${caller.student.id}` : '';
    if (caller && seated.has(parentId) && seated.has(PRINCIPAL_ID) && !this.heard.has('hieu_truong')) { this.heard.add('hieu_truong'); this.begin(officeCallScript(state, caller, parentId), []); }
    if (remind && !this.heard.has('nhac') && ready(remind.teacher.id, 'nhac_nho') && ready(remind.student.id, 'nhac_nho')) { this.heard.add('nhac'); this.begin(remindScript(state, remind.teacher, remind.student, remind.slip), [remind.teacher.id, remind.student.id]); }
  }
  /** Người đang trực nhật, chấm bài, xếp hàng... buột miệng một câu, hoặc nói qua lại với người cùng làm. */
  private work(state: SchoolState, actors: readonly Actor[], rng: Rng): boolean {
    const busy = actors.filter((a) => a.task && a.zone !== 'away' && !a.aboard && (a.route.length === 0 ? a.delay <= 0 : a.rush) && !this.spoken.has(a.personId));
    const lead = busy[Math.floor(rng.next() * busy.length)];
    if (!lead?.task) return false;
    const near = busy.find((a) => a !== lead && a.task === lead.task && a.zone === lead.zone && Math.abs(a.x - lead.x) <= 100 && Math.abs(a.y - lead.y) < 20);
    const find = (id: string | undefined) => state.students.find((s) => s.id === id) ?? state.teachers.find((t) => t.id === id) ?? null;
    const me = find(lead.personId), other = find(near?.personId);
    if (!me) return false;
    const lines = taskScript(state, lead.task, me, other, this.turn++);
    this.begin(lines, [me.id, ...(other && lines.length > 1 ? [other.id] : [])]);
    return lines.length > 0;
  }

  /** Tìm hai người đang rảnh, đứng hoặc ngồi gần nhau, chưa trò chuyện trong giờ nghỉ này. */
  private startChat(state: SchoolState, actors: readonly Actor[], officeId: string | null, rng: Rng): void {
    const free = actors.filter((a) => a.route.length === 0 && a.delay <= 0 && a.zone !== 'away' && !a.aboard && a.frame === null && CHATTY.has(a.pose) && !this.spoken.has(a.personId));
    if (free.length === 0) return;
    const guest = officeId ? free.find((a) => a.kind === 'teacher' && a.zone === `room:${officeId}`) : undefined;
    const people = new Map<string, Student | Teacher>([...state.students, ...state.teachers].map((p) => [p.id, p]));
    // Người được chọn có thể đang đứng một mình, nên thử vài người.
    for (let i = 0; i < (guest ? 1 : 5); i++) if (this.pairUp(state, guest ?? (free[Math.floor(rng.next() * free.length)] as Actor), free, people, guest !== undefined)) return;
  }
  private pairUp(state: SchoolState, lead: Actor, free: readonly Actor[], people: ReadonlyMap<string, Student | Teacher>, guest: boolean): boolean {
    const me = people.get(lead.personId);
    if (!me) return false;
    if (guest && me.kind === 'teacher') { this.begin(officeScript(state, me, this.turn++), [me.id, PRINCIPAL_ID]); return true; }
    const reach = lead.kind === 'teacher' ? 130 : 64;
    const near = free.filter((a) => a !== lead && a.kind === lead.kind && a.zone === lead.zone && Math.hypot(a.x - lead.x, (a.y - lead.y) * 2) <= reach).sort((a, b) => Math.abs(a.x - lead.x) - Math.abs(b.x - lead.x));
    const other = near[0] && people.get(near[0].personId);
    if (!other) return false;
    if (me.kind === 'student' && other.kind === 'student') this.begin(this.freshChat(state, me, other, placeOf(state, lead.zone)), [me.id, other.id]);
    else if (me.kind === 'teacher' && other.kind === 'teacher') this.begin(staffScript(state, me, other, this.turn++), [me.id, other.id]);
    return true;
  }
  /** Thử vài chuyện, chọn chuyện chưa ai nói gần đây. */
  private freshChat(state: SchoolState, a: Student, b: Student, place: ChatPlace | null): Line[] {
    let lines: Line[] = [];
    for (let i = 0; i < 6; i++) {
      lines = chatScript(state, a, b, Math.floor(hashId(a.id, this.turn++) * 40), place);
      if (!this.recent.includes(lines[1]?.text ?? '')) break;
    }
    // Nhớ câu thứ hai vì câu đầu hay có tên người.
    this.recent.push(lines[1]?.text ?? '');
    if (this.recent.length > 60) this.recent.shift();
    return lines;
  }
  private begin(lines: readonly Line[], ids: readonly string[]): void {
    for (const id of ids) this.spoken.add(id);
    if (lines.length > 0) this.chats.push(this.open(lines));
  }
}
