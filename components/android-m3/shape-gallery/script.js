// shape-gallery：形状库的 class 轮换 + 角半径尺
// 关键点：所有 .shape-* 都是同一套 96 点的 clip-path polygon，
// 所以「换 class」本身就是一次合法的 clip-path 插值 —— 形变不需要 JS 逐帧。

var SHAPES = [
  'circle', 'square', 'slanted', 'arch', 'fan', 'arrow', 'semicircle', 'oval', 'pill',
  'triangle', 'diamond', 'clam-shell', 'hexagon', 'pentagon', 'gem', 'sunny', 'very-sunny',
  'cookie-4', 'cookie-6', 'cookie-7', 'cookie-9', 'cookie-12',
  'clover-4', 'clover-8', 'ghost', 'burst', 'soft-burst', 'boom', 'soft-boom',
  'flower', 'puffy', 'puffy-diamond', 'pixel-circle', 'pixel-triangle', 'bun', 'heart'
];

// 10 级角半径：值与 token 一一对应（full 用 9999px 表示完全圆角）
var RADII = [
  ['none', '0'], ['xs', '4'], ['sm', '8'], ['md', '12'], ['lg', '16'],
  ['lg-inc', '20'], ['xl', '28'], ['xl-inc', '32'], ['xxl', '48'], ['full', '∞']
];

function el(tag, cls, text) {
  var n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

// ---------- 角半径尺 ----------
var radiusRow = document.getElementById('radiusRow');
RADII.forEach(function (r) {
  var item = el('div', 'radius-item');
  var box = el('div', 'radius-box');
  var value = r[1] === '∞' ? '9999px' : r[1] + 'px';
  box.style.borderRadius = 'var(--shape-' + r[0] + ')';
  item.appendChild(box);
  item.appendChild(el('div', 'radius-cap', value));
  radiusRow.appendChild(item);
});

// ---------- 35 shapes 网格 ----------
var grid = document.getElementById('shapeGrid');
var cells = SHAPES.map(function (name, i) {
  var cell = el('div', 'shape-cell');
  var shape = el('div', 'shape shape-' + name);
  shape.dataset.i = String(i);
  shape.title = name;
  cell.appendChild(shape);
  cell.appendChild(el('span', null, name));
  grid.appendChild(cell);
  return shape;
});

// 点一下 → 形变到下一个形状（换 class 即插值）
grid.addEventListener('click', function (e) {
  var shape = e.target.closest('.shape');
  if (!shape) return;
  var i = (Number(shape.dataset.i) + 1) % SHAPES.length;
  shape.classList.remove('shape-' + SHAPES[Number(shape.dataset.i)]);
  shape.classList.add('shape-' + SHAPES[i]);
  shape.dataset.i = String(i);
  shape.classList.add('on');
  setTimeout(function () { shape.classList.remove('on'); }, 320);
});

// ---------- Hero：自动轮换，展示「圆 → 尖」的张力 ----------
var hero = document.getElementById('hero');
var heroName = document.getElementById('heroName');
var heroIdx = 25;                       // 从 soft-burst 起步
hero.classList.add('shape-' + SHAPES[heroIdx]);

function stepHero() {
  hero.classList.remove('shape-' + SHAPES[heroIdx]);
  heroIdx = (heroIdx + 1) % SHAPES.length;
  hero.classList.add('shape-' + SHAPES[heroIdx]);
  heroName.textContent = SHAPES[heroIdx];
}

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  setInterval(stepHero, 1200);
}
