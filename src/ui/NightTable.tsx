import { nursing } from '../engine/maternityCore';
import { useState } from 'react';
import { GAME_CONFIG } from '../config/gameConfig';
import { getSubject } from '../data/subjects';
import { TEAM_DEFS } from '../data/teams';
import { bellsOf } from '../engine/bells';
import { NIGHT_DAYS, NIGHT_PATTERNS, NIGHT_SUBJECTS, closeNight, nightKeen, nightProblem, nightTeachers, nightTitle, setNightTeacher, openNight } from '../engine/night';
import { WEEKDAY_NAMES } from '../engine/scheduler';
import { isActive } from '../engine/teamCore';
import { squadWeek } from '../engine/teamTable';
import { mondayOf, weekdayIndex } from '../engine/timetable';
import { game } from '../state/store';
import type { Grade, NightClass, NightDays, SchoolState, ScoredSubjectId } from '../types';
import { formatMinute } from '../utils/date';
import { formatVND } from '../utils/format';

const GRADES: readonly Grade[] = [10, 11, 12];
const DAYS = 6;
const patternOf = (day: number): NightDays => NIGHT_PATTERNS.find((p) => NIGHT_DAYS[p].days.includes(day)) ?? 't246';
const shortName = (name: string) => name.split(' ').slice(-2).join(' ');
type Pick = { grade: Grade; days: NightDays; open: string | null };

/** Mở một lớp mới vào đúng ô vừa chọn trên bảng. */
function NewNight({ school, grade, days, onDone }: { school: SchoolState; grade: Grade; days: NightDays; onDone: () => void }) {
  const [subject, setSubject] = useState<ScoredSubjectId | null>(null), [paid, setPaid] = useState(true);
  const rows = NIGHT_SUBJECTS.map((id) => { const draft = { subject: id, grade, days, paid }; return { id, problem: nightProblem(school, draft), keen: nightKeen(school, draft), teacher: nightTeachers(school, id, days)[0] }; });
  const chosen = rows.find((r) => r.id === subject);
  const few = chosen && !chosen.problem && chosen.keen < GAME_CONFIG.night.minStudents;
  return (
    <div className="cell-editor">
      <header><h3>Mở lớp tối khối {grade}, {NIGHT_DAYS[days].name}</h3><button type="button" className="btn btn-small" onClick={onDone}>Đóng</button></header>
      <div className="night-subjects" role="group" aria-label="Môn">
        {rows.map(({ id, problem, keen }) => (
          <button key={id} type="button" className={`cell cell-${getSubject(id).field}`} aria-pressed={subject === id} disabled={problem !== null} title={problem ?? undefined} onClick={() => setSubject(id)}>
            <b>{getSubject(id).short}</b><small>{problem ? 'Chưa mở được' : `${keen} em muốn học`}</small>
          </button>
        ))}
      </div>
      <div className="button-row">
        <div className="segmented segmented-wrap" role="group" aria-label="Học phí">
          <button type="button" aria-pressed={paid} onClick={() => setPaid(true)}>{formatVND(GAME_CONFIG.night.fee)} mỗi buổi</button>
          <button type="button" aria-pressed={!paid} onClick={() => setPaid(false)}>Miễn phí</button>
        </div>
        <button type="button" className="btn btn-primary" disabled={!chosen || chosen.problem !== null || few} onClick={() => { if (chosen && game.run((s) => openNight(s, { subject: chosen.id, grade, days, paid }))) onDone(); }}>
          {chosen ? `Mở lớp ${getSubject(chosen.id).name}` : 'Chọn một môn'}
        </button>
        {chosen && <span className="muted">{chosen.problem ?? (few ? `Cần ít nhất ${GAME_CONFIG.night.minStudents} em.` : chosen.teacher ? `${chosen.teacher.fullName} dạy` : '')}</span>}
      </div>
    </div>
  );
}

/** Thông tin một lớp đang dạy. */
function OpenNight({ school, night, onDone }: { school: SchoolState; night: NightClass; onDone: () => void }) {
  const teacher = school.teachers.find((t) => t.id === night.teacherId), room = school.rooms.find((r) => r.id === night.roomId), able = nightTeachers(school, night.subject, night.days, night.id);
  return (
    <div className="cell-editor">
      <header><h3>{nightTitle(night)}</h3><button type="button" className="btn btn-small" onClick={onDone}>Đóng</button></header>
      <dl className="facts">
        <div><dt>Buổi học</dt><dd>{NIGHT_DAYS[night.days].name}, {formatMinute(bellsOf(school).night)}–21:00</dd></div>
        <div><dt>Thầy cô</dt><dd><select aria-label="Người dạy lớp tối" value={teacher?.id ?? ''} onChange={(e) => game.run((s) => setNightTeacher(s, night.id, e.target.value))}>{!able.some((t) => t.id === teacher?.id) && <option value={teacher?.id ?? ''}>{teacher?.fullName ?? 'Chưa có'}</option>}{able.map((t) => <option key={t.id} value={t.id}>{t.fullName}{nursing(t) ? ' (đang nuôi con nhỏ)' : ''}</option>)}</select></dd></div>
        <div><dt>Phòng</dt><dd>{room?.classId ?? 'Chưa xếp'}</dd></div>
        <div><dt>Học sinh</dt><dd>{night.students.length} em, đã học {night.sessions} buổi</dd></div>
        <div><dt>Học phí</dt><dd>{night.paid ? `${formatVND(GAME_CONFIG.night.fee)} mỗi buổi` : 'Miễn phí'}</dd></div>
      </dl>
      <div className="button-row"><button type="button" className="btn" onClick={() => { if (game.run((s) => closeNight(s, night.id))) onDone(); }}>Đóng lớp này</button></div>
    </div>
  );
}

/** Lịch học thêm tối, kẻ như thời khóa biểu: mỗi khối một hàng, mỗi tối một cột, mỗi ô một lớp. */
export function NightTable({ school }: { school: SchoolState }) {
  const [pick, setPick] = useState<Pick | null>(null), today = weekdayIndex(school.date), monday = mondayOf(school.date);
  const teams = school.teams.squads.filter((q) => isActive(q) && q.slots.some((s) => s.half === 'toi'));
  const grades = GRADES.filter((g) => school.students.some((s) => s.classId?.startsWith(String(g))) || school.nightClasses.some((n) => n.grade === g));
  const night = pick?.open ? school.nightClasses.find((n) => n.id === pick.open) : undefined;
  return (
    <>
      <div className="table-scroll">
        <table className="timetable night-table">
          <thead><tr><th>{formatMinute(bellsOf(school).night)}–21:00</th>{WEEKDAY_NAMES.slice(0, DAYS).map((d, i) => <th key={d} className={i === today ? 'is-today' : ''}>{d}</th>)}</tr></thead>
          <tbody>
            {grades.map((grade) => (
              <tr key={grade}>
                <th scope="row">Khối {grade}</th>
                {Array.from({ length: DAYS }, (_, day) => {
                  const days = patternOf(day), list = school.nightClasses.filter((n) => n.grade === grade && n.days === days), adding = pick?.open === null && pick.grade === grade && pick.days === days;
                  return (
                    <td key={day}>
                      {list.map((n) => {
                        const { short, field } = getSubject(n.subject), teacher = school.teachers.find((t) => t.id === n.teacherId), room = school.rooms.find((r) => r.id === n.roomId);
                        return (
                          <button key={n.id} type="button" className={`cell cell-${field}`} aria-pressed={pick?.open === n.id} onClick={() => setPick(pick?.open === n.id ? null : { grade, days, open: n.id })}>
                            <b>{short}</b><small>{teacher ? shortName(teacher.fullName) : 'Thiếu người'}</small><small>P. {room?.classId ?? '?'}, {n.students.length} em</small>
                          </button>
                        );
                      })}
                      {list.length === 0 && <button type="button" className="cell cell-add" aria-pressed={adding} aria-label={`Mở lớp khối ${grade}, ${NIGHT_DAYS[days].name}`} onClick={() => setPick(adding ? null : { grade, days, open: null })}>+</button>}
                    </td>
                  );
                })}
              </tr>
            ))}
            {teams.length > 0 && (
              <tr>
                <th scope="row">Đội tuyển</th>
                {Array.from({ length: DAYS }, (_, day) => (
                  <td key={day}>{teams.flatMap((q) => squadWeek(school, q, monday).filter((w) => w.slot.half === 'toi' && w.slot.day === day).map((w) => <div key={q.id} className={`cell cell-${getSubject(q.subject).field}`}><b>{getSubject(q.subject).short}</b><small>{TEAM_DEFS[q.kind].short}</small><small>{w.room ? w.name : 'Thiếu phòng'}</small></div>))}</td>
                ))}
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {night && <OpenNight school={school} night={night} onDone={() => setPick(null)} />}
      {pick && pick.open === null && <NewNight key={`${pick.grade}${pick.days}`} school={school} grade={pick.grade} days={pick.days} onDone={() => setPick(null)} />}
    </>
  );
}
