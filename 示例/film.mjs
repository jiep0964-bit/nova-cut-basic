// 示例：三句话，三个画面。照着这个写法做你自己的
export const images = [];            // 要用图片就写文件名，比如 ['封面.jpg']，放在同一个文件夹里

export function draw(k, t) {
  const b = k.start(2) - .15, c = k.start(3) - .15;          // 第 2、3 句开口前一点点换屏
  if (t < b) one(k); else if (t < c) two(k, t); else three(k);
}

function one(k) {                                             // 剪辑软件：说到「没有」，一道线划掉
  const u = k.go(-.15, .4), cut = k.go(k.cue(1, '没有'), .3);
  k.fade(u, () => k.text('剪辑软件', 960, k.mix(520, 480, u), { size: 200, color: cut > .5 ? k.gray : k.white }));
  if (cut > 0) k.box(520, 474, 880 * cut, 14, { color: k.red, r: 7 });
}

function two(k, t) {                                          // 念到哪个字，哪个字亮
  const cs = k.chars(2).filter(c => c[0] !== '。');            // [[字, 开口, 念完], …]
  cs.forEach(([ch, at, end], i) => { const u = k.go(at, .2); k.text(ch, 960 + (i - (cs.length - 1) / 2) * 130, 480 - 40 * u * (1 - u) * 2, { size: 120, color: t < at ? '#4a4a54' : t < end ? k.gold : k.white }); });
}

function three(k) {                                           // 改一个数，圆就变大
  const u = k.go(k.cue(3, '一个数'), .3), v = k.go(k.cue(3, '跟着变'), .5), n = Math.round(k.mix(48, 96, u));
  k.text('大小', 420, 480, { size: 96, color: k.gray }); k.text(String(n), 700, 480, { size: 160, color: k.gold });
  k.x.fillStyle = k.gold; k.x.beginPath(); k.x.arc(1300, 480, k.mix(110, 260, v), 0, 7); k.x.fill();
}
