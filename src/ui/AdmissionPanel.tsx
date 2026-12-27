import { useMemo, useState } from 'react';
import { GAME_CONFIG } from '../config/gameConfig';
import { OPEN_DAY_SCALES } from '../data/classLife';
import { ENTRY_TOTAL } from '../data/entry';
import { CAMPAIGNS, acceptEntrance, admissionApplicants, campaignProblem, runCampaign, admissionReminder, entranceResults, holdEntranceExam, holdOpenDay, lowerCutoff, streamPlaces, openDayProblem, skipAdmission, submitAdmission, usesEntranceExam } from '../engine/academicYear';
import { CHUYEN, CHUYEN_LEVEL, ELITE_LEVEL, SHARP, getStream, isChuyen, type StreamDef } from '../data/elite';
import { chuyenLack, chuyenLimit, openStreams, streamPaper, toggleStream } from '../engine/elite';
import { prizeScale } from '../engine/entry';
import { formatMark, mean } from '../engine/grades';
import { KIND_NAME } from '../engine/localSchools';
import { COMPETITION, getProvince, placeInfo } from '../engine/place';
import { appealOf, magnetsOf, rankText, rivalsOf } from '../engine/region';
import { suggestStudents } from '../engine/recruitment';
import { admissionCapacity, deadlineCountdown, roomNeed } from '../engine/summer';
import { game } from '../state/store';
import type { SchoolState } from '../types';
import { formatVND } from '../utils/format';
import { ApplicantList } from './ApplicantList';
import { Portrait } from './common';

const toBuild = () => game.openPanel('xay_dung');

/** Cấp 1 đến 5: xét hồ sơ, chỉ thấy ảnh thẻ, họ tên và học lực. */
function FileReview({ school }: { school: SchoolState }) {
  const { seats, classes } = admissionCapacity(school), applicants = admissionApplicants(school);
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const list = useMemo(() => [...applicants].sort((a, b) => b.entryAverage - a.entryAverage), [applicants]);
  const ids = applicants.filter((a) => chosen.has(a.id)).map((a) => a.id);
  const income = applicants.filter((a) => chosen.has(a.id)).reduce((sum, a) => sum + a.monthlyTuition, 0);
  const toggle = (id: string) => setChosen((old) => { const next = new Set(old); if (!next.delete(id) && ids.length < seats) next.add(id); return next; });
  return (
    <>
      <div className="admission-bar">
        <p><b className="num">{ids.length}/{seats}</b> học sinh cho {classes} lớp 10. Phí nhập học thu ngay: <b className="num">{formatVND(income * GAME_CONFIG.enrollmentFeeMonths)}</b></p>
        <button type="button" className="btn btn-small" onClick={() => setChosen(new Set(suggestStudents(applicants, seats)))}>Chọn nhanh gợi ý</button>
        <button type="button" className="btn btn-small btn-primary" disabled={ids.length === 0} onClick={() => game.run((s) => submitAdmission(s, ids))}>Gửi giấy báo nhập học</button>
      </div>
      <ApplicantList applicants={list} chosen={new Set(ids)} onToggle={toggle} />
    </>
  );
}

const cutoffText = (n: number) => n.toFixed(2).replace('.', ',');
const plus = (n: number) => (n > 0 ? `+${String(n).replace('.', ',')}` : '');
function StreamPick({ school, title, list, classes }: { school: SchoolState; title: string; list: readonly StreamDef[]; classes: number }) {
  const chosen = school.admission?.streams ?? [], full = chosen.length >= classes, most = chosen.filter(isChuyen).length >= chuyenLimit(school.level);
  return (
    <div className="stream-pick" role="group" aria-label={title}><b>{title}</b>
      {list.map((d) => { const on = chosen.includes(d.id), lack = !on && d.chuyen ? chuyenLack(school, d.id, chosen) : null; return <button key={d.id} type="button" className="btn btn-small" aria-pressed={on} title={lack ?? undefined} disabled={!on && (full || (d.chuyen === true && most) || lack !== null)} onClick={() => game.run((s) => toggleStream(s, d.id))}>{d.name}</button>; })}
    </div>
  );
}

/** Từ Cấp 6: công bố điểm sàn, tổ chức thi, rồi chốt danh sách trúng tuyển. */
function EntranceExam({ school }: { school: SchoolState }) {
  const { seats, classes } = admissionCapacity(school), applicants = admissionApplicants(school);
  const last = school.lastCutoff, [draft, setDraft] = useState(last?.value ?? 15), [quota, setQuota] = useState(seats);
  const cutoff = school.admission?.cutoff ?? null;
  if (cutoff === null) return (
    <div className="exam-setup">
      <p><b className="num">{applicants.length}</b> thí sinh đăng ký thi vào <b className="num">{seats}</b> chỗ của {classes} lớp 10.</p>
      <label htmlFor="cutoff">Điểm sàn đầu vào: <b className="cutoff num">{cutoffText(draft)}</b> / {ENTRY_TOTAL}</label>
      <input id="cutoff" type="range" min={6} max={27} step={0.25} value={draft} onChange={(e) => setDraft(Number(e.target.value))} />
      <label htmlFor="quota">Chỉ tiêu: <b className="cutoff num">{quota}</b> em</label>
      <input id="quota" type="range" min={Math.min(10, seats)} max={seats} step={1} value={quota} onChange={(e) => setQuota(Number(e.target.value))} />
      <p>Điểm khuyến khích ở {getProvince(school.place.provinceId).name}: {prizeScale(school.place.provinceId).map((n, i) => <span key={n}>{i > 0 && ', '}giải {['Nhất', 'Nhì', 'Ba'][i]} <b className="num">{plus(n)}</b></span>)}</p>
      <RivalCutoffs school={school} />
      <div className="button-row">
        {CAMPAIGNS.map((c) => <button key={c.id} type="button" className="btn btn-small" disabled={campaignProblem(school, c.id) !== null} onClick={() => game.run((s) => runCampaign(s, c.id))}>{c.name}<small>{school.admission?.campaigns?.includes(c.id) ? 'Đã làm' : formatVND(GAME_CONFIG.entrance.cost[c.id])}</small></button>)}
      </div>
      {school.level >= ELITE_LEVEL && (
        <>
          {school.level >= CHUYEN_LEVEL && <StreamPick school={school} title={`Lớp Chuyên: ${(school.admission?.streams ?? []).filter(isChuyen).length}/${chuyenLimit(school.level)}`} list={CHUYEN} classes={classes} />}
          <StreamPick school={school} title="Lớp chọn Mũi nhọn" list={SHARP} classes={classes} />
        </>
      )}
      <div className="button-row"><button type="button" className="btn btn-primary" onClick={() => game.run((s) => holdEntranceExam(s, draft, quota))}>Công bố điểm sàn và tổ chức thi</button></div>
    </div>
  );
  return <ExamResults school={school} cutoff={cutoff} seats={Math.min(seats, school.admission?.quota ?? seats)} />;
}

function ExamResults({ school, cutoff, seats }: { school: SchoolState; cutoff: number; seats: number }) {
  const { list, accepted, above, direct } = useMemo(() => entranceResults(school), [school]);
  const fee = accepted.reduce((sum, s) => sum + s.monthlyTuition, 0) * GAME_CONFIG.enrollmentFeeMonths;
  const lower = Math.max(0, cutoff - 1), streams = openStreams(school), places = useMemo(() => streamPlaces(school, list), [school, list]);
  return (
    <>
      <div className="admission-bar">
        <p>Điểm sàn <b className="num">{cutoffText(cutoff)}</b>: {above - direct} em đạt{direct > 0 && `, ${direct} em tuyển thẳng`}, <b>{accepted.length}/{seats}</b> em trúng tuyển. Phí nhập học: <b className="num">{formatVND(fee)}</b></p>
        <button type="button" className="btn btn-small" disabled={cutoff <= 0 || accepted.length >= seats} title={accepted.length >= seats ? 'Đã đủ chỉ tiêu, không cần xét bổ sung.' : undefined} onClick={() => game.run((s) => lowerCutoff(s, lower))}>Xét bổ sung, sàn {cutoffText(lower)}</button>
        <button type="button" className="btn btn-small btn-primary" disabled={accepted.length === 0} onClick={() => game.run(acceptEntrance)}>Chốt danh sách trúng tuyển</button>
      </div>
      <div className="table-scroll exam-table">
        <table>
          <thead><tr><th>Hạng</th><th>Thí sinh</th><th>Toán</th><th>Ngữ văn</th><th>Ngoại ngữ</th><th>Ưu tiên</th><th>Khuyến khích</th><th>Điểm thi</th>{streams.length > 0 && <th>{streams.some(isChuyen) ? 'Bài Chuyên' : 'Bài mũi nhọn'}</th>}<th>Kết quả</th></tr></thead>
          <tbody>
            {list.slice(0, 400).map(({ student, scores, passed, rival }, i) => {
              const { direct: straight, priority, prize } = scores.claims, why = straight ? [straight.label] : [priority?.label, prize?.label, student.feeder && 'Học sinh THCS của trường'].filter(Boolean), mark = (n: number) => <td className="num">{straight ? '' : cutoffText(n)}</td>;
              return (
                <tr key={student.id} className={passed ? 'is-pass' : ''}>
                  <td className="num">{i + 1}</td>
                  <td><span className="row-name"><Portrait look={student.appearance} scale={1} crop="head" lazy /><span>{student.fullName}{why.map((w) => <small key={w} className="entry-why">{w}</small>)}</span></span></td>
                  {mark(scores.toan)}{mark(scores.van)}{mark(scores.anh)}
                  <td className="num">{straight ? '' : plus(scores.priority)}</td><td className="num">{straight ? '' : plus(scores.bonus)}</td>
                  <td className={straight ? '' : 'num is-strong'}>{straight ? <b>Tuyển thẳng</b> : cutoffText(scores.total)}</td>
                  {streams.length > 0 && <td>{places.has(student.id) ? <><b className="num">{cutoffText(places.get(student.id)?.paper ?? 0)}</b><small className="cell-note">{getStream(places.get(student.id)?.stream ?? 'toan_tin').name}</small></> : <span className="num">{cutoffText(Math.max(...streams.map((id) => streamPaper(student, id))))}</span>}</td>}
                  <td>{passed ? 'Trúng tuyển' : rival ? `Chọn ${rival}` : straight || scores.total >= cutoff ? 'Hết chỗ' : 'Dưới sàn'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** Từ Cấp 5: tổ chức ngày hội để có thêm hồ sơ và hồ sơ khá hơn. */
function OpenDay({ school }: { school: SchoolState }) {
  const problem = openDayProblem(school), held = OPEN_DAY_SCALES.find((s) => s.id === school.admission?.openDay);
  if (held) return <p className="notice"><span><b>Đã mở {held.name.toLowerCase()}.</b> {held.outcome}</span></p>;
  if (problem) return null;
  return (
    <section>
      <h3>Ngày hội Mở cửa Tuyển sinh</h3>
      <div className="mode-row">
        {OPEN_DAY_SCALES.map((s) => <button key={s.id} type="button" className="btn" disabled={school.fund < GAME_CONFIG.openDay.scales[s.id].cost} onClick={() => game.run((state) => holdOpenDay(state, s.id))}>{s.name}<small>{formatVND(GAME_CONFIG.openDay.scales[s.id].cost)}</small></button>)}
      </div>
    </section>
  );
}

/** Điểm sàn năm trước và uy tín các trường gần trường, để cân nhắc điểm sàn của mình. */
function RivalCutoffs({ school }: { school: SchoolState }) {
  const year = school.admission?.year ?? Number(school.date.slice(0, 4)), last = school.lastCutoff, appeal = appealOf(school);
  const both = (y: number) => [...rivalsOf(school, y), ...magnetsOf(school, y)], before = both(year - 1);
  const now = both(year).map((r, i) => ({ ...r, last: before[i]?.cutoff ?? r.cutoff })).sort((a, b) => b.last - a.last || b.reputation - a.reputation);
  const parts = appeal.parts.filter((p) => p.value !== 0).map((p) => `${p.name} ${p.value > 0 ? '+' : '−'}${String(Math.abs(p.value)).replace('.', ',')}`);
  return (
    <>
      <p>Sức hút ngoài Uy tín: <b className="num">{appeal.total > 0 ? '+' : appeal.total < 0 ? '−' : ''}{String(Math.abs(appeal.total)).replace('.', ',')}</b>{parts.length > 0 && ` (${parts.join(', ')})`}</p>
      <div className="table-scroll rival-table">
        <table>
          <thead><tr><th>Trường</th><th>Sàn năm trước</th><th>Uy tín</th><th>Loại hình</th></tr></thead>
          <tbody>
            <tr className="is-pass"><td>{school.name}</td><td className="num">{last ? cutoffText(last.value) : 'Chưa có'}</td><td className="num">{Math.round(school.admission?.basis?.reputation ?? school.reputation)}</td><td>{KIND_NAME.tu_thuc}</td></tr>
            {now.map((r) => <tr key={r.name}><td>{r.name}</td><td className="num">{cutoffText(r.last)}</td><td className="num">{r.reputation}</td><td>{KIND_NAME[r.kind]}</td></tr>)}
          </tbody>
        </table>
      </div>
    </>
  );
}

function RegionRanking({ school }: { school: SchoolState }) {
  const [at, setAt] = useState(0), ranking = school.rankings[at];
  if (!ranking) return <p>Chưa có bảng nào. Tháng 6 hằng năm Sở công bố một lần.</p>;
  return (
    <section>
      <div className="class-bar">
        <div><h2>Bảng xếp hạng Giáo dục {getProvince(school.place.provinceId).name}</h2><p className="rank-line">{rankText(school, ranking)}</p></div>
        {school.rankings.length > 1 && <label className="combo-pick">Năm<select value={at} onChange={(e) => setAt(Number(e.target.value))}>{school.rankings.map((r, i) => <option key={r.year} value={i}>{r.year}</option>)}</select></label>}
      </div>
      <div className="table-scroll">
        <table>
          <thead><tr><th>Hạng</th><th>Trường</th><th>Loại hình</th><th>Điểm trung bình</th><th>Giải Học sinh Giỏi</th><th>Đỗ tốt nghiệp</th><th>Tổng</th></tr></thead>
          <tbody>{ranking.rows.map((r, i) => <tr key={r.name} className={r.mine ? 'is-pass' : ''}><td className="num">{r.place ?? i + 1}</td><td>{r.mine ? <b>{r.name}</b> : r.name}</td><td>{r.kind ? KIND_NAME[r.kind] : ''}</td><td className="num">{formatMark(r.average)}</td><td className="num">{r.prizes}</td><td className="num">{r.graduation === null ? 'Chưa có' : `${r.graduation}%`}</td><td className="num is-strong">{formatMark(r.score)}</td></tr>)}</tbody>
        </table>
      </div>
    </section>
  );
}

export function AdmissionPanel({ school }: { school: SchoolState }) {
  const [view, setView] = useState<'mua' | 'xep_hang'>('mua');
  return (
    <>
      <div className="segmented staff-tabs" role="group" aria-label="Tuyển sinh">
        <button type="button" aria-pressed={view === 'mua'} onClick={() => setView('mua')}>Mùa tuyển sinh</button>
        <button type="button" aria-pressed={view === 'xep_hang'} onClick={() => setView('xep_hang')}>Xếp hạng toàn tỉnh</button>
      </div>
      {view === 'mua' ? <Season school={school} /> : <RegionRanking school={school} />}
    </>
  );
}

function Season({ school }: { school: SchoolState }) {
  const { admission } = school, need = roomNeed(school), countdown = deadlineCountdown(school);
  const info = placeInfo(school.place), { seats } = admissionCapacity(school);
  const [skipping, setSkipping] = useState(false);
  const year = Number(school.date.slice(0, 4)) + (school.date.slice(5) >= '09-01' ? 1 : 0);
  if (admission?.status === 'open') return (
    <section className="stack">
      <h2>{usesEntranceExam(school) ? 'Kỳ thi tuyển sinh' : 'Xét hồ sơ'} lớp 10, năm học {admission.year}–{admission.year + 1}</h2>
      {seats > 0 && <OpenDay school={school} />}
      {seats === 0 ? <div className="notice"><p>{admissionReminder(school)}</p><button type="button" className="btn btn-small" onClick={toBuild}>Mở bảng Xây dựng</button></div>
        : usesEntranceExam(school) ? <EntranceExam key={admission.seed} school={school} /> : <FileReview key={admission.seed} school={school} />}
      <div className="button-row">
        <button type="button" className={`btn btn-small ${skipping ? 'btn-danger' : ''}`} onClick={() => { if (skipping) game.run(skipAdmission); else setSkipping(true); }}>{skipping ? 'Xác nhận không tuyển khối 10' : 'Năm nay không tuyển'}</button>
        {skipping && <button type="button" className="btn btn-small" onClick={() => setSkipping(false)}>Vẫn tuyển</button>}
      </div>
    </section>
  );
  return (
    <div className="stack">
      {admission?.status === 'done' && <p className="notice"><span>Đã nhận <b>{admission.accepted.length} em</b> cho năm học {admission.year}–{admission.year + 1}, trung bình đầu vào {formatMark(mean(admission.accepted.map((s) => s.entryAverage)))}. {school.date < `${admission.year}-09-01` ? 'Các em nhập học ngày 01/09.' : 'Các em đã vào học từ 01/09.'}</span></p>}
      {admission?.status === 'skipped' && <p className="notice">Năm nay trường không tuyển khối 10.</p>}
      {admission?.status === 'closed' && <p className="warn">Quá hạn 05/08 mà thiếu phòng học, năm nay không có khối 10 mới.</p>}
      {countdown && <div className="warn"><p><b>Còn {countdown.days} ngày để xây phòng học cho khối mới!</b> Thiếu {countdown.missing} phòng.</p><button type="button" className="btn btn-small" onClick={toBuild}>Mở bảng Xây dựng</button></div>}
      <h2>Mùa tuyển sinh {year}</h2>
      <dl className="facts">
        <div><dt>Phòng học</dt><dd>Có {need.have}, năm sau cần {need.need}{need.missing > 0 ? <>, <span className="bad-text">thiếu {need.missing}</span></> : ', đã đủ'}</dd></div>
        <div><dt>Cách tuyển</dt><dd>{usesEntranceExam(school) ? 'Thi tuyển sinh' : 'Xét hồ sơ'}</dd></div>
        <div><dt>Địa bàn</dt><dd>{info.label}, cạnh tranh {COMPETITION[info.competition]?.label.toLowerCase()}</dd></div>
        {school.level >= GAME_CONFIG.combos.minLevel && <div><dt>Chia lớp 10</dt><dd><select aria-label="Cách chia khối 10 mới" value={school.classSplit} onChange={(e) => { const classSplit = e.target.value === 'lop_chon' ? 'lop_chon' : 'deu'; game.run((s) => ({ state: { ...s, classSplit }, ok: true, message: classSplit === 'lop_chon' ? 'Khối 10 mới sẽ có lớp chọn.' : 'Khối 10 mới chia đều học lực.' })); }}><option value="deu">Đều học lực</option><option value="lop_chon">Có lớp chọn</option></select></dd></div>}
        <div><dt>Mở đợt</dt><dd className="num">01/07/{year}</dd></div>
        <div><dt>Hạn xây phòng</dt><dd className="num">05/08/{year}</dd></div>
      </dl>
      {need.missing > 0 && !countdown && admission?.status !== 'closed' && <div className="button-row"><button type="button" className="btn btn-small" onClick={toBuild}>Xây phòng học trước cho năm sau</button></div>}
    </div>
  );
}
