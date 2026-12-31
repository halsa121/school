import { useEffect, useRef, useState } from 'react';
import { GAME_CONFIG } from '../config/gameConfig';
import { COMBOS } from '../data/combos';
import { SCORED_SUBJECTS, SUBJECTS, getSubject, getSubjectGroup, isNearGroup } from '../data/subjects';
import { CELLS, TUTOR_DAYS, WEEKDAY_NAMES, allClashes, inWeek, isTutorSlot, slotActive, slotLabel, subjectCounts, swapProblem, swapSuggestions, teacherOptions } from '../engine/scheduler';
import { dayLocked, editAll, editCell, editCombo, editSwap, planRhythm, rhythmOf, slotLocked } from '../engine/timetableEdits';
import { PERIODS_PER_DAY, mondayOf } from '../engine/timetable';
import { WEEKS_AHEAD, weekView, type WeekCell, type WeekDay } from '../engine/weekPlan';
import { game } from '../state/store';
import type { AfternoonMode, ClassId, SchoolState, SubjectId, TimetableCell } from '../types';
import { addDays, formatDate } from '../utils/date';
import { ClassPicker, useClass } from './ClassPicker';
import { examSeason } from '../engine/exams';
import { ExamRooms, ExamSchedule } from './ExamPanel';
import { InfoButton } from './Info';

const MODES: readonly { id: AfternoonMode; label: string }[] = [
  { id: 'tu_do', label: 'Nghỉ chiều' },
  { id: 'chinh_khoa', label: `Phụ đạo ${TUTOR_DAYS.chinh_khoa} buổi` },
  { id: 'tang_cuong', label: `Phụ đạo ${TUTOR_DAYS.tang_cuong} buổi` },
];
const PERIOD_LABEL = ['1', '2', '3', '4', '5', '1', '2', '3'];
const teacherShort = (name: string) => name.split(' ').slice(-2).join(' ');
const dayMonth = (date: string) => formatDate(date).slice(0, 5);

/** Sửa một tiết: đổi môn, đổi người dạy, hoặc đổi chỗ với tiết khác; áp dụng riêng tuần đang xem hoặc từ tuần ấy trở đi. */
function CellEditor({ school, classId, slot, monday, once, onOnce, swapping, onSwap, onClose }: { school: SchoolState; classId: ClassId; slot: number; monday: string; once: boolean; onOnce: (on: boolean) => void; swapping: boolean; onSwap: (on: boolean) => void; onClose: () => void }) {
  const week = once ? monday : undefined, view = inWeek(school, monday), tutor = isTutorSlot(slot);
  const current: TimetableCell = view.timetables[classId]?.[slot] ?? { subject: null, teacherId: null };
  const [draft, setDraft] = useState<TimetableCell>(current);
  const box = useRef<HTMLElement>(null);
  useEffect(() => { void box.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, []);
  const subject = draft.subject && getSubject(draft.subject);
  const options = subject ? teacherOptions(school, classId, slot, subject, week) : [];
  const chosen = options.find((o) => o.teacher.id === draft.teacherId), clash = chosen?.clash ?? null;
  const suggestions = swapSuggestions(school, classId, slot, week, CELLS).filter((s) => !slotLocked(school, monday, s)).slice(0, 4);
  const pickSubject = (id: SubjectId | null) => {
    const best = id ? teacherOptions(school, classId, slot, getSubject(id), week).find((o) => o.clash === null) : undefined;
    setDraft({ subject: id, teacherId: best?.teacher.id ?? null });
  };
  const changed = draft.subject !== current.subject || draft.teacherId !== current.teacherId;
  const save = () => { if (game.run((s) => editCell(s, classId, slot, draft, monday, once))) onClose(); };
  const free = options.filter((o) => o.clash === null).slice(0, 3);
  const list = tutor ? SCORED_SUBJECTS.map((id) => getSubject(id)) : SUBJECTS;
  return (
    <aside className="cell-editor" ref={box} aria-label={`Sửa ${slotLabel(slot)}`}>
      <header><h3>{slotLabel(slot)}, lớp {classId}</h3><button type="button" className="btn btn-small" onClick={onClose}>Đóng ô này</button></header>
      <div className="segmented" role="group" aria-label="Phạm vi thay đổi">
        <button type="button" aria-pressed={once} onClick={() => onOnce(true)}>Riêng tuần {dayMonth(monday)}</button>
        <button type="button" aria-pressed={!once} onClick={() => onOnce(false)}>Từ tuần {dayMonth(monday)} trở đi</button>
      </div>
      <div className="cell-form">
        <label>{tutor ? 'Phụ đạo môn' : 'Môn học'}
          <select value={draft.subject ?? ''} onChange={(e) => pickSubject((e.target.value || null) as SubjectId | null)}>
            <option value="">{tutor ? 'Nghỉ' : 'Tự học'}</option>
            {list.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        {subject && (
          <label>Người dạy
            <select value={draft.teacherId ?? ''} aria-invalid={clash !== null} onChange={(e) => setDraft({ ...draft, teacherId: e.target.value || null })}>
              <option value="">Chưa có ai, tự học</option>
              {options.map((o) => <option key={o.teacher.id} value={o.teacher.id}>{o.teacher.fullName}{o.own ? '' : o.near ? ' (dạy kèm)' : ' (dạy thay)'}{o.clash ? `, bận ${o.clash}` : ''}</option>)}
            </select>
          </label>
        )}
        <button type="button" className="btn btn-small btn-primary" disabled={!changed || clash !== null} onClick={save}>Lưu tiết này</button>
        <button type="button" className={`btn btn-small ${swapping ? 'btn-on' : ''}`} aria-pressed={swapping} onClick={() => onSwap(!swapping)}>{swapping ? 'Đang chọn ô để đổi…' : 'Đổi chỗ với tiết khác'}</button>
      </div>
      {clash && (
        <div className="warn">
          <p><b>Trùng lịch:</b> {chosen?.teacher.fullName} đang dạy {clash.startsWith('1') ? `lớp ${clash}` : clash} đúng tiết này nên chưa lưu được.</p>
          <div className="button-row">
            {free.map((o) => <button key={o.teacher.id} type="button" className="btn btn-small" onClick={() => setDraft({ ...draft, teacherId: o.teacher.id })}>Giao cho {o.teacher.fullName}</button>)}
            {free.length === 0 && <span>Mọi giáo viên của lớp đều bận tiết này. Hãy đổi chỗ với một tiết khác.</span>}
          </div>
        </div>
      )}
      {!clash && suggestions.length > 0 && current.subject && (
        <div className="button-row"><span className="muted">Đổi nhanh, không ai trùng giờ:</span>
          {suggestions.map((s) => { const other = view.timetables[classId]?.[s]?.subject; return <button key={s} type="button" className="btn btn-small" onClick={() => { game.run((st) => editSwap(st, classId, slot, s, monday, once)); onClose(); }}>{slotLabel(s)}{other ? ` (${getSubject(other).short})` : ''}</button>; })}
        </div>
      )}
    </aside>
  );
}

/** Đang thi thì chỉ có lịch thi; còn vài ngày nữa mới thi thì xem được cả hai. */
export function TimetablePanel({ school }: { school: SchoolState }) {
  const exam = examSeason(school), running = exam !== null && school.date >= exam.entry.start, [view, setView] = useState<'hoc' | 'thi' | null>(null);
  if (!exam || school.students.length === 0) return <StudyTable school={school} />;
  const showExam = view === null ? running : view === 'thi';
  return (
    <>
      <div className="segmented" role="group" aria-label="Chọn lịch"><button type="button" aria-pressed={!showExam} onClick={() => setView('hoc')}>Thời khóa biểu</button><button type="button" aria-pressed={showExam} onClick={() => setView('thi')}>Lịch thi</button></div>
      {showExam ? <><div className="exam-title"><h3>{exam.entry.name}</h3><InfoButton page="thi_cuoi_ky" /></div><ExamSchedule school={school} /><h3>Phòng thi</h3><ExamRooms school={school} /></> : <StudyTable school={school} />}
    </>
  );
}

function Cell({ school, classId, cell, past, locked, clash, picked, swapping, week, onPick }: { school: SchoolState; classId: ClassId; cell: WeekCell; past: boolean; locked: boolean; clash: boolean; picked: number | null; swapping: boolean; week: string | undefined; onPick: (slot: number) => void }) {
  const { slot, kind, teacher } = cell, subject = cell.subject && getSubject(cell.subject), tutor = isTutorSlot(slot);
  if (kind === 'chao_co') return <td className="cell-flag"><b>Chào cờ</b></td>;
  if (kind === 'noi_chuyen') return <td className="cell-flag"><b>Nói chuyện 22/12</b><small>Cựu chiến binh</small></td>;
  if (kind === 'sinh_hoat') return <td className="cell-flag"><b>Sinh hoạt lớp</b>{teacher && <small>{teacherShort(teacher.fullName)}</small>}</td>;
  if (kind === 'thi' || kind === 'kiem_tra') return <td className="cell-test"><b>{subject && subject.short}</b><small>{kind === 'thi' ? 'Thi học kỳ' : 'Kiểm tra 45’'}</small></td>;
  if (kind === 'on_thi') return <td><div className={`cell ${past ? 'is-past' : 'is-ahead'} ${subject ? `cell-${subject.field}` : 'cell-rest'}`} title={subject ? `Ôn thi ${subject.name}` : 'Ôn thi'}><b>{subject?.short}</b><small>{teacher ? teacherShort(teacher.fullName) : 'Tự ôn'}</small></div></td>;
  const open = kind !== 'nghi' || (tutor && school.afternoonMode !== 'tu_do');
  if (!open) return <td className="cell-off" aria-label="Nghỉ" />;
  if (locked) return <td><div className={`cell is-past ${subject ? `cell-${subject.field}` : 'cell-rest'}`}><b>{subject ? subject.short : tutor ? 'Nghỉ' : 'Tự học'}</b><small>{teacher ? teacherShort(teacher.fullName) : ''}</small></div></td>;
  const problem = swapping && picked !== null && picked !== slot ? swapProblem(school, classId, picked, slot, week) : null;
  const guest = subject && teacher && teacher.subjectGroup !== subject.group;
  return (
    <td>
      <button type="button" className={`cell ${subject ? `cell-${subject.field}` : tutor ? 'cell-rest' : ''} ${clash || problem ? 'is-clash' : ''} ${swapping && !problem && picked !== slot ? 'is-free' : ''} ${cell.own ? 'is-own' : ''}`} aria-pressed={picked === slot} title={problem ?? (teacher ? `${teacher.fullName}, ${getSubjectGroup(teacher.subjectGroup).name}` : undefined)} onClick={() => onPick(slot)}>
        <b>{subject ? subject.short : tutor ? 'Nghỉ' : 'Tự học'}</b><small>{teacher ? `${teacherShort(teacher.fullName)}${guest ? (isNearGroup(teacher.subjectGroup, subject.group) ? ' (kèm)' : ' (thay)') : ''}` : subject ? 'Thiếu người' : ''}</small>
        {cell.team > 0 && <small className="team-tag">{cell.team} em ở đội tuyển</small>}
      </button>
    </td>
  );
}

function StudyTable({ school }: { school: SchoolState }) {
  const { classId, classes } = useClass(school), now = mondayOf(school.date);
  const [slot, setSlot] = useState<number | null>(null), [swapping, setSwapping] = useState(false), [shift, setShift] = useState(0), [once, setOnce] = useState(false);
  if (!classId) return <p className="panel-intro">Trường chưa có lớp nào đang học nên chưa cần thời khóa biểu.</p>;
  const monday = addDays(now, shift * 7), view = inWeek(school, monday), week = once ? monday : undefined, rhythm = rhythmOf(school), days = weekView(school, classId, monday), cells = view.timetables[classId] ?? [];
  const active = Array.from({ length: CELLS }, (_, i) => i).filter((s) => slotActive(s, view.afternoonMode, view.saturdayMorningClasses));
  const clashes = allClashes(view), bad = new Set(clashes.filter((c) => c.classes.includes(classId)).map((c) => c.slot));
  const idle = active.filter((s) => cells[s]?.subject && !cells[s]?.teacherId).length;
  const rows = Array.from({ length: PERIODS_PER_DAY - 1 }, (_, p) => p).filter((p) => p < 5 || view.afternoonMode !== 'tu_do' || days.some((d) => d.cells[p]?.kind === 'on_thi'));
  const close = () => { setSlot(null); setSwapping(false); };
  const go = (n: number) => { close(); setShift(Math.max(0, Math.min(WEEKS_AHEAD, n))); };
  const pick = (target: number) => {
    if (swapping && slot !== null) {
      if (target !== slot && game.run((s) => editSwap(s, classId, slot, target, monday, once))) close();
      return;
    }
    setSlot(target === slot ? null : target);
  };
  const whole = (d: WeekDay) => d.off !== null;
  /** Mấy ngày nghỉ liền nhau vì cùng một lý do thì gộp chung một ô. */
  const run = (from: number) => { let n = 1; while (days[from + n]?.off === days[from]?.off && from + n < days.length) n++; return n; };
  return (
    <>
      <div className="class-bar">
        <ClassPicker school={school} />
        {school.level >= GAME_CONFIG.combos.minLevel && (
          <label className="combo-pick">Tổ hợp
            <select value={school.combos[classId] ?? ''} onChange={(e) => { const id = COMBOS.find((c) => c.id === e.target.value)?.id; if (id) game.run((s) => editCombo(s, classId, id)); }}>
              {!school.combos[classId] && <option value="">Chưa chọn</option>}
              {COMBOS.map((c) => <option key={c.id} value={c.id}>{c.short}</option>)}
            </select>
          </label>
        )}
        <button type="button" className="btn btn-primary btn-small" onClick={() => { close(); game.run((s) => editAll(s, monday)); }}>Sắp xếp tự động{classes.length > 1 ? ` cho ${classes.length} lớp` : ''}</button>
      </div>
      <div className="week-nav" role="group" aria-label="Chọn tuần">
        <button type="button" className="btn btn-small" aria-label="Tuần trước" disabled={shift === 0} onClick={() => go(shift - 1)}>◀</button>
        <b>{shift === 0 ? 'Tuần này' : shift === 1 ? 'Tuần sau' : 'Tuần'} <span className="num">{dayMonth(monday)} – {dayMonth(addDays(monday, 5))}</span></b>
        <button type="button" className="btn btn-small" aria-label="Tuần sau" disabled={shift === WEEKS_AHEAD} onClick={() => go(shift + 1)}>▶</button>
        {shift > 0 && <button type="button" className="link" onClick={() => go(0)}>Về tuần này</button>}
      </div>
      {(clashes.length > 0 || idle > 0) && <p className="warn">{[clashes.length > 0 ? `${clashes.length} chỗ trùng giờ giáo viên` : '', idle > 0 ? `Lớp ${classId} có ${idle} tiết chưa có người dạy` : ''].filter(Boolean).join('. ')}.</p>}
      <div className="table-scroll">
        <table className="timetable week-table">
          <thead>
            <tr><th>Tiết</th>{days.map((d) => <th key={d.date} className={d.date === school.date ? 'is-today' : dayLocked(school, d.date) ? 'is-past' : ''}>{WEEKDAY_NAMES[d.weekday]} <small className="num">{dayMonth(d.date)}</small></th>)}</tr>
            {days.some((d) => d.notes.length > 0) && <tr className="week-notes"><th scope="row">Ghi chú</th>{days.map((d) => <td key={d.date}>{d.notes.map((n) => <span key={n.text} className={`day-note is-${n.tone}`}>{n.text}</span>)}</td>)}</tr>}
          </thead>
          <tbody>
            {rows.map((p, i) => (
              <tr key={p} className={p === 5 ? 'is-afternoon' : ''}>
                <th scope="row">{p < 5 ? '' : 'Chiều '}{PERIOD_LABEL[p]}</th>
                {days.map((d, n) => (whole(d) ? (i === 0 && days[n - 1]?.off !== d.off ? <td key={d.date} rowSpan={rows.length} colSpan={run(n)} className="cell-off day-off"><b>{d.off}</b></td> : null)
                  : <Cell key={d.date} school={view} past={dayLocked(school, d.date)} locked={dayLocked(school, d.date) || (school.rhythm !== undefined && monday >= school.rhythm.from && p >= 5)} classId={classId} cell={d.cells[p] as WeekCell} clash={bad.has(d.cells[p]?.slot ?? -1)} picked={slot} swapping={swapping} week={week} onPick={pick} />))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {slot !== null && <CellEditor key={`${classId}-${slot}-${monday}-${once}`} school={school} classId={classId} slot={slot} monday={monday} once={once} onOnce={setOnce} swapping={swapping} onSwap={(on) => { setSwapping(on); if (on) document.querySelector('.timetable')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); }} onClose={close} />}
      <section>
        <h3>Buổi chiều và Thứ 7, áp dụng cả trường{school.rhythm ? ` từ ${dayMonth(school.rhythm.from)}` : ''}</h3>
        <div className="mode-row">
          {MODES.map((m) => <button key={m.id} type="button" className={`btn ${rhythm.afternoonMode === m.id ? 'btn-on' : ''}`} aria-pressed={rhythm.afternoonMode === m.id} onClick={() => { close(); game.run((s) => planRhythm(s, { afternoonMode: m.id })); }}>{m.label}</button>)}
        </div>
        <div className="mode-row">
          {[true, false].map((on) => <button key={String(on)} type="button" className={`btn ${rhythm.saturdayMorningClasses === on ? 'btn-on' : ''}`} aria-pressed={rhythm.saturdayMorningClasses === on} onClick={() => { if (rhythm.saturdayMorningClasses !== on) { close(); game.run((s) => planRhythm(s, { saturdayMorningClasses: on })); } }}>{on ? 'Học sáng Thứ 7' : 'Nghỉ Thứ 7'}</button>)}
        </div>
      </section>
      <section>
        <h3>Số tiết mỗi tuần của lớp {classId}</h3>
        <ul className="periods">
          {subjectCounts(school, classId).map(({ subject, count, standard, extra }) => <li key={subject.id} className={count === standard ? '' : count < standard ? 'is-short' : 'is-over'}><span>{subject.name}{extra > 0 && <small className="muted"> +{extra} phụ đạo</small>}</span><b className="num">{count}/{standard}</b></li>)}
        </ul>
      </section>
    </>
  );
}
