import { useState } from 'react';
import { GAME_CONFIG } from '../../config/gameConfig';
import { getStream } from '../../data/elite';
import { chuyenMood, coachStudent, grantScholars, lighterClass, moveToLighter, promoteClass, promotions, scholarCost, scholarLine } from '../../engine/chuyen';
import { chuyenClasses, chuyenTeachers, streamName, streamOf } from '../../engine/elite';
import { strainOf } from '../../engine/strain';
import { game } from '../../state/store';
import type { ChuyenReport, ClassId, SchoolState } from '../../types';
import { formatDate } from '../../utils/date';
import { formatMillions, formatVND } from '../../utils/format';
import { Portrait, StatBar } from '../common';

const C = GAME_CONFIG.summit.chuyen;
const mean = (list: readonly number[]): number => (list.length === 0 ? 0 : list.reduce((a, b) => a + b, 0) / list.length);

/** Duyệt Học bổng Khuyến khích Học tập: bỏ chọn em nào thì em đó không nhận. */
function Scholarship({ school, report }: { school: SchoolState; report: ChuyenReport }) {
  const [off, setOff] = useState<ReadonlySet<string>>(new Set()), people = report.scholars.flatMap((id) => { const s = school.students.find((x) => x.id === id); return s ? [s] : []; });
  const chosen = people.filter((s) => !off.has(s.id)), cost = scholarCost(chosen.length), toggle = (id: string) => { const next = new Set(off); if (!next.delete(id)) next.add(id); setOff(next); };
  if (people.length === 0) return null;
  if (report.grant !== 'cho') return <p className="notice"><span>{report.grant === 'da_trao' ? <><b>Đã trao học bổng.</b> Tổng cộng từ trước tới nay {school.summit.chuyen.granted.count} suất, {formatMillions(school.summit.chuyen.granted.amount)}.</> : 'Học kỳ này không trao học bổng.'}</span></p>;
  return (
    <>
      <h3>Học bổng Khuyến khích Học tập</h3>
      <ul className="learners grants">
        {people.map((s) => (
          <li key={s.id}>
            <button type="button" className="face" aria-label={`Mở hồ sơ ${s.fullName}`} onClick={() => game.openPerson(s.id)}><Portrait look={s.appearance} scale={1} crop="head" lazy /></button>
            <span>{s.fullName} <small>{s.classId}</small><small className="cell-note">{scholarLine(school, s, report.term)}</small></span>
            <button type="button" className="btn btn-small" aria-pressed={!off.has(s.id)} onClick={() => toggle(s.id)}>{off.has(s.id) ? 'Không trao' : 'Trao'}</button>
          </li>
        ))}
      </ul>
      <div className="button-row">
        <button type="button" className="btn btn-gold" disabled={chosen.length === 0 || school.fund < cost} onClick={() => game.run((s) => grantScholars(s, chosen.map((x) => x.id)))}>Duyệt chi {chosen.length} suất · {formatVND(cost)}</button>
        <button type="button" className="btn" onClick={() => game.run((s) => grantScholars(s, []))}>Không trao học kỳ này</button>
      </div>
    </>
  );
}

function Cases({ school, report }: { school: SchoolState; report: ChuyenReport }) {
  const open = report.cases.flatMap((c) => { const s = school.students.find((x) => x.id === c.id); return s ? [{ c, s }] : []; });
  if (open.length === 0) return <p>Không em nào quá sức trong học kỳ này.</p>;
  return (
    <>
      <h3>Các em đang quá sức</h3>
      <ul className="strain-list">
        {open.map(({ c, s }) => {
          const to = lighterClass(school, s);
          return (
            <li key={s.id}>
              <button type="button" className="face" aria-label={`Mở hồ sơ ${s.fullName}`} onClick={() => game.openPerson(s.id)}><Portrait look={s.appearance} scale={2} crop="head" lazy /></button>
              <div>
                <b>{s.fullName}</b> <small>{s.classId}</small>
                <small className="cell-note">{c.reasons.join('. ')}{c.reasons.length > 0 && '.'}</small>
                {c.choice ? <p className="good-text">{c.choice === 'kem' ? 'Đang được kèm riêng và tư vấn.' : `Đã chuyển sang lớp ${s.classId ?? ''}.`}</p> : (
                  <div className="button-row">
                    <button type="button" className="btn btn-small btn-primary" disabled={school.fund < C.strain.coachFee} onClick={() => game.run((x) => coachStudent(x, s.id))}>Kèm riêng, tư vấn · {formatMillions(C.strain.coachFee)}</button>
                    <button type="button" className="btn btn-small" disabled={!to} onClick={() => game.run((x) => moveToLighter(x, s.id))}>{to ? `Chuyển sang ${to}` : 'Hết chỗ chuyển lớp'}</button>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

export function ChuyenTab({ school }: { school: SchoolState }) {
  const classes = chuyenClasses(school), { report } = school.summit.chuyen, mood = chuyenMood(school);
  const elite = (Object.keys(school.streams) as ClassId[]).filter((c) => promotions(school, c).length > 0).sort();
  return (
    <div className="stack">
      <section>
        <h2>Lớp Chuyên</h2>
        {mood !== null && <StatBar label="Hạnh phúc khối Chuyên" value={mood} />}
        {classes.length === 0 ? <p>Chưa có Lớp Chuyên nào. Chọn môn khi công bố điểm sàn, hoặc nâng một lớp chọn đang học.</p> : (
          <div className="squads">
            {classes.map((id) => {
              const list = school.students.filter((s) => s.classId === id), stream = streamOf(school, id), able = stream ? chuyenTeachers(school, stream).length : 0, tired = list.filter((s) => strainOf(school, s.id) >= C.strain.from).length, afar = list.filter((s) => s.lodging).length;
              return (
                <article key={id} className="squad is-open">
                  <div className="squad-head"><b>{id} {streamName(school, id)}</b><span className="num">{list.length} em</span></div>
                  <div className="squad-body">
                    <StatBar label="Áp lực" value={mean(list.map((s) => strainOf(school, s.id)))} inverted />
                    <p>{tired > 0 ? <b className="bad-text">{tired} em quá sức</b> : 'Các em theo kịp'}{afar > 0 && `, ${afar} em xa nhà`}. {able > 0 ? `${able} thầy cô đủ chuẩn` : <span className="bad-text">Không còn thầy cô đủ chuẩn</span>}.</p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
      {elite.length > 0 && (
        <section>
          <h2>Nâng lớp chọn thành Lớp Chuyên</h2>
          {elite.map((id) => (
            <div key={id} className="stream-pick" role="group" aria-label={`Nâng lớp ${id}`}><b>{id} {streamName(school, id)}</b>
              {promotions(school, id).map((p) => <button key={p.id} type="button" className="btn btn-small" disabled={p.problem !== null} title={p.problem ?? undefined} onClick={() => game.run((s) => promoteClass(s, id, p.id))}>{getStream(p.id).name}</button>)}
            </div>
          ))}
        </section>
      )}
      {report && (
        <section>
          <h2>Báo cáo Học kỳ {report.term === 1 ? 'I' : 'II'}, {formatDate(report.on)}</h2>
          <Scholarship key={report.on} school={school} report={report} />
          <Cases school={school} report={report} />
        </section>
      )}
    </div>
  );
}
