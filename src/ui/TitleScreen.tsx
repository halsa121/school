import { useState } from 'react';
import { GAME_CONFIG } from '../config/gameConfig';
import { game, useGame } from '../state/store';
import { principalLook, principalTitle } from '../engine/principal';
import { Portrait } from './common';
import { InfoButton } from './Info';
import { LogoPicker } from './LogoPicker';
import { OpeningPopup } from './OpeningScreen';

/** Hộp thoại đầu tiên: chơi tiếp, mở trường mới hoặc nhập bản lưu. */
export function TitlePopup() {
  const hasSave = useGame((s) => s.hasSave);
  const savedAt = useGame((s) => s.savedAt);
  const [errors, setErrors] = useState<string[]>([]);
  return (
    <section className="title-card">
      <div className="popup-title"><h1>Tiếng Trống Sân Trường</h1><InfoButton page="chung" /></div>
      {hasSave && (
        <button type="button" className="btn btn-gold btn-big" onClick={game.load}>
          Chơi tiếp<small>{savedAt ? `Lưu lúc ${new Date(savedAt).toLocaleString('vi-VN')}` : ''}</small>
        </button>
      )}
      <button type="button" className="btn btn-primary btn-big" onClick={() => game.goTo('name')}>Mở trường mới</button>
      {hasSave && <p className="muted">Mở trường mới sẽ ghi đè bản lưu cũ khi bắt đầu năm học.</p>}
      <label className="link file-btn">Nhập bản lưu từ tệp<input type="file" accept=".json,application/json" onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) void file.text().then((t) => setErrors(game.importText(t))); }} /></label>
      {errors.length > 0 && <p className="warn">{errors[0]}</p>}
    </section>
  );
}

/** Chọn thầy hay cô Hiệu trưởng ngồi trong phòng ở Tầng 1. */
export function PrincipalPicker() {
  const principal = useGame((s) => s.school?.principal ?? s.principal);
  return (
    <div className="principal-pick" role="group" aria-label="Hiệu trưởng">
      <b>Hiệu trưởng</b>
      {(['nam', 'nu'] as const).map((g) => <button key={g} type="button" className="btn" aria-pressed={principal === g} onClick={() => game.setPrincipal(g)}><Portrait look={principalLook(g)} scale={1} crop="head" />{principalTitle(g)}</button>)}
    </div>
  );
}

export function NamePopup() {
  const name = useGame((s) => s.schoolName);
  const logo = useGame((s) => s.schoolLogo);
  const empty = !name.trim();
  return (
    <OpeningPopup phase="name" title="Tên trường và huy hiệu" next="Chọn địa phương" nextDisabled={empty}>
      <div className="field">
        <label htmlFor="school-name">Tên trường trên cổng</label>
        <input id="school-name" type="text" value={name} maxLength={GAME_CONFIG.maxSchoolNameLength} autoComplete="off" aria-invalid={empty} onChange={(e) => game.setSchoolName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !empty) game.goTo('place'); }} />
      </div>
      <PrincipalPicker />
      <LogoPicker value={logo} />
    </OpeningPopup>
  );
}
