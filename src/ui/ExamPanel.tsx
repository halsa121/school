import { useState } from 'react';
import { getSubject } from '../data/subjects';
import { bellsFor } from '../engine/bells';
import { EXAM_MODES, closeExamPlan, examLocked, examRooms, examSeason, modeOf, setExamMode, setProctor, splitGrades } from '../engine/exams';
import { game } from '../state/store';
import type { SchoolState } from '../types';
import { formatDate, formatMinute, weekdayName } from '../utils/date';
import { Modal } from './common';
import { InfoButton } from './Info';

/** Lịch thi cuối kỳ: mỗi sáng nhiều nhất hai môn, chiều nghỉ. */
export function ExamSchedule({ school }: { school: SchoolState }) {
  const exam = examSeason(school);
  if (!exam) return null;
  return (
    <div className="table-scroll">
      <table className="timetable exam-table">
        <thead><tr><th>Ngày thi</th><th>Môn thứ nhất</th><th>Môn thứ hai</th><th>Buổi chiều</th></tr></thead>
        <tbody>
          {exam.days.map(({ date, papers }) => {
            const { morning } = bellsFor(school.place, date);
            return (
              <tr key={date} className={date === school.date ? 'is-now' : date < school.date ? 'is-past' : ''}>
                <th scope="row" className={date === school.date ? 'is-today' : ''}>{weekdayName(date)}<small>{formatDate(date).slice(0, 5)}</small></th>
                {[0, 1].map((i) => { const id = papers[i], time = morning[i]; return id && time ? <td key={i} className={`cell-${getSubject(id).field}`}><b>{getSubject(id).name}</b><small className="num">{formatMinute(time[0])} – {formatMinute(time[1])}</small></td> : <td key={i} className="cell-off">Nghỉ</td>; })}
                <td className="cell-off">Nghỉ</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Danh sách phòng thi: chọn cách chia từng khối, xem ai ngồi phòng nào, ai coi thi. */
export function ExamRooms({ school }: { school: SchoolState }) {
  const rooms = examRooms(school), split = splitGrades(school), locked = examLocked(school);
  const grades = [...new Set(rooms.map((r) => r.grade))], [grade, setGrade] = useState(split[0] ?? grades[0] ?? 10), [at, setAt] = useState(0);
  const mine = rooms.filter((r) => r.grade === grade), here = mine[Math.min(at, mine.length - 1)], mode = modeOf(school, grade);
  if (!here) return null;
  return (
    <div className="exam-rooms">
      {grades.length > 1 && <div className="segmented" role="group" aria-label="Chọn khối">{grades.map((g) => <button key={g} type="button" aria-pressed={g === grade} onClick={() => { setGrade(g); setAt(0); }}>Khối {g}</button>)}</div>}
      {split.includes(grade) && (
        <div className="exam-modes" role="group" aria-label={`Cách chia phòng khối ${grade}`}>
          {EXAM_MODES.map((m) => <button key={m.id} type="button" className={`btn choice ${mode === m.id ? 'btn-on' : ''}`} aria-pressed={mode === m.id} disabled={locked && mode !== m.id} onClick={() => { if (mode !== m.id) game.run((s) => setExamMode(s, grade, m.id)); }}><span>{m.name}</span><small>{m.effect}</small></button>)}
        </div>
      )}
      <div className="class-bar">
        <div className="segmented segmented-wrap" role="group" aria-label="Chọn phòng thi">{mine.map((r, i) => <button key={r.room.id} type="button" aria-pressed={r === here} onClick={() => setAt(i)}>Phòng {r.order}</button>)}</div>
        <label className="combo-pick">Coi thi
          <select value={here.proctor?.id ?? ''} disabled={locked} onChange={(e) => game.run((s) => setProctor(s, here.room.id, e.target.value))}>
            {!here.proctor && <option value="">Thiếu người coi</option>}
            {school.teachers.map((t) => <option key={t.id} value={t.id}>{t.fullName}</option>)}
          </select>
        </label>
      </div>
      <div className="table-scroll exam-list">
        <table>
          <thead><tr><th>Số báo danh</th><th>Họ tên</th><th>Lớp</th></tr></thead>
          <tbody>{here.list.map(({ student, code }) => <tr key={student.id}><td className="num">{code}</td><td>{student.fullName}</td><td>{student.classId}</td></tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}

/** Hộp thoại chốt phòng thi, mở trước ngày thi ba hôm khi có khối từ hai lớp trở lên. */
export function ExamRoomsDialog({ school }: { school: SchoolState }) {
  const exam = examSeason(school);
  if (!exam) return null;
  return (
    <Modal label="Chia phòng thi" className="event-modal exam-modal">
      <header className="room-head exam-head"><h2>Chia phòng thi</h2><InfoButton page="thi_cuoi_ky" /></header>
      <p className="muted">{exam.entry.name}, từ {formatDate(exam.entry.start)} đến {formatDate(exam.entry.end)}, phòng học của các lớp dùng làm phòng thi.</p>
      <ExamRooms school={school} />
      <button type="button" className="btn btn-primary btn-big" onClick={() => game.run(closeExamPlan)}>Chốt phòng thi</button>
    </Modal>
  );
}
