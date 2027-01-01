import { useMemo } from 'react';
import { stageDaily } from '../engine/dailyLife';
import { TRIALS, TRIAL_LEVELS, TRIAL_MATERNITY, TRIAL_RETAKE, TRIAL_STORMS, type Trial } from '../engine/trial';
import { QUICK_EVENTS } from '../data/dailyQuick';
import { game, useGame, type SummitTab } from '../state/store';

/** Bảng nên mở sau khi dựng xong một tình huống, để thấy ngay kết quả. */
const SHOW: Readonly<Record<string, SummitTab>> = { chuyen: 'chuyen', phan_hieu: 'phan_hieu', lien_cap: 'lien_cap', truyen_nghe: 'di_san', dai_le: 'di_san', kiem_dinh: 'di_san', hoc_vien: 'tinh_hoa', hoc_vien_lon: 'tinh_hoa' };
const DAILY = Array.from({ length: 66 }, (_, i) => i + 1), QUICK = new Set(QUICK_EVENTS.map((e) => e.no));
const CUPS = new Set(['vong_2', 'olympic', 'khkt']);
function start(trial: Trial): void {
  game.startTrial(trial.make);
  const tab = SHOW[trial.id];
  if (tab) game.openSummit(tab);
  else if (trial.id === 'thi_lai_he') game.openPanel('hoc_ba');
  else if (CUPS.has(trial.id)) game.openPanel('tu_cup');
}
const Row = ({ name, list }: { name: string; list: readonly Trial[] }) => <section><h3>{name}</h3><div className="lab-row is-wide">{list.map((t) => <button key={t.id} type="button" className="btn" onClick={() => start(t)}>{t.name}</button>)}</div></section>;
/** 66 chuyện đời thường theo số thứ tự; số mờ là lúc này trường chưa hợp cảnh. */
function DailyRow() {
  const school = useGame((s) => s.school), ready = useMemo(() => new Set(school ? DAILY.filter((no) => stageDaily(school, no) !== null) : []), [school]);
  return <section><h3>Chuyện đời thường</h3><div className="lab-row">{DAILY.map((no) => <button key={no} type="button" className="btn" disabled={!ready.has(no)} onClick={() => { game.startTrial((s) => stageDaily(s, no) ?? s); if (QUICK.has(no)) game.openPanel('goc_tam_su'); }}>{no}</button>)}</div></section>;
}
/** Dựng nhanh các mốc Cấp 16–20 trên một bản tạm của trường. */
export function TrialTab() {
  const running = useGame((s) => s.trialBase !== null);
  return (
    <>
      {running && <button type="button" className="btn btn-primary" onClick={game.endTrial}>Trả lại trường như cũ</button>}
      <Row name="Cấp trường" list={TRIAL_LEVELS} />
      <Row name="Giai đoạn IV" list={TRIALS} />
      <Row name="Dư luận" list={TRIAL_STORMS} />
      <Row name="Thi lại, ở lại lớp" list={TRIAL_RETAKE} />
      <Row name="Nghỉ thai sản" list={TRIAL_MATERNITY} />
      <DailyRow />
    </>
  );
}
/** Luôn hiện khi đang chạy bản thử, để không ai nhầm với trường thật. */
export function TrialChip() {
  const running = useGame((s) => s.trialBase !== null);
  return running ? <button type="button" className="btn btn-primary trial-chip" onClick={game.endTrial}>Đang thử, bấm để trả lại trường</button> : null;
}
