import { useState } from 'react';
import type { SchoolOutfit } from '../data/looks';
import { AO_DAI_COLORS, BOTTOM_COLORS, BOY_BOTTOMS, GIRL_BOTTOMS, MAIN_TOPS, SPORT_BOTTOMS, SPORT_COLORS, SPORT_TOPS, TIE_COLORS, TOP_COLORS, UNIFORM_COLORS, WINTER_BOY_BOTTOMS, WINTER_COLORS, WINTER_TOPS } from '../data/uniforms';
import type { Appearance, UniformColor, UniformConfig } from '../types';
import { Portrait } from './common';

const BOY: Appearance = { gender: 'nam', hairStyle: 'nam_ngoi_7_3', fringe: 'mai_nam_cheo', hairColor: 'den', skin: 'vang', outfit: 'so_mi_quan_tay', outfitColor: 'navy', accessories: [] };
const GIRL: Appearance = { gender: 'nu', hairStyle: 'nu_dai_thang', fringe: 'mai_bay', hairColor: 'nau_dam', skin: 'sang', outfit: 'so_mi_quan_tay', outfitColor: 'navy', accessories: [] };

export type UniformPart = 'main' | 'sport' | 'winter';
export const UNIFORM_PARTS: readonly { id: UniformPart; label: string; costume: SchoolOutfit }[] = [
  { id: 'main', label: 'Chính khóa', costume: 'dp_chinh_khoa' },
  { id: 'sport', label: 'Thể dục', costume: 'dp_the_duc' },
  { id: 'winter', label: 'Mùa đông', costume: 'dp_mua_dong' },
];

function Swatches({ label, name, colors, value, disabled, onPick }: { label: string; name: string; colors: readonly UniformColor[]; value: UniformColor; disabled: boolean; onPick: (color: UniformColor) => void }) {
  return (
    <fieldset className="swatches" disabled={disabled}>
      <legend>{label}: <span>{UNIFORM_COLORS[value].label}</span></legend>
      <div>
        {colors.map((c) => (
          <label key={c} title={UNIFORM_COLORS[c].label} className={c === value ? 'is-on' : ''}>
            <input type="radio" name={name} className="visually-hidden" checked={c === value} onChange={() => onPick(c)} />
            <span className="swatch" style={{ background: UNIFORM_COLORS[c].hex }} />
            <span className="visually-hidden">{UNIFORM_COLORS[c].label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Đổi qua lại từng kiểu bằng hai nút < và >, hết vòng thì quay lại đầu. */
function Stepper<K extends string>({ label, options, value, disabled, onPick }: { label: string; options: Record<K, { label: string }>; value: K; disabled: boolean; onPick: (id: K) => void }) {
  const ids = Object.keys(options) as K[], at = Math.max(0, ids.indexOf(value));
  const step = (by: number) => onPick(ids[(at + by + ids.length) % ids.length] as K);
  return (
    <div className="stepper" role="group" aria-label={label}>
      <span className="stepper-label">{label}</span>
      <button type="button" className="btn btn-small" disabled={disabled} aria-label={`${label}: kiểu trước`} onClick={() => step(-1)}>&lt;</button>
      <b aria-live="polite">{options[value]?.label}<small className="num">{at + 1}/{ids.length}</small></b>
      <button type="button" className="btn btn-small" disabled={disabled} aria-label={`${label}: kiểu sau`} onClick={() => step(1)}>&gt;</button>
    </div>
  );
}

/** Hai mẫu mặc thử, đổi ngay theo lựa chọn. */
function Models({ uniforms, part }: { uniforms: UniformConfig; part: UniformPart }) {
  const costume = UNIFORM_PARTS.find((p) => p.id === part)?.costume ?? 'dp_chinh_khoa';
  return (
    <div className="models">
      {[{ look: BOY, label: 'Nam' }, { look: GIRL, label: 'Nữ' }].map((m) => <figure key={m.label}><Portrait look={m.look} scale={4} crop="full" anim="idle" expression="vui" costume={costume} uniforms={uniforms} label={`Mẫu ${m.label.toLowerCase()}`} /><figcaption>{m.label}</figcaption></figure>)}
      {part === 'main' && uniforms.main.aoDaiMonday && <figure><Portrait look={GIRL} scale={4} crop="full" anim="idle" expression="vui" costume="ao_dai_trang" uniforms={uniforms} label="Nữ sinh sáng Thứ 2" /><figcaption>Sáng Thứ 2</figcaption></figure>}
    </div>
  );
}

/** Áo chọn riêng, quần nam chọn riêng, quần hoặc váy nữ chọn riêng, cho cả ba bộ. `only`: cố định một bộ. */
export function UniformDesigner({ value, onChange, only, disabled = false }: { value: UniformConfig; onChange: (next: UniformConfig) => void; only?: UniformPart; disabled?: boolean }) {
  const [tab, setTab] = useState<UniformPart>('main');
  const part = only ?? tab, { main, sport, winter } = value;
  const setMain = (patch: Partial<UniformConfig['main']>) => onChange({ ...value, main: { ...main, ...patch } });
  const setSport = (patch: Partial<UniformConfig['sport']>) => onChange({ ...value, sport: { ...sport, ...patch } });
  const setWinter = (patch: Partial<UniformConfig['winter']>) => onChange({ ...value, winter: { ...winter, ...patch } });
  const trim = MAIN_TOPS[main.top].trim;
  return (
    <div className="designer">
      {!only && <div className="segmented" role="tablist" aria-label="Bộ đồng phục">{UNIFORM_PARTS.map((p) => <button key={p.id} type="button" role="tab" aria-selected={tab === p.id} aria-pressed={tab === p.id} onClick={() => setTab(p.id)}>{p.label}</button>)}</div>}
      <div className="designer-body">
        <Models uniforms={value} part={part} />
        <div className="uniform-part" key={part}>
          {part === 'main' && <>
            <Stepper label="Áo" options={MAIN_TOPS} value={main.top} disabled={disabled} onPick={(top) => setMain({ top, ...(MAIN_TOPS[top].color === MAIN_TOPS[main.top].color ? {} : { color: MAIN_TOPS[top].color }) })} />
            <Swatches label="Màu áo" name="main-top" colors={TOP_COLORS} value={main.color} disabled={disabled} onPick={(color) => setMain({ color })} />
            {trim && <Swatches label={trim} name="main-trim" colors={TIE_COLORS} value={main.tie} disabled={disabled} onPick={(tie) => setMain({ tie })} />}
            <Stepper label="Quần nam" options={BOY_BOTTOMS} value={main.boy} disabled={disabled} onPick={(boy) => setMain({ boy })} />
            <Stepper label="Quần, váy nữ" options={GIRL_BOTTOMS} value={main.girl} disabled={disabled} onPick={(girl) => setMain({ girl })} />
            <Swatches label="Màu quần, váy" name="main-bottom" colors={BOTTOM_COLORS} value={main.bottom} disabled={disabled} onPick={(bottom) => setMain({ bottom })} />
            <Swatches label="Phù hiệu" name="main-badge" colors={TIE_COLORS} value={main.badge} disabled={disabled} onPick={(badge) => setMain({ badge })} />
            <label className="check"><input type="checkbox" checked={main.aoDaiMonday} disabled={disabled} onChange={(e) => setMain({ aoDaiMonday: e.target.checked })} /><span>Nữ mặc áo dài sáng Thứ 2</span></label>
            {main.aoDaiMonday && <Swatches label="Màu áo dài" name="main-ao-dai" colors={AO_DAI_COLORS} value={main.aoDai} disabled={disabled} onPick={(aoDai) => setMain({ aoDai })} />}
          </>}
          {part === 'sport' && <>
            <Stepper label="Áo" options={SPORT_TOPS} value={sport.top} disabled={disabled} onPick={(top) => setSport({ top })} />
            <Swatches label="Màu áo" name="sport-top" colors={SPORT_COLORS} value={sport.color} disabled={disabled} onPick={(color) => setSport({ color })} />
            <Stepper label="Quần nam" options={SPORT_BOTTOMS} value={sport.boy} disabled={disabled} onPick={(boy) => setSport({ boy })} />
            <Stepper label="Quần nữ" options={SPORT_BOTTOMS} value={sport.girl} disabled={disabled} onPick={(girl) => setSport({ girl })} />
            <Swatches label="Màu quần" name="sport-bottom" colors={BOTTOM_COLORS} value={sport.bottom} disabled={disabled} onPick={(bottom) => setSport({ bottom })} />
          </>}
          {part === 'winter' && <>
            <Stepper label="Áo" options={WINTER_TOPS} value={winter.top} disabled={disabled} onPick={(top) => setWinter({ top })} />
            <Swatches label="Màu áo" name="winter-top" colors={WINTER_COLORS} value={winter.color} disabled={disabled} onPick={(color) => setWinter({ color })} />
            <Swatches label="Màu phối, viền" name="winter-trim" colors={WINTER_COLORS} value={winter.second} disabled={disabled} onPick={(second) => setWinter({ second })} />
            <Stepper label="Quần nam" options={WINTER_BOY_BOTTOMS} value={winter.boy as keyof typeof WINTER_BOY_BOTTOMS} disabled={disabled} onPick={(boy) => setWinter({ boy })} />
            <Stepper label="Quần, váy nữ" options={GIRL_BOTTOMS} value={winter.girl} disabled={disabled} onPick={(girl) => setWinter({ girl })} />
            <Swatches label="Màu quần, váy" name="winter-bottom" colors={BOTTOM_COLORS} value={winter.bottom} disabled={disabled} onPick={(bottom) => setWinter({ bottom })} />
          </>}
        </div>
      </div>
    </div>
  );
}
