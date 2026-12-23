import { useState } from 'react';
import { getTrip, type OffKind } from '../data/dayOff';
import { cancelTrip, offDaysAhead, planTrip, tripCost, tripProblem, tripsFor } from '../engine/dayOff';
import { game } from '../state/store';
import type { SchoolState } from '../types';
import { formatDate, formatMinute, weekdayName } from '../utils/date';
import { formatVND } from '../utils/format';
import { NightTable } from './NightTable';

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

export function DayOffPanel({ school }: { school: SchoolState }) {
  const [tab, setTab] = useState<'nghi' | 'toi'>('nghi');
  return (
    <>
      <div className="segmented subtabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'nghi'} aria-pressed={tab === 'nghi'} onClick={() => setTab('nghi')}>Ngày nghỉ</button>
        <button type="button" role="tab" aria-selected={tab === 'toi'} aria-pressed={tab === 'toi'} onClick={() => setTab('toi')}>Học thêm tối</button>
      </div>
      {tab === 'nghi' ? <Trips school={school} /> : <NightTable school={school} />}
    </>
  );
}
