import { useState } from 'react';
import { SCHOOL_GROUPS, getMajor, getUniversity, groupName } from '../data/universities';
import { formatMark, mean } from '../engine/grades';
import { cutoffOf, valedictorian, wishGroup } from '../engine/wishes';
import { game } from '../state/store';
import type { Alumni, SchoolState, Yearbook } from '../types';
import { formatMillions } from '../utils/format';
import { Portrait } from './common';

const LIMIT = 90;
const formatTotal = (n: number) => n.toFixed(2).replace('.', ',');

function YearPicker({ years, value, onChange }: { years: readonly number[]; value: number; onChange: (year: number) => void }) {
  return <label className="class-select">Khóa<select value={value} onChange={(e) => onChange(Number(e.target.value))}>{years.map((y) => <option key={y} value={y}>{y - 3}–{y}</option>)}</select></label>;
}

/** Bìa kỷ yếu của một khóa: từng lớp, chủ nhiệm, ảnh chung. */
function YearbookPage({ book, people }: { book: Yearbook; people: readonly Alumni[] }) {
  return (
    <section className={`yearbook ${book.tier === 2 ? 'is-grand' : ''}`}>
      <h2>Kỷ yếu khóa {book.year - 3}–{book.year}</h2>
      <p className="yearbook-line">{book.line}</p>
      {book.classes.map((c) => {
        const mates = people.filter((a) => a.records.at(-1)?.classId === c.classId);
        return (
          <div key={c.classId}>
            <h3>Lớp {c.classId}, {c.count} học sinh</h3>
            {c.homeroom && <p className="muted">Chủ nhiệm {c.homeroom}</p>}
            <div className="class-photo">{mates.map((a) => <Portrait key={a.studentId} look={a.appearance} scale={1} crop="head" label={a.fullName} />)}</div>
          </div>
        );
      })}
    </section>
  );
}

function Profiles({ school, year, people }: { school: SchoolState; year: number; people: readonly Alumni[] }) {
  const cohort = school.counters.cohorts.find((c) => c.graduationYear === year), book = school.yearbooks.find((y) => y.year === year);
  return (
    <>
      {cohort && (
        <dl className="facts">
          <div><dt>Sĩ số</dt><dd className="num">{cohort.studentCount}</dd></div>
          <div><dt>Đỗ tốt nghiệp</dt><dd className="num">{Math.round(cohort.passRate)}%</dd></div>
          <div><dt>Điểm trung bình</dt><dd className="num">{formatMark(cohort.averageScore)}</dd></div>
          <div><dt>Đã ủng hộ quỹ</dt><dd className="num">{formatMillions(people.reduce((sum, a) => sum + a.donatedTotal, 0))}</dd></div>
        </dl>
      )}
      {book && <YearbookPage book={book} people={people} />}
      <section>
        <h2>Hồ sơ cựu học sinh</h2>
        <div className="applicants">
          {people.slice(0, LIMIT).map((a) => (
            <article key={a.studentId} className={`applicant ${a.successful ? 'is-selected' : ''}`}>
              <button type="button" className="face" aria-label={`Mở học bạ ${a.fullName}`} onClick={() => game.openBook(a.studentId)}><Portrait look={a.appearance} scale={2} crop="head" /></button>
              <div><b>{a.fullName}</b><p>{a.career}{a.successful ? ', thành đạt' : ''}</p><p className="muted">Tốt nghiệp {formatMark(a.graduationScore)}{a.donatedTotal > 0 ? `, đã ủng hộ ${formatMillions(a.donatedTotal)}` : ''}</p></div>
            </article>
          ))}
        </div>
        {people.length > LIMIT && <p>Hiện {LIMIT}/{people.length} người</p>}
      </section>
    </>
  );
}

/** Bảng Vàng: thủ khoa đầu ra, tỉ lệ đỗ nguyện vọng 1, ai đỗ ngành nào trường nào. */
function GoldenBoard({ year, people }: { year: number; people: readonly Alumni[] }) {
  if (people.some((a) => a.pending)) return <p>Kết quả có vào ngày 20/07/{year}.</p>;
  const best = valedictorian(people, year), passed = people.filter((a) => a.admitted).sort((a, b) => (b.admitted?.total ?? 0) - (a.admitted?.total ?? 0));
  const share = (n: number) => `${Math.round((n / Math.max(1, people.length)) * 100)}%`, first = passed.filter((a) => a.admitted?.wish === 1).length;
  const older = people.filter((a) => !a.admitted && a.universityAdmitted);
  return (
    <>
      {best && (
        <article className="applicant is-selected valedictorian">
          <button type="button" className="face" aria-label={`Mở học bạ ${best.fullName}`} onClick={() => game.openBook(best.studentId)}><Portrait look={best.appearance} scale={3} crop="bust" /></button>
          <div>
            <h2>Thủ khoa đầu ra</h2>
            <b>{best.fullName}</b>
            <p>Điểm tốt nghiệp <b className="num">{formatMark(best.graduationScore)}</b>{best.admitted ? `, đỗ ngành ${getMajor(best.admitted.major)?.name}, ${getUniversity(best.admitted.school)?.name}` : best.topUniversity ? `, đỗ ${best.topUniversity}` : ''}</p>
          </div>
        </article>
      )}
      <dl className="facts">
        <div><dt>Đỗ nguyện vọng 1</dt><dd className="num">{share(first)}</dd></div>
        {SCHOOL_GROUPS.map((g) => <div key={g.id}><dt>{g.name}</dt><dd className="num">{passed.filter((a) => a.admitted && wishGroup(a.admitted) === g.id).length} em</dd></div>)}
      </dl>
      <div className="table-scroll">
        <table className="book-list">
          <thead><tr><th>Cựu học sinh</th><th>Trúng tuyển</th><th>Điểm</th><th>Chuẩn</th><th>Nguyện vọng</th><th>Nghề nghiệp</th></tr></thead>
          <tbody>
            {passed.slice(0, LIMIT).map((a) => a.admitted && (
              <tr key={a.studentId} onClick={() => game.openBook(a.studentId)}>
                <td><button type="button" className="row-name" onClick={(e) => { e.stopPropagation(); game.openBook(a.studentId); }}><Portrait look={a.appearance} scale={1} crop="head" lazy />{a.fullName}</button></td>
                <td><b>{getMajor(a.admitted.major)?.name}</b><small className="cell-note">{getUniversity(a.admitted.school)?.name}, {groupName(wishGroup(a.admitted)).toLocaleLowerCase('vi')}</small></td>
                <td className="num is-strong">{formatTotal(a.admitted.total)}</td><td className="num">{formatTotal(cutoffOf(a.admitted, year))}</td><td className="num">{a.admitted.wish}</td><td>{a.career}</td>
              </tr>
            ))}
            {older.slice(0, LIMIT).map((a) => <tr key={a.studentId} onClick={() => game.openBook(a.studentId)}><td><button type="button" className="row-name" onClick={(e) => { e.stopPropagation(); game.openBook(a.studentId); }}><Portrait look={a.appearance} scale={1} crop="head" lazy />{a.fullName}</button></td><td>{a.topUniversity ?? 'Đại học'}</td><td className="num is-strong">{formatMark(a.graduationScore)}</td><td /><td /><td>{a.career}</td></tr>)}
          </tbody>
        </table>
      </div>
      {passed.length + older.length === 0 && <p>Khóa này chưa có ai đỗ. Trung bình tốt nghiệp {formatMark(mean(people.map((a) => a.graduationScore)))}.</p>}
      {passed.length > LIMIT && <p>Hiện {LIMIT}/{passed.length} em</p>}
    </>
  );
}

export function AlumniPanel({ school }: { school: SchoolState }) {
  const years = [...new Set(school.alumni.map((a) => a.graduationYear))].sort((a, b) => b - a);
  const [view, setView] = useState<'ho_so' | 'bang_vang'>('ho_so'), [chosen, setChosen] = useState<number | null>(null);
  const year = chosen !== null && years.includes(chosen) ? chosen : years[0];
  if (year === undefined) return <p className="panel-intro">Sổ còn trống.</p>;
  const people = school.alumni.filter((a) => a.graduationYear === year);
  return (
    <>
      <div className="class-bar">
        <div className="segmented staff-tabs" role="group" aria-label="Sổ Cựu học sinh">
          <button type="button" aria-pressed={view === 'ho_so'} onClick={() => setView('ho_so')}>Hồ sơ & Kỷ yếu Cựu học sinh</button>
          <button type="button" aria-pressed={view === 'bang_vang'} onClick={() => setView('bang_vang')}>Bảng Vàng Trúng Tuyển Đại học</button>
        </div>
        <YearPicker years={years} value={year} onChange={setChosen} />
      </div>
      {view === 'ho_so' ? <Profiles school={school} year={year} people={people} /> : <GoldenBoard year={year} people={people} />}
    </>
  );
}
