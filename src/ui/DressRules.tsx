import { DRESS_GROUPS } from '../data/policies';
import { dressRepeaters } from '../engine/dressPatrol';
import { dressLabel } from '../engine/wardrobe';
import { game } from '../state/store';
import type { SchoolState } from '../types';
import { PolicyList } from './PolicyList';

/** Quy định mặc đồng phục: hôm nay mặc gì, tuần này ai hay mặc sai, rồi tới từng điều. */
export function DressRules({ school }: { school: SchoolState }) {
  const { dress } = school.life, repeat = dressRepeaters(school), faults = dress.day === school.date ? dress.faults.length : null;
  return (
    <>
      <dl className="facts">
        <div><dt>Hôm nay</dt><dd>{dressLabel(school)}</dd></div>
        {faults !== null && <div><dt>Sáng nay ở cổng</dt><dd>{faults === 0 ? 'không ai mặc sai' : `${faults} em mặc sai`}</dd></div>}
        {repeat.length > 0 && <div><dt>Tái phạm tuần này</dt><dd>{repeat.slice(0, 6).map(({ student, times }, i) => <span key={student.id}>{i > 0 && ', '}<button type="button" className="link" onClick={() => game.openPerson(student.id)}>{student.fullName}</button> {times} lần</span>)}{repeat.length > 6 && ` và ${repeat.length - 6} em khác`}</dd></div>}
      </dl>
      {DRESS_GROUPS.map((g) => <section key={g.name}><h3>{g.name}</h3><PolicyList school={school} rules={g.rules} /></section>)}
    </>
  );
}
