import { trophies } from '../engine/contests';
import { game } from '../state/store';
import type { SchoolState } from '../types';
import { formatDate } from '../utils/date';
import { Icon } from './common';

const BIG = /Quốc gia|Quốc tế|Olympic|Duyên hải|Hùng Vương/;
/** Phòng Truyền thống: cờ thi đua, bằng công nhận và những giải lớn nhất của trường. */
export function HeritageRoom({ school }: { school: SchoolState }) {
  const { inspection: flag, accreditation: paper } = school, won = trophies(school).filter((t) => /^(Giải|Huy chương|Bằng khen)/.test(t.title)), big = won.filter((t) => BIG.test(t.title)), shown = big.length > 0 ? big : won;
  return (
    <>
      {school.summit.national.status === 'dat' && school.summit.national.on && <section className="certificate flag-award"><Icon name="tu_cup" scale={2} /><div><h2>Huân chương, Bảng Vàng Quốc gia</h2><p>Trường Trọng điểm Xuất sắc Quốc gia, Chuẩn Quốc tế</p><p>{school.name}, ngày {formatDate(school.summit.national.on)}</p></div></section>}
      {flag.status === 'dat' && flag.on && <section className="certificate flag-award"><Icon name="tu_cup" scale={2} /><div><h2>Cờ Thi đua Xuất sắc Cấp Tỉnh</h2><p>{school.name}, ngày {formatDate(flag.on)}</p></div></section>}
      {paper.status === 'dat' && paper.on && <p>Bằng Công nhận Trường Đạt Chuẩn, ngày {formatDate(paper.on)}.</p>}
      {school.summit.jubilees.length > 0 && <ul className="notes">{school.summit.jubilees.map((j) => <li key={j.age}>{j.relic}, kỷ vật Đại lễ {j.age} năm ({j.year})</li>)}</ul>}
      {shown.length > 0 && <ul className="notes">{shown.slice(0, 12).map((t) => <li key={t.id + t.title + t.year}><button type="button" className="link" onClick={() => game.openBook(t.id)}>{t.name}</button> {t.title}, {t.year}–{t.year + 1}</li>)}</ul>}
    </>
  );
}
