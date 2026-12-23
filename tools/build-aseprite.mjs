// Dựng file .aseprite nhiều lớp (nhân vật, phòng, cảnh) bằng chính phần mềm Aseprite chạy ở chế độ dòng lệnh.
// Cách dùng: ASEPRITE=/đường/dẫn/aseprite npm run aseprite
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { createServer } from 'vite';

const aseprite = process.env.ASEPRITE ?? 'aseprite';
try {
  console.log(execFileSync(aseprite, ['--version'], { encoding: 'utf8' }).trim());
} catch {
  console.error(`Không chạy được "${aseprite}". Cài Aseprite rồi đặt biến ASEPRITE trỏ tới file chạy.`);
  process.exit(1);
}

const work = await mkdtemp(join(tmpdir(), 'truong-thpt-'));
const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });
try {
  const { asepriteDocuments } = await server.ssrLoadModule('/src/art/catalog.ts');
  const lines = [];
  let cel = 0;
  for (const doc of asepriteDocuments()) {
    const file = resolve('art/aseprite', `${doc.name}.aseprite`);
    await mkdir(dirname(file), { recursive: true });
    const frames = doc.layers[0].frames.length;
    lines.push(['doc', file, doc.w, doc.h, frames].join('\t'));
    for (const layer of doc.layers) {
      const cels = [];
      for (const [i, px] of layer.frames.entries()) {
        // Chỉ lưu phần có hình để cel trong Aseprite ôm sát vật.
        const box = px && bounds(px);
        if (!box) continue;
        const raw = join(work, `${cel++}.rgba`);
        await writeFile(raw, crop(px, box));
        cels.push(['cel', i + 1, raw, box.x, box.y, box.w, box.h].join('\t'));
      }
      if (cels.length) lines.push(`layer\t${layer.name}`, ...cels);
    }
    for (const tag of doc.tags) lines.push(['tag', tag.name, tag.from + 1, tag.to + 1, tag.ms].join('\t'));
    lines.push('save');
  }
  const list = join(work, 'list.tsv');
  await writeFile(list, lines.join('\n') + '\n');
  const out = execFileSync(aseprite, ['-b', '--script-param', `list=${list}`, '--script', resolve('tools/build-aseprite.lua')], { encoding: 'utf8', maxBuffer: 1 << 26 });
  console.log(out.trim());
} finally {
  await server.close();
  await rm(work, { recursive: true, force: true });
}

function bounds(px) {
  let [x0, y0, x1, y1] = [px.pw, px.ph, -1, -1];
  for (let y = 0; y < px.ph; y++) for (let x = 0; x < px.pw; x++) if (px.data[y * px.pw + x] >>> 24) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = y; }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

function crop(px, { x, y, w, h }) {
  const out = new Uint32Array(w * h);
  for (let j = 0; j < h; j++) out.set(px.data.subarray((y + j) * px.pw + x, (y + j) * px.pw + x + w), j * w);
  return Buffer.from(out.buffer);
}
