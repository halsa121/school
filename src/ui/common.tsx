import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { describeEffect, getTrait } from '../data/traits';
import { POSE_FRAMES, indoors, type Pose } from '../art/character';
import { paintIcon, type IconName } from '../art/icons';
import { CHAR_W, MID_X, asset, portraitSprite } from '../render/assets';
import { restingFrame } from '../render/motion/body';
import type { Costume } from '../art/outfits';
import { inUniform } from '../engine/wardrobe';
import { useGame } from '../state/store';
import type { Appearance, FaceExpression, UniformConfig } from '../types';

const CROPS = { full: { y: 6, h: 63, w: CHAR_W }, bust: { y: 10, h: 40, w: 38 }, head: { y: 14, h: 28, w: 30 } } as const;

/** Chân dung nhân vật, phóng theo bội số nguyên bằng CSS để giữ nét pixel. */
export function Portrait({
  look,
  scale,
  crop = 'bust',
  expression = 'binh_thuong',
  anim,
  label,
  costume,
  uniforms,
  lazy = false,
}: {
  look: Appearance;
  scale: 1 | 2 | 3 | 4;
  crop?: keyof typeof CROPS;
  expression?: FaceExpression;
  /** Truyền tên tư thế để chân dung chuyển động. */
  anim?: Pose;
  label?: string;
  /** Bỏ trống: học sinh mặc đồng phục chính khóa, giáo viên mặc đồ của mình. */
  costume?: Costume;
  /** Bỏ trống: đồng phục hiện hành của trường. */
  uniforms?: UniformConfig;
  /** Danh sách dài: cuộn tới đâu mới vẽ tới đó. */
  lazy?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const box = CROPS[crop];
  const current = useGame((s) => s.school?.uniforms ?? s.uniforms);
  const teacher = look.outfit.startsWith('gv_');
  const wear: Costume = costume ?? (teacher ? look.outfit : 'dp_chinh_khoa');
  const dressed = teacher ? look : inUniform(look, uniforms ?? current);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    const pose = anim ?? 'idle';
    const { count, fps } = POSE_FRAMES[pose], phase = Math.random();
    const draw = (seconds: number) => {
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, box.w, box.h);
      ctx.drawImage(portraitSprite(indoors(dressed), wear, expression, pose, anim === undefined ? 0 : pose === 'idle' ? restingFrame(seconds, phase) : Math.floor(seconds * fps) % count), -Math.round(MID_X - box.w / 2), -box.y);
    };
    if (lazy && ref.current) {
      const watcher = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) { draw(0); watcher.disconnect(); } }, { rootMargin: '200px' });
      watcher.observe(ref.current);
      return () => watcher.disconnect();
    }
    draw(0);
    if (!anim || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let id = requestAnimationFrame(function loop(now) {
      draw(now / 1000);
      id = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(id);
  }, [dressed, wear, expression, anim, box, lazy]);
  return (
    <canvas
      ref={ref}
      className="pixel"
      width={box.w}
      height={box.h}
      style={{ width: box.w * scale, height: box.h * scale }}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}

export function Icon({ name, scale = 1 }: { name: IconName; scale?: 1 | 2 }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    ctx?.clearRect(0, 0, 36, 32);
    ctx?.drawImage(asset(`bieu_tuong/${name}`, () => paintIcon(name)), 0, 0);
  }, [name]);
  return <canvas ref={ref} className="pixel icon" width={36} height={32} style={{ width: 36 * scale, height: 32 * scale }} aria-hidden />;
}

/** Tooltip mở khi rê chuột, focus bàn phím hoặc chạm. Dùng `position: fixed` nên không bị hộp cuộn cắt. */
export function Tooltip({ content, children }: { content: ReactNode; children: ReactNode }) {
  const id = useId();
  const ref = useRef<HTMLSpanElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number; below: boolean } | null>(null);
  const show = () => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    const half = 130;
    setPos({
      x: Math.min(innerWidth - half - 8, Math.max(half + 8, rect.left + rect.width / 2)),
      y: rect.top < 150 ? rect.bottom + 8 : rect.top - 8,
      below: rect.top < 150,
    });
  };
  const hide = () => setPos(null);
  useEffect(() => {
    if (!pos) return;
    addEventListener('scroll', hide, true);
    return () => removeEventListener('scroll', hide, true);
  }, [pos]);
  return (
    <span ref={ref} className="tip-anchor" onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide} aria-describedby={pos ? id : undefined}>
      {children}
      {pos && (
        <span id={id} role="tooltip" className={`tip ${pos.below ? 'tip-below' : ''}`} style={{ left: pos.x, top: pos.y }}>
          {content}
        </span>
      )}
    </span>
  );
}

export function TraitTag({ id }: { id: string }) {
  const trait = getTrait(id);
  return (
    <Tooltip
      content={
        <>
          <b>{trait.name}</b>
          <span>{trait.description}</span>
          {trait.effects.map((effect, i) => (
            <span key={i} className="tip-effect">{describeEffect(effect)}</span>
          ))}
        </>
      }
    >
      <button type="button" className={`trait trait-${trait.tone}`} onClick={(e) => { e.stopPropagation(); e.currentTarget.focus(); }}>
        {trait.name}
      </button>
    </Tooltip>
  );
}

/** Thanh chỉ số giáo viên 0–100. */
export function StatBar({ label, value, compact = false, inverted = false }: { label: string; value: number; compact?: boolean; /** Chỉ số càng cao càng đáng lo. */ inverted?: boolean }) {
  const rounded = Math.round(value);
  const good = inverted ? 100 - rounded : rounded, level = good >= 65 ? 'high' : good >= 40 ? 'mid' : 'low';
  return (
    <div className={`stat ${compact ? 'stat-compact' : ''}`}>
      <span className="stat-label">{label}</span>
      <span className="stat-track" role="meter" aria-label={label} aria-valuenow={rounded} aria-valuemin={0} aria-valuemax={100}>
        <span className={`stat-fill stat-${level}`} style={{ width: `${rounded}%` }} />
      </span>
      <span className="num">{rounded}</span>
    </div>
  );
}

/** Hộp thoại gốc của trình duyệt: có sẵn bẫy focus, phím Esc và trả focus khi đóng. */
export function Modal({ label, onClose, children, className = '' }: { label: string; /** Bỏ trống khi người chơi buộc phải chọn. */ onClose?: () => void; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      className={`modal ${className}`}
      onCancel={(e) => { e.preventDefault(); onClose?.(); }}
      onMouseDown={(e) => { if (e.target === ref.current) onClose?.(); }}
    >
      <div className="modal-body">
        {onClose && (
          <button type="button" className="btn btn-small modal-close" onClick={onClose}>
            Đóng <kbd>Esc</kbd>
          </button>
        )}
        {children}
      </div>
    </dialog>
  );
}
