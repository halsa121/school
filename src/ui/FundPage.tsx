import { useState } from 'react';
import { GAME_CONFIG } from '../config/gameConfig';
import { aidLabel, aidList, amountOf, fundYear, grantAid } from '../engine/alumniNet';
import { galaProblem, holdGala } from '../engine/hosting';
import { game } from '../state/store';
import type { SchoolState } from '../types';
import { formatDate } from '../utils/date';
import { formatMillions, formatVND } from '../utils/format';
import { Portrait } from './common';

const SHOWN = 10;
/** Quỹ Học bổng Cựu học sinh: số dư, các em xét được, sổ thu chi. */
export function FundPage({ school }: { school: SchoolState }) {
  const [all, setAll] = useState(false), { balance, log } = school.alumniFund, list = aidList(school), shown = all ? list : list.slice(0, SHOWN);
  if (school.level < GAME_CONFIG.alumniNet.minLevel) return <p className="panel-intro">Mở khóa ở Cấp {GAME_CONFIG.alumniNet.minLevel}.</p>;
  let left = balance;
  const gala = galaProblem(school);
  const quick = list.filter((x) => { const n = amountOf(x.reason); if (left < n) return false; left -= n; return true; });
  return (
    <div className="stack">
      <dl className="facts">
        <div><dt>Quỹ còn</dt><dd className="num">{formatVND(balance)}</dd></div>
        <div><dt>Góp năm học này</dt><dd className="num">{formatMillions(fundYear(school))}</dd></div>
      </dl>
      {school.level >= GAME_CONFIG.summit.juniors.level.thcs && <section><h2>Đêm nhạc Gây quỹ</h2>{gala && <p>{gala}</p>}<div className="button-row"><button type="button" className="btn" disabled={gala !== null} onClick={() => game.run(holdGala)}>Tổ chức · {formatMillions(GAME_CONFIG.summit.hosting.gala)}</button></div></section>}
      <section>
        <div className="class-bar"><h2>Xét học bổng</h2>{list.length > 1 && <button type="button" className="btn btn-small btn-primary" disabled={quick.length === 0} onClick={() => game.run((s) => grantAid(s, quick.map((x) => x.student.id)))}>Trao {quick.length} suất</button>}</div>
        {list.length === 0 ? <p>Học kỳ này không còn em nào chờ xét.</p> : (
          <ul className="topics">
            {shown.map(({ student, reason }) => (
              <li key={student.id}>
                <div className="aid-who"><button type="button" className="face" aria-label={`Mở hồ sơ ${student.fullName}`} onClick={() => game.openPerson(student.id)}><Portrait look={student.appearance} scale={1} crop="head" lazy /></button><span><b>{student.fullName}</b><small className="cell-note">{student.classId}. {aidLabel(student, reason)}</small></span></div>
                <button type="button" className="btn btn-small" disabled={balance < amountOf(reason)} onClick={() => game.run((s) => grantAid(s, [student.id]))}>Trao {formatMillions(amountOf(reason))}</button>
              </li>
            ))}
          </ul>
        )}
        {list.length > SHOWN && <button type="button" className="link" onClick={() => setAll(!all)}>{all ? 'Thu gọn' : `Xem cả ${list.length} em`}</button>}
      </section>
      {log.length > 0 && <section><h2>Sổ quỹ</h2><ul className="notes">{log.slice(0, 12).map((l, i) => <li key={`${l.on}${i}`}><span className="num">{formatDate(l.on)}</span> {l.text}: <b className={l.amount > 0 ? 'good-text' : ''}>{l.amount > 0 ? '+' : '−'}{formatMillions(Math.abs(l.amount))}</b></li>)}</ul></section>}
    </div>
  );
}
