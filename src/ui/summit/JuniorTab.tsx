import { useState } from 'react';
import { GAME_CONFIG } from '../../config/gameConfig';
import { CHECKS, FEES, JUNIOR_UNIFORMS, MEALS, STAGES } from '../../data/juniors';
import { getSubject } from '../../data/subjects';
import { addRoute, anyStage, dismissLead, dropRoute, hireLead, juniorBudget, kitchenProblem, leadOf, openStage, pupilCount, routeChoices, routeRiders, safetyRisk, seatsPerGrade, setFee, setJuniorUniform, setLunch, setMinder, setSite, stageOpen, stageProblem } from '../../engine/juniors';
import { formatMark } from '../../engine/grades';
import { game } from '../../state/store';
import type { SchoolState } from '../../types';
import { formatDate } from '../../utils/date';
import { formatMillions, formatVND } from '../../utils/format';

const J = GAME_CONFIG.summit.juniors;
/** Có khối thiếu người phụ trách, hoặc bữa trưa và xe đang lơ là. */
export const juniorAlert = (school: SchoolState): boolean => { const risk = safetyRisk(school); return school.summit.juniors.blocks.some((b) => !leadOf(school, b.grade)) || risk.lunch > 0.02 || risk.bus > 0.02; };
const riskText = (r: number): { text: string; bad: boolean } => (r > 0.02 ? { text: 'Dễ có sự cố', bad: true } : r > 0.006 ? { text: 'Tạm ổn', bad: false } : { text: 'An toàn', bad: false });

/** Tuyển và thay giáo viên phụ trách từng khối. */
export function LeadDesk({ school }: { school: SchoolState }) {
  const { blocks, market } = school.summit.juniors, [leaving, setLeaving] = useState<number | null>(null);
  return (
    <section>
      <h2>Phụ trách khối THCS, Tiểu học</h2>
      <ul className="dorm-list branch-list">
        {blocks.map((b) => {
          const lead = leadOf(school, b.grade);
          return lead
            ? <li key={b.grade}><div><b>Khối {b.grade}: {lead.name}</b><small>Chuyên môn {lead.skill}, lương {formatMillions(lead.salary)}/tháng</small></div><button type="button" className="btn btn-small" onClick={() => { if (leaving !== b.grade) { setLeaving(b.grade); return; } setLeaving(null); game.run((s) => dismissLead(s, b.grade)); }}>{leaving === b.grade ? 'Xác nhận' : 'Cho thôi'}</button></li>
            : market.list.filter((t) => t.grade === b.grade).map((t) => <li key={t.id}><div><b>Khối {b.grade}: {t.name}</b><small className="bad-text">Chưa có người. Chuyên môn {t.skill}, lương {formatMillions(t.salary)}/tháng</small></div><button type="button" className="btn btn-small btn-primary" onClick={() => game.run((s) => hireLead(s, t.id))}>Nhận việc</button></li>);
        })}
      </ul>
    </section>
  );
}

function Stages({ school }: { school: SchoolState }) {
  const left = STAGES.filter((d) => !stageOpen(school, d.id));
  if (left.length === 0) return null;
  return (
    <>
      <h3>Mở thêm bậc học</h3>
      <div className="plots">
        {left.map((d) => {
          const problem = stageProblem(school, d.id);
          return <article key={d.id} className="plot is-own"><b>{d.full}</b>{problem && <span className="bad-text">{problem}</span>}<button type="button" className="btn btn-small btn-primary" disabled={problem !== null} onClick={() => game.run((s) => openStage(s, d.id))}>Mở bậc {d.name} · {formatMillions(J.cost[d.id])}</button></article>;
        })}
      </div>
    </>
  );
}
function Overview({ school }: { school: SchoolState }) {
  const { blocks, book, leavers } = school.summit.juniors, seats = seatsPerGrade(school), b = juniorBudget(school), gain = b.fees + b.service - b.cost - b.salaries;
  return (
    <>
      <dl className="facts facts-one">
        <div><dt>Đang học</dt><dd>{pupilCount(school)} em, {blocks.length} khối</dd></div>
        <div><dt>Mỗi tháng học</dt><dd className={gain >= 0 ? 'good-text' : 'bad-text'}>Thu {formatVND(b.fees + b.service)}, chi {formatVND(b.cost + b.salaries)}</dd></div>
        {book.month && <div><dt>Tháng {Number(book.month.slice(5))}</dt><dd>{formatVND(book.fees + book.service - book.cost)}</dd></div>}
      </dl>
      <div className="table-scroll">
        <table>
          <thead><tr><th>Khối</th><th>Sĩ số</th><th>Nề nếp</th><th>Chất lượng</th></tr></thead>
          <tbody>{blocks.map((x) => { const lead = leadOf(school, x.grade); return <tr key={x.grade}><th scope="row">Lớp {x.grade}<small className={`cell-note ${lead ? '' : 'bad-text'}`}>{lead?.name ?? 'Chưa có người phụ trách'}</small></th><td className="num">{x.pupils}/{seats}</td><td className={`num ${x.order < 55 ? 'bad-text' : ''}`}>{Math.round(x.order)}</td><td className={`num ${x.quality < 55 ? 'bad-text' : ''}`}>{Math.round(x.quality)}</td></tr>; })}</tbody>
        </table>
      </div>
      <div className="button-row"><button type="button" className="btn btn-primary" onClick={() => game.openStaffTab('chuc_vu')}>Chọn người phụ trách</button></div>
      {leavers && <p className="good-text">{leavers.pupils} em Lớp 9 khóa {leavers.year} vừa ra trường, chờ thi vào Lớp 10.</p>}
      <Stages school={school} />
    </>
  );
}
function Service({ school }: { school: SchoolState }) {
  const { lunch, routes, incident } = school.summit.juniors, risk = safetyRisk(school), eat = riskText(risk.lunch), ride = riskText(risk.bus), kitchen = kitchenProblem(school), [name, setName] = useState(''), choices = routeChoices(school), picked = choices.includes(name) ? name : choices[0] ?? '';
  return (
    <>
      <h3>Bán trú trưa {lunch.on && <small className={eat.bad ? 'bad-text' : 'good-text'}>{eat.text}</small>}</h3>
      {!lunch.on ? <div className="button-row"><button type="button" className="btn btn-primary btn-small" disabled={kitchen !== null} onClick={() => game.run((s) => setLunch(s, { on: true }))}>Mở bán trú trưa</button>{kitchen && <span className="muted">{kitchen}</span>}</div> : (
        <>
          <div className="segmented segmented-wrap" role="group" aria-label="Suất ăn">{MEALS.map((m) => <button key={m.id} type="button" aria-pressed={lunch.meal === m.id} onClick={() => lunch.meal !== m.id && game.run((s) => setLunch(s, { meal: m.id }))}>{m.name}</button>)}</div>
          <div className="segmented segmented-wrap" role="group" aria-label="Kiểm thực phẩm">{CHECKS.map((c, i) => <button key={c} type="button" aria-pressed={lunch.checks === i} onClick={() => lunch.checks !== i && game.run((s) => setLunch(s, { checks: i as 0 | 1 | 2 }))}>{c}{J.lunch.checks[i] ? ` · ${formatMillions(J.lunch.checks[i] ?? 0)}` : ''}</button>)}</div>
          <div className="button-row"><button type="button" className="btn btn-small" onClick={() => game.run((s) => setLunch(s, { on: false }))}>Dừng bán trú</button></div>
        </>
      )}
      <h3>Xe đưa đón theo tuyến {routes.length > 0 && <small className={ride.bad ? 'bad-text' : 'good-text'}>{ride.text}</small>}</h3>
      <ul className="dorm-list branch-list is-stack">
        {routes.map((r) => <li key={r.id}><div><b>{r.name}</b><small>Xe {r.seats} chỗ, chở {routeRiders(school, r)} em</small></div><span className="button-row"><button type="button" className="btn btn-small" aria-pressed={r.minder} onClick={() => game.run((s) => setMinder(s, r.id, !r.minder))}>{r.minder ? 'Có người trông xe' : 'Không ai trông xe'}</button><button type="button" className="btn btn-small" onClick={() => game.run((s) => dropRoute(s, r.id))}>Dừng tuyến</button></span></li>)}
      </ul>
      {routes.length < J.route.max && picked && (
        <div className="button-row">
          <label className="elite-pick">Khu vực <select value={picked} onChange={(e) => setName(e.target.value)}>{choices.map((c) => <option key={c} value={c}>{c}</option>)}</select></label>
          {([16, 29] as const).map((n) => <button key={n} type="button" className="btn btn-small btn-gold" disabled={school.fund < J.route.seats[n][0]} onClick={() => game.run((s) => addRoute(s, picked, n))}>Xe {n} chỗ · {formatMillions(J.route.seats[n][0])}</button>)}
        </div>
      )}
      {incident && <p className="bad-text">Sự cố gần nhất: {incident.kind === 'an_trua' ? 'bữa trưa' : 'xe đưa đón'}, ngày {formatDate(incident.on)}</p>}
    </>
  );
}
function Life({ school }: { school: SchoolState }) {
  const j = school.summit.juniors;
  return (
    <>
      <h3>Nơi học</h3>
      <div className="segmented segmented-wrap" role="group" aria-label="Nơi học">{([['chinh', 'Dãy riêng ở trường chính'], ['phan_hieu', 'Phân hiệu, Cơ sở 2']] as const).map(([id, label]) => <button key={id} type="button" aria-pressed={j.site === id} onClick={() => j.site !== id && game.run((s) => setSite(s, id))}>{label}</button>)}</div>
      <h3>Học phí</h3>
      <div className="segmented segmented-wrap" role="group" aria-label="Học phí">{FEES.map((f) => <button key={f.id} type="button" aria-pressed={j.fee === f.id} onClick={() => j.fee !== f.id && game.run((s) => setFee(s, f.id))}>{f.name} · {formatMillions(J.fee[f.id][0])}</button>)}</div>
      {STAGES.filter((d) => stageOpen(school, d.id)).map((d) => (
        <div key={d.id}>
          <h3>Đồng phục {d.name}</h3>
          <div className="plots">{JUNIOR_UNIFORMS[d.id].map((u, i) => <button key={u} type="button" className="btn choice" aria-pressed={j.uniform[d.id] === i} onClick={() => j.uniform[d.id] !== i && game.run((s) => setJuniorUniform(s, d.id, i))}><small>{u}</small></button>)}</div>
        </div>
      ))}
      <h3>Học sinh tiêu biểu</h3>
      <ul className="notes">{[...j.blocks].reverse().map((b) => <li key={b.grade}><b>Lớp {b.grade}</b>: {b.stars.map((s) => `${s.name} ${formatMark(s.average)}${s.subject ? `, nổi trội ${getSubject(s.subject).name}` : ''}`).join('; ')}</li>)}</ul>
    </>
  );
}

const PARTS = [{ id: 'khoi', label: 'Các khối', Body: Overview }, { id: 'dich_vu', label: 'Bán trú, xe tuyến', Body: Service }, { id: 'nep', label: 'Nếp trường', Body: Life }] as const;
/** Trường Liên cấp: bậc THCS, Tiểu học vận hành theo khối. */
export function JuniorTab({ school }: { school: SchoolState }) {
  const [part, setPart] = useState<(typeof PARTS)[number]['id']>('khoi'), now = PARTS.find((p) => p.id === part) ?? PARTS[0];
  if (!anyStage(school)) return <section><Stages school={school} /></section>;
  return (
    <section>
      <div className="segmented subtabs" role="tablist" aria-label="Trường Liên cấp">{PARTS.map((p) => <button key={p.id} type="button" role="tab" aria-selected={p === now} aria-pressed={p === now} onClick={() => setPart(p.id)}>{p.label}</button>)}</div>
      <now.Body school={school} />
    </section>
  );
}
