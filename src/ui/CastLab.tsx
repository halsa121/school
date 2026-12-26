import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { ICONS, ICON_GROUPS, FRAME_NAMES, type FrameId, type IconId } from '../art/emotes';
import { emoteIconSprite } from '../render/feelings';
import { CAST_VIEW, CastScene } from '../render/castScene';
import { GLASSES, MOODS, POSES, ROLES, SKINS, castOf, hairsFor, outfitsFor, roleOf, type CastChoice, type Role } from '../render/castSheet';
import { ACT_GROUPS, ACTS } from '../render/actSheet';
import { ACT_VIEW, ActScene } from '../render/actScene';
import { stage } from '../render/motion/stage';
import { useGame } from '../state/store';
import { game } from '../state/store';

/** Khung diễn thử: hai người cùng vai trên nền tường vàng và nền sân lát đá. */
export function CastStage({ choice, scene, label }: { choice: CastChoice; scene: CastScene; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null), now = useRef(choice), pace = useGame(() => game.pace()), speed = useRef(pace);
  useEffect(() => { now.current = choice; speed.current = pace; }, [choice, pace]);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    let id = 0;
    const loop = (t: number) => { ctx.setTransform(2, 0, 0, 2, 0, 0); scene.draw(ctx, now.current, t / 1000, Math.max(1, speed.current)); id = requestAnimationFrame(loop); };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [scene]);
  return <canvas ref={ref} className="pixel lab-stage" width={CAST_VIEW.w * 2} height={CAST_VIEW.h * 2} role="img" aria-label={label} />;
}

/** Khung diễn một động tác. */
export function ActStage({ act }: { act: string }) {
  const ref = useRef<HTMLCanvasElement>(null), scene = useMemo(() => new ActScene(), []), now = useRef(act), pace = useGame(() => game.pace()), speed = useRef(pace);
  useEffect(() => { now.current = act; speed.current = pace; }, [act, pace]);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    let id = 0;
    const loop = (t: number) => { ctx.setTransform(2, 0, 0, 2, 0, 0); scene.draw(ctx, now.current, t / 1000, Math.max(1, speed.current)); id = requestAnimationFrame(loop); };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [scene]);
  return <canvas ref={ref} className="pixel lab-stage" width={ACT_VIEW.w * 2} height={ACT_VIEW.h * 2} role="img" aria-label={ACTS.get(act)?.name ?? ''} />;
}
/** Sáu nhóm động tác, bấm cái nào thì diễn cái đó. */
export function ActControls({ act, setAct }: { act: string; setAct: (id: string) => void }) {
  return <>{ACT_GROUPS.map((g) => <section key={g.name}><h3>{g.name} ({g.acts.length})</h3><div className="lab-row is-wide">{g.acts.map((a) => <button key={a.id} type="button" className={`btn ${a.id === act ? 'btn-primary' : ''}`} aria-pressed={a.id === act} onClick={() => setAct(a.id)}>{a.name}</button>)}</div></section>)}</>;
}

type Set = (part: Partial<CastChoice>) => void;
const Chips = <T extends string>({ name, items, value, onPick }: { name: string; items: readonly (readonly [T, string])[]; value: T; onPick: (id: T) => void }) => (
  <section><h3>{name}</h3><div className="lab-row">{items.map(([id, label]) => <button key={id} type="button" className={`btn ${value === id ? 'btn-primary' : ''}`} aria-pressed={value === id} onClick={() => onPick(id)}>{label}</button>)}</div></section>
);
const GROUPS = [...new Set(ROLES.map((r) => r.group))];

/** Soi nhân vật: vai, da, tóc, nét mặt, kính, bộ đồ, tư thế. */
export function CastControls({ choice, set }: { choice: CastChoice; set: Set }) {
  const role = roleOf(choice.role), hairs = hairsFor(role, choice.gender), current = castOf(choice).look.hairStyle, at = Math.max(0, hairs.findIndex((h) => h.id === current)), outfits = outfitsFor(role, choice.gender);
  const turn = (step: number) => set({ hair: hairs[(at + step + hairs.length) % hairs.length]?.id ?? null });
  // Đổi vai hoặc đổi giới thì tóc về kiểu quen của vai ấy, bộ đồ không hợp thì về đồ thường ngày.
  const recast = (next: Role, gender: CastChoice['gender']) => set({ role: next.id, gender, hair: null, glasses: null, outfit: outfitsFor(next, gender).some(([id]) => id === choice.outfit) ? choice.outfit : 'theo_vai' });
  return (
    <>
      <section>
        <h3>Vai</h3>
        <select aria-label="Vai" value={choice.role} onChange={(e) => recast(roleOf(e.target.value), choice.gender)}>
          {GROUPS.map((g) => <optgroup key={g} label={g}>{ROLES.filter((r) => r.group === g).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</optgroup>)}
        </select>
      </section>
      <Chips name="Giới tính" items={[['nu', 'Nữ'], ['nam', 'Nam']]} value={choice.gender} onPick={(gender) => recast(role, gender)} />
      <Chips name="Tư thế" items={POSES.map((p) => [p.id, p.name] as const)} value={choice.pose} onPick={(pose) => set({ pose })} />
      <Chips name="Nét mặt" items={MOODS} value={choice.mood} onPick={(mood) => set({ mood })} />
      <Chips name="Đồng phục, trang phục" items={outfits} value={choice.outfit} onPick={(outfit) => set({ outfit })} />
      <section><h3>Tóc ({at + 1}/{hairs.length})</h3><div className="lab-pick"><button type="button" className="btn" aria-label="Kiểu tóc trước" onClick={() => turn(-1)}>&lt;</button><span>{hairs[at]?.label}</span><button type="button" className="btn" aria-label="Kiểu tóc sau" onClick={() => turn(1)}>&gt;</button></div></section>
      <Chips name="Màu da" items={SKINS} value={choice.skin} onPick={(skin) => set({ skin })} />
      <Chips name="Kính" items={GLASSES} value={choice.glasses ?? (castOf(choice).look.gear?.includes('kinh_lao') ? 'lao' : castOf(choice).look.gear?.includes('kinh_tron') ? 'tron' : 'khong')} onPick={(glasses) => set({ glasses })} />
    </>
  );
}

function IconButton({ id, frame, scene }: { id: IconId; frame: FrameId; scene: CastScene }) {
  const ref = useRef<HTMLCanvasElement>(null), image = useMemo(() => emoteIconSprite(id), [id]);
  useDrawn(ref, image);
  return <button type="button" className="btn" aria-label={ICONS[id].name} title={ICONS[id].name} onClick={() => fire(scene, frame, id)}><canvas ref={ref} className="pixel" width={image.width} height={image.height} style={{ width: image.width * 2, height: image.height * 2 }} aria-hidden /></button>;
}
function useDrawn(ref: RefObject<HTMLCanvasElement | null>, image: HTMLCanvasElement): void {
  useEffect(() => { const ctx = ref.current?.getContext('2d'); if (ctx) { ctx.clearRect(0, 0, image.width, image.height); ctx.drawImage(image, 0, 0); } }, [ref, image]);
}
/** Hiện cả trên người mẫu lẫn trên người đang chọn trong cảnh. */
function fire(scene: CastScene, frame: FrameId, icon: IconId | null): void { scene.emotes.force('soi-0', frame, icon); scene.emotes.force('soi-1', frame, icon); stage.emotes.call(frame, icon); }

export function EmoteControls({ frame, setFrame, choice, set, scene }: { frame: FrameId; setFrame: (f: FrameId) => void; choice: CastChoice; set: Set; scene: CastScene }) {
  const frames = Object.entries(FRAME_NAMES) as [FrameId, string][];
  return (
    <>
      <Chips name="Khung bong bóng" items={frames} value={frame} onPick={(f) => { setFrame(f); fire(scene, f, f === 'tro_chuyen' ? null : f === 'suy_nghi' ? 'hoi' : f === 'canh_bao_vang' ? 'nong' : f === 'canh_bao_do' ? 'bang_do' : 'tim'); }} />
      {ICON_GROUPS.map((g) => <section key={g.name}><h3>{g.name}</h3><div className="lab-icons">{g.icons.map((id) => <IconButton key={id} id={id} frame={frame} scene={scene} />)}</div></section>)}
      <Chips name="Nét mặt" items={MOODS} value={choice.mood} onPick={(mood) => set({ mood })} />
    </>
  );
}
