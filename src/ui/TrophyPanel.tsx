import { useState } from 'react';
import { TEAM_DEFS } from '../data/teams';
import { contestsFor, trophies } from '../engine/contests';
import { MATCH_NAMES } from '../engine/friendly';
import { bookInspection, inspectionCriteria, inspectionProblem } from '../engine/inspection';
import { bookVisit, criteria, visitProblem } from '../engine/outreach';
import { GAME_CONFIG } from '../config/gameConfig';
import { game } from '../state/store';
import type { SchoolState } from '../types';
import { formatDate } from '../utils/date';
import { Icon } from './common';
import { ElitePanel } from './ElitePanel';
import { OlympicPanel } from './summit/OlympicPanel';
import { TeamsPanel } from './TeamsPanel';

const LIMIT = 80;

/** Bằng Công nhận Trường Đạt Chuẩn: bốn tiêu chí và nút mời đoàn. */
function Accreditation({ school }: { school: SchoolState }) {
  const { status, on } = school.accreditation, problem = visitProblem(school);
  if (status === 'dat' && on) return <section className="certificate"><Icon name="tu_cup" scale={2} /><div><h2>Bằng Công nhận Trường Đạt Chuẩn</h2><p>{school.name}, ngày {formatDate(on)}</p></div></section>;
  return (
    <section>
      <h2>Đoàn Thẩm định Trường Đạt Chuẩn</h2>
      <ul className="criteria">{criteria(school).map((c) => <li key={c.name} className={c.ok ? 'is-done' : ''}><b>{c.name}</b><span>{c.detail}</span></li>)}</ul>
      <div className="button-row"><button type="button" className="btn btn-primary" disabled={problem !== null} onClick={() => game.run(bookVisit)}>Mời Đoàn Thẩm định</button>{problem && <span className="muted">{problem}</span>}</div>
    </section>
  );
}

/** Kỳ Kiểm định cấp Tỉnh: năm tiêu chí, qua thì có Cờ Thi đua và lên được Cấp 15. */
function ProvinceInspection({ school }: { school: SchoolState }) {
  const { status, on } = school.inspection, problem = inspectionProblem(school);
  if (status === 'dat' && on) return <section className="certificate flag-award"><Icon name="tu_cup" scale={2} /><div><h2>Cờ Thi đua Xuất sắc Cấp Tỉnh</h2><p>{school.name}, ngày {formatDate(on)}</p></div></section>;
  return (
    <section>
      <h2>Kiểm định Chất lượng Toàn diện cấp Tỉnh</h2>
      <ul className="criteria">{inspectionCriteria(school).map((c) => <li key={c.name} className={c.ok ? 'is-done' : ''}><b>{c.name}</b><span>{c.detail}</span></li>)}</ul>
      <div className="button-row"><button type="button" className="btn btn-primary" disabled={problem !== null} onClick={() => game.run(bookInspection)}>Đăng ký kiểm định</button>{problem && <span className="muted">{problem}</span>}</div>
    </section>
  );
}

export function TrophyPanel({ school }: { school: SchoolState }) {
  const [tab, setTab] = useState<'doi' | 'khkt' | 'olympic' | 'cup'>(school.level >= TEAM_DEFS.tinh.level ? 'doi' : 'cup');
  return (
    <>
      <div className="segmented subtabs" role="tablist" aria-label="Giải HSG và Tủ Cúp">{([['doi', 'Đội tuyển'], ['khkt', 'KHKT, chứng chỉ'], ...(school.level >= GAME_CONFIG.summit.olympic.level ? [['olympic', 'Olympic'] as const] : []), ['cup', 'Tủ cúp']] as const).map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={tab === id} aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>)}</div>
      {tab === 'doi' ? <TeamsPanel school={school} /> : tab === 'khkt' ? <ElitePanel school={school} /> : tab === 'olympic' ? <OlympicPanel school={school} /> : <Cabinet school={school} />}
    </>
  );
}
function Cabinet({ school }: { school: SchoolState }) {
  const won = trophies(school), years = [...new Set(won.map((t) => t.year))];
  return (
    <>
      <section>
        <h2>Các kỳ thi trong năm</h2>
        <ul className="calendar">
          {contestsFor(school).map((c) => <li key={c.id} className="cal-thi"><span className="num">{c.date.slice(3)}/{c.date.slice(0, 2)}</span><span><b>{c.name}</b></span><span className="muted">{school.level >= c.level ? `khối ${c.grades.join(', ')}` : `Mở khóa ở Cấp ${c.level}`}</span></li>)}
        </ul>
      </section>
      <section>
        <h2>Tủ cúp</h2>
        {won.length === 0 ? <p>Tủ còn trống.</p> : years.map((y) => (
          <div key={y}>
            <h3>Năm học {y}–{y + 1}</h3>
            <ul className="notes">{won.filter((t) => t.year === y).slice(0, LIMIT).map((t) => <li key={t.id + t.title}><button type="button" className="link" onClick={() => game.openBook(t.id)}>{t.name}</button> {t.title}</li>)}</ul>
          </div>
        ))}
      </section>
      {school.level >= GAME_CONFIG.inspection.minLevel && <ProvinceInspection school={school} />}
      {school.level >= GAME_CONFIG.accreditation.minLevel && <Accreditation school={school} />}
      {school.matches.length > 0 && (
        <section>
          <h2>Giao lưu liên trường</h2>
          <ul className="notes">{school.matches.map((m) => <li key={m.date + m.kind}><span className="num">{formatDate(m.date)}</span> {MATCH_NAMES[m.kind]} với {m.rival}: <b className={m.won ? 'good-text' : ''}>{m.won ? 'thắng' : 'thua'}</b></li>)}</ul>
        </section>
      )}
    </>
  );
}
