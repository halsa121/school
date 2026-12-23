// Dựng trang xem kho đồ họa (art/kho_do_hoa.html): mọi món kèm tên, hoạt cảnh chạy đúng tốc độ.
import { mkdir, writeFile } from 'node:fs/promises';
import { createServer } from 'vite';
import { png } from './png.mjs';

const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });
try {
  const { LIBRARY } = await server.ssrLoadModule('/src/art/library/index.ts');
  let motion = '';
  const card = (section, item) => {
    const frames = Array.from({ length: item.frames }, (_, i) => item.paint(i)), { pw, ph } = frames[0], n = frames.length;
    const sheet = Buffer.alloc(pw * n * ph * 4);
    frames.forEach((px, i) => { const src = Buffer.from(px.data.buffer, px.data.byteOffset, px.data.byteLength); for (let y = 0; y < ph; y++) src.copy(sheet, (y * pw * n + i * pw) * 4, y * pw * 4, (y + 1) * pw * 4); });
    const name = `k-${section}-${item.id}`, sky = ['anh_sang', 'mua', 'gio_suong'].includes(section);
    if (n > 1) motion += `@keyframes ${name}{to{background-position:-${pw * n}px 0}}\n`;
    const style = `width:${pw}px;height:${ph}px;background-image:url(data:image/png;base64,${png(pw * n, ph, sheet).toString('base64')})${n > 1 ? `;animation:${name} ${(n / item.fps).toFixed(2)}s steps(${n}) infinite` : ''}`;
    return `<figure class="${sky ? 'sky' : ''}"><div class="p" style="${style}"></div><figcaption>${item.label}</figcaption></figure>`;
  };
  const body = LIBRARY.map((s) => `<section id="${s.id}"><h2>${s.label} <small>${s.items.length}</small></h2><div class="g">${s.items.map((i) => card(s.id, i)).join('')}</div></section>`).join('\n');
  const total = LIBRARY.reduce((n, s) => n + s.items.length, 0);
  await mkdir('art', { recursive: true });
  await writeFile('art/kho_do_hoa.html', `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Kho đồ họa Tiếng Trống Sân Trường</title><style>
body{margin:0;padding:20px;background:#f3e7cd;color:#3d2b35;font:15px/1.4 system-ui,sans-serif}h1{font-size:24px;margin:0 0 12px}h2{font-size:18px;margin:28px 0 10px;border-bottom:2px solid #c99a5c;padding-bottom:4px}h2 small{color:#8a6a48;font-weight:400}
nav{display:flex;flex-wrap:wrap;gap:6px}nav a{background:#3f5f86;color:#fff;padding:5px 9px;text-decoration:none;font-size:13px}.g{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end}
figure{margin:0;padding:8px;background:#fbf4e2;border:2px solid #d9bf94;display:flex;flex-direction:column;align-items:center;max-width:100%;box-sizing:border-box;overflow:hidden}figure.sky .p{background-color:#7fa6a0}.p{image-rendering:pixelated;background-repeat:no-repeat}figcaption{margin-top:6px;font-size:12px;text-align:center;max-width:170px}
${motion}@media(prefers-reduced-motion:reduce){.p{animation:none!important}}</style></head><body><h1>Kho đồ họa: ${total} món</h1><nav>${LIBRARY.map((s) => `<a href="#${s.id}">${s.label}</a>`).join('')}</nav>
${body}</body></html>\n`);
  console.log(`art/kho_do_hoa.html  ${total} món`);
} finally {
  await server.close();
}
