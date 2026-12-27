import { IDENTITIES } from '../../data/juniors';
import { chooseIdentity, identityProblem } from '../../engine/identity';
import { renameProblem } from '../../engine/manage';
import { game } from '../../state/store';
import type { SchoolState } from '../../types';
import { formatDate } from '../../utils/date';
import { RenameForm } from '../ManagePanel';

/** Bản sắc Nhà trường, đổi tên trường và lịch sử những cái tên. */
export function IdentityTab({ school }: { school: SchoolState }) {
  const now = school.summit.identity, { names } = school.summit;
  return (
    <>
      <section>
        <h3>Bản sắc Nhà trường {now && <small>từ năm học {now.year}–{now.year + 1}</small>}</h3>
        <div className="plots">
          {IDENTITIES.map((d) => {
            const mine = now?.id === d.id, problem = mine ? null : identityProblem(school, d.id);
            return <button key={d.id} type="button" className="btn choice" aria-pressed={mine} disabled={problem !== null} onClick={() => !mine && game.run((s) => chooseIdentity(s, d.id))}><b>{d.name}</b><small>{problem ?? d.note}</small></button>;
          })}
        </div>
      </section>
      <section>
        <h3>Tên trường</h3>
        {renameProblem(school) === null && <RenameForm key={school.name} school={school} />}
        <ul className="notes">{[...names].reverse().map((n, i) => <li key={n.from + n.name}><b>{n.name}</b>, từ {formatDate(n.from)}{i === 0 && ' tới nay'}</li>)}</ul>
      </section>
    </>
  );
}
