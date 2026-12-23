import { activeClasses } from '../engine/indicators';
import { game, useGame } from '../state/store';
import type { ClassId, SchoolState } from '../types';

/** Lớp đang xem; lớp cũ đã ra trường thì quay về lớp đầu tiên. */
export function useClass(school: SchoolState): { classId: ClassId | null; classes: ClassId[] } {
  const picked = useGame((s) => s.classId);
  const classes = activeClasses(school);
  return { classId: classes.find((c) => c === picked) ?? classes[0] ?? null, classes };
}

/** Vài lớp thì bày nút, đông lớp thì dùng ô chọn chia theo khối. */
export function ClassPicker({ school }: { school: SchoolState }) {
  const { classId, classes } = useClass(school);
  if (!classId) return null;
  if (classes.length <= 6) return (
    <div className="segmented segmented-wrap" role="group" aria-label="Chọn lớp">
      {classes.map((c) => <button key={c} type="button" aria-pressed={c === classId} onClick={() => game.selectClass(c)}>{c}</button>)}
    </div>
  );
  return (
    <label className="class-select">Lớp
      <select value={classId} onChange={(e) => game.selectClass(e.target.value as ClassId)}>
        {(['10', '11', '12'] as const).map((g) => {
          const list = classes.filter((c) => c.startsWith(g));
          return list.length > 0 && <optgroup key={g} label={`Khối ${g}`}>{list.map((c) => <option key={c} value={c}>{c}</option>)}</optgroup>;
        })}
      </select>
    </label>
  );
}
