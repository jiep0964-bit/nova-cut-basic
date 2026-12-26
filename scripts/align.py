# -*- coding: utf-8 -*-
"""对时间：python scripts/align.py 片子文件夹     口播稿.txt + 口播.wav → 时间.json（每个字从第几秒到第几秒）
字以稿子为准，时间以声音为准。先 pip install faster-whisper，第一次跑会自动下载识别模型。"""
import difflib, json, re, sys
from pathlib import Path
sys.stdout.reconfigure(encoding='utf-8')
if len(sys.argv) < 2: sys.exit('用法：python scripts/align.py 片子文件夹 [模型，默认 small]')
D = Path(sys.argv[1]); L = [l.strip() for l in (D / '口播稿.txt').read_text(encoding='utf-8').splitlines() if l.strip()]
try: from faster_whisper import WhisperModel
except ImportError: sys.exit('先装：pip install faster-whisper')
seg, _ = WhisperModel(sys.argv[2] if len(sys.argv) > 2 else 'small', compute_type='int8').transcribe(str(D / '口播.wav'), language='zh', word_timestamps=True, initial_prompt=''.join(L)[:200])
real = lambda c: bool(re.match(r'[0-9a-z\u4e00-\u9fff]', c)); H = []
for s in seg:
    for w in s.words:
        c = [k for k in w.word.lower() if real(k)]; H += [(k, w.start + (w.end - w.start) * i / len(c), w.start + (w.end - w.start) * (i + 1) / len(c)) for i, k in enumerate(c)]
if not H: sys.exit('口播.wav 里没听到话')
S = [(n, i, c.lower()) for n, l in enumerate(L) for i, c in enumerate(l) if real(c.lower())]; T = [None] * len(S); ok = 0
for tag, a, b, p, q in difflib.SequenceMatcher(None, [s[2] for s in S], [h[0] for h in H], autojunk=False).get_opcodes():
    if tag == 'equal': T[a:b] = [(h[1], h[2]) for h in H[p:q]]; ok += b - a
    elif tag == 'replace': x, y = H[p][1], H[q - 1][2]; T[a:b] = [(x + (y - x) * i / (b - a), x + (y - x) * (i + 1) / (b - a)) for i in range(b - a)]     # 听错的字：时间按个数平摊
i = 0
while i < len(T):                                                                    # 声音里没有的字：塞在前后两个字中间
    if T[i]: i += 1; continue
    j = i
    while j < len(T) and not T[j]: j += 1
    x = T[i - 1][1] if i else H[0][1]; y = T[j][0] if j < len(T) else max(x, H[-1][2])
    for k in range(i, j): T[k] = (x + (y - x) * (k - i) / (j - i), x + (y - x) * (k - i + 1) / (j - i))
    i = j
at = {(n, i): t for (n, i, _), t in zip(S, T)}; out = []
for n, l in enumerate(L):
    ch = []; last = next((at[n, i][0] for i in range(len(l)) if (n, i) in at), out[-1]['end'] if out else 0.)
    for i, c in enumerate(l):
        a, b = at.get((n, i), (last, last)); ch.append([c, round(a, 3), round(max(a, b), 3)]); last = max(a, b)
    out.append(dict(text=l, start=ch[0][1], end=ch[-1][2], chars=ch))
(D / '时间.json').write_text(json.dumps(dict(lines=out), ensure_ascii=False, indent=1), encoding='utf-8'); r = ok / max(1, len(S)); print(f'{len(L)} 句，{r:.0%} 的字直接对上了，片长约 {out[-1]["end"] + 1:.1f} 秒')
if r < .9:
    M = difflib.SequenceMatcher(None, [s[2] for s in S], [h[0] for h in H], autojunk=False); miss = {S[k][0] for t, a, b, _, _ in M.get_opcodes() if t != 'equal' for k in range(a, b)}; print('低于 90%，先核对这几句念的和稿子一不一样：'); [print(' ', n + 1, L[n]) for n in sorted(miss)]
