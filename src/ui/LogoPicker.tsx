import { useEffect, useRef } from 'react';
import { paintLogo } from '../art/logo';
import { LOGO_IDS, SCHOOL_LOGOS, type LogoId } from '../data/logos';
import { asset } from '../render/assets';
import { game } from '../state/store';

/** Huy hiệu trường, ô gốc 32×32. */
export function Logo({ id, scale = 1 }: { id: LogoId; scale?: 1 | 2 }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    ctx?.clearRect(0, 0, 32, 32);
    ctx?.drawImage(asset(`huy_hieu/${id}`, () => paintLogo(id)), 0, 0);
  }, [id]);
  return <canvas ref={ref} className="pixel logo" width={32} height={32} style={{ width: 32 * scale, height: 32 * scale }} aria-hidden />;
}

/** Hàng huy hiệu để chọn, dùng ở màn hình mở đầu và trong Cài đặt. */
export function LogoPicker({ value }: { value: LogoId }) {
  return (
    <fieldset className="logo-picker">
      <legend>Huy hiệu trường: <span>{SCHOOL_LOGOS[value].label}</span></legend>
      <div className="logo-grid">
        {LOGO_IDS.map((id) => (
          <label key={id} title={SCHOOL_LOGOS[id].label} className={id === value ? 'is-on' : ''}>
            <input type="radio" name="school-logo" className="visually-hidden" checked={id === value} onChange={() => game.setLogo(id)} />
            <Logo id={id} />
            <span className="visually-hidden">{SCHOOL_LOGOS[id].label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
