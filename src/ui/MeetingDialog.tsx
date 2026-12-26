import { getFamilyBackground } from '../data/families';
import { getConcern } from '../data/meeting';
import { formatMark, standingOf } from '../engine/grades';
import { closeMeeting, fillMeeting, replyMeeting, replyValue, speakerText } from '../engine/meeting';
import { principalLook } from '../engine/principal';
import { adultLook } from '../engine/traffic';
import { game } from '../state/store';
import type { SchoolState } from '../types';
import { formatVND } from '../utils/format';
import { Modal, Portrait } from './common';

const signed = (n: number) => `${n >= 0 ? '+' : '−'}${String(Math.round(Math.abs(n) * 10) / 10).replace('.', ',')}`;
const parentName = (id: string, child: string) => `${adultLook(id).gender === 'nam' ? 'Ba' : 'Mẹ'} của ${child}`;

/** Câu phụ huynh đáp lại trước khi ra về, lấy đúng theo lời Hiệu trưởng vừa nói. */
const farewell = (school: SchoolState): string => {
  const last = school.meeting?.speakers.at(-1), student = school.students.find((s) => s.id === last?.studentId), reply = last && getConcern(last.concern).replies.find((r) => r.id === last.replyId);
  return student && reply ? `“${fillMeeting(school, student, reply.answer)}”` : 'Phụ huynh bắt tay, chào ra về.';
};

/** Họp phụ huynh cuối học kỳ: từng phụ huynh phát biểu, Hiệu trưởng chọn cách trả lời. */
export function MeetingDialog({ school }: { school: SchoolState }) {
  const { meeting } = school;
  if (!meeting) return null;
  const at = meeting.speakers.findIndex((s) => s.replyId === null);
  const term = meeting.term === 1 ? 'cuối Học kỳ I' : 'cuối năm học';
  if (at < 0) return (
    <Modal key="xong" label={meeting.office ? 'Tiễn phụ huynh' : 'Kết thúc họp phụ huynh'} className="event-modal">
      <h2>{meeting.office ? 'Phụ huynh đứng dậy chào' : 'Phụ huynh ra về'}</h2>
      <p className="event-text">{meeting.office ? farewell(school) : meeting.reputation >= 0.6 ? 'Nhiều người còn đứng lại ngoài hành lang nói chuyện, ai cũng cười.' : meeting.reputation >= 0 ? 'Buổi họp kết thúc đúng giờ, vài người gật đầu chào.' : 'Phòng họp vắng nhanh hơn thường lệ. Có tiếng thở dài ở cuối dãy.'}</p>
      <dl className="ledger">
        <div className={meeting.reputation >= 0 ? 'ok' : 'no'}><dt>Uy tín</dt><dd className="num">{signed(meeting.reputation)}</dd></div>
      </dl>
      <button type="button" className="btn btn-primary btn-big" autoFocus onClick={() => game.run(closeMeeting)}>{meeting.office ? 'Tiễn ra cửa' : 'Kết thúc buổi họp'}</button>
    </Modal>
  );
  const speaker = meeting.speakers[at], student = school.students.find((s) => s.id === speaker?.studentId);
  if (!speaker || !student) return null;
  const concern = getConcern(speaker.concern), before = at > 0 ? meeting.speakers[at - 1] : undefined, beforeStudent = school.students.find((s) => s.id === before?.studentId);
  const answered = before && getConcern(before.concern).replies.find((r) => r.id === before.replyId);
  return (
    <Modal key={at} label={meeting.office ? 'Tiếp phụ huynh' : 'Họp phụ huynh'} className="event-modal meeting-modal">
      <p className="muted">{meeting.office ? 'Phòng Hiệu trưởng, phụ huynh xin gặp riêng' : `Họp phụ huynh ${term}, người thứ ${at + 1} trên ${meeting.speakers.length}`}</p>
      {answered && beforeStudent && <p className="notice meeting-before"><Portrait look={adultLook(beforeStudent.id)} scale={1} crop="head" expression={answered.reputation >= 0 ? 'vui' : 'buon'} /><span>{fillMeeting(school, beforeStudent, answered.answer)}</span></p>}
      <header className="event-head">
        <div className="event-people"><figure><Portrait look={adultLook(student.id)} scale={2} anim="talk" expression={concern.mood} /><figcaption>{parentName(student.id, student.fullName.split(' ').slice(-1)[0] ?? '')}</figcaption></figure></div>
        <div>
          <h2>{parentName(student.id, student.fullName)}</h2>
          <p className="muted">Lớp {student.classId}, trung bình {formatMark(standingOf(student).average)}. {getFamilyBackground(student.family.backgroundId).label}: {student.family.detail.toLowerCase()}.</p>
          <p className="event-text meeting-quote">{speakerText(school, speaker, student)}</p>
        </div>
      </header>
      <div className="meeting-host"><Portrait look={principalLook(school.principal)} scale={1} crop="head" /><b>Hiệu trưởng trả lời</b></div>
      <div className="choices">
        {concern.replies.map((r) => {
          const value = replyValue(school, student, r);
          return (
            <button key={r.id} type="button" className="btn choice" onClick={() => game.run((s) => replyMeeting(s, r.id))}>
              <span className="meeting-line">{fillMeeting(school, student, r.text)}</span>
              <span className="choice-effects">
                {value.fit && <span className={value.fit === 'hop' ? 'good' : 'bad'}>{value.fit === 'hop' ? 'Hợp ý gia đình này' : 'Gia đình này khó ưng'}</span>}
                {r.fund !== undefined && <span className={r.fund > 0 ? 'good' : 'bad'}>Quỹ {r.fund > 0 ? '+' : ''}{formatVND(r.fund)}</span>}
                {r.tutor ? <span className="good">Kéo môn yếu của em</span> : null}
                {r.drive ? <span className={r.drive > 0 ? 'good' : 'bad'}>Em {r.drive > 0 ? 'hăng hái hơn' : 'buồn'} {Math.abs(r.drive)} ngày</span> : null}
              </span>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
