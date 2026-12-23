import { useEffect, useRef, useState } from 'react';
import { GAME_CONFIG } from '../config/gameConfig';
import { COMBOS } from '../data/combos';
import { SUBJECTS, getSubject, getSubjectGroup, isNearGroup } from '../data/subjects';
import { CELLS, WEEKDAY_NAMES, allClashes, arrangeTimetables, clashAt, repairTimetables, setCell, setCombo, slotActive, slotLabel, subjectCounts, swapCells, swapProblem, swapSuggestions, teacherOptions } from '../engine/scheduler';
import { FLAG_SLOT, PERIODS_PER_DAY, classHourSlot, slotOf, weekdayIndex } from '../engine/timetable';
import { game } from '../state/store';
import type { AfternoonMode, ClassId, SchoolState, SubjectId, TimetableCell } from '../types';
import { ClassPicker, useClass } from './ClassPicker';
import { examSeason } from '../engine/exams';
import { ExamRooms, ExamSchedule } from './ExamPanel';
import { InfoButton } from './Info';

const MODES: readonly { id: AfternoonMode; label: string }[] = [
  { id: 'chinh_khoa', label: 'Chính khóa' },
  { id: 'tang_cuong', label: 'Tăng cường' },
  { id: 'tu_do', label: 'Tự do' },
];
const PERIOD_LABEL = ['1', '2', '3', '4', '5', '1', '2', '3'];
const teacherShort = (name: string) => name.split(' ').slice(-2).join(' ');

/** Sửa một tiết: đổi môn, đổi người dạy, hoặc đổi chỗ với tiết khác. */
function CellEditor({ school, classId, slot, swapping, onSwap, onClose }: { school: SchoolState; classId: ClassId; slot: number; swapping: boolean; onSwap: (on: boolean) => void; onClose: () => void }) {
  const current: TimetableCell = school.timetables[classId]?.[slot] ?? { subject: null, teacherId: null };
  const [draft, setDraft] = useState<TimetableCell>(current);
  const box = useRef<HTMLElement>(null);
  useEffect(() => { void box.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, []);
  const subject = draft.subject && getSubject(draft.subject);
  const options = subject ? teacherOptions(school, classId, slot, subject) : [];
  const clash = draft.teacherId ? clashAt(school, draft.teacherId, slot, classId) : null;
  const busy = options.find((o) => o.teacher.id === draft.teacherId)?.teacher;
  const suggestions = swapSuggestions(school, classId, slot);
  const pickSubject = (id: SubjectId | null) => {
    const best = id ? teacherOptions(school, classId, slot, getSubject(id)).find((o) => o.clash === null) : undefined;
    setDraft({ subject: id, teacherId: best?.teacher.id ?? null });
  };
  const changed = draft.subject !== current.subject || draft.teacherId !== current.teacherId;
  const save = () => { if (game.run((s) => setCell(s, classId, slot, draft))) onClose(); };
  const free = options.filter((o) => o.clash === null).slice(0, 3);
  return (
    <aside className="cell-editor" ref={box} aria-label={`Sửa ${slotLabel(slot)}`}>
      <header><h3>{slotLabel(slot)}, lớp {classId}</h3><button type="button" className="btn btn-small" onClick={onClose}>Đóng ô này</button></header>
      <div className="cell-form">
        <label>Môn học
          <select value={draft.subject ?? ''} onChange={(e) => pickSubject((e.target.value || null) as SubjectId | null)}>
            <option value="">Tự học</option>
            {SUBJECTS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        {subject && (
          <label>Người dạy
            <select value={draft.teacherId ?? ''} aria-invalid={clash !== null} onChange={(e) => setDraft({ ...draft, teacherId: e.target.value || null })}>
              <option value="">Chưa có ai, tự học</option>
              {options.map((o) => <option key={o.teacher.id} value={o.teacher.id}>{o.teacher.fullName}{o.own ? '' : o.near ? ' (dạy kèm)' : ' (dạy thay)'}{o.clash ? `, trùng lớp ${o.clash}` : ''}</option>)}
            </select>
          </label>
        )}
        <button type="button" className="btn btn-small btn-primary" disabled={!changed || clash !== null} onClick={save}>Lưu tiết này</button>
        <button type="button" className={`btn btn-small ${swapping ? 'btn-on' : ''}`} aria-pressed={swapping} onClick={() => onSwap(!swapping)}>{swapping ? 'Đang chọn ô để đổi…' : 'Đổi chỗ với tiết khác'}</button>
      </div>
      {clash && (
        <div className="warn">
          <p><b>Trùng lịch:</b> {busy?.fullName} đang dạy lớp {clash} đúng tiết này nên chưa lưu được.</p>
          <div className="button-row">
            {free.map((o) => <button key={o.teacher.id} type="button" className="btn btn-small" onClick={() => setDraft({ ...draft, teacherId: o.teacher.id })}>Giao cho {o.teacher.fullName}</button>)}
            {free.length === 0 && <span>Mọi giáo viên của lớp đều bận tiết này. Hãy đổi chỗ với một tiết khác.</span>}
          </div>
        </div>
      )}
      {!clash && suggestions.length > 0 && current.subject && (
        <div className="button-row"><span className="muted">Đổi nhanh, không ai trùng giờ:</span>
          {suggestions.map((s) => { const other = school.timetables[classId]?.[s]?.subject; return <button key={s} type="button" className="btn btn-small" onClick={() => { game.run((st) => swapCells(st, classId, slot, s)); onClose(); }}>{slotLabel(s)}{other ? ` (${getSubject(other).short})` : ''}</button>; })}
        </div>
      )}
    </aside>
  );
}

/** Đang thi thì chỉ có lịch thi; còn vài ngày nữa mới thi thì xem được cả hai. */
export function TimetablePanel({ school }: { school: SchoolState }) {
  const exam = examSeason(school), running = exam !== null && school.date >= exam.entry.start, [view, setView] = useState<'hoc' | 'thi'>('hoc');
  if (!exam || school.students.length === 0) return <StudyTable school={school} />;
  const showExam = running || view === 'thi';
  return (
    <>
      {!running && <div className="segmented" role="group" aria-label="Chọn lịch"><button type="button" aria-pressed={!showExam} onClick={() => setView('hoc')}>Thời khóa biểu</button><button type="button" aria-pressed={showExam} onClick={() => setView('thi')}>Lịch thi</button></div>}
      {showExam ? <><div className="exam-title"><h3>{exam.entry.name}</h3><InfoButton page="thi_cuoi_ky" /></div><ExamSchedule school={school} /><h3>Phòng thi</h3><ExamRooms school={school} /></> : <StudyTable school={school} />}
    </>
  );
}

function StudyTable({ school }: { school: SchoolState }) {
  const { classId, classes } = useClass(school);
  const [slot, setSlot] = useState<number | null>(null);
  const [swapping, setSwapping] = useState(false);
  const setSchedule = (patch: Partial<Pick<SchoolState, 'afternoonMode' | 'saturdayMorningClasses'>>, message: string) => game.run((s) => ({ state: repairTimetables({ ...s, ...patch }), ok: true, message }));
  if (!classId) return <p className="panel-intro">Trường chưa có lớp nào đang học nên chưa cần thời khóa biểu.</p>;
  const cells = school.timetables[classId] ?? [];
  const active = Array.from({ length: CELLS }, (_, i) => i).filter((s) => slotActive(s, school.afternoonMode, school.saturdayMorningClasses));
  const activeSet = new Set(active), classHour = classHourSlot(school);
  const days = school.saturdayMorningClasses ? 6 : 5;
  const rows = Array.from({ length: PERIODS_PER_DAY }, (_, p) => p).filter((p) => Array.from({ length: days }, (_, d) => slotOf(d, p)).some((s) => activeSet.has(s) || s === FLAG_SLOT || s === classHour));
  const clashes = allClashes(school), bad = new Set(clashes.filter((c) => c.classes.includes(classId)).map((c) => c.slot));
  const idle = active.filter((s) => cells[s]?.subject && !cells[s]?.teacherId).length;
  const today = weekdayIndex(school.date);
  const pick = (target: number) => {
    if (swapping && slot !== null) {
      if (target !== slot && game.run((s) => swapCells(s, classId, slot, target))) { setSlot(null); setSwapping(false); }
      return;
    }
    setSlot(target === slot ? null : target);
  };
  return (
    <>
      <div className="class-bar">
        <ClassPicker school={school} />
        {school.level >= GAME_CONFIG.combos.minLevel && (
          <label className="combo-pick">Tổ hợp
            <select value={school.combos[classId] ?? ''} onChange={(e) => { const id = COMBOS.find((c) => c.id === e.target.value)?.id; if (id) game.run((s) => setCombo(s, classId, id)); }}>
              {!school.combos[classId] && <option value="">Chưa chọn</option>}
              {COMBOS.map((c) => <option key={c.id} value={c.id}>{c.short}</option>)}
            </select>
          </label>
        )}
        <button type="button" className="btn btn-small" onClick={() => game.openClassTab('so_dau_bai')}>Xem Sổ đầu bài</button>
        <button type="button" className="btn btn-primary btn-small" onClick={() => { setSlot(null); setSwapping(false); game.run(arrangeTimetables); }}>Sắp xếp tự động không trùng lịch{classes.length > 1 ? ` cho ${classes.length} lớp` : ''}</button>
      </div>
      {(clashes.length > 0 || idle > 0) && <p className="warn">{[clashes.length > 0 ? `${clashes.length} chỗ trùng giờ giáo viên` : '', idle > 0 ? `Lớp ${classId} có ${idle} tiết chưa có người dạy` : ''].filter(Boolean).join('. ')}.</p>}
      <div className="table-scroll">
        <table className="timetable">
          <thead><tr><th>Tiết</th>{WEEKDAY_NAMES.slice(0, days).map((d, i) => <th key={d} className={i === today ? 'is-today' : ''}>{d}</th>)}</tr></thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p} className={p === 5 ? 'is-afternoon' : ''}>
                <th scope="row">{p < 5 ? '' : 'Chiều '}{PERIOD_LABEL[p]}</th>
                {Array.from({ length: days }, (_, d) => {
                  const s = slotOf(d, p), c = cells[s];
                  if (s === FLAG_SLOT) return <td key={d} className="cell-flag"><b>Chào cờ</b></td>;
                  if (s === classHour) return <td key={d} className="cell-flag"><b>Sinh hoạt lớp</b></td>;
                  if (!activeSet.has(s) || !c) return <td key={d} className="cell-off" aria-label="Nghỉ" />;
                  const teacher = school.teachers.find((t) => t.id === c.teacherId), subject = c.subject && getSubject(c.subject);
                  const problem = swapping && slot !== null && slot !== s ? swapProblem(school, classId, slot, s) : null;
                  const guest = subject && teacher && teacher.subjectGroup !== subject.group;
                  return (
                    <td key={d}>
                      <button type="button" className={`cell ${subject ? `cell-${subject.field}` : ''} ${bad.has(s) || problem ? 'is-clash' : ''} ${swapping && !problem && slot !== s ? 'is-free' : ''}`} aria-pressed={slot === s} title={problem ?? (teacher ? `${teacher.fullName}, ${getSubjectGroup(teacher.subjectGroup).name}` : undefined)} onClick={() => pick(s)}>
                        <b>{subject ? subject.short : 'Tự học'}</b><small>{teacher ? `${teacherShort(teacher.fullName)}${guest ? (isNearGroup(teacher.subjectGroup, subject.group) ? ' (kèm)' : ' (thay)') : ''}` : subject ? 'Thiếu người' : ''}</small>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {slot !== null && <CellEditor key={`${classId}-${slot}`} school={school} classId={classId} slot={slot} swapping={swapping} onSwap={(on) => { setSwapping(on); if (on) document.querySelector('.timetable')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); }} onClose={() => { setSlot(null); setSwapping(false); }} />}
      <section>
        <h3>Số tiết mỗi tuần của lớp {classId}</h3>
        <ul className="periods">
          {subjectCounts(school, classId).map(({ subject, count, standard }) => <li key={subject.id} className={count === standard ? '' : count < standard ? 'is-short' : 'is-over'}><span>{subject.name}</span><b className="num">{count}/{standard}</b></li>)}
        </ul>
      </section>
      <section>
        <h3>Buổi chiều và Thứ 7, áp dụng cả trường</h3>
        <div className="mode-row">
          {MODES.map((m) => (
            <button key={m.id} type="button" className={`btn ${school.afternoonMode === m.id ? 'btn-on' : ''}`} aria-pressed={school.afternoonMode === m.id} onClick={() => { setSlot(null); setSchedule({ afternoonMode: m.id }, `Buổi chiều chuyển sang chế độ ${m.label.toLowerCase()}.`); }}>
              Chiều {m.label.toLowerCase()}
            </button>
          ))}
        </div>
        <p>{school.saturdayMorningClasses ? 'Đang học bổ trợ sáng Thứ 7.' : 'Sáng Thứ 7 đang nghỉ.'} <button type="button" className="link" onClick={() => game.openClassTab('noi_quy')}>Mở bảng Nội quy</button></p>
      </section>
    </>
  );
}
