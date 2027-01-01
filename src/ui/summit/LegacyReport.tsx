import { identityName } from '../../data/juniors';
import { legacyOf, medalTable, worldRecord } from '../../engine/legacy';
import { bookNational, nationalCriteria, nationalProblem, nationalScore } from '../../engine/nationalInspection';
import { hidePenalty } from '../../engine/storm';
import { game } from '../../state/store';
import type { SchoolState } from '../../types';
import { formatDate } from '../../utils/date';
import { formatVND } from '../../utils/format';
import { Icon } from '../common';

function Medal({ school }: { school: SchoolState }) {
  const { on, status } = school.summit.national;
  return status === 'dat' && on ? <section className="certificate flag-award"><Icon name="tu_cup" scale={2} /><div><h2>Huân chương, Bảng Vàng Quốc gia</h2><p>Trường Trọng điểm Xuất sắc Quốc gia, Chuẩn Quốc tế</p><p>{school.name}, ngày {formatDate(on)}</p></div></section> : null;
}
/** Kỳ Kiểm định Đỉnh cao Cấp Quốc gia: sáu tiêu chí, điểm trừ và nút đăng ký. */
export function National({ school }: { school: SchoolState }) {
  const problem = nationalProblem(school), list = nationalCriteria(school), lost = hidePenalty(school);
  if (school.summit.national.status === 'dat') return <Medal school={school} />;
  return (
    <section>
      <h3>Kiểm định Đỉnh cao Cấp Quốc gia</h3>
      <ul className="criteria">
        {list.map((c) => <li key={c.name} className={c.ok ? 'is-done' : ''}><b>{c.name}</b><span>{c.detail}</span></li>)}
        <li className={lost === 0 ? 'is-done' : ''}><b>Dư luận</b><span>{lost === 0 ? 'Không bị trừ điểm' : `Bị trừ ${lost} điểm`}</span></li>
      </ul>
      <p>Tạm tính <b className="num">{nationalScore(school, list)}/100</b></p>
      <div className="button-row"><button type="button" className="btn btn-primary" disabled={problem !== null} onClick={() => game.run(bookNational)}>Đăng ký kiểm định</button>{problem && <span className="muted">{problem}</span>}</div>
    </section>
  );
}
/** Tổng kết Di sản Hiệu trưởng: toàn bộ chặng đường, còn ghi tiếp mãi về sau. */
export function LegacyReport({ school }: { school: SchoolState }) {
  const sum = legacyOf(school), medals = medalTable(school), record = worldRecord(school), { names, identity, jubilees } = school.summit, old = names.filter((n) => n.name !== school.name);
  const facts: readonly (readonly [string, string])[] = [
    ['Năm học đã dẫn dắt', String(sum.years)], ['Bản sắc nhà trường', identity ? identityName(identity.id) : 'Chưa chọn'], ['Đại lễ đã tổ chức', String(jubilees.length)], ['Khóa đã ra trường', String(sum.cohorts)], ['Cựu học sinh tốt nghiệp', String(sum.graduates)],
    ['Tuyển thẳng', `${sum.direct} em`], ['Bảng Vàng Du học', `${sum.abroad} em`], ...(school.summit.academy ? [['Học viện Tinh Hoa đi du học', `${school.summit.academy.grads.length} em`] as const] : []), ['Đăng cai sự kiện lớn', `${sum.hosted} lần`], ['Tuyển tập Tài liệu Chuyên', `${sum.books} bộ`], ['Nhà giáo Ưu tú của Trường', `${sum.honoured} người`],
    ['Cựu học sinh về giúp trường', `${sum.returned} người`], ['Cựu học sinh đã đóng góp', formatVND(sum.given)], ['Quỹ Học bổng đang có', formatVND(sum.fund)],
  ];
  return (
    <>
      <Medal school={school} />
      <h3>Tổng kết Di sản Hiệu trưởng</h3>
      <p><b>{school.name}</b></p>
      {old.length > 0 && <ul className="notes">{old.map((n) => <li key={n.from + n.name}>Từ {formatDate(n.from)}: {n.name}</li>)}</ul>}
      <dl className="facts facts-one">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <h3>Huy chương các cấp</h3>
      <div className="table-scroll">
        <table className="medal-table">
          <thead><tr><th>Kỳ thi</th><th>Nhất, Vàng</th><th>Nhì, Bạc</th><th>Ba, Đồng</th><th>Khác</th><th>Tổng</th></tr></thead>
          <tbody>{medals.map((m) => <tr key={m.id}><td>{m.name}</td>{m.count.map((n, i) => <td key={i} className="num">{n}</td>)}<td className="num"><b>{m.total}</b></td></tr>)}</tbody>
        </table>
      </div>
      {record && <p>Kỷ lục: {record.count} huy chương, giải quốc tế trong năm học {record.year}–{record.year + 1}</p>}
    </>
  );
}
