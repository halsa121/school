import { useState } from 'react';
import { GRADES, OFFENCES, lessonNote } from '../data/classBook';
import { getSubject } from '../data/subjects';
import { TRAIN_SIGN, leaveSign } from '../data/teams';
import { isCleanWeek, mondayOf, signBooks, signProblem, weekPoints } from '../engine/classBook';
import { WEEKDAY_NAMES } from '../engine/scheduler';
import { game, useGame } from '../state/store';
import type { BookLine, ClassId, SchoolState } from '../types';
import { formatDate } from '../utils/date';
import { formatMark } from '../engine/grades';
import { Modal } from './common';
import { InfoButton } from './Info';

const GRADE_NAME = new Map(GRADES.map((g) => [g.id, g.name]));
const shortName = (name: string) => name.split(' ').slice(-2).join(' ');

function Line({ school, line, first, monday }: { school: SchoolState; line: BookLine; first: number; monday: string }) {
  const period = line.o % 8, teacher = school.teachers.find((t) => t.id === line.gv);
  const named = (line.ten ?? []).flatMap(([id, what]) => { const s = school.students.find((x) => x.id === id); return s ? [{ s, what }] : []; });
  const oral = (line.mieng ?? []).flatMap(([id, mark]) => { const s = school.students.find((x) => x.id === id); return s ? [{ s, mark }] : []; });
  return (
    <tr>
      {first > 0 && <th scope="row" rowSpan={first}>{WEEKDAY_NAMES[Math.floor(line.o / 8)]}</th>}
      <td className="num">{period < 5 ? period + 1 : `C${period - 4}`}</td>
      <td><b>{getSubject(line.mon).short}</b><small className="cell-note">{teacher ? shortName(teacher.fullName) : line.gv ? 'Đã nghỉ dạy' : 'Tự học'}</small></td>
      <td>{line.cp + line.kp === 0 ? 'Đủ' : [line.cp ? `${line.cp} có phép` : '', line.kp ? `${line.kp} không phép` : ''].filter(Boolean).join(', ')}{line.dt && <small className="dt-note">{line.dt[1] > 0 && `${line.dt[1]} ${leaveSign(monday)}`}{line.dt[1] > 0 && line.dt[0] > line.dt[1] && '; '}{line.dt[0] > line.dt[1] && `${line.dt[0] - line.dt[1]} ${TRAIN_SIGN}`}</small>}</td>
      <td><span className={`lesson-grade is-${line.xl}`}>{line.xl}</span> <span className="grade-name">{GRADE_NAME.get(line.xl)}</span></td>
      <td>{lessonNote(line)}{line.p45 && <small className="cell-note">Kiểm tra 45 phút</small>}{line.p15 && <small className="cell-note">Kiểm tra 15 phút</small>}{named.map(({ s, what }) => <button key={s.id} type="button" className="link book-name-tag" onClick={() => game.openPerson(s.id)}>{shortName(s.fullName)} {OFFENCES[what]}</button>)}</td>
      <td>{oral.map(({ s, mark }) => <button key={s.id} type="button" className="link oral-mark" onClick={() => game.openPerson(s.id)}>{shortName(s.fullName)} <b className={mark >= 8 ? 'good-text' : mark < 5 ? 'bad-text' : ''}>{formatMark(mark)}</b></button>)}</td>
    </tr>
  );
}

/** Sổ đầu bài là một cuốn sổ riêng, mở từ phòng học của lớp; gấp sổ thì về lại phòng ấy. */
export function ClassBookModal() {
  const open = useGame((s) => s.classBook), school = useGame((s) => s.school);
  if (!open || !school) return null;
  return (
    <Modal label={`Sổ đầu bài lớp ${open.classId}`} className="modal-wide" onClose={game.closeClassBook}>
      <header className="room-head"><h2>Sổ đầu bài lớp {open.classId}</h2><InfoButton page="lop_so_dau_bai" /></header>
      <ClassBook key={open.classId} school={school} classId={open.classId} />
    </Modal>
  );
}

/** Tuần này và bốn tuần trước, cùng nút ký duyệt cho cả trường. */
function ClassBook({ school, classId }: { school: SchoolState; classId: ClassId }) {
  const weeks = school.classBooks[classId] ?? [], [monday, setMonday] = useState<string | null>(null);
  const week = weeks.find((w) => w.monday === monday) ?? weeks[0], problem = signProblem(school), size = school.students.filter((s) => s.classId === classId).length;
  const days = new Map<number, number>();
  for (const l of week?.lines ?? []) days.set(Math.floor(l.o / 8), (days.get(Math.floor(l.o / 8)) ?? 0) + 1);
  const seen = new Set<number>();
  return (
    <>
      <div className="class-bar">
        <div className="segmented segmented-wrap" role="group" aria-label="Chọn tuần">
          {weeks.map((w) => <button key={w.monday} type="button" aria-pressed={w === week} onClick={() => setMonday(w.monday)}>{w.monday === mondayOf(school.date) ? 'Tuần này' : `Từ ${formatDate(w.monday).slice(0, 5)}`}</button>)}
        </div>
        <button type="button" className="btn btn-primary btn-small" disabled={problem !== null} title={problem ?? undefined} onClick={() => game.run(signBooks)}>Ký duyệt Sổ đầu bài toàn trường</button>
      </div>
      {week ? (
        <>
          <dl className="facts">
            <div><dt>Sĩ số</dt><dd className="num">{size}</dd></div>
            <div><dt>Điểm tuần</dt><dd className="num">{weekPoints(week)}</dd></div>
            <div><dt>Tiết Tốt</dt><dd className="num">{week.lines.filter((l) => l.xl === 'A').length}/{week.lines.length}</dd></div>
            <div><dt>Hiệu trưởng</dt><dd>{school.bookSigned.includes(week.monday) ? 'Đã ký' : 'Chưa ký'}</dd></div>
          </dl>
          {week.monday !== mondayOf(school.date) && isCleanWeek(week) && <p className="good-text"><b>Tuần học Tốt — Sổ đầu bài Sạch</b></p>}
          <div className="table-scroll">
            <table className="class-book">
              <thead><tr><th>Thứ</th><th>Tiết</th><th>Môn</th><th>Vắng</th><th>Xếp loại</th><th>Nhận xét</th><th>Điểm miệng</th></tr></thead>
              <tbody>{week.lines.map((l) => { const day = Math.floor(l.o / 8), first = seen.has(day) ? 0 : days.get(day) ?? 0; seen.add(day); return <Line monday={week.monday} key={l.o} school={school} line={l} first={first} />; })}</tbody>
            </table>
          </div>
        </>
      ) : <p>Sổ còn trắng, hết tiết học đầu tiên sẽ có dòng ghi.</p>}
    </>
  );
}
