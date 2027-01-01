import { useState } from 'react';
import { ACADEMY_CUTS, ACADEMY_DYES } from '../../art/academy/wear';
import { GAME_CONFIG } from '../../config/gameConfig';
import { ACADEMY_FEES, ACADEMY_FOCUS, ACADEMY_NAME, ACADEMY_TRACKS, ACADEMY_WINGS, MENTOR_FIELDS } from '../../data/academy';
import { DREAM_TEXT, academyBudget, academyOf, academyProblem, addStream, dismissMentor, dreamLevel, dreamScore, fileScore, gradeSeats, hireMentor, meanOf, mentorFor, mentorTitle, moveFocus, openAcademy, pickFile, pickedFiles, roomName, setAcademyFee, setAcademyUniform, setShare, setTrack, streamProblem, upgradeWing, wingCost, wingProblem } from '../../engine/academy';
import { houseOf } from '../../engine/academyHouse';
import { ACADEMY_AREA } from '../../engine/academyScene';
import { game, useGame, type AcademyView } from '../../state/store';
import type { Academy, AcademyCut, AcademyDye, AcademyFocus, AcademyWear, ForeignMentor, SchoolState } from '../../types';
import { formatDate } from '../../utils/date';
import { formatMillions, formatSignedVND } from '../../utils/format';
import { StatBar } from '../common';
import { HeirFace, band } from './HeirCard';

const A = GAME_CONFIG.summit.academy;
interface Props { school: SchoolState; a: Academy }
const waiting = (a: Academy): number => a.files.filter((f) => f.pick === 'cho').length;
/** Nhắc khi có ban chưa ai đứng đầu hoặc hồ sơ chưa xem. */
export const academyAlert = (school: SchoolState): boolean => { const a = academyOf(school); return a !== null && (a.staff.length < MENTOR_FIELDS.length || (waiting(a) > 0 && pickedFiles(a) < gradeSeats(a))); };

function Opening({ school }: { school: SchoolState }) {
  const problem = academyProblem(school);
  return (
    <section>
      <h3>{ACADEMY_NAME}</h3>
      <p>Lâu đài kiểu châu Âu, dạy hướng du học, mỗi khối một lớp {A.klass} em.</p>
      {problem && <p className="bad-text">{problem}</p>}
      <div className="button-row">
        <button type="button" className="btn btn-primary" disabled={problem !== null} onClick={() => game.run(openAcademy)}>Xây Học viện · {formatMillions(A.cost)}</button>
        {school.summit.partners.length < A.partners && <button type="button" className="btn" onClick={() => game.openSummit('hop_tac')}>Tìm Trường Kết nghĩa</button>}
      </div>
    </section>
  );
}

function Overview({ school, a }: Props) {
  const money = academyBudget(school), gain = money.fees - money.cost - money.give;
  const others = (id: AcademyFocus) => ACADEMY_FOCUS.filter((f) => f.id !== id), most = (id: AcademyFocus) => [...others(id)].sort((x, y) => a.focus[y.id] - a.focus[x.id])[0]!.id, least = (id: AcademyFocus) => [...others(id)].sort((x, y) => a.focus[x.id] - a.focus[y.id])[0]!.id;
  return (
    <>
      <dl className="facts facts-one">
        <div><dt>Học sinh</dt><dd>{a.pupils.length}/{a.streams * 3 * A.klass} em</dd></div>
        <div><dt>Ngoại ngữ trung bình</dt><dd className="num">{band(meanOf(a, 'english'))}/9</dd></div>
        <div><dt>Mỗi tháng có học</dt><dd className={gain < 0 ? 'bad-text' : ''}>{formatSignedVND(gain)} <small className="muted">thu {formatMillions(money.fees)}, chi {formatMillions(money.cost + money.give)}</small></dd></div>
      </dl>
      <StatBar label="Kỷ cương" value={a.order} /><StatBar label="Phụ huynh hài lòng" value={a.favour} /><StatBar label="Trường chính so bì" value={a.envy} inverted />
      <div className="button-row"><button type="button" className="btn btn-primary" onClick={() => { game.goArea(ACADEMY_AREA); }}>Tới Học viện</button></div>
      <h3>Thời lượng trong tuần</h3>
      <ul className="dorm-list focus-list">
        {ACADEMY_FOCUS.map((f) => (
          <li key={f.id}>
            <div><b>{f.name}</b></div>
            <span className="focus-pips" aria-label={`${a.focus[f.id]} phần`}>{Array.from({ length: 10 }, (_, i) => <i key={i} className={i < a.focus[f.id] ? 'is-on' : ''} />)}</span>
            <span className="focus-buttons">
              <button type="button" className="btn btn-small" aria-label={`Bớt ${f.name}`} disabled={a.focus[f.id] === 0} onClick={() => game.run((s) => moveFocus(s, least(f.id), f.id))}>−</button>
              <button type="button" className="btn btn-small" aria-label={`Thêm ${f.name}`} disabled={a.focus[f.id] === 10} onClick={() => game.run((s) => moveFocus(s, f.id, most(f.id)))}>+</button>
            </span>
          </li>
        ))}
      </ul>
      <h3>Chương trình</h3>
      <div className="plots">{ACADEMY_TRACKS.map((t) => <button key={t.id} type="button" className="btn choice" aria-pressed={a.track === t.id} onClick={() => a.track !== t.id && game.run((s) => setTrack(s, t.id))}><b>{t.name}</b><small>{t.note}</small></button>)}</div>
      <h3>Học phí mỗi em một tháng</h3>
      <div className="segmented segmented-wrap" role="group" aria-label="Mức học phí">{(Object.keys(ACADEMY_FEES) as Academy['fee'][]).map((f) => <button key={f} type="button" aria-pressed={a.fee === f} onClick={() => a.fee !== f && game.run((s) => setAcademyFee(s, f))}>{ACADEMY_FEES[f]} · {formatMillions(A.fee[f][0])}</button>)}</div>
      <h3>Góp vào Quỹ Học bổng của trường chính</h3>
      <div className="segmented segmented-wrap" role="group" aria-label="Phần học phí góp vào quỹ">{([0, 5, 10] as const).map((n) => <button key={n} type="button" aria-pressed={a.share === n} onClick={() => a.share !== n && game.run((s) => setShare(s, n))}>{n === 0 ? 'Không góp' : `${n}% học phí`}</button>)}</div>
    </>
  );
}

function Pupils({ a }: Props) {
  const [grade, setGrade] = useState<10 | 11 | 12>(12), list = a.pupils.filter((p) => p.grade === grade).sort((x, y) => dreamScore(a, y) - dreamScore(a, x));
  return (
    <>
      <div className="segmented" role="group" aria-label="Khối">{([10, 11, 12] as const).map((g) => <button key={g} type="button" aria-pressed={g === grade} onClick={() => setGrade(g)}>Khối {g}</button>)}</div>
      {list.length === 0 ? <p>Khối này chưa có em nào.</p> : (
        <ul className="abroad-files">{list.map((p) => {
          const level = dreamLevel(dreamScore(a, p), p.english);
          return (
            <li key={p.id}>
              <button type="button" className="face" aria-label={`Mở thẻ ${p.name}`} onClick={() => game.openPerson(p.id)}><HeirFace heir={p} uniform={a.uniform} /></button>
              <div><b>{p.name}</b><small className="muted">{roomName(p.grade, p.room)}, {houseOf(p).title.replace('C', 'c')}</small><span>{p.dream}, ngoại ngữ {band(p.english)}</span><span className={level === 'chua' ? 'bad-text' : ''}>{DREAM_TEXT[level]}</span></div>
            </li>
          );
        })}</ul>
      )}
    </>
  );
}

function Files({ a }: Props) {
  const seats = gradeSeats(a);
  if (a.files.length === 0) return <p>Hồ sơ vào Khối 10 tới trong ngày {formatDate(`2000-${A.files.open}`).slice(0, 5)} hằng năm.</p>;
  return (
    <>
      <h3>Hồ sơ vào Khối 10 <small>đã nhận {pickedFiles(a)}/{seats}</small></h3>
      <ul className="abroad-files">{a.files.map((f) => (
        <li key={f.id} className={f.pick === 'tu_choi' ? 'is-off' : ''}>
          <span className="face-still"><HeirFace heir={f} uniform={a.uniform} /></span>
          <div>
            <b>{f.name}</b><small className="muted">{houseOf(f).title}</small>
            <span>{houseOf(f).trade}</span>
            <span>Đầu vào {fileScore(f)}, ngoại ngữ {band(f.english)}, nếp sống {f.conduct}</span>
            {f.gift > 0 && <span>Gia đình tài trợ {formatMillions(f.gift)}</span>}
            <span className="file-buttons">
              <button type="button" className={`btn btn-small${f.pick === 'nhan' ? ' btn-primary' : ''}`} aria-pressed={f.pick === 'nhan'} disabled={f.pick !== 'nhan' && pickedFiles(a) >= seats} onClick={() => game.run((s) => pickFile(s, f.id, f.pick === 'nhan' ? 'cho' : 'nhan'))}>{f.pick === 'nhan' ? 'Đã nhận' : 'Nhận'}</button>
              <button type="button" className="btn btn-small" aria-pressed={f.pick === 'tu_choi'} onClick={() => game.run((s) => pickFile(s, f.id, f.pick === 'tu_choi' ? 'cho' : 'tu_choi'))}>{f.pick === 'tu_choi' ? 'Đã trả' : 'Trả hồ sơ'}</button>
            </span>
          </div>
        </li>
      ))}</ul>
    </>
  );
}

function Mentors({ a }: Props) {
  const [leaving, setLeaving] = useState('');
  const card = (m: ForeignMentor, mine: boolean) => (
    <article key={m.id} className={`plot ${mine ? 'is-own' : ''}`}>
      <b>{mentorTitle(m)}</b><span>{m.country}, lương {formatMillions(m.salary)} một tháng</span><StatBar label="Tay nghề" value={m.skill} />
      {mine ? <button type="button" className="btn btn-small" onClick={() => { if (leaving !== m.id) { setLeaving(m.id); return; } setLeaving(''); game.run((s) => dismissMentor(s, m.id)); }}>{leaving === m.id ? 'Bấm lần nữa để cho thôi việc' : 'Cho thôi việc'}</button>
        : <button type="button" className="btn btn-small btn-gold" onClick={() => game.run((s) => hireMentor(s, m.id))}>Mời về</button>}
    </article>
  );
  return <>{MENTOR_FIELDS.map((f) => { const mine = mentorFor(a, f.id), offers = a.market.list.filter((m) => m.field === f.id); return <section key={f.id}><h3>{f.name}</h3><div className="plots">{mine ? card(mine, true) : offers.map((m) => card(m, false))}</div>{!mine && offers.length === 0 && <p>Đầu tháng sau mới có hồ sơ.</p>}</section>; })}</>;
}

function Wings({ school, a }: Props) {
  const full = streamProblem(school);
  return (
    <>
      <ul className="dorm-list branch-list">
        <li><div><b>Số lớp mỗi khối</b><small>{a.streams}/3 lớp, mỗi lớp {A.klass} em{full && a.streams < 3 && !full.startsWith('Quỹ') ? `. ${full}` : ''}</small></div><button type="button" className="btn btn-small btn-gold" disabled={full !== null} onClick={() => game.run(addStream)}>{a.streams >= 3 ? 'Đã đủ' : `Xây thêm tầng · ${formatMillions(A.stream)}`}</button></li>
        {ACADEMY_WINGS.map((w) => {
          const cost = wingCost(a, w.id), problem = wingProblem(school, w.id);
          return <li key={w.id}><div><b>{w.name}</b><small>Bậc {a.wings[w.id]}/5. {w.note}</small></div><button type="button" className="btn btn-small btn-gold" disabled={problem !== null} onClick={() => game.run((s) => upgradeWing(s, w.id))}>{cost === undefined ? 'Cao nhất' : `Nâng cấp · ${formatMillions(cost)}`}</button></li>;
        })}
      </ul>
    </>
  );
}

const WEARS: readonly [AcademyWear, string][] = [['chinh', 'Chính khóa'], ['he', 'Mùa hè'], ['dong', 'Mùa đông'], ['the_thao', 'Thể thao']];
function Uniform({ a }: Props) {
  const [wear, setWear] = useState<AcademyWear>('chinh'), boy = a.pupils.find((p) => p.sex === 'nam'), girl = a.pupils.find((p) => p.sex === 'nu'), { uniform } = a;
  const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
  return (
    <div className="academy-wear">
      <div className="wear-stage">{[boy, girl].map((p) => p && <HeirFace key={p.id} heir={p} uniform={uniform} scale={3} wear={wear} crop="full" />)}</div>
      <div>
        <div className="segmented segmented-wrap" role="group" aria-label="Bộ đồng phục">{WEARS.map(([id, name]) => <button key={id} type="button" aria-pressed={wear === id} onClick={() => setWear(id)}>{name}</button>)}</div>
        <h3>Kiểu may</h3>
        <div className="segmented segmented-wrap" role="group" aria-label="Kiểu may">{(Object.keys(ACADEMY_CUTS) as AcademyCut[]).map((c) => <button key={c} type="button" aria-pressed={uniform.cut === c} onClick={() => uniform.cut !== c && game.run((s) => setAcademyUniform(s, { ...uniform, cut: c }))}>{ACADEMY_CUTS[c]}</button>)}</div>
        <h3>Màu vải</h3>
        <div className="segmented segmented-wrap" role="group" aria-label="Màu vải">{(Object.keys(ACADEMY_DYES) as AcademyDye[]).map((d) => <button key={d} type="button" aria-pressed={uniform.dye === d} onClick={() => uniform.dye !== d && game.run((s) => setAcademyUniform(s, { ...uniform, dye: d }))}><i className="dye" style={{ background: hex(ACADEMY_DYES[d].coat) }} />{ACADEMY_DYES[d].name}</button>)}</div>
      </div>
    </div>
  );
}

function Abroad({ a }: Props) {
  return (
    <>
      {a.reports.length === 0 ? <p>Khóa đầu tiên nhận thư trả lời vào ngày 15/04.</p> : <ul className="notes">{a.reports.map((r) => <li key={r.year}><span className="num">{r.year}</span> {r.total - r.home}/{r.total} em đi du học, {r.top} em vào trường hàng đầu</li>)}</ul>}
      {a.grads.length > 0 && <><h3>Các em đã đi <small>{a.grads.length} em</small></h3><ul className="dorm-list grad-list">{a.grads.slice(0, 60).map((g) => <li key={g.id}><div><b>{g.name}</b><small>{g.school}, {g.country}</small></div><span className="num">{g.share > 0 ? `Học bổng ${g.share}%, ` : ''}{g.year}</span></li>)}</ul></>}
    </>
  );
}

const VIEWS: readonly { id: AcademyView; label: string; Body: (p: Props) => React.ReactNode }[] = [
  { id: 'tong_quan', label: 'Tổng quan', Body: Overview }, { id: 'hoc_sinh', label: 'Học sinh', Body: Pupils }, { id: 'ho_so', label: 'Hồ sơ', Body: Files }, { id: 'nguoi_day', label: 'Người dạy', Body: Mentors },
  { id: 'phong_oc', label: 'Phòng ốc', Body: Wings }, { id: 'dong_phuc', label: 'Đồng phục', Body: Uniform }, { id: 'du_hoc', label: 'Du học', Body: Abroad },
];
/** Học viện Tinh Hoa: cơ sở riêng cho con nhà giàu, dạy hướng du học. */
export function AcademyTab({ school }: { school: SchoolState }) {
  const a = academyOf(school), view = useGame((s) => s.academyView), current = VIEWS.find((v) => v.id === view) ?? VIEWS[0]!;
  if (!a) return <Opening school={school} />;
  const nudge: Partial<Record<AcademyView, boolean>> = { nguoi_day: a.staff.length < MENTOR_FIELDS.length, ho_so: waiting(a) > 0 && pickedFiles(a) < gradeSeats(a) };
  return (
    <>
      <div className="segmented subtabs" role="tablist" aria-label={ACADEMY_NAME}>{VIEWS.map((v) => <button key={v.id} type="button" role="tab" aria-selected={v === current} aria-pressed={v === current} onClick={() => game.openAcademy(v.id)}>{v.label}{nudge[v.id] && <span className="badge num">!</span>}</button>)}</div>
      <current.Body key={current.id} school={school} a={a} />
    </>
  );
}
