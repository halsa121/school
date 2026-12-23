// Xuất toàn bộ hình của game thành cặp PNG + JSON (định dạng Aseprite) vào thư mục art/.
import { mkdir, writeFile } from 'node:fs/promises';
import { createServer } from 'vite';
import { png } from './png.mjs';

/** Xếp khung theo từng hàng, rộng tối đa 1024 px (hoặc bằng khung rộng nhất). */
function pack(sprites) {
  const limit = Math.max(1024, ...sprites.map((s) => s.px.pw));
  let x = 0, y = 0, rowHeight = 0, width = 0;
  const frames = {};
  for (const { name, px } of sprites) {
    if (x + px.pw > limit) { x = 0; y += rowHeight + 1; rowHeight = 0; }
    frames[name] = { frame: { x, y, w: px.pw, h: px.ph }, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, w: px.pw, h: px.ph }, sourceSize: { w: px.pw, h: px.ph }, duration: 125 };
    x += px.pw + 1;
    width = Math.max(width, x - 1);
    rowHeight = Math.max(rowHeight, px.ph);
  }
  const height = y + rowHeight;
  const rgba = Buffer.alloc(width * height * 4);
  for (const { name, px } of sprites) {
    const at = frames[name].frame;
    const source = Buffer.from(px.data.buffer, px.data.byteOffset, px.data.byteLength);
    for (let row = 0; row < px.ph; row++) source.copy(rgba, ((at.y + row) * width + at.x) * 4, row * px.pw * 4, (row + 1) * px.pw * 4);
  }
  return { width, height, rgba, frames };
}

const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });
try {
  const { spriteCatalog } = await server.ssrLoadModule('/src/art/catalog.ts');
  await mkdir('art', { recursive: true });
  for (const [sheet, sprites] of Object.entries(spriteCatalog())) {
    const { width, height, rgba, frames } = pack(sprites);
    await writeFile(`art/${sheet}.png`, png(width, height, rgba));
    await writeFile(`art/${sheet}.json`, JSON.stringify({ frames, meta: { app: 'https://www.aseprite.org/', image: `${sheet}.png`, format: 'RGBA8888', size: { w: width, h: height }, scale: '1' } }, null, 1));
    console.log(`art/${sheet}.png  ${width}×${height}, ${sprites.length} khung`);
  }
} finally {
  await server.close();
}
