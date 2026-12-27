import { useState } from 'react';
import { GAME_CONFIG } from '../config/gameConfig';
import { SCHOOL_GROUPS, getMajor, getUniversity, groupName } from '../data/universities';
import { formatMark, mean } from '../engine/grades';
import { cutoffOf, valedictorian, wishGroup } from '../engine/wishes';
import { game, useGame } from '../state/store';
import type { Alumni, SchoolState } from '../types';
import { formatMillions } from '../utils/format';
import { AlbumPage } from './AlbumPage';
import { FundPage } from './FundPage';
import { Portrait } from './common';

const LIMIT = 90;
const formatTotal = (n: number) => n.toFixed(2).replace('.', ',');

function YearPicker({ years, value, onChange }: { years: readonly number[]; value: number; onChange: (year: number) => void }) {
  return <label className="class-select">Khóa<select value={value} onChange={(e) => onChange(Number(e.target.value))}>{years.map((y) => <option key={y} value={y}>{y - 3}–{y}</option>)}</select></label>;
}

function Profiles({ school, year, people }: { school: SchoolState; year: number; people: readonly Alumni[] }) {
  const cohort = school.counters.cohorts.find((c) => c.graduationYear === year);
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
  const best = valedictorian(people, year), passed = people.filter((a) => a.admitted).sort((a, b) => Number(b.admitted?.via === 'tuyen_thang') - Number(a.admitted?.via === 'tuyen_thang') || (b.admitted?.total ?? 0) - (a.admitted?.total ?? 0));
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
        {passed.some((a) => a.admitted?.via === 'tuyen_thang') && <div><dt>Tuyển thẳng</dt><dd className="num">{passed.filter((a) => a.admitted?.via === 'tuyen_thang').length} em</dd></div>}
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
                <td className="num is-strong">{formatTotal(a.admitted.total)}</td><td className="num">{formatTotal(cutoffOf(a.admitted, year))}</td><td><span className="num">{a.admitted.wish}</span>{a.admitted.via && <small className={`via via-${a.admitted.via}`}>{a.admitted.via === 'tuyen_thang' ? 'Tuyển thẳng' : 'Xét kết hợp'}</small>}{a.grant && <small className="cell-note">{a.grant === 'du_hoc' ? 'Suất du học' : 'Học bổng đầu vào'}</small>}</td><td>{a.career}</td>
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

/** Bảng Vàng Du học: ai đi đâu, học bổng bao nhiêu, nhờ điều gì, và ai đã trở về góp sức. */
function AbroadBoard({ school }: { school: SchoolState }) {
  const { abroad } = school.summit, faces = new Map(school.alumni.map((a) => [a.studentId, a])), back = abroad.filter((e) => e.back).length;
  if (abroad.length === 0) return <p>Bảng còn trống. Các trường nước ngoài trả lời ngày 10/05 hằng năm.</p>;
  return (
    <>
      <dl className="facts"><div><dt>Đã đi du học</dt><dd className="num">{abroad.length} em</dd></div><div><dt>Học bổng toàn phần</dt><dd className="num">{abroad.filter((e) => e.share === 100).length} em</dd></div><div><dt>Trở về góp sức</dt><dd className="num">{back} người</dd></div></dl>
      <ul className="abroad-files">{abroad.slice(0, LIMIT).map((e) => {
        const a = faces.get(e.id);
        return <li key={e.id}>{a ? <button type="button" className="face" aria-label={`Mở học bạ ${e.name}`} onClick={() => game.openBook(e.id)}><Portrait look={a.appearance} scale={2} crop="head" lazy /></button> : <span />}<div><b>{e.name}</b><span>{e.school}, {e.country}. Học bổng {e.share}%, khóa {e.year}</span><small className="muted">{e.reasons.join(', ')}{e.back ? `. Trở về góp sức từ ${e.back}` : ''}</small></div></li>;
      })}</ul>
    </>
  );
}

export function AlumniPanel({ school }: { school: SchoolState }) {
  const years = [...new Set(school.alumni.map((a) => a.graduationYear))].sort((a, b) => b - a);
  const view = useGame((s) => s.alumniView), setView = game.openAlumni, [chosen, setChosen] = useState<number | null>(null);
  const year = chosen !== null && years.includes(chosen) ? chosen : years[0];
  if (year === undefined) return <p className="panel-intro">Sổ còn trống.</p>;
  const people = school.alumni.filter((a) => a.graduationYear === year);
  return (
    <>
      <div className="class-bar">
        <div className="segmented subtabs" role="group" aria-label="Sổ Cựu học sinh">
          <button type="button" aria-pressed={view === 'album'} onClick={() => setView('album')}>Album kỷ yếu</button>
          <button type="button" aria-pressed={view === 'ho_so'} onClick={() => setView('ho_so')}>Hồ sơ</button>
          <button type="button" aria-pressed={view === 'bang_vang'} onClick={() => setView('bang_vang')}>Bảng Vàng Đại học</button>
          {school.level >= GAME_CONFIG.summit.abroad.level && <button type="button" aria-pressed={view === 'du_hoc'} onClick={() => setView('du_hoc')}>Bảng Vàng Du học</button>}
          <button type="button" aria-pressed={view === 'quy'} onClick={() => setView('quy')}>Quỹ học bổng</button>
        </div>
        {view !== 'quy' && view !== 'du_hoc' && <YearPicker years={years} value={year} onChange={setChosen} />}
      </div>
      {view === 'quy' ? <FundPage school={school} /> : view === 'du_hoc' ? <AbroadBoard school={school} /> : view === 'album' ? <AlbumPage school={school} year={year} /> : view === 'ho_so' ? <Profiles school={school} year={year} people={people} /> : <GoldenBoard year={year} people={people} />}
    </>
  );
}
