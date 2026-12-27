import { useState, type ReactNode } from 'react';
import { ethnicityLabel } from '../data/ethnicities';
import { getFamilyBackground } from '../data/families';
import { FIELD_LABEL, MARK_KINDS, PASS_SUBJECTS, POTENTIAL_LABEL, SCORED_SUBJECTS, getSubject } from '../data/subjects';
import { bandText } from '../data/elite';
import { academicStartYear } from '../data/calendarVN';
import { GAME_CONFIG } from '../config/gameConfig';
import { BLOCK_NAME, getMajor, getUniversity, groupName } from '../data/universities';
import { ADVICE, LIGHT_LABEL, adviceProblem, adviseWishes, cutoffOf, estimate, examYear, lightOf, overallLight, wishGroup, wishName, type Light } from '../engine/wishes';
import { CONDUCT_LABEL, RANKS, RANK_LABEL, RANK_NOTE, conductOf, formatMark, mean, overallAverage, standingOf, subjectResults } from '../engine/grades';
import { game, useGame } from '../state/store';
import type { AcademicRank, Alumni, Appearance, Conduct, Grade, Potential, SchoolState, SemesterBook, Student, Wish, YearRecord } from '../types';
import { formatDate } from '../utils/date';
import { ClassPicker, useClass } from './ClassPicker';
import { Logo } from './LogoPicker';
import { insightText } from '../engine/insight';
import { bonusOf, totalWith } from '../engine/advantage';
import { homeText } from '../engine/lodging';
import { Modal, Portrait, TraitTag } from './common';
import { InfoButton } from './Info';
import { lastRecord, verdictLine } from '../engine/verdict';
import { SummerDesk, WatchList, warningOf } from './RetakeDesk';

const lastWord = (name: string) => name.split(' ').slice(-1)[0] ?? name;
const genderLabel = { nam: 'Nam', nu: 'Nữ' } as const;
const byName = (a: Student, b: Student) => lastWord(a.fullName).localeCompare(lastWord(b.fullName), 'vi') || a.fullName.localeCompare(b.fullName, 'vi');

export const RankTag = ({ rank, children }: { rank: AcademicRank; children?: ReactNode }) => <span className={`rank rank-${rank}`}>{RANK_LABEL[rank]}{children}</span>;

// ---------------------------------------------------------------------------
// Danh sách theo lớp
// ---------------------------------------------------------------------------

function RankRatio({ students }: { students: readonly Student[] }) {
  const counts = RANKS.map((rank) => ({ rank, n: students.filter((s) => standingOf(s).rank === rank).length }));
  return (
    <div className="ratio">
      <div className="ratio-bar" aria-hidden="true">{counts.filter((c) => c.n > 0).map((c) => <span key={c.rank} className={`rank-${c.rank}`} style={{ flexGrow: c.n }} />)}</div>
      <ul>{counts.map((c) => <li key={c.rank}><span className={`dot rank-${c.rank}`} />{RANK_LABEL[c.rank]} <b className="num">{c.n}</b> <span className="muted">({students.length ? Math.round((c.n / students.length) * 100) : 0}%)</span></li>)}</ul>
    </div>
  );
}

type SortKey = 'ten' | 'diem' | 'hanh_kiem';
const SORTS: Record<SortKey, { label: string; compare: (a: Student, b: Student) => number }> = {
  ten: { label: 'Tên', compare: byName },
  diem: { label: 'Điểm cao trước', compare: (a, b) => standingOf(b).average - standingOf(a).average || byName(a, b) },
  hanh_kiem: { label: 'Rèn luyện thấp trước', compare: (a, b) => a.conduct - b.conduct },
};
const LIMIT = 60;

export function BookPanel({ school }: { school: SchoolState }) {
  const { classId } = useClass(school);
  const [query, setQuery] = useState('');
  const [cohort, setCohort] = useState<number | null>(null);
  const [sort, setSort] = useState<SortKey>('ten');
  const cohorts = [...new Set([...school.students.map((s) => s.cohort), ...school.alumni.map((a) => a.graduationYear - 3)])].sort((a, b) => b - a);
  const active = cohort !== null && cohorts.includes(cohort) ? cohort : null;
  const text = query.trim().toLocaleLowerCase('vi');
  const wide = text !== '' || active !== null;
  const found = school.students
    .filter((s) => (wide ? (active === null || s.cohort === active) && (!text || s.fullName.toLocaleLowerCase('vi').includes(text) || s.code.toLowerCase().includes(text)) : s.classId === classId))
    .sort(SORTS[sort].compare);
  const former = wide ? school.alumni.filter((a) => (active === null || a.graduationYear - 3 === active) && (!text || a.fullName.toLocaleLowerCase('vi').includes(text) || a.code.toLowerCase().includes(text))) : [];
  const pinned = school.students.filter((s) => s.pinned);
  const homeroom = school.teachers.find((t) => t.homeroomClass === classId), senior = found.some((s) => s.classId?.startsWith('12'));
  return (
    <>
      <div className="class-bar">
        <ClassPicker school={school} />
        <label className="class-select">Khóa
          <select value={active ?? ''} onChange={(e) => setCohort(e.target.value ? Number(e.target.value) : null)}>
            <option value="">Mọi khóa</option>
            {cohorts.map((c) => <option key={c} value={c}>{c}–{c + 3}</option>)}
          </select>
        </label>
        <label className="class-select grow">Tìm
          <input type="text" value={query} placeholder="Tên hoặc mã học sinh" onChange={(e) => setQuery(e.target.value)} />
        </label>
        <label className="class-select">Xếp theo
          <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>{(Object.keys(SORTS) as SortKey[]).map((k) => <option key={k} value={k}>{SORTS[k].label}</option>)}</select>
        </label>
      </div>
      {pinned.length > 0 && !wide && (
        <div className="pins">
          {pinned.map((s) => (
            <button key={s.id} type="button" className="pin" onClick={() => game.openPerson(s.id)}>
              <Portrait look={s.appearance} scale={2} crop="head" anim="idle" />
              <span className="pin-info"><b>{s.fullName}</b><span>{s.classId}, trung bình <span className="num">{formatMark(standingOf(s).average)}</span></span></span>
            </button>
          ))}
        </div>
      )}
      {!wide && <SummerDesk school={school} />}
      {!wide && <WatchList school={school} />}
      <section>
        <h2>{wide ? `Tìm thấy ${found.length} học sinh${former.length ? `, ${former.length} cựu học sinh` : ''}` : `Lớp ${classId ?? ''}`}</h2>
        {!wide && homeroom && <p className="muted">Chủ nhiệm {homeroom.fullName}, sĩ số {found.length}</p>}
        {found.length > 0 ? <RankRatio students={found} /> : former.length === 0 && <p>Không có học sinh nào khớp. <button type="button" className="link" onClick={() => { setQuery(''); setCohort(null); }}>Bỏ bộ lọc</button></p>}
        {found.length > 0 && (
          <div className="table-scroll">
            <table className="book-list">
              <thead><tr><th>Học sinh</th><th>Mã</th><th>Lớp</th><th>Trung bình</th><th>Học lực</th><th>Hạnh kiểm</th>{senior && <><th>Thi thử</th><th>Nguyện vọng</th></>}<th>Tiềm năng</th></tr></thead>
              <tbody>
                {found.slice(0, LIMIT).map((s) => {
                  const now = standingOf(s);
                  return (
                    <tr key={s.id} onClick={() => game.openBook(s.id)}>
                      <td><button type="button" className="row-name" onClick={(e) => { e.stopPropagation(); game.openBook(s.id); }}><Portrait look={s.appearance} scale={1} crop="head" />{s.fullName}</button>{warningOf(s) && <small className="cell-note note-xau">{warningOf(s)}</small>}</td>
                      <td className="num">{s.code}</td><td className="num">{s.classId}</td>
                      <td className="num">{formatMark(now.average)}{!now.fromMarks && ' *'}</td>
                      <td><RankTag rank={now.rank} /></td><td>{CONDUCT_LABEL[conductOf(s.conduct)]}</td>{senior && <SeniorCells student={s} year={examYear(school.date)} />}<td>{insightText(s).short}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {found.length > LIMIT && <p>Hiện {LIMIT}/{found.length} em</p>}
      </section>
      {former.length > 0 && (
        <section>
          <h3>Cựu học sinh</h3>
          <div className="table-scroll">
            <table className="book-list">
              <thead><tr><th>Họ tên</th><th>Mã</th><th>Khóa</th><th>Thi tốt nghiệp</th><th>Nghề nghiệp</th></tr></thead>
              <tbody>
                {former.slice(0, LIMIT).map((a) => (
                  <tr key={a.studentId} onClick={() => game.openBook(a.studentId)}>
                    <td><button type="button" className="row-name" onClick={(e) => { e.stopPropagation(); game.openBook(a.studentId); }}><Portrait look={a.appearance} scale={1} crop="head" />{a.fullName}</button></td>
                    <td className="num">{a.code}</td><td className="num">{a.graduationYear - 3}–{a.graduationYear}</td><td className="num">{formatMark(a.graduationScore)}</td><td>{a.career}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {former.length > LIMIT && <p>Hiện {LIMIT}/{former.length} người</p>}
        </section>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// Cuốn học bạ
// ---------------------------------------------------------------------------

const pass = (value: boolean | null | undefined) => (value === null || value === undefined ? '–' : value ? 'Đạt' : 'Chưa đạt');
const cell = (n: number | null, strong = false) => <td className={`num ${strong ? 'is-strong' : ''} ${n !== null && n < 5 ? 'is-low' : ''}`}>{formatMark(n)}</td>;

function MarkTable({ books }: { books: readonly [SemesterBook, SemesterBook] }) {
  const results = subjectResults(books);
  return (
    <div className="table-scroll">
      <table className="marks">
        <thead>
          <tr><th rowSpan={2}>Môn học</th><th colSpan={5}>Học kỳ I</th><th colSpan={5}>Học kỳ II</th><th rowSpan={2}>Cả năm</th></tr>
          <tr>{[0, 1].flatMap((k) => [...MARK_KINDS.map((m) => <th key={`${k}${m.id}`} title={`${m.name}, hệ số ${m.weight}`}>{m.short}</th>), <th key={`${k}tb`}>TB</th>])}</tr>
        </thead>
        <tbody>
          {SCORED_SUBJECTS.map((id, i) => (
            <tr key={id}>
              <th scope="row">{getSubject(id).name}</th>
              {([0, 1] as const).map((k) => [...(books[k].marks[i] ?? [null, null, null, null]).map((m, j) => <td key={`${k}${j}`} className={`num ${m !== null && m < 5 ? 'is-low' : ''}`}>{formatMark(m)}</td>), <td key={`${k}tb`} className="num is-strong">{formatMark(k === 0 ? results[i]?.first ?? null : results[i]?.second ?? null)}</td>])}
              {cell(results[i]?.year ?? null, true)}
            </tr>
          ))}
          {PASS_SUBJECTS.map((id, i) => (
            <tr key={id}><th scope="row">{getSubject(id).name}</th><td colSpan={4} className="muted">Đánh giá nhận xét</td><td>{pass(books[0].passed[i])}</td><td colSpan={4} className="muted">Đánh giá nhận xét</td><td>{pass(books[1].passed[i])}</td><td className="is-strong">{pass(books[1].passed[i])}</td></tr>
          ))}
          <tr className="marks-total">
            <th scope="row">Trung bình chung</th>
            <td colSpan={4} />{cell(overallAverage(results.map((r) => r.first)), true)}<td colSpan={4} />{cell(overallAverage(results.map((r) => r.second)), true)}{cell(overallAverage(results.map((r) => r.year)), true)}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function RecordPage({ record }: { record: YearRecord }) {
  return (
    <>
      <div className="record-head">
        <h3>Lớp {record.classId}, năm học {record.year}–{record.year + 1}</h3>
        <span className="stamp stamp-book" aria-hidden="true">Đã chốt</span>
      </div>
      <dl className="facts">
        <div><dt>Chủ nhiệm</dt><dd>{record.homeroom || 'Chưa có'}</dd></div>
        <div><dt>Trung bình</dt><dd className="num">{formatMark(record.average)}</dd></div>
        <div><dt>Học lực</dt><dd>{RANK_NOTE[record.rank]}</dd></div>
        <div><dt>Hạnh kiểm</dt><dd>{CONDUCT_LABEL[record.conduct]}</dd></div>
        <div><dt>Danh hiệu</dt><dd>{record.title || 'Không có'}</dd></div>
        <div><dt>Nghỉ học</dt><dd>{record.absences} ngày</dd></div>
        {verdictLine(record) && <div className="facts-full"><dt>Kết luận</dt><dd>{verdictLine(record)}</dd></div>}
        <div className="facts-full"><dt>Giải thưởng</dt><dd>{record.awards.length > 0 ? record.awards.join('; ') : 'Chưa có giải Học sinh Giỏi'}</dd></div>
      </dl>
      <figure className="comment"><figcaption>Lời phê của giáo viên chủ nhiệm</figcaption><blockquote>{record.comment}</blockquote><p>{record.homeroom}</p></figure>
      <MarkTable books={record.books} />
    </>
  );
}

interface Owner {
  fullName: string; code: string; gender: Student['gender']; birthDate: string; ethnicity: string; hometown: string; look: Appearance;
  family: Student['family'] | null; records: readonly YearRecord[]; potential: string; traits: readonly string[]; cohort: string;
  /** Năm học đang mở sổ; cựu học sinh không có. */
  now: { classId: string; year: number; books: [SemesterBook, SemesterBook]; average: number; fromMarks: boolean; rank: AcademicRank; conduct: Conduct; homeroom: string } | null;
  after: { label: string; value: string }[]; certs: NonNullable<Student['certs']>;
}
const describePotential = (p: Potential | null) => (p ? `${POTENTIAL_LABEL[p.tier]}, thiên hướng ${FIELD_LABEL[p.lean]}` : 'Không ghi lại');
function ownerOf(school: SchoolState, id: string): Owner | null {
  const s = school.students.find((x) => x.id === id);
  if (s) {
    const { average, fromMarks, rank } = standingOf(s);
    return {
      fullName: s.fullName, code: s.code, gender: s.gender, birthDate: s.birthDate, ethnicity: s.ethnicity, hometown: s.hometown, look: s.appearance, family: s.family, records: s.records,
      potential: '', traits: s.traits, cohort: `${s.cohort}–${s.cohort + 3}`, after: !s.classId && lastRecord(s) ? [{ label: 'Năm học tới', value: lastRecord(s)?.again ? 'Học lại lớp 12' : 'Chờ quyết định học lại' }] : [], certs: s.certs ?? [],
      now: !s.classId ? null : { classId: s.classId, year: academicStartYear(school.date), books: s.books, average, fromMarks, rank, conduct: conductOf(s.conduct), homeroom: school.teachers.find((t) => t.homeroomClass === s.classId)?.fullName ?? 'Đang thiếu' },
    };
  }
  const a: Alumni | undefined = school.alumni.find((x) => x.studentId === id);
  return a ? {
    fullName: a.fullName, code: a.code, gender: a.gender, birthDate: a.birthDate, ethnicity: a.ethnicity, hometown: a.hometown, look: a.appearance, family: a.family, records: a.records,
    potential: a.unseen ? 'Chưa bộc lộ' : describePotential(a.potential), traits: [], cohort: `${a.graduationYear - 3}–${a.graduationYear}`, now: null, certs: a.certs ?? [],
    after: [{ label: 'Tốt nghiệp', value: `${a.passed ? 'Đỗ' : 'Chưa đỗ'}, trung bình ${formatMark(a.graduationScore)}` }, { label: 'Đại học', value: a.pending ? 'Chờ kết quả ngày 20/07' : a.admitted ? `Đỗ nguyện vọng ${a.admitted.wish}, ${wishName(a.admitted)}` : a.topUniversity ? `Đỗ ${a.topUniversity}` : a.universityAdmitted ? 'Trúng tuyển' : 'Không theo học' }, { label: 'Hiện nay', value: `${a.career}${a.successful ? ', thành đạt' : ''}` }],
  } : null;
}

/** Đèn báo mức an toàn của một nguyện vọng. */
function LightDot({ light }: { light: Light }) {
  return <span className="light-tag"><span className={`light-dot is-${light}`} aria-hidden="true" />{LIGHT_LABEL[light]}</span>;
}
function SeniorCells({ student, year }: { student: Student; year: number }) {
  const mock = student.mocks?.at(-1), light = overallLight(student, year);
  return <><td className="num">{mock ? formatMark(mean(mock.marks)) : 'Chưa thi'}</td><td>{light ? <LightDot light={light} /> : ''}</td></>;
}

/** Phần 4 của học bạ lớp 12: hai đợt thi thử, ba nguyện vọng, lời khuyên của Hiệu trưởng. */
function WishPage({ school, id }: { school: SchoolState; id: string }) {
  const s = school.students.find((x) => x.id === id), a = s ? undefined : school.alumni.find((x) => x.studentId === id), year = a?.graduationYear ?? examYear(school.date);
  const wishes = s?.wishes?.picks ?? a?.wishes ?? [], mocks = s?.mocks ?? a?.mocks ?? [], problem = s ? adviceProblem(school, s) : null;
  const total = (w: Wish) => (s ? estimate(s, w) : totalWith(a?.examMarks ?? [], getMajor(w.major)?.field ?? 'toan_dien', a?.bonus, wishGroup(w) === 'top'));
  const direct = s?.direct ?? a?.direct, bonus = s ? bonusOf(school, s) : a?.bonus;
  return (
    <>
      <h3>Thi thử và nguyện vọng đại học</h3>
      {direct && <section className="certificate direct-letter"><div><h2>Giấy báo Tuyển thẳng</h2><p><b>{wishName(direct.wish)}</b></p><p>{direct.reason}. Báo ngày {formatDate(direct.on)}{a && !a.passed ? ', hết hiệu lực vì chưa đỗ tốt nghiệp' : s ? ', có hiệu lực khi đỗ tốt nghiệp' : ''}.</p></div></section>}
      <dl className="facts">
        {[0, 1].map((i) => <div key={i}><dt>Thi thử {i === 0 ? 'tháng 3' : 'tháng 5'}</dt><dd>{mocks[i] ? <>trung bình <b className="num">{formatMark(mean(mocks[i].marks))}</b></> : school.level < GAME_CONFIG.wishes.mockLevel && s ? `Mở khóa ở Cấp ${GAME_CONFIG.wishes.mockLevel}` : 'Chưa thi'}</dd></div>)}
      </dl>
      <div className="table-scroll">
        <table>
          <thead><tr><th>Nguyện vọng</th><th>Ngành, trường</th><th>Khối thi</th><th>{s ? 'Chuẩn năm trước' : 'Điểm chuẩn'}</th><th>{s ? 'Sức hiện tại' : 'Điểm thi'}</th></tr></thead>
          <tbody>
            {wishes.map((w, i) => (
              <tr key={`${w.school}${w.major}`} className={a?.admitted?.wish === i + 1 ? 'is-pass' : ''}>
                <td>{['Mơ ước', 'Vừa sức', 'An toàn'][i]}<small className="cell-note">{s ? <LightDot light={lightOf(s, w, year)} /> : a?.pending ? 'Chờ 20/07' : a?.admitted?.wish === i + 1 ? (a.admitted.via === 'tuyen_thang' ? 'Tuyển thẳng' : a.admitted.via === 'ket_hop' ? 'Đỗ xét tuyển kết hợp' : 'Trúng tuyển') : a?.admitted && a.admitted.wish < i + 1 ? 'Không xét' : 'Trượt'}</small></td>
                <td><b>{getMajor(w.major)?.name}</b><small className="cell-note">{getUniversity(w.school)?.name}, {groupName(wishGroup(w)).toLocaleLowerCase('vi')}</small></td>
                <td>{BLOCK_NAME[getMajor(w.major)?.field ?? 'toan_dien']}</td>
                <td className="num">{formatTotal(cutoffOf(w, s ? year - 1 : year))}</td><td className="num">{formatTotal(total(w))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {bonus && bonus.parts.length > 0 && <p>Xét tuyển kết hợp: {bonus.parts.join('; ')}.</p>}
      {s && problem === null && <div className="button-row">{ADVICE.map((x) => <button key={x.id} type="button" className="btn btn-small" onClick={() => game.run((st) => adviseWishes(st, s.id, x.id))}>{x.name}</button>)}</div>}
      {s?.wishes?.advised && <p className="muted">Hiệu trưởng đã khuyên: {ADVICE.find((x) => x.id === s.wishes?.advised)?.name.toLocaleLowerCase('vi')}.</p>}
    </>
  );
}
const formatTotal = (n: number) => n.toFixed(2).replace('.', ',');

/** Mỗi năm học một trang; em học lại có hai trang cùng khối. Số nhỏ hơn 100 là khối còn trống. */
type Page = 'ly_lich' | 'bang_diem' | 'nguyen_vong' | number;

const yearPages = (records: readonly YearRecord[]): { id: number; label: string }[] => ([10, 11, 12] as const).flatMap((grade: Grade): { id: number; label: string }[] => {
  const own = records.filter((r) => r.grade === grade).sort((a, b) => a.year - b.year);
  return own.length === 0 ? [{ id: grade, label: `Lớp ${grade}` }] : own.map((r, i) => ({ id: r.year, label: i === 0 ? `Lớp ${grade}` : `Lớp ${grade} (học lại)` }));
});

export function BookModal() {
  const id = useGame((s) => s.openBookId), school = useGame((s) => s.school);
  const owner = id && school ? ownerOf(school, id) : null;
  if (!id || !school || !owner) return null;
  return <Modal label={`Học bạ ${owner.fullName}`} onClose={() => game.openBook(null)} className="book-modal"><Book key={id} id={id} owner={owner} school={school} /></Modal>;
}

function Book({ id, owner, school }: { id: string; owner: Owner; school: SchoolState }) {
  const [page, setPage] = useState<Page>('ly_lich');
  const { now } = owner, person = school.students.find((s) => s.id === id), talent = person ? insightText(person) : null, family = owner.family && getFamilyBackground(owner.family.backgroundId);
  const pages: { id: Page; label: string }[] = [{ id: 'ly_lich', label: 'Lý lịch' }, ...(now ? [{ id: 'bang_diem' as const, label: 'Bảng điểm năm nay' }] : []), ...yearPages(owner.records), ...(school.students.find((s) => s.id === id)?.wishes || school.alumni.find((a) => a.studentId === id)?.wishes ? [{ id: 'nguyen_vong' as const, label: 'Thi thử, nguyện vọng' }] : [])];
  const record = typeof page === 'number' ? owner.records.find((r) => r.year === page) : undefined;
  return (
    <div className="book">
      <nav className="book-tabs" aria-label="Các phần học bạ">{pages.map((p) => <button key={p.id} type="button" aria-pressed={page === p.id} onClick={() => setPage(p.id)}>{p.label}</button>)}</nav>
      <div className="book-page" key={page}>
        <header className="book-head">
          <Logo id={school.logo} />
          <div><p className="muted">{school.name}</p><h2>Học bạ trung học phổ thông</h2></div>
          <InfoButton page="hoc_ba" />
        </header>
        {page === 'ly_lich' && (
          <div className="book-spread">
            <figure className="id-photo"><Portrait look={owner.look} scale={3} crop="bust" costume="dp_chinh_khoa" label={`Ảnh thẻ ${owner.fullName}`} /><figcaption className="num">{owner.code}</figcaption></figure>
            <div>
              <h3 className="book-name">{owner.fullName}</h3>
              <dl className="facts facts-one">
                <div><dt>Ngày sinh</dt><dd className="num">{formatDate(owner.birthDate)}</dd></div>
                <div><dt>Giới tính</dt><dd>{genderLabel[owner.gender]}</dd></div>
                <div><dt>Dân tộc</dt><dd>{ethnicityLabel(owner.ethnicity)}</dd></div>
                <div><dt>Quê quán</dt><dd>{owner.hometown}</dd></div>
                {person && <div><dt>Chỗ ở</dt><dd>{homeText(school, person)}</dd></div>}
                <div><dt>Khóa học</dt><dd>{owner.cohort}{now && `, đang học lớp ${now.classId}`}</dd></div>
                <div><dt>Tiềm năng</dt><dd>{talent ? <><b>{talent.label}{talent.line && '.'}</b>{talent.line && <span className="light"> {talent.line}</span>}</> : owner.potential}</dd></div>
                {talent?.best && <div><dt>Môn giỏi nhất</dt><dd>{talent.best}</dd></div>}
                {talent?.side && <div><dt>Môn phụ trợ</dt><dd>{talent.side}</dd></div>}
                {owner.certs.map((c) => <div key={c.on}><dt>Chứng chỉ Ngoại ngữ</dt><dd>Bậc <b className="num">{bandText(c.band)}</b>, ngày {formatDate(c.on)}</dd></div>)}
                {person?.unionSince && <div><dt>Đoàn viên</dt><dd>Kết nạp ngày {formatDate(person.unionSince)}</dd></div>}
                {person?.discipline?.map((d) => <div key={`${d.on}${d.text}`}><dt>Kỷ luật</dt><dd>{d.text}, {formatDate(d.on)}</dd></div>)}
                <div><dt>Gia cảnh</dt><dd>{family && owner.family ? <><b>{family.label}.</b> <span className="light">{owner.family.detail}.</span></> : 'Không ghi lại'}</dd></div>
                {owner.after.map((a) => <div key={a.label}><dt>{a.label}</dt><dd>{a.value}</dd></div>)}
              </dl>
              {owner.traits.length > 0 && <div className="traits book-traits">{owner.traits.map((t) => <TraitTag key={t} id={t} />)}</div>}
              {now && <button type="button" className="btn btn-small" onClick={() => game.openPerson(id)}>Trò chuyện, nhắc nhở, ghim</button>}
            </div>
          </div>
        )}
        {page === 'nguyen_vong' && <WishPage school={school} id={id} />}
        {page === 'bang_diem' && now && (
          <>
            <h3>Lớp {now.classId}, năm học {now.year}–{now.year + 1}</h3>
            <dl className="facts">
              <div><dt>Chủ nhiệm</dt><dd>{now.homeroom}</dd></div>
              <div><dt>Trung bình</dt><dd><span className="num">{formatMark(now.average)}</span>{now.fromMarks ? ' (tạm tính)' : ' (điểm năm trước)'}</dd></div>
              <div><dt>Học lực</dt><dd>{RANK_NOTE[now.rank]}</dd></div>
              <div><dt>Hạnh kiểm</dt><dd>{CONDUCT_LABEL[now.conduct]}</dd></div>
            </dl>
            {person && warningOf(person) && <p className="note-xau">{warningOf(person)}.</p>}
            <MarkTable books={now.books} />
          </>
        )}
        {typeof page === 'number' && (record ? <RecordPage record={record} /> : (
          <div className="empty-page"><p><b>Trang lớp {page} còn trống.</b></p></div>
        ))}
      </div>
    </div>
  );
}
