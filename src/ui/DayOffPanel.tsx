import { useState } from 'react';
import { GAME_CONFIG } from '../config/gameConfig';
import { getTrip, type OffKind } from '../data/dayOff';
import { getSubject } from '../data/subjects';
import { cancelTrip, offDaysAhead, planTrip, tripCost, tripProblem, tripsFor } from '../engine/dayOff';
import { NIGHT_DAYS, NIGHT_PATTERNS, NIGHT_SUBJECTS, closeNight, nightProblem, nightTeachers, nightTitle, openNight, type NightDraft } from '../engine/night';
import { bellsOf } from '../engine/bells';
import { game } from '../state/store';
import type { Grade, SchoolState } from '../types';
import { formatDate, formatMinute, weekdayName } from '../utils/date';
import { formatVND } from '../utils/format';

const KIND: Record<OffKind, string> = { cuoi_tuan: 'Cuối tuần', le: 'Nghỉ lễ', tet: 'Nghỉ Tết', he: 'Nghỉ hè' };
const DAYS_SHOWN = 8;

/** Chọn một ngày nghỉ sắp tới rồi chọn hoạt động cho ngày đó. */
function Trips({ school }: { school: SchoolState }) {
  const days = offDaysAhead(school, DAYS_SHOWN), [picked, setPicked] = useState(days[0]?.date ?? ''), day = days.find((d) => d.date === picked) ?? days[0];
  const planned = school.trips.filter((t) => t.date >= school.date);
  if (!day) return <p>Chưa có ngày nghỉ nào sắp tới.</p>;
  const booked = planned.find((t) => t.date === day.date);
  return (
    <div className="stack">
      <div className="segmented segmented-wrap" role="group" aria-label="Ngày nghỉ sắp tới">
        {days.map((d) => <button key={d.date} type="button" aria-pressed={d === day} onClick={() => setPicked(d.date)}>{weekdayName(d.date)} <span className="num">{formatDate(d.date).slice(0, 5)}</span>{planned.some((t) => t.date === d.date) ? ' ●' : ''}</button>)}
      </div>
      <h3>{weekdayName(day.date)}, {formatDate(day.date)}: {KIND[day.kind].toLocaleLowerCase('vi')}</h3>
      {booked ? (
        <div className="trip is-booked">
          <h4>{getTrip(booked.id).name}</h4><span className="num">{formatMinute(getTrip(booked.id).from)}–{formatMinute(getTrip(booked.id).to)}</span>
          <p>{getTrip(booked.id).effect}.</p>
          {booked.date > school.date && <button type="button" className="btn" onClick={() => game.run((s) => cancelTrip(s, booked.date))}>Hủy hoạt động</button>}
        </div>
      ) : (
        <ul className="trips">
          {tripsFor(day.kind).map((t) => {
            const problem = tripProblem(school, t.id, day.date);
            return (
              <li key={t.id} className="trip">
                <h4>{t.name}</h4><span className="num">{formatMinute(t.from)}–{formatMinute(t.to)}</span>
                <p>{t.effect}.</p>
                <button type="button" className="btn" disabled={problem !== null} onClick={() => game.run((s) => planTrip(s, t.id, day.date))}>Xếp lịch, {formatVND(tripCost(school, t))}</button>
                {problem && <p className="light">{problem}</p>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

const GRADES: readonly Grade[] = [10, 11, 12];
/** Mở lớp tối theo môn, khối và buổi; các em tự đăng ký. */
function Nights({ school }: { school: SchoolState }) {
  const [draft, setDraft] = useState<NightDraft>({ subject: 'toan', grade: 10, days: 't246', paid: true });
  const problem = nightProblem(school, draft), teacher = nightTeachers(school, draft.subject, draft.days)[0], start = formatMinute(bellsOf(school).night);
  const set = (patch: Partial<NightDraft>) => setDraft({ ...draft, ...patch });
  return (
    <>
      <section>
        <h3>Mở lớp mới</h3>
        <div className="night-form">
          <div className="segmented segmented-wrap" role="group" aria-label="Môn">{NIGHT_SUBJECTS.map((id) => <button key={id} type="button" aria-pressed={draft.subject === id} onClick={() => set({ subject: id })}>{getSubject(id).short}</button>)}</div>
          <div className="segmented segmented-wrap" role="group" aria-label="Khối">{GRADES.map((g) => <button key={g} type="button" aria-pressed={draft.grade === g} onClick={() => set({ grade: g })}>Khối {g}</button>)}</div>
          <div className="segmented segmented-wrap" role="group" aria-label="Buổi học">{NIGHT_PATTERNS.map((d) => <button key={d} type="button" aria-pressed={draft.days === d} onClick={() => set({ days: d })}>{NIGHT_DAYS[d].name}</button>)}</div>
          <div className="segmented segmented-wrap" role="group" aria-label="Học phí"><button type="button" aria-pressed={draft.paid} onClick={() => set({ paid: true })}>{formatVND(GAME_CONFIG.night.fee)} mỗi buổi</button><button type="button" aria-pressed={!draft.paid} onClick={() => set({ paid: false })}>Miễn phí</button></div>
        </div>
        <div className="button-row">
          <button type="button" className="btn btn-primary" disabled={problem !== null} onClick={() => game.run((s) => openNight(s, draft))}>Mở lớp {nightTitle(draft)}</button>
          <span className="muted">{problem ?? (teacher ? `${teacher.fullName} dạy, ${start}–21:00` : '')}</span>
        </div>
      </section>
      <section>
        <h3>Đang dạy</h3>
        {school.nightClasses.length === 0 ? <p>Chưa có lớp tối nào.</p> : (
          <ul className="trips">
            {school.nightClasses.map((n) => {
              const t = school.teachers.find((x) => x.id === n.teacherId), room = school.rooms.find((r) => r.id === n.roomId);
              return (
                <li key={n.id} className="trip">
                  <h4>{nightTitle(n)}</h4><span>{NIGHT_DAYS[n.days].name}</span>
                  <p>{t ? <button type="button" className="link" onClick={() => game.openPerson(t.id)}>{t.fullName}</button> : 'Chưa có thầy cô'}, phòng {room?.classId ?? 'chưa xếp'}, {n.students.length} em, đã dạy {n.sessions} buổi{n.paid ? '' : ', miễn phí'}</p>
                  <button type="button" className="btn" onClick={() => game.run((s) => closeNight(s, n.id))}>Đóng lớp</button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}

export function DayOffPanel({ school }: { school: SchoolState }) {
  const [tab, setTab] = useState<'nghi' | 'toi'>('nghi');
  return (
    <>
      <div className="segmented subtabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'nghi'} aria-pressed={tab === 'nghi'} onClick={() => setTab('nghi')}>Ngày nghỉ</button>
        <button type="button" role="tab" aria-selected={tab === 'toi'} aria-pressed={tab === 'toi'} onClick={() => setTab('toi')}>Học thêm tối</button>
      </div>
      {tab === 'nghi' ? <Trips school={school} /> : <Nights school={school} />}
    </>
  );
}
