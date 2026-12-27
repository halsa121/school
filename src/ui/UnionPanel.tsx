import { postHolder } from '../engine/posts';
import { assignLabour } from '../engine/labour';
import { labourClass, labourSaving, patrolTeam, unionMembers, unionReady } from '../engine/union';
import { game } from '../state/store';
import type { ClassId, SchoolState, Student } from '../types';
import { formatDate } from '../utils/date';
import { Portrait } from './common';

const Faces = ({ people }: { people: readonly Student[] }) => <div className="faces">{people.map((s) => <button key={s.id} type="button" className="face" title={`${s.fullName}, ${s.classId ?? ''}`} aria-label={`Mở hồ sơ ${s.fullName}`} onClick={() => game.openPerson(s.id)}><Portrait look={s.appearance} scale={1} crop="head" /></button>)}</div>;

/** Đoàn trường: Đội Xung kích tuần này, Đoàn viên, lịch lao động. */
export function UnionPanel({ school, classes }: { school: SchoolState; classes: readonly ClassId[] }) {
  const members = unionMembers(school), ready = unionReady(school), next = labourClass(school), leader = postHolder(school, 'doan');
  const saving = Math.round(labourSaving(school) * 1000) / 10;
  return (
    <>
      <dl className="facts">
        <div><dt>Phụ trách Đoàn</dt><dd>{leader ? leader.fullName : 'Chưa có ai'}</dd></div>
        <div><dt>Đoàn viên</dt><dd className="num">{members.length}/{school.students.length}</dd></div>
        <div><dt>Đủ điều kiện</dt><dd className="num">{ready.length} em chờ kết nạp</dd></div>
        <div><dt>Bảo trì tháng này</dt><dd className="num">{saving > 0 ? `đỡ ${String(saving).replace('.', ',')}%` : 'chưa giảm'}</dd></div>
      </dl>
      <div className="two-columns">
        <section><h3>Đội Xung kích tuần này</h3><Faces people={patrolTeam(school)} /></section>
        <section><h3>Sẽ kết nạp đợt tới</h3>{ready.length ? <Faces people={ready.slice(0, 18)} /> : <p>Chưa có em nào.</p>}</section>
      </div>
      <section>
        <h3>Lớp lao động cuối tuần</h3>
        <div className="segmented segmented-wrap" role="group" aria-label="Lớp lao động cuối tuần này">
          {classes.map((c) => <button key={c} type="button" aria-pressed={c === next} onClick={() => { if (c !== next) game.run((s) => assignLabour(s, c)); }}>{c}</button>)}
        </div>
        {next && school.labour.turns[next] && <p className="muted">Lớp {next} trực lần gần nhất ngày {formatDate(school.labour.turns[next] ?? '')}.</p>}
      </section>
    </>
  );
}
