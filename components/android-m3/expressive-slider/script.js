// expressive-slider：指针拖动 + 停止点吸附 + 键盘
// 手柄宽度 4dp→2dp 的收窄由 CSS 的 .active 承担；这里只管值。

var ICONS = {
  volume: '<svg viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M16 9a4 4 0 0 1 0 6"/><path d="M19 6a8 8 0 0 1 0 12"/></svg>',
  sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg>',
  zoom: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M8 11h6M11 8v6"/></svg>'
};

function build(root) {
  var min = Number(root.dataset.min || 0);
  var max = Number(root.dataset.max || 100);
  var value = Number(root.dataset.value || min);
  var stops = root.dataset.stops === '1';
  var step = stops ? 1 : (max - min) / 100;

  var track = document.createElement('div');
  track.className = 'sld-track';
  var active = document.createElement('div');
  active.className = 'sld-active';
  root.appendChild(track);

  if (root.dataset.icon && ICONS[root.dataset.icon]) {
    var icon = document.createElement('div');
    icon.className = 'sld-icon';
    icon.innerHTML = ICONS[root.dataset.icon];
    root.appendChild(icon);
  }

  root.appendChild(active);

  var stopEls = [];
  if (stops) {
    for (var v = min; v <= max; v += step) {
      var dot = document.createElement('div');
      dot.className = 'sld-stop';
      dot.style.left = ((v - min) / (max - min)) * 100 + '%';
      root.appendChild(dot);
      stopEls.push({ v: v, el: dot });
    }
  }

  var handle = document.createElement('div');
  handle.className = 'sld-handle';
  root.appendChild(handle);

  var label = document.createElement('div');
  label.className = 'sld-label';
  root.appendChild(label);

  root.setAttribute('tabindex', '0');
  root.setAttribute('role', 'slider');
  root.setAttribute('aria-valuemin', min);
  root.setAttribute('aria-valuemax', max);

  var valEl = document.querySelector('.val[data-for="' + root.id + '"]');

  function render() {
    var pct = (value - min) / (max - min);
    active.style.width = pct * 100 + '%';
    handle.style.left = pct * 100 + '%';
    label.style.left = Math.min(96, Math.max(4, pct * 100)) + '%';
    label.textContent = Math.round(value);
    root.setAttribute('aria-valuenow', Math.round(value));
    if (valEl) valEl.textContent = Math.round(value) + (stops ? ' / ' + max : '');
    stopEls.forEach(function (s) {
      s.el.classList.toggle('passed', s.v <= value);
    });
  }

  function setFromClientX(clientX) {
    var rect = root.getBoundingClientRect();
    var ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    var raw = min + ratio * (max - min);
    value = stops ? Math.round(raw) : Math.round(raw / step) * step;
    render();
  }

  var dragging = false;

  root.addEventListener('pointerdown', function (e) {
    dragging = true;
    root.classList.add('active');
    // 合成事件/部分触控环境里没有活动指针时 setPointerCapture 会抛，兜住它
    try { root.setPointerCapture(e.pointerId); } catch (err) {}
    setFromClientX(e.clientX);
  });
  root.addEventListener('pointermove', function (e) {
    if (dragging) setFromClientX(e.clientX);
  });
  function end(e) {
    if (!dragging) return;
    dragging = false;
    root.classList.remove('active');
    try { root.releasePointerCapture(e.pointerId); } catch (err) {}
  }
  root.addEventListener('pointerup', end);
  root.addEventListener('pointercancel', end);

  root.addEventListener('keydown', function (e) {
    var delta = 0;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') delta = step;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') delta = -step;
    else if (e.key === 'Home') { value = min; render(); e.preventDefault(); return; }
    else if (e.key === 'End') { value = max; render(); e.preventDefault(); return; }
    else return;
    e.preventDefault();
    value = Math.min(max, Math.max(min, value + delta));
    if (stops) value = Math.round(value);
    render();
    root.classList.add('show-label');
    clearTimeout(root._t);
    root._t = setTimeout(function () { root.classList.remove('show-label'); }, 900);
  });

  render();
}

document.querySelectorAll('.slider').forEach(build);
