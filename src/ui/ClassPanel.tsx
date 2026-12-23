import { useRef, useState, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { GAME_CONFIG } from '../config/gameConfig';
import { CLUBS, OFFICER_ROLES, RULES, SPEECH_TOPICS } from '../data/classLife';
import { getConcern } from '../data/meeting';
import { appointOfficer, arrangeSeats, chooseSpeech, activeSpeech, classmates, clubMembers, electOfficers, fitLabel, FRONT_SEATS, inConflict, officerFit, rulesProblem, setRules, swapSeats, toggleClub } from '../engine/classLife';
import { mondayOf, weekOf, weekPoints } from '../engine/classBook';
import { RANK_LABEL, formatMark, standingOf } from '../engine/grades';
import { concernsOf, fillMeeting, speakerText } from '../engine/meeting';
import { game, useGame, type ClassTab } from '../state/store';
import type { ClassId, RuleId, SchoolState, Student } from '../types';
import { formatDate } from '../utils/date';
import { ClassBook } from './ClassBook';
import { ClassPicker, useClass } from './ClassPicker';
import { PolicyList } from './PolicyList';
import { UnionPanel } from './UnionPanel';
import { Portrait } from './common';
import { RelationMap } from './RelationMap';

const TABS: readonly { id: ClassTab; label: string }[] = [
  { id: 'cho_ngoi', label: 'Chỗ ngồi' },
  { id: 'can_su', label: 'Cán sự' },
  { id: 'quan_he', label: 'Quan hệ' },
  { id: 'so_dau_bai', label: 'Sổ đầu bài' },
  { id: 'thi_dua', label: 'Thi đua' },
  { id: 'doan', label: 'Đoàn, lao động' },
  { id: 'phu_huynh', label: 'Phụ huynh' },
  { id: 'noi_quy', label: 'Nội quy' },
  { id: 'nhom', label: 'Nhóm chiều' },
];
const shortName = (name: string) => name.split(' ').slice(-2).join(' ');
const PER_ROW = 8;

// ---------------------------------------------------------------------------
// Sơ đồ chỗ ngồi
// ---------------------------------------------------------------------------

function SeatingPlan({ school, classId, classes }: { school: SchoolState; classId: ClassId; classes: ClassId[] }) {
  const mates = classmates(school, classId), byId = new Map(mates.map((s) => [s.id, s]));
  const seats = school.seating[classId] ?? [];
  const [picked, setPicked] = useState<number | null>(null);
  const [drag, setDrag] = useState<{ from: number; x: number; y: number; over: number | null } | null>(null);
  const press = useRef<{ seat: number; x: number; y: number; moved: boolean } | null>(null);
  const at = (seat: number): Student | undefined => byId.get(seats[seat] ?? '');

  const seatUnder = (x: number, y: number): number | null => {
    const node = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-seat]');
    return node ? Number(node.dataset.seat) : null;
  };
  const move = (from: number, to: number) => { setPicked(null); if (from !== to) game.run((s) => swapSeats(s, classId, from, to)); };
  const onDown = (seat: number) => (e: PointerEvent<HTMLButtonElement>) => {
    if (!at(seat) && picked === null) return;
    press.current = { seat, x: e.clientX, y: e.clientY, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: PointerEvent) => {
    const p = press.current;
    if (!p || !at(p.seat)) return;
    if (!p.moved && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 6) return;
    p.moved = true;
    setDrag({ from: p.seat, x: e.clientX, y: e.clientY, over: seatUnder(e.clientX, e.clientY) });
  };
  const onUp = (e: PointerEvent) => {
    const p = press.current;
    press.current = null;
    setDrag(null);
    if (!p?.moved) return;
    const to = seatUnder(e.clientX, e.clientY);
    if (to !== null) move(p.seat, to);
  };
  const onClick = (seat: number) => {
    if (picked === null) { if (at(seat)) setPicked(seat); } else move(picked, seat);
  };
  const chosen = picked === null ? undefined : at(picked);
  const conflicts = Array.from({ length: seats.length / 2 }, (_, d) => [at(d * 2), at(d * 2 + 1)] as const).filter(([a, b]) => a && b && inConflict(a, b)).length;

  return (
    <>
      <div className="table-tools">
        <p className="grow">{chosen ? <>Đang cầm <b>{chosen.fullName}</b></> : `${mates.length} học sinh`}</p>
        <button type="button" className="btn btn-small btn-primary" onClick={() => game.run((s) => arrangeSeats(s, [classId]))}>Sắp xếp tự động thông minh</button>
        {classes.length > 1 && <button type="button" className="btn btn-small" onClick={() => game.run((s) => arrangeSeats(s, classes))}>Xếp cho cả {classes.length} lớp</button>}
      </div>
      <div className="seating">
        <div className="seat-board">Bảng</div>
        <ol className="desks">
          {Array.from({ length: seats.length / 2 }, (_, desk) => {
            const pair = [desk * 2, desk * 2 + 1], [a, b] = pair.map(at);
            const angry = Boolean(a && b && inConflict(a, b));
            const helping = a && b && !angry && Math.abs(standingOf(a).average - standingOf(b).average) >= 1.2;
            return (
              <li key={desk} className={`desk ${angry ? 'is-angry' : helping ? 'is-helping' : ''} ${desk * 2 < FRONT_SEATS ? 'is-front' : ''}`}>
                {pair.map((seat) => {
                  const s = at(seat);
                  return (
                    <button
                      key={seat} type="button" data-seat={seat} aria-pressed={picked === seat}
                      className={`desk-seat ${drag?.from === seat ? 'is-lifted' : ''} ${drag?.over === seat && drag.from !== seat ? 'is-over' : ''}`}
                      aria-label={`${s ? s.fullName : 'Chỗ trống'}, dãy ${(desk % (PER_ROW / 2)) + 1}, bàn ${Math.floor(desk / (PER_ROW / 2)) + 1}`}
                      onPointerDown={onDown(seat)} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => { press.current = null; setDrag(null); }} onClick={() => onClick(seat)}
                    >
                      {s ? <><Portrait look={s.appearance} scale={2} crop="head" expression={angry ? 'gian' : 'binh_thuong'} /><span>{shortName(s.fullName)}</span><small className="num">{formatMark(standingOf(s).average)}</small></> : <span className="seat-empty">Trống</span>}
                    </button>
                  );
                })}
                {(angry || helping) && <em>{angry ? 'Xích mích' : 'Kèm nhau học'}</em>}
              </li>
            );
          })}
        </ol>
      </div>
      {drag && at(drag.from) && createPortal(<div className="drag-ghost" style={{ left: drag.x, top: drag.y }}><Portrait look={(at(drag.from) as Student).appearance} scale={2} crop="head" /></div>, document.body)}
      {conflicts > 0 && <p className="warn">{conflicts} bàn có hai bạn đang xích mích.</p>}
    </>
  );
}

// ---------------------------------------------------------------------------
// Ban cán sự
// ---------------------------------------------------------------------------

function OfficersPanel({ school, classId, classes }: { school: SchoolState; classId: ClassId; classes: ClassId[] }) {
  const mates = classmates(school, classId), officers = school.officers[classId] ?? {};
  return (
    <>
      <div className="table-tools">
        <button type="button" className="btn btn-small btn-primary" onClick={() => game.run((s) => electOfficers(s, [classId]))}>Cho lớp bầu ban cán sự</button>
        {classes.length > 1 && <button type="button" className="btn btn-small" onClick={() => game.run((s) => electOfficers(s, classes))}>Bầu ở cả {classes.length} lớp</button>}
      </div>
      <div className="officers">
        {OFFICER_ROLES.map((role) => {
          const holder = mates.find((s) => s.id === officers[role.id]);
          const ranked = mates.map((s) => ({ s, fit: officerFit(s, role.id) })).sort((a, b) => b.fit - a.fit);
          return (
            <article key={role.id} className="applicant officer">
              {holder ? <button type="button" className="face" aria-label={`Xem hồ sơ ${holder.fullName}`} onClick={() => game.openPerson(holder.id)}><Portrait look={holder.appearance} scale={2} crop="head" anim="idle" /></button> : <span className="face-empty" aria-hidden="true">?</span>}
              <div>
                <b>{role.name}</b>
                <p>{holder ? <>{holder.fullName}, <span className="good-text">{fitLabel(officerFit(holder, role.id)).toLowerCase()}</span></> : 'Chưa có ai'}</p>
                <label className="officer-pick">Bổ nhiệm
                  <select value={holder?.id ?? ''} onChange={(e) => game.run((s) => appointOfficer(s, classId, role.id, e.target.value || null))}>
                    <option value="">Để trống</option>
                    {ranked.map(({ s, fit }) => <option key={s.id} value={s.id}>{s.fullName} ({fitLabel(fit).toLowerCase()})</option>)}
                  </select>
                </label>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Chào cờ, thi đua
// ---------------------------------------------------------------------------

type Row = { classId: ClassId; book: number; patrol: number; other: number; total: number };
function ScoreTable({ rows, flag }: { rows: readonly Row[]; flag: ClassId | null }) {
  return (
    <div className="table-scroll">
      <table>
        <thead><tr><th>Lớp</th><th>Sổ đầu bài</th><th>Xung kích</th><th>Phong trào</th><th>Tổng</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.classId}><td><b>{r.classId}</b>{flag === r.classId && <span className="pin-mark">Cờ thi đua</span>}</td><td className="num">{r.book}</td><td className="num">{Math.round(r.patrol)}</td><td className="num">{Math.round(r.other)}</td><td className="num is-strong">{r.total}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

function EmulationPanel({ school, classes }: { school: SchoolState; classes: ClassId[] }) {
  const { emulation } = school, speech = activeSpeech(school), last = emulation.lastSummary;
  const monday = mondayOf(school.date), rows = classes.map((id) => { const book = weekPoints(weekOf(school, id, monday)), patrol = emulation.patrol?.[id] ?? 0, other = emulation.points[id] ?? 0; return { classId: id, book, patrol, other, total: Math.round(book + patrol + other) }; }).sort((a, b) => b.total - a.total);
  const summer = Number(school.date.slice(5, 7)) >= 6 && Number(school.date.slice(5, 7)) <= 8;
  return (
    <>
      <section>
        <h3>Phát biểu dưới cờ tháng {Number(school.date.slice(5, 7))}</h3>
        <div className="mode-row">
          {SPEECH_TOPICS.map((t) => (
            <button key={t.id} type="button" className={`btn ${speech === t.id ? 'btn-on' : ''}`} aria-pressed={speech === t.id} disabled={summer || (speech !== null && speech !== t.id)} onClick={() => { if (!speech) game.run((s) => chooseSpeech(s, t.id)); }}>
              {t.name}
            </button>
          ))}
        </div>
      </section>
      <div className="two-columns">
        <section>
          <h3>Điểm thi đua tuần này</h3>
          <ScoreTable rows={rows} flag={emulation.flagClass} />
        </section>
        <section>
          <h3>Tổng kết chào cờ gần nhất</h3>
          {last ? (
            <>
              <p className="muted">Sáng {formatDate(last.date)}, {last.indoors ? 'chào cờ trong lớp học vì mưa lớn' : 'chào cờ ngoài sân'}</p>
              {last.leader && <p>Lớp dẫn đầu: <b>{last.leader}</b></p>}
              {last.table && <ScoreTable rows={last.table} flag={last.leader} />}
              <ul className="notes">
                {last.praise.map((t) => <li key={t} className="good-text">{t}</li>)}
                {last.remind.map((t) => <li key={t} className="note-xau">{t}</li>)}
              </ul>
            </>
          ) : <p>Chưa chào cờ lần nào.</p>}
        </section>
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Họp phụ huynh, nội quy, nhóm sinh hoạt
// ---------------------------------------------------------------------------

const points = (n: number) => `${n >= 0 ? '+' : '−'}${String(Math.round(Math.abs(n) * 10) / 10).replace('.', ',')}`;
function MeetingPanel({ school }: { school: SchoolState }) {
  const { meeting } = school;
  const worry = school.students.filter((s) => s.classId).map((s) => ({ s, list: concernsOf(s) })).filter((x) => ['diem_tut', 'hanh_kiem', 'hoc_phi', 'nghi_nhieu'].includes(x.list[0] ?? ''));
  return (
    <>
      {meeting?.closed ? (
        <section>
          <h3>Lần gần nhất, {formatDate(meeting.date)}</h3>
          <p>Uy tín {points(meeting.reputation)}.</p>
          <ul className="posts">
            {meeting.speakers.map((sp) => {
              const student = school.students.find((s) => s.id === sp.studentId), reply = getConcern(sp.concern).replies.find((r) => r.id === sp.replyId);
              return student && reply ? <li key={sp.studentId}><p><b>Phụ huynh em {student.fullName}</b></p><p>{speakerText(school, sp, student)}</p><p className="good-text">Hiệu trưởng: {fillMeeting(school, student, reply.text)}</p></li> : null;
            })}
          </ul>
        </section>
      ) : <p>Chưa có buổi họp nào.</p>}
      <section>
        <h3>Gia đình có thể sẽ lên tiếng</h3>
        {worry.length === 0 ? <p>Chưa có em nào.</p> : <div className="faces">{worry.slice(0, 12).map(({ s }) => <button key={s.id} type="button" className="face" title={s.fullName} aria-label={`Mở hồ sơ ${s.fullName}`} onClick={() => game.openPerson(s.id)}><Portrait look={s.appearance} scale={2} crop="head" /></button>)}</div>}
      </section>
    </>
  );
}

const effect = (n: number, label: string) => (n === 0 ? null : <span key={label} className={n > 0 ? 'good' : 'bad'}>{label} {points(n)}</span>);
function RulesPanel({ school }: { school: SchoolState }) {
  const problem = rulesProblem(school);
  const [draft, setDraft] = useState<readonly RuleId[]>(school.rules);
  const shown = problem ? school.rules : draft;
  return (
    <>
      <PolicyList school={school} />
      <h3>Chính sách học kỳ</h3>
      {problem && <p>{problem}</p>}
      <div className="choices choices-two">
        {RULES.map((r) => {
          const on = shown.includes(r.id), locked = school.level < r.level;
          return (
            <button key={r.id} type="button" role="switch" aria-checked={on} className={`btn choice rule ${on ? 'choice-on' : ''}`} disabled={problem !== null || locked} onClick={() => setDraft(on ? draft.filter((id) => id !== r.id) : [...draft, r.id])}>
              <b>{r.name}<span className={`switch ${on ? 'is-on' : ''}`} aria-hidden="true">{on ? 'Bật' : 'Tắt'}</span></b>
              {locked && <small>Mở khóa ở Cấp {r.level}</small>}
              <span className="choice-effects">{[effect(r.test, 'Điểm mọi bài kiểm tra'), effect(r.conduct, 'Rèn luyện'), effect(r.happiness, 'Hạnh phúc'), effect(r.teacher, 'Giáo viên hài lòng'), r.reputation > 0 ? <span key="uy_tin" className="good">Uy tín lên nhanh hơn</span> : null, r.cost ? <span key="gia" className="bad">{r.cost}</span> : null]}</span>
            </button>
          );
        })}
      </div>
      {!problem && <div className="button-row"><button type="button" className="btn btn-primary" onClick={() => game.run((s) => setRules(s, draft))}>Chốt chính sách cho học kỳ này</button></div>}
    </>
  );
}

function ClubsPanel({ school }: { school: SchoolState }) {
  const { max, minLevel } = GAME_CONFIG.clubs, locked = school.level < minLevel;
  return (
    <>
      <p>{locked ? `Mở khóa ở Cấp ${minLevel}` : `Đang mở ${school.clubs.length}/${max} nhóm`}</p>
      <div className="choices choices-two">
        {CLUBS.map((c) => {
          const on = school.clubs.includes(c.id), members = clubMembers(school, c.id);
          return (
            <article key={c.id} className="applicant club">
              <div><b>{c.name}</b></div>
              <div className="faces">{members.slice(0, 6).map((s) => <button key={s.id} type="button" className="face" title={s.fullName} aria-label={`Mở hồ sơ ${s.fullName}`} onClick={() => game.openPerson(s.id)}><Portrait look={s.appearance} scale={1} crop="head" /></button>)}<small className="muted">{members.length} em {on ? 'đang tham gia' : 'muốn tham gia'}</small></div>
              <button type="button" className={`btn btn-small ${on ? '' : 'btn-primary'}`} disabled={locked || (!on && school.clubs.length >= max)} onClick={() => game.run((s) => toggleClub(s, c.id))}>{on ? 'Cho nhóm tạm nghỉ' : 'Cho phép sinh hoạt'}</button>
            </article>
          );
        })}
      </div>
    </>
  );
}

export function ClassPanel({ school }: { school: SchoolState }) {
  const tab = useGame((s) => s.classTab);
  const { classId, classes } = useClass(school);
  if (!classId) return <p className="panel-intro">Trường chưa có lớp nào đang học.</p>;
  const mates = classmates(school, classId), best = [...mates].sort((a, b) => standingOf(b).average - standingOf(a).average)[0];
  const perClass = tab === 'cho_ngoi' || tab === 'can_su' || tab === 'quan_he' || tab === 'so_dau_bai';
  return (
    <>
      <div className="class-bar">
        <div className="segmented subtabs" role="tablist">
          {TABS.map((t) => <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} aria-pressed={tab === t.id} onClick={() => game.openClassTab(t.id)}>{t.label}</button>)}
        </div>
        {perClass && <ClassPicker school={school} />}
      </div>
      <section key={`${tab}-${classId}`} className="stack">
        {perClass && <h2>Lớp {classId}{best && tab === 'cho_ngoi' && <span className="muted"> dẫn đầu là {best.fullName} ({RANK_LABEL[standingOf(best).rank]} {formatMark(standingOf(best).average)})</span>}</h2>}
        {tab === 'cho_ngoi' && <SeatingPlan school={school} classId={classId} classes={classes} />}
        {tab === 'can_su' && <OfficersPanel school={school} classId={classId} classes={classes} />}
        {tab === 'so_dau_bai' && <ClassBook school={school} classId={classId} />}
        {tab === 'doan' && <UnionPanel school={school} classes={classes} />}
        {tab === 'thi_dua' && <EmulationPanel school={school} classes={classes} />}
        {tab === 'phu_huynh' && <MeetingPanel school={school} />}
        {tab === 'noi_quy' && <RulesPanel key={school.rulesTerm ?? ''} school={school} />}
        {tab === 'nhom' && <ClubsPanel school={school} />}
        {tab === 'quan_he' && <RelationMap school={school} classId={classId} />}
      </section>
    </>
  );
}
