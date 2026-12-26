// 画面工具箱。film.mjs 里拿到的 k 就是它：k.cue 找时刻，k.go 算进度，k.text / k.box / k.image 画东西
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas';
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';

process.on('uncaughtException', e => { console.error('✗ ' + e.message); process.exit(1); });
export const W = 1920, H = 1080, FPS = 30, BAND = [900, 1010];
const FONT = '"PingFang SC","Microsoft YaHei","Noto Sans CJK SC","Source Han Sans SC","WenQuanYi Micro Hei",sans-serif';
if (!GlobalFonts.families.some(f => /PingFang|YaHei|CJK|Han Sans|WenQuanYi|SimHei/i.test(f.family))) console.warn('提醒：没找到中文字体，画面上的字可能是方块。装一个「思源黑体」再来');

export async function open(dir) {
  const D = path.resolve(dir), need = f => { const p = path.join(D, f); if (!fs.existsSync(p)) throw Error(`缺 ${f}（在 ${D} 里没找到）`); return p; };
  const time = JSON.parse(fs.readFileSync(need('时间.json'), 'utf8')), mod = await import(pathToFileURL(need('film.mjs')).href);
  const images = {}; for (const f of mod.images ?? []) images[f] = await loadImage(need(f));
  const L = time.lines, dur = Math.ceil((L.at(-1).end + 1) * FPS) / FPS, line = n => { if (!L[n - 1]) throw Error(`稿子没有第 ${n} 句`); return L[n - 1]; };

  // 第 n 句里 word 开口的那一刻。出现好几次就用 nth 挑第几次
  const cue = (n, word, nth = 1) => { const l = line(n), s = l.chars.map(c => c[0]).join(''); let i = -1; for (let j = 0; j < nth; j++) i = s.indexOf(word, i + 1); if (i < 0) throw Error(`第 ${n} 句「${s}」里没有「${word}」`); return l.chars[i][1]; };

  // 字幕：按标点断开，一行最多 20 个字
  const subs = []; for (const l of L) { let b = []; const put = () => { const s = b.map(c => c[0]).join('').replace(/[，。；：、？！]/g, '').trim(); if (s) subs.push({ text: s, in: b[0][1], out: b.at(-1)[2] }); b = []; }; for (const c of l.chars) { b.push(c); if (/[，。；：？！]/.test(c[0]) || b.length >= 20) put(); } put(); }
  subs.forEach((s, i) => { const n = subs[i + 1]; s.out = n && n.in - s.out < .6 ? n.in : s.out + .3; });

  const canvas = createCanvas(W, H), x = canvas.getContext('2d');
  function frame(t, { sub = true } = {}) {                    // 画出第 t 秒这一帧，顺便记下每行字占了哪儿（给挑错用）
    const texts = []; let alpha = 1; x.reset(); x.fillStyle = '#101013'; x.fillRect(0, 0, W, H);
    const k = {
      x, t, dur, W, H, cue, start: n => line(n).start, end: n => line(n).end, chars: n => line(n).chars, gold: '#f0b34a', white: '#f4f4f6', gray: '#8a8a94', red: '#fd6a4e', green: '#5fc36a',
      go: (from, sec = .3) => { const u = Math.min(1, Math.max(0, (t - from) / sec)); return 1 - (1 - u) ** 3; },     // 从 from 开始，用 sec 秒从 0 走到 1，先快后慢
      mix: (a, b, u) => a + (b - a) * u,
      fade: (a, fn) => { const o = alpha; alpha = o * a; x.save(); x.globalAlpha = alpha; fn(); x.restore(); alpha = o; },
      text: (s, px, py, { size = 96, color = '#f4f4f6', align = 'center', weight = 700 } = {}) => { x.font = `${weight} ${size}px ${FONT}`; x.fillStyle = color; x.textAlign = align; x.textBaseline = 'middle'; x.fillText(s, px, py); const w = x.measureText(s).width, m = x.getTransform(), l = px - (align === 'center' ? w / 2 : align === 'right' ? w : 0); if (alpha > .5 && s) texts.push({ s, x: m.a * l + m.e, y: m.d * (py - size * .42) + m.f, w: w * m.a, h: size * .84 * m.d }); return w; },
      box: (px, py, w, h, { color = '#1b1b21', r = 16, line: edge } = {}) => { x.beginPath(); x.roundRect(px, py, w, h, r); if (color) { x.fillStyle = color; x.fill(); } if (edge) { x.strokeStyle = edge; x.lineWidth = 3; x.stroke(); } },
      image: (f, px, py, w, h) => { const im = images[f]; if (!im) throw Error(`film.mjs 开头的 images 里没写 ${f}`); const s = Math.max(w / im.width, h / im.height); x.drawImage(im, (im.width - w / s) / 2, (im.height - h / s) / 2, w / s, h / s, px, py, w, h); },
    };
    x.save(); mod.draw(k, t); x.restore();
    if (sub) { const s = subs.find(s => t >= s.in && t < s.out); if (s) { x.font = `600 60px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 10; x.strokeStyle = 'rgba(0,0,0,.8)'; x.strokeText(s.text, W / 2, 956); x.fillStyle = '#fff'; x.fillText(s.text, W / 2, 956); } }
    return { canvas, x, texts };
  }
  return { D, dur, frame, subs };
}
