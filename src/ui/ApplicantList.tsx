import { getSubject } from '../data/subjects';
import { RANK_LABEL, formatMark, roughRank } from '../engine/grades';
import type { Student } from '../types';
import { Portrait } from './common';

/** Danh sách xét hồ sơ: ảnh thẻ, họ tên và học lực, đúng những gì có trên hồ sơ nộp vào. */
export function ApplicantList({ applicants, chosen, onToggle }: { applicants: readonly Student[]; chosen: ReadonlySet<string>; onToggle: (id: string) => void }) {
  return (
    <ol className="file-list">
      {applicants.map((s) => {
        const on = chosen.has(s.id), rank = roughRank(s.entryAverage);
        return (
          <li key={s.id}>
            <button type="button" className={`file-row ${on ? 'is-selected' : ''}`} aria-pressed={on} onClick={() => onToggle(s.id)}>
              <span className="file-photo"><Portrait look={s.appearance} scale={2} crop="head" lazy /></span>
              <span className="file-text">
                <b>{s.fullName}</b>
                <span className={`rank rank-${rank}`}>{RANK_LABEL[rank]} <span className="num">{formatMark(s.entryAverage)}</span></span>
                {s.best && <span className="file-best">Giỏi {getSubject(s.best).short}</span>}
              </span>
              <span className="file-mark" aria-hidden="true">{on ? '✓' : ''}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
