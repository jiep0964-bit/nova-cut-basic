// 挑错：黑屏、叠字、压字幕、音乐盖人声。每 0.2 秒看一帧
import { open, W, H, BAND } from './kit.mjs'; import { load } from './sound.mjs';
const dir = process.argv[2]; if (!dir) { console.log('用法：node scripts/check.mjs 片子文件夹'); process.exit(1); }
const F = await open(dir), hit = { 黑屏: [], 叠字: [], 压字幕: [] }, note = {};
const range = (x, y0, y1) => { const d = x.getImageData(0, y0, W, y1 - y0).data; let a = 255, b = 0; for (let y = 0; y < y1 - y0; y += 4) for (let i = 0; i < W; i += 4) { const p = (y * W + i) * 4, v = d[p] * .3 + d[p + 1] * .59 + d[p + 2] * .11; if (v < a) a = v; if (v > b) b = v; } return b - a; };
for (let i = 0; i * .2 < F.dur - .05; i++) {
  const t = +(i * .2).toFixed(1), { x, texts } = F.frame(t, { sub: false });
  if (range(x, 0, BAND[0]) < 12) hit.黑屏.push(t);
  if (range(x, BAND[0], BAND[1]) > 60) hit.压字幕.push(t);
  for (let a = 0; a < texts.length; a++) for (let b = a + 1; b < texts.length; b++) { const p = texts[a], q = texts[b], w = Math.min(p.x + p.w, q.x + q.w) - Math.max(p.x, q.x), h = Math.min(p.y + p.h, q.y + q.h) - Math.max(p.y, q.y); if (w > 0 && h > 0 && w * h > .08 * Math.min(p.w * p.h, q.w * q.h)) { hit.叠字.push(t); note.叠字 ??= `「${p.s}」和「${q.s}」`; } }
}
const spans = a => { const o = []; for (const t of [...new Set(a)]) { const l = o.at(-1); if (l && t - l[1] < .25) l[1] = t; else o.push([t, t]); } return o.map(([a, b]) => a === b ? `${a} 秒` : `${a}–${b} 秒`).join('、'); };
let bad = 0; for (const [k, a] of Object.entries(hit)) { if (a.length) bad++; console.log(a.length ? `✗ ${k}：${spans(a)}${note[k] ? '，' + note[k] : ''}` : `✓ 没有${k}`); }
let s; try { s = load(F.D, F.dur); } catch (e) { console.log(`？ 声音没查：${e.message}`); bad++; }
if (s) { if (!s.hv) console.log('－ 没有 口播.wav，音乐这条跳过'); else if (!s.hm) console.log('－ 没有 音乐.mp3，音乐这条跳过'); else if (s.gap === null) { bad++; console.log('✗ 口播.wav 里没听到人声'); } else { const ok = s.gap >= 10 && s.worst >= 6; if (!ok) bad++; console.log(`${ok ? '✓' : '✗'} 说话时音乐比人声低 ${s.gap.toFixed(1)} 分贝，最响的那一秒（${s.at.toFixed(1)} 秒处）低 ${s.worst.toFixed(1)} 分贝${ok ? '' : '。平均要低 10、每一秒要低 6，换一首平稳点的'}`); } }
console.log(bad ? `\n还有 ${bad} 条没过，改完再跑一遍` : '\n程序能查的都过了。再照 自检清单.md 用眼睛看一遍'); process.exit(bad ? 1 : 0);
