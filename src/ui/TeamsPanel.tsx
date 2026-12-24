import { useState } from 'react';
import { academicStartYear } from '../data/calendarVN';
import { getSubject } from '../data/subjects';
import { HALF_LABEL, LEAVE_LABEL, LEAVE_NOTE, STATUS_LABEL, TEAM_DEFS, TEAM_KINDS, TEAM_SUBJECTS, teamLimit } from '../data/teams';
import { candidates, clearPicks, coachesFor, foundProblem, foundedSubjects, pickTeam, quotaOf, setCoach, setHome, setLeave, setSlotRoom, setTutor, slotName, squadTitle, teamPlanOf, toggleSlot } from '../engine/teams';
import { homeChoices, homeSquad, roomChoices, roomLabel, seatsOf, slotProblem, squadWeek } from '../engine/teamTable';
import { WEEKDAY_NAMES } from '../engine/scheduler';
import { mondayOf, weekdayIndex } from '../engine/timetable';
import { bellsOf } from '../engine/bells';
import { contestOf, inSprint, isActive, membersOf, seasonOf } from '../engine/teamCore';
import { game } from '../state/store';
import type { SchoolState, Squad, TeamHalf, TeamKind } from '../types';
import { formatDate, formatMinute } from '../utils/date';
import { Portrait, StatBar } from './common';

const mark = (n: number): string => n.toFixed(2).replace(/0$/, '').replace(/\.0$/, '').replace('.', ',');

const HALVES: readonly TeamHalf[] = ['chieu', 'toi'];
/** Thời khóa biểu riêng của một đội: hai ca chiều, tối; bấm ô để thêm, bỏ buổi học và chọn phòng. */
function SquadTable({ school, squad }: { school: SchoolState; squad: Squad }) {
  const [pick, setPick] = useState<{ day: number; half: TeamHalf } | null>(null), week = squadWeek(school, squad, mondayOf(school.date)), today = weekdayIndex(school.date), { team } = bellsOf(school);
  const chosen = pick && squad.slots.find((s) => s.day === pick.day && s.half === pick.half), rooms = pick ? roomChoices(school, squad, pick.day, pick.half) : [], size = membersOf(squad).length;
  const tap = (day: number, half: TeamHalf, on: boolean) => { if (on) { setPick(pick?.day === day && pick.half === half ? null : { day, half }); return; } if (game.run((s) => toggleSlot(s, squad.id, day, half))) setPick({ day, half }); };
  return (
    <>
      <div className="table-scroll">
        <table className="timetable squad-table">
          <thead><tr><th>Ca học</th>{WEEKDAY_NAMES.slice(0, 6).map((d, i) => <th key={d} className={i === today ? 'is-today' : ''}>{d}</th>)}</tr></thead>
          <tbody>{HALVES.map((half) => (
            <tr key={half}>
              <th scope="row">{HALF_LABEL[half]} <small className="num">{formatMinute(team[half][0])}–{formatMinute(team[half][1])}</small></th>
              {Array.from({ length: 6 }, (_, day) => {
                const on = week.find((w) => w.slot.day === day && w.slot.half === half), problem = on ? null : slotProblem(school, squad, day, half);
                return <td key={day}><button type="button" className={`cell ${on ? `cell-${getSubject(squad.subject).field}` : 'cell-add'} ${on && !on.room ? 'is-clash' : ''}`} aria-pressed={pick?.day === day && pick.half === half} title={problem ?? undefined} aria-label={on ? `${slotName(day, half)}, ${on.name}` : `Thêm buổi ${slotName(day, half)}`} onClick={() => tap(day, half, on !== undefined)}>{on ? <><b>{getSubject(squad.subject).short}</b><small>{on.room ? on.name : 'Thiếu phòng'}</small></> : problem ? '·' : '+'}</button></td>;
              })}
            </tr>
          ))}</tbody>
        </table>
      </div>
      {pick && chosen && (
        <div className="cell-form squad-slot">
          <label>Phòng học {slotName(pick.day, pick.half)}
            <select value={chosen.room ?? ''} onChange={(e) => { const id = e.target.value || null; game.run((s) => setSlotRoom(s, squad.id, pick.day, pick.half, id)); }}>
              <option value="">Trường tự xếp</option>
              {rooms.map((r) => <option key={r.id} value={r.id}>{roomLabel(r)}{seatsOf(r) < size ? ', hơi chật' : ''}</option>)}
            </select>
          </label>
          <button type="button" className="btn btn-small" onClick={() => { setPick(null); game.run((s) => toggleSlot(s, squad.id, pick.day, pick.half)); }}>Bỏ buổi này</button>
        </div>
      )}
    </>
  );
}

function SquadCard({ school, squad }: { school: SchoolState; squad: Squad }) {
  const [open, setOpen] = useState(false), people = new Map(school.students.map((s) => [s.id, s])), chosen = membersOf(squad), active = isActive(squad), sprint = inSprint(school, squad);
  const ready = chosen.length > 0 ? squad.entries.filter((e) => e.status === 'dau').reduce((n, e) => n + e.prep, 0) / chosen.length : 0, first = squad.kind === 'quoc_gia' && squad.round === 1;
  const coaches = coachesFor(school, squad.subject);
  return (
    <article className={`squad ${squad.done ? 'is-done' : ''}`}>
      <button type="button" className="squad-head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <b>{squadTitle(squad)}</b>
        <span>{first ? 'Đã cử' : 'Đã chọn'}: <b className="num">{chosen.length} / {squad.quota}</b> suất{squad.province ? <>, chỉ tiêu toàn tỉnh: <b className="num">{squad.province}</b> suất</> : null}</span>
        <span className="quota-bar" aria-hidden>{Array.from({ length: squad.quota }, (_, i) => <i key={i} className={i < chosen.length ? 'is-on' : ''} />)}</span>
      </button>
      {open && (
        <div className="squad-body">
          <p className="muted">Điểm sàn {mark(squad.floor)}/20{squad.cut !== undefined ? `, em cuối cùng vào đội tuyển tỉnh được ${mark(squad.cut)}` : ''}</p>
          <ul className="dorm-list">
            {squad.entries.map((e) => {
              const s = people.get(e.id);
              return s ? <li key={e.id}><button type="button" className="face" aria-label={`Mở hồ sơ ${s.fullName}`} onClick={() => game.openPerson(s.id)}><Portrait look={s.appearance} scale={1} crop="head" /></button><div><b>{s.fullName}</b> <span>{s.classId}</span><small>{mark(e.score)}/20{active && e.status === 'dau' ? `, ôn được ${Math.round(e.prep * 100)}%` : ''}{squad.kind === 'quoc_gia' && s.classId?.startsWith('11') ? ', thi vượt cấp' : ''}</small></div><span className={`status is-${e.status}`}>{first && e.status === 'dau' ? 'Được cử' : STATUS_LABEL[e.status]}</span></li> : null;
            })}
          </ul>
          {active && chosen.length > 0 && (
            <>
              <StatBar label="Tiến độ ôn" value={ready * 100} />
              <dl className="facts facts-one">
                <div><dt>Bồi dưỡng</dt><dd><select aria-label="Thầy cô bồi dưỡng" value={squad.coachId ?? ''} onChange={(e) => { const id = e.target.value; game.run((s) => setCoach(s, squad.id, id)); }}>{squad.coachId === null && <option value="">Chưa có</option>}{coaches.map((t) => <option key={t.id} value={t.id}>{t.fullName}, chuyên môn {Math.round(t.stats.chuyenMon)}</option>)}</select></dd></div>
              </dl>
              <SquadTable school={school} squad={squad} />
              {squad.kind === 'quoc_gia' && (
                <>
                  <h3>Đặc cách {sprint ? 'nước rút' : `từ ${formatDate(seasonOf(school, squad.kind, squad.year).sprint)}`}</h3>
                  <div className="segmented" role="group" aria-label="Mức đặc cách">{([1, 2, 3] as const).map((n) => <button key={n} type="button" aria-pressed={squad.leave === n} onClick={() => game.run((s) => setLeave(s, squad.id, n))}>{LEAVE_LABEL[n]}</button>)}</div>
                  <p className="muted">{LEAVE_NOTE[squad.leave]}</p>
                </>
              )}
            </>
          )}
        </div>
      )}
    </article>
  );
}

/** Chọn môn lập đội: trước vòng chọn thì lên danh sách, sau vòng chọn thì lập thêm nếu còn chỗ. */
function Founding({ school, kind, held }: { school: SchoolState; kind: TeamKind; held: boolean }) {
  const year = academicStartYear(school.date), limit = teamLimit(kind, school.level), founded = foundedSubjects(school, kind), own = school.teams.picks[kind] !== undefined, plan = held ? founded : teamPlanOf(school, kind);
  const grades = kind === 'cum' ? [10, 11] as const : [null], rows = held ? TEAM_SUBJECTS.filter((id) => !founded.includes(id)) : TEAM_SUBJECTS;
  if (held && (founded.length >= limit || rows.every((id) => foundProblem(school, kind, id) !== null))) return null;
  return (
    <section>
      <h3>{held ? 'Lập thêm đội' : 'Môn lập đội năm nay'} <span className="num">{plan.length}/{limit}</span></h3>
      <table className="wait-table">
        <thead><tr><th scope="col">Môn</th><th scope="col">Đủ điều kiện</th><th scope="col">Chỉ tiêu</th><th scope="col"><span className="visually-hidden">Lập đội</span></th></tr></thead>
        <tbody>{rows.map((id) => {
          const q = quotaOf(school, kind, id, year), chosen = !held && plan.includes(id), problem = chosen ? null : foundProblem(school, kind, id);
          return <tr key={id} className={chosen ? 'is-picked' : ''}><th scope="row">{getSubject(id).name}</th><td>{grades.map((g) => `${candidates(school, kind, id, g, year).length} em${g ? ` khối ${g}` : ''}`).join(', ')}</td><td>{q.quota} suất{q.province ? `, cả tỉnh ${q.province}` : ''}</td><td><button type="button" className={`btn btn-small ${chosen ? 'btn-on' : ''}`} aria-pressed={held ? undefined : chosen} disabled={!chosen && own && problem !== null} title={problem ?? undefined} onClick={() => game.run((s) => pickTeam(own || held ? s : { ...s, teams: { ...s.teams, picks: { ...s.teams.picks, [kind]: teamPlanOf(s, kind) } } }, kind, id))}>{held ? 'Lập đội' : chosen ? 'Đã chọn' : 'Chọn'}</button></td></tr>;
        })}</tbody>
      </table>
      {!held && own && <button type="button" className="btn btn-small" onClick={() => game.run((s) => clearPicks(s, kind))}>Để trường tự chọn</button>}
    </section>
  );
}
/** Giao Phòng Đội tuyển cho một đội. */
function HomeRoom({ school }: { school: SchoolState }) {
  const choices = homeChoices(school), home = homeSquad(school);
  if (!home || !school.rooms.some((r) => r.type === 'phong_doi_tuyen')) return null;
  return <label className="home-pick">Phòng Đội tuyển giao cho <select value={home.id} onChange={(e) => { const id = e.target.value; game.run((s) => setHome(s, id)); }}>{choices.map((q) => <option key={q.id} value={q.id}>{TEAM_DEFS[q.kind].short}, {squadTitle(q)}</option>)}</select></label>;
}

export function TeamsPanel({ school }: { school: SchoolState }) {
  const year = academicStartYear(school.date), next = [...TEAM_KINDS].filter((k) => school.level >= TEAM_DEFS[k].level).sort((a, b) => Number(school.teams.squads.some((q) => q.kind === b && !q.done)) - Number(school.teams.squads.some((q) => q.kind === a && !q.done)))[0];
  const [kind, setKind] = useState<TeamKind>(next ?? 'tinh'), def = TEAM_DEFS[kind], squads = school.teams.squads.filter((q) => q.kind === kind), season = seasonOf(school, kind, year), owed = Object.keys(school.teams.makeup).length;
  const held = school.teams.held[kind] === year;
  return (
    <>
      <div className="segmented" role="group" aria-label="Loại đội tuyển">{TEAM_KINDS.map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>{TEAM_DEFS[k].short}</button>)}</div>
      <HomeRoom school={school} />
      <section>
        <h2>{contestOf(school, kind).name}</h2>
        {school.level < def.level ? <p>Mở khóa ở Cấp {def.level}.</p> : (
          <>
            <ol className="season">
              <li className={school.date >= season.select ? 'is-past' : ''}><b>{kind === 'quoc_gia' ? 'Vòng loại trong trường' : 'Thi chọn'}</b><span className="num">{formatDate(season.select)}</span></li>
              {kind === 'quoc_gia' && <li className={squads.some((q) => q.round === 2) ? 'is-past' : ''}><b>Vòng chọn của Sở</b><span className="num">26/09/{year}</span></li>}
              <li className={school.date >= season.train ? 'is-past' : ''}><b>Bắt đầu học đội tuyển</b><span className="num">{formatDate(season.train)}</span></li>
              <li className={school.date >= season.exam ? 'is-past' : ''}><b>Ngày thi</b><span className="num">{formatDate(season.exam)}</span></li>
            </ol>
            {owed > 0 && kind === 'quoc_gia' && <div className="cell-head"><p>{owed} em đang kiểm tra bù Học kỳ I.</p><button type="button" className="btn btn-small" aria-pressed={school.teams.tutor} onClick={() => game.run((s) => setTutor(s, !s.teams.tutor))}>{school.teams.tutor ? 'Dừng phụ đạo bù' : 'Mở phụ đạo bù'}</button></div>}
            {school.date < season.exam && <Founding school={school} kind={kind} held={held} />}
            {!held ? null : squads.length === 0 ? <p>Năm nay chưa có em nào đủ điều kiện dự vòng chọn.</p>
              : kind === 'cum' ? <div className="squads">{([10, 11] as const).map((g) => <div key={g} className="squad-col"><h3>Khối {g}</h3>{squads.filter((q) => q.grade === g).map((q) => <SquadCard key={q.id} school={school} squad={q} />)}{!squads.some((q) => q.grade === g) && <p>Chưa có em nào đủ điều kiện.</p>}</div>)}</div>
                : <div className="squads">{squads.map((q) => <SquadCard key={q.id} school={school} squad={q} />)}</div>}
          </>
        )}
      </section>
    </>
  );
}
