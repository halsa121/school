import { useEffect, useRef, useState } from 'react';
import { getSubject } from '../data/subjects';
import { groupByClass } from '../engine/classLife';
import { todayKind } from '../engine/dayEngine';
import { chatScript, encourageScript, lessonScript, teacherCall, type Line } from '../engine/dialogue';
import { isAbsent } from '../engine/learning';
import { PRINCIPAL_ID, principalLook } from '../engine/principal';
import { lessonsAt, periodAt } from '../engine/timetable';
import { game, getStore, useGame, type DialogueRequest } from '../state/store';
import type { Appearance, SchoolState } from '../types';
import { Modal, Portrait } from './common';

interface Script { title: string; note: string; lines: readonly Line[]; done: string }

/** Soạn đoạn thoại từ tình hình thật lúc bấm nút. */
export function writeDialogue(school: SchoolState, minute: number, request: DialogueRequest): Script | null {
  if (request.kind === 'du_gio') {
    const period = periodAt(minute, todayKind(school)), lesson = period === null ? undefined : lessonsAt(school, school.date, period).find((l) => l.classId === request.classId);
    if (period === null || !lesson) return null;
    const mates = (groupByClass(school.students).get(lesson.classId) ?? []).filter((s) => !isAbsent(school, s)), { lecture, lines } = lessonScript(school, lesson, period, mates);
    return { title: `Dự giờ lớp ${lesson.classId}`, note: `${getSubject(lesson.subject.id).name}: ${lecture.title}. ${lesson.teacher ? `${teacherCall(lesson.teacher)} đứng lớp` : 'Lớp tự học'}`, lines, done: 'Hết giờ dự' };
  }
  if (request.kind === 'tro_chuyen') {
    const student = school.students.find((s) => s.id === request.studentId);
    return student ? { title: `Trò chuyện với ${student.fullName}`, note: 'Trong phòng Hiệu trưởng, ấm trà còn nóng', lines: encourageScript(school, student), done: 'Tiễn em ra cửa' } : null;
  }
  if (request.kind === 'hang_quan') return null;
  const [a, b] = request.ids.map((id) => school.students.find((s) => s.id === id));
  return a && b ? { title: 'Nghe các em trò chuyện', note: `${a.fullName} và ${b.fullName}, lớp ${a.classId ?? ''}`, lines: chatScript(school, a, b, request.turn), done: 'Đi tiếp' } : null;
}

/** Hộp thoại đọc từng câu: người đang nói hiện chân dung, câu cũ vẫn nằm phía trên để xem lại. */
export function DialogueModal() {
  const request = useGame((s) => s.dialogue), school = useGame((s) => s.school);
  const [script] = useState(() => (school && request ? writeDialogue(school, getStore().minute, request) : null));
  const [at, setAt] = useState(0);
  const log = useRef<HTMLOListElement>(null);
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [at]);
  const close = () => game.openDialogue(null);
  if (!school || !script || script.lines.length === 0) return (
    <Modal label="Không có gì để nghe" onClose={close} className="talk-modal"><p>{script ? 'Lớp đang thiếu người dạy nên các em tự học, trong phòng chỉ có tiếng lật vở.' : 'Tiết học vừa hết, hẹn lần sau.'}</p></Modal>
  );
  const people = new Map<string, { name: string; look: Appearance; role: string }>([
    ...school.students.map((s) => [s.id, { name: s.fullName, look: s.appearance, role: `Lớp ${s.classId ?? ''}` }] as const),
    ...school.teachers.map((t) => [t.id, { name: teacherCall(t), look: t.appearance, role: 'Giáo viên' }] as const),
    [PRINCIPAL_ID, { name: 'Hiệu trưởng', look: principalLook(school.principal), role: school.name }] as const,
  ]);
  const line = script.lines[at] as Line, last = at >= script.lines.length - 1, first = script.lines[0]?.speakerId;
  return (
    <Modal label={script.title} onClose={close} className="talk-modal">
      <header><h2>{script.title}</h2><p className="muted">{script.note}</p></header>
      <ol className="talk-log" ref={log} aria-live="polite">
        {script.lines.slice(0, at + 1).map((l, i) => {
          const who = people.get(l.speakerId);
          return (
            <li key={i} className={`${l.speakerId === first ? 'talk-left' : 'talk-right'} ${i === at ? 'is-now' : ''}`}>
              {who && <Portrait look={who.look} scale={2} crop="head" {...(i === at ? { anim: 'talk' as const } : {})} />}
              <div><b>{who?.name}{l.whisper ? ' (nói thầm)' : ''}</b><p className={l.whisper ? 'talk-whisper' : ''}>{l.text}</p></div>
            </li>
          );
        })}
      </ol>
      <footer className="talk-foot">
        <span className="muted num">{at + 1}/{script.lines.length}</span>
        {!last && <button type="button" className="btn btn-small" onClick={() => setAt(script.lines.length - 1)}>Đọc hết</button>}
        <button type="button" className="btn btn-primary" autoFocus onClick={() => (last ? close() : setAt(at + 1))}>{last ? script.done : 'Nghe tiếp'}</button>
      </footer>
      <span className="visually-hidden">{people.get(line.speakerId)?.name} đang nói</span>
    </Modal>
  );
}
