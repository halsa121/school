import { useMemo, useState } from 'react';
import { GAME_CONFIG } from '../config/gameConfig';
import { OPEN_DAY_SCALES } from '../data/classLife';
import { acceptEntrance, admissionApplicants, admissionReminder, entranceResults, holdEntranceExam, holdOpenDay, lowerCutoff, openDayProblem, skipAdmission, submitAdmission, usesEntranceExam } from '../engine/academicYear';
import { formatMark, mean } from '../engine/grades';
import { COMPETITION, placeInfo } from '../engine/place';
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
/** Từ Cấp 6: công bố điểm sàn, tổ chức thi, rồi chốt danh sách trúng tuyển. */
function EntranceExam({ school }: { school: SchoolState }) {
  const { seats, classes } = admissionCapacity(school), applicants = admissionApplicants(school);
  const [draft, setDraft] = useState(5);
  const cutoff = school.admission?.cutoff ?? null;
  if (cutoff === null) return (
    <div className="exam-setup">
      <p><b className="num">{applicants.length}</b> thí sinh đăng ký thi vào <b className="num">{seats}</b> chỗ của {classes} lớp 10.</p>
      <label htmlFor="cutoff">Điểm sàn đầu vào: <b className="cutoff num">{cutoffText(draft)}</b></label>
      <input id="cutoff" type="range" min={2} max={9} step={0.25} value={draft} onChange={(e) => setDraft(Number(e.target.value))} />
      <div className="button-row"><button type="button" className="btn btn-primary" onClick={() => game.run((s) => holdEntranceExam(s, draft))}>Công bố điểm sàn và tổ chức thi</button></div>
    </div>
  );
  return <ExamResults school={school} cutoff={cutoff} seats={seats} />;
}

function ExamResults({ school, cutoff, seats }: { school: SchoolState; cutoff: number; seats: number }) {
  const { list, accepted, above } = useMemo(() => entranceResults(school), [school]);
  const fee = accepted.reduce((sum, s) => sum + s.monthlyTuition, 0) * GAME_CONFIG.enrollmentFeeMonths;
  const lower = Math.max(0, cutoff - 0.5);
  return (
    <>
      <div className="admission-bar">
        <p>Điểm sàn <b className="num">{cutoffText(cutoff)}</b>: {above} em đạt, <b>{accepted.length}/{seats}</b> em trúng tuyển. Phí nhập học: <b className="num">{formatVND(fee)}</b></p>
        <button type="button" className="btn btn-small" disabled={cutoff <= 0 || accepted.length >= seats} title={accepted.length >= seats ? 'Đã đủ chỉ tiêu, không cần xét bổ sung.' : undefined} onClick={() => game.run((s) => lowerCutoff(s, lower))}>Xét bổ sung, sàn {cutoffText(lower)}</button>
        <button type="button" className="btn btn-small btn-primary" disabled={accepted.length === 0} onClick={() => game.run(acceptEntrance)}>Chốt danh sách trúng tuyển</button>
      </div>
      <div className="table-scroll exam-table">
        <table>
          <thead><tr><th>Hạng</th><th>Thí sinh</th><th>Toán</th><th>Ngữ văn</th><th>Tiếng Anh</th><th>Trung bình</th><th>Kết quả</th></tr></thead>
          <tbody>
            {list.slice(0, 400).map((r, i) => (
              <tr key={r.student.id} className={r.passed ? 'is-pass' : ''}>
                <td className="num">{i + 1}</td><td><span className="row-name"><Portrait look={r.student.appearance} scale={1} crop="head" lazy />{r.student.fullName}</span></td><td className="num">{formatMark(r.scores.toan)}</td><td className="num">{formatMark(r.scores.van)}</td><td className="num">{formatMark(r.scores.anh)}</td><td className="num is-strong">{cutoffText(r.scores.average)}</td>
                <td>{r.passed ? 'Trúng tuyển' : r.scores.average >= cutoff ? 'Hết chỗ' : 'Dưới sàn'}</td>
              </tr>
            ))}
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

export function AdmissionPanel({ school }: { school: SchoolState }) {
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
      {admission?.status === 'done' && <p className="notice"><span>Đã nhận <b>{admission.accepted.length} em</b> cho năm học {admission.year}–{admission.year + 1}, trung bình đầu vào {formatMark(mean(admission.accepted.map((s) => s.entryAverage)))}. Các em nhập học ngày 01/09.</span></p>}
      {admission?.status === 'skipped' && <p className="notice">Năm nay trường không tuyển khối 10.</p>}
      {admission?.status === 'closed' && <p className="warn">Quá hạn 05/08 mà thiếu phòng học, năm nay không có khối 10 mới.</p>}
      {countdown && <div className="warn"><p><b>Còn {countdown.days} ngày để xây phòng học cho khối mới!</b> Thiếu {countdown.missing} phòng.</p><button type="button" className="btn btn-small" onClick={toBuild}>Mở bảng Xây dựng</button></div>}
      <h2>Mùa tuyển sinh {year}</h2>
      <dl className="facts">
        <div><dt>Phòng học</dt><dd>Có {need.have}, năm sau cần {need.need}{need.missing > 0 ? <>, <span className="bad-text">thiếu {need.missing}</span></> : ', đã đủ'}</dd></div>
        <div><dt>Cách tuyển</dt><dd>{usesEntranceExam(school) ? 'Thi tuyển sinh' : 'Xét hồ sơ'}</dd></div>
        <div><dt>Địa bàn</dt><dd>{info.label}, cạnh tranh {COMPETITION[info.competition]?.label.toLowerCase()}</dd></div>
        <div><dt>Mở đợt</dt><dd className="num">01/07/{year}</dd></div>
        <div><dt>Hạn xây phòng</dt><dd className="num">05/08/{year}</dd></div>
      </dl>
      {need.missing > 0 && !countdown && admission?.status !== 'closed' && <div className="button-row"><button type="button" className="btn btn-small" onClick={toBuild}>Xây phòng học trước cho năm sau</button></div>}
    </div>
  );
}
