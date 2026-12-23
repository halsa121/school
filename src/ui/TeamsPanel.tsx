import { useState } from 'react';
import { academicStartYear } from '../data/calendarVN';
import { getSubject } from '../data/subjects';
import { LEAVE_LABEL, LEAVE_NOTE, STATUS_LABEL, TEAM_DEFS, TEAM_KINDS, TEAM_SUBJECTS } from '../data/teams';
import { candidates, coachesFor, quotaOf, setCoach, setLeave, setPerWeek, setTutor, squadTitle, trainingRoom } from '../engine/teams';
import { contestOf, inSprint, isActive, membersOf, seasonOf } from '../engine/teamCore';
import { game } from '../state/store';
import type { SchoolState, Squad, TeamKind } from '../types';
import { formatDate } from '../utils/date';
import { Portrait, StatBar } from './common';

const mark = (n: number): string => n.toFixed(2).replace(/0$/, '').replace(/\.0$/, '').replace('.', ',');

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
                <div><dt>Chỗ ôn</dt><dd>{trainingRoom(school, squad.subject).name}</dd></div>
              </dl>
              <div className="segmented" role="group" aria-label="Số chiều ôn mỗi tuần">{([3, 4, 5] as const).map((n) => <button key={n} type="button" aria-pressed={squad.perWeek === n} onClick={() => game.run((s) => setPerWeek(s, squad.id, n))}>{n} chiều</button>)}</div>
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

/** Chưa tới ngày thi chọn: mỗi môn có bao nhiêu em đủ điều kiện, bao nhiêu suất. */
function Waiting({ school, kind }: { school: SchoolState; kind: TeamKind }) {
  const year = academicStartYear(school.date);
  return (
    <div className="squads">
      {(kind === 'cum' ? [10, 11] as const : [null]).map((grade) => (
        <table key={grade ?? 'chung'} className="wait-table">
          <caption>{grade ? `Khối ${grade}` : 'Mọi khối'}</caption>
          <thead><tr><th scope="col">Môn</th><th scope="col">Đủ điều kiện</th><th scope="col">Chỉ tiêu</th></tr></thead>
          <tbody>{TEAM_SUBJECTS.map((id) => { const q = quotaOf(school, kind, id, year); return <tr key={id}><th scope="row">{getSubject(id).name}</th><td>{candidates(school, kind, id, grade, year).length} em</td><td>{q.quota} suất{q.province ? `, cả tỉnh ${q.province}` : ''}</td></tr>; })}</tbody>
        </table>
      ))}
    </div>
  );
}

export function TeamsPanel({ school }: { school: SchoolState }) {
  const year = academicStartYear(school.date), next = [...TEAM_KINDS].filter((k) => school.level >= TEAM_DEFS[k].level).sort((a, b) => Number(school.teams.squads.some((q) => q.kind === b && !q.done)) - Number(school.teams.squads.some((q) => q.kind === a && !q.done)))[0];
  const [kind, setKind] = useState<TeamKind>(next ?? 'tinh'), def = TEAM_DEFS[kind], squads = school.teams.squads.filter((q) => q.kind === kind), season = seasonOf(school, kind, year), owed = Object.keys(school.teams.makeup).length;
  const held = school.teams.held[kind] === year;
  return (
    <>
      <div className="segmented" role="group" aria-label="Loại đội tuyển">{TEAM_KINDS.map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>{TEAM_DEFS[k].short}</button>)}</div>
      <section>
        <h2>{contestOf(school, kind).name}</h2>
        {school.level < def.level ? <p>Mở khóa ở Cấp {def.level}.</p> : (
          <>
            <ol className="season">
              <li className={school.date >= season.select ? 'is-past' : ''}><b>{kind === 'quoc_gia' ? 'Vòng loại trong trường' : 'Thi chọn'}</b><span className="num">{formatDate(season.select)}</span></li>
              {kind === 'quoc_gia' && <li className={squads.some((q) => q.round === 2) ? 'is-past' : ''}><b>Vòng chọn của Sở</b><span className="num">26/09/{year}</span></li>}
              <li className={school.date >= season.train ? 'is-past' : ''}><b>Ôn buổi chiều</b><span className="num">{formatDate(season.train)}</span></li>
              <li className={school.date >= season.exam ? 'is-past' : ''}><b>Ngày thi</b><span className="num">{formatDate(season.exam)}</span></li>
            </ol>
            {owed > 0 && kind === 'quoc_gia' && <div className="cell-head"><p>{owed} em đang kiểm tra bù Học kỳ I.</p><button type="button" className="btn btn-small" aria-pressed={school.teams.tutor} onClick={() => game.run((s) => setTutor(s, !s.teams.tutor))}>{school.teams.tutor ? 'Dừng phụ đạo bù' : 'Mở phụ đạo bù'}</button></div>}
            {!held ? <Waiting school={school} kind={kind} /> : squads.length === 0 ? <p>Năm nay chưa có em nào đủ điều kiện dự vòng chọn.</p>
              : kind === 'cum' ? <div className="squads">{([10, 11] as const).map((g) => <div key={g} className="squad-col"><h3>Khối {g}</h3>{squads.filter((q) => q.grade === g).map((q) => <SquadCard key={q.id} school={school} squad={q} />)}{!squads.some((q) => q.grade === g) && <p>Chưa có em nào đủ điều kiện.</p>}</div>)}</div>
                : <div className="squads">{squads.map((q) => <SquadCard key={q.id} school={school} squad={q} />)}</div>}
          </>
        )}
      </section>
    </>
  );
}
