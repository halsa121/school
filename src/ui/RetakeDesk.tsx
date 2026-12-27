import { SLUMP_LABEL } from '../engine/slump';
import { assignHelp, helpCost, passOdds, retakeOpen } from '../engine/retake';
import { HELPS, HELP_LABEL, RISK_LABEL, outlook } from '../engine/verdict';
import { SCORED_SUBJECTS, getSubject } from '../data/subjects';
import { formatMark } from '../engine/grades';
import { game } from '../state/store';
import type { RetakeEntry, SchoolState, Student } from '../types';
import { formatMillions } from '../utils/format';
import { Portrait } from './common';

const LIMIT = 6;
/** Lời báo ngắn cho một em đang có nguy cơ: sa sút, hoặc điểm và nền nếp đang ở dưới ngưỡng. */
export function warningOf(s: Student): string | null {
  const risk = outlook(s);
  return risk ? `${RISK_LABEL[risk.verdict]}: ${risk.reasons.join(', ')}` : s.slump ? SLUMP_LABEL[s.slump.kind] : null;
}
/** Những em cần để mắt trong năm học. */
export function WatchList({ school }: { school: SchoolState }) {
  const list = school.students.flatMap((s) => { const why = s.classId ? warningOf(s) : null; return why ? [{ s, why }] : []; }).sort((a, b) => Number(!outlook(a.s)) - Number(!outlook(b.s)));
  if (list.length === 0) return null;
  return (
    <section>
      <h2>Cần để mắt <span className="num">{list.length}</span></h2>
      <div className="pins">
        {list.slice(0, LIMIT).map(({ s, why }) => (
          <button key={s.id} type="button" className="pin" onClick={() => game.openPerson(s.id)}>
            <Portrait look={s.appearance} scale={2} crop="head" anim="idle" />
            <span className="pin-info"><b>{s.fullName}</b><span>{s.classId}</span><span className="note-xau">{why}</span></span>
          </button>
        ))}
      </div>
      {list.length > LIMIT && <p className="muted">Và {list.length - LIMIT} em nữa</p>}
    </section>
  );
}

const SPLIT: readonly { kind: RetakeEntry['kind']; name: string }[] = [{ kind: 'thi_lai', name: 'Thi lại' }, { kind: 'ren_luyen', name: 'Rèn luyện hạnh kiểm' }];
function Row({ school, entry, open }: { school: SchoolState; entry: RetakeEntry; open: boolean }) {
  const s = school.students.find((x) => x.id === entry.id);
  if (!s) return null;
  const opened = school.life.retake?.entries.some((e) => e.help === 'phu_dao') ?? false;
  return (
    <li className="retake-row">
      <button type="button" className="row-name" onClick={() => game.openBook(s.id)}><Portrait look={s.appearance} scale={1} crop="head" /><b>{s.fullName}</b> <span className="muted">{s.classId}</span></button>
      <span>{entry.kind === 'thi_lai' ? `Trung bình ${formatMark(entry.average)}. Thi: ${entry.subjects.map((i) => getSubject(SCORED_SUBJECTS[i] ?? 'van').name).join(', ')}` : 'Hạnh kiểm Yếu'}</span>
      {entry.passed !== null ? <b className={entry.passed ? 'good-text' : 'note-xau'}>{entry.passed ? 'Đạt, được lên lớp' : 'Không đạt, ở lại lớp'}</b>
        : entry.help ? <span><b>{HELP_LABEL[entry.help]}</b>, khả năng đạt <span className="num">{Math.round(passOdds(school, entry, entry.help) * 100)}%</span></span>
          : open && <div className="button-row">{HELPS[entry.kind].map((h) => { const cost = helpCost(h, 1, opened); return <button key={h} type="button" className="btn btn-small" onClick={() => game.run((st) => assignHelp(st, [entry.id], h))}>{HELP_LABEL[h]}<small>{cost > 0 ? `${formatMillions(cost)}, ` : ''}đạt {Math.round(passOdds(school, entry, h) * 100)}%</small></button>; })}</div>}
    </li>
  );
}
/** Danh sách thi lại, rèn luyện hè; hiện từ bế giảng tới hết hè. */
export function SummerDesk({ school }: { school: SchoolState }) {
  const book = school.life.retake;
  if (!book || book.entries.length === 0) return null;
  const open = retakeOpen(school);
  return (
    <section>
      <h2>Thi lại hè {book.year + 1}</h2>
      {SPLIT.map(({ kind, name }) => {
        const list = book.entries.filter((e) => e.kind === kind), waiting = list.filter((e) => e.help === null && e.passed === null).map((e) => e.id);
        if (list.length === 0) return null;
        return (
          <div key={kind}>
            <h3>{name} <span className="num">{list.length}</span></h3>
            {open && waiting.length > 1 && <div className="button-row">{HELPS[kind].map((h) => { const cost = helpCost(h, waiting.length, book.entries.some((e) => e.help === 'phu_dao')); return <button key={h} type="button" className="btn btn-small" onClick={() => game.run((st) => assignHelp(st, waiting, h))}>{HELP_LABEL[h]} cả {waiting.length} em{cost > 0 && <small>{formatMillions(cost)}</small>}</button>; })}</div>}
            <ul className="retake-list">{list.map((e) => <Row key={e.id} school={school} entry={e} open={open} />)}</ul>
          </div>
        );
      })}
    </section>
  );
}
