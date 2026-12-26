// 出片：node scripts/render.mjs 片子文件夹            → 片子文件夹/成片.mp4
// 抽查：node scripts/render.mjs 片子文件夹 --frames 1,3.5,8 → 片子文件夹/抽查/*.png（不需要 ffmpeg）
import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { once } from 'node:events';
import { open, W, H, FPS } from './kit.mjs'; import { load, wav } from './sound.mjs';
const [dir, flag, list] = process.argv.slice(2); if (!dir) { console.log('用法：node scripts/render.mjs 片子文件夹 [--frames 1,3.5,8]'); process.exit(1); }
const F = await open(dir);
if (flag === '--frames') { const o = path.join(F.D, '抽查'); fs.mkdirSync(o, { recursive: true }); for (const t of list.split(',').map(Number)) { F.frame(t); fs.writeFileSync(path.join(o, `${t}秒.png`), await F.frame(t).canvas.encode('png')); } console.log('抽查图在', o); process.exit(0); }
const n = Math.round(F.dur * FPS), a = load(F.D, F.dur), tmp = path.join(F.D, '混音.wav'), out = path.join(F.D, '成片.mp4'); if (a.out) wav(a.out, tmp); else console.log('没有 口播.wav，先出一条没有声音的');
const p = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', ...(a.out ? ['-i', tmp] : []), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', ...(a.out ? ['-c:a', 'aac', '-b:a', '192k', '-shortest'] : []), '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
let bad = null; p.on('error', e => bad = e.code === 'ENOENT' ? Error('没装 ffmpeg，装好再跑') : e); p.stdin.on('error', () => {}); const done = new Promise(r => p.on('close', r));
for (let i = 0; i < n && !bad && p.exitCode === null; i++) { const d = F.frame(i / FPS).x.getImageData(0, 0, W, H).data; if (!p.stdin.write(Buffer.from(d.buffer, d.byteOffset, d.byteLength))) await Promise.race([once(p.stdin, 'drain'), done]); if (i % 90 === 0) console.log(`${Math.round(i / n * 100)}%`); }
if (bad) { console.error(bad.message); process.exit(1); } p.stdin.end(); if (await done) { console.error('ffmpeg 报错了，看上面那几行'); process.exit(1); } console.log(`好了：${out}（${F.dur.toFixed(1)} 秒）。接着跑 node scripts/check.mjs`);
