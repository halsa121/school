import { useEffect, useMemo, useRef, useState } from 'react';
import { PHOTO_H, PHOTO_W, paintYearbookPhoto } from '../art/yearbook';
import { PHOTO_STYLES, type PhotoStyle } from '../data/yearbook';
import { albumsOf, type ClassAlbum } from '../engine/yearbook';
import { inUniform } from '../engine/wardrobe';
import type { SchoolState, UniformConfig } from '../types';

/** Ảnh đã rửa, giữ lại vài chục tấm gần nhất để lật qua lật lại không phải vẽ lại. */
const PRINTS = new Map<string, HTMLCanvasElement>(), KEEP = 24;
const queue: (() => void)[] = [];
let busy = false;
/** Mỗi lượt chỉ rửa một tấm, xen giữa là lúc cho màn hình nghỉ. */
function develop(job: () => void): () => void {
  queue.push(job);
  const next = (): void => { const run = queue.shift(); if (!run) { busy = false; return; } run(); window.setTimeout(next, 30); };
  if (!busy) { busy = true; window.setTimeout(next, 30); }
  return () => { const i = queue.indexOf(job); if (i >= 0) queue.splice(i, 1); };
}

function Photo({ album, year, style, uniforms }: { album: ClassAlbum; year: number; style: PhotoStyle; uniforms: UniformConfig }) {
  const ref = useRef<HTMLCanvasElement>(null), [wide, setWide] = useState(false), [ready, setReady] = useState(false), { name, line } = PHOTO_STYLES[style];
  useEffect(() => {
    const canvas = ref.current, key = `${year}|${album.classId}|${style}|${JSON.stringify(uniforms.main)}`;
    if (!canvas) return;
    let cancel = (): void => undefined;
    const show = (print: HTMLCanvasElement): void => { canvas.getContext('2d')?.drawImage(print, 0, 0); setReady(true); };
    const watcher = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      watcher.disconnect();
      const kept = PRINTS.get(key);
      if (kept) { show(kept); return; }
      cancel = develop(() => {
        const print = paintYearbookPhoto(style, { classId: album.classId, years: `${year - 3}-${year}`, people: album.mates.map((a) => inUniform(a.appearance, uniforms)) }).toCanvas();
        PRINTS.set(key, print);
        const oldest = PRINTS.keys().next().value;
        if (PRINTS.size > KEEP && oldest !== undefined) PRINTS.delete(oldest);
        show(print);
      });
    }, { rootMargin: '120px' });
    watcher.observe(canvas);
    return () => { watcher.disconnect(); cancel(); };
  }, [album, year, style, uniforms]);
  // Tấm phóng to nhảy lên đầu dãy nên kéo khung nhìn theo.
  useEffect(() => { if (wide) ref.current?.scrollIntoView({ block: 'nearest' }); }, [wide]);
  return (
    <button type="button" className={`print ${wide ? 'is-wide' : ''}`} aria-pressed={wide} aria-label={`${name}, lớp ${album.classId}`} onClick={() => setWide(!wide)}>
      <canvas ref={ref} width={PHOTO_W * 2} height={PHOTO_H * 2} className={ready ? 'is-ready' : ''} />
      <b>{name}</b><span>{line}</span>
    </button>
  );
}

/** Album của một khóa: mỗi lớp một dãy ảnh, bấm vào ảnh để xem to. */
export function AlbumPage({ school, year }: { school: SchoolState; year: number }) {
  const albums = useMemo(() => albumsOf({ alumni: school.alumni, yearbooks: school.yearbooks }), [school.alumni, school.yearbooks]), album = albums.find((a) => a.year === year);
  if (!album) return null;
  return (
    <section className={`yearbook ${album.grand ? 'is-grand' : ''}`} key={year}>
      <h2>Kỷ yếu khóa {year - 3}–{year}</h2>
      {album.line && <p className="yearbook-line">{album.line}</p>}
      {album.classes.map((c) => (
        <div key={c.classId}>
          <h3>Lớp {c.classId}</h3>
          <p className="muted">{c.mates.length} học sinh{c.homeroom ? `, chủ nhiệm ${c.homeroom}` : ''}</p>
          <div className="prints">{c.photos.map((style) => <Photo key={style} album={c} year={year} style={style} uniforms={school.uniforms} />)}</div>
        </div>
      ))}
    </section>
  );
}
