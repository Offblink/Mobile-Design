// lens-refraction：把 iOS 26 液态玻璃的「液态」层搬到 Web。
//
// 公式与默认值取自 QWEA0/Liquid-Glass-Android v2（MIT）的 AGSL 透镜管线
// （liquidglass/GlassLensRenderer.kt），分段为：
//   SDF 圆角矩形 → 覆盖率 AA → 法线(数值梯度) → 逆幂厚度剖面 slope
//   → 沿法线向内折射 → R/G/B 三通道不同折射量(色散) → 边缘双瓣亮线
// Web 侧没有 backdrop 采样 API，所以整个舞台用 canvas 画：壁纸先画一遍，
// 再对玻璃区域逐像素做上面的管线。玻璃里的文字/图标是后画的（内容在玻璃上）。
//
// 没搬的东西：AGSL/C++ NEON 渲染栈、双形状 smin 融合、按压液态凸起、
// 陀螺仪光源（这里换成指针方向）。

(function () {
  var screen = document.getElementById('screen');
  var stage = document.getElementById('stage');
  if (!stage || !stage.getContext) { screen.classList.add('no-canvas'); return; }

  var ctx = stage.getContext('2d');
  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  var W = 390, H = 844;                       // 舞台逻辑尺寸（跟 .phone 一致）

  // ---- 官方默认参数（v2）：bevel 48 / refraction 160 / falloff 2 / dispersion .12
  var BASE = {
    bevel: 48, refract: 160, falloff: 2, dispersion: 0.12,
    blur: 18, sat: 1.35, rimBand: 2, glowBand: 6, rimPow: 4.5
  };

  // 三块玻璃：p1 压在高频细节上，p2 压在平滑渐变上（官方 gotcha），p3 是小控件
  var PANES = [
    { x: 24, y: 92,  w: 342, h: 146, r: 46, material: 'regular', label: 'REGULAR', capId: 'cap1' },
    { x: 24, y: 286, w: 342, h: 104, r: 30, material: 'clear',   label: 'CLEAR',   capId: 'cap2' },
    { x: 24, y: 452, w: 56,  h: 56,  r: 28, material: 'regular', label: '56dp 圆', capId: 'cap3' }
  ];

  // ---------- 小工具 ----------
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  // 圆角矩形 SDF（iQ 的标准写法），p 是相对中心、h 是半边长
  function sdRoundRect(px, py, hx, hy, r) {
    var qx = Math.abs(px) - hx + r, qy = Math.abs(py) - hy + r;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
  }

  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  // ---------- 壁纸：高频细节（折射只在这种背景上看得见） ----------
  function drawWallpaper(g) {
    var w = W * DPR, h = H * DPR;
    g.save(); g.scale(DPR, DPR);

    var bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#16233f');
    bg.addColorStop(0.55, '#1d1a2e');
    bg.addColorStop(1, '#2a1a2b');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);

    // 斜条纹 + 网格方块：给折射提供足够的高频
    g.save();
    g.translate(-40, 0); g.rotate(-0.22);
    for (var i = 0; i < 40; i++) {
      g.fillStyle = i % 2 ? 'rgba(120,170,255,.16)' : 'rgba(255,140,200,.10)';
      g.fillRect(i * 22, -200, 10, 1200);
    }
    g.restore();

    g.fillStyle = 'rgba(255,255,255,.10)';
    for (var y = 20; y < 430; y += 26) {
      for (var x = 16; x < W; x += 26) {
        if (((x / 26) | 0) % 3 === 0 && ((y / 26) | 0) % 4 === 0) g.fillRect(x, y, 9, 9);
      }
    }

    // 文字块（折射最容易看出来的高频内容）
    g.fillStyle = 'rgba(255,255,255,.86)';
    g.font = '700 15px system-ui, "PingFang SC", sans-serif';
    g.fillText('湖畔笔记', 24, 60);
    g.font = '600 11px Consolas, monospace';
    g.fillStyle = 'rgba(255,255,255,.55)';
    g.fillText('1/250  f/2.8  ISO 400', 24, 78);
    g.save(); g.translate(300, 58); g.rotate(1.5708);
    g.font = '600 10px Consolas, monospace';
    g.fillText('LAKE 07:41', 0, 0);
    g.restore();

    // 玻璃正下方的高频内容：折射/色散全靠它才看得见（官方 gotcha）
    for (var sy = 96; sy < 238; sy += 10) {
      for (var sx = 24; sx < 366; sx += 8) {
        var t2 = (sx + sy) % 24;
        g.fillStyle = t2 < 8 ? 'rgba(255,150,90,.85)'
          : t2 < 16 ? 'rgba(90,220,255,.85)'
          : 'rgba(255,255,255,.75)';
        g.fillRect(sx, sy, 5, 6);
      }
    }
    // 一条白色细字带，折射后会被压成密集竖纹
    g.fillStyle = 'rgba(255,255,255,.9)';
    g.font = '600 8px Consolas, monospace';
    for (var ly = 104, li = 0; ly < 236; ly += 12, li++) {
      g.fillText('0123456789 · LAKE · ISO400 · 1/250 · BLINVO · 07:41 · ' + li, 26, ly);
    }

    // 环形 + 星标，制造弧形边
    g.strokeStyle = 'rgba(140,200,255,.55)'; g.lineWidth = 2;
    g.beginPath(); g.arc(320, 340, 34, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(320, 340, 22, 0, Math.PI * 2); g.stroke();
    for (var k = 0; k < 12; k++) {
      var a = k / 12 * Math.PI * 2;
      g.beginPath();
      g.moveTo(320 + Math.cos(a) * 24, 340 + Math.sin(a) * 24);
      g.lineTo(320 + Math.cos(a) * 32, 340 + Math.sin(a) * 32);
      g.stroke();
    }

    // 平滑渐变带：p2 就压在这里（折射会「消失」）
    var smooth = g.createLinearGradient(0, 276, 0, 400);
    smooth.addColorStop(0, '#22304d');
    smooth.addColorStop(0.5, '#2b3557');
    smooth.addColorStop(1, '#3a2a4a');
    g.fillStyle = smooth;
    g.fillRect(0, 276, W, 124);

    // 下方回到底部信息
    g.fillStyle = 'rgba(255,255,255,.75)';
    g.font = '700 13px system-ui, "PingFang SC", sans-serif';
    g.fillText('清单：电池 ×2、存储卡 ×2、雨衣、热茶', 24, 780);
    g.font = '600 10px Consolas, monospace';
    g.fillStyle = 'rgba(255,255,255,.45)';
    g.fillText('BLINVO · MOBILE-DESIGN', 24, 800);

    g.restore();
  }

  // 背景模糊副本（模拟材质缩放后的模糊半径）
  function blurCopy(src, radiusPx) {
    var c = makeCanvas(src.width, src.height);
    var g = c.getContext('2d');
    if ('filter' in g) g.filter = 'blur(' + radiusPx + 'px)';
    g.drawImage(src, 0, 0);
    g.filter = 'none';
    return c;
  }

  // ---------- 一块玻璃的预计算 ----------
  // 采样偏移只跟几何有关，亮线跟光源有关：把几何部分缓存下来，
  // 指针移动时只重算亮线（否则每帧都要重采样 30 万像素）。
  function buildPane(p, bgData, bgW, bgH) {
    var opt = {};
    var short = Math.min(p.w, p.h);

    // adaptiveLensScale：小控件自动封顶，按钮/FAB 不用手调
    opt.bevel = Math.min(BASE.bevel, short * 0.3);
    opt.refract = Math.min(BASE.refract, short * 0.7);
    if (short < 110) opt.refract *= short / 110;      // 48dp 按钮只拿到 ~38px
    opt.rimBand = Math.min(BASE.rimBand, Math.max(1, short * 0.05));
    opt.glowBand = Math.min(BASE.glowBand, Math.max(2, short * 0.12));
    opt.falloff = BASE.falloff;
    opt.dispersion = BASE.dispersion;

    var x0 = Math.round(p.x * DPR), y0 = Math.round(p.y * DPR);
    var w = Math.round(p.w * DPR), h = Math.round(p.h * DPR);
    var hx = w / 2, hy = h / 2, R = Math.min(p.r * DPR, Math.min(hx, hy));
    var bevel = Math.max(opt.bevel * DPR, 1);
    var refract = opt.refract * DPR;
    var gB = Math.pow(5, -opt.falloff);

    var n = w * h;
    var out = {
      opt: opt, w: w, h: h, x0: x0, y0: y0,
      rgba: new Uint8ClampedArray(n * 4),   // 预乘了饱和度/染色，alpha 里带覆盖率
      // 只有贴着边缘的像素才需要算高光，内部像素每帧直接 memcpy
      rim: [],                              // [index, nx, ny, line, glow]
      nx: new Float32Array(n), ny: new Float32Array(n),
      line: new Float32Array(n), glow: new Float32Array(n)
    };

    function sample(X, Y, ch) {
      var xi = X | 0, yi = Y | 0;
      if (xi < 0) xi = 0; else if (xi >= bgW) xi = bgW - 1;
      if (yi < 0) yi = 0; else if (yi >= bgH) yi = bgH - 1;
      return bgData[(yi * bgW + xi) * 4 + ch];
    }

    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var i = y * w + x;
        var px = x + 0.5, py = y + 0.5;
        var cx = px - hx, cy = py - hy;
        var d = sdRoundRect(cx, cy, hx, hy, R);

        // 覆盖率：1.5px 抗锯齿羽化，形状外完全透明
        var cov = clamp(0.5 - d / 1.5, 0, 1);
        if (cov <= 0.004) continue;

        // 法线 = SDF 数值梯度
        var e = 1;
        var gx = sdRoundRect(cx + e, cy, hx, hy, R) - sdRoundRect(cx - e, cy, hx, hy, R);
        var gy = sdRoundRect(cx, cy + e, hx, hy, R) - sdRoundRect(cx, cy - e, hx, hy, R);
        var nl = Math.hypot(gx, gy);
        var nx = nl > 0.0001 ? gx / nl : 0, ny = nl > 0.0001 ? gy / nl : -1;

        // 厚度剖面：t=1 内部平坦、t=0 贴边；逆幂衰减把弯折压在最外几个像素
        var t = clamp(-d / bevel, 0, 1);
        var slope = opt.falloff > 0.001
          ? (Math.pow(1 + 4 * t, -opt.falloff) - gB) / (1 - gB)
          : (1 - t) * (1 - t);

        // 折射：沿法线向内（refractDir=-1，与 iOS 一致）
        var off = -slope * refract;
        var ox = nx * off, oy = ny * off;
        var X = x0 + px + ox, Y = y0 + py + oy;

        // 色散：R/B 两端的折射量不同
        var sR = 1 - opt.dispersion * slope, sB = 1 + opt.dispersion * slope;
        var r = sample(x0 + px + ox * sR, y0 + py + oy * sR, 0);
        var g = sample(X, Y, 1);
        var b = sample(x0 + px + ox * sB, y0 + py + oy * sB, 2);

        // vibrancy：提饱和（低饱和多提、高光保护）
        var lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        var k = BASE.sat * (1 - 0.55 * clamp((lum - 200) / 55, 0, 1));
        r = lum + (r - lum) * k; g = lum + (g - lum) * k; b = lum + (b - lum) * k;

        if (p.material === 'clear') {
          // Clear：只压在媒体上，压暗一层保证前景可读
          r *= 0.72; g *= 0.72; b *= 0.72;
        } else {
          // Regular：一层白 tint（iOS 上 0x33–0x66 的观感）
          r = r * 0.88 + 255 * 0.12; g = g * 0.88 + 255 * 0.12; b = b * 0.88 + 255 * 0.12;
        }

        var o4 = i * 4;
        out.rgba[o4] = r; out.rgba[o4 + 1] = g; out.rgba[o4 + 2] = b;
        out.rgba[o4 + 3] = cov * 255;
        out.nx[i] = nx; out.ny[i] = ny;

        // 贴边亮线 + 内侧辉光的遮罩（光源方向在合成时才乘上去）
        var inward = -d;                     // 距边的距离
        var lw = clamp(1 - inward / (opt.rimBand * DPR), 0, 1);
        var gw = Math.pow(clamp(1 - inward / (opt.glowBand * DPR), 0, 1), 1.5);
        out.line[i] = lw;
        out.glow[i] = gw;
        if (lw > 0.001 || gw > 0.001) out.rim.push(i, nx, ny, lw, gw);
      }
    }
    return out;
  }

  // ---------- 合成 ----------
  var bg, bgData, bgW, bgH, panes = [], paneCanvases = [], paneCtxs = [];
  var light = { x: -0.55, y: -0.83 };       // 默认光从左上来
  var perf = 0;

  function init() {
    var rect = screen.getBoundingClientRect();
    W = Math.round(rect.width) || 390;
    H = Math.round(rect.height) || 844;
    stage.width = Math.round(W * DPR);
    stage.height = Math.round(H * DPR);
    stage.style.width = W + 'px';
    stage.style.height = H + 'px';

    // 壁纸
    var wall = makeCanvas(stage.width, stage.height);
    drawWallpaper(wall.getContext('2d'));
    bg = wall;

    var blurred = blurCopy(wall, BASE.blur * DPR * 0.55);
    bgW = blurred.width; bgH = blurred.height;
    bgData = blurred.getContext('2d').getImageData(0, 0, bgW, bgH).data;

    // 玻璃
    rebuildPanes();

    // 标注参数（把算出来的实际值写进说明里，方便核）
    panes.forEach(function (pn, i) {
      var el = document.getElementById(PANES[i].capId);
      if (!el) return;
      var o = pn.opt;
      el.innerHTML =
        '<b>' + PANES[i].label + '</b> · ' +
        '<span class="num">bevel ' + o.bevel.toFixed(1) + ' · refract ' + o.refract.toFixed(1) +
        ' · falloff ' + o.falloff + ' · dispersion ' + o.dispersion + '</span>';
      el.style.top = (PANES[i].y + PANES[i].h + 8) + 'px';
    });
    document.getElementById('cap2').innerHTML +=
      '<br><span class="num">平滑渐变 → 折射几乎看不见（官方 gotcha）</span>';

    compose();
  }

  // pow(x, 4.5) 的查表（0..1 量化为 256 档，线性插值）
  var POW = new Float32Array(1024);
  for (var pi = 0; pi < 1024; pi++) POW[pi] = Math.pow(pi / 1023, BASE.rimPow);
  function powRim(x) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    var f = x * 1023, i = f | 0;
    return POW[i] + (POW[i + 1] - POW[i]) * (f - i);
  }

  function rebuildPanes() {
    panes = PANES.map(function (p) { return buildPane(p, bgData, bgW, bgH); });
    paneCanvases = panes.map(function (pn) { return makeCanvas(pn.w, pn.h); });
    paneCtxs = paneCanvases.map(function (c) { return c.getContext('2d'); });
  }

  function compose() {
    var t0 = performance.now();
    // 1) 壁纸
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, stage.width, stage.height);
    ctx.drawImage(bg, 0, 0);

    // 2) 每块玻璃：预乘色 + 亮线
    panes.forEach(function (pn, i) {
      var img = pn.img || (pn.img = paneCtxs[i].createImageData(pn.w, pn.h));
      var data = img.data, rgba = pn.rgba, rim = pn.rim;
      var boost = 255 * 0.9;
      var lx = light.x, ly = light.y;

      // 内部像素整块拷回来（一次 memcpy），随后只改边缘那一圈
      data.set(rgba);

      for (var k = 0, m = rim.length; k < m; k += 5) {
        var j = rim[k], nx = rim[k + 1], ny = rim[k + 2];
        var lw = rim[k + 3], gw = rim[k + 4];
        var o4 = j * 4;
        // dot(N, -L) 的两道对称角度瓣：迎光侧 + 背光侧内壁反射
        var dn = -(nx * lx + ny * ly);
        var front = dn > 0 ? powRim(dn) : 0;
        var back = dn < 0 ? powRim(-dn) : 0;
        var add = (front * lw + back * lw * 0.85 + front * gw) * boost;
        if (add < 0.5) continue;
        data[o4] += add; data[o4 + 1] += add; data[o4 + 2] += add;
      }
      paneCtxs[i].putImageData(img, 0, 0);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(paneCanvases[i], pn.x0, pn.y0);
    });

    // 3) 玻璃上的内容（文字/图标，后画 → 不受折射影响）
    ctx.save(); ctx.scale(DPR, DPR);
    ctx.font = '700 12px system-ui, "PingFang SC", sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    ctx.fillText('REGULAR · 液态玻璃', 44, 124);
    ctx.font = '600 10px Consolas, monospace';
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    ctx.fillText('bevel / refract / falloff 见下方', 44, 142);

    // p2 上放一个按钮，证明玻璃能承载控件
    ctx.fillStyle = 'rgba(255,255,255,.16)';
    roundRect(ctx, 44, 322, 96, 32, 16); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1;
    roundRect(ctx, 44, 322, 96, 32, 16); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    ctx.font = '600 11px system-ui, "PingFang SC", sans-serif';
    ctx.fillText('查看', 78, 343);

    // p3 圆里的图标
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(46, 480); ctx.lineTo(58, 480);
    ctx.moveTo(52, 474); ctx.lineTo(52, 486);
    ctx.stroke();

    ctx.restore();
    perf = performance.now() - t0;
  }

  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  // ---------- 光源：指针（Android 版是陀螺仪） ----------
  var raf = 0;
  function onMove(e) {
    var r = screen.getBoundingClientRect();
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var dx = e.clientX - cx, dy = e.clientY - cy;
    var len = Math.hypot(dx, dy) || 1;
    light.x = dx / len; light.y = dy / len;
    if (!raf) raf = requestAnimationFrame(function () { raf = 0; compose(); });
  }

  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce) screen.addEventListener('pointermove', onMove);

  var rt;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(init, 150);
  });

  init();

  // 给验证脚本用的只读探针
  window.__lens = {
    get perf() { return perf; },
    get panes() { return panes.map(function (p) { return p.opt; }); },
    get light() { return { x: light.x, y: light.y }; },
    setLight: function (x, y) {
      var l = Math.hypot(x, y) || 1;
      light.x = x / l; light.y = y / l;
      compose();
    },
    // 取合成后 canvas 的像素（验证折射/色散/亮线用）
    pixel: function (x, y) {
      var d = ctx.getImageData(Math.round(x * DPR), Math.round(y * DPR), 1, 1).data;
      return [d[0], d[1], d[2], d[3]];
    },
    // 取「模糊后、未折射」的背景像素：和 pixel() 比就能看出位移
    bgPixel: function (x, y) {
      var xi = Math.round(x * DPR), yi = Math.round(y * DPR);
      var o = (yi * bgW + xi) * 4;
      return [bgData[o], bgData[o + 1], bgData[o + 2], 255];
    },
    // 色散开关（验证用：A/B 同一像素的 R/B 是否随 dispersion 变）
    setDispersion: function (v) {
      BASE.dispersion = v;
      rebuildPanes();
      compose();
      return BASE.dispersion;
    },
    // 一块玻璃的几何量（算折射率/边缘环宽度用）
    geom: function (i) {
      var p = panes[i];
      return { w: p.w, h: p.h, rimPixels: p.rim.length / 5, total: p.w * p.h, opt: p.opt };
    }
  };
})();
