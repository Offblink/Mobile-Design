// wavy-progress：波浪路径是算出来的，不是画出来的
// 几何三要素：振幅 amp（中心↔波峰中心）、波长 wl（相邻波峰距离）、整体高度 h
// 所有路径都用 stroke 描边，round 线帽；确定态靠 clip 揭示，不重画路径。

var thick = 4;
var flat = false;
var pct = 62;

var SVGNS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs) {
  var n = document.createElementNS(SVGNS, tag);
  for (var k in attrs) n.setAttribute(k, attrs[k]);
  return n;
}

// 一条正弦波路径（逐点折线，1.5px 步长足够顺）
function waveD(w, h, amp, wl) {
  var cy = h / 2;
  var d = '';
  for (var x = 0; x <= w; x += 1.5) {
    var y = cy + (flat ? 0 : amp * Math.sin((2 * Math.PI * x) / wl));
    d += (d ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(2);
  }
  return d;
}

// 环向波浪：半径随角度波动，绕一圈闭合
function ringD(cx, cy, r, amp, waves) {
  var d = '';
  var steps = 360;
  for (var i = 0; i <= steps; i++) {
    var a = (i / steps) * Math.PI * 2;
    var rr = r + (flat ? 0 : amp * Math.sin(waves * a));
    var x = cx + rr * Math.cos(a);
    var y = cy + rr * Math.sin(a);
    d += (d ? 'L' : 'M') + x.toFixed(2) + ' ' + y.toFixed(2);
  }
  return d + 'Z';
}

// 几何随粗细走：粗细 ↑ → 振幅 ↑、波长 ↑（比例保持一致）
function geom() {
  return { amp: thick * 0.85, wl: thick * 5.2, h: thick * 1.7 + 8 };
}

// ---------- 确定态线性 ----------
function renderDet(slot, withStop) {
  var w = slot.clientWidth || 300;
  var g = geom();
  slot.innerHTML = '';
  var svg = svgEl('svg', { class: 'wavy', height: g.h, viewBox: '0 0 ' + w + ' ' + g.h });
  var d = waveD(w, g.h, g.amp, g.wl);

  svg.appendChild(svgEl('path', { class: 'track', d: d, 'stroke-width': thick }));

  var clipId = 'clip' + Math.random().toString(36).slice(2, 8);
  var defs = svgEl('defs', {});
  var clip = svgEl('clipPath', { id: clipId });
  var rect = svgEl('rect', { x: 0, y: 0, width: (w * pct) / 100, height: g.h });
  clip.appendChild(rect);
  defs.appendChild(clip);
  svg.appendChild(defs);
  svg.appendChild(svgEl('path', { class: 'active', d: d, 'stroke-width': thick, 'clip-path': 'url(#' + clipId + ')' }));

  if (withStop) {
    // 停止指示点：4dp 圆点，标在线性轨道的末端（仅确定态）
    svg.appendChild(svgEl('circle', { class: 'stop', cx: w - 2, cy: g.h / 2, r: 2 }));
  }
  slot.appendChild(svg);
}

// ---------- 不确定态线性：波跑起来 ----------
function renderInd(slot) {
  var w = slot.clientWidth || 300;
  var g = geom();
  slot.innerHTML = '';
  var svg = svgEl('svg', { class: 'wavy', height: g.h, viewBox: '0 0 ' + w + ' ' + g.h });
  svg.appendChild(svgEl('path', { class: 'track', d: waveD(w, g.h, g.amp, g.wl), 'stroke-width': thick }));

  // 一条两倍宽的波，整体平移一个波长后复位 —— 视觉上永远有新波进来
  var wide = waveD(w * 2, g.h, g.amp, g.wl);
  var grp = svgEl('g', { class: 'ind-run' });
  grp.style.setProperty('--run', -g.wl + 'px');
  grp.appendChild(svgEl('path', { class: 'active', d: wide, 'stroke-width': thick }));
  svg.appendChild(grp);
  slot.appendChild(svg);

  // 轨道裁掉溢出（只在 svg 内，不影响整体布局）
  svg.style.overflow = 'hidden';
}

// ---------- 不确定态环形 ----------
function renderCirc(slot, size) {
  var g = geom();
  var r = size / 2 - thick / 2 - 4;
  slot.innerHTML = '';
  var svg = svgEl('svg', { width: size, height: size, viewBox: '0 0 ' + size + ' ' + size });
  var c = size / 2;
  var waves = Math.max(6, Math.round((2 * Math.PI * r) / g.wl));

  svg.appendChild(svgEl('path', {
    class: 'track', d: ringD(c, c, r, g.amp, waves), 'stroke-width': thick
  }));

  var spinning = svgEl('g', { class: 'circ-spin' });
  var active = svgEl('path', {
    class: 'active', d: ringD(c, c, r, g.amp, waves), 'stroke-width': thick
  });
  spinning.appendChild(active);
  svg.appendChild(spinning);
  slot.appendChild(svg);

  // 取真实弧长做 30% 的弧段（波浪让周长比 2πr 略长）
  var len = active.getTotalLength();
  active.style.strokeDasharray = (len * 0.3) + ' ' + len;
}

// ---------- 装配 ----------
var detSlot = document.getElementById('detSlot');
var indSlot = document.getElementById('indSlot');
var circSlot = document.getElementById('circSlot');
var det2Slot = document.getElementById('det2Slot');
var pctEl = document.getElementById('pct');

function renderAll() {
  renderDet(detSlot, true);
  renderInd(indSlot);
  renderCirc(circSlot, 96);
  renderDet(det2Slot, true);
  pctEl.textContent = Math.round(pct) + '%';
}

renderAll();

// 确定态循环 0→100：只改 clip 宽度
setInterval(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  pct = pct >= 100 ? 0 : pct + 0.7;
  renderAll();
}, 90);

// 粗细 / flat 切换
document.getElementById('thickChips').addEventListener('click', function (e) {
  var chip = e.target.closest('.chip');
  if (!chip) return;
  if (chip.id === 'flat') {
    flat = !flat;
    chip.classList.toggle('on', flat);
  } else {
    thick = Number(chip.dataset.thick);
    document.querySelectorAll('.chip[data-thick]').forEach(function (c) {
      c.classList.toggle('on', c === chip);
    });
  }
  renderAll();
});

// 容器宽度变了要重算路径（波浪是按像素画的）
var t;
window.addEventListener('resize', function () {
  clearTimeout(t);
  t = setTimeout(renderAll, 120);
});
