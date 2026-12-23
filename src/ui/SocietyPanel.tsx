import { useState } from 'react';
import { BUDGETS, SOCIETIES, SOCIETY_TIERS, getSociety, type SocietyDef, type SocietyTier } from '../data/societies';
import { advisorChoices, canFound, closeSociety, emptyClubRooms, foundSociety, giveRoom, leaderChoices, needsOf, setAdvisor, setLeader, setSocietyBudget, societyRoom, societySeats, volunteers } from '../engine/societies';
import { advisorOf, foundedSocieties } from '../engine/societyCore';
import { game } from '../state/store';
import type { SchoolState, SocietyId } from '../types';
import { formatDate } from '../utils/date';
import { formatVND } from '../utils/format';
import { Portrait } from './common';

const DAYS = ['chiều Thứ 2', 'chiều Thứ 3', 'chiều Thứ 4', 'chiều Thứ 5', 'chiều Thứ 6', 'tối Thứ 7'] as const;
const TIERS = Object.keys(SOCIETY_TIERS).map(Number) as SocietyTier[];

function Needs({ school, def }: { school: SchoolState; def: SocietyDef }) {
  return <ul className="need-list">{needsOf(school, def.id).map((n) => <li key={n.text} className={n.ok ? 'is-done' : ''}><span>{n.text}</span><small className="num">{n.now}</small><b>{n.ok ? 'Đã đạt' : 'Chưa đạt'}</b></li>)}</ul>;
}

/** Câu lạc bộ chưa mở: tác dụng, điều kiện và nút thành lập. */
function Founding({ school, def, roomId }: { school: SchoolState; def: SocietyDef; roomId?: string | undefined }) {
  const choices = advisorChoices(school, def.id), [picked, setPicked] = useState<string | null>(null), advisorId = choices.some((t) => t.id === picked) ? picked : choices[0]?.id ?? null;
  const fans = volunteers(school, def.id), ready = canFound(school, def.id);
  return (
    <>
      <Needs school={school} def={def} />
      {ready && fans.length > 0 && <div className="faces">{fans.slice(0, 8).map((s) => <button key={s.id} type="button" className="face" title={`${s.fullName}, ${s.classId ?? ''}`} aria-label={`Mở hồ sơ ${s.fullName}`} onClick={() => game.openPerson(s.id)}><Portrait look={s.appearance} scale={1} crop="head" /></button>)}<small className="muted">{fans.length} em muốn vào</small></div>}
      {ready && advisorId && (
        <div className="society-row">
          <label>Cố vấn <select value={advisorId} onChange={(e) => setPicked(e.target.value)}>{choices.map((t) => <option key={t.id} value={t.id}>{t.fullName}</option>)}</select></label>
          <button type="button" className="btn btn-primary" onClick={() => game.run((s) => foundSociety(s, def.id, { roomId: roomId ?? null, advisorId }))}>Thành lập · {formatVND(def.fee)}</button>
        </div>
      )}
    </>
  );
}

/** Câu lạc bộ đã mở: Chủ nhiệm, cố vấn, quỹ, thành viên. */
export function SocietyDesk({ school, id }: { school: SchoolState; id: SocietyId }) {
  const [closing, setClosing] = useState(false), def = getSociety(id), society = school.societies[id];
  if (!society) return null;
  const leaders = leaderChoices(school, id), advisors = advisorChoices(school, id), now = advisorOf(school, society), names = new Map(school.students.map((s) => [s.id, s]));
  const members = society.members.flatMap((m) => names.get(m) ?? []), room = societyRoom(school, id), free = emptyClubRooms(school)[0], current = school.teachers.find((t) => t.id === society.advisorId);
  return (
    <>
      {society.paused.length > 0 && <ul className="need-list">{society.paused.map((p) => <li key={p}><span>{p}</span><b>Tạm ngưng</b></li>)}</ul>}
      <dl className="facts facts-one">
        <div><dt>Thành lập</dt><dd>{formatDate(society.since)}, đã họp {society.sessions} buổi</dd></div>
        <div><dt>Sinh hoạt</dt><dd>{DAYS[def.weekday]}{room ? '' : ', chưa có phòng riêng'}</dd></div>
        {now?.covering && <div><dt>Tạm quyền</dt><dd>{now.covering.fullName} thay {now.teacher.fullName}</dd></div>}
      </dl>
      <div className="society-row">
        <label>Chủ nhiệm <select value={leaders.some((s) => s.id === society.leaderId) ? society.leaderId ?? '' : ''} onChange={(e) => { if (e.target.value) game.run((s) => setLeader(s, id, e.target.value)); }}>{!leaders.some((s) => s.id === society.leaderId) && <option value="">Chưa có ai</option>}{leaders.map((s) => <option key={s.id} value={s.id}>{s.fullName}, {s.classId}</option>)}</select></label>
        <label>Cố vấn <select value={society.advisorId ?? ''} onChange={(e) => { if (e.target.value) game.run((s) => setAdvisor(s, id, e.target.value)); }}>{!current && <option value={society.advisorId ?? ''}>Chưa có ai</option>}{current && !advisors.includes(current) && <option value={current.id}>{current.fullName}</option>}{advisors.map((t) => <option key={t.id} value={t.id}>{t.fullName}</option>)}</select></label>
      </div>
      <div className="segmented segmented-wrap" role="group" aria-label={`Quỹ sinh hoạt ${def.name}`}>
        {BUDGETS.map((b) => <button key={b.id} type="button" aria-pressed={society.budget === b.id} onClick={() => game.run((s) => setSocietyBudget(s, id, b.id))}>{b.name} · {formatVND(Math.round((def.monthly * b.share) / 100_000) * 100_000)}</button>)}
      </div>
      <div className="faces">{members.slice(0, 14).map((s) => <button key={s.id} type="button" className="face" title={`${s.fullName}, ${s.classId ?? ''}`} aria-label={`Mở hồ sơ ${s.fullName}`} onClick={() => game.openPerson(s.id)}><Portrait look={s.appearance} scale={1} crop="head" /></button>)}<small className="muted">{members.length}/{societySeats(school, id)} em</small></div>
      <div className="button-row">
        {!room && free && <button type="button" className="btn btn-small btn-primary" onClick={() => game.run((s) => giveRoom(s, id, free.id))}>Dọn vào phòng trống</button>}
        {closing ? <><button type="button" className="btn btn-small" onClick={() => setClosing(false)}>Giữ lại</button><button type="button" className="btn btn-small btn-danger" onClick={() => game.run((s) => closeSociety(s, id))}>Giải thể {def.name}</button></> : <button type="button" className="btn btn-small" onClick={() => setClosing(true)}>Giải thể</button>}
      </div>
    </>
  );
}

function statusOf(school: SchoolState, def: SocietyDef): { text: string; tone: string } {
  const society = school.societies[def.id];
  if (society) return society.paused.length > 0 ? { text: 'Tạm ngưng', tone: 'is-bad' } : { text: 'Đang hoạt động', tone: 'is-good' };
  if (school.level < def.level) return { text: `Cấp ${def.level}`, tone: 'is-off' };
  const needs = needsOf(school, def.id), done = needs.filter((n) => n.ok).length;
  return done === needs.length ? { text: 'Mở được', tone: 'is-new' } : { text: `${done}/${needs.length}`, tone: '' };
}

/** Mười sáu câu lạc bộ theo bốn bậc; mỗi lần chỉ mở một thẻ. Có `roomId` thì đang chọn câu lạc bộ cho căn phòng trống ấy. */
export function SocietyList({ school, roomId }: { school: SchoolState; roomId?: string }) {
  const [open, setOpen] = useState<SocietyId | null>(null), homeless = roomId ? foundedSocieties(school).filter(([id]) => !societyRoom(school, id)) : [];
  return (
    <>
      {roomId && homeless.length > 0 && <div className="button-row">{homeless.map(([id]) => <button key={id} type="button" className="btn btn-small btn-primary" onClick={() => game.run((s) => giveRoom(s, id, roomId))}>{getSociety(id).name} dọn vào đây</button>)}</div>}
      {TIERS.map((tier) => {
        const list = SOCIETIES.filter((d) => d.tier === tier && !(roomId && school.societies[d.id]));
        return list.length === 0 ? null : (
          <section key={tier}>
            <h3>{SOCIETY_TIERS[tier]}</h3>
            <div className="society-list">
              {list.map((def) => {
                const status = statusOf(school, def), shown = open === def.id;
                return (
                  <article key={def.id} className={`society ${shown ? 'is-open' : ''}`}>
                    <button type="button" className="society-head" aria-expanded={shown} onClick={() => setOpen(shown ? null : def.id)}><b>{def.name}</b><span className={`society-tag ${status.tone}`}>{status.text}</span></button>
                    {shown && <div className="society-body"><ul className="notes">{def.effects.map((e) => <li key={e}>{e}</li>)}</ul>{school.societies[def.id] ? <SocietyDesk school={school} id={def.id} /> : <Founding key={def.id} school={school} def={def} roomId={roomId} />}</div>}
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}
    </>
  );
}
