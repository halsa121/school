import { TRIALS, TRIAL_LEVELS, TRIAL_STORMS, type Trial } from '../engine/trial';
import { game, useGame, type SummitTab } from '../state/store';

/** Bảng nên mở sau khi dựng xong một tình huống, để thấy ngay kết quả. */
const SHOW: Readonly<Record<string, SummitTab>> = { chuyen: 'chuyen', phan_hieu: 'phan_hieu', lien_cap: 'lien_cap', truyen_nghe: 'di_san', dai_le: 'di_san', kiem_dinh: 'di_san' };
const CUPS = new Set(['vong_2', 'olympic', 'khkt']);
function start(trial: Trial): void {
  game.startTrial(trial.make);
  const tab = SHOW[trial.id];
  if (tab) game.openSummit(tab);
  else if (CUPS.has(trial.id)) game.openPanel('tu_cup');
}
const Row = ({ name, list }: { name: string; list: readonly Trial[] }) => <section><h3>{name}</h3><div className="lab-row is-wide">{list.map((t) => <button key={t.id} type="button" className="btn" onClick={() => start(t)}>{t.name}</button>)}</div></section>;
/** Dựng nhanh các mốc Cấp 16–20 trên một bản tạm của trường. */
export function TrialTab() {
  const running = useGame((s) => s.trialBase !== null);
  return (
    <>
      {running && <button type="button" className="btn btn-primary" onClick={game.endTrial}>Trả lại trường như cũ</button>}
      <Row name="Cấp trường" list={TRIAL_LEVELS} />
      <Row name="Giai đoạn IV" list={TRIALS} />
      <Row name="Dư luận" list={TRIAL_STORMS} />
    </>
  );
}
/** Luôn hiện khi đang chạy bản thử, để không ai nhầm với trường thật. */
export function TrialChip() {
  const running = useGame((s) => s.trialBase !== null);
  return running ? <button type="button" className="btn btn-primary trial-chip" onClick={game.endTrial}>Đang thử, bấm để trả lại trường</button> : null;
}
