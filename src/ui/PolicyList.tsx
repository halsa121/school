import type { PolicyDef } from '../data/policies';
import { policyProblem, setPolicy } from '../engine/policies';
import { game } from '../state/store';
import type { SchoolState } from '../types';

/** Các điều nội quy, đổi lúc nào cũng được miễn đã qua thời gian chờ. */
export function PolicyList({ school, rules }: { school: SchoolState; rules: readonly PolicyDef[] }) {
  return (
    <ul className="policies">
      {rules.map((p) => {
        const now = p.options.find((o) => o.id === school.policies[p.id]), problem = policyProblem(school, p.id);
        return (
          <li key={p.id}>
            <h4>{p.name}</h4>
            <div className="segmented segmented-wrap" role="group" aria-label={p.name}>
              {p.options.map((o) => <button key={o.id} type="button" aria-pressed={o === now} disabled={problem !== null && o !== now} title={problem ?? undefined} onClick={() => { if (o !== now) game.run((s) => setPolicy(s, p.id, o.id)); }}>{o.name}</button>)}
            </div>
            <p className="light">{now?.effect}.{problem ? ` ${problem}` : ''}</p>
          </li>
        );
      })}
    </ul>
  );
}
