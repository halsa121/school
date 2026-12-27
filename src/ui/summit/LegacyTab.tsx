import { useState, type ReactNode } from 'react';
import { GAME_CONFIG } from '../../config/gameConfig';
import { STORM_NAME } from '../../data/summit';
import { getSubject, getSubjectGroup } from '../../data/subjects';
import { TEAM_SUBJECTS } from '../../data/teams';
import { ageOf } from '../../engine/careers';
import { nextJubilee } from '../../engine/jubilee';
import { bookProblem, heirsFor, honourLeft, honourProblem, honourTeacher, isHonoured, pairPause, pairShare, pairUp, pillars, startBook, yearsLeft } from '../../engine/mentoring';
import { bestRoom } from '../../engine/learning';
import { crownedNow } from '../../engine/nationalInspection';
import { hidePenalty } from '../../engine/storm';
import { game } from '../../state/store';
import type { SchoolState, Teacher } from '../../types';
import { formatDate } from '../../utils/date';
import { formatMillions, formatVND } from '../../utils/format';
import { Portrait, StatBar } from '../common';
import { LegacyReport, National } from './LegacyReport';

const { legacy: L, jubilee: J } = GAME_CONFIG.summit;
export const legacyAlert = (school: SchoolState): boolean => pillars(school).some((t) => heirsFor(school, t).length > 0);

function Face({ teacher }: { teacher: Teacher }) {
  return <button type="button" className="face" aria-label={`Mở hồ sơ ${teacher.fullName}`} onClick={() => game.openPerson(teacher.id)}><Portrait look={teacher.appearance} scale={2} crop="head" lazy /></button>;
}
function Mentoring({ school }: { school: SchoolState }) {
  const old = pillars(school), pairs = school.summit.mentoring;
  return (
    <section>
      <h3>Truyền nghề Kế cận</h3>
      {pairs.length === 0 && old.length === 0 && <p>Chưa có thầy cô trụ cột nào sắp tới tuổi nghỉ hưu.</p>}
      <ul className="abroad-files">
        {pairs.filter((m) => !m.done).map((m) => { const mentor = school.teachers.find((t) => t.id === m.mentorId), pause = pairPause(school, m); return <li key={m.mentorId + m.heirId}>{mentor ? <Face teacher={mentor} /> : <span />}<div><b>{m.mentorName}</b><span>truyền nghề cho {m.heirName}</span>{pause && <small className="bad-text">{pause}, tiến độ được giữ</small>}<StatBar label="Tiến độ" value={pairShare(m) * 100} /></div></li>; })}
        {old.map((t) => { const heirs = heirsFor(school, t).slice(0, 3); return <li key={t.id}><Face teacher={t} /><div><b>{t.fullName}</b><span>Tổ {getSubjectGroup(t.subjectGroup).name}, Chuyên môn {Math.round(t.stats.chuyenMon)}, còn {yearsLeft(t, school.date)} năm học</span>{heirs.length === 0 ? <small className="bad-text">Tổ chưa có người trẻ để kèm</small> : <div className="button-row">{heirs.map((h) => <button key={h.id} type="button" className="btn btn-small" onClick={() => game.run((s) => pairUp(s, t.id, h.id))}>{h.fullName}, {ageOf(h, school.date)} tuổi</button>)}</div>}</div></li>; })}
      </ul>
      {pairs.some((m) => m.done) && <ul className="notes">{pairs.filter((m) => m.done).map((m) => <li key={m.mentorId + m.heirId}>{m.heirName} đã nối nghề {m.mentorName}, {formatDate(m.done ?? m.since)}</li>)}</ul>}
    </section>
  );
}
function Books({ school }: { school: SchoolState }) {
  return (
    <section>
      <h3>Tuyển tập Tài liệu & Đề thi Chuyên</h3>
      <div className="plots">
        {TEAM_SUBJECTS.map((id) => {
          const book = school.summit.books.find((b) => b.subject === id), problem = bookProblem(school, id), stuck = book && !book.done && !school.teachers.some((t) => t.id === book.authorId);
          return (
            <article key={id} className={`plot ${book?.done ? 'is-own' : ''}`}>
              <b>{getSubject(id).name}</b>
              {book && <span>{book.done ? `${book.author} chủ biên, ${formatDate(book.done)}` : stuck ? `${book.author} đã rời trường` : `${book.author} đang chủ biên`}</span>}
              {book?.done ? <span className="good-text">Chất lượng {book.quality}</span> : book && <StatBar label="Tiến độ" value={(book.days / L.book.days) * 100} />}
              {!book?.done && (problem ? !book && <span className="bad-text">{problem}</span> : <button type="button" className="btn btn-small btn-primary" onClick={() => game.run((s) => startBook(s, id))}>{book ? 'Giao người viết tiếp' : `Biên soạn · ${formatMillions(L.book.fee)}`}</button>)}
            </article>
          );
        })}
      </div>
    </section>
  );
}
function Honours({ school }: { school: SchoolState }) {
  const mine = school.teachers.filter((t) => isHonoured(school, t.id)), able = school.teachers.filter((t) => honourProblem(school, t) === null).sort((a, b) => b.stats.chuyenMon - a.stats.chuyenMon).slice(0, 6);
  return (
    <section>
      <h3>Nhà giáo Ưu tú của Trường <small>năm nay còn {honourLeft(school)} suất</small></h3>
      {mine.length + able.length === 0 && <p>Chưa có thầy cô nào đủ điều kiện.</p>}
      <ul className="abroad-files">
        {mine.map((t) => <li key={t.id}><Face teacher={t} /><div><b>{t.fullName}</b><span className="good-text">Nhận danh hiệu {formatDate(school.summit.honoured[t.id] ?? school.date)}</span></div></li>)}
        {able.map((t) => <li key={t.id}><Face teacher={t} /><div><b>{t.fullName}</b><span>Chuyên môn {Math.round(t.stats.chuyenMon)}, Hài lòng {Math.round(t.stats.haiLong)}</span><button type="button" className="btn btn-small" onClick={() => game.run((s) => honourTeacher(s, t.id))}>Trao · {formatMillions(L.honour.gift)}</button></div></li>)}
      </ul>
    </section>
  );
}
function Opinion({ school }: { school: SchoolState }) {
  const { storms } = school.summit, lost = hidePenalty(school);
  return (
    <>
      <h3>Dư luận</h3>
      <dl className="facts facts-one"><div><dt>Trừ điểm Kiểm định cấp Quốc gia</dt><dd className={lost > 0 ? 'bad-text' : 'good-text'}>{lost}</dd></div></dl>
      {storms.length === 0 ? <p>Chưa có chuyện nào lớn.</p> : <ul className="notes">{storms.map((s) => <li key={s.id + s.on}><span className="num">{formatDate(s.on)}</span> {STORM_NAME[s.id]}: <b className={s.way === 'minh_bach' ? 'good-text' : 'bad-text'}>{s.way === 'minh_bach' ? 'nói thật, sửa tận gốc' : s.blown ? `giấu, vỡ lở ${formatDate(s.blown)}` : 'giấu kín'}</b></li>)}</ul>}
    </>
  );
}
function Jubilee({ school }: { school: SchoolState }) {
  const next = nextJubilee(school.date), { jubilees, jubileePlan } = school.summit, hall = bestRoom(school, 'nha_hat') > 0;
  return (
    <>
      <h3>Đại lễ {next.age} năm</h3>
      <dl className="facts facts-one">
        <div><dt>Ngày tổ chức</dt><dd>{formatDate(`${next.year}-${J.day}`)}</dd></div>
        <div><dt>Nơi tổ chức</dt><dd>{hall ? 'Hội trường Lớn' : 'Sân trường'}</dd></div>
        {jubileePlan && <div><dt>Quy mô</dt><dd>{jubileePlan === 'lon' ? 'Mời đủ các khóa' : 'Gặp mặt ấm cúng'}</dd></div>}
      </dl>
      {jubilees.length > 0 && <div className="plots">{jubilees.map((j) => <article key={j.age} className="plot is-own"><b>{j.age} năm, {j.year}</b><span>{j.venue === 'nha_hat' ? 'Hội trường Lớn' : 'Sân trường'}, {j.guests} người về dự</span><span>Quyên góp {formatVND(j.raised)}</span><span>Kỷ vật: {j.relic}</span></article>)}</div>}
    </>
  );
}
interface Part { id: string; label: string; Body: (props: { school: SchoolState }) => ReactNode; from: number }
const PARTS: readonly Part[] = [
  { id: 'doi_ngu', label: 'Đội ngũ', Body: ({ school }) => <><Mentoring school={school} /><Honours school={school} /><Books school={school} /></>, from: L.level },
  { id: 'kiem_dinh', label: 'Kiểm định', Body: National, from: GAME_CONFIG.summit.national.level },
  { id: 'tong_ket', label: 'Tổng kết', Body: LegacyReport, from: L.level },
  { id: 'dai_le', label: 'Đại lễ', Body: Jubilee, from: J.level },
  { id: 'du_luan', label: 'Dư luận', Body: Opinion, from: GAME_CONFIG.summit.storm.level },
];
/** Di sản: đội ngũ kế cận, tài liệu, danh hiệu, dư luận và Đại lễ. */
export function LegacyTab({ school }: { school: SchoolState }) {
  const [part, setPart] = useState(crownedNow(school) ? 'tong_ket' : 'doi_ngu'), open = PARTS.filter((p) => school.level >= p.from), now = open.find((p) => p.id === part) ?? open[0];
  // Vừa nhận Huân chương trong lúc bảng đang mở thì lật ngay sang trang Tổng kết.
  const crowned = school.summit.national.on, [seen, setSeen] = useState(crowned);
  if (seen !== crowned) { setSeen(crowned); if (crownedNow(school)) setPart('tong_ket'); }
  if (!now) return null;
  return (
    <>
      <div className="segmented subtabs" role="tablist" aria-label="Di sản">{open.map((p) => <button key={p.id} type="button" role="tab" aria-selected={p === now} aria-pressed={p === now} onClick={() => setPart(p.id)}>{p.label}</button>)}</div>
      <now.Body key={now.id} school={school} />
    </>
  );
}
