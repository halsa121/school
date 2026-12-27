import { useState } from 'react';
import { GAME_CONFIG } from '../../config/gameConfig';
import { academicStartYear } from '../../data/calendarVN';
import { HOSTS, PARTNERS, getHost, getPartner } from '../../data/partners';
import { abroadFiles, campProblem, campSize, counselProblem, exchangeCost, exchangeList, exchangeNow, exchangeProblem, goodCerts, hasPartner, hireCounsel, leavePartner, openCamp, partnerFee, partnerProblem, sendExchange, signPartner, type Weeks } from '../../engine/abroad';
import { applyHost, hostDate, hostNow, hostProblem, readiness } from '../../engine/hosting';
import { game } from '../../state/store';
import type { SchoolState } from '../../types';
import { formatDate } from '../../utils/date';
import { formatMillions } from '../../utils/format';
import { Portrait, StatBar } from '../common';

const { partner: P, abroad: A } = GAME_CONFIG.summit;

function Exchange({ school }: { school: SchoolState }) {
  const { partners, exchange } = school.summit, list = exchangeList(school).slice(0, 12);
  const [to, setTo] = useState(partners[0]?.id ?? ''), [weeks, setWeeks] = useState<Weeks>(3), [picked, setPicked] = useState<readonly string[]>(() => list.slice(0, 4).map((s) => s.id));
  if (partners.length === 0) return null;
  if (exchange && exchangeNow(school)) return <section><h3>Trao đổi học sinh</h3><p className="notice"><span>{exchange.ids.length} em đang ở {getPartner(exchange.partnerId)?.name}, về ngày {formatDate(exchange.until)}.</span></p></section>;
  const host = partners.some((p) => p.id === to) ? to : partners[0]!.id, ids = picked.filter((id) => list.some((s) => s.id === id)), problem = exchangeProblem(school, host, ids, weeks);
  return (
    <section>
      <h3>Trao đổi học sinh, Khối 11</h3>
      <div className="segmented segmented-wrap" role="group" aria-label="Trường bạn">{partners.map((p) => <button key={p.id} type="button" aria-pressed={p.id === host} onClick={() => setTo(p.id)}>{getPartner(p.id)?.country}</button>)}</div>
      <div className="segmented exchange-weeks" role="group" aria-label="Thời gian">{([2, 3, 4] as const).map((w) => <button key={w} type="button" aria-pressed={w === weeks} onClick={() => setWeeks(w)}>{w} tuần</button>)}</div>
      {list.length === 0 ? <p>Chưa có em Khối 11 nào đủ điều kiện.</p> : (
        <ul className="pick-list">{list.map((s) => {
          const on = ids.includes(s.id);
          return <li key={s.id}><button type="button" className="btn pick" aria-pressed={on} disabled={!on && ids.length >= P.exchange.max} onClick={() => setPicked(on ? ids.filter((x) => x !== s.id) : [...ids, s.id])}><Portrait look={s.appearance} scale={1} crop="head" lazy /><span><b>{s.fullName}</b><small>{s.classId}</small></span></button></li>;
        })}</ul>
      )}
      {problem && ids.length > 0 && <p className="bad-text">{problem}</p>}
      <div className="button-row"><button type="button" className="btn btn-primary" disabled={problem !== null} onClick={() => game.run((s) => sendExchange(s, host, ids, weeks))}>Cử {ids.length} em đi · {formatMillions(exchangeCost(school, ids.length, weeks))}</button></div>
    </section>
  );
}
function Partners({ school }: { school: SchoolState }) {
  const [leaving, setLeaving] = useState(''), camp = campProblem(school), mine = PARTNERS.filter((p) => hasPartner(school, p.id)), others = PARTNERS.filter((p) => !hasPartner(school, p.id));
  return (
    <>
      <h3>Trường Kết nghĩa <small>{mine.length}/{P.max}</small></h3>
      <dl className="facts facts-one"><div><dt>Chứng chỉ Ngoại ngữ khá</dt><dd>{goodCerts(school)} em</dd></div></dl>
      {mine.length > 0 && <div className="plots">
        {mine.map((d) => <article key={d.id} className="plot is-own"><b>{d.name}</b><span>{d.country}, mỗi năm {formatMillions(partnerFee(school, d.yearly))}</span><button type="button" className="btn btn-small" onClick={() => { if (leaving !== d.id) { setLeaving(d.id); return; } setLeaving(''); game.run((s) => leavePartner(s, d.id)); }}>{leaving === d.id ? 'Bấm lần nữa để dừng' : 'Dừng kết nghĩa'}</button></article>)}
      </div>}
      <Exchange school={school} />
      <section>
        <h3>Trại hè Khoa học – Ngoại ngữ</h3>
        <p className={camp ? 'bad-text' : ''}>{camp ?? `Khoảng ${campSize(school)} em từ nơi khác ghi danh.`}</p>
        <div className="button-row"><button type="button" className="btn btn-primary" disabled={camp !== null} onClick={() => game.run(openCamp)}>Mở Trại hè · {formatMillions(P.camp.setup)}</button></div>
      </section>
      {mine.length < P.max && <section><h3>Lời mời kết nghĩa</h3><div className="plots">
        {others.map((d) => { const problem = partnerProblem(school, d); return <article key={d.id} className="plot"><b>{d.name}</b><span>{d.country}</span>{problem && <span className="bad-text">{problem}</span>}<button type="button" className="btn btn-small btn-primary" disabled={problem !== null} onClick={() => game.run((s) => signPartner(s, d.id))}>Ký kết · {formatMillions(partnerFee(school, d.fee))}</button></article>; })}
      </div></section>}
    </>
  );
}
function Files({ school }: { school: SchoolState }) {
  const files = abroadFiles(school), problem = counselProblem(school);
  return (
    <>
      <h3>Hồ sơ du học, Khối 12</h3>
      <div className="button-row"><button type="button" className="btn btn-primary" disabled={problem !== null} onClick={() => game.run(hireCounsel)}>Mời chuyên viên tư vấn · {formatMillions(A.counsel)}</button></div>
      {problem && <p>{problem}</p>}
      {files.length === 0 ? <p>Chưa có em nào đủ bộ hồ sơ.</p> : (
        <ul className="abroad-files">{files.slice(0, 20).map((f) => (
          <li key={f.student.id}>
            <button type="button" className="face" aria-label={`Mở hồ sơ ${f.student.fullName}`} onClick={() => game.openPerson(f.student.id)}><Portrait look={f.student.appearance} scale={2} crop="head" lazy /></button>
            <div><b>{f.student.fullName}</b><small className={f.lacks ? 'bad-text' : 'muted'}>{f.lacks ?? f.reasons.join(', ')}</small><StatBar label="Hồ sơ" value={f.score} /></div>
          </li>
        ))}</ul>
      )}
      <div className="button-row"><button type="button" className="btn" onClick={() => game.openAlumni('du_hoc')}>Xem Bảng Vàng Du học</button></div>
    </>
  );
}
function Hosting({ school }: { school: SchoolState }) {
  const now = hostNow(school), year = academicStartYear(school.date), past = school.summit.hosts.filter((h) => h.done);
  return (
    <>
      <h3>Quyền đăng cai {year}–{year + 1}</h3>
      {now && <p className="notice"><span>{getHost(now.id).name}, ngày {formatDate(now.on)}{now.done ? `. Khâu tổ chức ${now.score} điểm.` : ''}</span></p>}
      <StatBar label="Sẵn sàng" value={readiness(school)} />
      {!now && <div className="plots">{HOSTS.map((h) => { const problem = hostProblem(school, h.id); return <article key={h.id} className="plot"><b>{h.name}</b><span>{h.note}</span><span>Ngày {formatDate(hostDate(school, h.id, year))}</span>{problem && <span className="bad-text">{problem}</span>}<button type="button" className="btn btn-small btn-primary" disabled={problem !== null} onClick={() => game.run((s) => applyHost(s, h.id))}>Đăng ký · {formatMillions(h.fee)}</button></article>; })}</div>}
      {past.length > 0 && <section><h3>Đã đăng cai <small>{past.length} lần</small></h3><ul className="notes">{past.map((h) => <li key={h.id + h.on}><span className="num">{formatDate(h.on)}</span> {getHost(h.id).name}, {h.score} điểm</li>)}</ul></section>}
    </>
  );
}

type View = 'truong_ban' | 'du_hoc' | 'dang_cai';
const VIEWS: readonly [View, string][] = [['truong_ban', 'Trường bạn'], ['du_hoc', 'Du học'], ['dang_cai', 'Đăng cai']];
/** Hợp tác quốc tế: Trường Kết nghĩa, hồ sơ du học và quyền đăng cai. */
export function WorldTab({ school }: { school: SchoolState }) {
  const [view, setView] = useState<View>('truong_ban');
  return (
    <>
      <div className="segmented subtabs" role="tablist" aria-label="Hợp tác quốc tế">{VIEWS.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={view === id} aria-pressed={view === id} onClick={() => setView(id)}>{label}</button>)}</div>
      {view === 'truong_ban' ? <Partners key={school.summit.partners.length} school={school} /> : view === 'du_hoc' ? <Files school={school} /> : <Hosting school={school} />}
    </>
  );
}
