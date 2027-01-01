import { getSight } from '../data/sights';
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { getRoomTitle } from '../data/rooms';
import type { ActorSystem } from '../engine/actors';
import { FixedStepLoop } from '../engine/clock';
import { visitStall } from '../engine/vendors';
import { WORLD } from '../engine/worldLayout';
import { clearTextCache } from '../render/assets';
import { ZOOM_LEVELS } from '../render/camera';
import { crewName } from '../engine/crew';
import { ACADEMY_AREA } from '../engine/academyScene';
import { AcademyRenderer } from '../render/academyRenderer';
import { CampusRenderer } from '../render/campusRenderer';
import { PLAN, planWidth } from '../engine/campusScene';
import { gaitRate } from '../render/motion/clock';
import { stage } from '../render/motion/stage';
import { pace } from '../render/pace';
import { SchoolRenderer, type HitTarget } from '../render/schoolRenderer';
import type { RoomTypeId, SchoolState } from '../types';

interface Live {
  state: SchoolState;
  minute: number;
}
interface Props {
  actors: ActorSystem;
  /** Đọc trạng thái mới nhất mỗi khung hình, không kéo React vào vòng lặp. */
  read: () => Live | null;
  /** Hệ số tốc độ của mô phỏng; 0 = đứng yên. */
  speed: () => number;
  onTick?: (seconds: number) => void;
  interactive?: boolean;
  selected?: HitTarget | null;
  placing?: RoomTypeId | null;
  onPick?: (target: HitTarget) => void;
  /** Người chơi vừa kéo cảnh hoặc phóng to, thu nhỏ. */
  onLook?: () => void;
  /** Mũi tên chỉ vào một phòng trong cảnh. */
  beacon?: HitTarget | null;
  /** Đang xem khu Ký túc xá nào; để trống là trường chính. */
  campus?: string | null;
  /** Dãy nhà nào đang xem khi không ở khu Ký túc xá; đổi thì dựng lại cảnh. */
  zone?: string;
  label: string;
}

const DRAG_THRESHOLD = 5;
/** Màn chuyển khu dài chừng này giây, nửa đầu khép, nửa sau mở. */
const CURTAIN = 0.32;
/** Màn ô vuông: từng ô lớn dần rồi nhỏ lại, lệch nhịp theo đường chéo. */
function drawCurtain(canvas: HTMLCanvasElement, t: number): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const cell = Math.max(24, Math.round(canvas.width / 18 / 8) * 8), cols = Math.ceil(canvas.width / cell), rows = Math.ceil(canvas.height / cell), cover = t < 0.5 ? t * 2 : 2 - t * 2;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = '#3a4a5c';
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const late = ((t < 0.5 ? i + j : cols + rows - i - j) / (cols + rows)) * 0.5, size = Math.round((cell * Math.max(0, Math.min(1, (cover - late) / 0.5))) / 4) * 4;
    if (size > 0) ctx.fillRect(i * cell + ((cell - size) >> 1), j * cell + ((cell - size) >> 1), size, size);
  }
  ctx.restore();
}

export function SceneCanvas({ actors, read, speed, onTick, interactive = false, selected = null, placing = null, onPick, onLook, beacon = null, campus = null, zone = '', label }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null), skyRef = useRef<HTMLCanvasElement>(null), worldRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<SchoolRenderer | CampusRenderer | AcademyRenderer | null>(null);
  const calls = useRef({ read, speed, onTick, onLook, beacon });
  calls.current = { read, speed, onTick, onLook, beacon };
  const beaconRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; moved: boolean; at: number; vx: number; vy: number } | null>(null);
  /** Bấm chuyển khu: màn ô vuông khép lại trên cảnh cũ rồi mở ra ở cảnh mới. */
  const curtain = useRef(0), first = useRef(true);
  const [step, setStep] = useState(1);
  const [tip, setTip] = useState<{ x: number; y: number; text: string } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current, sky = skyRef.current, world = worldRef.current;
    if (!canvas || !wrap || !sky || !world) return;
    const renderer = zone === ACADEMY_AREA ? new AcademyRenderer({ sky, world, top: canvas }) : campus ? new CampusRenderer({ sky, world, top: canvas }, campus) : new SchoolRenderer({ sky, world, top: canvas });
    setStep(renderer.camera.step);
    rendererRef.current = renderer;
    const fit = () => renderer.resize(wrap.clientWidth, wrap.clientHeight, devicePixelRatio || 1);
    fit();
    if (renderer instanceof AcademyRenderer) renderer.greet();
    else if (campus) { renderer.camera.fitWorld(0, planWidth); renderer.camera.x = renderer.camera.viewWidth >= 1150 ? 400 : PLAN.stairX; }
    else renderer.camera.x = renderer.camera.viewWidth >= 1150 ? 0 : interactive ? WORLD.corridorX : 90;
    if (!(renderer instanceof AcademyRenderer)) renderer.camera.y = WORLD.height;
    renderer.camera.clampToWorld();
    // Khung vẽ không tự gọi phông chữ như trang web nên phải tải trước rồi vẽ lại các biển tên.
    void Promise.all(['400 16px VT323', '400 14px "Space Mono"'].map((font) => document.fonts.load(font, 'Trường học ế 1'))).catch(() => []).then(() => { clearTextCache(); renderer.fontsReady = true; });

    let pending = 0;
    /** Máy vẽ không kịp thì giãn nhịp vẽ, mô phỏng vẫn chạy đủ. */
    let cost = 0, drawnAt = 0, curtainAt = performance.now() / 1000;
    curtain.current = first.current ? 1 : 0; first.current = false;
    const loop = new FixedStepLoop(
      (dt) => {
        const live = calls.current.read();
        if (live) actors.step(dt, live.state);
        pending += dt;
      },
      (time) => {
        if (pending > 0) calls.current.onTick?.(pending);
        pending = 0;
        const rate = calls.current.speed();
        loop.speedMultiplier = rate;
        actors.animRate = rate > 0 ? gaitRate(rate) / rate : 1;
        actors.talkRate = rate > 0 ? 1 / rate : 1;
        const live = calls.current.read();
        if (!live) return;
        actors.sync(live.state, live.minute);
        // Máy vẽ không kịp thì thưa nhịp vẽ nhưng mô phỏng vẫn chạy đủ.
        if (time - drawnAt < (cost > 40 ? 0.09 : cost > 24 ? 0.045 : 0)) return;
        pace.note(time - drawnAt, renderer.camera.scale > 1.05);
        drawnAt = time;
        const start = performance.now(), beat = stage.tick(time, rate);
        if (curtain.current < 1) curtain.current = Math.min(1, curtain.current + Math.min(0.12, time - curtainAt) / CURTAIN); curtainAt = time;
        if (curtain.current >= 0.5) renderer.render(live.state, actors, live.minute, beat);
        const mark = beaconRef.current;
        if (mark) {
          const at = calls.current.beacon && renderer instanceof SchoolRenderer ? renderer.anchorOf(calls.current.beacon, live.state) : null;
          mark.hidden = !at;
          if (at) mark.style.transform = `translate(${Math.round(at.x)}px, ${Math.round(at.y)}px)`;
        }
        if (curtain.current < 1) { drawCurtain(canvas, curtain.current); renderer.spoil(); }
        cost = cost * 0.85 + (performance.now() - start) * 0.15;
      },
    );
    loop.start();
    const observer = new ResizeObserver(fit);
    observer.observe(wrap);

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = canvas.getBoundingClientRect();
      renderer.camera.zoomBy(event.deltaY < 0 ? 1 : -1, event.clientX - rect.left, event.clientY - rect.top);
      setStep(renderer.camera.step);
      setTip(null);
      calls.current.onLook?.();
    };
    // Chạm mở ra một bảng thì trình duyệt còn bắn thêm cú bấm giả vào đúng chỗ đó, dễ trúng nút vừa hiện.
    const noGhostClick = (event: TouchEvent) => { if (event.cancelable) event.preventDefault(); };
    if (interactive) {
      canvas.addEventListener('wheel', onWheel, { passive: false });
      canvas.addEventListener('touchend', noGhostClick, { passive: false });
    }
    return () => {
      loop.stop();
      observer.disconnect();
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('touchend', noGhostClick);
      rendererRef.current = null;
    };
  }, [actors, interactive, campus, zone]);

  useEffect(() => {
    if (rendererRef.current) rendererRef.current.selected = selected;
  }, [selected]);
  useEffect(() => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    renderer.placing = placing;
    renderer.hovered = null;
    setTip(null);
    const live = calls.current.read();
    if (live) renderer.focusPlacement(live.state);
  }, [placing]);

  const beaconId = beacon?.id ?? null;
  useEffect(() => {
    const renderer = rendererRef.current, live = calls.current.read(), { beacon: target } = calls.current;
    if (renderer instanceof SchoolRenderer && live && target) renderer.goSee(target, live.state);
  }, [beaconId]);

  const localPoint = (event: PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  const describe = (target: HitTarget, state: SchoolState): string => {
    if (rendererRef.current instanceof AcademyRenderer) return rendererRef.current.describe(target);
    if (target.type === 'person') return [...state.students, ...state.teachers].find((p) => p.id === target.id)?.fullName ?? (actors.guestLooks.get(target.id)?.name || crewName(state, target.id));
    if (target.type === 'stall') return visitStall(state, target.id).name;
    if (target.type === 'sight') return getSight(target.id).name;
    if (target.type === 'dorm') return rendererRef.current instanceof CampusRenderer ? rendererRef.current.describe(target) : '';
    if (target.type === 'slot') return placing ? 'Xây ở đây' : 'Ô trống, bấm để xây';
    const room = state.rooms.find((r) => r.id === target.id);
    return room ? `${getRoomTitle(room, state.rooms)}, bậc ${room.level}` : '';
  };

  const onPointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    rendererRef.current?.camera.halt();
    drag.current = { x: event.clientX, y: event.clientY, moved: false, at: event.timeStamp, vx: 0, vy: 0 };
  };

  const onPointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    const renderer = rendererRef.current;
    const live = read();
    if (!renderer || !live) return;
    const start = drag.current;
    if (start) {
      const dx = event.clientX - start.x, dy = event.clientY - start.y;
      if (!start.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      // Nhớ tốc độ tay kéo, trung bình vài lần gần nhất, để thả ra còn trớn.
      const gap = Math.max(1, event.timeStamp - start.at) / 1000, keep = Math.exp(-gap / 0.05);
      drag.current = { x: event.clientX, y: event.clientY, moved: true, at: event.timeStamp, vx: start.vx * keep + (dx / gap) * (1 - keep), vy: start.vy * keep + (dy / gap) * (1 - keep) };
      renderer.camera.panByScreen(dx, dy);
      renderer.hovered = null;
      setTip(null);
      return;
    }
    if (event.pointerType === 'touch') return;
    const point = localPoint(event);
    const target = renderer.hitTest(point.x, point.y, live.state);
    renderer.hovered = target;
    event.currentTarget.style.cursor = target ? 'pointer' : 'grab';
    const anchor = target && renderer.anchorOf(target, live.state);
    setTip(target && anchor ? { x: anchor.x, y: Math.max(anchor.y, 84), text: describe(target, live.state) } : null);
  };

  const onPointerUp = (event: PointerEvent<HTMLCanvasElement>) => {
    const start = drag.current;
    drag.current = null;
    const live = read();
    if (start?.moved && event.timeStamp - start.at < 60 && Math.hypot(start.vx, start.vy) > 90) rendererRef.current?.camera.fling(start.vx, start.vy);
    if (start?.moved) onLook?.();
    if (!start || start.moved || !rendererRef.current || !live) return;
    const point = localPoint(event);
    const target = rendererRef.current.hitTest(point.x, point.y, live.state);
    if (target) onPick?.(target);
  };

  const clearHover = () => {
    if (rendererRef.current) rendererRef.current.hovered = null;
    setTip(null);
  };
  const zoom = (direction: 1 | -1) => {
    rendererRef.current?.camera.zoomBy(direction);
    setStep(rendererRef.current?.camera.step ?? 1);
    clearHover();
    onLook?.();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const moves: Record<string, [number, number]> = { ArrowLeft: [90, 0], ArrowRight: [-90, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    rendererRef.current?.camera.nudge(...move);
    clearHover();
    onLook?.();
  };

  return (
    <div ref={wrapRef} className="scene">
      <canvas ref={skyRef} className="scene-layer" aria-hidden="true" />
      <canvas ref={worldRef} className="scene-layer" aria-hidden="true" />
      <canvas
        ref={canvasRef}
        className="scene-canvas"
        role="img"
        aria-label={`${label}. Dùng phím mũi tên để di chuyển khung nhìn.`}
        tabIndex={interactive ? 0 : -1}
        {...(interactive ? { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: () => { drag.current = null; }, onPointerLeave: clearHover, onKeyDown } : {})}
      />
      {interactive && <div ref={beaconRef} className="beacon" hidden aria-hidden="true"><i /></div>}
      {tip && <div className="scene-tip" style={{ left: tip.x, top: tip.y }}>{tip.text}</div>}
      {interactive && (
        <div className="zoom-tools">
          <button type="button" className="hud-btn" aria-label="Phóng to" disabled={step === ZOOM_LEVELS - 1} onClick={() => zoom(1)}>+</button>
          <button type="button" className="hud-btn" aria-label="Thu nhỏ" disabled={step === 0} onClick={() => zoom(-1)}>−</button>
        </div>
      )}
    </div>
  );
}
