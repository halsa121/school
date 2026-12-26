import { useState } from 'react';
import { classmates } from '../engine/classLife';
import { formatMark, standingOf } from '../engine/grades';
import { ROMANCE_STAGES, TIERS, affinityBetween, friendGroups, romanceOf, tierOf } from '../engine/relations';
import { game } from '../state/store';
import type { ClassId, SchoolState, Student } from '../types';
import { Portrait } from './common';

const given = (s: Student) => s.fullName.split(' ').slice(-1)[0] ?? s.fullName;
interface Tie { a: Student; b: Student; affinity: number; love: number }

/** Sơ đồ quan hệ của một lớp: các em đứng quanh vòng tròn, hội bạn thân đứng cạnh nhau. */
export function RelationMap({ school, classId }: { school: SchoolState; classId: ClassId }) {
  const mates = classmates(school, classId), groups = friendGroups(mates);
  const [picked, setPicked] = useState<string | null>(null);
  const grouped = new Set(groups.flatMap((g) => g.members.map((m) => m.id)));
  const ring = [...groups.flatMap((g) => g.members), ...mates.filter((s) => !grouped.has(s.id))];
  const place = new Map(ring.map((s, i) => { const angle = (i / ring.length) * Math.PI * 2 - Math.PI / 2; return [s.id, { x: 50 + Math.cos(angle) * 42, y: 50 + Math.sin(angle) * 42 }] as const; }));
  const ties: Tie[] = [];
  mates.forEach((a, i) => mates.slice(i + 1).forEach((b) => {
    const known = a.friends.some((f) => f.studentId === b.id), affinity = affinityBetween(a, b), r = romanceOf(school, a.id);
    if (known) ties.push({ a, b, affinity, love: r && (r.a === b.id || r.b === b.id) ? r.stage : 0 });
  }));
  // Không chọn ai thì chỉ vẽ những sợi đáng chú ý, cho khỏi rối.
  const shown = ties.filter((t) => (picked ? t.a.id === picked || t.b.id === picked : t.love > 0 || t.affinity < 11 || t.affinity >= 40));
  const me = mates.find((s) => s.id === picked), mine = me ? ties.filter((t) => t.a.id === me.id || t.b.id === me.id).sort((x, y) => y.affinity - x.affinity) : [];
  const sour = ties.filter((t) => t.affinity < 11).sort((x, y) => x.affinity - y.affinity);
  const love = school.romances.filter((r) => mates.some((s) => s.id === r.a));
  const name = (id: string) => mates.find((s) => s.id === id)?.fullName ?? '';
  return (
    <div className="relation">
      <div className="relation-ring">
        <svg viewBox="0 0 100 100" shapeRendering="crispEdges" aria-hidden="true">
          {shown.map((t) => { const p = place.get(t.a.id), q = place.get(t.b.id); return p && q ? <line key={t.a.id + t.b.id} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={t.love > 0 ? '#e0698c' : tierOf(t.affinity).color} strokeWidth={t.love > 0 || t.affinity >= 80 ? 1 : 0.6} strokeDasharray={t.affinity <= 15 ? '1.6 1.2' : undefined} /> : null; })}
        </svg>
        {ring.map((s) => { const p = place.get(s.id); return p && (
          <button key={s.id} type="button" className={`relation-face ${me && s.id !== me.id && !mine.some((t) => t.a.id === s.id || t.b.id === s.id) ? 'is-dim' : ''}`} style={{ left: `${p.x}%`, top: `${p.y}%` }} aria-pressed={picked === s.id} aria-label={s.fullName} title={s.fullName} onClick={() => setPicked(picked === s.id ? null : s.id)}>
            <Portrait look={s.appearance} scale={1} crop="head" /><span>{given(s)}</span>
          </button>
        ); })}
      </div>
      <div className="stack">
        <ul className="relation-key">{TIERS.map((t) => <li key={t.id}><i style={{ background: t.color }} />{t.label}<small className="num"> từ {t.from}</small></li>)}<li><i style={{ background: '#e0698c' }} />Quý mến nhau</li></ul>
        {me ? (
          <section>
            <h3>{me.fullName}</h3>
            <p className="muted">Trung bình {formatMark(standingOf(me).average)}. <button type="button" className="link" onClick={() => game.openPerson(me.id)}>Mở hồ sơ</button></p>
            {mine.length === 0 ? <p>Em chưa thân với ai trong lớp.</p> : (
              <ul className="relation-list">{mine.map((t) => { const other = t.a.id === me.id ? t.b : t.a; return <li key={other.id}><span>{other.fullName}</span><b style={{ color: tierOf(t.affinity).color }}>{t.love > 0 ? ROMANCE_STAGES[t.love] : tierOf(t.affinity).label}</b><span className="num">{Math.round(t.affinity)}</span></li>; })}</ul>
            )}
          </section>
        ) : (
          <>
            <section>
              <h3>Hội bạn thân</h3>
              {groups.length === 0 ? <p>Chưa có hội nào.</p>
                : <ul className="relation-groups">{groups.map((g) => <li key={g.id}><b>{g.name}</b><span>{g.members.map(given).join(', ')}</span></li>)}</ul>}
            </section>
            <section>
              <h3>Đang có chuyện</h3>
              {sour.length === 0 ? <p>Lớp đang yên ấm.</p>
                : <ul className="relation-list">{sour.map((t) => <li key={t.a.id + t.b.id}><span>{t.a.fullName} và {t.b.fullName}</span><b style={{ color: tierOf(t.affinity).color }}>{tierOf(t.affinity).label}</b></li>)}</ul>}
            </section>
            <section>
              <h3>Tình cảm học đường</h3>
              {love.length === 0 ? <p>Chưa có ai để ý ai.</p>
                : <ul className="relation-list">{love.map((r) => <li key={r.a}><span>{name(r.a)} và {name(r.b)}</span><b style={{ color: '#c04a70' }}>{ROMANCE_STAGES[r.stage]}</b></li>)}</ul>}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
