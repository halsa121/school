import { useState } from 'react';
import { academicStartYear } from '../data/calendarVN';
import { CERT_DATES, ELITE_LEVEL, RESEARCH, bandText, getTopic } from '../data/elite';
import { getSubject } from '../data/subjects';
import { bestBand, learners, toggleCourse } from '../engine/language';
import { GAME_CONFIG } from '../config/gameConfig';
import { fundProject, giveLabFund, guideOf, guidesFor, projectsOf, researchProblem, researchers, setGuide, startProject, topicsOf, worldFairProblem } from '../engine/research';
import { game } from '../state/store';
import type { Project, SchoolState } from '../types';
import { formatMillions } from '../utils/format';
import { Portrait, StatBar } from './common';

const FAIR = GAME_CONFIG.summit.fair;

const STAGE: Record<Project['stage'], string> = { lam: 'Đang làm', quoc_gia: 'Chờ vòng Quốc gia', quoc_te: 'Chờ Hội thi Quốc tế', xong: 'Đã xong' };
const day = (md: string): string => `${md.slice(3)}/${md.slice(0, 2)}`;

/** Đề tài đạt Giải Nhất Quốc gia: còn thiếu gì thì báo, đủ tiền thì trích quỹ. */
function WorldFair({ school, project }: { school: SchoolState; project: Project }) {
  const problem = worldFairProblem(school, project), { labFund } = school.summit;
  return (
    <>
      <p className={problem ? 'bad-text' : 'good-text'}>{problem ?? `Đủ điều kiện dự Hội thi Khoa học Kỹ thuật Quốc tế ngày ${day(FAIR.day)}.`}</p>
      {!project.funded && <div className="button-row"><button type="button" className="btn btn-small btn-primary" disabled={labFund < FAIR.fund} onClick={() => game.run((s) => fundProject(s, project.topicId))}>Trích quỹ · {formatMillions(FAIR.fund)}</button></div>}
    </>
  );
}
/** Quỹ Tài trợ Nghiên cứu Học sinh: góp từ ngân quỹ, dùng cho sản phẩm đi thi Quốc tế. */
function LabFund({ school }: { school: SchoolState }) {
  if (school.level < FAIR.level) return null;
  return (
    <div className="button-row"><span>Quỹ Tài trợ Nghiên cứu: <b className="num">{formatMillions(school.summit.labFund)}</b></span>{FAIR.gifts.map((n) => <button key={n} type="button" className="btn btn-small" disabled={school.fund < n} onClick={() => game.run((s) => giveLabFund(s, n))}>Góp {formatMillions(n)}</button>)}</div>
  );
}

function ProjectCard({ school, project }: { school: SchoolState; project: Project }) {
  const topic = getTopic(project.topicId), team = school.students.filter((s) => project.members.includes(s.id)), guide = guideOf(school, project), cover = guide && guide.id !== project.guideId;
  if (!topic) return null;
  return (
    <article className="squad is-open">
      <div className="squad-head"><b>{topic.name}</b><span>{STAGE[project.stage]}</span></div>
      <div className="squad-body">
        <div className="faces">{team.map((s) => <button key={s.id} type="button" className="face" title={s.fullName} aria-label={`Mở hồ sơ ${s.fullName}`} onClick={() => game.openPerson(s.id)}><Portrait look={s.appearance} scale={2} crop="head" /></button>)}</div>
        <p>{team.map((s) => `${s.fullName} (${s.classId ?? ''})`).join(', ')}</p>
        {project.stage !== 'xong' && (
          <>
            <StatBar label="Hoàn thiện" value={project.progress * 100} />
            <label className="elite-pick">Hướng dẫn <select value={guide?.id ?? ''} onChange={(e) => { const id = e.target.value; game.run((s) => setGuide(s, project.topicId, id)); }}>{!guide && <option value="">Chưa có ai</option>}{guidesFor(school, topic).map((t) => <option key={t.id} value={t.id}>{t.fullName}</option>)}</select></label>
            {cover && <p className="muted">{guide.fullName} đang làm thay.</p>}
          </>
        )}
        {project.stage === 'quoc_te' && <WorldFair school={school} project={project} />}
        {project.results.map((r) => <p key={r} className="good-text">{r}</p>)}
      </div>
    </article>
  );
}

/** Cuộc thi Khoa học Kỹ thuật: đề tài đang làm và các đề tài chọn được. */
function ResearchDesk({ school }: { school: SchoolState }) {
  const mine = projectsOf(school), problem = researchProblem(school), taken = new Set(mine.map((p) => p.topicId));
  return (
    <section>
      <h2>Đề tài Khoa học Kỹ thuật</h2>
      <p className="muted">Vòng Tỉnh {day(RESEARCH.province)}, vòng Quốc gia {day(RESEARCH.nation)}</p>
      <LabFund school={school} />
      <div className="squads">{mine.map((p) => <ProjectCard key={p.topicId} school={school} project={p} />)}</div>
      {problem ? (mine.length < RESEARCH.max && <p className="notice"><span>{problem}</span></p>) : (
        <ul className="topics">
          {topicsOf(school).filter((t) => !taken.has(t.id)).map((t) => {
            const team = researchers(school, t).slice(0, RESEARCH.team), guide = guidesFor(school, t)[0];
            return (
              <li key={t.id}>
                <div><b>{t.name}</b><small className="cell-note">{t.subjects.map((s) => getSubject(s).name).join(', ')}. {team.map((s) => s.fullName).join(', ') || 'Chưa có học sinh'}; {guide?.fullName ?? 'chưa có thầy cô'} hướng dẫn</small></div>
                <button type="button" className="btn btn-small" disabled={team.length < RESEARCH.team || !guide} onClick={() => game.run((s) => startProject(s, t.id))}>Nhận đề tài</button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function LanguageDesk({ school }: { school: SchoolState }) {
  const { open, prep } = school.language, [all, setAll] = useState(false), people = open ? school.students.filter((s) => s.id in prep).sort((a, b) => (prep[b.id] ?? 0) - (prep[a.id] ?? 0)) : learners(school);
  const holders = school.students.filter((s) => bestBand(s) > 0).sort((a, b) => bestBand(b) - bestBand(a)), shown = all ? people : people.slice(0, 8);
  return (
    <section>
      <h2>Chứng chỉ Ngoại ngữ</h2>
      <p className="muted">Thi {CERT_DATES.map(day).join(' và ')}. {open ? `${people.length} em đang ôn` : `${people.length} em đủ điều kiện`}</p>
      <div className="button-row"><button type="button" className={`btn btn-small ${open ? '' : 'btn-primary'}`} disabled={!open && people.length === 0} onClick={() => game.run(toggleCourse)}>{open ? 'Đóng lớp ôn' : 'Mở lớp ôn · 6 triệu/tháng'}</button></div>
      {shown.length > 0 && (
        <ul className="learners">
          {shown.map((s) => <li key={s.id}><button type="button" className="face" aria-label={`Mở hồ sơ ${s.fullName}`} onClick={() => game.openPerson(s.id)}><Portrait look={s.appearance} scale={1} crop="head" lazy /></button><span>{s.fullName}<small className="cell-note">{s.classId}</small></span>{open && <progress max={1} value={prep[s.id] ?? 0} aria-label={`Tiến độ ôn của ${s.fullName}`} />}<b className="num">{bestBand(s) > 0 ? bandText(bestBand(s)) : ''}</b></li>)}
        </ul>
      )}
      {people.length > 8 && <button type="button" className="link" onClick={() => setAll(!all)}>{all ? 'Thu gọn' : `Xem cả ${people.length} em`}</button>}
      {holders.length > 0 && <p>Đã có chứng chỉ: {holders.slice(0, 6).map((s) => `${s.fullName} ${bandText(bestBand(s))}`).join(', ')}{holders.length > 6 && ` và ${holders.length - 6} em nữa`}.</p>}
    </section>
  );
}

export function ElitePanel({ school }: { school: SchoolState }) {
  if (school.level < ELITE_LEVEL) return <p className="panel-intro">Mở khóa ở Cấp {ELITE_LEVEL}.</p>;
  return <div className="stack" key={academicStartYear(school.date)}><ResearchDesk school={school} /><LanguageDesk school={school} /></div>;
}
