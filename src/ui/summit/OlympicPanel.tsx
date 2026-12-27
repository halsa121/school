import { useState } from 'react';
import { GAME_CONFIG } from '../../config/gameConfig';
import { academicStartYear } from '../../data/calendarVN';
import { OLYMPICS } from '../../data/olympiad';
import { getSubject } from '../../data/subjects';
import { OLYMPIC_NAME, activeExperts, calledUp, expertOffers, expertOn, hireExpert, olympicQuota, seasonNow, worldAwards } from '../../engine/olympiad';
import { olympicDay } from '../../engine/teamCore';
import { game } from '../../state/store';
import type { SchoolState, ScoredSubjectId } from '../../types';
import { formatDate } from '../../utils/date';
import { formatMillions } from '../../utils/format';
import { InfoButton } from '../Info';
import { Portrait, StatBar } from '../common';

const O = GAME_CONFIG.summit.olympic, short = (md: string): string => `${md.slice(3)}/${md.slice(0, 2)}`;
const mark = (n: number): string => String(n).replace('.', ',');

/** Mời chuyên gia đầu ngành cho một môn; mỗi môn một người trong một đợt. */
export function ExpertDesk({ school }: { school: SchoolState }) {
  const [subject, setSubject] = useState<ScoredSubjectId>(() => seasonNow(school)?.seats[0]?.subject ?? calledUp(school)[0]?.subject ?? 'toan'), current = expertOn(school, subject), here = activeExperts(school);
  return (
    <section>
      <h2>Chuyên gia, Giáo sư Thỉnh giảng</h2>
      {here.length > 0 && <ul className="notes">{here.map((e) => <li key={e.id}><b>{e.name}</b>, {getSubject(e.subject).name}, tới {formatDate(e.until)}</li>)}</ul>}
      <div className="segmented segmented-wrap" role="group" aria-label="Chọn môn">{OLYMPICS.map((o) => <button key={o.subject} type="button" aria-pressed={o.subject === subject} onClick={() => setSubject(o.subject)}>{getSubject(o.subject).name}</button>)}</div>
      {current ? <p className="notice"><span>{current.name} đang dạy đội tuyển {getSubject(subject).name}. {current.title}.</span></p> : (
        <ul className="topics">
          {expertOffers(school, subject).map((e) => (
            <li key={e.id}>
              <div><b>{e.name}</b><small className="cell-note">{e.title}. Chuyên môn {e.skill}</small></div>
              <button type="button" className="btn btn-small" disabled={school.fund < e.fee} onClick={() => game.run((s) => hireExpert(s, subject, e.id))}>{e.fee === 0 ? 'Mời, miễn phí' : `Mời · ${formatMillions(e.fee)}`}</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Season({ school }: { school: SchoolState }) {
  const season = seasonNow(school), year = academicStartYear(school.date), called = calledUp(school), person = (id: string) => school.students.find((s) => s.id === id);
  if (!season) return (
    <section>
      <h2>Vòng 2 ngày {short(O.round)} <InfoButton page="summit_olympic" /></h2>
      {called.length === 0 ? <p>Chưa có em nào đạt Giải Nhất, Giải Nhì Quốc gia năm nay.</p> : (
        <ul className="learners">{called.map(({ student: s, subject, place }) => <li key={s.id + subject}><button type="button" className="face" aria-label={`Mở hồ sơ ${s.fullName}`} onClick={() => game.openPerson(s.id)}><Portrait look={s.appearance} scale={1} crop="head" lazy /></button><span>{s.fullName}<small className="cell-note">{s.classId}</small></span><b>{getSubject(subject).name}, Giải {place === 0 ? 'Nhất' : 'Nhì'}</b></li>)}</ul>
      )}
    </section>
  );
  const nameOf = (id: string): string => person(id)?.fullName ?? school.alumni.find((a) => a.studentId === id)?.fullName ?? 'Đã chuyển trường';
  return (
    <section>
      <h2>Đội tuyển Quốc tế {year}–{year + 1} <InfoButton page="summit_olympic" /></h2>
      {season.seats.length === 0 && <p>Năm nay chưa em nào lọt vào đội tuyển.</p>}
      <div className="squads">
        {season.seats.map((seat) => {
          const s = person(seat.id);
          return (
            <article key={seat.id + seat.tier} className="squad is-open">
              <div className="squad-head"><b>{OLYMPIC_NAME[seat.tier]}, {getSubject(seat.subject).name}</b><span>{seat.medal ?? `Thi ${formatDate(olympicDay(season.year, seat.tier))}`}</span></div>
              <div className="squad-body">
                <div className="faces">{s && <button type="button" className="face" aria-label={`Mở hồ sơ ${s.fullName}`} onClick={() => game.openPerson(s.id)}><Portrait look={s.appearance} scale={2} crop="head" /></button>}</div>
                <p>{nameOf(seat.id)}. Vòng 2: {mark(seat.score)}/40 điểm, hạng {seat.rank}/{olympicQuota(seat.subject, seat.tier)} suất</p>
                {!seat.medal && <StatBar label="Tập huấn" value={seat.prep * 100} />}
              </div>
            </article>
          );
        })}
      </div>
      {season.missed.length > 0 && <ul className="notes">{season.missed.map((m) => <li key={m.id + m.subject}>{nameOf(m.id)}, {getSubject(m.subject).name}: {mark(m.score)}/40 điểm, hạng {m.rank}, chưa vào đội tuyển</li>)}</ul>}
    </section>
  );
}

/** Olympic khu vực, Olympic Quốc tế: Vòng 2, đội tuyển đang tập huấn, chuyên gia và bảng huy chương. */
export function OlympicPanel({ school }: { school: SchoolState }) {
  const won = worldAwards(school);
  return (
    <div className="stack">
      <Season school={school} />
      <ExpertDesk school={school} />
      <section>
        <h2>Bảng huy chương Quốc tế</h2>
        {won.length === 0 ? <p>Chưa có huy chương nào.</p> : <ul className="notes">{won.map((t) => <li key={t.id + t.title}><button type="button" className="link" onClick={() => game.openBook(t.id)}>{t.name}</button> {t.title}, {t.year}–{t.year + 1}</li>)}</ul>}
      </section>
    </div>
  );
}
